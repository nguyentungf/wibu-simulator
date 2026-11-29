import type {
  Category,
  Classifications,
  NormalizedLandmark
} from "@mediapipe/tasks-vision";
import {
  CONFIG,
  EAR_LEFT_EYE_INDICES,
  EAR_RIGHT_EYE_INDICES,
  type JutsuId
} from "../config/jutsuConfig";
import type { CameraManager, Point2D } from "./CameraManager";

export type HandLandmarks = NormalizedLandmark[];
export type FaceLandmarks = NormalizedLandmark[];
export type KamuiEyeTarget = "RIGHT_EYE_468" | "LEFT_EYE_473" | null;

export interface JutsuState {
  // Chiêu 1: Dịch chuyển tức thời
  teleportActive: boolean;
  teleportCenterX: number;
  teleportCenterY: number;

  // Chiêu 2: Rasengan
  rasenganActive: boolean;
  rasenganX: number;
  rasenganY: number;
  rasenganPalmX: number;
  rasenganPalmY: number;
  rasenganNormalX: number;
  rasenganNormalY: number;
  rasenganNormalZ: number;
  rasenganRadius: number;
  rasenganAlpha: number;

  // Chiêu 3: Ảnh Phân Thân
  clonesActive: boolean;
  cloneCount: 2 | 4;
  cloneAlpha: number;
  crossSealStartTime: number;
  lastCloneToggleTime: number;
  clonePendingCast: boolean;
  cloneCastTriggerTime: number;

  // Chiêu 4: Mangekyou Sharingan
  eyesClosedStartTime: number;
  eyeChargeRatio: number;
  sharinganReady: boolean;
  sharinganActive: boolean;
  sharinganActivationTime: number;
  sharinganRotation: number;
  redFlashAlpha: number;

  // Chiêu 5: Hỏa Độn - Hào Hỏa Cầu
  fireballActive: boolean;
  fireballCharge: number;
  fireballOriginX: number;
  fireballOriginY: number;
  fireballDirX: number;
  fireballDirY: number;

  // Chiêu 6: Phong Độn - Rasenshuriken
  rasenshurikenActive: boolean;
  rasenshurikenLevel: number;

  // Chiêu 7: Lôi Độn - Chidori
  chidoriActive: boolean;
  chidoriX: number;
  chidoriY: number;
  chidoriRadius: number;
  chidoriAlpha: number;

  // Chiêu 8: Kamui
  kamuiActive: boolean;
  kamuiEye: KamuiEyeTarget;
  kamuiWinkStartTime: number;
  kamuiActiveStartTime: number;
  kamuiLastSeenTime: number;
  kamuiChargeRatio: number;
  kamuiVanished: boolean;
  kamuiVanishX: number;
  kamuiVanishY: number;
  kamuiStrength: number;
  kamuiRotation: number;

  // Chiêu 9: Susanoo (Sasuke)
  susanooActive: boolean;
  susanooAlpha: number;
  susanooCenterX: number;
  susanooCenterY: number;
  susanooScale: number;

  // Chiêu 10: Rinnegan (Nháy mắt 2 lần < 2 giây)
  rinneganActive: boolean;
  rinneganPulsePhase: number;
  rinneganFlashAlpha: number;
  blinkPrevClosed: boolean;
  blinkClosedStartTime: number;
  lastBlinkCompleteTime: number;

  // Chiêu 11: Thần La Thiên Chinh (Đập 2 lòng bàn tay khi bật Rinnegan)
  shinraActive: boolean;
  shinraStartTime: number;
  shinraOriginX: number;
  shinraOriginY: number;
  shinraHandsWereApart: boolean;
  lastShinraTime: number;
}

export interface GestureFrameEvents {
  readonly teleportTriggered: "enter" | "exit" | null;
  readonly kamuiVanishTriggered: "enter" | "exit" | null;
  readonly cloneAudioCue: "cast" | "dispell" | null;
  readonly cloneEffectTriggered: "cast" | "dispell" | null;
  readonly sharinganTriggered: boolean;
  readonly rinneganTriggered: "enter" | "exit" | null;
  readonly shinraTriggered: boolean;
  readonly primaryJutsu: JutsuId | null;
  readonly hasActiveJutsu: boolean;
  readonly eyeChargeVisible: boolean;
  readonly eyeChargePct: number;
  readonly eyeChargeReady: boolean;
  readonly eyeChargeLabel: string;
  readonly eyeChargeReadyText: string;
}

// ============================================================================
// HÀM TOÁN HỌC VECTOR THUẦN (PURE GEOMETRY HELPERS)
// ============================================================================

export function dist2D(
  a: { x: number; y: number },
  b: { x: number; y: number }
): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

export function dist3D(
  a: { x: number; y: number; z?: number },
  b: { x: number; y: number; z?: number }
): number {
  return Math.hypot(a.x - b.x, a.y - b.y, (a.z ?? 0) - (b.z ?? 0));
}

export function angleBetweenVectorsDeg(v1: Point2D, v2: Point2D): number {
  const dot = v1.x * v2.x + v1.y * v2.y;
  const mag = Math.hypot(v1.x, v1.y) * Math.hypot(v2.x, v2.y) || 0.0001;
  const cos = Math.max(-1, Math.min(1, dot / mag));
  return (Math.acos(cos) * 180) / Math.PI;
}

export function isFingerExtended(hand: HandLandmarks, tipIdx: number, pipIdx: number): boolean {
  return dist2D(hand[tipIdx], hand[0]) > dist2D(hand[pipIdx], hand[0]) * 1.12;
}

export function isFingerExtended3D(hand: HandLandmarks, tipIdx: number, pipIdx: number): boolean {
  return dist3D(hand[tipIdx], hand[0]) > dist3D(hand[pipIdx], hand[0]) * 1.09;
}

export function isTwoFingerSeal(hand: HandLandmarks): boolean {
  const palmSize = dist2D(hand[0], hand[9]) || 0.001;
  const indexExt = isFingerExtended(hand, 8, 6);
  const middleExt = isFingerExtended(hand, 12, 10);
  const ringCurled = dist2D(hand[16], hand[0]) < dist2D(hand[14], hand[0]) * 1.08;
  const pinkyCurled = dist2D(hand[20], hand[0]) < dist2D(hand[18], hand[0]) * 1.08;
  const pinched = dist2D(hand[8], hand[12]) < palmSize * CONFIG.TWO_FINGER_PINCH_RATIO;
  return indexExt && middleExt && ringCurled && pinkyCurled && pinched;
}

