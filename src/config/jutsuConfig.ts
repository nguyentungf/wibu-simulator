export type JutsuId =
  | "TELEPORT"
  | "FIREBALL"
  | "CHIDORI"
  | "RASENSHURIKEN"
  | "RASENGAN"
  | "KAMUI"
  | "SUSANOO"
  | "RINNEGAN"
  | "SHINRA_TENSEI"
  | "SHARINGAN"
  | "CLONE";

export interface JutsuHudMeta {
  readonly jp: string;
  readonly name: string;
  readonly glowClass: string;
  readonly dotClass: string;
}

export const JUTSU_METADATA: Record<JutsuId, JutsuHudMeta> = {
  TELEPORT: {
    jp: "瞬間移動",
    name: "Dịch Chuyển Tức Thời",
    glowClass: "jutsu-glow-purple",
    dotClass: "w-2.5 h-2.5 rounded-full bg-purple-400 shrink-0"
  },
  FIREBALL: {
    jp: "火遁・豪火球の術",
    name: "Hỏa Độn: Hào Hỏa Cầu",
    glowClass: "jutsu-glow-orange",
    dotClass: "w-2.5 h-2.5 rounded-full bg-orange-400 shrink-0"
  },
  CHIDORI: {
    jp: "雷遁・千鳥",
    name: "Lôi Độn: Chidori",
    glowClass: "jutsu-glow-electric",
    dotClass: "w-2.5 h-2.5 rounded-full bg-blue-300 shrink-0"
  },
  RASENSHURIKEN: {
    jp: "風遁・螺旋手裏剣",
    name: "Phong Độn: Rasenshuriken",
    glowClass: "jutsu-glow-cyan",
    dotClass: "w-2.5 h-2.5 rounded-full bg-cyan-300 shrink-0"
  },
  RASENGAN: {
    jp: "螺旋丸",
    name: "Rasengan — La Toàn Hoàn",
    glowClass: "jutsu-glow-blue",
    dotClass: "w-2.5 h-2.5 rounded-full bg-sky-400 shrink-0"
  },
  KAMUI: {
    jp: "神威・万華鏡写輪眼",
    name: "Kamui — Thần Uy (Obito)",
    glowClass: "jutsu-glow-kamui",
    dotClass: "w-2.5 h-2.5 rounded-full bg-rose-500 shrink-0"
  },
  SUSANOO: {
    jp: "須佐能乎",
    name: "Susanoo — Tu Tá Năng Hồ (Sasuke)",
    glowClass: "jutsu-glow-susanoo",
    dotClass: "w-2.5 h-2.5 rounded-full bg-violet-400 shrink-0"
  },
  RINNEGAN: {
    jp: "輪廻眼",
    name: "Rinnegan — Luân Hồi Nhãn",
    glowClass: "jutsu-glow-rinnegan",
    dotClass: "w-2.5 h-2.5 rounded-full bg-indigo-300 shrink-0"
  },
  SHINRA_TENSEI: {
    jp: "神羅天征",
    name: "Thần La Thiên Chinh (Shinra Tensei)",
    glowClass: "jutsu-glow-shinra",
    dotClass: "w-2.5 h-2.5 rounded-full bg-fuchsia-300 shrink-0"
  },
  SHARINGAN: {
    jp: "万華鏡写輪眼",
    name: "Mangekyou Sharingan",
    glowClass: "jutsu-glow-red",
    dotClass: "w-2.5 h-2.5 rounded-full bg-red-500 shrink-0"
  },
  CLONE: {
    jp: "影分身の術",
    name: "Ảnh Phân Thân Chi Thuật",
    glowClass: "jutsu-glow-amber",
    dotClass: "w-2.5 h-2.5 rounded-full bg-amber-400 shrink-0"
  }
};

