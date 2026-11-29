import type { ImageSegmenterResult } from "@mediapipe/tasks-vision";
import { CONFIG } from "../config/jutsuConfig";
import type { CameraManager } from "../core/CameraManager";

function smoothstep01(t: number): number {
  const c = t < 0 ? 0 : t > 1 ? 1 : t;
  return c * c * (3 - 2 * c);
}

export class PersonSegmenter {
  public readonly bgCanvas: HTMLCanvasElement;
  public readonly bgCtx: CanvasRenderingContext2D;

  public readonly maskCanvas: HTMLCanvasElement;
  public readonly maskCtx: CanvasRenderingContext2D;

  public readonly cutoutCanvas: HTMLCanvasElement;
  public readonly cutoutCtx: CanvasRenderingContext2D;

  public hasCleanBg = false;
  private maskImageData: ImageData | null = null;
  private temporalMask: Float32Array | null = null;
  private scratchMask: Float32Array | null = null;
  private spatialMask: Float32Array | null = null;
  private hasTemporalInit = false;
  private lastUpdatedMs = 0;

  constructor() {
    this.bgCanvas = document.createElement("canvas");
    const bCtx = this.bgCanvas.getContext("2d", { willReadFrequently: true });

    this.maskCanvas = document.createElement("canvas");
    const mCtx = this.maskCanvas.getContext("2d");

    this.cutoutCanvas = document.createElement("canvas");
    const cCtx = this.cutoutCanvas.getContext("2d");

    if (!bCtx || !mCtx || !cCtx) {
      throw new Error("Không thể khởi tạo offscreen canvases cho PersonSegmenter.");
    }

    this.bgCtx = bCtx;
    this.maskCtx = mCtx;
    this.cutoutCtx = cCtx;
  }

  public resize(width: number, height: number): void {
    this.bgCanvas.width = width;
    this.bgCanvas.height = height;
    this.cutoutCanvas.width = width;
    this.cutoutCanvas.height = height;
  }

  public captureCleanBackground(camera: CameraManager): boolean {
    if (!camera.video.videoWidth) return false;
    camera.drawVideoMirrored(this.bgCtx, this.bgCanvas.width);
    this.hasCleanBg = true;
    return true;
  }

