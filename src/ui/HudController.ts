import type { BgmMode } from "../audio/SoundManager";
import { JUTSU_METADATA, type JutsuId } from "../config/jutsuConfig";

function requireEl<T extends HTMLElement>(id: string): T {
  const el = document.getElementById(id);
  if (!el) {
    throw new Error(`Thiếu phần tử DOM bắt buộc: #${id}`);
  }
  return el as T;
}

const JUTSU_GLOW_CLASSES = [
  "jutsu-glow-blue",
  "jutsu-glow-red",
  "jutsu-glow-amber",
  "jutsu-glow-purple",
  "jutsu-glow-orange",
  "jutsu-glow-cyan",
  "jutsu-glow-electric",
  "jutsu-glow-kamui",
  "jutsu-glow-susanoo",
  "jutsu-glow-rinnegan",
  "jutsu-glow-shinra"
] as const;

export interface HudCallbacks {
  onStart: () => void;
  onCaptureBg: () => void;
  onToggleBgm: () => boolean;
  onBgmVolumeChange: (vol: number) => void;
  onToggleSfx: () => boolean;
  onSfxVolumeChange: (vol: number) => void;
  onToggleCloneCount: () => 2 | 4;
  onClearClones: () => void;
  onToggleDebug: () => boolean;
}

export class HudController {
  public readonly videoEl: HTMLVideoElement;
  public readonly mainCanvasEl: HTMLCanvasElement;

  private readonly startOverlay: HTMLElement;
  private readonly hudLayer: HTMLElement;
  private readonly btnStart: HTMLButtonElement;
  private readonly loadingText: HTMLElement;
  private readonly loadingPercent: HTMLElement;
  private readonly loadingBar: HTMLElement;
  private readonly delegateDot: HTMLElement;
  private readonly delegateText: HTMLElement;
  private readonly errorBox: HTMLElement;

  private readonly jutsuStatusCard: HTMLElement;
  private readonly jutsuDot: HTMLElement;
  private readonly jutsuJp: HTMLElement;
  private readonly jutsuName: HTMLElement;
  private readonly cloneCountBadge: HTMLElement;
  private readonly eyeChargeWrap: HTMLElement;
  private readonly eyeChargeLabel: HTMLElement;
  private readonly eyeChargeBar: HTMLElement;
  private readonly eyeChargeText: HTMLElement;

  private readonly bgmModeDot: HTMLElement;
  private readonly bgmModeText: HTMLElement;
  private readonly fpsCounter: HTMLElement;
  private readonly toastMsg: HTMLElement;

  private readonly btnCaptureBg: HTMLButtonElement;
  private readonly btnBgm: HTMLButtonElement;
  private readonly sliderBgmVol: HTMLInputElement;
  private readonly btnAudio: HTMLButtonElement;
  private readonly sliderSfxVol: HTMLInputElement;
  private readonly btnCloneCount: HTMLButtonElement;
  private readonly btnClearClones: HTMLButtonElement;
  private readonly btnAssets: HTMLButtonElement;
  private readonly btnCloseAssets: HTMLButtonElement;
  private readonly assetPanel: HTMLElement;
  private readonly btnDebug: HTMLButtonElement;
  private readonly btnGuide: HTMLButtonElement;
  private readonly btnCloseGuide: HTMLButtonElement;
  private readonly guidePanel: HTMLElement;

  private toastTimeout: number | undefined;
  private lastPrimaryJutsu: JutsuId | null | undefined = undefined;
  private lastClonesActive: boolean | undefined = undefined;
  private lastCloneCount: 2 | 4 | undefined = undefined;
  private lastBgmMode: BgmMode | undefined = undefined;
  private lastBgmEnabled: boolean | undefined = undefined;

