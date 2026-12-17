/* ==================== fx ==================== */
function smoke(x, y, d) {
  fx.push({k: 'smoke', x, y, vx: rand(-8, 8), vy: rand(-14, -4), life: 0, max: rand(0.7, 1.3), r: rand(2, 3.5), d});
}
function spark(x, y, n) {
  for (let i = 0; i < n; i++)
    fx.push({k: 'spark', x, y, vx: rand(-70, 70), vy: rand(-70, 70), life: 0, max: rand(0.2, 0.45)});
}
function ftxt(x, y, txt, col) {
  fx.push({k: 'text', x, y, vy: -16, life: 0, max: 1.8, txt, col});
}
function updateFx(dt) {
  for (let i = fx.length - 1; i >= 0; i--) {
    const f = fx[i];
    f.life += dt;
    if (f.life >= f.max) {
      fx.splice(i, 1);
      continue;
    }
    f.x += (f.vx || 0) * dt;
    f.y += f.vy * dt;
  }
}
