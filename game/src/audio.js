// Tiny synthesized sound effects with WebAudio — no audio files, so the game
// stays fully offline. Every sound is a few oscillator notes shaped by an
// envelope. Browsers require a user gesture first, so the context is created
// lazily on the first click or key press.

let context = null;
let enabled = true;

function ensureContext() {
  if (!context) {
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return null;
    context = new AudioCtor();
  }
  if (context.state === "suspended") context.resume();
  return context;
}

function tone(freq, start, length, type = "sine", volume = 0.16) {
  const ctx = ensureContext();
  if (!ctx || !enabled) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  const t0 = ctx.currentTime + start;
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  gain.gain.setValueAtTime(0, t0);
  gain.gain.linearRampToValueAtTime(volume, t0 + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + length);
  osc.connect(gain).connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + length + 0.05);
}

export function setSoundEnabled(value) {
  enabled = value;
  if (value) ensureContext();
}

export function isSoundEnabled() {
  return enabled;
}

export function playFound(combo = 1) {
  const base = 660 + Math.min(combo, 6) * 60;
  tone(base, 0, 0.16, "triangle", 0.2);
  tone(base * 1.5, 0.07, 0.22, "triangle", 0.18);
  tone(base * 2, 0.14, 0.26, "sine", 0.12);
}

export function playWrong() {
  tone(196, 0, 0.22, "sawtooth", 0.07);
  tone(147, 0.08, 0.28, "sawtooth", 0.06);
}

export function playHint() {
  tone(880, 0, 0.14, "sine", 0.14);
  tone(1175, 0.1, 0.2, "sine", 0.12);
}

export function playTick() {
  tone(1046, 0, 0.06, "square", 0.035);
}

export function playWin() {
  [523, 659, 784, 1046, 1318].forEach((freq, i) => {
    tone(freq, i * 0.11, 0.34, "triangle", 0.18);
  });
}

export function playLose() {
  [392, 330, 262, 196].forEach((freq, i) => {
    tone(freq, i * 0.16, 0.34, "triangle", 0.14);
  });
}
