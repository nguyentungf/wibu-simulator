export type KeyMode = "luma" | "chroma" | "canvas";

export type VfxAssetId =
  | "rasengan"
  | "rasenshuriken"
  | "chidori"
  | "fireball"
  | "sharingan"
  | "kamui"
  | "rinnegan"
  | "susanoo"
  | "smoke";

export type BgmAssetId = "theme_idle" | "theme_battle";

export type SfxAssetId =
  | "teleport"
  | "shadow_clone"
  | "sharingan"
  | "rinnegan"
  | "shinra_tensei"
  | "rasengan"
  | "rasenshuriken"
  | "fireball"
  | "chidori"
  | "kamui"
  | "susanoo";

export type SfxPlayType = "one-shot" | "intro-loop";

export interface VfxManifestEntry {
  readonly id: VfxAssetId;
  readonly label: string;
  readonly path: string;
  readonly fallbackPaths: readonly string[];
  readonly keyMode: KeyMode;
  readonly threshold: number;
  readonly zoom: number;
  readonly circularFeather: boolean;
  readonly bufferSize: number;
  readonly loop: boolean;
  readonly volume: number;
}

export interface BgmManifestEntry {
  readonly id: BgmAssetId;
  readonly label: string;
  readonly path: string;
  readonly loop: boolean;
  readonly volume: number;
}

export interface SfxManifestEntry {
  readonly id: SfxAssetId;
  readonly label: string;
  readonly path: string;
  readonly fallbackPaths: readonly string[];
  readonly playType: SfxPlayType;
  readonly loop: boolean;
  readonly volume: number;
}

export const VFX_MANIFEST: readonly VfxManifestEntry[] = [
  {
    id: "rasengan",
    label: "Rasengan (La Toàn Hoàn)",
    path: "/assets/vfx/rasengan.mp4",
    fallbackPaths: ["/assets/vfx/rasengan.webm"],
    keyMode: "luma",
    threshold: 28,
    zoom: 1.35,
    circularFeather: false,
    bufferSize: 256,
    loop: true,
    volume: 0
  },
  {
    id: "rasenshuriken",
    label: "Phong Độn: Rasenshuriken",
    path: "/assets/vfx/rasenshuriken.mp4",
    fallbackPaths: ["/assets/vfx/rasenshuriken.webm"],
    keyMode: "luma",
    threshold: 30,
    zoom: 1.25,
    circularFeather: false,
    bufferSize: 256,
    loop: true,
    volume: 0
  },
  {
    id: "chidori",
    label: "Lôi Độn: Chidori",
    path: "/assets/vfx/chidori.mp4",
    fallbackPaths: ["/assets/vfx/chidori.webm"],
    keyMode: "luma",
    threshold: 26,
    zoom: 1.25,
    circularFeather: false,
    bufferSize: 256,
    loop: true,
    volume: 0
  },
  {
    id: "fireball",
    label: "Hỏa Độn: Hào Hỏa Cầu",
    path: "/assets/vfx/fireball.mp4",
    fallbackPaths: ["/assets/vfx/fireball.webm"],
    keyMode: "luma",
    threshold: 28,
    zoom: 1.15,
    circularFeather: false,
    bufferSize: 256,
    loop: true,
    volume: 0
  },
  {
    id: "sharingan",
    label: "Mangekyou Sharingan (Itachi)",
    path: "/assets/vfx/sharingan.mp4",
    fallbackPaths: ["/assets/vfx/sharingan.webm"],
    keyMode: "chroma",
    threshold: 55,
    zoom: 1.15,
    circularFeather: true,
    bufferSize: 160,
    loop: true,
    volume: 0
  },
  {
    id: "kamui",
    label: "Mangekyou Kamui (Obito)",
    path: "/assets/vfx/kamui.mp4",
    fallbackPaths: ["/assets/vfx/kamui.webm"],
    keyMode: "chroma",
    threshold: 55,
    zoom: 1.15,
    circularFeather: true,
    bufferSize: 160,
    loop: true,
    volume: 0
  },
  {
    id: "rinnegan",
    label: "Rinnegan (Luân Hồi Nhãn)",
    path: "/assets/vfx/rinnegan.mp4",
    fallbackPaths: ["/assets/vfx/rinnegan.webm"],
    keyMode: "chroma",
    threshold: 55,
    zoom: 1.15,
    circularFeather: true,
    bufferSize: 160,
    loop: true,
    volume: 0
  },
  {
    id: "susanoo",
    label: "Susanoo (Sasuke)",
    path: "/assets/vfx/susanoo.mp4",
    fallbackPaths: ["/assets/vfx/susanoo.webm"],
    keyMode: "luma",
    threshold: 28,
    zoom: 1.1,
    circularFeather: false,
    bufferSize: 256,
    loop: true,
    volume: 0
  },
  {
    id: "smoke",
    label: "Khói Ảnh Phân Thân",
    path: "/assets/vfx/smoke.mp4",
    fallbackPaths: ["/assets/vfx/smoke.webm"],
    keyMode: "luma",
    threshold: 32,
    zoom: 1.1,
    circularFeather: false,
    bufferSize: 224,
    loop: false,
    volume: 0
  }
];

export const BGM_MANIFEST: readonly BgmManifestEntry[] = [
  {
    id: "theme_idle",
    label: "Nhạc nền chờ (Idle)",
    path: "/assets/bgm/theme_idle.mp3",
    loop: true,
    volume: 0.45
  },
  {
    id: "theme_battle",
    label: "Nhạc nền chiến đấu (Battle)",
    path: "/assets/bgm/theme_battle.mp3",
    loop: true,
    volume: 0.55
  }
];

