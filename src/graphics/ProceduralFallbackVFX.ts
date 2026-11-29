import type { FaceLandmarkerResult, HandLandmarkerResult } from "@mediapipe/tasks-vision";
import {
  CONFIG,
  HAND_CONNECTIONS,
  LEFT_EYE_CONTOUR,
  RIGHT_EYE_CONTOUR
} from "../config/jutsuConfig";
import type { CameraManager, Point2D } from "../core/CameraManager";
import type { FaceLandmarks, JutsuState } from "../core/GestureRecognizer";
import { KamuiDistortion } from "./KamuiDistortion";
import type { PersonSegmenter } from "./PersonSegmenter";
import type { VideoKeyedAssetManager } from "./VideoKeyedAsset";

interface Shockwave {
  x: number;
  y: number;
  r: number;
  maxR: number;
  alpha: number;
}

interface RasenganParticle {
  angle: number;
  dist: number;
  prevX: number;
  prevY: number;
  speed: number;
  size: number;
  life: number;
  isWisp: boolean;
}

interface SmokeParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  grow: number;
  alpha: number;
  decay: number;
}

interface WindRipple {
  x: number;
  y: number;
  r: number;
  maxR: number;
  alpha: number;
}

interface ShinraWave {
  x: number;
  y: number;
  r: number;
  maxR: number;
  alpha: number;
  lineWidth: number;
  delayMs: number;
}

interface FireballFlame {
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  spin: number;
  radius: number;
  grow: number;
  life: number;
  decay: number;
}

interface FireballSmoke {
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  spin: number;
  radius: number;
  grow: number;
  life: number;
  decay: number;
}

interface FireballEmber {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  decay: number;
}

interface FireballRing {
  x: number;
  y: number;
  r: number;
  maxR: number;
  alpha: number;
}

interface ChidoriSpark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
}

interface SusanooFlame {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  life: number;
  decay: number;
}

const SHURIKEN_GHOST_LAYERS = [
  { offset: -0.24, opacity: 0.25 },
  { offset: -0.12, opacity: 0.45 },
  { offset: 0, opacity: 0.95 }
] as const;

const RASENGAN_RIBBONS = [
  { tilt: 0.32, dir: 1.25, baseAngle: 0.0, scaleR: 0.88, span: 1.45, thick: 0.068, bright: true },
  { tilt: 0.48, dir: -1.05, baseAngle: 0.9, scaleR: 0.82, span: 1.25, thick: 0.055, bright: false },
  { tilt: 0.64, dir: 1.45, baseAngle: 1.85, scaleR: 0.93, span: 1.55, thick: 0.05, bright: true },
  { tilt: 0.28, dir: -1.35, baseAngle: 2.75, scaleR: 0.74, span: 1.3, thick: 0.062, bright: false },
  { tilt: 0.56, dir: 0.98, baseAngle: 3.65, scaleR: 0.96, span: 1.15, thick: 0.044, bright: true },
  { tilt: 0.39, dir: -1.55, baseAngle: 4.5, scaleR: 0.68, span: 1.4, thick: 0.058, bright: true },
  { tilt: 0.72, dir: 1.18, baseAngle: 5.2, scaleR: 0.85, span: 1.2, thick: 0.042, bright: false },
  { tilt: 0.24, dir: 1.68, baseAngle: 1.2, scaleR: 0.58, span: 1.6, thick: 0.052, bright: true },
  { tilt: 0.52, dir: -1.28, baseAngle: 3.9, scaleR: 0.98, span: 1.05, thick: 0.036, bright: false },
  { tilt: 0.44, dir: 1.85, baseAngle: 5.7, scaleR: 0.5, span: 1.5, thick: 0.048, bright: true }
] as const;

const CLONE_OFFSETS_2 = [
  { dxRatio: -0.23, dyRatio: 0.02, scale: 0.92, alpha: 0.95 },
  { dxRatio: 0.23, dyRatio: 0.02, scale: 0.92, alpha: 0.95 }
] as const;

const CLONE_OFFSETS_4 = [
  { dxRatio: -0.34, dyRatio: 0.04, scale: 0.84, alpha: 0.86 },
  { dxRatio: 0.34, dyRatio: 0.04, scale: 0.84, alpha: 0.86 },
  { dxRatio: -0.2, dyRatio: 0.02, scale: 0.92, alpha: 0.95 },
  { dxRatio: 0.2, dyRatio: 0.02, scale: 0.92, alpha: 0.95 }
] as const;

export class ProceduralFallbackVFX {
  private readonly vfxAssets: VideoKeyedAssetManager;
  private readonly kamuiDistortion = new KamuiDistortion();

  private teleportAfterimageAlpha = 0;
  private readonly teleportShockwaves: Shockwave[] = [];

  private rasenganAngle = 0;
  private readonly rasenganParticles: RasenganParticle[] = [];
  private readonly rasenganAuraCanvas: HTMLCanvasElement;
  private readonly rasenganShellCanvas: HTMLCanvasElement;
  private readonly rasenganCoreCanvas: HTMLCanvasElement;

  private rasenshurikenAngle = 0;
  private readonly windRipples: WindRipple[] = [];

  private readonly smokeParticles: SmokeParticle[] = [];
  private smokeVideoRemainingFrames = 0;
  private smokeVideoCenters: Point2D[] = [];

  private fireballTime = 0;
  private readonly fireballFlames: FireballFlame[] = [];
  private readonly fireballSmokes: FireballSmoke[] = [];
  private readonly fireballEmbers: FireballEmber[] = [];
  private readonly fireballRings: FireballRing[] = [];
  private readonly fireSmokeCanvas: HTMLCanvasElement;
  private readonly fireFlameCanvas: HTMLCanvasElement;

  private chidoriFlashAlpha = 0;
  private readonly chidoriSparks: ChidoriSpark[] = [];

  private kamuiSuctionActive = false;
  private kamuiSuctionProgress = 0;
  private kamuiUnwindActive = false;
  private kamuiUnwindProgress = 0;
  private kamuiSuctionX = 0;
  private kamuiSuctionY = 0;

  private susanooTime = 0;
  private readonly susanooFlames: SusanooFlame[] = [];
  private readonly susanooAuraCanvas: HTMLCanvasElement;

  private readonly shinraWaves: ShinraWave[] = [];
  private shinraOriginX = 0;
  private shinraOriginY = 0;
  private shinraStartTime = 0;

  // Bộ đệm tái sử dụng cho tia sét Fractal (tránh cấp phát object mỗi frame)
  private readonly boltBuffer = new Float32Array(64);

  // Tọa độ tạm tái sử dụng trong vòng lặp render
  private readonly tmpEyeCenter: Point2D = { x: 0, y: 0 };
  private readonly tmpEdgePt: Point2D = { x: 0, y: 0 };
  private readonly tmpContourPt: Point2D = { x: 0, y: 0 };
  private readonly tmpDebugA: Point2D = { x: 0, y: 0 };
  private readonly tmpDebugB: Point2D = { x: 0, y: 0 };

  constructor(vfxAssets: VideoKeyedAssetManager) {
    this.vfxAssets = vfxAssets;
    this.rasenganAuraCanvas = this.createRasenganAuraTexture(256);
    this.rasenganShellCanvas = this.createRasenganShellTexture(256);
    this.rasenganCoreCanvas = this.createRasenganCoreTexture(128);
    this.fireSmokeCanvas = this.createFireSmokeTexture(192);
    this.fireFlameCanvas = this.createFireFlameTexture(192);
    this.susanooAuraCanvas = this.createSusanooAuraTexture(256);
  }

  public triggerTeleportShockwave(cx: number, cy: number, canvasW: number, canvasH: number): void {
    this.teleportAfterimageAlpha = 0.85;
    this.teleportShockwaves.push({
      x: cx,
      y: cy,
      r: 20,
      maxR: Math.max(canvasW, canvasH) * 0.55,
      alpha: 0.95
    });
  }

