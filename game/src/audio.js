// Sound effects, synthesized with WebAudio — no audio files.
//
// Three short cues carry the game's feedback: a bright two-note chime for a
// find (rising with the combo), a low thud for a wrong tap, and a small
// arpeggio for clearing a level. The context is created lazily on the
// first user gesture so browsers never block it, and M toggles mute.

let ctx = null;
let muted = false;

export function setMuted(value) {
  muted = !!value;
}

export function isMuted() {
  return muted;
}

function ensureCtx() {
  if (ctx) return ctx;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  return ctx;
}

function tone(freq, start, dur, type = 'sine', gain = 0.16) {
  const ac = ensureCtx();
  if (!ac || muted) return;
  const t0 = ac.currentTime + start;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

export function playFound(combo = 0) {
  const base = 660 + Math.min(combo, 6) * 40;
  tone(base, 0, 0.12, 'sine', 0.18);
  tone(base * 1.5, 0.07, 0.16, 'sine', 0.15);
}

export function playWrong() {
  tone(150, 0, 0.18, 'triangle', 0.2);
  tone(110, 0.05, 0.2, 'triangle', 0.14);
}

export function playHint() {
  tone(880, 0, 0.1, 'sine', 0.12);
  tone(1174, 0.08, 0.14, 'sine', 0.1);
}

export function playClear() {
  [523, 659, 784, 1046].forEach((f, i) => tone(f, i * 0.09, 0.22, 'sine', 0.16));
}

export function playTick() {
  tone(990, 0, 0.05, 'square', 0.05);
}
