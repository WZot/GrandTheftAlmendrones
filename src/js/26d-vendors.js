// Street vendors on the sidewalks: the peanut seller (a tip about a waiting fare), the guarapo (sugar cane juice) press, the cigar
// roller (a cigar makes the next bribe half price) and the newspaper boy (see 26e-paper.js). Spawned in 09-spots.js.
// Called by: npcTalk (25-npcs.js) and drawNPCs (26-animals.js) for the types in VENDOR_TYPES.
// Depends on: NPCS, paradas, S, me, showTalk, toast, sfxCash, addWp, LANG.

// The NPC types handled here.
const VENDOR_TYPES = ['peanuts', 'guarapo', 'cigar', 'paper'];
/**
 * Picks the Spanish or the English text.
 * @param {string} es Spanish. @param {string} en English. @returns {string}
 */
function VL(es, en) {
  return LANG === 'es' ? es : en;
}
/**
 * A vendor's line: the Spanish quote and, in English, a translation under it.
 * @param {string} es Spanish quote. @param {string} en English translation. @returns {string} HTML.
 */
function VQ(es, en) {
  return '"' + es + '"' + (LANG === 'es' ? '' : '<br><i>(' + en + ')</i>');
}
/**
 * Opens the dialog of a vendor NPC.
 * @param {object} n An NPCS entry. @returns {boolean} True if n is a vendor (the dialog is open).
 * Uses/changes: S.money, S.treat, S.cigar, me.brk, S.wps (through addWp); opens the newspaper through paperTalk.
 */
function vendorTalk(n) {
  const no = {label: VL('No, gracias', 'No, thanks'), pink: 1};
  if (n.type === 'peanuts') {
    showTalk(
      VL('El manisero', 'The peanut seller'),
      VQ(
        '¡Maní, maní tostado, calentico! Un peso el cucurucho… y de regalo te cuento dónde hay gente esperando carro.',
        'Hot roasted peanuts, one peso a cone, and I will tell you where somebody is waiting for a ride.'
      ),
      [
        {
          label: VL('Comprar maní $1', 'Buy peanuts $1'),
          dis: S.money < 1,
          fn: () => {
            const w = paradas
              .filter(p => p.q.length && Math.hypot(p.x - me.x, p.y - me.y) > 120)
              .sort((a, b) => Math.hypot(a.x - me.x, a.y - me.y) - Math.hypot(b.x - me.x, b.y - me.y))[0];
            S.money -= 1;
            sfxCash();
            if (w) {
              addWp(w.x, w.y, VL('Chisme: pasajero', 'Tip: fare'));
              toast(VL('🥜 ¡Maní! El chisme está en el mapa.', '🥜 Peanuts! The tip is on your map.'), 'good');
            } else toast(VL('🥜 Maní rico. Hoy nadie espera carro.', '🥜 Tasty. Nobody is waiting for a ride today.'), 'warn');
          }
        },
        no
      ]
    );
  } else if (n.type === 'guarapo') {
    showTalk(
      VL('El guarapero', 'The guarapo man'),
      VQ(
        'Guarapo fresquecito, mi hermano, recién salido de la prensa. Dos pesos y se te quita el calor del motor y del alma.',
        'Fresh sugar cane juice straight from the press. Two pesos and the heat leaves the engine and the soul.'
      ),
      [
        {
          label: VL('Comprar guarapo $2', 'Buy guarapo $2'),
          dis: S.money < 2,
          fn: () => {
            S.money -= 2;
            me.brk = Math.max(0, me.brk - 8);
            S.treat = Math.max(S.treat || 0, 30);
            sfxCash();
            toast(
              VL(
                '🧃 ¡Guarapo! Motor 8% menos gastado y propinas +10% por 30 s.',
                '🧃 Guarapo! 8% less engine wear and tips +10% for 30 s.'
              ),
              'good'
            );
          }
        },
        no
      ]
    );
  } else if (n.type === 'cigar') {
    showTalk(
      VL('El tabaquero', 'The cigar roller'),
      VQ(
        'Tabaco torcido a mano, hoja de Vuelta Abajo. A un inspector con un buen tabaco se le olvidan las multas, compay.',
        'Hand-rolled cigars. An inspector with a good cigar forgets about fines.'
      ) +
        (S.cigar
          ? '<br><i>' + VL('(Ya llevas un tabaco para la próxima parada.)', '(You are already carrying one for the next stop.)') + '</i>'
          : '<br><i>' + VL('(Un tabaco: el próximo soborno cuesta la mitad.)', '(A cigar: the next bribe costs half.)') + '</i>'),
      [
        {
          label: VL('Comprar un tabaco $8', 'Buy a cigar $8'),
          dis: S.money < 8 || !!S.cigar,
          fn: () => {
            S.money -= 8;
            S.cigar = 1;
            sfxCash();
            toast(VL('🚬 Guardas el tabaco para la próxima parada.', '🚬 You keep the cigar for the next stop.'), 'good');
          }
        },
        no
      ]
    );
  } else if (n.type === 'paper') paperTalk(n);
  else return false;
  return true;
}
/**
 * Draws a vendor's stall and the vendor next to it.
 * @param {object} n NPC. @param {function} R Rect drawer relative to the stall (x, y, w, h, colour). @param {number} sx Screen x. @param {number} sy Screen y.
 * @returns {boolean} True if n is a vendor and was drawn.
 */
