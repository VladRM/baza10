// An original slow, sixteen-bar loop. Sustained open chords leave space for
// the short game cues. The upper voice answers itself on alternate bars.
const bars = [
  [38, 57, 64, 66, 76, 78], [38, 57, 62, 66, 81],
  [35, 54, 61, 62, 78, 76], [35, 57, 62, 66, 73],
  [31, 55, 59, 66, 71, 74], [31, 57, 59, 62, 76],
  [33, 52, 59, 62, 74, 71], [33, 57, 61, 64],
  [38, 54, 61, 64, 69, 76], [38, 57, 62, 66, 78],
  [30, 54, 57, 64, 81, 76], [30, 54, 61, 64, 73],
  [31, 55, 59, 62, 74, 78], [31, 55, 62, 69, 76],
  [33, 57, 59, 64, 71, 73], [33, 57, 62, 64, 69],
];
const beat = 60 / 72;

export function startMusic(ctx: AudioContext) {
  const bus = ctx.createGain();
  bus.gain.value = 0.18;
  bus.connect(ctx.destination);
  let next = ctx.currentTime + 0.05;
  let index = 0;

  function note(key: number, when: number, pan: number, bell = false) {
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    const stereo = ctx.createStereoPanner();
    stereo.pan.value = pan;
    osc.frequency.value = 440 * 2 ** ((key - 69) / 12);
    const end = when + (bell ? 2.8 : 6) * beat;
    env.gain.setValueAtTime(0, when);
    if (bell) {
      env.gain.linearRampToValueAtTime(0.073, when + 0.03);
      env.gain.exponentialRampToValueAtTime(0.0001, end);
    } else {
      env.gain.linearRampToValueAtTime(key < 48 ? 0.105 : 0.062, when + beat);
      env.gain.linearRampToValueAtTime(0.046, when + 3.5 * beat);
      env.gain.linearRampToValueAtTime(0, end);
    }
    osc.connect(env).connect(stereo).connect(bus);
    osc.start(when);
    osc.stop(end);
  }

  // Schedule against audio time so a slow render frame cannot shift a note.
  function schedule() {
    if (next < ctx.currentTime) next = ctx.currentTime + 0.05;
    while (next < ctx.currentTime + 1) {
      const [bass, ...voices] = bars[index];
      note(bass, next, 0);
      voices.slice(0, 3).forEach((key, i) => note(key, next + i * 0.09, (i - 1) * 0.42));
      voices.slice(3).forEach((key, i) => note(key, next + (1 + i * 1.5) * beat, i ? 0.32 : -0.25, true));
      index = (index + 1) % bars.length;
      next += 4 * beat;
    }
  }
  schedule();
  const timer = window.setInterval(schedule, 400);
  return () => {
    window.clearInterval(timer);
    bus.gain.setTargetAtTime(0, ctx.currentTime, 0.035);
  };
}
