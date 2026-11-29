import { CONFIG } from "../config/jutsuConfig";

export interface KamuiParticle {
  angle: number;
  dist: number;
  speed: number;
  size: number;
}

export class KamuiDistortion {
  private readonly bufSize = CONFIG.KAMUI_BUF_SIZE;
  private readonly half: number;
  private readonly pixelCount: number;

  private readonly srcCanvas: HTMLCanvasElement;
  private readonly srcCtx: CanvasRenderingContext2D;
  private readonly dstCanvas: HTMLCanvasElement;
  private readonly dstCtx: CanvasRenderingContext2D;
  private readonly dstImgData: ImageData;

  private readonly lutR: Float32Array;
  private readonly lutAngle: Float32Array;
  private readonly particles: KamuiParticle[] = [];

  constructor() {
    this.half = this.bufSize / 2;
    this.pixelCount = this.bufSize * this.bufSize;

    this.srcCanvas = document.createElement("canvas");
    this.srcCanvas.width = this.bufSize;
    this.srcCanvas.height = this.bufSize;
    const sCtx = this.srcCanvas.getContext("2d", { willReadFrequently: true });

    this.dstCanvas = document.createElement("canvas");
    this.dstCanvas.width = this.bufSize;
    this.dstCanvas.height = this.bufSize;
    const dCtx = this.dstCanvas.getContext("2d");

    if (!sCtx || !dCtx) {
      throw new Error("Không thể khởi tạo offscreen buffer cho KamuiDistortion.");
    }

    this.srcCtx = sCtx;
    this.dstCtx = dCtx;
    this.dstImgData = this.dstCtx.createImageData(this.bufSize, this.bufSize);

    // Precompute bảng tra tọa độ cực (Polar LUT) một lần duy nhất
    this.lutR = new Float32Array(this.pixelCount);
    this.lutAngle = new Float32Array(this.pixelCount);
    for (let y = 0; y < this.bufSize; y++) {
      for (let x = 0; x < this.bufSize; x++) {
        const idx = y * this.bufSize + x;
        const dx = (x - this.half) / this.half;
        const dy = (y - this.half) / this.half;
        this.lutR[idx] = Math.hypot(dx, dy);
        this.lutAngle[idx] = Math.atan2(dy, dx);
      }
    }
  }

  public renderVortex(
    ctx: CanvasRenderingContext2D,
    canvasWidth: number,
    canvasHeight: number,
    cx: number,
    cy: number,
    strength: number,
    rotation: number,
    spawnParticles = true
  ): void {
    if (strength <= 0.02) {
      this.particles.length = 0;
      return;
    }

    const vortexRadius = Math.min(canvasWidth, canvasHeight) * (0.28 + 0.18 * strength);
    const srcX = cx - vortexRadius;
    const srcY = cy - vortexRadius;
    const srcSize = vortexRadius * 2;

    // 1. Lấy ảnh vùng xung quanh mắt đưa vào bộ đệm 192x192 để xoáy pixel (Twirl + Suction)
    this.srcCtx.clearRect(0, 0, this.bufSize, this.bufSize);
    this.srcCtx.drawImage(
      ctx.canvas,
      srcX,
      srcY,
      srcSize,
      srcSize,
      0,
      0,
      this.bufSize,
      this.bufSize
    );
    const srcData = this.srcCtx.getImageData(0, 0, this.bufSize, this.bufSize).data;
    const dstData = this.dstImgData.data;

    const maxTwist = CONFIG.KAMUI_TWIRL_STRENGTH * strength;
    const suction = 0.26 * strength;
    const half = this.half;
    const sizeMinus1 = this.bufSize - 1;

    for (let i = 0; i < this.pixelCount; i++) {
      const r = this.lutR[i];
      const dstIdx = i * 4;
      if (r >= 1.0) {
        dstData[dstIdx + 3] = 0;
        continue;
      }
      const falloff = (1 - r) * (1 - r);
      const angle = this.lutAngle[i] + maxTwist * falloff;
      const rSample = Math.min(0.995, r + suction * r * (1 - r));
      let sx = Math.round(half + Math.cos(angle) * rSample * half);
      let sy = Math.round(half + Math.sin(angle) * rSample * half);
      if (sx < 0) sx = 0;
      else if (sx > sizeMinus1) sx = sizeMinus1;
      if (sy < 0) sy = 0;
      else if (sy > sizeMinus1) sy = sizeMinus1;

      const srcIdx = (sy * this.bufSize + sx) * 4;
      dstData[dstIdx] = srcData[srcIdx];
      dstData[dstIdx + 1] = srcData[srcIdx + 1];
      dstData[dstIdx + 2] = srcData[srcIdx + 2];
      dstData[dstIdx + 3] = r > 0.85 ? Math.round(((1 - r) / 0.15) * 255) : 255;
    }

    this.dstCtx.putImageData(this.dstImgData, 0, 0);
    ctx.drawImage(this.dstCanvas, srcX, srcY, srcSize, srcSize);

    // 2. Vẽ các đường xoắn không gian
    ctx.save();
    ctx.translate(cx, cy);
    for (let s = 0; s < 5; s++) {
      ctx.save();
      ctx.rotate(rotation * 1.6 + (s * Math.PI * 2) / 5);
      ctx.strokeStyle =
        s % 2 === 0
          ? `rgba(225, 29, 72, ${0.32 * strength})`
          : `rgba(15, 23, 42, ${0.42 * strength})`;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      for (let step = 0; step <= 26; step++) {
        const t = step / 26;
        const a = t * Math.PI * 2.1;
        const rad = (1 - t) * vortexRadius * 0.92;
        const px = Math.cos(a) * rad;
        const py = Math.sin(a) * rad;
        if (step === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();

    // 3. Hạt ánh sáng bị hút vào tâm mắt
    if (spawnParticles && this.particles.length < 24) {
      this.particles.push({
        angle: Math.random() * Math.PI * 2,
        dist: vortexRadius * (0.65 + Math.random() * 0.45),
        speed: 0.08 + Math.random() * 0.1,
        size: 1.5 + Math.random() * 2.5
      });
    }

    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.angle += p.speed;
      p.dist *= 0.92;
      if (p.dist < 8) {
        this.particles.splice(i, 1);
        continue;
      }
      const px = cx + Math.cos(p.angle) * p.dist;
      const py = cy + Math.sin(p.angle) * p.dist;
      ctx.fillStyle = `rgba(251, 113, 133, ${(p.dist / vortexRadius) * strength})`;
      ctx.beginPath();
      ctx.arc(px, py, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}
