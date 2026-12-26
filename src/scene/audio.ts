// Procedural Web Audio API foley synthesizer (zero external assets, zero 404s).
// Scales pitch & gain subtly for natural tactile gameplay feedback.

class ProceduralAudio {
  private ctx: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private rainFilter: BiquadFilterNode | null = null;
  private rainGain: GainNode | null = null;
  private humGain: GainNode | null = null;
  private ambienceGain: GainNode | null = null;
  private ambienceStarted = false;
  private indoor = false;
  private muted = false;

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(m: boolean): void {
    this.muted = m;
    this.syncAmbience();
  }

  public toggleMute(): boolean {
    this.muted = !this.muted;
    this.syncAmbience();
    return this.muted;
  }

  public setIndoor(indoor: boolean): void {
    if (this.indoor === indoor) return;
    this.indoor = indoor;
    this.syncAmbience();
  }

  public unlock(): void {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      try {
        this.ctx = new AudioCtx();
        this.buildNoiseBuffer();
      } catch {
        this.ctx = null;
        return;
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    if (this.ctx && !this.ambienceStarted) {
      this.startAmbience();
    }
  }

  private startAmbience(): void {
    if (!this.ctx || this.ambienceStarted) return;
    this.ambienceStarted = true;
    const ctx = this.ctx;

    // 2-second seamless filtered pink-ish rain loop buffer
    const len = Math.floor(ctx.sampleRate * 2.0);
    const rainBuf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = rainBuf.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + white * 0.029;
      b1 = 0.985 * b1 + white * 0.032;
      b2 = 0.950 * b2 + white * 0.048;
      data[i] = Math.max(-1, Math.min(1, (b0 + b1 + b2 + white * 0.04) * 2.2));
    }

    const masterGain = ctx.createGain();
    masterGain.gain.value = this.muted ? 0.0 : 1.0;
    masterGain.connect(ctx.destination);
    this.ambienceGain = masterGain;

    const rainSrc = ctx.createBufferSource();
    rainSrc.buffer = rainBuf;
    rainSrc.loop = true;

    const rainFilter = ctx.createBiquadFilter();
    rainFilter.type = 'lowpass';
    rainFilter.frequency.value = this.indoor ? 420 : 1550;
    rainFilter.Q.value = 0.7;
    this.rainFilter = rainFilter;

    const rainGain = ctx.createGain();
    rainGain.gain.value = this.indoor ? 0.036 : 0.065;
    this.rainGain = rainGain;

    rainSrc.connect(rainFilter);
    rainFilter.connect(rainGain);
    rainGain.connect(masterGain);
    rainSrc.start();

    // Subtle nostalgic distant city/transformer evening hum (55 Hz + 110 Hz)
    const humGain = ctx.createGain();
    humGain.gain.value = this.indoor ? 0.005 : 0.008;
    humGain.connect(masterGain);
    this.humGain = humGain;

    for (const freq of [55, 110]) {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = freq;
      osc.connect(humGain);
      osc.start();
    }
  }

  private syncAmbience(): void {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    if (this.ambienceGain) {
      this.ambienceGain.gain.cancelScheduledValues(now);
      this.ambienceGain.gain.setTargetAtTime(this.muted ? 0.0 : 1.0, now, 0.12);
    }
    if (this.rainFilter) {
      this.rainFilter.frequency.cancelScheduledValues(now);
      this.rainFilter.frequency.setTargetAtTime(this.indoor ? 420 : 1550, now, 0.18);
    }
    if (this.rainGain) {
      this.rainGain.gain.cancelScheduledValues(now);
      this.rainGain.gain.setTargetAtTime(this.indoor ? 0.036 : 0.065, now, 0.18);
    }
    if (this.humGain) {
      this.humGain.gain.cancelScheduledValues(now);
      this.humGain.gain.setTargetAtTime(this.indoor ? 0.005 : 0.008, now, 0.2);
    }
  }

  private buildNoiseBuffer(): void {
    if (!this.ctx) return;
    const sampleRate = this.ctx.sampleRate;
    const length = Math.floor(sampleRate * 0.45);
    const buffer = this.ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buffer;
  }

  private jitter(base: number, spread = 0.08): number {
    return base * (1 + (Math.random() * 2 - 1) * spread);
  }