  public drawTeleportFX(ctx: CanvasRenderingContext2D, cutoutCanvas: HTMLCanvasElement): void {
    if (this.teleportAfterimageAlpha > 0.02) {
      ctx.save();
      ctx.globalAlpha = this.teleportAfterimageAlpha * 0.45;
      const jitterX = (Math.random() - 0.5) * 44;
      ctx.drawImage(cutoutCanvas, jitterX, 0);
      ctx.drawImage(cutoutCanvas, -jitterX * 0.6, -6);
      ctx.restore();
      this.teleportAfterimageAlpha *= 0.82;
    }

    for (let i = this.teleportShockwaves.length - 1; i >= 0; i--) {
      const sw = this.teleportShockwaves[i];
      sw.r += (sw.maxR - sw.r) * 0.22 + 16;
      sw.alpha -= 0.065;
      if (sw.alpha <= 0) {
        this.teleportShockwaves.splice(i, 1);
        continue;
      }
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      const grad = ctx.createRadialGradient(sw.x, sw.y, Math.max(1, sw.r * 0.72), sw.x, sw.y, sw.r);
      grad.addColorStop(0, "rgba(192, 132, 252, 0)");
      grad.addColorStop(0.75, `rgba(168, 85, 247, ${sw.alpha * 0.55})`);
      grad.addColorStop(0.92, `rgba(233, 213, 255, ${sw.alpha * 0.9})`);
      grad.addColorStop(1, "rgba(255, 255, 255, 0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(sw.x, sw.y, sw.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  public drawRasengan(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    radius: number,
    alpha: number,
    palmX = x,
    palmY = y,
    nx = 0,
    ny = -0.25,
    nz = -0.97
  ): void {
    if (alpha <= 0.01 || radius < 4) return;

    const rasenganAsset = this.vfxAssets.get("rasengan");
    if (rasenganAsset.isActiveVideo()) {
      rasenganAsset.ensurePlaying();
      rasenganAsset.processFrame();
      ctx.save();
      ctx.globalCompositeOperation = rasenganAsset.mode === "luma" ? "screen" : "source-over";
      ctx.globalAlpha = alpha;
      const size = radius * 3.0;
      ctx.drawImage(rasenganAsset.canvas, x - size * 0.5, y - size * 0.5, size, size);
      ctx.restore();
      return;
    }

    this.rasenganAngle += 0.24;
    const rot = this.rasenganAngle;
    const pulse = 1 + Math.sin(rot * 0.75) * 0.055;
    const diskAngle = Math.atan2(ny, nx) + Math.PI * 0.5;
    const diskSquash = Math.max(CONFIG.RASENGAN_DISK_MIN_SQUASH, Math.abs(nz));

    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.globalAlpha = alpha;

    // 0. Đốm sáng chakra phản chiếu trên lòng bàn tay theo đúng mặt phẳng nghiêng (giúp neo quả cầu nổi bên trên)
    ctx.save();
    ctx.translate(palmX, palmY);
    ctx.rotate(diskAngle);
    ctx.scale(1, diskSquash);
    const palmGlowR = radius * 1.15;
    const palmGlow = ctx.createRadialGradient(0, 0, palmGlowR * 0.05, 0, 0, palmGlowR);
    palmGlow.addColorStop(0, "rgba(224, 242, 254, 0.55)");
    palmGlow.addColorStop(0.45, "rgba(56, 189, 248, 0.34)");
    palmGlow.addColorStop(1, "rgba(14, 165, 233, 0)");
    ctx.fillStyle = palmGlow;
    ctx.beginPath();
    ctx.arc(0, 0, palmGlowR, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 1. Ánh sáng khí quyển & hào quang corona phủ rộng lên lòng bàn tay
    const auraSize = radius * 5.2 * pulse;
    ctx.drawImage(
      this.rasenganAuraCanvas,
      x - auraSize * 0.5,
      y - auraSize * 0.5,
      auraSize,
      auraSize
    );

    // 2. Lớp vỏ plasma 3D gồm 2 lớp xoáy nghịch chiều tạo độ sâu cuồn cuộn của chakra
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, radius * 1.03, 0, Math.PI * 2);
    ctx.clip();

    const shellSize = radius * 2.08;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot * 0.85);
    ctx.globalAlpha = alpha * 0.92;
    ctx.drawImage(this.rasenganShellCanvas, -shellSize * 0.5, -shellSize * 0.5, shellSize, shellSize);
    ctx.restore();

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(-rot * 1.32);
    ctx.scale(-1, 1);
    ctx.globalAlpha = alpha * 0.72;
    const innerShellSize = shellSize * 0.94;
    ctx.drawImage(
      this.rasenganShellCanvas,
      -innerShellSize * 0.5,
      -innerShellSize * 0.5,
      innerShellSize,
      innerShellSize
    );
    ctx.restore();

    // 3. Viền Fresnel sáng rực tạo khối cầu 3D
    const rimGrad = ctx.createRadialGradient(
      x - radius * 0.22,
      y - radius * 0.22,
      radius * 0.45,
      x,
      y,
      radius
    );
    rimGrad.addColorStop(0, "rgba(186, 230, 253, 0)");
    rimGrad.addColorStop(0.74, "rgba(56, 189, 248, 0.25)");
    rimGrad.addColorStop(0.92, "rgba(224, 242, 254, 0.78)");
    rimGrad.addColorStop(1, "rgba(255, 255, 255, 0.92)");
    ctx.fillStyle = rimGrad;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 4. Các dải lụa chakra đa trục 3D (Outer glow + lõi trắng chói)
    ctx.translate(x, y);
    ctx.lineCap = "round";
    for (let i = 0; i < RASENGAN_RIBBONS.length; i++) {
      const rb = RASENGAN_RIBBONS[i];
      const theta = rot * rb.dir + rb.baseAngle;
      const rArc = radius * rb.scaleR;
      ctx.save();
      ctx.rotate(theta);
      ctx.scale(1, rb.tilt);

      // Lớp hào quang xanh của dải xoáy
      ctx.strokeStyle = rb.bright ? "rgba(125, 211, 252, 0.65)" : "rgba(56, 189, 248, 0.52)";
      ctx.lineWidth = Math.max(2, radius * rb.thick * 1.9);
      ctx.beginPath();
      ctx.arc(0, 0, rArc, 0.15, 0.15 + rb.span);
      ctx.stroke();

      // Lõi trắng sắc nét bên trong dải xoáy
      ctx.strokeStyle = rb.bright ? "rgba(255, 255, 255, 0.94)" : "rgba(224, 242, 254, 0.84)";
      ctx.lineWidth = Math.max(1.1, radius * rb.thick * 0.72);
      ctx.beginPath();
      ctx.arc(0, 0, rArc, 0.25, 0.15 + rb.span * 0.92);
      ctx.stroke();
      ctx.restore();
    }

    // 5. Vòng áp suất không khí nén bên ngoài vỏ cầu (biến dạng theo phối cảnh mặt bàn tay)
    ctx.save();
    ctx.rotate(diskAngle);
    ctx.scale(1, Math.max(0.42, diskSquash));
    for (let i = 0; i < 4; i++) {
      const aStart = rot * (i % 2 === 0 ? 1.6 : -1.45) + i * 1.57;
      const rRing = radius * (1.14 + (i % 2) * 0.14);
      ctx.strokeStyle = i % 2 === 0 ? "rgba(186, 230, 253, 0.52)" : "rgba(125, 211, 252, 0.36)";
      ctx.lineWidth = Math.max(1.2, radius * 0.025);
      ctx.beginPath();
      ctx.arc(0, 0, rRing, aStart, aStart + 0.85);
      ctx.stroke();
    }
    ctx.restore();

    // 6. Hạt năng lượng & vệt tia chakra xoáy tốc độ cao
    while (this.rasenganParticles.length < 44) {
      const angle = Math.random() * Math.PI * 2;
      const isWisp = Math.random() < 0.35;
      const dist = isWisp
        ? radius * (0.85 + Math.random() * 0.35)
        : radius * (0.45 + Math.random() * 0.95);
      this.rasenganParticles.push({
        angle,
        dist,
        prevX: Math.cos(angle) * dist,
        prevY: Math.sin(angle) * dist,
        speed: (0.14 + Math.random() * 0.22) * (Math.random() < 0.18 ? -1 : 1),
        size: 1.3 + Math.random() * 2.4,
        life: 0.75 + Math.random() * 0.25,
        isWisp
      });
    }

    for (let i = this.rasenganParticles.length - 1; i >= 0; i--) {
      const p = this.rasenganParticles[i];
      p.prevX = Math.cos(p.angle) * p.dist;
      p.prevY = Math.sin(p.angle) * p.dist;
      p.angle += p.speed;
      p.dist *= p.isWisp ? 1.022 : 0.968;
      p.life -= p.isWisp ? 0.038 : 0.028;

      if (p.life <= 0 || p.dist < 4 || p.dist > radius * 2.2) {
        this.rasenganParticles.splice(i, 1);
        continue;
      }

      const px = Math.cos(p.angle) * p.dist;
      const py = Math.sin(p.angle) * p.dist;
      ctx.strokeStyle = p.isWisp
        ? `rgba(125, 211, 252, ${p.life * 0.85})`
        : `rgba(240, 249, 255, ${p.life * 0.95})`;
      ctx.lineWidth = p.size;
      ctx.beginPath();
      ctx.moveTo(p.prevX, p.prevY);
      ctx.lineTo(px, py);
      ctx.stroke();
    }

    // 7. Lõi trắng chói siêu nén trung tâm + tia sáng lóe
    const coreSize = radius * 1.12 * pulse;
    ctx.drawImage(
      this.rasenganCoreCanvas,
      -coreSize * 0.5,
      -coreSize * 0.5,
      coreSize,
      coreSize
    );

    ctx.restore();
  }

  private createRasenganAuraTexture(size: number): HTMLCanvasElement {
    const c = document.createElement("canvas");
    c.width = size;
    c.height = size;
    const gCtx = c.getContext("2d");
    if (!gCtx) return c;

    const half = size * 0.5;
    const grad = gCtx.createRadialGradient(half, half, half * 0.04, half, half, half);
    grad.addColorStop(0, "rgba(255, 255, 255, 0.9)");
    grad.addColorStop(0.18, "rgba(186, 230, 253, 0.72)");
    grad.addColorStop(0.38, "rgba(56, 189, 248, 0.42)");
    grad.addColorStop(0.65, "rgba(14, 165, 233, 0.16)");
    grad.addColorStop(1, "rgba(2, 132, 199, 0)");
    gCtx.fillStyle = grad;
    gCtx.fillRect(0, 0, size, size);

    // Tia sáng corona mảnh tỏa nhẹ từ tâm
    gCtx.save();
    gCtx.translate(half, half);
    for (let i = 0; i < 16; i++) {
      gCtx.rotate((Math.PI * 2) / 16);
      const rayGrad = gCtx.createLinearGradient(0, 0, half * 0.92, 0);
      rayGrad.addColorStop(0, "rgba(224, 242, 254, 0.25)");
      rayGrad.addColorStop(0.5, "rgba(56, 189, 248, 0.08)");
      rayGrad.addColorStop(1, "rgba(56, 189, 248, 0)");
      gCtx.fillStyle = rayGrad;
      gCtx.beginPath();
      gCtx.moveTo(0, -1.5);
      gCtx.lineTo(half * 0.92, -6);
      gCtx.lineTo(half * 0.92, 6);
      gCtx.lineTo(0, 1.5);
      gCtx.closePath();
      gCtx.fill();
    }
    gCtx.restore();
    return c;
  }

  private createRasenganShellTexture(size: number): HTMLCanvasElement {
    const c = document.createElement("canvas");
    c.width = size;
    c.height = size;
    const gCtx = c.getContext("2d");
    if (!gCtx) return c;

    const half = size * 0.5;
    gCtx.save();
    gCtx.beginPath();
    gCtx.arc(half, half, half * 0.98, 0, Math.PI * 2);
    gCtx.clip();

    // Nền cầu năng lượng chuyển sắc từ tâm sáng ra vỏ xanh đậm
    const baseGrad = gCtx.createRadialGradient(
      half * 0.9,
      half * 0.9,
      half * 0.05,
      half,
      half,
      half
    );
    baseGrad.addColorStop(0, "rgba(255, 255, 255, 0.95)");
    baseGrad.addColorStop(0.35, "rgba(186, 230, 253, 0.82)");
    baseGrad.addColorStop(0.7, "rgba(14, 165, 233, 0.55)");
    baseGrad.addColorStop(0.95, "rgba(3, 105, 161, 0.35)");
    baseGrad.addColorStop(1, "rgba(2, 132, 199, 0)");
    gCtx.fillStyle = baseGrad;
    gCtx.fillRect(0, 0, size, size);

    // Các dải xoắn ốc plasma khắc sâu bên trong cầu
    gCtx.translate(half, half);
    gCtx.globalCompositeOperation = "lighter";
    for (let arm = 0; arm < 14; arm++) {
      gCtx.save();
      gCtx.rotate((arm * Math.PI * 2) / 14);
      gCtx.strokeStyle = arm % 2 === 0 ? "rgba(240, 249, 255, 0.36)" : "rgba(56, 189, 248, 0.34)";
      gCtx.lineWidth = arm % 3 === 0 ? 5.5 : 3.2;
      gCtx.lineCap = "round";
      gCtx.beginPath();
      for (let s = 0; s <= 24; s++) {
        const t = s / 24;
        const angle = t * Math.PI * 1.45;
        const rad = t * half * 0.96;
        const px = Math.cos(angle) * rad;
        const py = Math.sin(angle) * rad;
        if (s === 0) gCtx.moveTo(px, py);
        else gCtx.lineTo(px, py);
      }
      gCtx.stroke();
      gCtx.restore();
    }

    // Đám mây nhiễu chakra mềm tạo cảm giác khí nén chuyển động
    for (let i = 0; i < 22; i++) {
      const a = (i / 22) * Math.PI * 2 + (i % 3) * 0.4;
      const dist = half * (0.28 + ((i * 37) % 100) / 160);
      const px = Math.cos(a) * dist;
      const py = Math.sin(a) * dist;
      const blobR = half * (0.14 + (i % 4) * 0.045);
      const blob = gCtx.createRadialGradient(px, py, 1, px, py, blobR);
      blob.addColorStop(0, "rgba(224, 242, 254, 0.28)");
      blob.addColorStop(1, "rgba(56, 189, 248, 0)");
      gCtx.fillStyle = blob;
      gCtx.beginPath();
      gCtx.arc(px, py, blobR, 0, Math.PI * 2);
      gCtx.fill();
    }

    gCtx.restore();
    return c;
  }

  private createRasenganCoreTexture(size: number): HTMLCanvasElement {
    const c = document.createElement("canvas");
    c.width = size;
    c.height = size;
    const gCtx = c.getContext("2d");
    if (!gCtx) return c;

    const half = size * 0.5;
    const coreGrad = gCtx.createRadialGradient(half, half, 1, half, half, half);
    coreGrad.addColorStop(0, "rgba(255, 255, 255, 1)");
    coreGrad.addColorStop(0.28, "rgba(240, 249, 255, 0.98)");
    coreGrad.addColorStop(0.58, "rgba(125, 211, 252, 0.65)");
    coreGrad.addColorStop(1, "rgba(56, 189, 248, 0)");
    gCtx.fillStyle = coreGrad;
    gCtx.fillRect(0, 0, size, size);

    // Chữ thập lóe sáng (anamorphic star flare) nhẹ ở tâm cầu
    gCtx.save();
    gCtx.translate(half, half);
    gCtx.globalCompositeOperation = "lighter";
    for (let i = 0; i < 2; i++) {
      gCtx.rotate(Math.PI * 0.5);
      const flare = gCtx.createLinearGradient(-half * 0.9, 0, half * 0.9, 0);
      flare.addColorStop(0, "rgba(255, 255, 255, 0)");
      flare.addColorStop(0.5, "rgba(255, 255, 255, 0.72)");
      flare.addColorStop(1, "rgba(255, 255, 255, 0)");
      gCtx.fillStyle = flare;
      gCtx.beginPath();
      gCtx.ellipse(0, 0, half * 0.88, half * 0.08, 0, 0, Math.PI * 2);
      gCtx.fill();
    }
    gCtx.restore();
    return c;
  }

  public spawnSmokeBurst(cx: number, cy: number, count = 22): void {
    const smokeAsset = this.vfxAssets.get("smoke");
    if (smokeAsset.isActiveVideo()) {
      smokeAsset.restart();
      this.smokeVideoRemainingFrames = 36;
      this.smokeVideoCenters.push({ x: cx, y: cy });
      if (this.smokeVideoCenters.length > 6) {
        this.smokeVideoCenters.shift();
      }
      return;
    }

    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 2.5 + Math.random() * 9;
      this.smokeParticles.push({
        x: cx + (Math.random() - 0.5) * 70,
        y: cy + (Math.random() - 0.5) * 140,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 1.2,
        radius: 36 + Math.random() * 56,
        grow: 1.4 + Math.random() * 1.8,
        alpha: 0.85 + Math.random() * 0.15,
        decay: 0.018 + Math.random() * 0.014
      });
    }
  }

