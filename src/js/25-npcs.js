/* ==================== NPCs ==================== */
// Talking to NPCs and the list of things the player can use with E. NPCS is built in 09-spots.js; each NPC has a type
// (giver, coffee, domino, fixer, gossip, florist, realtor, tailor). Uses S, me, MD, showTalk. Called from 31-update.js
// (gatherInteractables) and 34-input.js (interact); calls startMission in 24-missions.js. Drawing is in 26-animals.js.
/* ==================== NPCs ==================== */
/**
 * Text shown for an NPC when the player is near: giver NPCs show their mission title, or '(done)' once completed.
 * @param {Object} n an NPCS entry.
 * @returns {string} the label.
 * Uses/changes: reads S.done, MD.
 */
function npcLabel(n) {
  return n.type === 'giver' ? (S.done[n.mid] ? n.name + ' (done)' : n.name + ': ' + MD[n.mid].title) : n.name;
}

/**
 * Collects everything the player can use with E this frame: NPCs, visible mission points, property props, and romance characters.
 * @returns {Object[]} entries {x, y, r (reach in pixels), label, ref}; interact(ref) runs the action.
 * Uses/changes: reads NPCS, S.mpts, PROPS, S.props, mamaList().
 */
function gatherInteractables() {
  const a = [];
  // Mission points come first: when one stands exactly on a character, the E key goes to the mission point.
  for (const p of S.mpts) if (!p.hidden) a.push({x: p.x, y: p.y, r: p.r, label: p.label, ref: p});
  for (const n of NPCS) a.push({x: n.x, y: n.y, r: 40, label: npcLabel(n), ref: n});
  PROPS.forEach(p =>
    a.push({
      x: p.x,
      y: p.y,
      r: 38,
      label: S.props[p.id] ? _t('{0} (yours)', p.n) : _t('{0} — for sale ${1}', p.n, p.price),
      ref: {fn: () => propMenu(p)}
    })
  );
  // the yard of an owned home: the home garage
  PROPS.forEach(p => {
    if (!p.bays || !S.props[p.id]) return;
    const y = propYard(p);
    a.push({x: y.x, y: y.y, r: 30, label: _t('{0}: garage', p.n), ref: {fn: () => homeGarage(p)}});
  });
  mamaList().forEach(m => a.push(m));
  secretInteractables().forEach(s => a.push(s));
  return a;
}
// How many smooth official rides earn the limousine.
const PALACE_JOBS = 3;
/**
 * The secretary of the Palacio de la Unidad, the hub for palace work. He offers up to PALACE_JOBS official rides (an official
 * waits at the gate: carry him without a crash or a hard slide), and after the last one the limousine goes to the garage car park.
 * He refuses while the player drives a stolen car, has no permit or has heat.
 * Uses/changes: S.favor, S.limoGiven, S.stash, paradas (the gate stop queue), me.pax.
 */
