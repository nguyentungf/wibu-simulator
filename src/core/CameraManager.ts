export interface Point2D {
  x: number;
  y: number;
}

export interface NormalizedPoint {
  x: number;
  y: number;
  z?: number;
}

export interface ViewMetrics {
  drawX: number;
  drawY: number;
  drawW: number;
  drawH: number;
}

export class CameraManager {
  public readonly video: HTMLVideoElement;
  public readonly canvas: HTMLCanvasElement;
  public readonly ctx: CanvasRenderingContext2D;
  public readonly viewMetrics: ViewMetrics = {
    drawX: 0,
    drawY: 0,
    drawW: 1280,
    drawH: 720
  };

  private stream: MediaStream | null = null;
  private onResizeCallbacks: Array<(width: number, height: number) => void> = [];

  constructor(video: HTMLVideoElement, canvas: HTMLCanvasElement) {
    this.video = video;
    this.canvas = canvas;
    const context = canvas.getContext("2d", { alpha: false });
    if (!context) {
      throw new Error("Không thể khởi tạo Canvas 2D context.");
    }
    this.ctx = context;
    window.addEventListener("resize", this.handleWindowResize);
    this.resize();
  }

  public onResize(callback: (width: number, height: number) => void): void {
    this.onResizeCallbacks.push(callback);
    callback(this.canvas.width, this.canvas.height);
  }

  public async start(): Promise<void> {
    if (!navigator.mediaDevices?.getUserMedia) {
      throw new Error("Trình duyệt không hỗ trợ getUserMedia.");
    }
    this.stream = await navigator.mediaDevices.getUserMedia({
      video: {
        facingMode: "user",
        width: { ideal: 1280 },
        height: { ideal: 720 }
      },
      audio: false
    });
    this.video.srcObject = this.stream;
    await new Promise<void>((resolve) => {
      this.video.onloadedmetadata = () => resolve();
    });
    await this.video.play();
    this.resize();
  }

  public stop(): void {
    if (this.stream) {
      for (const track of this.stream.getTracks()) {
        track.stop();
      }
      this.stream = null;
    }
    window.removeEventListener("resize", this.handleWindowResize);
  }

  public resize(): void {
    this.canvas.width = window.innerWidth;
    this.canvas.height = window.innerHeight;
    this.computeVideoCoverMetrics();
    for (const cb of this.onResizeCallbacks) {
      cb(this.canvas.width, this.canvas.height);
    }
  }

  public computeVideoCoverMetrics(): void {
    const cw = this.canvas.width;
    const ch = this.canvas.height;
    const vw = this.video.videoWidth || 1280;
    const vh = this.video.videoHeight || 720;
    const scale = Math.max(cw / vw, ch / vh);
    this.viewMetrics.drawW = vw * scale;
    this.viewMetrics.drawH = vh * scale;
    this.viewMetrics.drawX = (cw - this.viewMetrics.drawW) * 0.5;
    this.viewMetrics.drawY = (ch - this.viewMetrics.drawH) * 0.5;
  }

  /**
   * Chuyển tọa độ chuẩn hóa [0..1] của MediaPipe sang tọa độ pixel trên Canvas (đã lật gương trục X).
   * Cho phép truyền `out` để tái sử dụng đối tượng trong vòng lặp 60 FPS, tránh cấp phát GC.
   */
  public toCanvasCoords(lm: NormalizedPoint, out: Point2D = { x: 0, y: 0 }): Point2D {
    out.x = this.viewMetrics.drawX + (1 - lm.x) * this.viewMetrics.drawW;
    out.y = this.viewMetrics.drawY + lm.y * this.viewMetrics.drawH;
    return out;
  }

  public drawVideoMirrored(
    targetCtx: CanvasRenderingContext2D,
    targetW: number
  ): void {
    targetCtx.save();
    targetCtx.translate(targetW, 0);
    targetCtx.scale(-1, 1);
    const mirroredDrawX = targetW - (this.viewMetrics.drawX + this.viewMetrics.drawW);
    targetCtx.drawImage(
      this.video,
      mirroredDrawX,
      this.viewMetrics.drawY,
      this.viewMetrics.drawW,
      this.viewMetrics.drawH
    );
    targetCtx.restore();
  }

  private readonly handleWindowResize = (): void => {
    this.resize();
  };
}