function drawVendor(n, R, sx, sy) {
  if (n.type === 'peanuts') {
    // a cart with a steaming drum of peanuts and paper cones
    R(-8, 0, 15, 5, '#8a5a3a');
    R(-8, 0, 15, 1, '#b88a5a');
    R(-6, -3, 6, 3, '#c98a3a');
    R(-5, -3, 4, 1, '#e8b860');
    for (let k = 0; k < 3; k++) R(2 + k * 2, -4, 2, 4, '#f4f0e0');
    R(-4, -6 - Math.round(Math.abs(Math.sin(S.anim * 2))), 1, 3, 'rgba(255,255,255,.5)');
    R(-8, 5, 3, 2, '#222');
    R(4, 5, 3, 2, '#222');
    drawPerson(sx + 12, sy, n.col, '#2a1b2d');
  } else if (n.type === 'guarapo') {
    // a sugar cane press with a crank, green canes and a jug
    R(-8, -4, 3, 10, '#5a4a32');
    R(-2, -4, 3, 10, '#5a4a32');
    R(-8, -5, 9, 2, '#8a8a90');
    R(-7, -12, 1, 8, '#7bb34a');
    R(-5, -13, 1, 9, '#6aa03a');
    R(-3, -11, 1, 7, '#8bc35a');
    R(2, 0, 5, 6, '#e8f0c0');
    R(2, 0, 5, 1, '#fff');
    R(5, -3, 1, 3 + Math.round(Math.sin(S.anim * 5) * 1), '#8a8a90');
    drawPerson(sx + 12, sy, n.col, '#3a3a2a');
  } else if (n.type === 'cigar') {
    // a man on a stool at a small table, rolling a cigar; a thin curl of smoke
    R(-7, -1, 14, 2, '#6b3f22');
    R(-6, 1, 2, 5, '#4a2a16');
    R(4, 1, 2, 5, '#4a2a16');
    R(-5, -3, 8, 2, '#a8743a');
    R(-5, -3, 2, 1, '#d9b070');
    R(3, -2, 3, 1, '#4a2a16');
    R(5, -6 - Math.round(Math.abs(Math.sin(S.anim * 1.5))), 1, 3, 'rgba(230,230,230,.5)');
    drawPerson(sx - 11, sy - 2, n.col, '#d8d8d8');
  } else if (n.type === 'paper') {
    // a newspaper boy with a stack of papers on a crate and a bag
    R(-8, 0, 12, 6, '#7a5a38');
    R(-8, 0, 12, 1, '#a07a4a');
    R(-7, -3, 10, 3, '#efe6cf');
    R(-7, -3, 10, 1, '#fff8e8');
    R(-5, -2, 4, 1, '#555');
    R(0, -2, 2, 1, '#555');
    R(8, -6, 2, 8, '#6b4a2a');
    R(6, -9, 6, 4, '#c8223a');
    R(7, -8, 4, 1, '#fff');
    drawPerson(sx + 14, sy, n.col, '#2a1b2d');
  } else return false;
  return true;
}
