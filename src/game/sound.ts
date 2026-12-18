import { startMusic } from './music';

// Short synthesized effects. One cue per squad keeps the volume independent
// of the size of the formation, even when 72 robots fire together.
class Sound {
  private ctx?: AudioContext;
  private output?: GainNode;
  private noise?: AudioBuffer;
  private nextClick = 0;
  muted = false;
  musicMuted = false;
  private stopMusic?: () => void;

  constructor() {
    try {
      this.muted = localStorage.getItem('baza-x-muted') === '1';
      this.musicMuted = localStorage.getItem('baza-x-music-muted') === '1';
    } catch { /* Private browsing */ }
  }

  // Called from a user gesture, never on page load.
  resume() {
    if ((this.muted && this.musicMuted) || !window.AudioContext) return;
    if (!this.ctx) {
      try { this.ctx = new AudioContext(); } catch { return; }
      const ctx = this.ctx;
      this.output = ctx.createGain();
      this.output.gain.value = this.muted ? 0 : 0.55;
      this.output.connect(ctx.destination);
      this.noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const samples = this.noise.getChannelData(0);
      for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
    }
    if (!this.musicMuted && !this.stopMusic) this.stopMusic = startMusic(this.ctx);
    if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
  }

  pause() { this.ctx?.suspend().catch(() => {}); }

  endMusic() {
    this.stopMusic?.();
    this.stopMusic = undefined;
  }

  toggleMusic() {
    this.musicMuted = !this.musicMuted;
    try { localStorage.setItem('baza-x-music-muted', this.musicMuted ? '1' : '0'); } catch { /* Session only */ }
    if (this.musicMuted) this.endMusic();
    else this.resume();
  }

  reset() {
    this.endMusic();
    // Drop suspended or scheduled sounds when leaving a run.
    this.output?.disconnect();
    this.ctx?.close().catch(() => {});
    this.ctx = undefined;
    this.noise = undefined;
    this.output = undefined;
    this.nextClick = 0;
  }

  toggle() {
    this.muted = !this.muted;
    try { localStorage.setItem('baza-x-muted', this.muted ? '1' : '0'); } catch { /* Session only */ }
    if (this.output && this.ctx) this.output.gain.setTargetAtTime(this.muted ? 0 : 0.55, this.ctx.currentTime, 0.01);
    if (!this.muted) {
      this.resume();
      this.confirm();
    }
  }

  private play(type: 'sine' | 'triangle' | 'noise', from: number, to: number,
    duration: number, volume: number, delay = 0, attack = 0.008) {
    const ctx = this.ctx;
    if (this.muted || !ctx || !this.output) return;
    const start = ctx.currentTime + delay;
    const end = start + duration;
    const level = ctx.createGain();
    level.gain.setValueAtTime(0, start);
    level.gain.linearRampToValueAtTime(volume, start + attack);
    level.gain.exponentialRampToValueAtTime(0.0001, end);
    level.connect(this.output);

    let source: AudioScheduledSourceNode;
    let pitch: AudioParam;
    if (type === 'noise') {
      const hiss = ctx.createBufferSource();
      hiss.buffer = this.noise!;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.Q.value = 0.85;
      hiss.connect(filter).connect(level);
      pitch = filter.frequency;
      source = hiss;
    } else {
      const osc = ctx.createOscillator();
      osc.type = type;
      osc.connect(level);
      pitch = osc.frequency;
      source = osc;
    }
    pitch.setValueAtTime(from, start);
    pitch.exponentialRampToValueAtTime(to, end);
    source.start(start);
    source.stop(end);
  }

  wave() {
    this.play('sine', 310, 540, 0.23, 0.13);
    this.play('sine', 620, 490, 0.24, 0.11, 0.12);
  }

  select(count: number, surplus: boolean) {
    if (!this.ctx || this.ctx.currentTime < this.nextClick) return;
    this.nextClick = this.ctx.currentTime + 0.055;
    const note = surplus ? 220 : 370 + Math.sqrt(count) * 41;
    this.play('triangle', note, note * 0.85, 0.105, 0.12);
  }

  confirm() {
    this.play('sine', 660, 660, 0.21, 0.17);
    this.play('sine', 990, 990, 0.24, 0.12, 0.075);
  }

  launch() {
    this.play('triangle', 115, 370, 0.64, 0.16, 0, 0.18);
    this.play('noise', 320, 2800, 0.86, 0.28, 0.1, 0.33);
  }

  fire() {
    this.play('triangle', 1180, 160, 0.23, 0.13);
    this.play('sine', 880, 120, 0.21, 0.12, 0.07);
    this.play('noise', 3400, 430, 0.16, 0.11);
  }

  impact() {
    this.play('sine', 220, 55, 0.35, 0.34);
    this.play('noise', 1900, 120, 0.42, 0.28);
    this.play('triangle', 390, 105, 0.19, 0.12, 0.045);
  }

  victory() {
    [523, 659, 784, 1047].forEach((hz, i) => this.play('sine', hz, hz, 0.36, 0.14, i * 0.085));
  }

  dive() {
    this.play('sine', 750, 120, 0.48, 0.14, 0, 0.13);
    this.play('noise', 1900, 270, 0.49, 0.18, 0, 0.23);
  }

  shield() {
    this.play('sine', 148, 48, 0.42, 0.33);
    this.play('noise', 950, 95, 0.44, 0.27);
    this.play('triangle', 320, 140, 0.33, 0.22);
    this.play('triangle', 180, 90, 0.36, 0.19, 0.14);
  }

  gameOver() {
    [392, 330, 262, 196].forEach((hz, i) => this.play('triangle', hz, hz, 0.54, 0.17, i * 0.165));
  }
}

export const sound = new Sound();