  constructor() {
    this.videoEl = requireEl<HTMLVideoElement>("webcam");
    this.mainCanvasEl = requireEl<HTMLCanvasElement>("mainCanvas");

    this.startOverlay = requireEl("startOverlay");
    this.hudLayer = requireEl("hudLayer");
    this.btnStart = requireEl<HTMLButtonElement>("btnStart");
    this.loadingText = requireEl("loadingText");
    this.loadingPercent = requireEl("loadingPercent");
    this.loadingBar = requireEl("loadingBar");
    this.delegateDot = requireEl("delegateDot");
    this.delegateText = requireEl("delegateText");
    this.errorBox = requireEl("errorBox");

    this.jutsuStatusCard = requireEl("jutsuStatusCard");
    this.jutsuDot = requireEl("jutsuDot");
    this.jutsuJp = requireEl("jutsuJp");
    this.jutsuName = requireEl("jutsuName");
    this.cloneCountBadge = requireEl("cloneCountBadge");
    this.eyeChargeWrap = requireEl("eyeChargeWrap");
    this.eyeChargeLabel = requireEl("eyeChargeLabel");
    this.eyeChargeBar = requireEl("eyeChargeBar");
    this.eyeChargeText = requireEl("eyeChargeText");

    this.bgmModeDot = requireEl("bgmModeDot");
    this.bgmModeText = requireEl("bgmModeText");
    this.fpsCounter = requireEl("fpsCounter");
    this.toastMsg = requireEl("toastMsg");

    this.btnCaptureBg = requireEl<HTMLButtonElement>("btnCaptureBg");
    this.btnBgm = requireEl<HTMLButtonElement>("btnBgm");
    this.sliderBgmVol = requireEl<HTMLInputElement>("sliderBgmVol");
    this.btnAudio = requireEl<HTMLButtonElement>("btnAudio");
    this.sliderSfxVol = requireEl<HTMLInputElement>("sliderSfxVol");
    this.btnCloneCount = requireEl<HTMLButtonElement>("btnCloneCount");
    this.btnClearClones = requireEl<HTMLButtonElement>("btnClearClones");
    this.btnAssets = requireEl<HTMLButtonElement>("btnAssets");
    this.btnCloseAssets = requireEl<HTMLButtonElement>("btnCloseAssets");
    this.assetPanel = requireEl("assetPanel");
    this.btnDebug = requireEl<HTMLButtonElement>("btnDebug");
    this.btnGuide = requireEl<HTMLButtonElement>("btnGuide");
    this.btnCloseGuide = requireEl<HTMLButtonElement>("btnCloseGuide");
    this.guidePanel = requireEl("guidePanel");
  }

  public bindEvents(callbacks: HudCallbacks): void {
    this.btnStart.addEventListener("click", callbacks.onStart);
    this.btnCaptureBg.addEventListener("click", callbacks.onCaptureBg);

    this.btnBgm.addEventListener("click", () => {
      const enabled = callbacks.onToggleBgm();
      this.btnBgm.textContent = enabled ? "BGM: BẬT" : "BGM: TẮT";
    });

    this.sliderBgmVol.addEventListener("input", () => {
      callbacks.onBgmVolumeChange(Number(this.sliderBgmVol.value));
    });

    this.btnAudio.addEventListener("click", () => {
      const enabled = callbacks.onToggleSfx();
      this.btnAudio.textContent = enabled ? "SFX: BẬT" : "SFX: TẮT";
    });

    this.sliderSfxVol.addEventListener("input", () => {
      callbacks.onSfxVolumeChange(Number(this.sliderSfxVol.value));
    });

    this.btnCloneCount.addEventListener("click", () => {
      const count = callbacks.onToggleCloneCount();
      this.btnCloneCount.textContent = `Phân Thân: ${count}`;
      this.showToast(`Đã đổi số lượng Ảnh Phân Thân thành ${count}!`);
    });

    this.btnClearClones.addEventListener("click", callbacks.onClearClones);

    this.btnDebug.addEventListener("click", () => {
      const debugOn = callbacks.onToggleDebug();
      this.btnDebug.textContent = debugOn ? "Debug: BẬT" : "Debug: TẮT";
    });

    this.btnGuide.addEventListener("click", () => {
      this.assetPanel.classList.add("hidden");
      this.guidePanel.classList.toggle("hidden");
    });

    this.btnCloseGuide.addEventListener("click", () => {
      this.guidePanel.classList.add("hidden");
    });

    this.btnAssets.addEventListener("click", () => {
      this.guidePanel.classList.add("hidden");
      this.assetPanel.classList.toggle("hidden");
    });

    this.btnCloseAssets.addEventListener("click", () => {
      this.assetPanel.classList.add("hidden");
    });
  }

  public isAssetPanelOpen(): boolean {
    return !this.assetPanel.classList.contains("hidden");
  }

  public setStartDisabled(disabled: boolean): void {
    this.btnStart.disabled = disabled;
  }