  public playEvent(tag: string): void {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;

    if (tag.startsWith('Footstep_Soft')) {
      this.playThump(now, this.jitter(110, 0.1), 0.05, 0.045);
      return;
    }
    if (tag.startsWith('StairStep')) {
      this.playThump(now, this.jitter(165, 0.08), 0.065, 0.08);
      this.playNoise(now, 900, 0.035, 0.04);
      return;
    }
    if (tag.startsWith('Footstep')) {
      this.playThump(now, this.jitter(135, 0.09), 0.06, 0.065);
      this.playNoise(now, 620, 0.03, 0.025);
      return;
    }
    if (tag === 'JumpTakeoff') {
      this.playSweep(now, 150, 340, 0.14, 0.08, 'triangle');
      this.playNoise(now, 1100, 0.09, 0.04);
      return;
    }
    if (tag === 'LandImpact') {
      this.playThump(now, this.jitter(88, 0.07), 0.16, 0.16);
      this.playNoise(now, 420, 0.1, 0.09);
      return;
    }
    if (tag === 'PunchHit_L' || tag === 'PunchHit_R') {
      this.playNoise(now, this.jitter(1400, 0.1), 0.07, 0.1);
      this.playSweep(now, 210, 68, 0.11, 0.16, 'sawtooth');
      return;
    }
    if (tag === 'ButtonPressed') {
      this.playSweep(now, 580, 820, 0.08, 0.07, 'sine');
      this.playSweep(now + 0.07, 820, 980, 0.09, 0.06, 'sine');
      return;
    }
    if (tag === 'LeverToggled') {
      this.playThump(now, 180, 0.09, 0.1);
      this.playSweep(now + 0.06, 260, 140, 0.12, 0.08, 'square');
      return;
    }
    if (tag === 'DoorSwingOpen' || tag === 'DoorSwingClose' || tag === 'DoorSwing') {
      this.playNoise(now, 360, 0.24, 0.055);
      this.playSweep(now, 190, tag === 'DoorSwingClose' ? 120 : 280, 0.16, 0.06, 'triangle');
      return;
    }
    if (tag === 'ItemAttached') {
      this.playThump(now, 195, 0.1, 0.11);
      this.playSweep(now + 0.04, 320, 480, 0.09, 0.055, 'triangle');
      return;
    }
    if (tag === 'SlideStart') {
      this.playNoise(now, 780, 0.34, 0.08);
      return;
    }
    if (tag === 'LedgeGrab' || tag === 'LedgeMount') {
      this.playThump(now, 155, 0.1, 0.1);
      this.playNoise(now, 950, 0.06, 0.045);
      return;
    }
    if (tag === 'BodyImpactGround' || tag === 'HitImpulse' || tag === 'CharacterDefeated') {
      this.playThump(now, 72, 0.22, 0.22);
      this.playNoise(now, 310, 0.16, 0.14);
      return;
    }
    if (tag === 'DoorLatch') {
      this.playThump(now, 240, 0.045, 0.07);
      return;
    }
    if (tag === 'BlockGuardUp') {
      this.playNoise(now, 520, 0.07, 0.04);
      return;
    }
    if (tag === 'SlideEnd') {
      this.playNoise(now, 480, 0.1, 0.045);
      return;
    }
    if (tag === 'GetUpBalance') {
      this.playSweep(now, 140, 260, 0.14, 0.05, 'triangle');
      return;
    }
    if (tag === 'CarHonk' || tag === 'CarHit') {
      const vol = tag === 'CarHit' ? 0.13 : 0.095;
      this.playSweep(now, 405, 400, 0.18, vol, 'sawtooth');
      this.playSweep(now, 508, 502, 0.18, vol * 0.78, 'sawtooth');
      if (tag === 'CarHit') {
        this.playThump(now, 78, 0.22, 0.2);
        this.playNoise(now, 360, 0.18, 0.12);
      } else {
        this.playSweep(now + 0.21, 405, 400, 0.14, vol * 0.85, 'sawtooth');
        this.playSweep(now + 0.21, 508, 502, 0.14, vol * 0.65, 'sawtooth');
      }
      return;
    }
    if (tag === 'DogBark') {
      this.playSweep(now, 420, 690, 0.075, 0.09, 'triangle');
      this.playSweep(now + 0.11, 460, 620, 0.08, 0.08, 'triangle');
      return;
    }
    if (tag === 'CatMeow') {
      this.playSweep(now, 580, 920, 0.13, 0.06, 'sine');
      this.playSweep(now + 0.13, 920, 490, 0.2, 0.055, 'sine');
      return;
    }
    if (tag === 'NpcGreet') {
      this.playSweep(now, 320, 420, 0.07, 0.055, 'triangle');
      this.playSweep(now + 0.08, 410, 520, 0.09, 0.05, 'triangle');
      return;
    }
    if (tag === 'BumpSoft') {
      this.playThump(now, this.jitter(120, 0.12), 0.1, 0.11);
      this.playNoise(now, 440, 0.07, 0.05);
    }
  }

  public playVictory(): void {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const notes = [440, 554.37, 659.25, 880];
    notes.forEach((freq, i) => {
      this.playSweep(now + i * 0.09, freq, freq, 0.24, 0.075, 'triangle');
    });
  }

  private playThump(start: number, freq: number, dur: number, vol: number): void {
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, start);
    osc.frequency.exponentialRampToValueAtTime(Math.max(28, freq * 0.35), start + dur);
    gain.gain.setValueAtTime(vol, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + dur);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(start);
    osc.stop(start + dur + 0.01);
  }

  private playSweep(
    start: number,
    f0: number,
    f1: number,
    dur: number,
    vol: number,
    type: OscillatorType
  ): void {
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(f0, start);
    if (f1 !== f0) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(30, f1), start + dur);
    }
    gain.gain.setValueAtTime(vol, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + dur);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(start);
    osc.stop(start + dur + 0.01);
  }

  private playNoise(start: number, filterFreq: number, dur: number, vol: number): void {
    if (!this.ctx || !this.noiseBuffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(filterFreq, start);
    filter.Q.setValueAtTime(1.2, start);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vol, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    src.start(start);
    src.stop(start + dur + 0.01);
  }
}

export const proceduralAudio = new ProceduralAudio();
