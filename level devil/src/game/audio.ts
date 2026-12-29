import type { SimEvent } from './types';

/**
 * Crisp, punchy procedural Web Audio synthesizer for DARE DEVIL.
 * Zero external assets; unlocks lazily on first user gesture and gates rapid events.
 */
export class SoundEngine {
  private ctx: AudioContext | null = null;
  private noiseBuf: AudioBuffer | null = null;
  private muted = false;
  private lastPlay: Record<string, number> = {};

  setMuted(m: boolean): void {
    this.muted = m;
  }

  isMuted(): boolean {
    return this.muted;
  }

  unlock(): void {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AC) return;
      try {
        this.ctx = new AC();
        this.noiseBuf = this.createNoiseBuffer(this.ctx);
      } catch {
        this.ctx = null;
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  private createNoiseBuffer(ctx: AudioContext): AudioBuffer {
    const len = Math.floor(ctx.sampleRate * 0.45);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buf;
  }

  private canPlay(key: string, minGapMs: number): boolean {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return false;
    const now = performance.now();
    const prev = this.lastPlay[key] ?? 0;
    if (now - prev < minGapMs) return false;
    this.lastPlay[key] = now;
    return true;
  }

  private tone(
    type: OscillatorType,
    f0: number,
    f1: number,
    dur: number,
    gain: number,
    delay = 0
  ): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(20, f0), t);
    if (f1 !== f0) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    }
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(gain, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g);
    g.connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + dur + 0.015);
  }

  private noise(
    dur: number,
    gain: number,
    filterType: BiquadFilterType,
    freq: number,
    q = 1.2,
    delay = 0
  ): void {
    if (!this.ctx || !this.noiseBuf) return;
    const t = this.ctx.currentTime + delay;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const filt = this.ctx.createBiquadFilter();
    filt.type = filterType;
    filt.frequency.setValueAtTime(freq, t);
    filt.Q.setValueAtTime(q, t);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(gain, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(filt);
    filt.connect(g);
    g.connect(this.ctx.destination);
    src.start(t);
    src.stop(t + dur + 0.02);
  }

  playClick(): void {
    if (!this.canPlay('click', 40)) return;
    this.tone('triangle', 520, 740, 0.055, 0.07);
  }

  playVictoryFanfare(): void {
    if (!this.canPlay('victory', 500)) return;
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    notes.forEach((n, i) => {
      this.tone('triangle', n, n * 1.005, i === notes.length - 1 ? 0.55 : 0.22, 0.12, i * 0.085);
      this.tone('sawtooth', n * 0.5, n * 0.5, i === notes.length - 1 ? 0.5 : 0.16, 0.035, i * 0.085);
    });
  }

  handleEvent(ev: SimEvent, levelId: number): void {
    switch (ev.type) {
      case 'jump':
        if (!this.canPlay('jump', 55)) return;
        this.tone('triangle', 220, 490, 0.11, 0.11);
        this.noise(0.05, 0.03, 'highpass', 1800, 0.8);
        break;
      case 'land': {
        if (!this.canPlay('land', 65)) return;
        const k = Math.min(1, ev.speed / 700);
        this.tone('sine', 135, 52, 0.075, 0.04 + 0.07 * k);
        this.noise(0.045, 0.025 * k, 'lowpass', 650);
        break;
      }
      case 'step':
        if (!this.canPlay('step', 120)) return;
        this.noise(0.028, 0.02, 'bandpass', 900 + Math.random() * 350, 1.8);
        break;
      case 'spring':
        if (!this.canPlay('spring', 80)) return;
        this.tone('triangle', 190, 760, 0.2, 0.15);
        this.tone('sine', 380, 1120, 0.16, 0.07, 0.025);
        break;
      case 'spikeSnap':
        if (!this.canPlay('spike', 70)) return;
        this.noise(0.07, 0.1, 'bandpass', 2800, 2.2);
        this.tone('sawtooth', 920, 420, 0.065, 0.06);
        break;
      case 'spikeBreak':
        if (!this.canPlay('sbreak', 80)) return;
        this.noise(0.09, 0.08, 'highpass', 1600, 1.0);
        this.tone('triangle', 320, 110, 0.07, 0.06);
        break;
      case 'dropShake':
        if (!this.canPlay('dshake', 90)) return;
        this.noise(0.09, 0.07, 'bandpass', 480, 1.4);
        break;
      case 'dropFall':
        if (!this.canPlay('dfall', 75)) return;
        this.tone('sine', 170, 58, 0.15, 0.1);
        this.noise(0.12, 0.075, 'lowpass', 780);
        break;
      case 'slam':
        if (!this.canPlay('slam', 130)) return;
        this.tone('sine', 110, 34, 0.18, 0.13);
        this.noise(0.1, 0.06, 'lowpass', 520);
        break;
      case 'sawLaunch':
        if (!this.canPlay('saw', 140)) return;
        this.tone('sawtooth', 260, 620, 0.18, 0.08);
        this.noise(0.14, 0.07, 'bandpass', 2100, 2.0);
        break;
      case 'doorMove':
        if (!this.canPlay('door', 120)) return;
        this.tone('triangle', 460, 880, 0.09, 0.11);
        this.tone('triangle', 740, 360, 0.13, 0.09, 0.08);
        break;
      case 'fakeDoor':
        if (!this.canPlay('fdoor', 120)) return;
        this.tone('sawtooth', 340, 120, 0.18, 0.1);
        this.noise(0.12, 0.08, 'bandpass', 1200);
        break;
      case 'key':
        if (!this.canPlay('key', 60)) return;
        this.tone('triangle', 660, 880, 0.11, 0.12);
        this.tone('triangle', 990, 1320, 0.16, 0.11, 0.065);
        if (ev.unlocked) {
          this.tone('sine', 1568, 1568, 0.22, 0.09, 0.13);
        }
        break;
      case 'portal':
        if (!this.canPlay('portal', 110)) return;
        this.tone('sine', 300, 920, 0.16, 0.11);
        this.tone('triangle', 620, 260, 0.14, 0.06, 0.04);
        break;
      case 'gravity':
        if (!this.canPlay('grav', 100)) return;
        if (ev.dir === -1) this.tone('sine', 240, 720, 0.18, 0.12);
        else this.tone('sine', 720, 240, 0.18, 0.12);
        break;
      case 'reverse':
        if (!this.canPlay('rev', 110)) return;
        this.tone('square', ev.reversed ? 440 : 330, ev.reversed ? 310 : 520, 0.09, 0.055);
        this.tone('square', ev.reversed ? 580 : 440, ev.reversed ? 410 : 660, 0.1, 0.05, 0.07);
        break;
      case 'flameOn':
        if (!this.canPlay('flame', 220)) return;
        this.noise(0.16, 0.04, 'bandpass', 620, 0.9);
        break;
      case 'cannon':
        if (!this.canPlay('cannon', 180)) return;
        this.tone('sine', 190, 62, 0.11, 0.075);
        this.noise(0.07, 0.045, 'lowpass', 950);
        break;
      case 'bulletHit':
        if (!this.canPlay('bhit', 140)) return;
        this.noise(0.04, 0.025, 'bandpass', 1400);
        break;
      case 'death':
        if (!this.canPlay('death', 120)) return;
        this.tone('sawtooth', 260, 58, 0.22, 0.14);
        this.tone('square', 150, 46, 0.18, 0.08, 0.02);
        this.noise(0.16, 0.12, 'bandpass', 900, 0.9);
        break;
      case 'win': {
        if (!this.canPlay('win', 180)) return;
        const semi = ((levelId - 1) % 10) * 0.4;
        const mult = Math.pow(2, semi / 12);
        this.tone('triangle', 440 * mult, 440 * mult, 0.11, 0.11, 0);
        this.tone('triangle', 554.37 * mult, 554.37 * mult, 0.11, 0.11, 0.06);
        this.tone('triangle', 659.25 * mult, 659.25 * mult, 0.22, 0.13, 0.12);
        break;
      }
    }
  }
}
