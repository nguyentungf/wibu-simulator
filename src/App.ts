import type { ImageSegmenterResult } from "@mediapipe/tasks-vision";
import { SoundManager } from "./audio/SoundManager";
import { probeAllManifestAssets } from "./config/assetManifest";
import { CONFIG, LEFT_EYE_CONTOUR, RIGHT_EYE_CONTOUR } from "./config/jutsuConfig";
import { CameraManager } from "./core/CameraManager";
import { GestureRecognizer } from "./core/GestureRecognizer";
import { VisionTracker } from "./core/VisionTracker";
import { PersonSegmenter } from "./graphics/PersonSegmenter";
import { ProceduralFallbackVFX } from "./graphics/ProceduralFallbackVFX";
import { VideoKeyedAssetManager } from "./graphics/VideoKeyedAsset";
import { AssetStudioModal } from "./ui/AssetStudioModal";
import { HudController } from "./ui/HudController";

export class ShinobiVisionApp {
  private readonly hud = new HudController();
  private readonly camera: CameraManager;
  private readonly vision = new VisionTracker();
  private readonly recognizer = new GestureRecognizer();
  private readonly personSegmenter = new PersonSegmenter();
  private readonly vfxAssets = new VideoKeyedAssetManager();
  private readonly vfxRenderer: ProceduralFallbackVFX;
  private readonly sound = new SoundManager();
  private readonly assetModal: AssetStudioModal;

  private running = false;
  private debugMode = false;
  private frameCount = 0;
  private fpsFrames = 0;
  private fpsLastTime = performance.now();

  constructor() {
    this.camera = new CameraManager(this.hud.videoEl, this.hud.mainCanvasEl);
    this.camera.onResize((w, h) => this.personSegmenter.resize(w, h));

    this.vfxRenderer = new ProceduralFallbackVFX(this.vfxAssets);
    this.assetModal = new AssetStudioModal(this.vfxAssets, this.sound, (msg) =>
      this.hud.showToast(msg)
    );

    this.bindHudEvents();
    void this.preloadStaticAssets();
  }

  private async preloadStaticAssets(): Promise<void> {
    const result = await probeAllManifestAssets();
    this.vfxAssets.applyPreloadedUrls(result.vfxUrls);
    await this.sound.applyPreloadedUrls(result.bgmUrls, result.sfxUrls);
    this.assetModal.refreshAllStatuses();
  }

  private bindHudEvents(): void {
    this.hud.bindEvents({
      onStart: () => void this.start(),
      onCaptureBg: () => {
        if (this.personSegmenter.captureCleanBackground(this.camera)) {
          this.hud.showToast("Đã lưu phông nền sạch cho chiêu Tốc biến!");
        }
      },
      onToggleBgm: () => {
        this.sound.setBgmEnabled(!this.sound.bgmEnabled);
        this.hud.updateBgmMode(this.sound.currentBgmMode, this.sound.bgmEnabled);
        return this.sound.bgmEnabled;
      },
      onBgmVolumeChange: (vol) => {
        this.sound.setBgmVolume(vol);
      },
      onToggleSfx: () => {
        this.sound.setSfxEnabled(!this.sound.sfxEnabled);
        return this.sound.sfxEnabled;
      },
      onSfxVolumeChange: (vol) => {
        this.sound.setSfxVolume(vol);
      },
      onToggleCloneCount: () => this.recognizer.toggleCloneCount(),
      onClearClones: () => {
        this.recognizer.clearClones();
        this.vfxRenderer.spawnCloneSmokeGroup(
          this.camera.canvas.width,
          this.camera.canvas.height,
          this.recognizer.state.cloneCount,
          16
        );
        this.sound.playShadowCloneDispell();
      },
      onToggleDebug: () => {
        this.debugMode = !this.debugMode;
        return this.debugMode;
      }
    });
  }