  /**
   * Thuật toán xóa phông người cải tiến (4 tầng, zero-GC):
   * 1. Lật gương & chuẩn hóa hướng xác suất từ Selfie Segmenter.
   * 2. Làm mượt theo thời gian (Adaptive Temporal EMA) chống rung nhấp nháy ở viền tóc/vai.
   * 3. Lọc Gaussian khả tách 3x3 ([1, 2, 1] / 4) làm mịn biên trước khi phóng to.
   * 4. Áp đường cong Hermite smoothstep + lọc bilinear chất lượng cao khi cắt cutout.
   */
  public updatePersonCutout(segResult: ImageSegmenterResult | null, camera: CameraManager): void {
    if (!segResult?.confidenceMasks?.length) return;
    const mask = segResult.confidenceMasks[0];
    const mw = mask.width;
    const mh = mask.height;
    const totalPixels = mw * mh;
    const floatMask = mask.getAsFloat32Array();

    if (
      this.maskCanvas.width !== mw ||
      this.maskCanvas.height !== mh ||
      !this.maskImageData ||
      !this.temporalMask ||
      !this.scratchMask ||
      !this.spatialMask ||
      this.temporalMask.length !== totalPixels
    ) {
      this.maskCanvas.width = mw;
      this.maskCanvas.height = mh;
      this.maskImageData = this.maskCtx.createImageData(mw, mh);
      this.temporalMask = new Float32Array(totalPixels);
      this.scratchMask = new Float32Array(totalPixels);
      this.spatialMask = new Float32Array(totalPixels);
      this.hasTemporalInit = false;
    }

    const cornerAvg =
      (floatMask[0] +
        floatMask[mw - 1] +
        floatMask[(mh - 1) * mw] +
        floatMask[totalPixels - 1]) *
      0.25;
    const invertMask = cornerAvg > 0.6;

    const temporal = this.temporalMask;
    const scratch = this.scratchMask;
    const spatial = this.spatialMask;

    const nowMs = performance.now();
    if (nowMs - this.lastUpdatedMs > 250) {
      this.hasTemporalInit = false;
    }
    this.lastUpdatedMs = nowMs;

    const slowAlpha = CONFIG.SEGMENT_TEMPORAL_ALPHA;
    const fastAlpha = CONFIG.SEGMENT_TEMPORAL_FAST_ALPHA;
    const motionJump = CONFIG.SEGMENT_MOTION_JUMP_THRESHOLD;

    // Tầng 1 + 2: Lật ngang + Adaptive Temporal EMA
    for (let y = 0; y < mh; y++) {
      const rowOffset = y * mw;
      for (let x = 0; x < mw; x++) {
        const srcIdx = rowOffset + (mw - 1 - x);
        const dstIdx = rowOffset + x;
        let conf = floatMask[srcIdx];
        if (invertMask) conf = 1 - conf;

        if (!this.hasTemporalInit) {
          temporal[dstIdx] = conf;
        } else {
          const prev = temporal[dstIdx];
          const diff = conf > prev ? conf - prev : prev - conf;
          const emaAlpha = diff >= motionJump ? fastAlpha : slowAlpha;
          temporal[dstIdx] = prev + (conf - prev) * emaAlpha;
        }
      }
    }
    this.hasTemporalInit = true;

    // Tầng 3A: Lọc ngang [1, 2, 1] / 4
    for (let y = 0; y < mh; y++) {
      const row = y * mw;
      scratch[row] = temporal[row];
      for (let x = 1; x < mw - 1; x++) {
        const idx = row + x;
        scratch[idx] = (temporal[idx - 1] + temporal[idx] * 2 + temporal[idx + 1]) * 0.25;
      }
      if (mw > 1) {
        scratch[row + mw - 1] = temporal[row + mw - 1];
      }
    }

    // Tầng 3B: Lọc dọc [1, 2, 1] / 4
    for (let x = 0; x < mw; x++) {
      spatial[x] = scratch[x];
      if (mh > 1) {
        spatial[(mh - 1) * mw + x] = scratch[(mh - 1) * mw + x];
      }
    }
    for (let y = 1; y < mh - 1; y++) {
      const row = y * mw;
      for (let x = 0; x < mw; x++) {
        const idx = row + x;
        spatial[idx] = (scratch[idx - mw] + scratch[idx] * 2 + scratch[idx + mw]) * 0.25;
      }
    }

    // Tầng 4: Áp smoothstep lên kênh alpha của maskImageData
    const data = this.maskImageData.data;
    const low = CONFIG.SEGMENT_LOW_THRESHOLD;
    const invSpan = 1 / Math.max(0.05, CONFIG.SEGMENT_HIGH_THRESHOLD - low);

    for (let i = 0; i < totalPixels; i++) {
      const val = spatial[i];
      let alpha = 0;
      if (val > low) {
        alpha = Math.round(smoothstep01((val - low) * invSpan) * 255);
      }
      const p = i * 4;
      data[p] = 255;
      data[p + 1] = 255;
      data[p + 2] = 255;
      data[p + 3] = alpha;
    }

    this.maskCtx.putImageData(this.maskImageData, 0, 0);

    this.cutoutCtx.clearRect(0, 0, this.cutoutCanvas.width, this.cutoutCanvas.height);
    this.cutoutCtx.globalCompositeOperation = "source-over";
    camera.drawVideoMirrored(this.cutoutCtx, this.cutoutCanvas.width);

    this.cutoutCtx.save();
    this.cutoutCtx.imageSmoothingEnabled = true;
    this.cutoutCtx.imageSmoothingQuality = "high";
    this.cutoutCtx.globalCompositeOperation = "destination-in";
    this.cutoutCtx.drawImage(
      this.maskCanvas,
      camera.viewMetrics.drawX,
      camera.viewMetrics.drawY,
      camera.viewMetrics.drawW,
      camera.viewMetrics.drawH
    );
    this.cutoutCtx.restore();
  }
}
