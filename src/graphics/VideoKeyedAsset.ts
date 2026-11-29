import {
  VFX_MANIFEST,
  type KeyMode,
  type VfxAssetId,
  type VfxManifestEntry
} from "../config/assetManifest";
import { CONFIG } from "../config/jutsuConfig";

export type VfxSourceKind = "canvas" | "asset" | "upload";

function smoothstep01(t: number): number {
  const c = t < 0 ? 0 : t > 1 ? 1 : t;
  return c * c * (3 - 2 * c);
}

export class VideoKeyedAsset {
  public readonly id: VfxAssetId;
  public readonly label: string;
  public readonly size: number;
  public readonly circularFeather: boolean;
  public readonly defaultConfig: VfxManifestEntry;

  public mode: KeyMode;
  public threshold: number;
  public zoom: number;
  public loaded = false;
  public sourceKind: VfxSourceKind = "canvas";

  public readonly video: HTMLVideoElement;
  public readonly canvas: HTMLCanvasElement;
  public readonly ctx: CanvasRenderingContext2D;

  private readonly circularMaskLut: Float32Array | null;
  private preloadedUrl: string | null = null;
  private objectUrl: string | null = null;
  private lastProcessedVideoTime = -1;
  private dirtyParams = true;

  constructor(entry: VfxManifestEntry) {
    this.id = entry.id;
    this.label = entry.label;
    this.size = entry.bufferSize;
    this.circularFeather = entry.circularFeather;
    this.defaultConfig = entry;

    this.mode = entry.keyMode;
    this.threshold = entry.threshold;
    this.zoom = entry.zoom;

    this.video = document.createElement("video");
    this.video.loop = entry.loop;
    this.video.muted = true;
    this.video.playsInline = true;
    this.video.crossOrigin = "anonymous";

    this.canvas = document.createElement("canvas");
    this.canvas.width = this.size;
    this.canvas.height = this.size;
    const context = this.canvas.getContext("2d", { willReadFrequently: true });
    if (!context) {
      throw new Error(`Không thể tạo offscreen context cho VideoKeyedAsset: ${entry.id}`);
    }
    this.ctx = context;

    // Precompute bảng tra bo tròn viền mắt (tránh tính hypot mỗi frame)
    if (this.circularFeather) {
      const total = this.size * this.size;
      const lut = new Float32Array(total);
      const half = this.size * 0.5;
      for (let y = 0; y < this.size; y++) {
        const dy = y - half;
        for (let x = 0; x < this.size; x++) {
          const dx = x - half;
          const distNorm = Math.hypot(dx, dy) / half;
          if (distNorm >= 0.98) {
            lut[y * this.size + x] = 0;
          } else if (distNorm > 0.86) {
            lut[y * this.size + x] = smoothstep01((0.98 - distNorm) / 0.12);
          } else {
            lut[y * this.size + x] = 1;
          }
        }
      }
      this.circularMaskLut = lut;
    } else {
      this.circularMaskLut = null;
    }
  }

  public setMode(mode: KeyMode): void {
    this.mode = mode;
    this.dirtyParams = true;
  }

  public setThreshold(threshold: number): void {
    this.threshold = threshold;
    this.dirtyParams = true;
  }

  public setZoom(zoom: number): void {
    this.zoom = zoom;
    this.dirtyParams = true;
  }

  public setPreloadedUrl(url: string): void {
    this.preloadedUrl = url;
    if (this.sourceKind !== "upload") {
      this.loadUrl(url, "asset");
    }
  }

  public loadUrl(url: string, kind: VfxSourceKind = "asset"): void {
    this.revokeObjectUrl();
    this.loaded = false;
    this.sourceKind = kind;
    this.lastProcessedVideoTime = -1;
    this.dirtyParams = true;

    this.video.src = url;
    this.video.onloadeddata = () => {
      this.loaded = true;
      this.dirtyParams = true;
      this.video.play().catch(() => {});
    };
  }

