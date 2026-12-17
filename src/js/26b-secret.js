// The hidden spot: a weathered sign and a buried tin in a far corner of the Bosque de la Habana. It is not on the map; the
// gossip of Radio Macuto (21a-radio.js) hints at it. Reading the sign gives a one-time reward (S.achv.secret).
// Uses: PARKS, palms, tiles, T, TS, idx, MW, ctx, CX, CY, VW, VH, S, showTalk, achieve, sfxCash, _t. Called from:
// 25-npcs.js (gatherInteractables), 32-render.js (drawSecret).
/* ==================== hidden spot ==================== */
// Cached position of the sign in world pixels ({x, y}), found on first use.
let secretPos = null;
/**
 * Finds where the sign stands: a grass tile in the forest park whose neighbours are all grass (no path or water) and that is
 * at least 24 px from every palm, as far into the north-east corner as possible. The map is the same every game, so is the spot.
 * @returns {{x:number,y:number}|null} World position, or null when the map has no forest park.
 * Uses/changes: secretPos (cache); reads PARKS, tiles, palms.
 */
function secretSpot() {
  if (secretPos) return secretPos;
  const pk = PARKS.find(p => p.kind === 'forest');
  if (!pk) return null;
  let best = null,
    bs = 1e9;
  for (let y = pk.y0 + 2; y <= pk.y1 - 2; y++)
    for (let x = pk.x0 + 2; x <= pk.x1 - 2; x++) {
      let ok = true;
      for (let dy = -2; dy <= 2 && ok; dy++)
        for (let dx = -2; dx <= 2; dx++) if (tiles[idx(x + dx, y + dy)] !== T.GRASS) ok = false;
      if (!ok) continue;
      const px = x * TS + TS / 2,
        py = y * TS + TS / 2;
      if (palms.some(p => Math.hypot(p.x - px, p.y - py) < 26)) continue;
      const sc = pk.x1 - x + (y - pk.y0);
      if (sc < bs) {
        bs = sc;
        best = {x: px, y: py};
      }
    }
  return (secretPos = best);
}
/**
 * The sign as an interactable for the E key (see gatherInteractables).
 * @returns {Array<{x:number,y:number,r:number,label:string,ref:object}>} One entry, or none when there is no spot.
 */
function secretInteractables() {
  const p = secretSpot();
  return p ? [{x: p.x, y: p.y, r: 34, label: _t('Read the weathered sign'), ref: {fn: readSecret}}] : [];
}
/**
 * Reads the sign: the first time it pays out a hidden reward and an achievement, later it only repeats the joke.
 * Uses/changes: S.money, S.achv.secret.
 */
function readSecret() {
  if (S.achv.secret) {
    showTalk(_t('Weathered sign'), _t('The sign still says it. The tin is empty. Nothing else here, explorer.'), [
      {label: 'Leave'}
    ]);
    return;
  }
  S.achv.secret = 1;
  S.money += 300;
  S.earned += 300;
  sfxCash();
  showTalk(
    _t('Weathered sign'),
    _t(
      '<b>"NO DEBERÍAS HABER ENCONTRADO ESTO."</b><br>Under the sign someone buried a biscuit tin. Inside: <b style="color:var(--yel)">${0}</b> in old pesos and dollars, and a note: <i>Thanks for playing. Greetings from a basement far to the north.</i>',
      300
    ),
    [{label: 'Pocket it'}]
  );
  achieve(_t('Secret found'), _t('You were not supposed to find this. +${0}', 300));
}
/**
 * Draws the sign, a small stone ring and a mound of fresh earth; a faint sparkle shows when the player is within 140 px and
 * the tin has not been found yet. Uses: ctx, CX, CY, VW, VH, S.anim, me.
 */
function drawSecret() {
  const p = secretSpot();
  if (!p) return;
  const sx = Math.round(p.x - CX),
    sy = Math.round(p.y - CY);
  if (sx < -20 || sx > VW + 20 || sy < -20 || sy > VH + 20) return;
  const found = S.achv && S.achv.secret;
  ctx.fillStyle = '#7a7a72';
  [
    [-7, -3],
    [-6, 2],
    [-2, 5],
    [4, 4],
    [7, 0],
    [6, -4],
    [1, -6],
    [-4, -6]
  ].forEach(([dx, dy]) => ctx.fillRect(sx + dx, sy + dy, 2, 2));
  ctx.fillStyle = found ? '#5a4a30' : '#6b4a2a';
  ctx.fillRect(sx - 3, sy + 1, 6, 3);
  ctx.fillStyle = '#8a6a42';
  ctx.fillRect(sx - 3, sy + 1, 6, 1);
  ctx.fillStyle = '#4a3320';
  ctx.fillRect(sx - 1, sy - 7, 2, 8);
  ctx.fillStyle = '#c9a56a';
  ctx.fillRect(sx - 5, sy - 11, 10, 6);
  ctx.fillStyle = '#8a6a42';
  ctx.fillRect(sx - 5, sy - 6, 10, 1);
  ctx.fillStyle = '#c4362d';
  ctx.fillRect(sx - 1, sy - 10, 2, 3);
  ctx.fillRect(sx - 1, sy - 6 - 0, 2, 1);
  if (!found && Math.hypot(me.x - p.x, me.y - p.y) < 140 && Math.floor(S.anim * 3) % 2) {
    ctx.fillStyle = '#fff6b0';
    ctx.fillRect(sx + 1, sy + 2, 1, 1);
    ctx.fillRect(sx - 2, sy, 1, 1);
  }
}