  public spawnCloneSmokeGroup(canvasW: number, canvasH: number, cloneCount: 2 | 4, density = 24): void {
    this.smokeVideoCenters = [];
    const cy = canvasH * 0.58;
    this.spawnSmokeBurst(canvasW * 0.26, cy, density);
    this.spawnSmokeBurst(canvasW * 0.74, cy, density);
    if (cloneCount === 4) {
      this.spawnSmokeBurst(canvasW * 0.14, cy + 20, Math.max(12, density - 6));
      this.spawnSmokeBurst(canvasW * 0.86, cy + 20, Math.max(12, density - 6));
    }
  }

  public drawSmokeFX(ctx: CanvasRenderingContext2D): void {
    const smokeAsset = this.vfxAssets.get("smoke");
    if (this.smokeVideoRemainingFrames > 0 && smokeAsset.isActiveVideo()) {
      smokeAsset.ensurePlaying();
      smokeAsset.processFrame();
      ctx.save();
      ctx.globalCompositeOperation = smokeAsset.mode === "luma" ? "screen" : "source-over";
      ctx.globalAlpha = Math.min(1, this.smokeVideoRemainingFrames / 12);
      const size = Math.min(ctx.canvas.width, ctx.canvas.height) * 0.42;
      for (let i = 0; i < this.smokeVideoCenters.length; i++) {
        const c = this.smokeVideoCenters[i];
        ctx.drawImage(smokeAsset.canvas, c.x - size * 0.5, c.y - size * 0.5, size, size);
      }
      ctx.restore();
      this.smokeVideoRemainingFrames--;
      if (this.smokeVideoRemainingFrames <= 0) {
        this.smokeVideoCenters = [];
      }
    }

    if (this.smokeParticles.length === 0) return;
    ctx.save();
    for (let i = this.smokeParticles.length - 1; i >= 0; i--) {
      const s = this.smokeParticles[i];
      s.x += s.vx;
      s.y += s.vy;
      s.vx *= 0.94;
      s.vy *= 0.94;
      s.radius += s.grow;
      s.alpha -= s.decay;
      if (s.alpha <= 0) {
        this.smokeParticles.splice(i, 1);
        continue;
      }
      const grad = ctx.createRadialGradient(s.x, s.y, s.radius * 0.15, s.x, s.y, s.radius);
      grad.addColorStop(0, `rgba(255, 255, 255, ${s.alpha * 0.92})`);
      grad.addColorStop(0.55, `rgba(226, 232, 240, ${s.alpha * 0.65})`);
      grad.addColorStop(1, "rgba(203, 213, 225, 0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  public drawShadowClones(
    ctx: CanvasRenderingContext2D,
    personSegmenter: PersonSegmenter,
    cloneCount: 2 | 4,
    cloneAlpha: number
  ): void {
    if (cloneAlpha <= 0.01) return;
    const w = ctx.canvas.width;
    const h = ctx.canvas.height;
    const offsets = cloneCount === 4 ? CLONE_OFFSETS_4 : CLONE_OFFSETS_2;

    ctx.save();
    for (let i = 0; i < offsets.length; i++) {
      const c = offsets[i];
      ctx.save();
      ctx.globalAlpha = cloneAlpha * c.alpha;
      const dw = w * c.scale;
      const dh = h * c.scale;
      const x = (w - dw) * 0.5 + w * c.dxRatio;
      const y = h - dh + h * c.dyRatio;
      ctx.drawImage(personSegmenter.cutoutCanvas, x, y, dw, dh);
      ctx.restore();
    }
    ctx.restore();
  }

  public drawItachiMangekyou(
    ctx: CanvasRenderingContext2D,
    faceLandmarks: FaceLandmarks,
    irisCenterIdx: number,
    irisEdgeIndices: readonly number[],
    contourIndices: readonly number[],
    rotation: number,
    camera: CameraManager
  ): void {
    const center = camera.toCanvasCoords(faceLandmarks[irisCenterIdx], this.tmpEyeCenter);
    let sumR = 0;
    for (let i = 0; i < irisEdgeIndices.length; i++) {
      const pt = camera.toCanvasCoords(faceLandmarks[irisEdgeIndices[i]], this.tmpEdgePt);
      sumR += Math.hypot(pt.x - center.x, pt.y - center.y);
    }
    const radius = (sumR / irisEdgeIndices.length) * CONFIG.SHARINGAN_SCALE;
    if (radius < 3) return;

    ctx.save();
    ctx.beginPath();
    for (let i = 0; i < contourIndices.length; i++) {
      const pt = camera.toCanvasCoords(faceLandmarks[contourIndices[i]], this.tmpContourPt);
      if (i === 0) ctx.moveTo(pt.x, pt.y);
      else ctx.lineTo(pt.x, pt.y);
    }
    ctx.closePath();
    ctx.clip();

    ctx.translate(center.x, center.y);
    ctx.rotate(rotation);

    const sharinganAsset = this.vfxAssets.get("sharingan");
    if (sharinganAsset.isActiveVideo()) {
      const d = radius * 2.15;
      ctx.drawImage(sharinganAsset.canvas, -d * 0.5, -d * 0.5, d, d);
      ctx.restore();
      return;
    }

    const bgGrad = ctx.createRadialGradient(0, 0, radius * 0.1, 0, 0, radius);
    bgGrad.addColorStop(0, "#ef4444");
    bgGrad.addColorStop(0.65, "#b91c1c");
    bgGrad.addColorStop(1, "#450a0a");
    ctx.fillStyle = bgGrad;
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = "#09090b";
    ctx.lineWidth = Math.max(1.2, radius * 0.12);
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.94, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = "#09090b";
    for (let i = 0; i < 3; i++) {
      ctx.save();
      ctx.rotate((i * Math.PI * 2) / 3);
      ctx.beginPath();
      ctx.moveTo(0, -radius * 0.92);
      ctx.bezierCurveTo(
        radius * 0.62,
        -radius * 0.52,
        radius * 0.66,
        radius * 0.12,
        radius * 0.14,
        radius * 0.22
      );
      ctx.bezierCurveTo(
        radius * 0.34,
        -radius * 0.14,
        radius * 0.24,
        -radius * 0.52,
        0,
        -radius * 0.92
      );
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    ctx.fillStyle = "#09090b";
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.24, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#dc2626";
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.08, 0, Math.PI * 2);
    ctx.fill();

    ctx.rotate(-rotation);
    ctx.fillStyle = "rgba(255, 255, 255, 0.55)";
    ctx.beginPath();
    ctx.arc(-radius * 0.28, -radius * 0.28, radius * 0.13, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  public drawRinnegan(
    ctx: CanvasRenderingContext2D,
    faceLandmarks: FaceLandmarks,
    irisCenterIdx: number,
    irisEdgeIndices: readonly number[],
    contourIndices: readonly number[],
    pulsePhase: number,
    camera: CameraManager
  ): void {
    const center = camera.toCanvasCoords(faceLandmarks[irisCenterIdx], this.tmpEyeCenter);
    let sumR = 0;
    for (let i = 0; i < irisEdgeIndices.length; i++) {
      const pt = camera.toCanvasCoords(faceLandmarks[irisEdgeIndices[i]], this.tmpEdgePt);
      sumR += Math.hypot(pt.x - center.x, pt.y - center.y);
    }
    const radius = (sumR / irisEdgeIndices.length) * CONFIG.RINNEGAN_SCALE;
    if (radius < 3) return;

    ctx.save();
    // Cắt gọn theo đường viền mí mắt
    ctx.beginPath();
    for (let i = 0; i < contourIndices.length; i++) {
      const pt = camera.toCanvasCoords(faceLandmarks[contourIndices[i]], this.tmpContourPt);
      if (i === 0) ctx.moveTo(pt.x, pt.y);
      else ctx.lineTo(pt.x, pt.y);
    }
    ctx.closePath();
    ctx.clip();

    ctx.translate(center.x, center.y);

    const rinneganAsset = this.vfxAssets.get("rinnegan");
    if (rinneganAsset.isActiveVideo()) {
      const d = radius * 2.15;
      ctx.drawImage(rinneganAsset.canvas, -d * 0.5, -d * 0.5, d, d);
      ctx.restore();
      return;
    }

    // 1. Nền tròng mắt tím nhạt - oải hương đặc trưng phủ toàn vùng mống mắt
    const pulse = 1 + Math.sin(pulsePhase) * 0.035;
    const irisGrad = ctx.createRadialGradient(0, 0, radius * 0.08, 0, 0, radius * 1.15);
    irisGrad.addColorStop(0, "#f5f3ff");
    irisGrad.addColorStop(0.45, "#c4b5fd");
    irisGrad.addColorStop(0.82, "#8b5cf6");
    irisGrad.addColorStop(1, "#4c1d95");
    ctx.fillStyle = irisGrad;
    ctx.beginPath();
    ctx.arc(0, 0, radius * 1.15, 0, Math.PI * 2);
    ctx.fill();

    // 2. Các vòng đồng tâm đặc trưng của Luân Hồi Nhãn (6 vòng mảnh lan từ đồng tử)
    const ringRatios = [0.94, 0.77, 0.6, 0.44, 0.28];
    ctx.strokeStyle = "rgba(30, 27, 75, 0.92)";
    for (let i = 0; i < ringRatios.length; i++) {
      const rRing = radius * ringRatios[i] * pulse;
      ctx.lineWidth = Math.max(1.0, radius * (i === 0 ? 0.085 : 0.055));
      ctx.beginPath();
      ctx.arc(0, 0, rRing, 0, Math.PI * 2);
      ctx.stroke();
    }

    // 3. Đồng tử đen nhỏ ở chính giữa
    ctx.fillStyle = "#09090b";
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.13, 0, Math.PI * 2);
    ctx.fill();

    // 4. Điểm phản chiếu ánh sáng trên giác mạc
    ctx.fillStyle = "rgba(255, 255, 255, 0.58)";
    ctx.beginPath();
    ctx.arc(-radius * 0.28, -radius * 0.28, radius * 0.12, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  public drawRasenshuriken(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    radius: number,
    alpha: number,
    level: number,
    nx = 0,
    ny = -0.25,
    nz = -0.97
  ): void {
    if (alpha <= 0.01 || level <= 0.01 || radius < 5) return;

    const shurikenAsset = this.vfxAssets.get("rasenshuriken");
    if (shurikenAsset.isActiveVideo()) {
      shurikenAsset.ensurePlaying();
      shurikenAsset.processFrame();
      ctx.save();
      ctx.globalCompositeOperation = shurikenAsset.mode === "luma" ? "screen" : "source-over";
      ctx.globalAlpha = alpha * level;
      const size = radius * (5.2 + 1.4 * level);
      ctx.drawImage(shurikenAsset.canvas, x - size * 0.5, y - size * 0.5, size, size);
      ctx.restore();
      return;
    }

    this.rasenshurikenAngle += 0.52;
    const rot = this.rasenshurikenAngle;
    const bladeSpan = radius * (2.55 + 0.75 * level);
    const diskAngle = Math.atan2(ny, nx) + Math.PI * 0.5;
    const diskSquash = Math.max(CONFIG.RASENGAN_DISK_MIN_SQUASH, Math.abs(nz));

    if (Math.random() < 0.32 && this.windRipples.length < 8) {
      this.windRipples.push({
        x,
        y,
        r: radius * 0.9,
        maxR: bladeSpan * 1.45,
        alpha: 0.75 * level
      });
    }

    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.globalAlpha = alpha * level;

    // Chiếu toàn bộ đĩa gió Rasenshuriken theo phối cảnh nghiêng của lòng bàn tay
    ctx.translate(x, y);
    ctx.rotate(diskAngle);
    ctx.scale(1, diskSquash);

    for (let i = this.windRipples.length - 1; i >= 0; i--) {
      const wr = this.windRipples[i];
      wr.r += (wr.maxR - wr.r) * 0.16 + 4;
      wr.alpha -= 0.045;
      if (wr.alpha <= 0) {
        this.windRipples.splice(i, 1);
        continue;
      }
      ctx.save();
      ctx.strokeStyle = `rgba(186, 230, 253, ${wr.alpha * 0.65})`;
      ctx.lineWidth = Math.max(1.5, 5 * wr.alpha);
      ctx.setLineDash([16, 10]);
      ctx.beginPath();
      ctx.arc(0, 0, wr.r, rot * 0.5, rot * 0.5 + Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    const diskGrad = ctx.createRadialGradient(0, 0, radius * 0.5, 0, 0, bladeSpan * 1.05);
    diskGrad.addColorStop(0, "rgba(255, 255, 255, 0.55)");
    diskGrad.addColorStop(0.45, "rgba(125, 211, 252, 0.32)");
    diskGrad.addColorStop(0.8, "rgba(56, 189, 248, 0.16)");
    diskGrad.addColorStop(1, "rgba(14, 165, 233, 0)");
    ctx.fillStyle = diskGrad;
    ctx.beginPath();
    ctx.arc(0, 0, bladeSpan * 1.05, 0, Math.PI * 2);
    ctx.fill();

    for (let l = 0; l < SHURIKEN_GHOST_LAYERS.length; l++) {
      const layer = SHURIKEN_GHOST_LAYERS[l];
      ctx.save();
      ctx.rotate(rot + layer.offset);
      for (let i = 0; i < 4; i++) {
        ctx.save();
        ctx.rotate((i * Math.PI) / 2);

        const bladeGrad = ctx.createLinearGradient(0, 0, bladeSpan, 0);
        bladeGrad.addColorStop(0, `rgba(255, 255, 255, ${layer.opacity})`);
        bladeGrad.addColorStop(0.5, `rgba(186, 230, 253, ${layer.opacity * 0.88})`);
        bladeGrad.addColorStop(1, `rgba(56, 189, 248, ${layer.opacity * 0.15})`);

        ctx.fillStyle = bladeGrad;
        ctx.beginPath();
        ctx.moveTo(radius * 0.45, -radius * 0.18);
        ctx.quadraticCurveTo(bladeSpan * 0.52, -radius * 0.65, bladeSpan, -radius * 0.08);
        ctx.quadraticCurveTo(bladeSpan * 0.62, radius * 0.34, radius * 0.45, radius * 0.28);
        ctx.closePath();
        ctx.fill();

        if (layer.offset === 0) {
          ctx.strokeStyle = "rgba(255, 255, 255, 0.92)";
          ctx.lineWidth = Math.max(1.5, radius * 0.04);
          ctx.stroke();
        }
        ctx.restore();
      }
      ctx.restore();
    }

    for (let i = 0; i < 8; i++) {
      const a = -rot * 1.4 + (i * Math.PI) / 4;
      ctx.strokeStyle = "rgba(224, 242, 254, 0.72)";
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(0, 0, radius * (1.25 + (i % 3) * 0.42), a, a + 0.55);
      ctx.stroke();
    }
    ctx.restore();
  }

  public spawnFireballParticles(
    ox: number,
    oy: number,
    dirX: number,
    dirY: number,
    charge: number
  ): void {
    // Khói muội than & tro nóng cuộn ở rìa ngọn lửa tạo chiều sâu sậm màu chân thực
    const smokeCount = 2 + Math.floor(charge * 2);
    for (let i = 0; i < smokeCount; i++) {
      if (this.fireballSmokes.length >= 64) break;
      const spread = (Math.random() - 0.5) * 0.85;
      const speed = 3.2 + Math.random() * 4.5 + charge * 4;
      this.fireballSmokes.push({
        x: ox + dirX * (28 + charge * 32) + (Math.random() - 0.5) * 34,
        y: oy + dirY * (20 + charge * 22) + (Math.random() - 0.5) * 28,
        vx: dirX * speed * 1.55 + Math.cos(spread) * (Math.random() - 0.5) * 5.2,
        vy: dirY * speed * 1.2 - 1.4 + (Math.random() - 0.5) * 4.2,
        angle: Math.random() * Math.PI * 2,
        spin: (Math.random() - 0.5) * 0.09,
        radius: (28 + Math.random() * 34) * (0.7 + charge * 0.95),
        grow: 2.4 + Math.random() * 2.2,
        life: 0.88 + Math.random() * 0.12,
        decay: 0.022 + Math.random() * 0.015
      });
    }

    // Các lưỡi lửa xoáy đậm màu đỏ thẫm - cam cháy
    const count = 4 + Math.floor(charge * 4);
    for (let i = 0; i < count; i++) {
      if (this.fireballFlames.length >= 110) break;
      const spread = (Math.random() - 0.5) * 0.6;
      const speed = 4.2 + Math.random() * 6.5 + charge * 5.2;
      const vx = dirX * speed * 1.85 + Math.cos(spread) * (Math.random() - 0.5) * 4.8;
      const vy = dirY * speed * 1.45 - 1.15 + (Math.random() - 0.5) * 4.4;
      this.fireballFlames.push({
        x: ox + dirX * 20 + (Math.random() - 0.5) * 22,
        y: oy + dirY * 15 + (Math.random() - 0.5) * 20,
        vx,
        vy,
        angle: Math.atan2(vy, vx) + (Math.random() - 0.5) * 0.6,
        spin: (Math.random() - 0.5) * 0.16,
        radius: (20 + Math.random() * 26) * (0.65 + charge * 0.92),
        grow: 2.0 + Math.random() * 2.1,
        life: 1,
        decay: 0.03 + Math.random() * 0.022
      });
    }

    // Tàn lửa đỏ cam bay xoáy theo luồng khí nóng
    for (let i = 0; i < 6; i++) {
      if (this.fireballEmbers.length >= 120) break;
      const speed = 7 + Math.random() * 11;
      this.fireballEmbers.push({
        x: ox + dirX * 16 + (Math.random() - 0.5) * 36,
        y: oy + dirY * 12 + (Math.random() - 0.5) * 26,
        vx: dirX * speed * 2.1 + (Math.random() - 0.5) * 10,
        vy: dirY * speed * 1.5 - 2.6 + (Math.random() - 0.5) * 8,
        size: 1.8 + Math.random() * 3.6,
        life: 1,
        decay: 0.022 + Math.random() * 0.018
      });
    }

    if (Math.random() < 0.24 && this.fireballRings.length < 6) {
      this.fireballRings.push({
        x: ox + dirX * 52,
        y: oy + dirY * 36,
        r: 24,
        maxR: 155 + charge * 135,
        alpha: 0.68
      });
    }
  }

  public drawFireballFX(ctx: CanvasRenderingContext2D, state: JutsuState): void {
    const fireballAsset = this.vfxAssets.get("fireball");
    if (state.fireballCharge > 0.02 && fireballAsset.isActiveVideo()) {
      fireballAsset.ensurePlaying();
      fireballAsset.processFrame();
      const cx = state.fireballOriginX + state.fireballDirX * (70 + state.fireballCharge * 90);
      const cy = state.fireballOriginY + state.fireballDirY * (45 + state.fireballCharge * 55);
      const size = 180 + state.fireballCharge * 260;
      ctx.save();
      ctx.globalCompositeOperation = fireballAsset.mode === "luma" ? "screen" : "source-over";
      ctx.globalAlpha = Math.min(1, state.fireballCharge * 1.15);
      ctx.translate(cx, cy);
      ctx.rotate(Math.atan2(state.fireballDirY, state.fireballDirX));
      ctx.drawImage(fireballAsset.canvas, -size * 0.5, -size * 0.5, size, size);
      ctx.restore();
      return;
    }

    const hasParticles =
      state.fireballCharge > 0.02 ||
      this.fireballFlames.length > 0 ||
      this.fireballSmokes.length > 0 ||
      this.fireballEmbers.length > 0 ||
      this.fireballRings.length > 0;
    if (!hasParticles) return;

    this.fireballTime += 0.14;
    const tAnim = this.fireballTime;

    // -------------------------------------------------------------------------
    // LỚP 1 (source-over): Khói muội & thân lửa đỏ thẫm đậm đặc (không bị cháy trắng)
    // -------------------------------------------------------------------------
    ctx.save();
    ctx.globalCompositeOperation = "source-over";

    for (let i = this.fireballSmokes.length - 1; i >= 0; i--) {
      const s = this.fireballSmokes[i];
      s.x += s.vx;
      s.y += s.vy;
      s.vx *= 0.965;
      s.vy -= 0.09;
      s.angle += s.spin;
      s.radius += s.grow;
      s.life -= s.decay;
      if (s.life <= 0) {
        this.fireballSmokes.splice(i, 1);
        continue;
      }

      ctx.save();
      ctx.globalAlpha = s.life * 0.62;
      ctx.translate(s.x, s.y);
      ctx.rotate(s.angle);
      const d = s.radius * 2;
      ctx.drawImage(this.fireSmokeCanvas, -s.radius, -s.radius, d, d);
      ctx.restore();
    }

    if (state.fireballCharge > 0.02) {
      const cx = state.fireballOriginX + state.fireballDirX * (62 + state.fireballCharge * 82);
      const cy = state.fireballOriginY + state.fireballDirY * (42 + state.fireballCharge * 48);
      const coreR = 46 + state.fireballCharge * 122;

      // Vầng nhiệt đỏ sậm lan nhẹ lên không gian xung quanh
      const ambient = ctx.createRadialGradient(
        cx,
        cy,
        coreR * 0.15,
        cx,
        cy,
        Math.max(ctx.canvas.width, ctx.canvas.height) * 0.68
      );
      ambient.addColorStop(0, `rgba(185, 28, 28, ${0.42 * state.fireballCharge})`);
      ambient.addColorStop(0.32, `rgba(127, 29, 29, ${0.26 * state.fireballCharge})`);
      ambient.addColorStop(0.68, `rgba(69, 10, 10, ${0.14 * state.fireballCharge})`);
      ambient.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = ambient;
      ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);

      // Thân quả cầu lửa đậm đặc lớp nền (với viền đỏ sậm cháy xém)
      ctx.save();
      ctx.globalAlpha = Math.min(0.95, 0.45 + state.fireballCharge * 0.55);
      ctx.translate(cx, cy);
      ctx.rotate(tAnim * 0.45);
      const crustSize = coreR * 3.1;
      ctx.drawImage(this.fireSmokeCanvas, -crustSize * 0.5, -crustSize * 0.5, crustSize, crustSize);
      ctx.restore();

      // Thân lưỡi lửa cuộn 2 lớp nghịch chiều tạo cấu trúc ngọn lửa sống động
      ctx.save();
      ctx.globalAlpha = Math.min(0.96, 0.55 + state.fireballCharge * 0.45);
      ctx.translate(cx, cy);
      ctx.rotate(tAnim * 0.9);
      const bodySize = coreR * 2.85;
      ctx.drawImage(this.fireFlameCanvas, -bodySize * 0.5, -bodySize * 0.5, bodySize, bodySize);
      ctx.restore();

      ctx.save();
      ctx.globalAlpha = Math.min(0.88, 0.4 + state.fireballCharge * 0.5);
      ctx.translate(cx, cy);
      ctx.rotate(-tAnim * 1.18);
      ctx.scale(-1, 1);
      const bodySize2 = coreR * 2.45;
      ctx.drawImage(this.fireFlameCanvas, -bodySize2 * 0.5, -bodySize2 * 0.5, bodySize2, bodySize2);
      ctx.restore();
    }

    // Các cụm lưỡi lửa tách rời bay theo dòng khí nóng (lớp thân sậm màu)
    for (let i = this.fireballFlames.length - 1; i >= 0; i--) {
      const f = this.fireballFlames[i];
      f.x += f.vx;
      f.y += f.vy;
      f.vx *= 0.975;
      f.vy -= 0.11;
      f.angle += f.spin;
      f.radius += f.grow;
      f.life -= f.decay;
      if (f.life <= 0) {
        this.fireballFlames.splice(i, 1);
        continue;
      }

      ctx.save();
      ctx.globalAlpha = f.life * 0.78;
      ctx.translate(f.x, f.y);
      ctx.rotate(f.angle);
      const d = f.radius * 2.1;
      ctx.drawImage(this.fireFlameCanvas, -d * 0.5, -d * 0.5, d, d);
      ctx.restore();
    }
    ctx.restore();

    // -------------------------------------------------------------------------
    // LỚP 2 (screen): Lõi nhiệt cam rực, sóng xung kích & tàn lửa (giữ màu sậm sắc nét)
    // -------------------------------------------------------------------------
    ctx.save();
    ctx.globalCompositeOperation = "screen";

    if (state.fireballCharge > 0.02) {
      const cx = state.fireballOriginX + state.fireballDirX * (62 + state.fireballCharge * 82);
      const cy = state.fireballOriginY + state.fireballDirY * (42 + state.fireballCharge * 48);
      const coreR = 46 + state.fireballCharge * 122;

      // Lõi nhiệt cam cháy bên trong quả cầu (không tẩy trắng quá tay)
      const coreGrad = ctx.createRadialGradient(cx, cy, coreR * 0.05, cx, cy, coreR * 0.95);
      coreGrad.addColorStop(0, `rgba(255, 237, 213, ${0.9 * state.fireballCharge})`);
      coreGrad.addColorStop(0.32, `rgba(251, 146, 60, ${0.82 * state.fireballCharge})`);
      coreGrad.addColorStop(0.68, `rgba(220, 38, 38, ${0.52 * state.fireballCharge})`);
      coreGrad.addColorStop(1, "rgba(127, 29, 29, 0)");
      ctx.fillStyle = coreGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, coreR * 0.95, 0, Math.PI * 2);
      ctx.fill();
    }

    for (let i = this.fireballRings.length - 1; i >= 0; i--) {
      const r = this.fireballRings[i];
      r.r += (r.maxR - r.r) * 0.14 + 4;
      r.alpha -= 0.04;
      if (r.alpha <= 0) {
        this.fireballRings.splice(i, 1);
        continue;
      }
      ctx.strokeStyle = `rgba(234, 88, 12, ${r.alpha * 0.65})`;
      ctx.lineWidth = 4.5 * r.alpha;
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2);
      ctx.stroke();
    }

    for (let i = this.fireballEmbers.length - 1; i >= 0; i--) {
      const e = this.fireballEmbers[i];
      const prevX = e.x;
      const prevY = e.y;
      e.x += e.vx + Math.sin(tAnim * 2.5 + i) * 1.1;
      e.y += e.vy;
      e.vy -= 0.12;
      e.vx *= 0.982;
      e.life -= e.decay;
      if (e.life <= 0) {
        this.fireballEmbers.splice(i, 1);
        continue;
      }
      ctx.strokeStyle = e.life > 0.55
        ? `rgba(253, 186, 116, ${e.life})`
        : `rgba(239, 68, 68, ${e.life * 0.95})`;
      ctx.lineWidth = e.size * 0.72;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(prevX, prevY);
      ctx.lineTo(e.x, e.y);
      ctx.stroke();
    }

    ctx.restore();
  }

  private createFireSmokeTexture(size: number): HTMLCanvasElement {
    const c = document.createElement("canvas");
    c.width = size;
    c.height = size;
    const gCtx = c.getContext("2d");
    if (!gCtx) return c;

    const half = size * 0.5;
    // Cụm khói than đỏ sậm bất đối xứng nhiều thùy tạo hiệu ứng lửa cháy có khói thực tế
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 + (i % 3) * 0.35;
      const dist = half * (0.14 + (i % 4) * 0.08);
      const px = half + Math.cos(a) * dist;
      const py = half + Math.sin(a) * dist;
      const r = half * (0.48 + (i % 3) * 0.09);

      const g = gCtx.createRadialGradient(px, py, r * 0.08, px, py, r);
      g.addColorStop(0, "rgba(28, 7, 7, 0.52)");
      g.addColorStop(0.45, "rgba(69, 10, 10, 0.38)");
      g.addColorStop(0.8, "rgba(127, 29, 29, 0.16)");
      g.addColorStop(1, "rgba(28, 7, 7, 0)");
      gCtx.fillStyle = g;
      gCtx.beginPath();
      gCtx.arc(px, py, r, 0, Math.PI * 2);
      gCtx.fill();
    }
    return c;
  }

  private createFireFlameTexture(size: number): HTMLCanvasElement {
    const c = document.createElement("canvas");
    c.width = size;
    c.height = size;
    const gCtx = c.getContext("2d");
    if (!gCtx) return c;

    const half = size * 0.5;
    // Lớp viền lửa đỏ sậm sâu
    const outer = gCtx.createRadialGradient(half, half, half * 0.08, half, half, half * 0.96);
    outer.addColorStop(0, "rgba(234, 88, 12, 0.92)");
    outer.addColorStop(0.38, "rgba(185, 28, 28, 0.85)");
    outer.addColorStop(0.72, "rgba(127, 29, 29, 0.55)");
    outer.addColorStop(1, "rgba(69, 10, 10, 0)");
    gCtx.fillStyle = outer;
    gCtx.beginPath();
    gCtx.arc(half, half, half * 0.96, 0, Math.PI * 2);
    gCtx.fill();

    // Các lưỡi lửa xoắn bất đối xứng (tạo hình ngọn lửa liếm thay vì hình tròn đều)
    gCtx.save();
    gCtx.translate(half, half);
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2;
      gCtx.save();
      gCtx.rotate(a);

      const tongueLen = half * (0.72 + (i % 3) * 0.11);
      const tongueW = half * (0.28 + (i % 2) * 0.08);
      const tGrad = gCtx.createLinearGradient(0, 0, tongueLen, 0);
      tGrad.addColorStop(0, "rgba(251, 146, 60, 0.88)");
      tGrad.addColorStop(0.42, "rgba(220, 38, 38, 0.78)");
      tGrad.addColorStop(0.78, "rgba(127, 29, 29, 0.45)");
      tGrad.addColorStop(1, "rgba(69, 10, 10, 0)");

      gCtx.fillStyle = tGrad;
      gCtx.beginPath();
      gCtx.moveTo(0, -tongueW * 0.55);
      gCtx.quadraticCurveTo(tongueLen * 0.45, -tongueW * 0.95, tongueLen, -tongueW * 0.15);
      gCtx.quadraticCurveTo(tongueLen * 0.58, tongueW * 0.55, 0, tongueW * 0.45);
      gCtx.closePath();
      gCtx.fill();
      gCtx.restore();
    }

    // Tâm hổ phách ấm bên trong từng cụm lửa
    const inner = gCtx.createRadialGradient(0, 0, 1, 0, 0, half * 0.46);
    inner.addColorStop(0, "rgba(253, 186, 116, 0.9)");
    inner.addColorStop(0.45, "rgba(234, 88, 12, 0.72)");
    inner.addColorStop(1, "rgba(185, 28, 28, 0)");
    gCtx.fillStyle = inner;
    gCtx.beginPath();
    gCtx.arc(0, 0, half * 0.46, 0, Math.PI * 2);
    gCtx.fill();

    gCtx.restore();
    return c;
  }

  public drawChidori(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number, alpha: number): void {
    if (alpha <= 0.01) return;

    const chidoriAsset = this.vfxAssets.get("chidori");
    if (chidoriAsset.isActiveVideo()) {
      chidoriAsset.ensurePlaying();
      chidoriAsset.processFrame();
      ctx.save();
      ctx.globalCompositeOperation = chidoriAsset.mode === "luma" ? "screen" : "source-over";
      ctx.globalAlpha = alpha;
      const size = radius * 4.2;
      ctx.drawImage(chidoriAsset.canvas, x - size * 0.5, y - size * 0.5, size, size);
      ctx.restore();
      return;
    }

    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.globalAlpha = alpha;

    const flicker = Math.random() < 0.42 ? 0.16 + Math.random() * 0.16 : 0.04;
    this.chidoriFlashAlpha = this.chidoriFlashAlpha * 0.65 + flicker * 0.35;
    ctx.fillStyle = `rgba(186, 230, 253, ${this.chidoriFlashAlpha * alpha})`;
    ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);

    const glow = ctx.createRadialGradient(x, y, radius * 0.1, x, y, radius * 3.1);
    glow.addColorStop(0, "rgba(255, 255, 255, 1)");
    glow.addColorStop(0.22, "rgba(186, 230, 253, 0.9)");
    glow.addColorStop(0.5, "rgba(59, 130, 246, 0.45)");
    glow.addColorStop(1, "rgba(29, 78, 216, 0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(x, y, radius * 3.1, 0, Math.PI * 2);
    ctx.fill();

    const boltCount = 10 + Math.floor(Math.random() * 5);
    for (let i = 0; i < boltCount; i++) {
      const angle = Math.random() * Math.PI * 2;
      const len = radius * (1.2 + Math.random() * 2.4);
      const endX = x + Math.cos(angle) * len;
      const endY = y + Math.sin(angle) * len;

      const count4 = this.fillFractalBolt(x, y, endX, endY, len * 0.48, 4);
      this.strokeBoltBuffer(ctx, count4, 6.5, "rgba(56, 189, 248, 0.45)");
      this.strokeBoltBuffer(ctx, count4, 2.2, "rgba(255, 255, 255, 0.96)");

      if (Math.random() < 0.6 && count4 > 4) {
        const midIndex = Math.floor(count4 * 0.5) * 2;
        const mx = this.boltBuffer[midIndex];
        const my = this.boltBuffer[midIndex + 1];
        const bAngle = angle + (Math.random() - 0.5) * 1.4;
        const bLen = len * 0.55;
        const count3 = this.fillFractalBolt(
          mx,
          my,
          mx + Math.cos(bAngle) * bLen,
          my + Math.sin(bAngle) * bLen,
          bLen * 0.45,
          3
        );
        this.strokeBoltBuffer(ctx, count3, 3.5, "rgba(96, 165, 250, 0.4)");
        this.strokeBoltBuffer(ctx, count3, 1.3, "rgba(240, 249, 255, 0.9)");
      }
    }

    for (let i = 0; i < 3; i++) {
      const a1 = Math.random() * Math.PI * 2;
      const a2 = a1 + 0.9 + Math.random() * 1.2;
      const rArc = radius * (0.65 + Math.random() * 0.6);
      const arcCount = this.fillFractalBolt(
        x + Math.cos(a1) * rArc,
        y + Math.sin(a1) * rArc,
        x + Math.cos(a2) * rArc,
        y + Math.sin(a2) * rArc,
        radius * 0.65,
        3
      );
      this.strokeBoltBuffer(ctx, arcCount, 4, "rgba(125, 211, 252, 0.65)");
      this.strokeBoltBuffer(ctx, arcCount, 1.6, "rgba(255, 255, 255, 0.95)");
    }

    if (this.chidoriSparks.length < 24) {
      const a = Math.random() * Math.PI * 2;
      const spd = 6 + Math.random() * 10;
      this.chidoriSparks.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        life: 1
      });
    }
    for (let i = this.chidoriSparks.length - 1; i >= 0; i--) {
      const sp = this.chidoriSparks[i];
      const px = sp.x;
      const py = sp.y;
      sp.x += sp.vx;
      sp.y += sp.vy;
      sp.life -= 0.08;
      if (sp.life <= 0) {
        this.chidoriSparks.splice(i, 1);
        continue;
      }
      ctx.strokeStyle = `rgba(224, 242, 254, ${sp.life})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(sp.x, sp.y);
      ctx.stroke();
    }

    ctx.restore();
  }

  public drawKamuiEffect(
    ctx: CanvasRenderingContext2D,
    faceLandmarks: FaceLandmarks,
    eyeTarget: "RIGHT_EYE_468" | "LEFT_EYE_473",
    strength: number,
    rotation: number,
    camera: CameraManager
  ): void {
    const isRightEye468 = eyeTarget === "RIGHT_EYE_468";
    const irisIdx = isRightEye468 ? 468 : 473;
    const edgeIndices = isRightEye468 ? [469, 470, 471, 472] : [474, 475, 476, 477];
    const eyeContour = isRightEye468 ? LEFT_EYE_CONTOUR : RIGHT_EYE_CONTOUR;
    const eyeCenterPx = camera.toCanvasCoords(faceLandmarks[irisIdx], this.tmpEyeCenter);

    this.kamuiDistortion.renderVortex(
      ctx,
      ctx.canvas.width,
      ctx.canvas.height,
      eyeCenterPx.x,
      eyeCenterPx.y,
      strength,
      rotation
    );

    this.drawObitoMangekyou(ctx, faceLandmarks, irisIdx, edgeIndices, eyeContour, rotation, camera);
  }

  public triggerKamuiSuction(cx: number, cy: number): void {
    this.kamuiSuctionActive = true;
    this.kamuiSuctionProgress = 0;
    this.kamuiUnwindActive = false;
    this.kamuiUnwindProgress = 0;
    this.kamuiSuctionX = cx;
    this.kamuiSuctionY = cy;
  }

  public drawKamuiSuctionFX(
    ctx: CanvasRenderingContext2D,
    cutoutCanvas: HTMLCanvasElement,
    rotation: number,
    isVanished: boolean
  ): void {
    if (!this.kamuiSuctionActive && !this.kamuiUnwindActive) return;
    if (!isVanished) {
      this.kamuiSuctionActive = false;
      this.kamuiUnwindActive = false;
      return;
    }

    const cx = this.kamuiSuctionX;
    const cy = this.kamuiSuctionY;

    // Pha 1: Hút xoáy chủ thể vào tâm mắt
    if (this.kamuiSuctionActive) {
      this.kamuiSuctionProgress += CONFIG.KAMUI_SUCTION_STEP;
      const t = Math.min(1, this.kamuiSuctionProgress);
      const ease = t * t;
      const scale = Math.max(0.02, 1 - ease * 0.96);
      const spin = ease * Math.PI * 2.2;

      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - ease * 0.92);
      ctx.translate(cx, cy);
      ctx.rotate(spin);
      ctx.scale(scale, scale);
      ctx.drawImage(cutoutCanvas, -cx, -cy);
      ctx.restore();

      this.kamuiDistortion.renderVortex(
        ctx,
        ctx.canvas.width,
        ctx.canvas.height,
        cx,
        cy,
        1.0 - ease * 0.35,
        rotation,
        true
      );

      if (t >= 1) {
        this.kamuiSuctionActive = false;
        this.kamuiUnwindActive = true;
        this.kamuiUnwindProgress = 0;
      }
      return;
    }

    // Pha 2: Chủ thể đã biến mất -> xoáy ngược cường độ về 0 để background trở lại phẳng như ban đầu
    if (this.kamuiUnwindActive) {
      this.kamuiUnwindProgress += CONFIG.KAMUI_UNWIND_STEP;
      const t = Math.min(1, this.kamuiUnwindProgress);
      const invEase = (1 - t) * (1 - t);
      const unwindStrength = 0.65 * invEase;
      const reverseRotation = rotation - t * Math.PI * 1.4;

      this.kamuiDistortion.renderVortex(
        ctx,
        ctx.canvas.width,
        ctx.canvas.height,
        cx,
        cy,
        unwindStrength,
        reverseRotation,
        false
      );

      if (t >= 1) {
        this.kamuiUnwindActive = false;
      }
    }
  }

  public drawObitoMangekyou(
    ctx: CanvasRenderingContext2D,
    faceLandmarks: FaceLandmarks,
    irisCenterIdx: number,
    irisEdgeIndices: readonly number[],
    contourIndices: readonly number[],
    rotation: number,
    camera: CameraManager
  ): void {
    const center = camera.toCanvasCoords(faceLandmarks[irisCenterIdx], this.tmpEyeCenter);
    let sumR = 0;
    for (let i = 0; i < irisEdgeIndices.length; i++) {
      const pt = camera.toCanvasCoords(faceLandmarks[irisEdgeIndices[i]], this.tmpEdgePt);
      sumR += Math.hypot(pt.x - center.x, pt.y - center.y);
    }
    const radius = (sumR / irisEdgeIndices.length) * CONFIG.SHARINGAN_SCALE;
    if (radius < 3) return;

    ctx.save();
    ctx.beginPath();
    for (let i = 0; i < contourIndices.length; i++) {
      const pt = camera.toCanvasCoords(faceLandmarks[contourIndices[i]], this.tmpContourPt);
      if (i === 0) ctx.moveTo(pt.x, pt.y);
      else ctx.lineTo(pt.x, pt.y);
    }
    ctx.closePath();
    ctx.clip();

    ctx.translate(center.x, center.y);
    ctx.rotate(rotation);

    const kamuiAsset = this.vfxAssets.get("kamui");
    if (kamuiAsset.isActiveVideo()) {
      kamuiAsset.ensurePlaying();
      kamuiAsset.processFrame();
      const d = radius * 2.15;
      ctx.drawImage(kamuiAsset.canvas, -d * 0.5, -d * 0.5, d, d);
      ctx.restore();
      return;
    }

    const bgGrad = ctx.createRadialGradient(0, 0, radius * 0.12, 0, 0, radius);
    bgGrad.addColorStop(0, "#ef4444");
    bgGrad.addColorStop(0.68, "#b91c1c");
    bgGrad.addColorStop(1, "#450a0a");
    ctx.fillStyle = bgGrad;
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = "#09090b";
    ctx.lineWidth = Math.max(1.3, radius * 0.13);
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.93, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = "#09090b";
    for (let i = 0; i < 3; i++) {
      ctx.save();
      ctx.rotate((i * Math.PI * 2) / 3);
      ctx.beginPath();
      ctx.moveTo(0, -radius * 0.28);
      ctx.bezierCurveTo(
        radius * 0.34,
        -radius * 0.42,
        radius * 0.66,
        -radius * 0.64,
        radius * 0.38,
        -radius * 0.88
      );
      ctx.arc(0, 0, radius * 0.92, -Math.PI * 0.36, -Math.PI * 0.12);
      ctx.bezierCurveTo(
        radius * 0.72,
        -radius * 0.25,
        radius * 0.42,
        -radius * 0.08,
        radius * 0.24,
        -radius * 0.04
      );
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    ctx.fillStyle = "#09090b";
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.31, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#dc2626";
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.16, 0, Math.PI * 2);
    ctx.fill();

    ctx.rotate(-rotation);
    ctx.fillStyle = "rgba(255, 255, 255, 0.55)";
    ctx.beginPath();
    ctx.arc(-radius * 0.28, -radius * 0.28, radius * 0.12, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // --- HIỆU ỨNG 9: SUSANOO CỦA SASUKE (TẦNG SAU & TẦNG TRƯỚC BAO QUANH CƠ THỂ) ---
  public drawSusanooBack(ctx: CanvasRenderingContext2D, state: JutsuState): void {
    const alpha = state.susanooAlpha;
    if (alpha <= 0.01) return;

    const susanooAsset = this.vfxAssets.get("susanoo");
    const cx = state.susanooCenterX;
    const cy = state.susanooCenterY;
    const scale = state.susanooScale;

    if (susanooAsset.isActiveVideo()) {
      susanooAsset.ensurePlaying();
      susanooAsset.processFrame();
      ctx.save();
      ctx.globalCompositeOperation = susanooAsset.mode === "luma" ? "screen" : "source-over";
      ctx.globalAlpha = alpha;
      const size = scale * 4.4;
      ctx.drawImage(susanooAsset.canvas, cx - size * 0.5, cy - size * 0.62, size, size);
      ctx.restore();
      return;
    }

    this.susanooTime += 0.08;
    const pulse = 1 + Math.sin(this.susanooTime * 1.3) * 0.04;

    ctx.save();
    // 1. Ám sắc không gian tím sậm tạo uy áp Susanoo
    ctx.fillStyle = `rgba(19, 7, 42, ${0.34 * alpha})`;
    ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);

    // 2. Hào quang chakra tím bốc cháy phía sau cơ thể
    ctx.globalCompositeOperation = "screen";
    ctx.globalAlpha = alpha * 0.92;
    const auraW = scale * 4.6 * pulse;
    const auraH = scale * 5.2 * pulse;
    ctx.drawImage(
      this.susanooAuraCanvas,
      cx - auraW * 0.5,
      cy - auraH * 0.58,
      auraW,
      auraH
    );

    // 3. Cột sống năng lượng phía sau lưng
    ctx.globalAlpha = alpha * 0.85;
    for (let i = 0; i < 7; i++) {
      const vy = cy + scale * (0.68 - i * 0.28);
      const vw = scale * (0.24 - i * 0.015);
      const vh = scale * 0.19;

      ctx.fillStyle = "rgba(88, 28, 135, 0.72)";
      ctx.strokeStyle = "rgba(216, 180, 254, 0.85)";
      ctx.lineWidth = Math.max(1.5, scale * 0.022);
      ctx.beginPath();
      ctx.roundRect(cx - vw * 0.5, vy - vh * 0.5, vw, vh, vh * 0.35);
      ctx.fill();
      ctx.stroke();
    }

    // 4. Bóng ma đầu giáp Tengu Samurai có sừng & đôi mắt vàng rực phía sau/trên đầu
    const headY = cy - scale * 1.48;
    const headR = scale * 0.66;
    ctx.save();
    ctx.translate(cx, headY);
    ctx.globalAlpha = alpha * 0.62;

    // Hai sừng cong đặc trưng của Susanoo Sasuke
    for (let side = -1; side <= 1; side += 2) {
      ctx.save();
      ctx.scale(side, 1);
      const hornGrad = ctx.createLinearGradient(0, 0, headR * 1.35, -headR * 1.45);
      hornGrad.addColorStop(0, "rgba(126, 34, 206, 0.85)");
      hornGrad.addColorStop(0.6, "rgba(168, 85, 247, 0.65)");
      hornGrad.addColorStop(1, "rgba(243, 232, 255, 0.2)");
      ctx.fillStyle = hornGrad;
      ctx.strokeStyle = "rgba(233, 213, 255, 0.72)";
      ctx.lineWidth = Math.max(1.5, scale * 0.018);

      ctx.beginPath();
      ctx.moveTo(headR * 0.36, -headR * 0.35);
      ctx.quadraticCurveTo(headR * 1.25, -headR * 0.52, headR * 1.38, -headR * 1.48);
      ctx.quadraticCurveTo(headR * 0.88, -headR * 0.86, headR * 0.16, -headR * 0.65);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Khung sọ giáp Tengu bán trong suốt
    const skullGrad = ctx.createRadialGradient(0, 0, headR * 0.1, 0, 0, headR * 1.15);
    skullGrad.addColorStop(0, "rgba(147, 51, 234, 0.58)");
    skullGrad.addColorStop(0.65, "rgba(76, 29, 149, 0.44)");
    skullGrad.addColorStop(1, "rgba(30, 27, 75, 0)");
    ctx.fillStyle = skullGrad;
    ctx.beginPath();
    ctx.moveTo(0, -headR * 0.85);
    ctx.quadraticCurveTo(headR * 0.9, -headR * 0.55, headR * 0.65, headR * 0.35);
    ctx.lineTo(0, headR * 0.72);
    ctx.lineTo(-headR * 0.65, headR * 0.35);
    ctx.quadraticCurveTo(-headR * 0.9, -headR * 0.55, 0, -headR * 0.85);
    ctx.closePath();
    ctx.fill();

    // Đôi mắt vàng rực uy nghiêm của Susanoo
    ctx.globalAlpha = alpha * 0.92;
    for (let side = -1; side <= 1; side += 2) {
      ctx.save();
      ctx.scale(side, 1);
      ctx.fillStyle = "rgba(253, 224, 71, 0.95)";
      ctx.shadowColor = "rgba(251, 191, 36, 0.95)";
      ctx.shadowBlur = 16;
      ctx.beginPath();
      ctx.moveTo(headR * 0.14, -headR * 0.04);
      ctx.quadraticCurveTo(headR * 0.34, -headR * 0.18, headR * 0.52, -headR * 0.12);
      ctx.quadraticCurveTo(headR * 0.36, headR * 0.04, headR * 0.14, -headR * 0.04);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();

    ctx.restore();
  }

  public drawSusanooFront(ctx: CanvasRenderingContext2D, state: JutsuState): void {
    const alpha = state.susanooAlpha;
    if (alpha <= 0.01) {
      this.susanooFlames.length = 0;
      return;
    }

    const susanooAsset = this.vfxAssets.get("susanoo");
    if (susanooAsset.isActiveVideo()) return;

    const cx = state.susanooCenterX;
    const cy = state.susanooCenterY;
    const scale = state.susanooScale;
    const riseOffset = (1 - alpha) * scale * 0.45;

    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.globalAlpha = alpha;

    // 1. Khung xương sườn Susanoo 5 tầng ôm vòng từ sau lưng ra trước ngực
    for (let i = 0; i < 5; i++) {
      const ribY = cy + riseOffset + scale * (-0.52 + i * 0.34);
      const widthFactor = 1.32 - Math.abs(i - 1.5) * 0.12;
      const tipGap = scale * (0.28 + i * 0.055);
      const outerX = scale * widthFactor;
      const tipY = ribY + scale * (0.26 + i * 0.035);
      const boneThick = Math.max(4, scale * (0.11 - i * 0.01));

      for (let side = -1; side <= 1; side += 2) {
        ctx.save();
        ctx.translate(cx, 0);
        ctx.scale(side, 1);

        // Đường cong xương sườn (vẽ 3 lớp: quầng tím ngoài -> thân tím hoàng gia -> gân sáng trắng tím)
        const drawRibPath = () => {
          ctx.beginPath();
          ctx.moveTo(outerX * 0.82, ribY - scale * 0.24);
          ctx.bezierCurveTo(
            outerX * 1.28,
            ribY - scale * 0.04,
            outerX * 1.08,
            tipY + scale * 0.12,
            tipGap,
            tipY
          );
        };

        ctx.lineCap = "round";

        // Lớp 1: Quầng hào quang tím rộng
        drawRibPath();
        ctx.strokeStyle = "rgba(126, 34, 206, 0.42)";
        ctx.lineWidth = boneThick * 2.15;
        ctx.stroke();

        // Lớp 2: Thân xương chakra tím đậm
        drawRibPath();
        ctx.strokeStyle = "rgba(168, 85, 247, 0.78)";
        ctx.lineWidth = boneThick;
        ctx.stroke();

        // Lớp 3: Gân sáng trắng tím sắc cạnh ở lõi xương
        drawRibPath();
        ctx.strokeStyle = "rgba(245, 208, 254, 0.92)";
        ctx.lineWidth = Math.max(1.5, boneThick * 0.34);
        ctx.stroke();

        ctx.restore();
      }
    }

    // 2. Ngọn lửa chakra tím bùng lên dọc theo khung xương Susanoo
    if (state.susanooActive && this.susanooFlames.length < 44) {
      const spawnCount = 2;
      for (let i = 0; i < spawnCount; i++) {
        const side = Math.random() < 0.5 ? -1 : 1;
        const offsetX = side * scale * (0.55 + Math.random() * 0.85);
        const offsetY = scale * (-0.7 + Math.random() * 1.45);
        this.susanooFlames.push({
          x: cx + offsetX,
          y: cy + offsetY,
          vx: (Math.random() - 0.5) * 1.6 + side * 0.5,
          vy: -(3.2 + Math.random() * 4.5),
          radius: scale * (0.14 + Math.random() * 0.16),
          life: 1,
          decay: 0.028 + Math.random() * 0.022
        });
      }
    }

    for (let i = this.susanooFlames.length - 1; i >= 0; i--) {
      const f = this.susanooFlames[i];
      f.x += f.vx + Math.sin(this.susanooTime * 2 + i) * 0.9;
      f.y += f.vy;
      f.radius *= 0.985;
      f.life -= f.decay;
      if (f.life <= 0) {
        this.susanooFlames.splice(i, 1);
        continue;
      }

      const g = ctx.createRadialGradient(f.x, f.y, f.radius * 0.1, f.x, f.y, f.radius);
      g.addColorStop(0, `rgba(245, 208, 254, ${f.life * 0.85})`);
      g.addColorStop(0.45, `rgba(168, 85, 247, ${f.life * 0.65})`);
      g.addColorStop(1, "rgba(88, 28, 135, 0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.radius, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  private createSusanooAuraTexture(size: number): HTMLCanvasElement {
    const c = document.createElement("canvas");
    c.width = size;
    c.height = size;
    const gCtx = c.getContext("2d");
    if (!gCtx) return c;

    const half = size * 0.5;
    const auraGrad = gCtx.createRadialGradient(half, half * 1.05, half * 0.08, half, half, half);
    auraGrad.addColorStop(0, "rgba(216, 180, 254, 0.58)");
    auraGrad.addColorStop(0.32, "rgba(147, 51, 234, 0.48)");
    auraGrad.addColorStop(0.68, "rgba(88, 28, 135, 0.24)");
    auraGrad.addColorStop(1, "rgba(30, 27, 75, 0)");
    gCtx.fillStyle = auraGrad;
    gCtx.fillRect(0, 0, size, size);

    // Các dải lửa chakra dựng đứng đặc trưng của Susanoo
    gCtx.save();
    gCtx.translate(half, half * 1.25);
    gCtx.globalCompositeOperation = "lighter";
    for (let i = 0; i < 11; i++) {
      const norm = (i - 5) / 5;
      const x = norm * half * 0.65;
      const h = half * (1.25 - Math.abs(norm) * 0.45);
      const w = half * 0.16;

      const fGrad = gCtx.createLinearGradient(x, 0, x, -h);
      fGrad.addColorStop(0, "rgba(168, 85, 247, 0.32)");
      fGrad.addColorStop(0.55, "rgba(126, 34, 206, 0.18)");
      fGrad.addColorStop(1, "rgba(88, 28, 135, 0)");
      gCtx.fillStyle = fGrad;
      gCtx.beginPath();
      gCtx.moveTo(x - w, 0);
      gCtx.quadraticCurveTo(x - w * 0.3, -h * 0.55, x, -h);
      gCtx.quadraticCurveTo(x + w * 0.3, -h * 0.55, x + w, 0);
      gCtx.closePath();
      gCtx.fill();
    }
    gCtx.restore();
    return c;
  }

  public triggerShinraTensei(
    cx: number,
    cy: number,
    canvasW: number,
    canvasH: number,
    nowMs: number
  ): void {
    this.shinraOriginX = cx;
    this.shinraOriginY = cy;
    this.shinraStartTime = nowMs;
    this.shinraWaves.length = 0;

    const maxR = Math.hypot(canvasW, canvasH) * 0.92;
    const delays = [140, 220, 320, 440];
    const widths = [18, 10, 6, 4];
    for (let i = 0; i < delays.length; i++) {
      this.shinraWaves.push({
        x: cx,
        y: cy,
        r: 12,
        maxR,
        alpha: 0.95 - i * 0.16,
        lineWidth: widths[i],
        delayMs: delays[i]
      });
    }
  }

  public drawShinraTenseiFX(
    ctx: CanvasRenderingContext2D,
    nowMs: number,
    durationMs: number
  ): void {
    const elapsed = nowMs - this.shinraStartTime;
    if (elapsed < 0 || elapsed > durationMs) return;

    const cx = this.shinraOriginX;
    const cy = this.shinraOriginY;

    ctx.save();
    ctx.globalCompositeOperation = "screen";

    // Giai đoạn 1: Tụ lực hấp dẫn nhẹ trước khi nổ lực đẩy
    if (elapsed < 190) {
      const pullT = elapsed / 190;
      const pullR = Math.max(12, 130 * (1 - pullT * 0.88));
      ctx.strokeStyle = `rgba(196, 181, 253, ${0.35 + pullT * 0.45})`;
      ctx.lineWidth = 2.5 + pullT * 3;
      ctx.beginPath();
      ctx.arc(cx, cy, pullR, 0, Math.PI * 2);
      ctx.stroke();

      const coreGrad = ctx.createRadialGradient(cx, cy, 0, cx, cy, 48);
      coreGrad.addColorStop(0, `rgba(255, 255, 255, ${0.4 + pullT * 0.5})`);
      coreGrad.addColorStop(0.5, `rgba(167, 139, 250, ${0.25 + pullT * 0.35})`);
      coreGrad.addColorStop(1, "rgba(139, 92, 246, 0)");
      ctx.fillStyle = coreGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, 48, 0, Math.PI * 2);
      ctx.fill();
    }

    // Giai đoạn 2: Sóng xung kích trọng lực đẩy tung không gian
    if (elapsed >= 140) {
      const blastElapsed = elapsed - 140;
      const blastDur = Math.max(300, durationMs - 140);
      const normBlast = Math.min(1, blastElapsed / blastDur);

      // Chớp sáng tâm vụ nổ lực đẩy
      const flashAlpha = Math.max(0, 1 - blastElapsed / 340);
      if (flashAlpha > 0.01) {
        const flashR = 90 + blastElapsed * 1.15;
        const flashGrad = ctx.createRadialGradient(cx, cy, 0, cx, cy, flashR);
        flashGrad.addColorStop(0, `rgba(255, 255, 255, ${flashAlpha * 0.9})`);
        flashGrad.addColorStop(0.35, `rgba(221, 214, 254, ${flashAlpha * 0.55})`);
        flashGrad.addColorStop(0.75, `rgba(125, 211, 252, ${flashAlpha * 0.2})`);
        flashGrad.addColorStop(1, "rgba(139, 92, 246, 0)");
        ctx.fillStyle = flashGrad;
        ctx.beginPath();
        ctx.arc(cx, cy, flashR, 0, Math.PI * 2);
        ctx.fill();
      }

      // Vòm cầu khúc xạ trọng lực lan tỏa
      const domeEase = 1 - Math.pow(1 - Math.min(1, blastElapsed / 750), 3);
      const domeR = Math.max(20, domeEase * (this.shinraWaves[0]?.maxR ?? 900) * 0.85);
      const domeAlpha = Math.max(0, 1 - normBlast * 1.15);
      if (domeAlpha > 0.01) {
        const domeGrad = ctx.createRadialGradient(cx, cy, domeR * 0.62, cx, cy, domeR);
        domeGrad.addColorStop(0, "rgba(167, 139, 250, 0)");
        domeGrad.addColorStop(0.76, `rgba(196, 181, 253, ${domeAlpha * 0.14})`);
        domeGrad.addColorStop(0.93, `rgba(233, 213, 255, ${domeAlpha * 0.34})`);
        domeGrad.addColorStop(1, "rgba(255, 255, 255, 0)");
        ctx.fillStyle = domeGrad;
        ctx.beginPath();
        ctx.arc(cx, cy, domeR, 0, Math.PI * 2);
        ctx.fill();
      }

      // Các tia xung kích phóng xạ từ tâm lòng bàn tay
      const rayAlpha = Math.max(0, 1 - blastElapsed / 520);
      if (rayAlpha > 0.02) {
        const rayCount = 24;
        for (let i = 0; i < rayCount; i++) {
          const ang = (i / rayCount) * Math.PI * 2 + 0.12;
          const rIn = 40 + blastElapsed * 0.65;
          const rOut = rIn + 110 + (i % 3) * 55;
          ctx.strokeStyle =
            i % 2 === 0
              ? `rgba(255, 255, 255, ${rayAlpha * 0.45})`
              : `rgba(196, 181, 253, ${rayAlpha * 0.38})`;
          ctx.lineWidth = i % 3 === 0 ? 3 : 1.5;
          ctx.beginPath();
          ctx.moveTo(cx + Math.cos(ang) * rIn, cy + Math.sin(ang) * rIn);
          ctx.lineTo(cx + Math.cos(ang) * rOut, cy + Math.sin(ang) * rOut);
          ctx.stroke();
        }
      }

      // Nhiều lớp vòng sóng xung kích đồng tâm
      for (let i = 0; i < this.shinraWaves.length; i++) {
        const w = this.shinraWaves[i];
        const wElapsed = elapsed - w.delayMs;
        if (wElapsed <= 0) continue;

        const wNorm = Math.min(1, wElapsed / Math.max(350, durationMs - w.delayMs));
        const ease = 1 - Math.pow(1 - wNorm, 2.7);
        const radius = 16 + ease * w.maxR;
        const alpha = w.alpha * Math.pow(1 - wNorm, 1.45);
        if (alpha <= 0.01) continue;

        ctx.strokeStyle =
          i === 0
            ? `rgba(255, 255, 255, ${alpha})`
            : `rgba(216, 180, 254, ${alpha * 0.85})`;
        ctx.lineWidth = Math.max(1.2, w.lineWidth * (1 - wNorm * 0.72));
        ctx.beginPath();
        ctx.arc(w.x, w.y, radius, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    ctx.restore();
  }

  public drawDebugSkeleton(
    ctx: CanvasRenderingContext2D,
    handResult: HandLandmarkerResult | null,
    faceResult: FaceLandmarkerResult | null,
    camera: CameraManager
  ): void {
    ctx.save();
    if (handResult?.landmarks) {
      for (let hIdx = 0; hIdx < handResult.landmarks.length; hIdx++) {
        const hand = handResult.landmarks[hIdx];
        const label = handResult.handednesses?.[hIdx]?.[0]?.categoryName || "?";
        ctx.strokeStyle = label === CONFIG.RIGHT_HAND_MEDIAPIPE_LABEL ? "#38bdf8" : "#fbbf24";
        ctx.lineWidth = 2;

        for (let c = 0; c < HAND_CONNECTIONS.length; c++) {
          const [a, b] = HAND_CONNECTIONS[c];
          const pa = camera.toCanvasCoords(hand[a], this.tmpDebugA);
          const pb = camera.toCanvasCoords(hand[b], this.tmpDebugB);
          ctx.beginPath();
          ctx.moveTo(pa.x, pa.y);
          ctx.lineTo(pb.x, pb.y);
          ctx.stroke();
        }

        ctx.fillStyle = "#ffffff";
        for (let i = 0; i < hand.length; i++) {
          const p = camera.toCanvasCoords(hand[i], this.tmpDebugA);
          ctx.beginPath();
          ctx.arc(p.x, p.y, 3, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    const face = faceResult?.faceLandmarks?.[0];
    if (face) {
      const debugFaceIndices = [10, 151, 13, 14, 152, 468, 473];
      for (let i = 0; i < debugFaceIndices.length; i++) {
        const idx = debugFaceIndices[i];
        if (!face[idx]) continue;
        const p = camera.toCanvasCoords(face[idx], this.tmpDebugA);
        ctx.fillStyle =
          idx >= 468 ? "#ef4444" : idx === 13 || idx === 14 || idx === 152 ? "#fb923c" : "#c084fc";
        ctx.beginPath();
        ctx.arc(p.x, p.y, 4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  /**
   * Điền tọa độ tia sét fractal vào bộ đệm Float32Array tái sử dụng (không tạo object mới).
   * Trả về tổng số điểm trong bộ đệm.
   */
  private fillFractalBolt(
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    displace: number,
    depth: number
  ): number {
    const segments = 1 << depth;
    this.boltBuffer[0] = x1;
    this.boltBuffer[1] = y1;
    this.boltBuffer[segments * 2] = x2;
    this.boltBuffer[segments * 2 + 1] = y2;

    let step = segments;
    let disp = displace;
    while (step > 1) {
      const halfStep = step >> 1;
      for (let i = 0; i < segments; i += step) {
        const ax = this.boltBuffer[i * 2];
        const ay = this.boltBuffer[i * 2 + 1];
        const bx = this.boltBuffer[(i + step) * 2];
        const by = this.boltBuffer[(i + step) * 2 + 1];
        const midIdx = (i + halfStep) * 2;
        this.boltBuffer[midIdx] = (ax + bx) * 0.5 + (Math.random() - 0.5) * disp;
        this.boltBuffer[midIdx + 1] = (ay + by) * 0.5 + (Math.random() - 0.5) * disp;
      }
      step = halfStep;
      disp *= 0.56;
    }
    return segments + 1;
  }

  private strokeBoltBuffer(
    ctx: CanvasRenderingContext2D,
    pointCount: number,
    width: number,
    color: string
  ): void {
    if (pointCount < 2) return;
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(this.boltBuffer[0], this.boltBuffer[1]);
    for (let i = 1; i < pointCount; i++) {
      ctx.lineTo(this.boltBuffer[i * 2], this.boltBuffer[i * 2 + 1]);
    }
    ctx.stroke();
  }
}