export const SFX_MANIFEST: readonly SfxManifestEntry[] = [
  {
    id: "teleport",
    label: "Dịch Chuyển Tức Thời",
    path: "/assets/sfx/teleport.mp3",
    fallbackPaths: [],
    playType: "one-shot",
    loop: false,
    volume: 0.85
  },
  {
    id: "shadow_clone",
    label: "Ảnh Phân Thân (Nổ Khói)",
    path: "/assets/sfx/naruto_shadow_clones.mp3",
    fallbackPaths: ["/assets/sfx/shadow_clone.mp3"],
    playType: "one-shot",
    loop: false,
    volume: 0.9
  },
  {
    id: "sharingan",
    label: "Mangekyou Sharingan",
    path: "/assets/sfx/sharingann.mp3",
    fallbackPaths: ["/assets/sfx/sharingan.mp3"],
    playType: "one-shot",
    loop: false,
    volume: 0.85
  },
  {
    id: "rinnegan",
    label: "Rinnegan (Luân Hồi Nhãn)",
    path: "/assets/sfx/rinnegan.mp3",
    fallbackPaths: [],
    playType: "one-shot",
    loop: false,
    volume: 0.85
  },
  {
    id: "shinra_tensei",
    label: "Thần La Thiên Chinh (Shinra Tensei)",
    path: "/assets/sfx/shinra_tensei.mp3",
    fallbackPaths: [],
    playType: "one-shot",
    loop: false,
    volume: 0.95
  },
  {
    id: "rasengan",
    label: "Rasengan (La Toàn Hoàn)",
    path: "/assets/sfx/naruto-rasenganshippuden-mp3cut.mp3",
    fallbackPaths: ["/assets/sfx/rasengan.mp3"],
    playType: "intro-loop",
    loop: false,
    volume: 0.75
  },
  {
    id: "rasenshuriken",
    label: "Phong Độn: Rasenshuriken",
    path: "/assets/sfx/rasen-shuriken-sound-effect.mp3",
    fallbackPaths: ["/assets/sfx/rasenshuriken.mp3"],
    playType: "intro-loop",
    loop: false,
    volume: 0.85
  },
  {
    id: "fireball",
    label: "Hỏa Độn: Hào Hỏa Cầu",
    path: "/assets/sfx/katon-gaukakyu-no.mp3",
    fallbackPaths: ["/assets/sfx/fireball.mp3"],
    playType: "intro-loop",
    loop: false,
    volume: 0.85
  },
  {
    id: "chidori",
    label: "Lôi Độn: Chidori",
    path: "/assets/sfx/chidori_sound.mp3",
    fallbackPaths: ["/assets/sfx/chidori.mp3"],
    playType: "intro-loop",
    loop: false,
    volume: 0.8
  },
  {
    id: "kamui",
    label: "Kamui (Xoáy Không Gian)",
    path: "/assets/sfx/kamui.mp3",
    fallbackPaths: [],
    playType: "intro-loop",
    loop: false,
    volume: 0.75
  },
  {
    id: "susanoo",
    label: "Susanoo (Sasuke)",
    path: "/assets/sfx/susanoo.mp3",
    fallbackPaths: [],
    playType: "intro-loop",
    loop: false,
    volume: 0.85
  }
];

export interface PreloadResult {
  readonly vfxUrls: Partial<Record<VfxAssetId, string>>;
  readonly bgmUrls: Partial<Record<BgmAssetId, string>>;
  readonly sfxUrls: Partial<Record<SfxAssetId, string>>;
}

/**
 * Kiểm tra file tĩnh có thực sự tồn tại trên server mà không bị Vite SPA fallback đánh lừa (trả 200 text/html).
 */
export async function probeAssetUrl(url: string): Promise<boolean> {
  try {
    const response = await fetch(url, { method: "HEAD", cache: "no-cache" });
    if (!response.ok) return false;
    const contentType = (response.headers.get("content-type") ?? "").toLowerCase();
    if (contentType.includes("text/html")) return false;
    return true;
  } catch {
    return false;
  }
}

async function resolveFirstAvailable(urls: readonly string[]): Promise<string | null> {
  for (const url of urls) {
    if (await probeAssetUrl(url)) {
      return url;
    }
  }
  return null;
}

/**
 * Rà soát song song toàn bộ manifest trong public/assets/ để ưu tiên nạp tài nguyên thật,
 * bỏ qua an toàn những file chưa tồn tại để fallback sang Canvas/WebAudio.
 */
export async function probeAllManifestAssets(): Promise<PreloadResult> {
  const vfxUrls: Partial<Record<VfxAssetId, string>> = {};
  const bgmUrls: Partial<Record<BgmAssetId, string>> = {};
  const sfxUrls: Partial<Record<SfxAssetId, string>> = {};

  const vfxTasks = VFX_MANIFEST.map(async (entry) => {
    const found = await resolveFirstAvailable([entry.path, ...entry.fallbackPaths]);
    if (found) vfxUrls[entry.id] = found;
  });

  const bgmTasks = BGM_MANIFEST.map(async (entry) => {
    if (await probeAssetUrl(entry.path)) {
      bgmUrls[entry.id] = entry.path;
    }
  });

  const sfxTasks = SFX_MANIFEST.map(async (entry) => {
    const found = await resolveFirstAvailable([entry.path, ...entry.fallbackPaths]);
    if (found) sfxUrls[entry.id] = found;
  });

  await Promise.all([...vfxTasks, ...bgmTasks, ...sfxTasks]);
  return { vfxUrls, bgmUrls, sfxUrls };
}