export function isOpenPalm(hand: HandLandmarks): boolean {
  const palmSize = dist3D(hand[0], hand[9]) || 0.001;
  const thumbExt = dist3D(hand[4], hand[17]) > palmSize * 0.9;
  const indexExt = isFingerExtended3D(hand, 8, 6);
  const middleExt = isFingerExtended3D(hand, 12, 10);
  const ringExt = isFingerExtended3D(hand, 16, 14);
  const pinkyExt = isFingerExtended3D(hand, 20, 18);

  if (!(thumbExt && indexExt && middleExt && ringExt && pinkyExt)) return false;

  const avgSpread =
    (dist3D(hand[4], hand[8]) +
      dist3D(hand[8], hand[12]) +
      dist3D(hand[12], hand[16]) +
      dist3D(hand[16], hand[20])) /
    4;

  return avgSpread > palmSize * CONFIG.RASENGAN_SPREAD_RATIO;
}

/**
 * Nhận diện dấu tay "OK" (👌): đầu ngón cái (4) và đầu ngón trỏ (8) chụm thành vòng tròn,
 * ba ngón giữa (12), áp út (16) và út (20) duỗi thẳng. Dùng được cho cả tay trái lẫn tay phải.
 */
export function isOkHandSign(hand: HandLandmarks): boolean {
  const palmSize = dist3D(hand[0], hand[9]) || 0.001;
  const thumbIndexPinch = dist3D(hand[4], hand[8]) < palmSize * CONFIG.SUSANOO_OK_PINCH_RATIO;
  const middleExt = isFingerExtended3D(hand, 12, 10);
  const ringExt = isFingerExtended3D(hand, 16, 14);
  const pinkyExt = dist3D(hand[20], hand[0]) > dist3D(hand[18], hand[0]) * 1.04;
  const indexMiddleSeparated =
    dist3D(hand[8], hand[12]) > palmSize * CONFIG.SUSANOO_OK_INDEX_MIDDLE_GAP;
  const indexShorterThanMiddle = dist3D(hand[8], hand[0]) < dist3D(hand[12], hand[0]) * 0.96;

  return (
    thumbIndexPinch &&
    middleExt &&
    ringExt &&
    pinkyExt &&
    indexMiddleSeparated &&
    indexShorterThanMiddle &&
    !isOpenPalm(hand)
  );
}

export function getPalmCenterNorm(hand: HandLandmarks, out: Point2D = { x: 0, y: 0 }): Point2D {
  out.x = (hand[0].x + hand[5].x + hand[9].x + hand[13].x + hand[17].x) * 0.2;
  out.y = (hand[0].y + hand[5].y + hand[9].y + hand[13].y + hand[17].y) * 0.2;
  return out;
}

export function isCShapeHand(hand: HandLandmarks): boolean {
  const palmSize = dist2D(hand[0], hand[9]) || 0.001;
  const thumbIndexGap = dist2D(hand[4], hand[8]);
  const indexAwayFromWrist = dist2D(hand[8], hand[0]) > palmSize * 0.85;
  const middleAwayFromWrist = dist2D(hand[12], hand[0]) > palmSize * 0.82;
  const hasCGap = thumbIndexGap > palmSize * 0.22 && thumbIndexGap < palmSize * 1.65;
  return indexAwayFromWrist && middleAwayFromWrist && hasCGap;
}

export function isClawHand(hand: HandLandmarks): boolean {
  const palmSize = dist2D(hand[0], hand[9]) || 0.001;
  const palmCenter = getPalmCenterNorm(hand);
  if (isTwoFingerSeal(hand)) return false;

  let extendedCount = 0;
  const tips = [8, 12, 16, 20];
  for (let i = 0; i < tips.length; i++) {
    if (dist2D(hand[tips[i]], hand[0]) > palmSize * 0.82) extendedCount++;
  }

  const avgTipSpread =
    (dist2D(hand[4], palmCenter) +
      dist2D(hand[8], palmCenter) +
      dist2D(hand[12], palmCenter) +
      dist2D(hand[16], palmCenter) +
      dist2D(hand[20], palmCenter)) /
    5;

  return extendedCount >= 3 && avgTipSpread > palmSize * 0.48;
}

export function getFaceDirection(face: FaceLandmarks): Point2D {
  const nose = face[1];
  const leftCheek = face[234];
  const rightCheek = face[454];
  const forehead = face[10];
  const chin = face[152];
  const midX = (leftCheek.x + rightCheek.x) * 0.5;
  const midY = (forehead.y + chin.y) * 0.5;
  const faceW = dist2D(leftCheek, rightCheek) || 0.1;
  const faceH = dist2D(forehead, chin) || 0.1;
  const yaw = -((nose.x - midX) / faceW) * 2.6;
  const pitch = ((nose.y - midY) / faceH) * 1.4;
  return {
    x: Math.max(-1.2, Math.min(1.2, yaw)),
    y: Math.max(-0.8, Math.min(0.8, pitch))
  };
}

export function computeEAR(
  face: FaceLandmarks,
  indices: readonly [number, number, number, number, number, number]
): number {
  const [p1, p2, p3, p4, p5, p6] = indices;
  const v1 = dist2D(face[p2], face[p6]);
  const v2 = dist2D(face[p3], face[p5]);
  const h = dist2D(face[p1], face[p4]) || 0.001;
  return (v1 + v2) / (2.0 * h);
}

export function detectCrossSeal(hands: readonly HandLandmarks[]): boolean {
  if (hands.length < 2) return false;
  const h1 = hands[0];
  const h2 = hands[1];
  if (!isTwoFingerSeal(h1) || !isTwoFingerSeal(h2)) return false;

  const mid1 = {
    x: (h1[6].x + h1[8].x + h1[10].x + h1[12].x) * 0.25,
    y: (h1[6].y + h1[8].y + h1[10].y + h1[12].y) * 0.25
  };
  const mid2 = {
    x: (h2[6].x + h2[8].x + h2[10].x + h2[12].x) * 0.25,
    y: (h2[6].y + h2[8].y + h2[10].y + h2[12].y) * 0.25
  };
  if (dist2D(mid1, mid2) > CONFIG.CROSS_SEAL_MAX_DIST) return false;

  const v1 = { x: h1[8].x - h1[5].x, y: h1[8].y - h1[5].y };
  const v2 = { x: h2[8].x - h2[5].x, y: h2[8].y - h2[5].y };
  const angle = angleBetweenVectorsDeg(v1, v2);
  return angle >= CONFIG.CROSS_SEAL_MIN_ANGLE_DEG && angle <= CONFIG.CROSS_SEAL_MAX_ANGLE_DEG;
}

