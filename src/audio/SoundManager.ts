import {
  BGM_MANIFEST,
  SFX_MANIFEST,
  type BgmAssetId,
  type SfxAssetId,
  type SfxPlayType
} from "../config/assetManifest";
import { CONFIG } from "../config/jutsuConfig";
import { ProceduralFallbackAudio } from "./ProceduralFallbackAudio";

export type AudioSourceKind = "fallback" | "asset" | "upload";
export type BgmMode = "idle" | "battle";

interface BgmTrackState {
  readonly id: BgmAssetId;
  readonly label: string;
  readonly defaultVolume: number;
  buffer: AudioBuffer | null;
  sourceNode: AudioBufferSourceNode | null;
  gainNode: GainNode | null;
  sourceKind: AudioSourceKind;
  preloadedUrl: string | null;
  fileName: string | null;
}

interface SfxTrackState {
  readonly id: SfxAssetId;
  readonly label: string;
  readonly playType: SfxPlayType;
  readonly defaultVolume: number;
  buffer: AudioBuffer | null;
  introSource: AudioBufferSourceNode | null;
  introGain: GainNode | null;
  isSustainedActive: boolean;
  introPlaying: boolean;
  fadeOutTimer: number | undefined;
  sourceKind: AudioSourceKind;
  preloadedUrl: string | null;
  fileName: string | null;
}

export interface AudioTrackStatus {
  readonly id: string;
  readonly label: string;
  readonly sourceKind: AudioSourceKind;
  readonly fileName: string | null;
}

export class SoundManager {
  private ctx: AudioContext | null = null;
  private bgmMasterGain: GainNode | null = null;
  private sfxMasterGain: GainNode | null = null;

  private readonly fallback = new ProceduralFallbackAudio();
  private readonly bgmTracks = new Map<BgmAssetId, BgmTrackState>();
  private readonly sfxTracks = new Map<SfxAssetId, SfxTrackState>();

  public bgmEnabled = true;
  public sfxEnabled = true;
  public bgmVolume = 0.45;
  public sfxVolume = 0.85;
  public currentBgmMode: BgmMode = "idle";

  constructor() {
    for (const entry of BGM_MANIFEST) {
      this.bgmTracks.set(entry.id, {
        id: entry.id,
        label: entry.label,
        defaultVolume: entry.volume,
        buffer: null,
        sourceNode: null,
        gainNode: null,
        sourceKind: "fallback",
        preloadedUrl: null,
        fileName: null
      });
    }

    for (const entry of SFX_MANIFEST) {
      this.sfxTracks.set(entry.id, {
        id: entry.id,
        label: entry.label,
        playType: entry.playType,
        defaultVolume: entry.volume,
        buffer: null,
        introSource: null,
        introGain: null,
        isSustainedActive: false,
        introPlaying: false,
        fadeOutTimer: undefined,
        sourceKind: "fallback",
        preloadedUrl: null,
        fileName: null
      });
    }
  }

  public init(): void {
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;

      this.ctx = new AudioCtx();
      this.bgmMasterGain = this.ctx.createGain();
      this.bgmMasterGain.gain.value = this.bgmEnabled ? this.bgmVolume : 0.0001;
      this.bgmMasterGain.connect(this.ctx.destination);

      this.sfxMasterGain = this.ctx.createGain();
      this.sfxMasterGain.gain.value = this.sfxEnabled ? this.sfxVolume : 0.0001;
      this.sfxMasterGain.connect(this.ctx.destination);
    }

    if (this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }

    this.syncBgmPlayback();
  }

  public async applyPreloadedUrls(
    bgmUrls: Partial<Record<BgmAssetId, string>>,
    sfxUrls: Partial<Record<SfxAssetId, string>>
  ): Promise<void> {
    const tasks: Array<Promise<void>> = [];

    for (const [id, url] of Object.entries(bgmUrls) as Array<[BgmAssetId, string | undefined]>) {
      const track = this.bgmTracks.get(id);
      if (track && url) {
        track.preloadedUrl = url;
        if (track.sourceKind !== "upload") {
          tasks.push(this.loadBgmFromUrl(id, url));
        }
      }
    }

    for (const [id, url] of Object.entries(sfxUrls) as Array<[SfxAssetId, string | undefined]>) {
      const track = this.sfxTracks.get(id);
      if (track && url) {
        track.preloadedUrl = url;
        if (track.sourceKind !== "upload") {
          tasks.push(this.loadSfxFromUrl(id, url));
        }
      }
    }

    await Promise.all(tasks);
  }

  public async overrideBgmFile(id: BgmAssetId, file: File): Promise<void> {
    this.init();
    if (!this.ctx) return;
    const track = this.bgmTracks.get(id);
    if (!track) return;

    const buf = await file.arrayBuffer();
    track.buffer = await this.ctx.decodeAudioData(buf);
    track.sourceKind = "upload";
    track.fileName = file.name;
    this.restartBgmBufferTrack(track);
    this.syncBgmPlayback();
  }

  public async resetBgm(id: BgmAssetId): Promise<void> {
    const track = this.bgmTracks.get(id);
    if (!track) return;
    this.stopBgmBufferTrack(track);
    track.buffer = null;
    track.fileName = null;
    track.sourceKind = "fallback";
    if (track.preloadedUrl) {
      await this.loadBgmFromUrl(id, track.preloadedUrl);
    }
    this.syncBgmPlayback();
  }

  public async overrideSfxFile(id: SfxAssetId, file: File): Promise<void> {
    this.init();
    if (!this.ctx) return;
    const track = this.sfxTracks.get(id);
    if (!track) return;

    const buf = await file.arrayBuffer();
    track.buffer = await this.ctx.decodeAudioData(buf);
    track.sourceKind = "upload";
    track.fileName = file.name;
    this.stopSfxLoopNode(track);
  }

  public async resetSfx(id: SfxAssetId): Promise<void> {
    const track = this.sfxTracks.get(id);
    if (!track) return;
    this.stopSfxLoopNode(track);
    track.buffer = null;
    track.fileName = null;
    track.sourceKind = "fallback";
    if (track.preloadedUrl) {
      await this.loadSfxFromUrl(id, track.preloadedUrl);
    }
  }

  public setBgmEnabled(enabled: boolean): void {
    this.bgmEnabled = enabled;
    if (this.ctx && this.bgmMasterGain) {
      this.bgmMasterGain.gain.setTargetAtTime(
        enabled ? this.bgmVolume : 0.0001,
        this.ctx.currentTime,
        0.1
      );
    }
    this.syncBgmPlayback();
  }

  public setBgmVolume(volume: number): void {
    this.bgmVolume = Math.max(0, Math.min(1, volume));
    if (this.ctx && this.bgmMasterGain && this.bgmEnabled) {
      this.bgmMasterGain.gain.setTargetAtTime(this.bgmVolume, this.ctx.currentTime, 0.05);
    }
  }

  public setSfxEnabled(enabled: boolean): void {
    this.sfxEnabled = enabled;
    if (this.ctx && this.sfxMasterGain) {
      this.sfxMasterGain.gain.setTargetAtTime(
        enabled ? this.sfxVolume : 0.0001,
        this.ctx.currentTime,
        0.06
      );
    }
    if (!enabled) {
      this.muteAllLoops();
    }
  }

  public setSfxVolume(volume: number): void {
    this.sfxVolume = Math.max(0, Math.min(1, volume));
    if (this.ctx && this.sfxMasterGain && this.sfxEnabled) {
      this.sfxMasterGain.gain.setTargetAtTime(this.sfxVolume, this.ctx.currentTime, 0.05);
    }
  }

  public setBgmMode(mode: BgmMode): void {
    if (this.currentBgmMode === mode) return;
    this.currentBgmMode = mode;
    this.syncBgmPlayback();
  }

  public playTeleport(): void {
    this.playOneShot("teleport", (ctx, dest) => this.fallback.playTeleport(ctx, dest));
  }

  public playShadowClone(): void {
    this.playOneShot("shadow_clone", (ctx, dest) => this.fallback.playShadowClone(ctx, dest));
  }

  /**
   * Phát đoạn cắt từ 0.5 giây cuối của file âm thanh Ảnh Phân Thân để làm hiệu ứng giải phân thân.
   */
  public playShadowCloneDispell(): void {
    if (!this.sfxEnabled) return;
    this.init();
    if (!this.ctx || !this.sfxMasterGain) return;

    const track = this.sfxTracks.get("shadow_clone");
    if (track?.buffer) {
      const duration = track.buffer.duration;
      const tailDuration = Math.min(duration, CONFIG.CLONE_DISPELL_TAIL_SEC);
      const offset = Math.max(0, duration - tailDuration);
      const now = this.ctx.currentTime;

      const src = this.ctx.createBufferSource();
      src.buffer = track.buffer;

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(track.defaultVolume, now + 0.015);
      if (tailDuration > 0.06) {
        gain.gain.setValueAtTime(track.defaultVolume, now + tailDuration - 0.045);
      }
      gain.gain.linearRampToValueAtTime(0.0001, now + tailDuration);

      src.connect(gain);
      gain.connect(this.sfxMasterGain);
      src.start(now, offset, tailDuration);
      return;
    }

    this.fallback.playShadowCloneDispell(this.ctx, this.sfxMasterGain);
  }

  public playSharingan(): void {
    this.playOneShot("sharingan", (ctx, dest) => this.fallback.playSharingan(ctx, dest));
  }

  public playRinnegan(): void {
    this.playOneShot("rinnegan", (ctx, dest) => this.fallback.playRinnegan(ctx, dest));
  }

  public playShinraTensei(): void {
    this.playOneShot("shinra_tensei", (ctx, dest) => this.fallback.playShinraTensei(ctx, dest));
  }

  public setRasenganSound(active: boolean, intensity = 1, isShuriken = false): void {
    if (!this.sfxEnabled || !active) {
      this.stopSustainedIntro("rasengan");
      this.stopSustainedIntro("rasenshuriken");
      if (this.ctx && this.sfxMasterGain) {
        this.fallback.setRasenganSound(this.ctx, this.sfxMasterGain, false);
      }
      return;
    }

    this.init();
    if (!this.ctx || !this.sfxMasterGain) return;

    const activeId: SfxAssetId = isShuriken ? "rasenshuriken" : "rasengan";
    const inactiveId: SfxAssetId = isShuriken ? "rasengan" : "rasenshuriken";
    this.stopSustainedIntro(inactiveId);

    const introPlaying = this.ensureSustainedIntro(activeId);
    this.fallback.setRasenganSound(
      this.ctx,
      this.sfxMasterGain,
      !introPlaying,
      intensity,
      isShuriken
    );
  }

  public setFireballSound(active: boolean, charge = 1): void {
    this.updateContinuousSfx("fireball", active, (ctx, dest, on) =>
      this.fallback.setFireballSound(ctx, dest, on, charge)
    );
  }

  public setChidoriSound(active: boolean, nowMs: number): void {
    this.updateContinuousSfx("chidori", active, (ctx, dest, on) =>
      this.fallback.setChidoriSound(ctx, dest, on, nowMs)
    );
  }

  public setKamuiSound(active: boolean, strength = 1): void {
    this.updateContinuousSfx("kamui", active, (ctx, dest, on) =>
      this.fallback.setKamuiSound(ctx, dest, on, strength)
    );
  }

  public setSusanooSound(active: boolean, intensity = 1): void {
    this.updateContinuousSfx("susanoo", active, (ctx, dest, on) =>
      this.fallback.setSusanooSound(ctx, dest, on, intensity)
    );
  }

  public muteAllLoops(): void {
    this.stopSustainedIntro("rasengan");
    this.stopSustainedIntro("rasenshuriken");
    this.stopSustainedIntro("fireball");
    this.stopSustainedIntro("chidori");
    this.stopSustainedIntro("kamui");
    this.stopSustainedIntro("susanoo");

    if (this.ctx && this.sfxMasterGain) {
      this.fallback.setRasenganSound(this.ctx, this.sfxMasterGain, false);
      this.fallback.setFireballSound(this.ctx, this.sfxMasterGain, false);
      this.fallback.setChidoriSound(this.ctx, this.sfxMasterGain, false, 0);
      this.fallback.setKamuiSound(this.ctx, this.sfxMasterGain, false);
      this.fallback.setSusanooSound(this.ctx, this.sfxMasterGain, false);
    }
  }

  public getBgmStatuses(): AudioTrackStatus[] {
    return Array.from(this.bgmTracks.values()).map((t) => ({
      id: t.id,
      label: t.label,
      sourceKind: t.sourceKind,
      fileName: t.fileName
    }));
  }

  public getSfxStatuses(): AudioTrackStatus[] {
    return Array.from(this.sfxTracks.values()).map((t) => ({
      id: t.id,
      label: t.label,
      sourceKind: t.sourceKind,
      fileName: t.fileName
    }));
  }

  private async loadBgmFromUrl(id: BgmAssetId, url: string): Promise<void> {
    const track = this.bgmTracks.get(id);
    if (!track) return;
    try {
      const response = await fetch(url);
      if (!response.ok) return;
      const arr = await response.arrayBuffer();
      if (!this.ctx) {
        this.init();
      }
      if (!this.ctx) return;
      track.buffer = await this.ctx.decodeAudioData(arr);
      track.sourceKind = "asset";
      track.fileName = url.split("/").pop() ?? null;
      this.restartBgmBufferTrack(track);
      this.syncBgmPlayback();
    } catch {
      track.buffer = null;
      track.sourceKind = "fallback";
    }
  }

  private async loadSfxFromUrl(id: SfxAssetId, url: string): Promise<void> {
    const track = this.sfxTracks.get(id);
    if (!track) return;
    try {
      const response = await fetch(url);
      if (!response.ok) return;
      const arr = await response.arrayBuffer();
      if (!this.ctx) {
        this.init();
      }
      if (!this.ctx) return;
      track.buffer = await this.ctx.decodeAudioData(arr);
      track.sourceKind = "asset";
      track.fileName = url.split("/").pop() ?? null;
    } catch {
      track.buffer = null;
      track.sourceKind = "fallback";
    }
  }

  private restartBgmBufferTrack(track: BgmTrackState): void {
    this.stopBgmBufferTrack(track);
    if (!this.ctx || !this.bgmMasterGain || !track.buffer) return;

    const gain = this.ctx.createGain();
    gain.gain.value = 0.0001;

    const src = this.ctx.createBufferSource();
    src.buffer = track.buffer;
    src.loop = true;
    src.connect(gain);
    gain.connect(this.bgmMasterGain);
    src.start();

    track.sourceNode = src;
    track.gainNode = gain;
  }

  private stopBgmBufferTrack(track: BgmTrackState): void {
    if (track.sourceNode) {
      try {
        track.sourceNode.stop();
        track.sourceNode.disconnect();
      } catch {
        // Bỏ qua nếu source đã dừng
      }
      track.sourceNode = null;
    }
    if (track.gainNode) {
      track.gainNode.disconnect();
      track.gainNode = null;
    }
  }

  private syncBgmPlayback(): void {
    if (!this.ctx || !this.bgmMasterGain) return;

    const idleTrack = this.bgmTracks.get("theme_idle");
    const battleTrack = this.bgmTracks.get("theme_battle");
    const now = this.ctx.currentTime;

    if (!this.bgmEnabled) {
      idleTrack?.gainNode?.gain.setTargetAtTime(0.0001, now, 0.12);
      battleTrack?.gainNode?.gain.setTargetAtTime(0.0001, now, 0.12);
      this.fallback.setBgmSynthesis(this.ctx, this.bgmMasterGain, false, false);
      return;
    }

    const wantIdle = this.currentBgmMode === "idle";
    const wantBattle = this.currentBgmMode === "battle";

    const idleHasBuffer = Boolean(idleTrack?.buffer);
    const battleHasBuffer = Boolean(battleTrack?.buffer);

    if (idleTrack?.buffer && !idleTrack.sourceNode) {
      this.restartBgmBufferTrack(idleTrack);
    }
    if (battleTrack?.buffer && !battleTrack.sourceNode) {
      this.restartBgmBufferTrack(battleTrack);
    }

    if (idleTrack?.gainNode) {
      idleTrack.gainNode.gain.setTargetAtTime(
        wantIdle ? idleTrack.defaultVolume : 0.0001,
        now,
        0.24
      );
    }
    if (battleTrack?.gainNode) {
      battleTrack.gainNode.gain.setTargetAtTime(
        wantBattle ? battleTrack.defaultVolume : 0.0001,
        now,
        0.18
      );
    }

    this.fallback.setBgmSynthesis(
      this.ctx,
      this.bgmMasterGain,
      wantIdle && !idleHasBuffer,
      wantBattle && !battleHasBuffer
    );
  }

  private playOneShot(
    id: SfxAssetId,
    fallbackFn: (ctx: AudioContext, dest: AudioNode) => void
  ): void {
    if (!this.sfxEnabled) return;
    this.init();
    if (!this.ctx || !this.sfxMasterGain) return;

    const track = this.sfxTracks.get(id);
    if (track?.buffer) {
      const src = this.ctx.createBufferSource();
      src.buffer = track.buffer;
      const gain = this.ctx.createGain();
      gain.gain.value = track.defaultVolume;
      src.connect(gain);
      gain.connect(this.sfxMasterGain);
      src.start();
      return;
    }

    fallbackFn(this.ctx, this.sfxMasterGain);
  }

  private updateContinuousSfx(
    id: SfxAssetId,
    active: boolean,
    fallbackFn: (ctx: AudioContext, dest: AudioNode, on: boolean) => void
  ): void {
    if (!this.sfxEnabled || !active) {
      this.stopSustainedIntro(id);
      if (this.ctx && this.sfxMasterGain) {
        fallbackFn(this.ctx, this.sfxMasterGain, false);
      }
      return;
    }

    this.init();
    if (!this.ctx || !this.sfxMasterGain) return;

    const introPlaying = this.ensureSustainedIntro(id);
    fallbackFn(this.ctx, this.sfxMasterGain, !introPlaying);
  }

  /**
   * Phát file .mp3 đúng 1 lần làm âm thanh khởi động khi vừa bắt đầu thi triển chiêu.
   * Trả về `true` nếu file khởi động .mp3 vẫn đang phát, `false` để chuyển sang vòng lặp Web Audio API.
   */
  private ensureSustainedIntro(id: SfxAssetId): boolean {
    const track = this.sfxTracks.get(id);
    if (!track) return false;

    if (!track.isSustainedActive) {
      track.isSustainedActive = true;
      if (track.buffer && this.ctx && this.sfxMasterGain) {
        this.disposeIntroNode(track);
        const gain = this.ctx.createGain();
        gain.gain.value = track.defaultVolume;

        const src = this.ctx.createBufferSource();
        src.buffer = track.buffer;
        src.loop = false;
        src.connect(gain);
        gain.connect(this.sfxMasterGain);

        track.introSource = src;
        track.introGain = gain;
        track.introPlaying = true;

        src.onended = () => {
          if (track.introSource === src) {
            track.introPlaying = false;
            track.introSource = null;
            track.introGain = null;
          }
        };
        src.start(0);
      }
    }

    return track.introPlaying;
  }

  private stopSustainedIntro(id: SfxAssetId): void {
    const track = this.sfxTracks.get(id);
    if (!track || (!track.isSustainedActive && !track.introPlaying)) return;

    track.isSustainedActive = false;
    track.introPlaying = false;

    if (track.introGain && this.ctx) {
      track.introGain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.08);
    }

    if (track.fadeOutTimer !== undefined) {
      window.clearTimeout(track.fadeOutTimer);
    }
    track.fadeOutTimer = window.setTimeout(() => {
      track.fadeOutTimer = undefined;
      if (!track.isSustainedActive) {
        this.disposeIntroNode(track);
      }
    }, 240);
  }

  private stopSfxLoopNode(track: SfxTrackState): void {
    track.isSustainedActive = false;
    this.disposeIntroNode(track);
  }

  private disposeIntroNode(track: SfxTrackState): void {
    if (track.fadeOutTimer !== undefined) {
      window.clearTimeout(track.fadeOutTimer);
      track.fadeOutTimer = undefined;
    }
    track.introPlaying = false;
    if (track.introSource) {
      track.introSource.onended = null;
      try {
        track.introSource.stop();
        track.introSource.disconnect();
      } catch {
        // Bỏ qua
      }
      track.introSource = null;
    }
    if (track.introGain) {
      track.introGain.disconnect();
      track.introGain = null;
    }
  }
}