  public setProgress(pct: number, text: string): void {
    this.loadingBar.style.width = `${pct}%`;
    this.loadingPercent.textContent = `${pct}%`;
    this.loadingText.textContent = text;
  }

  public setDelegateStatus(usedGpu: boolean): void {
    this.delegateDot.className = `inline-block w-2 h-2 rounded-full ${
      usedGpu ? "bg-emerald-400" : "bg-amber-400"
    }`;
    this.delegateText.textContent = usedGpu
      ? "Tăng tốc WebGL GPU đang hoạt động"
      : "Đang chạy chế độ CPU XNNPACK";
  }

  public showStartError(message: string): void {
    this.errorBox.textContent = message;
    this.errorBox.classList.remove("hidden");
  }

  public hideStartError(): void {
    this.errorBox.classList.add("hidden");
  }

  public enterRunningMode(): void {
    this.startOverlay.classList.add("opacity-0", "pointer-events-none");
    window.setTimeout(() => this.startOverlay.classList.add("hidden"), 450);
    this.hudLayer.classList.remove("hidden");
  }

  public updateFps(fps: number): void {
    this.fpsCounter.textContent = `${fps} FPS`;
  }

  public showToast(message: string): void {
    this.toastMsg.textContent = message;
    this.toastMsg.classList.remove("hidden");
    window.clearTimeout(this.toastTimeout);
    this.toastTimeout = window.setTimeout(() => {
      this.toastMsg.classList.add("hidden");
    }, 2800);
  }

  public updateBgmMode(mode: BgmMode, enabled: boolean): void {
    if (this.lastBgmMode === mode && this.lastBgmEnabled === enabled) return;
    this.lastBgmMode = mode;
    this.lastBgmEnabled = enabled;

    if (!enabled) {
      this.bgmModeDot.className = "w-1.5 h-1.5 rounded-full bg-slate-500";
      this.bgmModeText.textContent = "BGM: Tắt";
      return;
    }

    if (mode === "battle") {
      this.bgmModeDot.className = "w-1.5 h-1.5 rounded-full bg-rose-400 animate-ping";
      this.bgmModeText.textContent = "BGM: Battle";
    } else {
      this.bgmModeDot.className = "w-1.5 h-1.5 rounded-full bg-sky-400";
      this.bgmModeText.textContent = "BGM: Idle";
    }
  }

  public updateEyeCharge(
    visible: boolean,
    pct: number,
    ready: boolean,
    label = "Tụ Chakra Mắt (Nhắm chặt 1.0s)",
    readyText = "Sẵn sàng mở mắt!"
  ): void {
    if (!visible) {
      this.eyeChargeWrap.classList.add("hidden");
      return;
    }
    this.eyeChargeWrap.classList.remove("hidden");
    this.eyeChargeLabel.textContent = label;
    this.eyeChargeBar.style.width = `${pct}%`;
    this.eyeChargeText.textContent = ready ? readyText : `${pct}%`;
  }

  public updateJutsuHud(
    activeJutsu: JutsuId | null,
    clonesActive: boolean,
    cloneCount: 2 | 4
  ): void {
    if (this.lastPrimaryJutsu !== activeJutsu) {
      this.lastPrimaryJutsu = activeJutsu;
      this.jutsuStatusCard.classList.remove(...JUTSU_GLOW_CLASSES);

      if (activeJutsu) {
        const meta = JUTSU_METADATA[activeJutsu];
        this.jutsuStatusCard.classList.add(meta.glowClass);
        this.jutsuDot.className = meta.dotClass;
        this.jutsuJp.textContent = meta.jp;
        this.jutsuName.textContent = meta.name;
      } else {
        this.jutsuDot.className = "w-2.5 h-2.5 rounded-full bg-slate-400 shrink-0";
        this.jutsuJp.textContent = "待機中";
        this.jutsuName.textContent = "Sẵn sàng kết ấn...";
      }
    }

    if (this.lastClonesActive !== clonesActive || this.lastCloneCount !== cloneCount) {
      this.lastClonesActive = clonesActive;
      this.lastCloneCount = cloneCount;
      if (clonesActive) {
        this.cloneCountBadge.textContent = `x${cloneCount} Phân Thân`;
        this.cloneCountBadge.classList.remove("hidden");
        this.btnClearClones.classList.remove("hidden");
      } else {
        this.cloneCountBadge.classList.add("hidden");
        this.btnClearClones.classList.add("hidden");
      }
    }
  }
}