  public loadFile(file: File): void {
    this.revokeObjectUrl();
    this.loaded = false;
    this.sourceKind = "upload";
    this.lastProcessedVideoTime = -1;
    this.dirtyParams = true;

    this.objectUrl = URL.createObjectURL(file);
    this.video.src = this.objectUrl;
    this.video.onloadeddata = () => {
      this.loaded = true;
      this.dirtyParams = true;
      this.video.play().catch(() => {});
    };
    if (this.mode === "canvas") {
      this.mode = this.defaultConfig.keyMode;
    }
  }

  /**
   * Khôi phục về tài nguyên mặc định (file trong public/assets/vfx nếu có, hoặc Canvas fallback).
   */
  public reset(): void {
    this.revokeObjectUrl();
    this.mode = this.defaultConfig.keyMode;
    this.threshold = this.defaultConfig.threshold;
    this.zoom = this.defaultConfig.zoom;
    this.lastProcessedVideoTime = -1;
    this.dirtyParams = true;

    if (this.preloadedUrl) {
      this.loadUrl(this.preloadedUrl, "asset");
    } else {
      this.loaded = false;
      this.sourceKind = "canvas";
      this.video.pause();
      this.video.removeAttribute("src");
      this.video.load();
      this.ctx.clearRect(0, 0, this.size, this.size);
    }
  }

  public isActiveVideo(): boolean {
    return this.loaded && this.mode !== "canvas" && this.video.readyState >= 2;
  }

  public ensurePlaying(): void {
    if (this.loaded && this.video.paused) {
      this.video.play().catch(() => {});
    }
  }

  public restart(): void {
    if (this.loaded) {
      try {
        this.video.currentTime = 0;
        this.lastProcessedVideoTime = -1;
        this.dirtyParams = true;
        this.video.play().catch(() => {});
      } catch {
        // Bỏ qua lỗi seek khi video chưa buffer xong
      }
    }
  }

