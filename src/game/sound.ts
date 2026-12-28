class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;

  setMuted(muted: boolean) {
    this.muted = muted;
  }

  isMuted(): boolean {
    return this.muted;
  }

  private ensureContext(): AudioContext | null {
    if (this.muted) return null;
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private tone(
    ctx: AudioContext,
    type: OscillatorType,
    startFreq: number,
    endFreq: number,
    startTime: number,
    duration: number,
    gainPeak: number,
  ) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(startFreq, startTime);
    if (endFreq !== startFreq) {
      osc.frequency.exponentialRampToValueAtTime(
        Math.max(20, endFreq),
        startTime + duration,
      );
    }
    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(gainPeak, startTime + Math.min(0.012, duration * 0.25));
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.02);
  }

  private noiseBurst(
    ctx: AudioContext,
    startTime: number,
    duration: number,
    freq: number,
    q: number,
    gainPeak: number,
  ) {
    const bufferSize = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
    }
    const source = ctx.createBufferSource();
    source.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(freq, startTime);
    filter.Q.setValueAtTime(q, startTime);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(gainPeak, startTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    source.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    source.start(startTime);
  }

  playClick() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.tone(ctx, 'triangle', 740, 420, now, 0.045, 0.12);
    this.noiseBurst(ctx, now, 0.025, 2200, 3, 0.05);
  }

  playUnscrew() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    // Rising metallic ratchet clicks + soft whir
    for (let i = 0; i < 4; i++) {
      const t = now + i * 0.038;
      this.tone(ctx, 'triangle', 520 + i * 110, 680 + i * 130, t, 0.036, 0.08);
      this.noiseBurst(ctx, t, 0.022, 1900 + i * 320, 4, 0.045);
    }
  }

  playScrewIn() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    // Descending tightening clicks followed by solid seat thunk
    for (let i = 0; i < 3; i++) {
      const t = now + i * 0.042;
      this.tone(ctx, 'triangle', 840 - i * 120, 560 - i * 110, t, 0.038, 0.08);
    }
    this.tone(ctx, 'sine', 240, 105, now + 0.12, 0.095, 0.19);
    this.noiseBurst(ctx, now + 0.12, 0.05, 850, 2.2, 0.08);
  }

  playInvalid() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.tone(ctx, 'sawtooth', 165, 118, now, 0.09, 0.09);
    this.tone(ctx, 'triangle', 142, 96, now + 0.075, 0.11, 0.11);
  }

  playWoodFall() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    // Release snap + warm hollow wood clack/thud
    this.noiseBurst(ctx, now, 0.06, 650, 1.5, 0.12);
    this.tone(ctx, 'sine', 210, 74, now + 0.01, 0.16, 0.24);
    this.tone(ctx, 'triangle', 320, 125, now + 0.03, 0.11, 0.1);
    this.tone(ctx, 'sine', 145, 58, now + 0.14, 0.18, 0.14);
  }

  playDrill() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.tone(ctx, 'sawtooth', 180, 420, now, 0.14, 0.07);
    this.noiseBurst(ctx, now, 0.22, 1400, 1.8, 0.12);
    this.tone(ctx, 'sine', 300, 110, now + 0.18, 0.12, 0.16);
  }

  playCoin() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.tone(ctx, 'sine', 988, 988, now, 0.09, 0.11);
    this.tone(ctx, 'sine', 1319, 1319, now + 0.065, 0.19, 0.12);
  }

  playWin() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, idx) => {
      const t = now + idx * 0.095;
      this.tone(ctx, 'triangle', freq, freq, t, 0.34, 0.14);
      this.tone(ctx, 'sine', freq * 2, freq * 2, t, 0.2, 0.04);
    });
  }
}

export const sound = new SoundEngine();