export const CONFIG = {
  // --- MediaPipe CDN & Models ---
  WASM_PATH: "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm",
  HAND_MODEL_URL:
    "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task",
  FACE_MODEL_URL:
    "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task",
  SEGMENTER_MODEL_URL:
    "https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_segmenter/float16/latest/selfie_segmenter.tflite",

  // --- Xử lý bàn tay phải khi lật gương ---
  // MediaPipe tính nhãn Left/Right trên khung hình gốc chưa lật như thể đã lật gương.
  // Vì vậy trên webcam thực tế, bàn tay PHẢI của người dùng thường được MediaPipe gắn nhãn "Left".
  RIGHT_HAND_MEDIAPIPE_LABEL: "Left",

  // --- Chiêu 1: Dịch chuyển tức thời (Instant Transmission) ---
  TWO_FINGER_PINCH_RATIO: 0.42,
  FOREHEAD_TOUCH_DIST: 0.13,
  SEGMENT_CONFIDENCE_THRESHOLD: 0.45,
  SEGMENT_LOW_THRESHOLD: 0.36,
  SEGMENT_HIGH_THRESHOLD: 0.72,
  SEGMENT_TEMPORAL_ALPHA: 0.42,
  SEGMENT_TEMPORAL_FAST_ALPHA: 0.85,
  SEGMENT_MOTION_JUMP_THRESHOLD: 0.25,

  // --- Tinh chỉnh tách nền Video (VideoKeyedAsset) ---
  LUMA_FEATHER_WIDTH: 54,
  LUMA_UNPREMULTIPLY_MIN_ALPHA: 0.28,
  CHROMA_SOFTNESS_RATIO: 0.42,
  CHROMA_SPILL_RETAIN: 0.1,
  CHROMA_SPILL_LUMA_COMP: 0.12,

  // --- Chiêu 2: Rasengan (La Toàn Hoàn) ---
  RASENGAN_SPREAD_RATIO: 0.4,
  RASENGAN_SIZE_MULTIPLIER: 0.88,
  RASENGAN_SMOOTHING: 0.35,
  RASENGAN_PALM_OFFSET: 0.9,
  RASENGAN_UPWARD_BIAS: 0.24,
  RASENGAN_PERSPECTIVE_GAIN: 0.16,
  RASENGAN_DISK_MIN_SQUASH: 0.3,

  // --- Chiêu 3: Ảnh Phân Thân (Shadow Clone Jutsu) ---
  CROSS_SEAL_MAX_DIST: 0.14,
  CROSS_SEAL_MIN_ANGLE_DEG: 58,
  CROSS_SEAL_MAX_ANGLE_DEG: 122,
  CLONE_TOGGLE_COOLDOWN_MS: 2200,
  CLONE_HOLD_MS: 280,
  CLONE_CAST_DELAY_MS: 1000,
  CLONE_DISPELL_TAIL_SEC: 0.5,

  // --- Chiêu 4: Mangekyou Sharingan (Itachi) ---
  EYE_BLINK_THRESHOLD: 0.52,
  EYE_EAR_THRESHOLD: 0.19,
  SHARINGAN_CHARGE_MS: 1000,
  SHARINGAN_SCALE: 1.08,

  // --- Chiêu 5: Hỏa Độn: Hào Hỏa Cầu (Katon: Gōkakyū no Jutsu) ---
  FIREBALL_JAW_OPEN_THRESHOLD: 0.28,
  FIREBALL_MAR_THRESHOLD: 0.34,
  FIREBALL_HAND_MOUTH_DIST: 0.19,

  // --- Chiêu 6: Phong Độn: Rasenshuriken ---
  RASENSHURIKEN_HIGH_Y: 0.27,
  RASENSHURIKEN_COMPRESS_DIST: 0.22,

  // --- Chiêu 7: Lôi Độn: Chidori (Thiên Điểu) ---
  CHIDORI_WRIST_GRAB_DIST: 0.16,

  // --- Chiêu 8: Kamui (Mangekyou của Obito/Kakashi) ---
  KAMUI_HAND_COVER_DIST: 0.095,
  KAMUI_WINK_CLOSED_THRESH: 0.48,
  KAMUI_WINK_OPEN_THRESH: 0.26,
  KAMUI_WINK_HOLD_MS: 160,
  KAMUI_TWIRL_STRENGTH: 3.9,
  KAMUI_BUF_SIZE: 192,
  KAMUI_VANISH_HOLD_MS: 1000,
  KAMUI_GRACE_MS: 220,
  KAMUI_SUCTION_STEP: 0.048,
  KAMUI_UNWIND_STEP: 0.055,

  // --- Chiêu 9: Susanoo (Sasuke - Dấu tay OK) ---
  SUSANOO_OK_PINCH_RATIO: 0.44,
  SUSANOO_OK_INDEX_MIDDLE_GAP: 0.34,

  // --- Chiêu 10: Rinnegan & Thần La Thiên Chinh (Shinra Tensei) ---
  RINNEGAN_DOUBLE_BLINK_WINDOW_MS: 2000,
  RINNEGAN_BLINK_MIN_MS: 35,
  RINNEGAN_BLINK_MIN_GAP_MS: 120,
  RINNEGAN_SCALE: 1.12,
  SHINRA_APART_RATIO: 1.85,
  SHINRA_CLAP_RATIO: 1.25,
  SHINRA_COOLDOWN_MS: 2600,
  SHINRA_DURATION_MS: 1350,
  SHINRA_SHAKE_PX: 28,
  SHINRA_DOLLY_BG_ZOOM: 0.36,
  SHINRA_DOLLY_FG_SHIFT: 0.07,

  // --- Hiệu năng ---
  BG_AUTO_UPDATE_INTERVAL: 45
} as const;

// Đường viền mí mắt trong FaceLandmarker (dùng để cắt gọn tròng mắt Sharingan/Kamui không tràn ra mi)
export const LEFT_EYE_CONTOUR: readonly number[] = [
  33, 7, 163, 144, 145, 153, 154, 155, 133, 173, 157, 158, 159, 160, 161, 246
];

export const RIGHT_EYE_CONTOUR: readonly number[] = [
  362, 382, 381, 380, 374, 373, 390, 249, 263, 466, 388, 387, 386, 385, 384, 398
];

export const EAR_RIGHT_EYE_INDICES: readonly [number, number, number, number, number, number] = [
  33, 160, 158, 133, 153, 144
];

export const EAR_LEFT_EYE_INDICES: readonly [number, number, number, number, number, number] = [
  362, 385, 387, 263, 373, 380
];

export const HAND_CONNECTIONS: readonly [number, number][] = [
  [0, 1], [1, 2], [2, 3], [3, 4],
  [0, 5], [5, 6], [6, 7], [7, 8],
  [5, 9], [9, 10], [10, 11], [11, 12],
  [9, 13], [13, 14], [14, 15], [15, 16],
  [13, 17], [17, 18], [18, 19], [19, 20],
  [0, 17]
];