function palaceTalk(n) {
  const gate = paradas.find(p => p.name === 'Palacio de la Unidad');
  const waiting = (gate && gate.q.some(q => q.trait === 'vip')) || me.pax.some(p => p.trait === 'vip');
  const name = 'El Secretario';
  if (S.limoGiven) {
    showTalk(
      name,
      _t(
        '"El coche es suyo, compañero. Cuídelo; en estos tiempos nadie regala nada."<br><i>(The limousine is yours: collect it at Chicho\'s garage.)</i>'
      ),
      [{label: 'Gracias', pink: 1}]
    );
  } else if (S.favor >= PALACE_JOBS) {
    showTalk(
      name,
      _t(
        '"Por los servicios prestados… este coche queda a su disposición. Está en el taller de Chicho. Sin preguntas, compañero."<br><i>(A government limousine goes to your garage car park. Heads up: stealing one would bring the army.)</i>'
      ),
      [
        {
          label: 'Accept the keys',
          dis: garageStash().length >= STASH_MAX,
          fn: () => {
            S.stash.push({t: 'limo', col: '#1b1b24', seed: 7, rust: 0, fuel: 100, brk: 0, owned: 1});
            S.limoGiven = 1;
            sfxCash();
            toast(_t('The government limousine is waiting in your garage car park.'), 'good');
          }
        },
        {label: garageStash().length >= STASH_MAX ? 'Car park full' : 'Later', pink: 1}
      ]
    );
  } else if (waiting) {
    showTalk(
      name,
      _t(
        '"El funcionario ya lo espera en la puerta, compañero. No lo haga esperar."<br><i>(An official is waiting at the gate, or already in your car. A smooth ride counts.)</i>'
      ),
      [{label: 'Voy', pink: 1}]
    );
  } else {
    const why = me.stolen && !me.stolen.owned ? 0 : S.permit <= 0 ? 1 : S.heat >= 1 ? 2 : me.pax.length ? 3 : 4;
    const intro = [
      '"Compañero, el Palacio necesita choferes de confianza. Los carros oficiales no tienen gasolina… ni repuestos. Lleve a un funcionario sin un solo golpe y hablamos."<br><i>(Official rides: carry an official from the gate without a crash or a hard slide. Do three and the Palace lends you a limousine.)</i>',
      '"El compañero quedó satisfecho. Tengo otro para usted."<br><i>(The official was pleased. One more ride.)</i>',
      '"Una más, y el coche oficial es suyo. Aunque sea prestado."<br><i>(One more ride, and the limousine is yours.)</i>'
    ][Math.min(S.favor, 2)];
    const refuse = [
      '"Con ese carro robado no. Aquí no entra nadie sospechoso."<br><i>(Not in a stolen car. Come back in your own.)</i>',
      '"Sin permiso en regla no hay Palacio."<br><i>(You need a valid taxi permit.)</i>',
      '"Con la policía detrás, tampoco. Venga cuando se enfríe."<br><i>(Come back when the heat is gone.)</i>',
      '"Primero deje a sus pasajeros, compañero."<br><i>(Drop your passengers off first.)</i>'
    ];
    showTalk(
      name,
      _t(why < 4 ? refuse[why] : intro) + '<br><i>(' + _t('Favours: {0} of {1}', S.favor, PALACE_JOBS) + ')</i>',
      [
        {
          label: 'Take the job',
          dis: why < 4,
          fn: () => {
            if (!gate) return;
            const dests = paradas.filter(p => p !== gate && Math.hypot(p.x - gate.x, p.y - gate.y) > 900),
              d = pick(dests.length ? dests : paradas.filter(p => p !== gate)),
              dist = Math.hypot(d.x - gate.x, d.y - gate.y);
            gate.q.push({
              x: gate.x + rand(-4, 4),
              y: gate.y + rand(-4, 4),
              home: gate,
              dest: d,
              fare: Math.round((10 + dist / 14) * 1.6),
              est: dist / 70 + 12,
              route: null,
              pat: 150,
              mx: 150,
              col: '#1b1b24',
              tour: false,
              trait: 'vip',
              state: 'wait',
              cool: 0,
              ph: Math.random() * 6
            });
            S.wps.push({x: gate.x, y: gate.y, label: 'Official at the gate'});
            toast(_t('An official waits at the gate. Honk (H) next to him, then take him to {0}.', d.name), 'good');
          }
        },
        {label: 'Not now', pink: 1}
      ]
    );
  }
}
/**
 * Runs the action for the chosen interactable: romance menu, NPC dialog, or the ref's fn (mission point or prop).
 * @param {Object} ref the ref field of an entry from gatherInteractables.
 */
