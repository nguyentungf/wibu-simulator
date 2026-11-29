import type { AudioTrackStatus, SoundManager } from "../audio/SoundManager";
import type { BgmAssetId, KeyMode, SfxAssetId, VfxAssetId } from "../config/assetManifest";
import type { VideoKeyedAssetManager } from "../graphics/VideoKeyedAsset";

function requireEl<T extends HTMLElement>(id: string): T {
  const el = document.getElementById(id);
  if (!el) {
    throw new Error(`Thiếu phần tử DOM bắt buộc trong AssetStudioModal: #${id}`);
  }
  return el as T;
}

export class AssetStudioModal {
  private readonly vfxAssets: VideoKeyedAssetManager;
  private readonly soundManager: SoundManager;
  private readonly onNotify: (msg: string) => void;

  private readonly vfxSelect: HTMLSelectElement;
  private readonly vfxStatus: HTMLElement;
  private readonly previewCanvas: HTMLCanvasElement;
  private readonly inputVfxVideo: HTMLInputElement;
  private readonly btnResetVfx: HTMLButtonElement;
  private readonly vfxKeyMode: HTMLSelectElement;
  private readonly vfxThreshold: HTMLInputElement;
  private readonly vfxThreshVal: HTMLElement;
  private readonly vfxZoom: HTMLInputElement;
  private readonly vfxZoomVal: HTMLElement;

  private readonly bgmListEl: HTMLElement;
  private readonly sfxListEl: HTMLElement;

  private selectedVfxId: VfxAssetId = "rasengan";

  constructor(
    vfxAssets: VideoKeyedAssetManager,
    soundManager: SoundManager,
    onNotify: (msg: string) => void
  ) {
    this.vfxAssets = vfxAssets;
    this.soundManager = soundManager;
    this.onNotify = onNotify;

    this.vfxSelect = requireEl<HTMLSelectElement>("vfxAssetSelect");
    this.vfxStatus = requireEl("vfxAssetStatus");
    this.previewCanvas = requireEl<HTMLCanvasElement>("previewVfxCanvas");
    this.inputVfxVideo = requireEl<HTMLInputElement>("inputVfxVideo");
    this.btnResetVfx = requireEl<HTMLButtonElement>("btnResetVfx");
    this.vfxKeyMode = requireEl<HTMLSelectElement>("vfxKeyMode");
    this.vfxThreshold = requireEl<HTMLInputElement>("vfxThreshold");
    this.vfxThreshVal = requireEl("vfxThreshVal");
    this.vfxZoom = requireEl<HTMLInputElement>("vfxZoom");
    this.vfxZoomVal = requireEl("vfxZoomVal");

    this.bgmListEl = requireEl("bgmAssetList");
    this.sfxListEl = requireEl("sfxAssetList");

    this.populateVfxOptions();
    this.bindEvents();
    this.syncSelectedVfxUI();
    this.refreshAudioLists();
  }

  public refreshAllStatuses(): void {
    this.syncSelectedVfxUI();
    this.refreshAudioLists();
  }

  public renderLivePreview(): void {
    const asset = this.vfxAssets.get(this.selectedVfxId);
    if (asset.isActiveVideo()) {
      asset.ensurePlaying();
      asset.processFrame();
      asset.renderToPreview(this.previewCanvas);
    } else {
      const ctx = this.previewCanvas.getContext("2d");
      ctx?.clearRect(0, 0, this.previewCanvas.width, this.previewCanvas.height);
    }
  }

  private populateVfxOptions(): void {
    this.vfxSelect.innerHTML = "";
    for (const asset of this.vfxAssets.getAll()) {
      const opt = document.createElement("option");
      opt.value = asset.id;
      opt.textContent = asset.label;
      this.vfxSelect.appendChild(opt);
    }
    this.vfxSelect.value = this.selectedVfxId;
  }

  private bindEvents(): void {
    this.vfxSelect.addEventListener("change", () => {
      this.selectedVfxId = this.vfxSelect.value as VfxAssetId;
      this.syncSelectedVfxUI();
    });

    this.inputVfxVideo.addEventListener("change", () => {
      const file = this.inputVfxVideo.files?.[0];
      if (!file) return;
      const asset = this.vfxAssets.get(this.selectedVfxId);
      asset.loadFile(file);
      this.syncSelectedVfxUI();
      this.onNotify(`Đã nạp video override cho ${asset.label}!`);
    });

    this.btnResetVfx.addEventListener("click", () => {
      const asset = this.vfxAssets.get(this.selectedVfxId);
      asset.reset();
      this.inputVfxVideo.value = "";
      this.syncSelectedVfxUI();
      this.onNotify(`Đã khôi phục mặc định cho ${asset.label}.`);
    });

    this.vfxKeyMode.addEventListener("change", () => {
      const asset = this.vfxAssets.get(this.selectedVfxId);
      asset.setMode(this.vfxKeyMode.value as KeyMode);
      this.syncSelectedVfxUI();
    });

    this.vfxThreshold.addEventListener("input", () => {
      const val = Number(this.vfxThreshold.value);
      this.vfxAssets.get(this.selectedVfxId).setThreshold(val);
      this.vfxThreshVal.textContent = String(val);
    });

    this.vfxZoom.addEventListener("input", () => {
      const val = Number(this.vfxZoom.value);
      this.vfxAssets.get(this.selectedVfxId).setZoom(val);
      this.vfxZoomVal.textContent = `${val.toFixed(2)}x`;
    });
  }