function getBlendshapeScore(
  categories: readonly Category[] | null,
  name: string
): number {
  if (!categories) return 0;
  for (let i = 0; i < categories.length; i++) {
    if (categories[i].categoryName === name) {
      return categories[i].score;
    }
  }
  return 0;
}

// ============================================================================
// BỘ NHẬN DIỆN 8 NHẪN THUẬT
// ============================================================================

export class GestureRecognizer {
  public readonly state: JutsuState = {
    teleportActive: false,
    teleportCenterX: 0,
    teleportCenterY: 0,

    rasenganActive: false,
    rasenganX: 0,
    rasenganY: 0,
    rasenganPalmX: 0,
    rasenganPalmY: 0,
    rasenganNormalX: 0,
    rasenganNormalY: -0.25,
    rasenganNormalZ: -0.97,
    rasenganRadius: 50,
    rasenganAlpha: 0,

    clonesActive: false,
    cloneCount: 2,
    cloneAlpha: 0,
    crossSealStartTime: 0,
    lastCloneToggleTime: 0,
    clonePendingCast: false,
    cloneCastTriggerTime: 0,

    eyesClosedStartTime: 0,
    eyeChargeRatio: 0,
    sharinganReady: false,
    sharinganActive: false,
    sharinganActivationTime: 0,
    sharinganRotation: 0,
    redFlashAlpha: 0,

    fireballActive: false,
    fireballCharge: 0,
    fireballOriginX: 0,
    fireballOriginY: 0,
    fireballDirX: 0,
    fireballDirY: 0,

    rasenshurikenActive: false,
    rasenshurikenLevel: 0,

    chidoriActive: false,
    chidoriX: 0,
    chidoriY: 0,
    chidoriRadius: 48,
    chidoriAlpha: 0,

    kamuiActive: false,
    kamuiEye: null,
    kamuiWinkStartTime: 0,
    kamuiActiveStartTime: 0,
    kamuiLastSeenTime: 0,
    kamuiChargeRatio: 0,
    kamuiVanished: false,
    kamuiVanishX: 0,
    kamuiVanishY: 0,
    kamuiStrength: 0,
    kamuiRotation: 0,

    susanooActive: false,
    susanooAlpha: 0,
    susanooCenterX: 640,
    susanooCenterY: 420,
    susanooScale: 180,

    rinneganActive: false,
    rinneganPulsePhase: 0,
    rinneganFlashAlpha: 0,
    blinkPrevClosed: false,
    blinkClosedStartTime: 0,
    lastBlinkCompleteTime: 0,

    shinraActive: false,
    shinraStartTime: 0,
    shinraOriginX: 640,
    shinraOriginY: 360,
    shinraHandsWereApart: false,
    lastShinraTime: 0
  };

  // Biến tạm tái sử dụng để tránh cấp phát mới mỗi frame
  private readonly tmpPtA: Point2D = { x: 0, y: 0 };
  private readonly tmpPtB: Point2D = { x: 0, y: 0 };
  private readonly tmpPtC: Point2D = { x: 0, y: 0 };
  private readonly tmpPtD: Point2D = { x: 0, y: 0 };
  private readonly tmpPtE: Point2D = { x: 0, y: 0 };
  private readonly tmpPtF: Point2D = { x: 0, y: 0 };
  private readonly tmpPtG: Point2D = { x: 0, y: 0 };
  private readonly tmpNormA: Point2D = { x: 0, y: 0 };
  private readonly tmpNormB: Point2D = { x: 0, y: 0 };

  public toggleCloneCount(): 2 | 4 {
    this.state.cloneCount = this.state.cloneCount === 2 ? 4 : 2;
    return this.state.cloneCount;
  }

  public clearClones(): void {
    this.state.clonesActive = false;
    this.state.clonePendingCast = false;
    this.state.cloneCastTriggerTime = 0;
  }

