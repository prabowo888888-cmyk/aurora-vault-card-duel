// Particles, floating combat numbers and simple tweens for card motion.
export const particles = [];
export const floaters = [];
export const tweens = [];

export function burst(x, y, color, count = 26, speed = 260) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2, v = speed * (0.3 + Math.random() * 0.7);
    particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60,
      life: 0, max: 0.7 + Math.random() * 0.6, color, r: 2 + Math.random() * 4 });
  }
}
export function floatText(x, y, text, color = '#ffd166', size = 44) {
  floaters.push({ x, y, text, color, size, life: 0, max: 1.6 });
}
export function tween(obj, to, dur = 0.45, onDone = null) {
  tweens.push({ obj, from: { ...obj }, to, t: 0, dur, onDone });
}
export function updateEffects(dt) {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i]; p.life += dt;
    p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 320 * dt;
    if (p.life > p.max) particles.splice(i, 1);
  }
  for (let i = floaters.length - 1; i >= 0; i--) {
    const f = floaters[i]; f.life += dt; f.y -= 42 * dt;
    if (f.life > f.max) floaters.splice(i, 1);
  }
  for (let i = tweens.length - 1; i >= 0; i--) {
    const tw = tweens[i]; tw.t += dt;
    const k = Math.min(1, tw.t / tw.dur), e = 1 - Math.pow(1 - k, 3);
    for (const key of Object.keys(tw.to)) tw.obj[key] = tw.from[key] + (tw.to[key] - tw.from[key]) * e;
    if (k >= 1) { tweens.splice(i, 1); tw.onDone && tw.onDone(); }
  }
}
export function drawEffects(ctx) {
  for (const p of particles) {
    ctx.globalAlpha = Math.max(0, 1 - p.life / p.max);
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (const f of floaters) {
    ctx.globalAlpha = Math.max(0, 1 - f.life / f.max);
    ctx.font = `900 ${f.size}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.lineWidth = 6; ctx.strokeStyle = 'rgba(5,8,22,0.85)';
    ctx.strokeText(f.text, f.x, f.y);
    ctx.fillStyle = f.color; ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;
}