  private syncSelectedVfxUI(): void {
    const asset = this.vfxAssets.get(this.selectedVfxId);

    this.vfxKeyMode.value = asset.mode;
    this.vfxThreshold.value = String(asset.threshold);
    this.vfxThreshVal.textContent = String(asset.threshold);
    this.vfxZoom.value = String(asset.zoom);
    this.vfxZoomVal.textContent = `${asset.zoom.toFixed(2)}x`;

    const isEyeAsset = asset.circularFeather;
    this.previewCanvas.classList.toggle("rounded-full", isEyeAsset);
    this.previewCanvas.classList.toggle("rounded-xl", !isEyeAsset);

    if (asset.mode === "canvas" || asset.sourceKind === "canvas") {
      this.vfxStatus.textContent = "Canvas fallback";
      this.vfxStatus.className =
        "text-[10px] px-2 py-0.5 rounded-md bg-slate-800 text-slate-300 font-semibold";
    } else if (asset.sourceKind === "asset") {
      this.vfxStatus.textContent = "File public/assets";
      this.vfxStatus.className =
        "text-[10px] px-2 py-0.5 rounded-md bg-emerald-500/25 text-emerald-200 font-semibold";
    } else {
      this.vfxStatus.textContent = "Video Upload";
      this.vfxStatus.className =
        "text-[10px] px-2 py-0.5 rounded-md bg-sky-500/25 text-sky-200 font-semibold";
    }

    this.btnResetVfx.classList.toggle("hidden", asset.sourceKind !== "upload");
    this.renderLivePreview();
  }

  private refreshAudioLists(): void {
    this.renderAudioRows(
      this.bgmListEl,
      this.soundManager.getBgmStatuses(),
      (id, file) => this.soundManager.overrideBgmFile(id as BgmAssetId, file),
      (id) => this.soundManager.resetBgm(id as BgmAssetId)
    );
    this.renderAudioRows(
      this.sfxListEl,
      this.soundManager.getSfxStatuses(),
      (id, file) => this.soundManager.overrideSfxFile(id as SfxAssetId, file),
      (id) => this.soundManager.resetSfx(id as SfxAssetId)
    );
  }

  private renderAudioRows(
    container: HTMLElement,
    items: readonly AudioTrackStatus[],
    onOverride: (id: string, file: File) => Promise<void>,
    onReset: (id: string) => Promise<void>
  ): void {
    container.innerHTML = "";
    for (const item of items) {
      const row = document.createElement("div");
      row.className =
        "flex items-center justify-between gap-2 px-2 py-1.5 rounded-lg bg-slate-900/60 border border-white/10";

      const info = document.createElement("div");
      info.className = "min-w-0 flex-1";

      const title = document.createElement("div");
      title.className = "text-[11px] font-semibold text-white truncate";
      title.textContent = item.label;

      const badge = document.createElement("div");
      badge.className = "text-[10px] text-slate-400 truncate";
      if (item.sourceKind === "asset") {
        badge.textContent = `Assets: ${item.fileName ?? "đã nạp"}`;
        badge.classList.add("text-emerald-300");
      } else if (item.sourceKind === "upload") {
        badge.textContent = `Upload: ${item.fileName ?? "custom.mp3"}`;
        badge.classList.add("text-sky-300");
      } else {
        badge.textContent = "Web Audio Fallback";
      }

      info.appendChild(title);
      info.appendChild(badge);

      const actions = document.createElement("div");
      actions.className = "flex items-center gap-1 shrink-0";

      const labelBtn = document.createElement("label");
      labelBtn.className =
        "px-2 py-1 rounded-md bg-white/10 hover:bg-white/20 text-[10px] font-semibold text-white cursor-pointer transition";
      labelBtn.textContent = "Chọn .mp3";

      const fileInput = document.createElement("input");
      fileInput.type = "file";
      fileInput.accept = "audio/mpeg,audio/mp3,audio/*";
      fileInput.className = "hidden";
      fileInput.addEventListener("change", async () => {
        const file = fileInput.files?.[0];
        if (!file) return;
        try {
          await onOverride(item.id, file);
          this.refreshAudioLists();
          this.onNotify(`Đã nạp âm thanh ${file.name} cho ${item.label}!`);
        } catch {
          this.onNotify(`Không thể giải mã file âm thanh ${file.name}.`);
        }
      });
      labelBtn.appendChild(fileInput);
      actions.appendChild(labelBtn);

      if (item.sourceKind === "upload") {
        const resetBtn = document.createElement("button");
        resetBtn.type = "button";
        resetBtn.className =
          "px-2 py-1 rounded-md bg-red-500/20 hover:bg-red-500/35 text-[10px] text-red-200 cursor-pointer";
        resetBtn.textContent = "Reset";
        resetBtn.addEventListener("click", async () => {
          await onReset(item.id);
          this.refreshAudioLists();
          this.onNotify(`Đã khôi phục mặc định cho ${item.label}.`);
        });
        actions.appendChild(resetBtn);
      }

      row.appendChild(info);
      row.appendChild(actions);
      container.appendChild(row);
    }
  }
}