  public processFrame(
    hands: readonly HandLandmarks[],
    handednesses: readonly Category[][],
    face: FaceLandmarks | null,
    faceBlendshapes: readonly Classifications[] | null,
    camera: CameraManager,
    nowMs: number
  ): GestureFrameEvents {
    const blendshapes = faceBlendshapes?.[0]?.categories ?? null;
    const s = this.state;

    // -------------------------------------------------------------------------
    // 1) DỊCH CHUYỂN TỨC THỜI (2 ngón chụm chạm vùng trán landmark 10 hoặc 151)
    // -------------------------------------------------------------------------
    let teleportDetected = false;
    if (face && hands.length > 0) {
      const forehead10 = face[10];
      const forehead151 = face[151];
      for (let i = 0; i < hands.length; i++) {
        const hand = hands[i];
        if (isTwoFingerSeal(hand)) {
          this.tmpNormA.x = (hand[8].x + hand[12].x) * 0.5;
          this.tmpNormA.y = (hand[8].y + hand[12].y) * 0.5;
          if (
            dist2D(this.tmpNormA, forehead10) < CONFIG.FOREHEAD_TOUCH_DIST ||
            dist2D(this.tmpNormA, forehead151) < CONFIG.FOREHEAD_TOUCH_DIST
          ) {
            teleportDetected = true;
            break;
          }
        }
      }
    }

    let teleportTriggered: "enter" | "exit" | null = null;
    if (teleportDetected && !s.teleportActive) {
      s.teleportActive = true;
      if (face) {
        camera.toCanvasCoords(face[1], this.tmpPtA);
        s.teleportCenterX = this.tmpPtA.x;
        s.teleportCenterY = this.tmpPtA.y;
      } else {
        s.teleportCenterX = camera.canvas.width * 0.5;
        s.teleportCenterY = camera.canvas.height * 0.5;
      }
      teleportTriggered = "enter";
    } else if (!teleportDetected && s.teleportActive) {
      s.teleportActive = false;
      if (face) {
        camera.toCanvasCoords(face[1], this.tmpPtA);
        s.teleportCenterX = this.tmpPtA.x;
        s.teleportCenterY = this.tmpPtA.y;
      } else {
        s.teleportCenterX = camera.canvas.width * 0.5;
        s.teleportCenterY = camera.canvas.height * 0.5;
      }
      teleportTriggered = "exit";
    }

    // -------------------------------------------------------------------------
    // 2) PHÂN LOẠI BÀN TAY PHẢI & BÀN TAY TRÁI
    // -------------------------------------------------------------------------
    let rightHand: HandLandmarks | null = null;
    let leftHand: HandLandmarks | null = null;
    for (let i = 0; i < hands.length; i++) {
      const label = handednesses[i]?.[0]?.categoryName;
      if (label === CONFIG.RIGHT_HAND_MEDIAPIPE_LABEL && !rightHand) {
        rightHand = hands[i];
      } else if (!leftHand) {
        leftHand = hands[i];
      }
    }

    // -------------------------------------------------------------------------
    // 2A) LÔI ĐỘN: CHIDORI (Tay trái nắm cổ tay phải + tay phải khum móng vuốt)
    // -------------------------------------------------------------------------
    let chidoriDetected = false;
    if (!s.teleportActive && rightHand && leftHand) {
      const rightWrist = rightHand[0];
      const rightPalmNorm = getPalmCenterNorm(rightHand, this.tmpNormA);
      const leftPalmNorm = getPalmCenterNorm(leftHand, this.tmpNormB);
      const distLeftToRightWrist = Math.min(
        dist2D(leftPalmNorm, rightWrist),
        dist2D(leftHand[8], rightWrist),
        dist2D(leftHand[9], rightWrist),
        dist2D(leftHand[12], rightWrist)
      );
      const distLeftToRightPalm = dist2D(leftPalmNorm, rightPalmNorm);

      if (
        distLeftToRightWrist < CONFIG.CHIDORI_WRIST_GRAB_DIST &&
        isClawHand(rightHand) &&
        (!isOpenPalm(rightHand) || distLeftToRightWrist < distLeftToRightPalm * 0.96)
      ) {
        const pCenter = camera.toCanvasCoords(rightPalmNorm, this.tmpPtA);
        const p0 = camera.toCanvasCoords(rightHand[0], this.tmpPtB);
        const p9 = camera.toCanvasCoords(rightHand[9], this.tmpPtC);
        const palmPx = Math.hypot(p0.x - p9.x, p0.y - p9.y);
        const targetR = Math.max(26, palmPx * 0.78);

        if (!s.chidoriActive) {
          s.chidoriX = pCenter.x;
          s.chidoriY = pCenter.y;
          s.chidoriRadius = targetR;
        } else {
          s.chidoriX += (pCenter.x - s.chidoriX) * 0.42;
          s.chidoriY += (pCenter.y - s.chidoriY) * 0.42;
          s.chidoriRadius += (targetR - s.chidoriRadius) * 0.35;
        }
        chidoriDetected = true;
      }
    }

    s.chidoriActive = chidoriDetected;
    s.chidoriAlpha = s.chidoriActive
      ? Math.min(1, s.chidoriAlpha + 0.18)
      : Math.max(0, s.chidoriAlpha - 0.14);

    // -------------------------------------------------------------------------
    // 2B) RASENGAN & PHONG ĐỘN: RASENSHURIKEN (ĐỊNH VỊ 3D TRÊN LÒNG BÀN TAY & PHỐI CẢNH)
    // -------------------------------------------------------------------------
    let rasenganDetected = false;
    let rasenshurikenDetected = false;
    if (!s.teleportActive && !s.chidoriActive && rightHand && isOpenPalm(rightHand)) {
      const rightPalmNorm = getPalmCenterNorm(rightHand, this.tmpNormA);
      const palmCanvas = camera.toCanvasCoords(rightPalmNorm, this.tmpPtA);
      const p0 = camera.toCanvasCoords(rightHand[0], this.tmpPtB);
      const p9 = camera.toCanvasCoords(rightHand[9], this.tmpPtC);
      const p5 = camera.toCanvasCoords(rightHand[5], this.tmpPtD);
      const p17 = camera.toCanvasCoords(rightHand[17], this.tmpPtE);

      const drawW = camera.viewMetrics.drawW;
      const p0z = (rightHand[0].z ?? 0) * drawW;
      const p9z = (rightHand[9].z ?? 0) * drawW;
      const p5z = (rightHand[5].z ?? 0) * drawW;
      const p17z = (rightHand[17].z ?? 0) * drawW;

      // Kích thước lòng bàn tay thật trong không gian 3D (không bị co ngắn khi nghiêng bàn tay nằm ngang)
      const palmLen3D = Math.hypot(p9.x - p0.x, p9.y - p0.y, p9z - p0z);
      const palmWid3D = Math.hypot(p17.x - p5.x, p17.y - p5.y, p17z - p5z);
      const palmPx3D = Math.max(palmLen3D, palmWid3D * 1.15);

      // Pháp tuyến mặt lòng bàn tay trong hệ tọa độ canvas lật gương (+X phải, +Y xuống, -Z hướng về camera)
      const ux = p5.x - p0.x;
      const uy = p5.y - p0.y;
      const uz = p5z - p0z;
      const vx = p17.x - p0.x;
      const vy = p17.y - p0.y;
      const vz = p17z - p0z;
      const handSign = CONFIG.RIGHT_HAND_MEDIAPIPE_LABEL === "Left" ? -1 : 1;

      let nx = handSign * (uy * vz - uz * vy);
      let ny = handSign * (uz * vx - ux * vz);
      let nz = handSign * (ux * vy - uy * vx);
      const nMag = Math.hypot(nx, ny, nz);
      if (nMag > 1e-4) {
        nx /= nMag;
        ny /= nMag;
        nz /= nMag;

        // Kiểm tra hướng khum tự nhiên của ngón trỏ (8) & ngón giữa (12) để xác định đúng mặt lòng bàn tay
        const p8 = camera.toCanvasCoords(rightHand[8], this.tmpPtF);
        const p12 = camera.toCanvasCoords(rightHand[12], this.tmpPtG);
        const p8z = (rightHand[8].z ?? 0) * drawW;
        const p12z = (rightHand[12].z ?? 0) * drawW;
        const cuppingDot =
          (p8.x - p5.x) * nx +
          (p8.y - p5.y) * ny +
          (p8z - p5z) * nz +
          ((p12.x - p9.x) * nx + (p12.y - p9.y) * ny + (p12z - p9z) * nz);

        // Ưu tiên chuẩn hóa về nửa không gian trên/hướng camera (lòng bàn tay khi tụ Rasengan);
        // chỉ dùng độ khum ngón tay để phân định khi bàn tay dựng nghiêng sát cạnh (|upFrontScore| < 0.15)
        const upFrontScore = -0.78 * ny - 0.62 * nz;
        const shouldFlip =
          upFrontScore < -0.02 ||
          (Math.abs(upFrontScore) <= 0.15 && cuppingDot < 0);
        if (shouldFlip) {
          nx = -nx;
          ny = -ny;
          nz = -nz;
        }
      } else {
        nx = 0;
        ny = -0.25;
        nz = -0.97;
      }

      const baseRadius = Math.max(24, palmPx3D * CONFIG.RASENGAN_SIZE_MULTIPLIER);
      const perspectiveScale = 1 + Math.max(0, -nz) * CONFIG.RASENGAN_PERSPECTIVE_GAIN;
      const targetRadius = baseRadius * perspectiveScale;
      const liftDist = targetRadius * CONFIG.RASENGAN_PALM_OFFSET;

      // Nhấc cầu Rasengan nổi hẳn lên trên bề mặt lòng bàn tay theo vector pháp tuyến 3D (không bao giờ tụt xuống dưới cổ tay/mu bàn tay)
      const nyUp = Math.min(ny, 0);
      const targetX = palmCanvas.x + nx * liftDist;
      const targetY =
        palmCanvas.y + (nyUp - CONFIG.RASENGAN_UPWARD_BIAS * (1 - Math.abs(nyUp))) * liftDist;

      if (!s.rasenganActive) {
        s.rasenganX = targetX;
        s.rasenganY = targetY;
        s.rasenganPalmX = palmCanvas.x;
        s.rasenganPalmY = palmCanvas.y;
        s.rasenganNormalX = nx;
        s.rasenganNormalY = ny;
        s.rasenganNormalZ = nz;
        s.rasenganRadius = targetRadius * 0.4;
      } else {
        const k = CONFIG.RASENGAN_SMOOTHING;
        s.rasenganX += (targetX - s.rasenganX) * k;
        s.rasenganY += (targetY - s.rasenganY) * k;
        s.rasenganPalmX += (palmCanvas.x - s.rasenganPalmX) * k;
        s.rasenganPalmY += (palmCanvas.y - s.rasenganPalmY) * k;
        s.rasenganRadius += (targetRadius - s.rasenganRadius) * k;

        const snx = s.rasenganNormalX + (nx - s.rasenganNormalX) * k;
        const sny = s.rasenganNormalY + (ny - s.rasenganNormalY) * k;
        const snz = s.rasenganNormalZ + (nz - s.rasenganNormalZ) * k;
        const sMag = Math.hypot(snx, sny, snz) || 1;
        s.rasenganNormalX = snx / sMag;
        s.rasenganNormalY = sny / sMag;
        s.rasenganNormalZ = snz / sMag;
      }
      rasenganDetected = true;

      const raisedAboveHead = face
        ? rightPalmNorm.y < face[10].y + 0.04
        : rightPalmNorm.y < CONFIG.RASENSHURIKEN_HIGH_Y;

      let compressedByLeft = false;
      if (leftHand) {
        const leftPalmNorm = getPalmCenterNorm(leftHand, this.tmpNormB);
        const compressDist = Math.min(
          dist2D(leftPalmNorm, rightPalmNorm),
          dist2D(leftHand[8], rightPalmNorm),
          dist2D(leftHand[12], rightPalmNorm)
        );
        if (compressDist < CONFIG.RASENSHURIKEN_COMPRESS_DIST) {
          compressedByLeft = true;
        }
      }
      rasenshurikenDetected = raisedAboveHead || compressedByLeft;
    }

    s.rasenganActive = rasenganDetected;
    s.rasenshurikenActive = rasenshurikenDetected;
    if (s.rasenganActive) {
      s.rasenganAlpha = Math.min(1, s.rasenganAlpha + 0.14);
      s.rasenshurikenLevel = s.rasenshurikenActive
        ? Math.min(1, s.rasenshurikenLevel + 0.1)
        : Math.max(0, s.rasenshurikenLevel - 0.1);
    } else {
      s.rasenganAlpha = Math.max(0, s.rasenganAlpha - 0.12);
      s.rasenshurikenLevel = Math.max(0, s.rasenshurikenLevel - 0.12);
    }

    // -------------------------------------------------------------------------
    // 2C) HỎA ĐỘN: HÀO HỎA CẦU (Tay khum chữ C gần miệng/cằm + Mở miệng rộng)
    // -------------------------------------------------------------------------
    let fireballDetected = false;
    if (!s.teleportActive && face && hands.length > 0) {
      let mouthOpen = false;
      if (blendshapes) {
        mouthOpen = getBlendshapeScore(blendshapes, "jawOpen") >= CONFIG.FIREBALL_JAW_OPEN_THRESHOLD;
      } else if (face[13] && face[14] && face[61] && face[291]) {
        const mouthH = dist2D(face[13], face[14]);
        const mouthW = dist2D(face[61], face[291]) || 0.001;
        mouthOpen = mouthH / mouthW >= CONFIG.FIREBALL_MAR_THRESHOLD;
      }

      if (mouthOpen && face[13] && face[14] && face[152]) {
        this.tmpNormA.x = (face[13].x + face[14].x) * 0.5;
        this.tmpNormA.y = (face[13].y + face[14].y) * 0.5;
        const chinNorm = face[152];

        for (let i = 0; i < hands.length; i++) {
          const hand = hands[i];
          if (isCShapeHand(hand)) {
            this.tmpNormB.x = (hand[4].x + hand[8].x) * 0.5;
            this.tmpNormB.y = (hand[4].y + hand[8].y) * 0.5;
            const palmNorm = getPalmCenterNorm(hand);
            const handDist = Math.min(
              dist2D(this.tmpNormB, this.tmpNormA),
              dist2D(this.tmpNormB, chinNorm),
              dist2D(palmNorm, chinNorm)
            );
            if (handDist < CONFIG.FIREBALL_HAND_MOUTH_DIST) {
              const mouthPx = camera.toCanvasCoords(this.tmpNormA, this.tmpPtA);
              const dir = getFaceDirection(face);
              s.fireballOriginX = mouthPx.x;
              s.fireballOriginY = mouthPx.y;
              s.fireballDirX = dir.x;
              s.fireballDirY = dir.y;
              fireballDetected = true;
              break;
            }
          }
        }
      }
    }

    s.fireballActive = fireballDetected;
    s.fireballCharge = s.fireballActive
      ? Math.min(1, s.fireballCharge + 0.09)
      : Math.max(0, s.fireballCharge - 0.08);

    // -------------------------------------------------------------------------
    // 3) ẢNH PHÂN THÂN CHI THUẬT (Ấn dấu cộng + -> phát âm thanh -> đợi 1s thi triển)
    // -------------------------------------------------------------------------
    let cloneAudioCue: "cast" | "dispell" | null = null;
    let cloneEffectTriggered: "cast" | "dispell" | null = null;

    if (s.clonePendingCast && nowMs - s.cloneCastTriggerTime >= CONFIG.CLONE_CAST_DELAY_MS) {
      s.clonePendingCast = false;
      s.cloneCastTriggerTime = 0;
      s.clonesActive = true;
      s.lastCloneToggleTime = nowMs;
      cloneEffectTriggered = "cast";
    }

    const isCrossSeal = !s.teleportActive && !s.clonePendingCast && detectCrossSeal(hands);
    if (isCrossSeal) {
      if (s.crossSealStartTime === 0) {
        s.crossSealStartTime = nowMs;
      } else if (
        nowMs - s.crossSealStartTime >= CONFIG.CLONE_HOLD_MS &&
        nowMs - s.lastCloneToggleTime >= CONFIG.CLONE_TOGGLE_COOLDOWN_MS
      ) {
        s.lastCloneToggleTime = nowMs;
        s.crossSealStartTime = 0;

        if (!s.clonesActive) {
          // Thi triển: phát âm thanh ngay khi kết ấn, 1 giây sau mới bung khói & hiện phân thân
          s.clonePendingCast = true;
          s.cloneCastTriggerTime = nowMs;
          cloneAudioCue = "cast";
        } else {
          // Giải phân thân: hủy phân thân ngay kèm 0.5 giây cuối của file âm thanh
          s.clonesActive = false;
          cloneAudioCue = "dispell";
          cloneEffectTriggered = "dispell";
        }
      }
    } else {
      s.crossSealStartTime = 0;
    }

    s.cloneAlpha = s.clonesActive
      ? Math.min(1, s.cloneAlpha + 0.08)
      : Math.max(0, s.cloneAlpha - 0.08);

    // -------------------------------------------------------------------------
    // 4) MANGEKYOU SHARINGAN (ITACHI) & KAMUI (OBITO/KAKASHI)
    // -------------------------------------------------------------------------
    let rightEyeClosed = false;
    let leftEyeClosed = false;
    let rightEyeWideOpen = false;
    let blinkLScore = 0;

    if (face) {
      if (blendshapes) {
        blinkLScore = getBlendshapeScore(blendshapes, "eyeBlinkLeft");
        const blinkRScore = getBlendshapeScore(blendshapes, "eyeBlinkRight");
        leftEyeClosed = blinkLScore >= CONFIG.EYE_BLINK_THRESHOLD;
        rightEyeClosed = blinkRScore >= CONFIG.EYE_BLINK_THRESHOLD;
        rightEyeWideOpen = blinkRScore <= CONFIG.KAMUI_WINK_OPEN_THRESH;
      } else {
        const earRight = computeEAR(face, EAR_RIGHT_EYE_INDICES);
        const earLeft = computeEAR(face, EAR_LEFT_EYE_INDICES);
        rightEyeClosed = earRight < CONFIG.EYE_EAR_THRESHOLD;
        leftEyeClosed = earLeft < CONFIG.EYE_EAR_THRESHOLD;
        rightEyeWideOpen = earRight > CONFIG.EYE_EAR_THRESHOLD + 0.03;
      }
    }

    const bothEyesClosed = rightEyeClosed && leftEyeClosed;

    // 4A) KAMUI: Tay che 1 bên mắt HOẶC nhắm mắt trái + mở to mắt phải
    let kamuiTargetEye: KamuiEyeTarget = null;
    if (!s.teleportActive && face && face.length > 477) {
      const irisRightEye = face[468];
      const irisLeftEye = face[473];

      if (hands.length > 0 && !s.fireballActive) {
        let handCoveringRight = false;
        let handCoveringLeft = false;
        for (let i = 0; i < hands.length; i++) {
          const hand = hands[i];
          const palmNorm = getPalmCenterNorm(hand, this.tmpNormA);
          const checkPts = [palmNorm, hand[8], hand[9], hand[12]];
          for (let j = 0; j < checkPts.length; j++) {
            const pt = checkPts[j];
            if (dist2D(pt, irisRightEye) < CONFIG.KAMUI_HAND_COVER_DIST) handCoveringRight = true;
            if (dist2D(pt, irisLeftEye) < CONFIG.KAMUI_HAND_COVER_DIST) handCoveringLeft = true;
          }
        }
        if (handCoveringLeft && !handCoveringRight && !rightEyeClosed) {
          kamuiTargetEye = "RIGHT_EYE_468";
        } else if (handCoveringRight && !handCoveringLeft && !leftEyeClosed) {
          kamuiTargetEye = "LEFT_EYE_473";
        }
      }

      if (!kamuiTargetEye) {
        const leftWinkRightOpen =
          (blendshapes ? blinkLScore >= CONFIG.KAMUI_WINK_CLOSED_THRESH : leftEyeClosed) &&
          rightEyeWideOpen;

        if (leftWinkRightOpen) {
          if (s.kamuiWinkStartTime === 0) s.kamuiWinkStartTime = nowMs;
          if (nowMs - s.kamuiWinkStartTime >= CONFIG.KAMUI_WINK_HOLD_MS) {
            kamuiTargetEye = "RIGHT_EYE_468";
          }
        } else {
          s.kamuiWinkStartTime = 0;
        }
      } else {
        s.kamuiWinkStartTime = 0;
      }
    } else {
      s.kamuiWinkStartTime = 0;
    }

    let kamuiVanishTriggered: "enter" | "exit" | null = null;

    if (kamuiTargetEye) {
      s.kamuiActive = true;
      s.kamuiEye = kamuiTargetEye;
      s.kamuiLastSeenTime = nowMs;
      if (s.kamuiActiveStartTime === 0) {
        s.kamuiActiveStartTime = nowMs;
      }

      const irisIdx = kamuiTargetEye === "RIGHT_EYE_468" ? 468 : 473;
      if (face && face[irisIdx]) {
        const eyePx = camera.toCanvasCoords(face[irisIdx], this.tmpPtA);
        s.kamuiVanishX = eyePx.x;
        s.kamuiVanishY = eyePx.y;
      }

      const kamuiElapsed = nowMs - s.kamuiActiveStartTime;
      s.kamuiChargeRatio = Math.min(1, kamuiElapsed / CONFIG.KAMUI_VANISH_HOLD_MS);

      if (kamuiElapsed >= CONFIG.KAMUI_VANISH_HOLD_MS && !s.kamuiVanished) {
        s.kamuiVanished = true;
        kamuiVanishTriggered = "enter";
      }

      s.kamuiStrength = Math.min(1, s.kamuiStrength + 0.085);
      s.kamuiRotation += 0.055 + s.kamuiStrength * 0.09;
    } else if (
      s.kamuiActive &&
      s.kamuiLastSeenTime > 0 &&
      nowMs - s.kamuiLastSeenTime < CONFIG.KAMUI_GRACE_MS &&
      !s.teleportActive
    ) {
      // Giữ trạng thái trong khoảng trễ ngắn tránh mất tracking 1-2 frame làm reset bộ đếm 3 giây
      const kamuiElapsed = nowMs - s.kamuiActiveStartTime;
      s.kamuiChargeRatio = Math.min(1, kamuiElapsed / CONFIG.KAMUI_VANISH_HOLD_MS);
      if (kamuiElapsed >= CONFIG.KAMUI_VANISH_HOLD_MS && !s.kamuiVanished) {
        s.kamuiVanished = true;
        kamuiVanishTriggered = "enter";
      }
      s.kamuiRotation += 0.055 + s.kamuiStrength * 0.09;
    } else {
      if (s.kamuiVanished) {
        s.kamuiVanished = false;
        s.kamuiStrength = 0;
        kamuiVanishTriggered = "exit";
      } else {
        s.kamuiStrength = Math.max(0, s.kamuiStrength - 0.1);
      }
      s.kamuiActive = false;
      s.kamuiActiveStartTime = 0;
      s.kamuiLastSeenTime = 0;
      s.kamuiChargeRatio = 0;
    }

    // 4B) MANGEKYOU SHARINGAN (ITACHI) & RINNEGAN (NHÁY MẮT 2 LẦN < 2 GIÂY)
    let sharinganTriggered = false;
    let rinneganTriggered: "enter" | "exit" | null = null;
    let eyeChargeVisible = false;
    let eyeChargePct = 0;
    let eyeChargeReady = false;
    let eyeChargeLabel = "Tụ Chakra Mắt (Nhắm chặt 1.0s)";
    let eyeChargeReadyText = "Sẵn sàng mở mắt!";

    if (face && !s.kamuiActive && !s.teleportActive) {
      if (bothEyesClosed) {
        if (!s.blinkPrevClosed) {
          s.blinkPrevClosed = true;
          s.blinkClosedStartTime = nowMs;
        }
      } else if (s.blinkPrevClosed) {
        s.blinkPrevClosed = false;
        const blinkDur = nowMs - s.blinkClosedStartTime;
        // Một cái chớp mắt hợp lệ: >= 35ms (chống nhiễu) và < 1000ms (tránh đụng Sharingan)
        if (
          blinkDur >= CONFIG.RINNEGAN_BLINK_MIN_MS &&
          blinkDur < CONFIG.SHARINGAN_CHARGE_MS
        ) {
          const gap = nowMs - s.lastBlinkCompleteTime;
          if (
            s.lastBlinkCompleteTime > 0 &&
            gap >= CONFIG.RINNEGAN_BLINK_MIN_GAP_MS &&
            gap <= CONFIG.RINNEGAN_DOUBLE_BLINK_WINDOW_MS
          ) {
            s.rinneganActive = !s.rinneganActive;
            s.lastBlinkCompleteTime = 0;
            if (s.rinneganActive) {
              s.sharinganActive = false;
              s.rinneganFlashAlpha = 0.65;
              rinneganTriggered = "enter";
            } else {
              rinneganTriggered = "exit";
            }
          } else {
            s.lastBlinkCompleteTime = nowMs;
          }
        } else {
          s.lastBlinkCompleteTime = 0;
        }
      }
    } else {
      s.blinkPrevClosed = false;
      s.blinkClosedStartTime = 0;
    }

    if (s.rinneganActive) {
      s.rinneganPulsePhase += 0.06;
    }

    if (bothEyesClosed && !s.kamuiActive) {
      if (s.sharinganActive) {
        s.sharinganActive = false;
      }
      if (s.eyesClosedStartTime === 0) {
        s.eyesClosedStartTime = nowMs;
      }
      const elapsed = nowMs - s.eyesClosedStartTime;
      s.eyeChargeRatio = Math.min(1, elapsed / CONFIG.SHARINGAN_CHARGE_MS);
      if (elapsed >= CONFIG.SHARINGAN_CHARGE_MS) {
        s.sharinganReady = true;
      }
      eyeChargeVisible = true;
      eyeChargePct = Math.round(s.eyeChargeRatio * 100);
      eyeChargeReady = s.sharinganReady;
    } else {
      if (s.sharinganReady && face && !s.kamuiActive) {
        s.sharinganActive = true;
        s.rinneganActive = false;
        s.sharinganActivationTime = nowMs;
        s.redFlashAlpha = 0.72;
        sharinganTriggered = true;
      }
      s.eyesClosedStartTime = 0;
      s.eyeChargeRatio = 0;
      s.sharinganReady = false;

      if (s.kamuiActive) {
        eyeChargeVisible = true;
        eyeChargePct = Math.round(s.kamuiChargeRatio * 100);
        eyeChargeReady = s.kamuiVanished;
        eyeChargeLabel = "Hút Không Gian Kamui (Giữ 3.0s)";
        eyeChargeReadyText = "Đã biến mất vào Kamui!";
      }
    }

    // -------------------------------------------------------------------------
    // 5) SUSANOO — SASUKE (Giơ bất kỳ tay nào thành dấu "OK")
    // -------------------------------------------------------------------------
    let susanooDetected = false;
    if (!s.teleportActive && hands.length > 0) {
      for (let i = 0; i < hands.length; i++) {
        if (isOkHandSign(hands[i])) {
          susanooDetected = true;
          break;
        }
      }
    }

    s.susanooActive = susanooDetected;
    s.susanooAlpha = s.susanooActive
      ? Math.min(1, s.susanooAlpha + 0.085)
      : Math.max(0, s.susanooAlpha - 0.07);

    if (s.susanooActive || s.susanooAlpha > 0.01) {
      let targetCx = camera.canvas.width * 0.5;
      let targetCy = camera.canvas.height * 0.62;
      let targetScale = Math.min(camera.canvas.width, camera.canvas.height) * 0.28;

      if (face && face[1] && face[152] && face[234] && face[454]) {
        const nosePx = camera.toCanvasCoords(face[1], this.tmpPtA);
        const chinPx = camera.toCanvasCoords(face[152], this.tmpPtB);
        const leftCheekPx = camera.toCanvasCoords(face[234], this.tmpPtC);
        const rightCheekPx = camera.toCanvasCoords(face[454], this.tmpPtD);
        const faceW = Math.hypot(leftCheekPx.x - rightCheekPx.x, leftCheekPx.y - rightCheekPx.y);

        targetCx = nosePx.x;
        targetCy = chinPx.y + faceW * 0.95;
        targetScale = Math.max(90, faceW * 1.35);
      }

      if (!s.susanooActive && s.susanooAlpha <= 0.08) {
        s.susanooCenterX = targetCx;
        s.susanooCenterY = targetCy;
        s.susanooScale = targetScale;
      } else {
        s.susanooCenterX += (targetCx - s.susanooCenterX) * 0.25;
        s.susanooCenterY += (targetCy - s.susanooCenterY) * 0.25;
        s.susanooScale += (targetScale - s.susanooScale) * 0.25;
      }
    }

    // -------------------------------------------------------------------------
    // 6) THẦN LA THIÊN CHINH — SHINRA TENSEI (Đập 2 lòng bàn tay khi bật Rinnegan)
    // -------------------------------------------------------------------------
    let shinraTriggered = false;
    if (s.shinraActive && nowMs - s.shinraStartTime >= CONFIG.SHINRA_DURATION_MS) {
      s.shinraActive = false;
    }

    if (s.rinneganActive && !s.teleportActive && hands.length >= 2) {
      const h0 = hands[0];
      const h1 = hands[1];
      const palm0 = getPalmCenterNorm(h0, this.tmpNormA);
      const palm1 = getPalmCenterNorm(h1, this.tmpNormB);
      const palmDist = dist2D(palm0, palm1);
      const palmSize0 = dist2D(h0[0], h0[9]);
      const palmSize1 = dist2D(h1[0], h1[9]);
      const avgPalmSize = Math.max(0.06, (palmSize0 + palmSize1) * 0.5);

      const isApartNow = palmDist >= avgPalmSize * CONFIG.SHINRA_APART_RATIO;
      const isClapNow = palmDist <= Math.max(0.11, avgPalmSize * CONFIG.SHINRA_CLAP_RATIO);
      const isBothTwoFinger = isTwoFingerSeal(h0) && isTwoFingerSeal(h1);

      if (isApartNow) {
        s.shinraHandsWereApart = true;
      } else if (
        s.shinraHandsWereApart &&
        isClapNow &&
        !isBothTwoFinger &&
        nowMs - s.lastShinraTime >= CONFIG.SHINRA_COOLDOWN_MS
      ) {
        s.shinraHandsWereApart = false;
        s.shinraActive = true;
        s.shinraStartTime = nowMs;
        s.lastShinraTime = nowMs;
        const p0Canvas = camera.toCanvasCoords(palm0, this.tmpPtA);
        const p1Canvas = camera.toCanvasCoords(palm1, this.tmpPtB);
        s.shinraOriginX = (p0Canvas.x + p1Canvas.x) * 0.5;
        s.shinraOriginY = (p0Canvas.y + p1Canvas.y) * 0.5;
        shinraTriggered = true;
      }
    } else {
      s.shinraHandsWereApart = false;
    }

    // Thứ tự ưu tiên hiển thị HUD
    let primaryJutsu: JutsuId | null = null;
    if (s.teleportActive) primaryJutsu = "TELEPORT";
    else if (s.shinraActive) primaryJutsu = "SHINRA_TENSEI";
    else if (s.fireballActive) primaryJutsu = "FIREBALL";
    else if (s.chidoriActive) primaryJutsu = "CHIDORI";
    else if (s.rasenshurikenActive) primaryJutsu = "RASENSHURIKEN";
    else if (s.rasenganActive) primaryJutsu = "RASENGAN";
    else if (s.kamuiActive) primaryJutsu = "KAMUI";
    else if (s.susanooActive) primaryJutsu = "SUSANOO";
    else if (s.rinneganActive) primaryJutsu = "RINNEGAN";
    else if (s.sharinganActive) primaryJutsu = "SHARINGAN";
    else if (s.clonesActive) primaryJutsu = "CLONE";

    return {
      teleportTriggered,
      kamuiVanishTriggered,
      cloneAudioCue,
      cloneEffectTriggered,
      sharinganTriggered,
      rinneganTriggered,
      shinraTriggered,
      primaryJutsu,
      hasActiveJutsu: primaryJutsu !== null,
      eyeChargeVisible,
      eyeChargePct,
      eyeChargeReady,
      eyeChargeLabel,
      eyeChargeReadyText
    };
  }
}
