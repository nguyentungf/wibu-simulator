export class ProceduralFallbackAudio {
  // SFX Loop nodes
  private rasenganNode: AudioBufferSourceNode | null = null;
  private rasenganGain: GainNode | null = null;
  private rasenganFilter: BiquadFilterNode | null = null;

  private fireNode: AudioBufferSourceNode | null = null;
  private fireGain: GainNode | null = null;

  private chidoriGain: GainNode | null = null;
  private chidoriChirpTimer = 0;

  private kamuiOsc: OscillatorNode | null = null;
  private kamuiGain: GainNode | null = null;

  private susanooGain: GainNode | null = null;
  private susanooFilter: BiquadFilterNode | null = null;

  // BGM Fallback nodes
  private bgmInitialized = false;
  private bgmIdleGain: GainNode | null = null;
  private bgmBattleGain: GainNode | null = null;

  public playTeleport(ctx: AudioContext, destination: AudioNode): void {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = "sine";
    osc.frequency.setValueAtTime(1400, now);
    osc.frequency.exponentialRampToValueAtTime(190, now + 0.14);
    osc.frequency.exponentialRampToValueAtTime(920, now + 0.24);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.24, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);

    osc.connect(gain);
    gain.connect(destination);
    osc.start(now);
    osc.stop(now + 0.3);
  }

  public playShadowClone(ctx: AudioContext, destination: AudioNode): void {
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const oscGain = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(175, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.22);
    oscGain.gain.setValueAtTime(0.32, now);
    oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
    osc.connect(oscGain);
    oscGain.connect(destination);
    osc.start(now);
    osc.stop(now + 0.26);

    const bufferSize = Math.floor(ctx.sampleRate * 0.45);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.35));
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(1100, now);
    filter.frequency.exponentialRampToValueAtTime(240, now + 0.42);

    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.28, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.44);

    noise.connect(filter);
    filter.connect(nGain);
    nGain.connect(destination);
    noise.start(now);
  }

  public playShadowCloneDispell(ctx: AudioContext, destination: AudioNode): void {
    const now = ctx.currentTime;
    const bufferSize = Math.floor(ctx.sampleRate * 0.35);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.28));
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(900, now);
    filter.frequency.exponentialRampToValueAtTime(320, now + 0.32);

    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.24, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.34);

    noise.connect(filter);
    filter.connect(nGain);
    nGain.connect(destination);
    noise.start(now);
  }

  public playSharingan(ctx: AudioContext, destination: AudioNode): void {
    const now = ctx.currentTime;
    const freqs = [520, 780, 1560];
    for (let idx = 0; idx < freqs.length; idx++) {
      const freq = freqs[idx];
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = idx === 0 ? "sawtooth" : "sine";
      osc.frequency.setValueAtTime(freq * 1.15, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.65, now + 0.65);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(idx === 0 ? 0.08 : 0.12, now + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.72);

      osc.connect(gain);
      gain.connect(destination);
      osc.start(now);
      osc.stop(now + 0.75);
    }
  }

  public playRinnegan(ctx: AudioContext, destination: AudioNode): void {
    const now = ctx.currentTime;
    // Âm hưởng chuông cộng hưởng Luân Hồi Nhãn + xung trầm Thần La Thiên Chinh
    const subOsc = ctx.createOscillator();
    const subGain = ctx.createGain();
    subOsc.type = "sine";
    subOsc.frequency.setValueAtTime(115, now);
    subOsc.frequency.exponentialRampToValueAtTime(48, now + 0.72);
    subGain.gain.setValueAtTime(0.001, now);
    subGain.gain.linearRampToValueAtTime(0.28, now + 0.03);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.75);
    subOsc.connect(subGain);
    subGain.connect(destination);
    subOsc.start(now);
    subOsc.stop(now + 0.78);

    const harmonics = [392, 587.33, 1174.66];
    for (let i = 0; i < harmonics.length; i++) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = i === 0 ? "triangle" : "sine";
      osc.frequency.setValueAtTime(harmonics[i] * 1.03, now);
      osc.frequency.exponentialRampToValueAtTime(harmonics[i] * 0.98, now + 0.85);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(i === 0 ? 0.11 : 0.08, now + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.9);
      osc.connect(gain);
      gain.connect(destination);
      osc.start(now);
      osc.stop(now + 0.92);
    }
  }

  /**
   * Âm thanh Thần La Thiên Chinh (Shinra Tensei): nén áp suất rồi nổ xung lực trọng lực.
   */
  public playShinraTensei(ctx: AudioContext, destination: AudioNode): void {
    const now = ctx.currentTime;

    // 1. Sóng hạ âm nén & bùng nổ (Sub-bass impact drop)
    const subOsc = ctx.createOscillator();
    const subGain = ctx.createGain();
    subOsc.type = "sine";
    subOsc.frequency.setValueAtTime(165, now);
    subOsc.frequency.exponentialRampToValueAtTime(34, now + 0.85);
    subGain.gain.setValueAtTime(0.001, now);
    subGain.gain.linearRampToValueAtTime(0.38, now + 0.04);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.95);
    subOsc.connect(subGain);
    subGain.connect(destination);
    subOsc.start(now);
    subOsc.stop(now + 0.98);

    // 2. Xung áp suất không khí dội ra xung quanh (Filtered noise blast)
    const bufSize = Math.floor(ctx.sampleRate * 0.9);
    const buf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < bufSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufSize * 0.34));
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buf;

    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.setValueAtTime(1400, now);
    bp.frequency.exponentialRampToValueAtTime(140, now + 0.82);
    bp.Q.value = 1.4;

    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.001, now);
    nGain.gain.linearRampToValueAtTime(0.34, now + 0.05);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.88);
    noise.connect(bp);
    bp.connect(nGain);
    nGain.connect(destination);
    noise.start(now);
  }

  public setRasenganSound(
    ctx: AudioContext,
    destination: AudioNode,
    active: boolean,
    intensity = 1,
    isShuriken = false
  ): void {
    if (!active) {
      if (this.rasenganGain) {
        this.rasenganGain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.08);
      }
      return;
    }

    if (!this.rasenganNode) {
      const bufferSize = Math.floor(ctx.sampleRate * 1.5);
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = Math.random() * 2 - 1;
      }

      const src = ctx.createBufferSource();
      src.buffer = buffer;
      src.loop = true;

      const filter = ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.value = 650;
      filter.Q.value = 3.2;

      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      lfo.frequency.value = 11;
      lfoGain.gain.value = 220;
      lfo.connect(lfoGain);
      lfoGain.connect(filter.frequency);
      lfo.start();

      const gain = ctx.createGain();
      gain.gain.value = 0.0001;

      src.connect(filter);
      filter.connect(gain);
      gain.connect(destination);
      src.start();

      this.rasenganNode = src;
      this.rasenganGain = gain;
      this.rasenganFilter = filter;
    }

    if (this.rasenganFilter) {
      this.rasenganFilter.frequency.setTargetAtTime(
        isShuriken ? 1450 : 650,
        ctx.currentTime,
        0.1
      );
      this.rasenganFilter.Q.setTargetAtTime(isShuriken ? 6.5 : 3.2, ctx.currentTime, 0.1);
    }
    const targetVol = Math.min(isShuriken ? 0.28 : 0.22, 0.08 + intensity * 0.14);
    this.rasenganGain?.gain.setTargetAtTime(targetVol, ctx.currentTime, 0.08);
  }

  public setFireballSound(
    ctx: AudioContext,
    destination: AudioNode,
    active: boolean,
    charge = 1
  ): void {
    if (!active) {
      if (this.fireGain) {
        this.fireGain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.12);
      }
      return;
    }

    if (!this.fireNode) {
      const bufferSize = ctx.sampleRate * 2;
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      let last = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        last = (last + 0.08 * white) / 1.08;
        data[i] = last * 3.5;
      }

      const src = ctx.createBufferSource();
      src.buffer = buffer;
      src.loop = true;

      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.value = 420;
      filter.Q.value = 1.6;

      const gain = ctx.createGain();
      gain.gain.value = 0.0001;

      src.connect(filter);
      filter.connect(gain);
      gain.connect(destination);
      src.start();

      this.fireNode = src;
      this.fireGain = gain;
    }

    const vol = Math.min(0.32, 0.1 + charge * 0.2);
    this.fireGain?.gain.setTargetAtTime(vol, ctx.currentTime, 0.1);
  }

  public setChidoriSound(
    ctx: AudioContext,
    destination: AudioNode,
    active: boolean,
    nowMs: number
  ): void {
    if (!active) {
      if (this.chidoriGain) {
        this.chidoriGain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.06);
      }
      return;
    }

    if (!this.chidoriGain) {
      const bufferSize = Math.floor(ctx.sampleRate * 1.2);
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] =
          Math.random() < 0.06 ? Math.random() * 2 - 1 : Math.random() * 0.35 - 0.175;
      }

      const src = ctx.createBufferSource();
      src.buffer = buffer;
      src.loop = true;

      const hp = ctx.createBiquadFilter();
      hp.type = "highpass";
      hp.frequency.value = 1800;

      const gain = ctx.createGain();
      gain.gain.value = 0.0001;

      src.connect(hp);
      hp.connect(gain);
      gain.connect(destination);
      src.start();

      this.chidoriGain = gain;
    }

    this.chidoriGain.gain.setTargetAtTime(0.18, ctx.currentTime, 0.05);

    if (nowMs - this.chidoriChirpTimer > 65) {
      this.chidoriChirpTimer = nowMs;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = "triangle";
      const baseFreq = 2100 + Math.random() * 2200;
      osc.frequency.setValueAtTime(baseFreq, now);
      osc.frequency.exponentialRampToValueAtTime(
        baseFreq * (0.72 + Math.random() * 0.55),
        now + 0.055
      );
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.075, now + 0.01);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
      osc.connect(g);
      g.connect(destination);
      osc.start(now);
      osc.stop(now + 0.065);
    }
  }

  public setKamuiSound(
    ctx: AudioContext,
    destination: AudioNode,
    active: boolean,
    strength = 1
  ): void {
    if (!active) {
      if (this.kamuiGain) {
        this.kamuiGain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.12);
      }
      return;
    }

    if (!this.kamuiOsc) {
      const osc = ctx.createOscillator();
      osc.type = "sawtooth";
      osc.frequency.value = 92;

      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      lfo.frequency.value = 4.5;
      lfoGain.gain.value = 28;
      lfo.connect(lfoGain);
      lfoGain.connect(osc.frequency);
      lfo.start();

      const filter = ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.value = 260;
      filter.Q.value = 4.5;

      const gain = ctx.createGain();
      gain.gain.value = 0.0001;

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(destination);
      osc.start();

      this.kamuiOsc = osc;
      this.kamuiGain = gain;
    }

    const vol = Math.min(0.22, 0.06 + strength * 0.15);
    this.kamuiGain?.gain.setTargetAtTime(vol, ctx.currentTime, 0.1);
  }

  /**
   * Âm thanh gầm trầm uy lực của khung xương & giáp chakra Susanoo (Sasuke).
   */
  public setSusanooSound(
    ctx: AudioContext,
    destination: AudioNode,
    active: boolean,
    intensity = 1
  ): void {
    if (!active) {
      if (this.susanooGain) {
        this.susanooGain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.14);
      }
      return;
    }

    if (!this.susanooGain) {
      const gain = ctx.createGain();
      gain.gain.value = 0.0001;

      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.value = 260;
      filter.Q.value = 3.6;

      // Hai tần số trầm lệch pha tạo âm hưởng uy áp nặng nề của Susanoo
      const oscLow = ctx.createOscillator();
      oscLow.type = "sawtooth";
      oscLow.frequency.value = 65.41; // C2

      const oscFifth = ctx.createOscillator();
      oscFifth.type = "triangle";
      oscFifth.frequency.value = 98.0; // G2

      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      lfo.frequency.value = 2.4;
      lfoGain.gain.value = 110;
      lfo.connect(lfoGain);
      lfoGain.connect(filter.frequency);

      // Luồng khí chakra tím rít nhẹ bên trên
      const bufSize = ctx.sampleRate * 2;
      const buf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
      const data = buf.getChannelData(0);
      let last = 0;
      for (let i = 0; i < bufSize; i++) {
        last = (last + 0.05 * (Math.random() * 2 - 1)) / 1.05;
        data[i] = last * 2.8;
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buf;
      noise.loop = true;

      const noiseFilter = ctx.createBiquadFilter();
      noiseFilter.type = "bandpass";
      noiseFilter.frequency.value = 460;
      noiseFilter.Q.value = 1.8;

      oscLow.connect(filter);
      oscFifth.connect(filter);
      noise.connect(noiseFilter);
      noiseFilter.connect(gain);
      filter.connect(gain);
      gain.connect(destination);

      oscLow.start();
      oscFifth.start();
      lfo.start();
      noise.start();

      this.susanooGain = gain;
      this.susanooFilter = filter;
    }

    if (this.susanooFilter) {
      this.susanooFilter.frequency.setTargetAtTime(220 + intensity * 180, ctx.currentTime, 0.12);
    }
    const targetVol = Math.min(0.26, 0.08 + intensity * 0.18);
    this.susanooGain.gain.setTargetAtTime(targetVol, ctx.currentTime, 0.12);
  }

  /**
   * Nhạc nền tổng hợp Web Audio dự phòng khi chưa có theme_idle.mp3 / theme_battle.mp3.
   */
  public setBgmSynthesis(
    ctx: AudioContext,
    destination: AudioNode,
    idleActive: boolean,
    battleActive: boolean
  ): void {
    if (!idleActive && !battleActive && !this.bgmInitialized) return;

    if (!this.bgmInitialized) {
      this.bgmInitialized = true;

      // 1. Nhạc nền Idle: Pad thiền dịu nhẹ (D3 + A3)
      const idleGain = ctx.createGain();
      idleGain.gain.value = 0.0001;
      const idleFilter = ctx.createBiquadFilter();
      idleFilter.type = "lowpass";
      idleFilter.frequency.value = 420;

      const idleOsc1 = ctx.createOscillator();
      idleOsc1.type = "sine";
      idleOsc1.frequency.value = 146.83; // D3

      const idleOsc2 = ctx.createOscillator();
      idleOsc2.type = "triangle";
      idleOsc2.frequency.value = 220.0; // A3

      const idleLfo = ctx.createOscillator();
      const idleLfoGain = ctx.createGain();
      idleLfo.frequency.value = 0.25;
      idleLfoGain.gain.value = 90;
      idleLfo.connect(idleLfoGain);
      idleLfoGain.connect(idleFilter.frequency);

      idleOsc1.connect(idleFilter);
      idleOsc2.connect(idleFilter);
      idleFilter.connect(idleGain);
      idleGain.connect(destination);

      idleOsc1.start();
      idleOsc2.start();
      idleLfo.start();
      this.bgmIdleGain = idleGain;

      // 2. Nhạc nền Battle: Pulse bass dồn dập (D2 + A2 + LFO nhịp chiến đấu)
      const battleGain = ctx.createGain();
      battleGain.gain.value = 0.0001;
      const battleFilter = ctx.createBiquadFilter();
      battleFilter.type = "lowpass";
      battleFilter.frequency.value = 320;
      battleFilter.Q.value = 3.0;

      const battleOsc1 = ctx.createOscillator();
      battleOsc1.type = "sawtooth";
      battleOsc1.frequency.value = 73.42; // D2

      const battleOsc2 = ctx.createOscillator();
      battleOsc2.type = "sawtooth";
      battleOsc2.frequency.value = 110.0; // A2

      const pulseLfo = ctx.createOscillator();
      const pulseLfoGain = ctx.createGain();
      pulseLfo.frequency.value = 3.2;
      pulseLfoGain.gain.value = 220;
      pulseLfo.connect(pulseLfoGain);
      pulseLfoGain.connect(battleFilter.frequency);

      battleOsc1.connect(battleFilter);
      battleOsc2.connect(battleFilter);
      battleFilter.connect(battleGain);
      battleGain.connect(destination);

      battleOsc1.start();
      battleOsc2.start();
      pulseLfo.start();
      this.bgmBattleGain = battleGain;
    }

    const now = ctx.currentTime;
    this.bgmIdleGain?.gain.setTargetAtTime(idleActive ? 0.07 : 0.0001, now, 0.22);
    this.bgmBattleGain?.gain.setTargetAtTime(battleActive ? 0.095 : 0.0001, now, 0.16);
  }
}
