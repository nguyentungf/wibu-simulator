import {
  FaceLandmarker,
  FilesetResolver,
  HandLandmarker,
  ImageSegmenter,
  type FaceLandmarkerResult,
  type HandLandmarkerResult,
  type ImageSegmenterResult
} from "@mediapipe/tasks-vision";
import { CONFIG } from "../config/jutsuConfig";

export type DelegateType = "GPU" | "CPU";

export interface VisionFrameData {
  readonly isNewVideoFrame: boolean;
  readonly timestampMs: number;
  readonly handResult: HandLandmarkerResult | null;
  readonly faceResult: FaceLandmarkerResult | null;
}

let logFilterInstalled = false;

/**
 * Lọc các thông báo INFO/WARNING nội bộ từ TensorFlow Lite / MediaPipe WASM
 * (Emscripten mặc định đẩy C++ stderr vào console.error dù chỉ là log thông tin bình thường).
 */
export function installMediaPipeLogFilter(): void {
  if (logFilterInstalled) return;
  logFilterInstalled = true;

  const originalConsoleError = console.error.bind(console);
  console.error = (...args: unknown[]) => {
    const firstArg = typeof args[0] === "string" ? args[0] : "";
    if (
      firstArg.startsWith("INFO:") ||
      firstArg.includes("Created TensorFlow Lite XNNPACK delegate") ||
      firstArg.includes("All log messages before absl::InitializeLog()") ||
      /^[IW]\d{4}\s/.test(firstArg)
    ) {
      console.info(...args);
      return;
    }
    originalConsoleError(...args);
  };
}

async function createWithDelegateFallback<T>(
  createFn: (delegate: DelegateType) => Promise<T>
): Promise<{ model: T; delegate: DelegateType }> {
  try {
    const model = await createFn("GPU");
    return { model, delegate: "GPU" };
  } catch {
    const model = await createFn("CPU");
    return { model, delegate: "CPU" };
  }
}

export class VisionTracker {
  private handLandmarker: HandLandmarker | null = null;
  private faceLandmarker: FaceLandmarker | null = null;
  private imageSegmenter: ImageSegmenter | null = null;

  private lastVideoTime = -1;
  private lastTimestampMs = 0;
  private lastHandResult: HandLandmarkerResult | null = null;
  private lastFaceResult: FaceLandmarkerResult | null = null;

  constructor() {
    installMediaPipeLogFilter();
  }

  public async initialize(
    onProgress: (pct: number, text: string) => void
  ): Promise<{ usedGpu: boolean }> {
    onProgress(30, "Đang tải MediaPipe Vision WASM...");
    const vision = await FilesetResolver.forVisionTasks(CONFIG.WASM_PATH);

    onProgress(50, "Đang tải mô hình HandLandmarker...");
    const handRes = await createWithDelegateFallback((delegate) =>
      HandLandmarker.createFromOptions(vision, {
        baseOptions: { modelAssetPath: CONFIG.HAND_MODEL_URL, delegate },
        runningMode: "VIDEO",
        numHands: 2,
        minHandDetectionConfidence: 0.55,
        minHandPresenceConfidence: 0.5,
        minTrackingConfidence: 0.5
      })
    );
    this.handLandmarker = handRes.model;

    onProgress(72, "Đang tải mô hình FaceLandmarker...");
    const faceRes = await createWithDelegateFallback((delegate) =>
      FaceLandmarker.createFromOptions(vision, {
        baseOptions: { modelAssetPath: CONFIG.FACE_MODEL_URL, delegate },
        runningMode: "VIDEO",
        numFaces: 1,
        outputFaceBlendshapes: true,
        minFaceDetectionConfidence: 0.5,
        minFacePresenceConfidence: 0.5,
        minTrackingConfidence: 0.5
      })
    );
    this.faceLandmarker = faceRes.model;

    onProgress(90, "Đang tải mô hình ImageSegmenter (Tách nền)...");
    const segRes = await createWithDelegateFallback((delegate) =>
      ImageSegmenter.createFromOptions(vision, {
        baseOptions: { modelAssetPath: CONFIG.SEGMENTER_MODEL_URL, delegate },
        runningMode: "VIDEO",
        outputCategoryMask: false,
        outputConfidenceMasks: true
      })
    );
    this.imageSegmenter = segRes.model;

    return {
      usedGpu: handRes.delegate === "GPU" && faceRes.delegate === "GPU"
    };
  }

  /**
   * Đảm bảo timestamp luôn tăng chặt (strictly monotonic integer) cho MediaPipe VIDEO mode
   * và cache kết quả inference khi chưa có frame video mới.
   */
  public detectFrame(video: HTMLVideoElement, nowMs: number): VisionFrameData {
    let tsMs = Math.floor(nowMs);
    if (tsMs <= this.lastTimestampMs) {
      tsMs = this.lastTimestampMs + 1;
    }

    const isNewVideoFrame = video.currentTime !== this.lastVideoTime;
    if (isNewVideoFrame && this.handLandmarker && this.faceLandmarker) {
      this.lastVideoTime = video.currentTime;
      this.lastTimestampMs = tsMs;
      this.lastHandResult = this.handLandmarker.detectForVideo(video, tsMs);
      this.lastFaceResult = this.faceLandmarker.detectForVideo(video, tsMs);
    }

    return {
      isNewVideoFrame,
      timestampMs: tsMs,
      handResult: this.lastHandResult,
      faceResult: this.lastFaceResult
    };
  }

  public segmentFrame(video: HTMLVideoElement, tsMs: number): ImageSegmenterResult | null {
    if (!this.imageSegmenter) return null;
    if (tsMs > this.lastTimestampMs) {
      this.lastTimestampMs = tsMs;
    }
    return this.imageSegmenter.segmentForVideo(video, tsMs);
  }
}