function interact(ref) {
  if (ref.mama) {
    mamaMenu(ref);
    return;
  }
  if (ref.type) npcTalk(ref);
  else if (ref.fn) ref.fn();
}
/**
 * Opens the dialog for an NPC by type: mission giver (offer, busy or thanks), coffee seller (+25% power for 45 s via S.buff),
 * domino game (45% to win the $20 bet), fixer (engine patch, duct tape), or hands off to gossip, florist, realtor and tailor menus.
 * @param {Object} n an NPCS entry.
 * Uses/changes: S.money, S.buff, me.brk, me.tape, S.mission (through startMission).
 */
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
  } else if (n.type === 'icecream')
    showTalk(
      'El heladero',
      _t(
        '"¡Helado de mamey, de coco, de guayaba! Dos pesos y se acaba el calor, mi hermano."<br><i>(Ice cream: passengers tip 10% more for 90 s.)</i>'
      ),
      [
        {
          label: 'Buy helado $2',
          dis: S.money < 2,
          fn: () => {
            S.money -= 2;
            S.treat = 90;
            sfxCash();
            toast(_t('🍦 ¡Helado! Happy passengers tip 10% more for 90 s'), 'good');
          }
        },
        {label: 'No, gracias', pink: 1}
      ]
    );
  else if (n.type === 'food')
    showTalk(
      'Doña Tomasa',
      _t(
        '"¡Croquetas, pan con lechón y frituras! Cuatro pesos y sales como nuevo."<br><i>(Snack: removes 12% wear from the engine, or rests a tired horse.)</i>'
      ),
      [
        {
          label: 'Buy a snack $4',
          dis: S.money < 4,
          fn: () => {
            S.money -= 4;
            me.brk = Math.max(0, me.brk - 12);
            sfxCash();
            toast(_t('🥪 ¡Qué rico! The engine feels better'), 'good');
          }
        },
        {label: 'No, gracias', pink: 1}
      ]
    );
  else if (n.type === 'palace') palaceTalk(n);
  else if (n.type === 'guard')
    showTalk(
      'Guardia del Palacio',
      _t(
        pick([
          '"Alto ahí, compañero. El Palacio no es un parque. Bueno… hoy sí."<br><i>(The guard waves you through the gate. He looks tired.)</i>',
          '"Los carros oficiales no tienen gasolina, pero la guardia sigue en pie."<br><i>(The official cars have no fuel, but the guard stands.)</i>',
          '"Si quiere hablar con alguien, el secretario está en la plaza. Y no toque los carros."<br><i>(The secretary is on the forecourt. Do not touch the cars.)</i>'
        ])
      ),
      [{label: 'Buenas', pink: 1}]
    );
  else if (n.type === 'fuel') {
    const price = S.shortage > 0 ? 80 : 45;
    showTalk(
      'Papo',
      _t(
        '"Psst. Gasolina, mi hermano. Sin cola, sin ración, sin preguntas. Lata de treinta litros."<br><i>(A jerry can: +30% fuel, with a risk that it is watered down.)</i>'
      ),
      [
        {
          label: _t('Buy a can ${0}', price),
          dis: S.money < price || me.fuel > 90 || isHorse(),
          fn: () => {
            S.money -= price;
            me.fuel = Math.min(100, me.fuel + 30);
            sfxCash();
            if (Math.random() < 0.12) {
              me.brk = Math.min(7, me.brk + 1.5);
              toast(_t('The can was half water! The engine coughs and loses power.'), 'warn');
            } else toast(_t('⛽ A can of the good stuff. +30% fuel.'), 'good');
          }
        },
        {label: 'No, gracias', pink: 1}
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
  else if (n.type === 'zoo') zooMenu();
}
// Things that happen when you feed the animals at the zoo (one is chosen at random).
const ZOO_FEED = [
  'The elephant takes the peanuts and sneezes on you.',
  'A monkey steals the whole bag. Respect.',
  'The flamingos ignore you completely.',
  'The giraffe bends down and licks your hair. You feel blessed.'
];
/**
 * Dialog of the zoo keeper (inside the gate of Parque Zoológico): buy peanuts to feed the animals ($3, only a joke text as
 * the result) or hear a story.
 * Uses/changes: S.money (peanuts), toast, sfxCash.
 */
function zooMenu() {
  const price = 3;
  showTalk(
    'Guardián del Zoológico',
    _t(
      '"¡Bienvenido al Zoológico! El elefante se llama Pancho. La jirafa no tiene nombre: está muy alta para oírnos."<br><i>(Peanuts: $3 a bag. The animals love them.)</i>'
    ),
    [
      {
        label: _t('Buy peanuts (${0})', price),
        dis: S.money < price,
        fn: () => {
          S.money -= price;
          sfxCash();
          toast(_t(pick(ZOO_FEED)), 'good');
        }
      },
      {
        label: _t('Ask about the animals'),
        fn: () => {
          setTimeout(
            () =>
              showTalk(
                'Guardián del Zoológico',
                _t(
                  '"Pancho llegó en el 61 y nunca se fue. Los monos se escapan cada mes y siempre vuelven a la hora de comer."'
                ),
                [{label: _t('Thanks'), pink: 1}]
              ),
            50
          );
        }
      },
      {label: _t('Leave'), pink: 1}
    ]
  );
}
/**
 * Dialog for the neighbour who sells hints for $5. The hint depends on the active mission (wifi, gas, chicken), else a checkpoint,
 * else a tourist fare waiting at a stop, else a random rumour. Paying adds a waypoint to the hinted place.
 * @param {Object} n the gossip NPC (not used in the body).
 * Uses/changes: S.money; adds a waypoint with addWp; reads S.mission, S.mpts, cps, paradas.
 */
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
