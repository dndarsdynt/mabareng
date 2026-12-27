// Synthesizer Web Audio ringan (tanpa file audio besar, menghormati mutedMainAudio).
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

  playServeOk() {
    this.tone(523, 0.12, "triangle", 0.1);
    setTimeout(() => this.tone(659, 0.14, "triangle", 0.1), 80);
    setTimeout(() => this.tone(784, 0.22, "triangle", 0.12), 160);
  }

  playServeBad() {
    this.tone(210, 0.18, "sawtooth", 0.05, 140);
  }

  playFinish() {
    this.tone(523, 0.16, "triangle", 0.11);
    setTimeout(() => this.tone(659, 0.16, "triangle", 0.11), 120);
    setTimeout(() => this.tone(784, 0.16, "triangle", 0.11), 240);
    setTimeout(() => this.tone(1046, 0.34, "triangle", 0.13), 360);
  }
}
