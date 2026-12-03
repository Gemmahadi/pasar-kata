// Pasar Kata — sound. All sounds are WebAudio beeps synthesised in code.
// No audio files, no network. AudioContext is created lazily on the first
// user gesture so browsers allow it.

let ctx = null;
let muted = false;

export function setMuted(m) { muted = m; }
export function isMuted() { return muted; }

function ac() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === "suspended") ctx.resume();
  return ctx;
}

function tone(freq, startAt, dur, type = "sine", vol = 0.12) {
  if (muted) return;
  const c = ac();
  if (!c) return;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.value = freq;
  g.gain.setValueAtTime(0.0001, c.currentTime + startAt);
  g.gain.exponentialRampToValueAtTime(vol, c.currentTime + startAt + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + startAt + dur);
  o.connect(g).connect(c.destination);
  o.start(c.currentTime + startAt);
  o.stop(c.currentTime + startAt + dur + 0.05);
}

export function sfxCorrect() {
  tone(523.25, 0, 0.12); // C5
  tone(783.99, 0.09, 0.16); // G5
}

export function sfxWrong() {
  tone(196, 0, 0.18, "square", 0.08);
  tone(155.56, 0.12, 0.22, "square", 0.08);
}

export function sfxTick() { tone(880, 0, 0.05, "sine", 0.05); }

export function sfxBoss() {
  tone(392, 0, 0.14, "triangle", 0.14);
  tone(523.25, 0.13, 0.14, "triangle", 0.14);
  tone(659.25, 0.26, 0.22, "triangle", 0.14);
}

export function sfxWin() {
  [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, i * 0.13, 0.2));
}

export function sfxLose() {
  [392, 329.63, 261.63, 196].forEach((f, i) => tone(f, i * 0.16, 0.2, "triangle", 0.1));
}

export function sfxRush() {
  tone(659.25, 0, 0.1, "square", 0.07);
  tone(987.77, 0.08, 0.14, "square", 0.07);
}
