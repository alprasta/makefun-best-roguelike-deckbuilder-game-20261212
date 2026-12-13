// Synthesised sound: boiler hiss, card swishes, a distant whistle.
// No audio files, no network. Starts on first user gesture.
let ctx = null;
let muted = false;
export function toggleMute() { muted = !muted; return muted; }
export function isMuted() { return muted; }
function ac() {
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; }
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}
function tone(freq, dur, type = 'sine', gain = 0.08, slide = 0) {
  if (muted) return;
  const a = ac(); if (!a) return;
  const o = a.createOscillator(); const g = a.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, a.currentTime);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), a.currentTime + dur);
  g.gain.setValueAtTime(gain, a.currentTime);
  g.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + dur);
  o.connect(g).connect(a.destination); o.start(); o.stop(a.currentTime + dur);
}
function noise(dur, gain = 0.05, freq = 1200) {
  if (muted) return;
  const a = ac(); if (!a) return;
  const buf = a.createBuffer(1, a.sampleRate * dur, a.sampleRate);
  const ch = buf.getChannelData(0);
  for (let i = 0; i < ch.length; i++) ch[i] = (Math.random() * 2 - 1) * (1 - i / ch.length);
  const src = a.createBufferSource(); src.buffer = buf;
  const f = a.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq;
  const g = a.createGain(); g.gain.value = gain;
  src.connect(f).connect(g).connect(a.destination); src.start();
}
export const sfx = {
  card: () => noise(0.12, 0.06, 2400),
  hit: () => { tone(140, 0.18, 'triangle', 0.12, -80); noise(0.1, 0.05, 700); },
  block: () => tone(320, 0.14, 'square', 0.04, -60),
  hurt: () => tone(90, 0.3, 'sawtooth', 0.08, -40),
  gold: () => { tone(1320, 0.12, 'sine', 0.05); setTimeout(() => tone(1760, 0.16, 'sine', 0.05), 70); },
  whistle: () => { tone(740, 0.7, 'sine', 0.05, 60); tone(988, 0.7, 'sine', 0.035, 40); },
  turn: () => noise(0.25, 0.03, 400),
  win: () => [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.4, 'triangle', 0.07), i * 140)),
  lose: () => [392, 330, 262, 196].forEach((f, i) => setTimeout(() => tone(f, 0.5, 'triangle', 0.07), i * 180)),
};
