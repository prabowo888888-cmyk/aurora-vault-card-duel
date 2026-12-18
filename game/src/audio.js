// Tiny WebAudio synth: no audio files, everything is oscillators + noise.
let ctx = null;
export let muted = false;
export function toggleMute() { muted = !muted; return muted; }

function ensure() {
  if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; } }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}
function tone(freq, dur, type = 'sine', vol = 0.12, slideTo = null, delay = 0) {
  if (muted || !ensure()) return;
  const t = ctx.currentTime + delay;
  const osc = ctx.createOscillator(), gain = ctx.createGain();
  osc.type = type; osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  gain.gain.setValueAtTime(vol, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
  osc.connect(gain).connect(ctx.destination);
  osc.start(t); osc.stop(t + dur + 0.02);
}
export const sfx = {
  deal()  { tone(520, 0.08, 'triangle', 0.06, 760); },
  play()  { tone(330, 0.12, 'triangle', 0.12, 520); tone(660, 0.1, 'sine', 0.07, null, 0.05); },
  select(){ tone(880, 0.05, 'sine', 0.05); },
  clash() { tone(140, 0.22, 'sawtooth', 0.1, 60); tone(90, 0.3, 'square', 0.06, 45, 0.03); },
  hurt()  { tone(220, 0.25, 'sawtooth', 0.09, 110); },
  heal()  { tone(523, 0.15, 'sine', 0.08); tone(784, 0.2, 'sine', 0.08, null, 0.1); },
  win()   { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.35, 'triangle', 0.12, null, i * 0.14)); },
  lose()  { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.4, 'triangle', 0.11, null, i * 0.17)); },
};
