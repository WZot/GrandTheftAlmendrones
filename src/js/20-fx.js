/* ==================== fx ==================== */
// Short-lived visual effects (smoke, sparks, floating text) kept in the global fx array.
// Particles are plain objects {k, x, y, vx, vy, life, max}; life and max are in seconds.
// Called from: 15-player.js, 14-ai-cars.js, 17-accidents.js (spawn), 31-update.js (updateFx), 32-render.js (drawing).
/**
 * Adds a smoke puff particle that drifts up.
 * @param {number} x - world x
 * @param {number} y - world y
 * @param {boolean} d - dark smoke (flag stored on the particle as d; the renderer decides how it looks)
 * Uses/changes: fx
 */
function smoke(x, y, d) {
  fx.push({k: 'smoke', x, y, vx: rand(-8, 8), vy: rand(-14, -4), life: 0, max: rand(0.7, 1.3), r: rand(2, 3.5), d});
}
/**
 * Adds n short-lived spark particles flying in random directions.
 * @param {number} x - world x
 * @param {number} y - world y
 * @param {number} n - number of sparks
 * Uses/changes: fx
 */
function spark(x, y, n) {
  for (let i = 0; i < n; i++)
    fx.push({k: 'spark', x, y, vx: rand(-70, 70), vy: rand(-70, 70), life: 0, max: rand(0.2, 0.45)});
}
/**
 * Adds floating text that rises for 1.8 s (money gained, shouts).
 * @param {number} x - world x
 * @param {number} y - world y
 * @param {string} txt - text to show
 * @param {string} col - CSS colour
 * Uses/changes: fx
 */
function ftxt(x, y, txt, col) {
  fx.push({k: 'text', x, y, vy: -16, life: 0, max: 1.8, txt, col});
}
/**
 * Advances all particles by dt (position by velocity) and removes expired ones.
 * @param {number} dt - frame time in seconds
 * Uses/changes: fx
 */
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
