export class HarvestSound {
  private ctx: AudioContext | null = null;
  private muted = false;

  setMuted(muted: boolean) {
    this.muted = muted;
  }

  private ensure(): AudioContext | null {
    if (this.muted || typeof window === "undefined") return null;
    if (!this.ctx) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
    }
    if (this.ctx.state === "suspended") {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private tone(freq: number, dur: number, type: OscillatorType = "sine", vol = 0.12, slideTo?: number) {
    const ctx = this.ensure();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + dur);
    }
    gain.gain.setValueAtTime(vol, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + dur);
  }

  playPickup(stackCount: number) {
    const base = 420 + stackCount * 75;
    this.tone(base, 0.10, "triangle", 0.14, base * 1.45);
  }

  playThrow() {
    this.tone(320, 0.13, "sine", 0.11, 560);
  }

  playScore(points: number) {
    const pitch = points >= 60 ? 660 : points >= 35 ? 580 : 500;
    this.tone(pitch, 0.14, "triangle", 0.16, pitch * 1.25);
    setTimeout(() => this.tone(pitch * 1.5, 0.22, "sine", 0.15), 85);
    if (points >= 60) {
      setTimeout(() => this.tone(pitch * 2.0, 0.30, "triangle", 0.14), 170);
    }
  }

  playBump() {
    this.tone(175, 0.14, "sawtooth", 0.14, 72);
  }

  playDash() {
    this.tone(240, 0.12, "triangle", 0.10, 480);
  }

  playStarSpawn() {
    this.tone(880, 0.18, "sine", 0.12);
    setTimeout(() => this.tone(1174, 0.28, "sine", 0.12), 110);
  }

  playRushStart() {
    this.tone(440, 0.16, "triangle", 0.16);
    setTimeout(() => this.tone(554, 0.16, "triangle", 0.16), 120);
    setTimeout(() => this.tone(659, 0.36, "triangle", 0.18), 240);
  }

  playFinish() {
    [523, 659, 784, 1046].forEach((f, idx) => {
      setTimeout(() => this.tone(f, 0.28, "triangle", 0.16), idx * 110);
    });
  }
}