  /**
   * Tách nền thời gian thực (Luma Key / Chroma Key + Spill Suppression + Circular Feather).
   * Bỏ qua việc đọc/ghi pixel nếu video frame chưa tiến và thông số slider không thay đổi.
   */
  public processFrame(): boolean {
    if (!this.isActiveVideo()) return false;
    const vw = this.video.videoWidth;
    const vh = this.video.videoHeight;
    if (!vw || !vh) return false;

    const currentTime = this.video.currentTime;
    if (!this.dirtyParams && currentTime === this.lastProcessedVideoTime) {
      return true;
    }
    this.lastProcessedVideoTime = currentTime;
    this.dirtyParams = false;

    const baseSide = Math.min(vw, vh);
    const cropSide = baseSide / Math.max(0.5, this.zoom);
    const sx = (vw - cropSide) * 0.5;
    const sy = (vh - cropSide) * 0.5;

    this.ctx.clearRect(0, 0, this.size, this.size);
    this.ctx.drawImage(this.video, sx, sy, cropSide, cropSide, 0, 0, this.size, this.size);

    const imgData = this.ctx.getImageData(0, 0, this.size, this.size);
    const data = imgData.data;
    const thresh = this.threshold;
    const isLuma = this.mode === "luma";
    const isChroma = this.mode === "chroma";
    const circLut = this.circularMaskLut;

    const lumaFeather = CONFIG.LUMA_FEATHER_WIDTH;
    const lumaMinUnpremult = CONFIG.LUMA_UNPREMULTIPLY_MIN_ALPHA;
    const chromaLowThresh = thresh * CONFIG.CHROMA_SOFTNESS_RATIO;
    const chromaInvSpan = 1 / Math.max(1, thresh - chromaLowThresh);
    const spillRetain = CONFIG.CHROMA_SPILL_RETAIN;
    const spillLumaComp = CONFIG.CHROMA_SPILL_LUMA_COMP;

    for (let i = 0; i < data.length; i += 4) {
      let r = data[i];
      let g = data[i + 1];
      let b = data[i + 2];
      let a = 255;

      if (isLuma) {
        // Hybrid perceptual + peak luminance giúp giữ rực rỡ màu xanh/cam và cắt sạch nền đen
        const maxC = r > g ? (r > b ? r : b) : g > b ? g : b;
        const perc = 0.2126 * r + 0.7152 * g + 0.0722 * b;
        const lum = 0.45 * maxC + 0.55 * perc;

        if (lum <= thresh) {
          a = 0;
        } else if (lum < thresh + lumaFeather) {
          const aNorm = smoothstep01((lum - thresh) / lumaFeather);
          a = Math.round(aNorm * 255);
          // Khử viền đen bán trong suốt (Un-premultiply RGB)
          if (aNorm > 0.02) {
            const invA = 1 / Math.max(lumaMinUnpremult, aNorm);
            r = Math.min(255, Math.round(r * invA));
            g = Math.min(255, Math.round(g * invA));
            b = Math.min(255, Math.round(b * invA));
            data[i] = r;
            data[i + 1] = g;
            data[i + 2] = b;
          }
        }
      } else if (isChroma) {
        // Kết hợp độ lệch tuyệt đối & tỉ lệ xanh chuẩn hóa để tách sạch cả vùng bóng xanh tối
        const maxRB = r > b ? r : b;
        const gDiff = g - maxRB;
        let greenScore = 0;
        if (gDiff > 0) {
          const gRatio = g > 12 ? gDiff / Math.max(24, g) : 0;
          greenScore = gDiff * 0.72 + gRatio * 95;
        }

        if (greenScore >= thresh) {
          a = 0;
        } else if (greenScore > chromaLowThresh) {
          const aNorm = smoothstep01((thresh - greenScore) * chromaInvSpan);
          a = Math.round(aNorm * 255);
        }

        // Khử ám xanh bảo toàn độ sáng (Luminance-preserving Spill Suppression)
        if (gDiff > 0 && a > 0) {
          const newG = maxRB + gDiff * spillRetain;
          const comp = gDiff * spillLumaComp;
          data[i] = Math.min(255, Math.round(r + comp));
          data[i + 1] = Math.round(newG);
          data[i + 2] = Math.min(255, Math.round(b + comp));
        }
      }

      if (circLut && a > 0) {
        const factor = circLut[i >> 2];
        if (factor < 1) {
          a = Math.round(a * factor);
        }
      }

      data[i + 3] = a;
    }

    this.ctx.putImageData(imgData, 0, 0);
    return true;
  }

  public renderToPreview(previewCanvas: HTMLCanvasElement): void {
    const pCtx = previewCanvas.getContext("2d");
    if (!pCtx) return;
    pCtx.clearRect(0, 0, previewCanvas.width, previewCanvas.height);
    if (this.isActiveVideo()) {
      pCtx.drawImage(this.canvas, 0, 0, previewCanvas.width, previewCanvas.height);
    }
  }

  private revokeObjectUrl(): void {
    if (this.objectUrl) {
      URL.revokeObjectURL(this.objectUrl);
      this.objectUrl = null;
    }
  }
}

export class VideoKeyedAssetManager {
  private readonly assets = new Map<VfxAssetId, VideoKeyedAsset>();

  constructor() {
    for (const entry of VFX_MANIFEST) {
      this.assets.set(entry.id, new VideoKeyedAsset(entry));
    }
  }

  public get(id: VfxAssetId): VideoKeyedAsset {
    const asset = this.assets.get(id);
    if (!asset) {
      throw new Error(`Không tìm thấy VFX asset: ${id}`);
    }
    return asset;
  }

  public getAll(): VideoKeyedAsset[] {
    return Array.from(this.assets.values());
  }

  public applyPreloadedUrls(urls: Partial<Record<VfxAssetId, string>>): void {
    for (const [id, url] of Object.entries(urls) as Array<[VfxAssetId, string | undefined]>) {
      if (url) {
        this.assets.get(id)?.setPreloadedUrl(url);
      }
    }
  }
}
