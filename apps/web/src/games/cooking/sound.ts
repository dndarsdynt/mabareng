// Synthesizer Web Audio ringan (tanpa file audio besar, menghormati mutedMainAudio).
export function playCelebrationFanfare(stars = 3, isCompetitive = false) {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    if (ctx.state === "suspended") {
      void ctx.resume().catch(() => {});
    }

    const playNote = (
      freq: number,
      delay: number,
      dur: number,
      type: OscillatorType,
      gainVal: number,
      slideTo?: number
    ) => {
      const start = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, start);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, start + dur);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(gainVal, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + dur + 0.02);
    };

    // Celebratory chord fanfare
    const melody = isCompetitive
      ? [523.25, 659.25, 783.99, 1046.5, 1318.5]
      : [440, 554.37, 659.25, 880, 1108.73];
    melody.forEach((f, idx) => {
      playNote(f, idx * 0.095, idx === melody.length - 1 ? 0.52 : 0.18, "triangle", 0.11);
    });

    // Subtle sparkle pop ticks matching earned stars
    const count = isCompetitive ? 3 : Math.max(0, Math.min(3, stars));
    for (let s = 0; s < count; s++) {
      playNote(987 + s * 220, 0.55 + s * 0.16, 0.14, "sine", 0.08, 1320 + s * 260);
    }

    // Soft confetti pop noise burst
    const bufSize = Math.floor(ctx.sampleRate * 0.18);
    const buf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < bufSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.05));
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = "highpass";
    filter.frequency.value = 1800;
    const ng = ctx.createGain();
    ng.gain.value = 0.06;
    noise.connect(filter);
    filter.connect(ng);
    ng.connect(ctx.destination);
    noise.start(ctx.currentTime + 0.04);

    setTimeout(() => {
      void ctx.close().catch(() => {});
    }, 1800);
  } catch {
    // Ignore audio errors when autoplay is blocked
  }
}

export class CookingSound {
  private ctx: AudioContext | null = null;
  private muted = false;

  setMuted(m: boolean) {
    this.muted = m;
  }

  private ensureContext(): AudioContext | null {
    if (this.muted) return null;
    try {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === "suspended") {
        void this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  private tone(freq: number, duration: number, type: OscillatorType, gainVal: number, slideTo?: number) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, now + duration);
    gain.gain.setValueAtTime(gainVal, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration);
  }

  playPick() {
    this.tone(420, 0.08, "sine", 0.09, 620);
  }

  playDrop() {
    this.tone(300, 0.08, "triangle", 0.08, 190);
  }

  playDash() {
    this.tone(240, 0.12, "sine", 0.07, 520);
  }

  playChop() {
    this.tone(180, 0.05, "square", 0.04, 90);
  }

  playReady() {
    this.tone(660, 0.10, "sine", 0.08, 880);
  }

  playServeOk() {
    this.tone(523, 0.12, "triangle", 0.1);
    setTimeout(() => this.tone(659, 0.14, "triangle", 0.1), 80);
    setTimeout(() => this.tone(784, 0.22, "triangle", 0.12), 160);
  }

  playServeBad() {
    this.tone(210, 0.18, "sawtooth", 0.05, 140);
  }

  playFinish() {
    playCelebrationFanfare(3, false);
  }
}