  private async start(): Promise<void> {
    this.hud.setStartDisabled(true);
    this.hud.hideStartError();
    this.sound.init();

    try {
      this.hud.setProgress(12, "Đang yêu cầu quyền truy cập Webcam...");
      await this.camera.start();

      const { usedGpu } = await this.vision.initialize((pct, text) =>
        this.hud.setProgress(pct, text)
      );

      this.hud.setDelegateStatus(usedGpu);
      this.hud.setProgress(100, "Khởi tạo hoàn tất!");
      this.personSegmenter.captureCleanBackground(this.camera);

      this.hud.enterRunningMode();
      this.running = true;
      this.fpsLastTime = performance.now();
      requestAnimationFrame(this.renderLoop);
    } catch (err) {
      console.error(err);
      const message = err instanceof Error ? err.message : String(err);
      this.hud.showStartError(
        `Không thể khởi chạy: ${message}. Hãy đảm bảo bạn cấp quyền Webcam và mở ứng dụng trên localhost hoặc HTTPS.`
      );
      this.hud.setStartDisabled(false);
      this.hud.setProgress(0, "Khởi tạo thất bại. Vui lòng thử lại.");
    }
  }

  private readonly renderLoop = (): void => {
    if (!this.running) return;
    requestAnimationFrame(this.renderLoop);

    const nowMs = performance.now();
    this.frameCount++;

    // Cập nhật FPS mỗi 500ms
    this.fpsFrames++;
    if (nowMs - this.fpsLastTime >= 500) {
      const fps = Math.round((this.fpsFrames * 1000) / (nowMs - this.fpsLastTime));
      this.hud.updateFps(fps);
      this.fpsFrames = 0;
      this.fpsLastTime = nowMs;
    }

    const video = this.camera.video;
    if (video.readyState < 2) return;

    const visionData = this.vision.detectFrame(video, nowMs);
    const hands = visionData.handResult?.landmarks ?? [];
    const handednesses = visionData.handResult?.handednesses ?? [];
    const face = visionData.faceResult?.faceLandmarks?.[0] ?? null;
    const blendshapes = visionData.faceResult?.faceBlendshapes ?? null;

    // A. Nhận diện 8 nhẫn thuật
    const events = this.recognizer.processFrame(
      hands,
      handednesses,
      face,
      blendshapes,
      this.camera,
      nowMs
    );
    const s = this.recognizer.state;

    // B. Kích hoạt sự kiện tức thời & Âm thanh
    let segResult: ImageSegmenterResult | null = null;
    if (events.teleportTriggered === "enter") {
      segResult = this.vision.segmentFrame(video, visionData.timestampMs);
      this.personSegmenter.updatePersonCutout(segResult, this.camera);
      this.vfxRenderer.triggerTeleportShockwave(
        s.teleportCenterX,
        s.teleportCenterY,
        this.camera.canvas.width,
        this.camera.canvas.height
      );
      this.sound.playTeleport();
    } else if (events.teleportTriggered === "exit") {
      this.vfxRenderer.triggerTeleportShockwave(
        s.teleportCenterX,
        s.teleportCenterY,
        this.camera.canvas.width,
        this.camera.canvas.height
      );
    }

    if (events.cloneAudioCue === "cast") {
      this.sound.playShadowClone();
    } else if (events.cloneAudioCue === "dispell") {
      this.sound.playShadowCloneDispell();
    }

    if (events.cloneEffectTriggered) {
      this.vfxRenderer.spawnCloneSmokeGroup(
        this.camera.canvas.width,
        this.camera.canvas.height,
        s.cloneCount,
        24
      );
    }

    if (events.kamuiVanishTriggered === "enter") {
      if (!segResult) {
        segResult = this.vision.segmentFrame(video, visionData.timestampMs);
        this.personSegmenter.updatePersonCutout(segResult, this.camera);
      }
      this.vfxRenderer.triggerKamuiSuction(s.kamuiVanishX, s.kamuiVanishY);
      this.sound.playTeleport();
    } else if (events.kamuiVanishTriggered === "exit") {
      this.vfxRenderer.triggerTeleportShockwave(
        s.kamuiVanishX || this.camera.canvas.width * 0.5,
        s.kamuiVanishY || this.camera.canvas.height * 0.5,
        this.camera.canvas.width,
        this.camera.canvas.height
      );
      this.sound.playTeleport();
    }

    if (events.sharinganTriggered) {
      this.vfxAssets.get("sharingan").restart();
      this.sound.playSharingan();
    }

    if (events.rinneganTriggered === "enter") {
      this.vfxAssets.get("rinnegan").restart();
      this.sound.playRinnegan();
    }

    if (events.shinraTriggered) {
      if (!segResult) {
        segResult = this.vision.segmentFrame(video, visionData.timestampMs);
        this.personSegmenter.updatePersonCutout(segResult, this.camera);
      }
      this.vfxRenderer.triggerShinraTensei(
        s.shinraOriginX,
        s.shinraOriginY,
        this.camera.canvas.width,
        this.camera.canvas.height,
        nowMs
      );
      this.sound.playShinraTensei();
    }

    // Âm thanh liên tục (seamless-loop / Web Audio fallback) + crossfade BGM
    this.sound.setChidoriSound(s.chidoriActive, nowMs);
    this.sound.setRasenganSound(
      s.rasenganActive,
      Math.min(1, s.rasenganRadius / 120),
      s.rasenshurikenActive
    );
    this.sound.setFireballSound(s.fireballActive, s.fireballCharge);
    this.sound.setKamuiSound(s.kamuiActive, s.kamuiStrength);
    this.sound.setSusanooSound(s.susanooActive, s.susanooAlpha);
    this.sound.setBgmMode(events.hasActiveJutsu ? "battle" : "idle");
    this.hud.updateBgmMode(this.sound.currentBgmMode, this.sound.bgmEnabled);

    if (s.fireballActive) {
      this.vfxRenderer.spawnFireballParticles(
        s.fireballOriginX,
        s.fireballOriginY,
        s.fireballDirX,
        s.fireballDirY,
        s.fireballCharge
      );
    }

    // C. Tách nền chủ thể khi cần Ảnh Phân Thân / Susanoo / Thần La Thiên Chinh hoặc tự làm mới nền sạch
    if (visionData.isNewVideoFrame && !segResult) {
      if (
        s.clonesActive ||
        s.cloneAlpha > 0.01 ||
        s.susanooActive ||
        s.susanooAlpha > 0.01 ||
        s.shinraActive
      ) {
        segResult = this.vision.segmentFrame(video, visionData.timestampMs);
        this.personSegmenter.updatePersonCutout(segResult, this.camera);
      } else if (
        !face &&
        hands.length === 0 &&
        this.frameCount % CONFIG.BG_AUTO_UPDATE_INTERVAL === 0
      ) {
        this.personSegmenter.captureCleanBackground(this.camera);
      }
    }

    // D. Render pipeline theo thứ tự ưu tiên chiêu thức
    const ctx = this.camera.ctx;
    const cw = this.camera.canvas.width;
    const ch = this.camera.canvas.height;
    const subjectHidden = s.teleportActive || s.kamuiVanished;

    let shinraTransformActive = false;
    let shinraBgScale = 1;
    let shinraFgScale = 1;

    if (s.shinraActive && !subjectHidden) {
      const elapsed = Math.max(0, nowMs - s.shinraStartTime);
      const t = Math.min(1, elapsed / CONFIG.SHINRA_DURATION_MS);
      shinraTransformActive = true;

      let shakeMag = 0;
      if (t < 0.14) {
        // Pha tụ lực nén không gian trước khi bùng phát lực đẩy
        const smoothPull = Math.sin((t / 0.14) * Math.PI * 0.5);
        shinraBgScale = 1.0 + 0.08 * smoothPull;
        shinraFgScale = 1.0 - 0.025 * smoothPull;
        shakeMag = CONFIG.SHINRA_SHAKE_PX * 0.22 * (t / 0.14);
      } else {
        // Pha nổ lực đẩy: Dolly Zoom tương phản giữa hậu cảnh và chủ thể + rung chấn mạnh
        const u = (t - 0.14) / 0.86;
        const pulse = Math.sin(Math.min(1, u * 1.35) * Math.PI) * Math.pow(1 - u, 0.85);
        shinraBgScale = 1.0 + CONFIG.SHINRA_DOLLY_BG_ZOOM * pulse;
        shinraFgScale = 1.0 - CONFIG.SHINRA_DOLLY_FG_SHIFT * pulse;
        shakeMag = CONFIG.SHINRA_SHAKE_PX * Math.pow(1 - u, 1.85);
      }

      const shakeX = (Math.sin(elapsed * 0.095) + Math.cos(elapsed * 0.173) * 0.6) * shakeMag;
      const shakeY = (Math.cos(elapsed * 0.118) + Math.sin(elapsed * 0.197) * 0.6) * shakeMag;
      const shakeRot = Math.sin(elapsed * 0.083) * (shakeMag / Math.max(cw, ch)) * 0.85;
      const overscan = 1 + (shakeMag * 2.2) / Math.min(cw, ch);

      ctx.save();
      ctx.translate(cw * 0.5 + shakeX, ch * 0.5 + shakeY);
      ctx.rotate(shakeRot);
      ctx.scale(overscan, overscan);
      ctx.translate(-cw * 0.5, -ch * 0.5);
    }

    if (subjectHidden && this.personSegmenter.hasCleanBg) {
      ctx.drawImage(this.personSegmenter.bgCanvas, 0, 0, cw, ch);
    } else if (shinraTransformActive) {
      ctx.save();
      ctx.translate(s.shinraOriginX, s.shinraOriginY);
      ctx.scale(shinraBgScale, shinraBgScale);
      ctx.translate(-s.shinraOriginX, -s.shinraOriginY);
      this.camera.drawVideoMirrored(ctx, cw);
      ctx.restore();
    } else {
      this.camera.drawVideoMirrored(ctx, cw);
    }

    // Lớp hậu cảnh của Susanoo (nằm sau lưng chủ thể)
    if (!subjectHidden && s.susanooAlpha > 0.01) {
      this.vfxRenderer.drawSusanooBack(ctx, s);
    }

    if (!subjectHidden && s.cloneAlpha > 0.01) {
      this.vfxRenderer.drawShadowClones(ctx, this.personSegmenter, s.cloneCount, s.cloneAlpha);
    }

    if (!subjectHidden && (shinraTransformActive || s.cloneAlpha > 0.01 || s.susanooAlpha > 0.01)) {
      if (shinraTransformActive) {
        ctx.save();
        ctx.translate(s.shinraOriginX, s.shinraOriginY);
        ctx.scale(shinraFgScale, shinraFgScale);
        ctx.translate(-s.shinraOriginX, -s.shinraOriginY);
        ctx.drawImage(this.personSegmenter.cutoutCanvas, 0, 0);
        ctx.restore();
      } else {
        ctx.drawImage(this.personSegmenter.cutoutCanvas, 0, 0);
      }
    }

    // Khung xương sườn Susanoo bọc phía trước cơ thể chủ thể
    if (!subjectHidden && s.susanooAlpha > 0.01) {
      this.vfxRenderer.drawSusanooFront(ctx, s);
    }

    if (!subjectHidden && !s.kamuiActive && s.rinneganActive && face && face.length > 477) {
      const rinneganAsset = this.vfxAssets.get("rinnegan");
      if (rinneganAsset.isActiveVideo()) {
        rinneganAsset.ensurePlaying();
        rinneganAsset.processFrame();
      }
      this.vfxRenderer.drawRinnegan(
        ctx,
        face,
        468,
        [469, 470, 471, 472],
        LEFT_EYE_CONTOUR,
        s.rinneganPulsePhase,
        this.camera
      );
      this.vfxRenderer.drawRinnegan(
        ctx,
        face,
        473,
        [474, 475, 476, 477],
        RIGHT_EYE_CONTOUR,
        s.rinneganPulsePhase,
        this.camera
      );
    }

    if (!subjectHidden && !s.kamuiActive && s.sharinganActive && face && face.length > 477) {
      const sharinganAsset = this.vfxAssets.get("sharingan");
      if (sharinganAsset.isActiveVideo()) {
        sharinganAsset.ensurePlaying();
        sharinganAsset.processFrame();
      }
      const dt = (nowMs - s.sharinganActivationTime) / 1000;
      const spinSpeed = 0.015 + Math.max(0, 0.28 * Math.exp(-dt * 2.6));
      s.sharinganRotation += spinSpeed;

      this.vfxRenderer.drawItachiMangekyou(
        ctx,
        face,
        468,
        [469, 470, 471, 472],
        LEFT_EYE_CONTOUR,
        s.sharinganRotation,
        this.camera
      );
      this.vfxRenderer.drawItachiMangekyou(
        ctx,
        face,
        473,
        [474, 475, 476, 477],
        RIGHT_EYE_CONTOUR,
        s.sharinganRotation,
        this.camera
      );
    }

    if (s.kamuiVanished) {
      this.vfxRenderer.drawKamuiSuctionFX(
        ctx,
        this.personSegmenter.cutoutCanvas,
        s.kamuiRotation,
        true
      );
    } else if (!s.teleportActive && s.kamuiStrength > 0.02 && face && face.length > 477 && s.kamuiEye) {
      this.vfxRenderer.drawKamuiEffect(
        ctx,
        face,
        s.kamuiEye,
        s.kamuiStrength,
        s.kamuiRotation,
        this.camera
      );
    }

    if (this.hud.isAssetPanelOpen()) {
      this.assetModal.renderLivePreview();
    }

    if (s.redFlashAlpha > 0.01) {
      ctx.save();
      ctx.fillStyle = `rgba(220, 38, 38, ${s.redFlashAlpha})`;
      ctx.fillRect(0, 0, cw, ch);
      ctx.restore();
      s.redFlashAlpha *= 0.86;
    }

    if (s.rinneganFlashAlpha > 0.01) {
      ctx.save();
      ctx.fillStyle = `rgba(139, 92, 246, ${s.rinneganFlashAlpha})`;
      ctx.fillRect(0, 0, cw, ch);
      ctx.restore();
      s.rinneganFlashAlpha *= 0.86;
    }

    if (!subjectHidden && s.rasenganAlpha > 0.01) {
      if (s.rasenshurikenLevel > 0.01) {
        this.vfxRenderer.drawRasenshuriken(
          ctx,
          s.rasenganX,
          s.rasenganY,
          s.rasenganRadius,
          s.rasenganAlpha,
          s.rasenshurikenLevel,
          s.rasenganNormalX,
          s.rasenganNormalY,
          s.rasenganNormalZ
        );
      }
      this.vfxRenderer.drawRasengan(
        ctx,
        s.rasenganX,
        s.rasenganY,
        s.rasenganRadius,
        s.rasenganAlpha,
        s.rasenganPalmX,
        s.rasenganPalmY,
        s.rasenganNormalX,
        s.rasenganNormalY,
        s.rasenganNormalZ
      );
    }

    if (!subjectHidden && s.chidoriAlpha > 0.01) {
      this.vfxRenderer.drawChidori(ctx, s.chidoriX, s.chidoriY, s.chidoriRadius, s.chidoriAlpha);
    }

    if (!subjectHidden) {
      this.vfxRenderer.drawFireballFX(ctx, s);
    }

    this.vfxRenderer.drawSmokeFX(ctx);
    this.vfxRenderer.drawTeleportFX(ctx, this.personSegmenter.cutoutCanvas);

    if (shinraTransformActive) {
      this.vfxRenderer.drawShinraTenseiFX(ctx, nowMs, CONFIG.SHINRA_DURATION_MS);
      ctx.restore();
    }

    if (this.debugMode) {
      this.vfxRenderer.drawDebugSkeleton(
        ctx,
        visionData.handResult,
        visionData.faceResult,
        this.camera
      );
    }

    this.hud.updateEyeCharge(
      events.eyeChargeVisible,
      events.eyeChargePct,
      events.eyeChargeReady,
      events.eyeChargeLabel,
      events.eyeChargeReadyText
    );
    this.hud.updateJutsuHud(events.primaryJutsu, s.clonesActive, s.cloneCount);
  };
}
