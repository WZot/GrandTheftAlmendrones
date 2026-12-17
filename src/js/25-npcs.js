/* ==================== NPCs ==================== */
function npcLabel(n) {
  return n.type === 'giver' ? (S.done[n.mid] ? n.name + ' (done)' : n.name + ': ' + MD[n.mid].title) : n.name;
}

function gatherInteractables() {
  const a = [];
  for (const n of NPCS) a.push({x: n.x, y: n.y, r: 40, label: npcLabel(n), ref: n});
  for (const p of S.mpts) if (!p.hidden) a.push({x: p.x, y: p.y, r: p.r, label: p.label, ref: p});
  PROPS.forEach(p =>
    a.push({
      x: p.x,
      y: p.y,
      r: 38,
      label: S.props[p.id] ? _t('{0} (yours)', p.n) : _t('{0} — for sale ${1}', p.n, p.price),
      ref: {fn: () => propMenu(p)}
    })
  );
  mamaList().forEach(m => a.push(m));
  return a;
}
function interact(ref) {
  if (ref.mama) {
    mamaMenu(ref);
    return;
  }
  if (ref.type) npcTalk(ref);
  else if (ref.fn) ref.fn();
}
function npcTalk(n) {
  if (n.type === 'giver') {
    const def = MD[n.mid];
    if (S.done[n.mid]) {
      showTalk(n.name, _t('"¡Gracias otra vez, compadre! Siempre te debo una."'), [{label: 'De nada'}]);
      return;
    }
    if (S.mission) {
      showTalk(n.name, _t('"Ya tienes una misión en curso: <b>{0}</b>. Termínala primero."', MD[S.mission.id].title), [
        {label: 'OK'}
      ]);
      return;
    }
    showTalk(
      n.name + ' — ' + def.title,
      '"' +
        def.es +
        '"' +
        (LANG === 'es' ? '' : '<br><br><i>' + def.en + '</i>') +
        '<br>Reward: <b style="color:var(--yel)">$' +
        def.rew +
        '+</b>',
      [
        {label: 'Accept mission', fn: () => startMission(n.mid)},
        {label: 'Not now', pink: 1}
      ]
    );
  } else if (n.type === 'coffee')
    showTalk(
      _t('Doña Lourdes'),
      _t(
        '"¡Cafecito calentico, mi vida! Tres pesos y te quito el sueño."<br><i>(Coffee: +25% engine power for 45 s.)</i>'
      ),
      [
        {
          label: 'Buy cafecito $3',
          dis: S.money < 3,
          fn: () => {
            S.money -= 3;
            S.buff = 45;
            sfxCash();
            toast(_t('☕ ¡Cafecito! +25% power for 45 s'), 'good');
          }
        },
        {label: 'No, gracias', pink: 1}
      ]
    );
  else if (n.type === 'domino') {
    const bet = 20;
    showTalk(
      _t('Veteranos del dominó'),
      _t(
        '"¡Tranca! Siéntate, muchacho, que te enseñamos cómo se juega." (They never stop playing.)<br>Bet ${0} on a hand?',
        bet
      ),
      [
        {
          label: _t('Play a hand (${0})', bet),
          dis: S.money < bet,
          fn: () => {
            if (Math.random() < 0.45) {
              S.money += bet;
              toast(_t('¡Capicúa! You won ${0}.', bet), 'good');
              sfxCash();
            } else {
              S.money -= bet;
              toast(_t('"¡Doble nueve y se acabó!" You lost ${0}.', bet), 'warn');
            }
          }
        },
        {label: 'Just listen', pink: 1}
      ]
    );
  } else if (n.type === 'fixer')
    showTalk(
      _t('El que arregla todo'),
      _t('"¿Un refrigerador? ¿Un almendrón? ¿Un televisor? Dime qué se rompió y lo arreglo con alambre."'),
      [
        {
          label: 'Patch the engine $25',
          dis: S.money < 25 || me.brk < 3,
          fn: () => {
            S.money -= 25;
            me.brk = 0;
            toast(_t('Engine fixed with wire and prayers.'), 'good');
          }
        },
        {
          label: 'Duct tape $15',
          dis: S.money < 15 || me.tape >= 6,
          fn: () => {
            S.money -= 15;
            me.tape++;
          }
        },
        {label: 'Leave', pink: 1}
      ]
    );
  else if (n.type === 'gossip') gossip(n);
  else if (n.type === 'florist') floristMenu(n);
  else if (n.type === 'realtor') realtorMenu();
  else if (n.type === 'tailor') boutique();
}
function gossip(n) {
  const M = S.mission;
  let msg,
    wp = null,
    label = '';
  if (M && M.id === 'wifi') {
    const w = M.d.spots[M.d.live];
    msg = '"¿El Wi-Fi? Ahora mismo funciona por allá…" (live hotspot marked)';
    wp = w;
    label = 'Live Wi-Fi';
  } else if (M && M.id === 'gas' && S.mpts.length) {
    let b = S.mpts[0];
    S.mpts.forEach(p => {
      if (p.price < b.price) b = p;
    });
    msg = _t('"El más barato vende a ${0}, por allá." (marked)', b.price);
    wp = b;
    label = 'Cheapest gas';
  } else if (M && M.id === 'chicken' && S.mpts[0]) {
    msg = _t('"¿Fifí? Pregunta con {0}." (marked)', S.mpts[0].label);
    wp = S.mpts[0];
    label = 'Chicken clue';
  } else if (cps.length) {
    const c = cps[0];
    msg = _t('"Hay un control en {0}. No pases por ahí sin permiso."', c.name);
    wp = c;
    label = 'Checkpoint';
  } else {
    let t = null;
    paradas.forEach(p =>
      p.q.forEach(q => {
        if (q.tour && !t) t = q;
      })
    );
    if (t) {
      msg = _t('"Una turista con dinero espera en {0}."', t.home.name);
      wp = t;
      label = _t('Tourist fare');
    } else
      msg = pick([
        '"Dicen que el Lada gris del fondo es policía. Ojo."',
        '"Yaneisy y su prima no se hablan desde el carnaval."',
        '"A Doña Marta se le perdió la gallina, y yo sé dónde está… pero no te lo digo gratis."',
        '"El primo de Chicho vende guayaberas a buen precio."',
        '"Hoy hay fiesta en el barrio esta noche. Todo el mundo va."'
      ]);
  }
  showTalk(
    _t('El vecino que lo sabe todo'),
    _t('{0}<br><i>(Information costs $5. The neighbour knows everything about everyone.)</i>', msg),
    [
      {
        label: 'Listen ($5)',
        dis: S.money < 5,
        fn: () => {
          S.money -= 5;
          if (wp) addWp(wp.x, wp.y, label);
        }
      },
      {label: 'No thanks', pink: 1}
    ]
  );
}
