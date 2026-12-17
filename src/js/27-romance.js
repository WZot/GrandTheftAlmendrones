/* ==================== romance, style, homes ==================== */
const REPT = [
  [0, 'Desconocido'],
  [8, 'Piropeador'],
  [20, 'Conquistador'],
  [40, 'Casanova del Barrio'],
  [65, 'Don Juan de La Habana'],
  [100, 'El Rey de las Mamacitas']
];
const repIdx = () => {
  let k = 0;
  REPT.forEach((r, i) => {
    if (S.rep >= r[0]) k = i;
  });
  return k;
};
const repTitle = () => REPT[repIdx()][1];
function addRep(n) {
  const b = repIdx();
  S.rep = clamp(S.rep + n, 0, 130);
  const a = repIdx();
  if (a > b) {
    toast(_t('New title: {0}', REPT[a][1]), 'good');
    if (a === 5 && !S.achv.rey) {
      S.achv.rey = 1;
      achieve('El Rey de las Mamacitas', 'Reputation maxed out. Havana bows.');
    }
  }
}
function achieve(t, s) {
  const e = $('achv');
  e.innerHTML = '🏆 <b>' + t + '</b><br><small>' + s + '</small>';
  e.classList.remove('hidden');
  clearTimeout(S.achT);
  S.achT = setTimeout(() => e.classList.add('hidden'), 5200);
  sfxCash();
  sfxBoard();
}
window.__addRep = addRep;
const STYLE = {
  shirt: [
    'Shirts',
    [
      ['Old work shirt', 0, 0],
      ['White guayabera', 60, 2],
      ['Red silk shirt', 90, 3],
      ['Linen suit', 200, 5]
    ]
  ],
  hair: [
    'Hairstyles',
    [
      ['Messy', 0, 0],
      ['Sharp fade', 20, 1],
      ['Afro', 25, 1],
      ['Pomade quiff', 40, 2]
    ]
  ],
  shades: [
    'Sunglasses',
    [
      ['None', 0, 0],
      ['Fake Ray-Bans', 35, 1],
      ['Gold aviators', 90, 2]
    ]
  ],
  hat: [
    'Hats',
    [
      ['None', 0, 0],
      ['Cap', 15, 0],
      ['Panama hat', 45, 1]
    ]
  ],
  jewel: [
    'Jewellery',
    [
      ['None', 0, 0],
      ['Silver ring', 60, 1],
      ['Gold chain', 120, 2]
    ]
  ]
};
function charisma() {
  let c = 0;
  for (const k in STYLE) c += STYLE[k][1][S.style[k]][2];
  return c + Math.floor(S.rep / 12);
}
const ownTier = () => {
  let t = 0;
  PROPS.forEach(p => {
    if (S.props[p.id]) t = Math.max(t, p.tier);
  });
  return t;
};
function drawAvatar(cv) {
  if (!cv) return;
  const g = cv.getContext('2d'),
    s = S.style,
    SK = SKINS[CH.sk],
    SKD = SKINS[Math.min(5, CH.sk + 1)],
    HC = HAIRS[CH.hc];
  const R = (x, y, w, h, c) => {
    g.fillStyle = c;
    g.fillRect(x, y, w, h);
  };
  R(0, 0, 60, 70, '#3a2640');
  if (FEM()) R(12, 8, 36, 44, HC);
  if (s.hair === 2) {
    R(10, 4, 40, 14, HC);
    R(10, 14, 8, 16, HC);
    R(42, 14, 8, 16, HC);
  }
  R(12, 46, 36, 24, ['#8a8a7a', '#f4f0e0', '#c8223a', '#e9e2cf'][s.shirt]);
  if (s.shirt === 1) R(29, 46, 2, 24, '#ddd');
  if (s.shirt === 2) R(24, 46, 12, 5, '#9a1a2c');
  if (s.shirt === 3) {
    R(26, 46, 8, 24, '#444');
    R(29, 48, 2, 10, '#c33');
  }
  R(25, 40, 10, 8, SKD);
  R(18, 16, 24, 26, SK);
  R(23, 27, 3, 3, '#222');
  R(34, 27, 3, 3, '#222');
  R(26, 35, 8, 2, FEM() ? '#c8223a' : '#8a4a3a');
  if (FEM()) {
    R(22, 25, 5, 1, '#111');
    R(33, 25, 5, 1, '#111');
  }
  const hc = HC;
  if (s.hair === 0) {
    R(17, 12, 26, 8, hc);
    R(15, 16, 4, 10, hc);
    R(41, 16, 4, 8, hc);
  }
  if (s.hair === 1) {
    R(18, 12, 24, 6, hc);
    R(17, 16, 2, 6, '#3a2a2a');
    R(41, 16, 2, 6, '#3a2a2a');
  }
  if (s.hair === 3) {
    R(16, 6, 28, 12, hc);
    R(30, 2, 16, 8, hc);
    R(16, 14, 4, 10, hc);
  }
  if (s.shades) {
    const gold = s.shades === 2;
    R(20, 25, 20, 7, gold ? '#c9a227' : '#0a0a0a');
    R(21, 26, 8, 5, '#111');
    R(31, 26, 8, 5, '#111');
  }
  if (s.hat === 1) {
    R(15, 8, 30, 7, '#2a5a8a');
    R(15, 14, 36, 3, '#1d3f63');
  }
  if (s.hat === 2) {
    R(10, 13, 40, 4, '#efe2b0');
    R(18, 4, 24, 10, '#f4ead0');
    R(18, 11, 24, 3, '#444');
  }
  if (s.jewel === 2) for (let i = 0; i < 7; i++) R(22 + i * 2, 46 + (i < 4 ? i : 6 - i), 2, 2, '#ffd23f');
  if (s.jewel === 1) {
    R(46, 58, 6, 5, '#bbb');
    R(48, 59, 2, 2, '#7bd');
  }
}
function boutique(slot) {
  const av =
    '<canvas id="avc" width="60" height="70" style="float:left;margin:0 14px 6px 0;border:2px solid #000;width:96px;image-rendering:pixelated"></canvas>';
  if (!slot) {
    showTalk(
      _t('Sastre Lázaro — Moda y Estilo'),
      _t(
        '{0}"Un hombre con estilo abre todas las puertas… y algunos corazones."<br>Charisma: <b style="color:var(--yel)">{1}</b> (outfit + reputation)<br>Cash ${2}',
        av,
        charisma(),
        Math.floor(S.money)
      ),
      Object.keys(STYLE)
        .map(k => ({
          label: STYLE[k][0],
          fn: () => {
            boutique(k);
            return 'keep';
          }
        }))
        .concat([{label: 'Leave', pink: 1}])
    );
    drawAvatar($('avc'));
    return;
  }
  const nm = STYLE[slot][0],
    items = STYLE[slot][1];
  showTalk(
    nm,
    av + _t('Cash ${0}<br>Charisma: <b style="color:var(--yel)">{1}</b>', Math.floor(S.money), charisma()),
    items
      .map((it, i) => {
        const own = i === 0 || S.sown[slot + i],
          eq = S.style[slot] === i;
        return {
          label:
            _t(it[0]) +
            ' <small>(' +
            (eq ? _t('wearing') : own ? _t('equip') : '$' + it[1] + ' · +' + it[2]) +
            ')</small>',
          dis: eq || (!own && S.money < it[1]),
          fn: () => {
            if (!own) {
              S.money -= it[1];
              S.sown[slot + i] = 1;
              sfxCash();
            }
            S.style[slot] = i;
            boutique(slot);
            return 'keep';
          }
        };
      })
      .concat([
        {
          label: 'Back',
          pink: 1,
          fn: () => {
            boutique();
            return 'keep';
          }
        }
      ])
  );
  drawAvatar($('avc'));
}
const GIFTS = {
  flores: ['Roses', 12],
  ron: ['Bottle of rum', 18],
  perfume: ['Perfume', 25],
  casete: ['Cassette tape', 10],
  joya: ['Gold earrings', 60]
};
function floristMenu() {
  showTalk(
    _t('Floristería y regalos'),
    _t(
      '"Flores, perfume, ron… todo para conquistar, mi hijo."<br>Cash ${0} · you carry: {1}',
      Math.floor(S.money),
      Object.keys(GIFTS)
        .map(k => _t(GIFTS[k][0]) + ' ×' + (S.inv[k] || 0))
        .join(', ')
    ),
    Object.keys(GIFTS)
      .map(k => ({
        label: _t(GIFTS[k][0]) + ' $' + GIFTS[k][1],
        dis: S.money < GIFTS[k][1],
        fn: () => {
          S.money -= GIFTS[k][1];
          S.inv[k] = (S.inv[k] || 0) + 1;
          sfxCash();
          floristMenu();
          return 'keep';
        }
      }))
      .concat([{label: 'Leave', pink: 1}])
  );
}
/* homes */
const PROPD = [
  {id: 'cuarto', n: 'Cuarto en un solar', price: 1200, rent: 3, desc: 'A tiny room in Centro Habana. A roof, mostly.'},
  {
    id: 'apto',
    n: 'Apartamento en el Vedado',
    price: 3500,
    rent: 9,
    desc: "Balcony, a working fan, and a view of somebody else's balcony."
  },
  {id: 'casa', n: 'Casa con portal', price: 8000, rent: 22, desc: 'Rocking chairs, a front porch and a loyal dog.'},
  {
    id: 'casona',
    n: 'Casona colonial, La Habana Vieja',
    price: 18000,
    rent: 50,
    desc: 'High ceilings, stained glass, questionable plumbing.'
  },
  {
    id: 'villa',
    n: 'Villa con piscina en Miramar',
    price: 40000,
    rent: 110,
    desc: 'A pool. In Havana. People will talk.'
  }
];
const CHOP_Z = (() => {
  const p = takeSpot(260);
  return {x: p.x, y: p.y, r: 46};
})();
const PROPS = PROPD.map((d, i) => {
  const p = takeSpot(240);
  return Object.assign({}, d, {x: p.x, y: p.y, tier: i + 1});
});
function buyProp(p) {
  if (S.props[p.id] || S.money < p.price) return;
  S.money -= p.price;
  S.props[p.id] = 1;
  sfxCash();
  toast(_t('You bought: {0}!', p.n), 'good');
  addRep(2);
  if (Object.keys(S.props).length >= 5 && !S.achv.land) {
    S.achv.land = 1;
    achieve('Terrateniente', 'You own every property for sale in Havana.');
  }
}
function restAt() {
  const h = hourNow(),
    need = (((7 - h) % 24) + 24) % 24 || 24;
  S.clock += need * 15;
  me.brk = 0;
  S.heat = 0;
  cps.length = 0;
  cars.forEach(c => {
    if (c.kind === 'cop') {
      c.state = 'patrol';
      c.near = 0;
    }
  });
  toast(_t('You slept until 07:00. Engine checked, cops forgot you.'), 'good');
}
function propMenu(p) {
  if (!S.props[p.id]) {
    showTalk(
      p.n,
      _t(
        '<i>{0}</i><br>Price: <b style="color:var(--yel)">${1}</b> · rent income ${2}/min · lets you host dinner dates{3}<br>Cash ${4}',
        p.desc,
        p.price,
        p.rent,
        p.tier >= 2 ? '' : _t(' (apartment or better)'),
        Math.floor(S.money)
      ),
      [
        {
          label: _t('Buy for ${0}', p.price),
          dis: S.money < p.price,
          fn: () => {
            buyProp(p);
            propMenu(p);
            return 'keep';
          }
        },
        {label: 'Not now', pink: 1}
      ]
    );
    return;
  }
  const rent = Math.floor(S.rentAcc);
  showTalk(_t('{0} (yours)', p.n), _t('Home sweet home. Rent collected so far (all properties): <b>${0}</b>.', rent), [
    {
      label: _t('Collect rent ${0}', rent),
      dis: rent < 1,
      fn: () => {
        S.money += rent;
        S.rentAcc -= rent;
        sfxCash();
        propMenu(p);
        return 'keep';
      }
    },
    {
      label: 'Sleep until 07:00 (repairs engine, clears heat)',
      fn: () => {
        restAt();
      }
    },
    {
      label: 'Wardrobe: change style',
      fn: () => {
        boutique();
        return 'keep';
      }
    },
    {label: 'Leave', pink: 1}
  ]);
}
function realtorMenu() {
  showTalk(
    _t('Yunior, agente inmobiliario'),
    '"Casas, cuartos, apartamentos… con papeles (más o menos). ¿Cuánto traes en el bolsillo?"<br>Cash <b style="color:var(--yel)">$' +
      Math.floor(S.money) +
      '</b>',
    PROPS.map(p => ({
      label: p.n + ' — ' + (S.props[p.id] ? _t('OWNED') : '$' + p.price),
      dis: !!S.props[p.id] || S.money < p.price,
      fn: () => {
        buyProp(p);
        realtorMenu();
        return 'keep';
      }
    })).concat([
      {
        label: 'Mark for-sale homes on my map',
        fn: () => {
          PROPS.forEach(p => {
            if (!S.props[p.id]) addWp(p.x, p.y, p.n);
          });
        }
      }
    ])
  );
}
/* mamacitas */
const VOPEN = {cafe: '08–20h', beach: '10–19h', club: '20–05h', fiesta: '17–01h'};
const MAMAS = [
  {
    id: 'yan',
    name: 'Yaneisy',
    nick: 'La Reina del Casino',
    col: '#ff6fa5',
    pers: 'poetic',
    pers2: 'funny',
    dance: 'casino',
    likes: ['flores', 'perfume'],
    bf: 'Maykel',
    tier: 3,
    quest: 'flowers',
    sched: [
      [8, 13, 'cafe'],
      [13, 18, 'beach'],
      [21, 29, 'club']
    ],
    bio: [
      '"Me crié en el Vedado. Mi abuela me enseñó el casino antes que a leer."',
      '"Maykel dice que es mi novio, pero yo no firmé nada. Ya veremos."',
      '"Sueño con bailar una rueda de casino en el Malecón con todo el barrio aplaudiendo."'
    ]
  },
  {
    id: 'day',
    name: 'Dayana',
    nick: 'La Reguetonera',
    col: '#ffb347',
    pers: 'direct',
    pers2: 'funny',
    dance: 'reggaeton',
    likes: ['ron', 'joya'],
    ex: 'Alexei',
    tier: 2,
    quest: 'serenade',
    sched: [
      [17, 21, 'fiesta'],
      [21, 29, 'club']
    ],
    bio: [
      '"Yo no me quedo en casa ni un sábado. La música me llama."',
      '"Alexei era mi ex… todavía cree que tiene derecho a opinar."',
      '"Algún día cantaré en el Malecón. Mientras, bailo."'
    ]
  },
  {
    id: 'lis',
    name: 'Lisandra',
    nick: 'La Intelectual',
    col: '#9b6bd0',
    pers: 'poetic',
    pers2: 'funny',
    dance: 'salsa',
    likes: ['casete', 'flores'],
    tier: 1,
    quest: 'serenade',
    sched: [[8, 18, 'cafe']],
    bio: [
      '"Leo poesía en el café. Nadie me entiende, y está bien."',
      '"Mi padre era trovador. Me dejó una guitarra sin cuerdas."',
      '"Me gustan los hombres que escuchan más de lo que hablan."'
    ]
  },
  {
    id: 'mir',
    name: 'Mirta',
    nick: 'La Doña Elegante',
    col: '#e8453c',
    pers: 'direct',
    pers2: 'poetic',
    dance: 'salsa',
    likes: ['joya', 'perfume'],
    tier: 4,
    quest: 'gift',
    sched: [
      [10, 16, 'beach'],
      [18, 22, 'fiesta']
    ],
    bio: [
      '"Viví en Madrid diez años. Volví porque el mar de allá no huele a casa."',
      '"He visto muchos hombres con prisa. Los que me interesan caminan despacio."',
      '"Quien quiera algo conmigo, que tenga estilo… y algo en el bolsillo."'
    ]
  },
  {
    id: 'yos',
    name: 'Yoselin',
    nick: 'La Rumbera',
    col: '#3aa0d8',
    pers: 'funny',
    pers2: 'direct',
    dance: 'salsa',
    likes: ['ron', 'casete'],
    tier: 1,
    quest: 'gift',
    sched: [[17, 24, 'fiesta']],
    bio: [
      '"Nací con un tambor en la mano. Mi mamá dice que lloré en clave."',
      '"Aquí nadie se aburre. Y el que se aburre, se va."',
      '"Un día monto mi propia orquesta. Con trompeta y todo."'
    ]
  },
  {
    id: 'cam',
    name: 'Camila',
    nick: 'La Turista Española',
    col: '#f4f0e0',
    pers: 'funny',
    pers2: 'poetic',
    dance: 'reggaeton',
    likes: ['flores', 'ron'],
    tier: 2,
    quest: 'flowers',
    tourist: 1,
    sched: [
      [11, 17, 'beach'],
      [17, 21, 'cafe']
    ],
    bio: [
      '"Vine por dos semanas. Llevo ya cuatro meses."',
      '"Mi novio me dejó por teléfono. Cuba me curó rápido."',
      '"No sé si me voy a ir. Si encuentro un motivo para quedarme…"'
    ]
  }
];

const MALE_ALT = {
  yan: {
    name: 'Yunier',
    nick: 'El Rey del Casino',
    bf: 'Mayelín',
    bio: [
      '"Me crié en el Vedado. Mi abuela me enseñó el casino antes que a leer."',
      '"Mayelín dice que es mi novia, pero yo no firmé nada. Ya veremos."',
      '"Sueño con bailar una rueda de casino en el Malecón con todo el barrio aplaudiendo."'
    ]
  },
  day: {
    name: 'Dayron',
    nick: 'El Reguetonero',
    ex: 'Alexandra',
    bio: [
      '"Yo no me quedo en casa ni un sábado. La música me llama."',
      '"Alexandra era mi ex… todavía cree que tiene derecho a opinar."',
      '"Algún día cantaré en el Malecón. Mientras, bailo."'
    ]
  },
  lis: {
    name: 'Lisandro',
    nick: 'El Intelectual',
    bio: [
      '"Leo poesía en el café. Nadie me entiende, y está bien."',
      '"Mi madre era trovadora. Me dejó una guitarra sin cuerdas."',
      '"Me gustan las mujeres que escuchan más de lo que hablan."'
    ]
  },
  mir: {
    name: 'Mario',
    nick: 'El Don Elegante',
    bio: [
      '"Viví en Madrid diez años. Volví porque el mar de allá no huele a casa."',
      '"He visto muchas mujeres con prisa. Las que me interesan caminan despacio."',
      '"Quien quiera algo conmigo, que tenga estilo y paciencia."'
    ]
  },
  yos: {
    name: 'Yosvany',
    nick: 'El Rumbero',
    bio: [
      '"Nací con un tambor en la mano. Mi mamá dice que lloré en clave."',
      '"Aquí nadie se aburre. Y el que se aburre, se va."',
      '"Un día monto mi propia orquesta. Con trompeta y todo."'
    ]
  },
  cam: {
    name: 'Camilo',
    nick: 'El Turista Español',
    bio: [
      '"Vine por dos semanas. Llevo ya cuatro meses."',
      '"Mi novia me dejó por teléfono. Cuba me curó rápido."',
      '"No sé si me voy a ir. Si encuentro un motivo para quedarme…"'
    ]
  }
};
const MALE_ORIG = {};
function applyGender() {
  MAMAS.forEach(m => {
    if (!MALE_ORIG[m.id]) MALE_ORIG[m.id] = {name: m.name, nick: m.nick, bf: m.bf, ex: m.ex, bio: m.bio};
    const o = FEM() ? Object.assign({}, MALE_ORIG[m.id], MALE_ALT[m.id]) : MALE_ORIG[m.id];
    m.name = o.name;
    m.nick = o.nick;
    m.bf = o.bf;
    m.ex = o.ex;
    m.bio = o.bio;
  });
}
applyGender();
function romReset() {
  S.rep = 0;
  S.aff = {};
  S.inv = {};
  S.style = {shirt: 0, hair: 0, shades: 0, hat: 0, jewel: 0};
  S.sown = {};
  S.cleanDates = 0;
  S.dates = 0;
  S.props = {};
  S.rentAcc = 0;
  S.jails = 0;
  S.date = null;
  S.achv = {};
  S.hecklT = 30;
  MAMAS.forEach(m => {
    m.fl = 0;
    m.dcd = 0;
    m.story = 0;
    m.qdone = 0;
  });
}
window.__romReset = romReset;
romReset();
function venueOf(m) {
  const h = hourNow(),
    hh = h < 5 ? h + 24 : h;
  for (const s of m.sched) if (hh >= s[0] && hh < s[1]) return s[2];
  return null;
}
function mamaPos(m) {
  const v = venueOf(m);
  if (!v || !VEN[v]) return null;
  const o = [
    [-16, 2],
    [0, 8],
    [16, 2],
    [-8, -10],
    [8, -10],
    [0, -14]
  ][MAMAS.indexOf(m) % 6];
  return {x: VEN[v].x + o[0], y: VEN[v].y + o[1], v};
}
function mamaList() {
  const a = [];
  for (const m of MAMAS) {
    const p = mamaPos(m);
    if (p) a.push({x: p.x, y: p.y, r: 46, label: '♥ ' + m.name + ' — ' + m.nick, mama: m});
  }
  return a;
}
[
  ['realtor', 'Yunior (inmobiliaria)', '#334'],
  ['tailor', 'Sastre Lázaro (moda)', '#ffd166'],
  ['florist', 'Floristería y regalos', '#7bd88f']
].forEach(([t, n, c]) => {
  const p = takeSpot(260);
  NPCS.push({type: t, name: n, x: p.x, y: p.y, col: c});
});
const BACK = m => ({
  label: 'Back',
  pink: 1,
  fn: () => {
    mamaMenu({mama: m});
    return 'keep';
  }
});
function mamaMenu(r) {
  const m = r.mama,
    a = Math.floor(S.aff[m.id] || 0),
    ch = charisma();
  const heck =
    m.tier * 2 - 2 > ch + ownTier() * 2 && a < 30
      ? '<div style="color:#ffd166;font-size:12px;margin-bottom:6px"><i>A guy yells from the corner: «¡Asere, esa jevita está fuera de tu liga!»</i></div>'
      : '';
  const mood =
    a < 15
      ? '"¿Y tú quién eres?" She barely looks up.'
      : a < 40
        ? '"Ah, eres el del almendrón. Qué simpático."'
        : a < 70
          ? '"Mira quién llegó… ya te echaba de menos."'
          : '"Mi rey… ¿qué vamos a hacer hoy?" She lights up.';
  showTalk(
    m.name + ' — ' + m.nick,
    heck +
      mood +
      _t(
        '<br><br>Affection ♥ <b>{0}/100</b> {1}{2}<br><small>Your charisma {3} · {4}</small>',
        a,
        bar(a, '#ff6fa5'),
        m.bf ? _t(' <small>· has a jealous boyfriend</small>') : m.ex ? _t(' <small>· an ex is lurking</small>') : '',
        ch,
        repTitle()
      ),
    [
      {
        label: 'Compliment',
        fn: () => {
          complimentMenu(m);
          return 'keep';
        }
      },
      {
        label: 'Dance',
        fn: () => {
          danceMenu(m);
          return 'keep';
        }
      },
      {
        label: 'Give a gift',
        fn: () => {
          giftMenu(m);
          return 'keep';
        }
      },
      {
        label: 'Chat',
        fn: () => {
          chat(m);
          return 'keep';
        }
      },
      {
        label: 'Ask on a date',
        fn: () => {
          dateMenu(m);
          return 'keep';
        }
      },
      {label: 'Leave', pink: 1}
    ]
  );
}
const COMP = {
  poetic: ['Poetic', '"Tus ojos son el Malecón al atardecer, y yo sin paraguas."'],
  funny: ['Funny', '"Si fueras un almendrón, te compraba aunque no tuvieras motor."'],
  direct: ['Direct', '"Estás tremenda, mi reina. Te invito a lo que tú quieras."']
};
function complimentMenu(m) {
  showTalk(
    _t('Compliment {0}', m.name),
    _t('Which approach? <small>(she likes a certain style…)</small>'),
    Object.keys(COMP)
      .map(k => ({
        label: COMP[k][0] + '<br><small>' + COMP[k][1] + '</small>',
        fn: () => {
          doCompliment(m, k);
          return 'keep';
        }
      }))
      .concat([BACK(m)])
  );
}
function doCompliment(m, k) {
  const ch = charisma() + ownTier();
  m.fl = (m.fl || 0) + 1;
  let res, d;
  if (m.fl > 4) {
    d = -6;
    res = '"Ay, ya, ya… no seas pesado." She walks off for a moment. (-6)';
  } else {
    const match = k === m.pers ? 1 : k === m.pers2 ? 0.5 : 0,
      p = 0.25 + match * 0.35 + ch * 0.03 + (S.aff[m.id] || 0) * 0.002;
    if (m.tier >= 4 && k === 'direct' && ch < 4) {
      d = -5;
      res = '"Eso se lo dices a todas, ¿no?" Too direct for a lady of her class. (-5)';
    } else if (Math.random() < p) {
      d = match === 1 ? 16 : match ? 11 : 7;
      res = _t(
        'She laughs and tucks her hair back. "{0}" (+{1})',
        pick(['Qué cosas dices…', 'Tú sí que sabes.', 'Me estás sonrojando.']),
        d
      );
      addRep(1);
    } else {
      d = -4;
      res = 'She rolls her eyes. "Ay, por favor." (-4)';
    }
  }
  S.aff[m.id] = clamp((S.aff[m.id] || 0) + d, 0, 100);
  const dr = d > 0 && dramaChance(m);
  showTalk(m.name, res, [
    {
      label: 'Continue',
      fn: () => {
        if (dr) drama(m, () => mamaMenu({mama: m}));
        else mamaMenu({mama: m});
        return 'keep';
      }
    }
  ]);
}
function dramaChance(m) {
  return (m.bf || m.ex) && (S.aff[m.id] || 0) > 25 && !(m.dcd > 0) && Math.random() < 0.3;
}
function drama(m, cb) {
  const who = m.bf ? {n: m.bf, k: 'bf'} : m.ex ? {n: m.ex, k: 'ex'} : null;
  if (!who) {
    cb(true);
    return;
  }
  m.dcd = 90;
  const ch = charisma();
  const end = (t, ok) => {
    showTalk(_t('¡DRAMA!'), t, [
      {
        label: 'Continue',
        fn: () => {
          cb(ok);
          return 'keep';
        }
      }
    ]);
  };
  showTalk(
    _t('¡DRAMA!'),
    who.k === 'bf'
      ? '<b>' +
          who.n +
          '</b>, ' +
          _t("{0}'s boyfriend, storms over with clenched fists: ", m.name) +
          _t('<i>"¿Qué haces con MI jevita, asere?"</i>')
      : '<b>' +
          who.n +
          '</b>, ' +
          _t("{0}'s ex, arrives with wilted flowers and telenovela eyes: ", m.name) +
          '<i>"Mi vida, tenemos que hablar…"</i>',
    [
      {
        label: 'Stay calm and talk it out',
        fn: () => {
          if (Math.random() < 0.35 + ch * 0.04) {
            addRep(2);
            end('You buy him a cafecito and a handshake. He backs off, grumbling. (+2 rep)', true);
          } else {
            S.money = Math.max(0, S.money - 20);
            addRep(-2);
            end('He shoves you and swipes $20 "for the trouble". (-$20, -2 rep)', false);
          }
          return 'keep';
        }
      },
      {
        label: 'Pay him off ($50)',
        dis: S.money < 50,
        fn: () => {
          S.money -= 50;
          sfxCash();
          end('"Esto no se lo cuentes a nadie." He vanishes. (-$50)', true);
          return 'keep';
        }
      },
      {
        label: 'Dance-off!',
        fn: () => {
          startDance(m, 'reggaeton', {
            cb: sc => {
              if (sc >= 0.55) {
                addRep(6);
                end(_t('The crowd roars. {0} bows out. (+6 rep)', who.n), true);
              } else {
                S.money = Math.max(0, S.money - 30);
                addRep(-3);
                end('You lose the dance-off. Humiliating. (-$30, -3 rep)', false);
              }
            }
          });
        }
      },
      {
        label: 'Run for it!',
        pink: 1,
        fn: () => {
          damage(25, 1);
          addRep(-3);
          S.aff[m.id] = clamp((S.aff[m.id] || 0) - 8, 0, 100);
          end('You flee, but he kicks your bumper on the way out. She is mad. (-8 affection)', false);
          return 'keep';
        }
      }
    ]
  );
}
function giftMenu(m) {
  const items = Object.keys(GIFTS).filter(k => S.inv[k] > 0);
  showTalk(
    _t('Gift for {0}', m.name),
    items.length
      ? _t('What will you give her? She likes: {0}.', m.likes.map(k => _t(GIFTS[k][0])).join(', '))
      : _t('You have nothing to give. The florist (R on the map) sells gifts.'),
    items
      .map(k => ({
        label: _t(GIFTS[k][0]) + ' ×' + S.inv[k],
        fn: () => {
          S.inv[k]--;
          const like = m.likes.includes(k),
            d = like ? 26 : 9;
          S.aff[m.id] = clamp((S.aff[m.id] || 0) + d, 0, 100);
          addRep(like ? 3 : 1);
          sfxBoard();
          showTalk(
            m.name,
            _t(
              '{0} (+{1})',
              like
                ? _t('Her eyes shine. "¡Qué lindo, justo lo que quería!"')
                : _t('"Ay, gracias… qué detalle." A polite smile.'),
              d
            ),
            [
              {
                label: 'Continue',
                fn: () => {
                  mamaMenu({mama: m});
                  return 'keep';
                }
              }
            ]
          );
          return 'keep';
        }
      }))
      .concat([BACK(m)])
  );
}
function chat(m) {
  const s = m.story || 0,
    a = S.aff[m.id] || 0;
  let t;
  if (s < 3 && a >= s * 12) {
    t = m.bio[s];
    m.story = s + 1;
    S.aff[m.id] = clamp(a + 4, 0, 100);
    t += '<br><small>(+4: she opens up)</small>';
  } else if (s < 3) t = '"Todavía no te conozco tanto como para contarte eso…" <small>(raise affection first)</small>';
  else
    t = pick([
      '"¿Sabías que el hielo cuesta más que el ron en este barrio?"',
      '"Dicen que llueve el jueves. Dicen muchas cosas."',
      '"Me gusta cómo hablas. Sigue."'
    ]);
  const b = [
    {
      label: 'Continue',
      fn: () => {
        mamaMenu({mama: m});
        return 'keep';
      }
    }
  ];
  if ((m.story || 0) >= 1 && !S.mission && !m.qdone)
    b.unshift({
      label: 'Ask what she would like',
      fn: () => {
        const q = {
          flowers:
            '"Unas rosas me alegrarían el día. La floristería las vende… pero tráemelas antes de que me vaya de aquí."',
          serenade:
            '"Quiero un casete con un bolero. Los vendedores de casetes… uno de ellos siempre tiene el casete enredado."',
          gift: '"Es mi cumpleaños y nadie se acordó. Un detalle de la joyería me haría feliz."'
        }[m.quest];
        showTalk(m.name, _t('{0}<br><small>(Romance mission, about 3 minutes)</small>', q), [
          {
            label: 'Accept',
            fn: () => {
              startRomMission(m);
            }
          },
          BACK(m)
        ]);
        return 'keep';
      }
    });
  showTalk(m.name, t, b);
}
const DSTY = {
  salsa: {n: 'Salsa', bpm: 96},
  reggaeton: {n: 'Reguetón', bpm: 92},
  casino: {n: 'Casino (rueda)', bpm: 88}
};
function danceMenu(m) {
  showTalk(
    _t('Dance with {0}', m.name),
    _t('She loves <b>{0}</b> ★. Hit ←↓↑→ (or WASD) when the arrows reach the line.', DSTY[m.dance].n),
    Object.keys(DSTY)
      .map(k => ({
        label: DSTY[k].n + (k === m.dance ? ' ★' : ''),
        fn: () => {
          startDance(m, k, {});
          return 'keep';
        }
      }))
      .concat([BACK(m)])
  );
}
let D = null;
const DKEYS = {ArrowLeft: 0, KeyA: 0, ArrowDown: 1, KeyS: 1, ArrowUp: 2, KeyW: 2, ArrowRight: 3, KeyD: 3},
  DCOL = ['#ff4fd8', '#33e0ff', '#7bd88f', '#ffd166'];
function startDance(m, sty, opt) {
  const beat = 60 / DSTY[sty].bpm,
    N = [];
  if (sty === 'salsa') {
    for (let b = 0; b < 30; b++) {
      if (b % 4 === 3) continue;
      N.push({t: b * beat, l: ri(0, 3)});
    }
  } else if (sty === 'reggaeton') {
    const pat = [0, 0.75, 1, 1.75, 2, 2.75, 3, 3.5];
    for (let bar = 0; bar < 5; bar++)
      pat.forEach((p, k) => N.push({t: (bar * 4 + p) * beat, l: k % 2 ? ri(0, 1) * 3 : ri(1, 2)}));
  } else {
    let l = ri(0, 3);
    for (let b = 0; b < 28; b++) {
      if (b % 2 === 0) l = ri(0, 3);
      N.push({t: b * beat, l});
    }
  }
  N.forEach(n => {
    n.t += 2.4;
    n.hit = 0;
  });
  D = {
    m,
    sty,
    opt: opt || {},
    t: 0,
    N,
    beat,
    per: 0,
    good: 0,
    miss: 0,
    combo: 0,
    best: 0,
    fb: '',
    fc: '#fff',
    fbT: 0,
    end: N[N.length - 1].t + 1.4,
    lastB: -1,
    press: [0, 0, 0, 0]
  };
  $('talk').classList.add('hidden');
  $('dance').classList.remove('hidden');
  S.mode = 'dance';
}
function danceKey(e) {
  if (!D) return;
  if (e.code === 'Escape') {
    finishDance();
    return;
  }
  const l = DKEYS[e.code];
  if (l === undefined) return;
  if (e.preventDefault) e.preventDefault();
  const win = D.sty === D.m.dance ? 0.22 : 0.17;
  let best = null,
    bd = 9;
  for (const n of D.N) {
    if (n.hit || n.l !== l) continue;
    const d = Math.abs(n.t - D.t);
    if (d < bd) {
      bd = d;
      best = n;
    }
  }
  D.press[l] = 0.15;
  if (best && bd < win) {
    best.hit = 1;
    if (bd < 0.07) {
      D.per++;
      D.fb = 'PERFECT!';
      D.fc = '#ffd166';
    } else {
      D.good++;
      D.fb = 'GOOD';
      D.fc = '#7bd88f';
    }
    D.combo++;
    D.best = Math.max(D.best, D.combo);
  } else {
    D.fb = 'MISS';
    D.fc = '#ff4d6d';
    D.combo = 0;
    D.miss++;
  }
  D.fbT = 0.5;
}
function danceStep(dt) {
  if (!D) return;
  D.t += dt;
  D.fbT -= dt;
  for (let i = 0; i < 4; i++) if (D.press[i] > 0) D.press[i] -= dt;
  const win = D.sty === D.m.dance ? 0.22 : 0.17;
  for (const n of D.N)
    if (!n.hit && n.t < D.t - win) {
      n.hit = -1;
      D.miss++;
      D.combo = 0;
      D.fb = 'MISS';
      D.fc = '#ff4d6d';
      D.fbT = 0.5;
    }
  const bi = Math.floor(D.t / D.beat);
  if (D.t > 0 && bi !== D.lastB) {
    D.lastB = bi;
    if (A()) {
      const t = AU.ctx.currentTime;
      tone(bi % 4 === 0 ? 90 : 70, t, 0.14, 'sine', 0.3, null, AU.master);
      if (bi % 2) tone(1400, t, 0.04, 'square', 0.04, 3000, AU.master);
    }
  }
  drawDance();
  if (D && D.t > D.end) finishDance();
}
window.__danceStep = danceStep;
window.__danceKey = danceKey;
function arrow(c, x, y, l, col, sc, outline) {
  c.save();
  c.translate(x, y);
  c.rotate([-Math.PI / 2, Math.PI, 0, Math.PI / 2][l]);
  c.scale(sc, sc);
  c.beginPath();
  c.moveTo(0, -18);
  c.lineTo(18, 2);
  c.lineTo(7, 2);
  c.lineTo(7, 16);
  c.lineTo(-7, 16);
  c.lineTo(-7, 2);
  c.lineTo(-18, 2);
  c.closePath();
  if (outline) {
    c.strokeStyle = col;
    c.lineWidth = 3;
    c.stroke();
  } else {
    c.fillStyle = col;
    c.fill();
    c.strokeStyle = '#000';
    c.lineWidth = 2;
    c.stroke();
  }
  c.restore();
}
function drawDance() {
  const c = $('dcv').getContext('2d'),
    W = 480,
    H = 270,
    pulse = D.t > 0 ? 1 - ((D.t / D.beat) % 1) : 1;
  const g = c.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#1a0a2a');
  g.addColorStop(1, '#3a1040');
  c.fillStyle = g;
  c.fillRect(0, 0, W, H);
  for (let i = 0; i < 8; i++) {
    c.fillStyle = 'hsla(' + ((i * 45 + D.t * 40) % 360) + ',90%,60%,' + (0.07 + 0.07 * pulse) + ')';
    c.beginPath();
    c.arc(40 + i * 58, 20 + Math.sin(D.t * 2 + i) * 8, 22, 0, 7);
    c.fill();
  }
  const bob = Math.round(Math.sin(((D.t * Math.PI) / D.beat) * 2) * 3),
    dancer = (x, col, hair) => {
      c.fillStyle = 'rgba(0,0,0,.3)';
      c.fillRect(x - 14, 228, 28, 5);
      c.fillStyle = col;
      c.fillRect(x - 10, 176 + bob, 20, 40);
      c.fillStyle = '#d9a066';
      c.fillRect(x - 7, 150 + bob, 14, 16);
      c.fillStyle = hair;
      c.fillRect(x - 8, 146 + bob, 16, 8);
      c.fillStyle = '#222';
      c.fillRect(x - 9, 216 + bob, 7, 12);
      c.fillRect(x + 2, 216 + bob, 7, 12);
    };
  dancer(52, '#b9573c', '#1b1010');
  dancer(428, D.m.col, '#2a1010');
  const xs = [150, 210, 270, 330],
    hy = 208;
  for (let i = 0; i < 4; i++) {
    c.fillStyle = 'rgba(255,255,255,.06)';
    c.fillRect(xs[i] - 26, 0, 52, H);
    arrow(c, xs[i], hy, i, 'rgba(255,255,255,.3)', 1 + (D.press[i] > 0 ? 0.25 : 0), true);
  }
  for (const n of D.N) {
    if (n.hit > 0) continue;
    const y = hy - (n.t - D.t) * 150;
    if (y < -20 || y > H + 20) continue;
    arrow(c, xs[n.l], y, n.l, n.hit < 0 ? '#555' : DCOL[n.l], 1, false);
  }
  c.textAlign = 'center';
  c.font = '500 14px ' + UIF;
  c.fillStyle = '#ffd166';
  c.fillText(
    _t('{0} with {1}{2}', _t(DSTY[D.sty].n), D.m.name, D.sty === D.m.dance ? _t('  ★ her favourite') : ''),
    240,
    20
  );
  if (D.t < 1.8) {
    c.font = '500 22px ' + UIF;
    c.fillStyle = '#fff';
    c.fillText(D.t < 0.9 ? '¡Prepárate!' : '¡Al ritmo!', 240, 110);
  }
  if (D.fbT > 0) {
    c.font = '500 20px ' + UIF;
    c.fillStyle = D.fc;
    c.fillText(D.fb, 240, 150);
  }
  c.font = '500 11px ' + UIF;
  c.fillStyle = '#fff';
  c.textAlign = 'left';
  c.fillText(_t('Combo {0}   Perfect {1}  Good {2}  Miss {3}', D.combo, D.per, D.good, D.miss), 12, 262);
  c.textAlign = 'right';
  c.fillText('Esc: stop', 468, 262);
  c.fillStyle = '#1a0f1c';
  c.fillRect(150, 30, 180, 6);
  c.fillStyle = '#ff4fd8';
  c.fillRect(150, 30, 180 * clamp(D.t / D.end, 0, 1), 6);
}
function finishDance() {
  const d = D;
  if (!d) return;
  D = null;
  $('dance').classList.add('hidden');
  S.mode = 'play';
  const sc = (d.per + d.good * 0.6) / d.N.length;
  setTimeout(() => {
    if (d.opt.cb) d.opt.cb(sc, d);
    else danceResult(d.m, d.sty, sc, d);
  }, 40);
}
function danceResult(m, sty, sc, d) {
  const pref = sty === m.dance;
  let da, rp, t;
  if (sc >= 0.75) {
    da = 18 + (pref ? 8 : 0);
    rp = 4;
    t = _t('¡Brillante! The floor clears for you. {0} is breathless.', m.name);
  } else if (sc >= 0.5) {
    da = 10 + (pref ? 4 : 0);
    rp = 2;
    t = 'Nice moves! She laughs and keeps up.';
  } else if (sc >= 0.25) {
    da = 4;
    rp = 0;
    t = 'Passable. You step on her toes twice.';
  } else {
    da = -5;
    rp = -1;
    t = 'Disaster. Half the dance floor is laughing.';
  }
  S.aff[m.id] = clamp((S.aff[m.id] || 0) + da, 0, 100);
  addRep(rp);
  showTalk(
    _t('Dance result'),
    _t(
      '<b>{0}</b>: {1}% · perfect {2} · best combo {3}<br>{4} ({5}{6} affection)',
      DSTY[sty].n,
      Math.round(sc * 100),
      d.per,
      d.best,
      t,
      da >= 0 ? '+' : '',
      da
    ),
    [
      {
        label: 'Continue',
        fn: () => {
          mamaMenu({mama: m});
          return 'keep';
        }
      }
    ]
  );
}
/* dates */
const DTYPE = {
  cafe: ['Café date ($15)', 15],
  beach: ['Beach picnic ($25)', 25],
  club: ['Night at the club ($40)', 40],
  home: ['Dinner at your home ($30)', 30],
  ride: ['Sunset ride in your almendrón (free)', 0]
};
function dateMenu(m) {
  const a = S.aff[m.id] || 0,
    ch = charisma() + ownTier() * 2,
    need = m.tier * 2 - 2;
  if (a < 30) {
    showTalk(m.name, _t('"¿Una cita? Apenas nos conocemos…" <small>(needs affection 30+)</small>'), [BACK(m)]);
    return;
  }
  if (ch < need) {
    showTalk(
      m.name,
      _t(
        '"Eres simpático, pero… no sé. Necesitas más estilo." <small>(needs charisma + 2×home tier ≥ {0}; you have {1}. Visit the boutique or buy a home.)</small>',
        need,
        ch
      ),
      [BACK(m)]
    );
    return;
  }
  showTalk(
    _t('Date with {0}', m.name),
    _t('Where to?'),
    Object.keys(DTYPE)
      .map(k => ({
        label: DTYPE[k][0],
        dis: S.money < DTYPE[k][1] || (k === 'home' && ownTier() < 2) || (k === 'ride' && me.pax.length > 0),
        fn: () => {
          if (k === 'ride') startRide(m);
          else runDate(m, k, 0, 0, true, false);
          return 'keep';
        }
      }))
      .concat([BACK(m)])
  );
}
const DOPT = [
  {
    poetic: '"Eres la canción que no me sé, pero quiero cantar."',
    funny: '"Prometo no hablar de motores… más de diez minutos."',
    direct: '"Me gustas, y no sé disimular."'
  },
  {
    poetic: '"Hay noches que se quedan a vivir en la memoria."',
    funny: '"Con una mano manejo, con la otra sujeto el paraguas."',
    direct: '"Quédate un rato más. Aquí. Conmigo."'
  },
  {
    poetic: '"Si pudiera, detenía el reloj del Capitolio."',
    funny: '"Te regalo mi última lata de gasolina. Eso es amor."',
    direct: '"¿Te puedo besar?"'
  }
];
const DQ = {
  cafe: [
    'Two cafés arrive. She stirs hers and asks what you dream about.',
    'The bill is bigger than expected. She watches your face.',
    'The coffee is gone. She waits for your move.'
  ],
  beach: [
    'Sunset on the sand. She asks if you ever stop working.',
    'A wave soaks the picnic blanket. She bursts out laughing and looks at you.',
    'The stars come out. Silence. She leans closer.'
  ],
  club: [
    'Music thumping. She shouts over it: "What do you do for fun?"',
    'The DJ switches to a slow bolero. She raises an eyebrow.',
    'Last song. She asks if you will walk her home.'
  ],
  home: [
    'She admires your place. "Not bad for a mechanic," she says.',
    'You serve dinner. The ceiling fan squeaks like a violin.',
    'Candles low. She asks about your plans.'
  ],
  ride: [
    'The sea sparkles beyond the car. She looks at you.',
    'The radio plays an old bolero. She hums along.',
    'You park by the sea wall. Waves crash.'
  ]
};
function runDate(m, type, round, score, clean, noDrama) {
  if (round === 3) {
    endDate(m, type, score, clean);
    return;
  }
  if (round === 0 && !noDrama) {
    S.money -= DTYPE[type][1];
    if (DTYPE[type][1]) sfxCash();
  }
  if (round === 1 && !noDrama && (m.bf || m.ex) && !(m.dcd > 0) && Math.random() < (type === 'club' ? 0.7 : 0.45)) {
    drama(m, ok => runDate(m, type, 1, score, clean && ok, true));
    return;
  }
  const o = DOPT[round];
  showTalk(
    m.name + ' — ' + DTYPE[type][0].split(' (')[0],
    _t('<i>{0}</i><br><small>Round {1}/3</small>', DQ[type][round], round + 1),
    Object.keys(o).map(k => ({
      label: o[k],
      fn: () => {
        const match = k === m.pers ? 1 : k === m.pers2 ? 0.6 : 0,
          sc = match + (Math.random() < charisma() * 0.03 ? 0.3 : 0),
          reply =
            match === 1
              ? 'She smiles: that was exactly right.'
              : match
                ? 'She grins. "Not bad."'
                : 'She looks away politely. Awkward.';
        showTalk(m.name, reply, [
          {
            label: 'Next',
            fn: () => {
              runDate(m, type, round + 1, score + sc, clean, true);
              return 'keep';
            }
          }
        ]);
        return 'keep';
      }
    }))
  );
}
function endDate(m, type, score, clean) {
  const g = score >= 2 ? 2 : score >= 1.2 ? 1 : 0;
  let txt, d, rp;
  if (g === 2) {
    d = 24;
    rp = 6;
    txt = 'A perfect night. She kisses your cheek, then, surprise, your lips. "Llámame mañana."';
  } else if (g === 1) {
    d = 10;
    rp = 2;
    txt = 'A nice evening. She smiles at the door. "Lo pasé bien."';
  } else {
    d = -10;
    rp = -2;
    txt = '"Mejor seguimos siendo amigos…" The night ends politely, painfully.';
  }
  S.aff[m.id] = clamp((S.aff[m.id] || 0) + d, 0, 100);
  addRep(rp);
  S.dates = (S.dates || 0) + 1;
  if (g >= 1 && clean) {
    S.cleanDates++;
    if (m.tourist) {
      S.money += 25;
      txt += ' She tips you $25.';
    }
  }
  const extra =
    g >= 1 && clean
      ? _t('<br><b>Clean date {0}/10</b>', S.cleanDates)
      : g >= 1
        ? '<br><small>There was trouble during the date, so it does not count as clean.</small>'
        : '';
  showTalk(_t('Date result'), _t('{0}{1}<br>Affection {2}{3} · {4}', txt, extra, d >= 0 ? '+' : '', d, repTitle()), [
    {label: 'Dale'}
  ]);
  if (S.cleanDates >= 10 && !S.achv.don) {
    S.achv.don = 1;
    achieve('Don Juan de La Habana', '10 clean dates without trouble!');
  }
}
function startRide(m) {
  if (me.pax.length) {
    toast(_t('Empty your car first.'), 'warn');
    return;
  }
  closeTalk();
  let best = null;
  paradas.forEach(p => {
    if (p.lm && Math.hypot(p.x - me.x, p.y - me.y) > 700 && (!best || Math.random() < 0.35)) best = p;
  });
  best = best || pick(paradas);
  me.pax.push({date: true, m, dest: best, fare: 0, est: 120, t: 0, col: m.col, bail: 7});
  S.date = {m, mood: 100};
  toast(_t('♥ {0} is in your car. Drive smoothly to {1}!', m.name, best.name), 'good');
}
function dateLines() {
  const d = S.date,
    p = me.pax.find(x => x.date);
  return {
    title: _t('Date: {0}', d.m.name),
    lines: [
      'Mood ♥ ' + Math.floor(d.mood) + '% ' + bar(d.mood, '#ff6fa5'),
      _t('Take her to <b>{0}</b>', p ? p.dest.name : '?'),
      'Smooth driving, no crashes. Radio helps.'
    ]
  };
}
function dateFail(msg) {
  if (!S.date) return;
  const m = S.date.m;
  toast(_t('DATE LOST: {0}', msg), 'warn');
  S.aff[m.id] = clamp((S.aff[m.id] || 0) - 12, 0, 100);
  addRep(-2);
  S.date = null;
  me.pax = me.pax.filter(p => !p.date);
}
function rideArrived(m) {
  const d = S.date || {mood: 50};
  S.date = null;
  const sc = d.mood > 80 ? 1 : d.mood > 50 ? 0.6 : 0.2;
  showTalk(m.name, _t('You park by the sea. She watches the waves. Mood: {0}%.', Math.floor(d.mood)), [
    {
      label: 'Continue',
      fn: () => {
        runDate(m, 'ride', 1, sc, d.mood > 50, true);
        return 'keep';
      }
    }
  ]);
}
function missionCrashDate(imp) {
  if (S.date) S.date.mood -= imp * 0.6;
}
/* romance missions */
function startRomMission(m) {
  if (S.mission) {
    toast(_t('Finish your current mission first.'), 'warn');
    return;
  }
  MD.rom = {title: _t('Romance: {0}', m.name), rew: 0};
  const d = {m, kind: m.quest, tl: 200};
  S.mission = {id: 'rom', stage: 0, t: 0, d};
  S.mpts = [];
  if (m.quest === 'flowers')
    mkPt(
      'florist',
      NPCS.find(n => n.type === 'florist'),
      'Florist: buy roses ($12)'
    );
  else if (m.quest === 'serenade')
    [0, 1].forEach(k => mkPt('cassette', rsp(150), _t('Cassette seller{0}', k ? ' (B)' : ''), {k}));
  else mkPt('jeweller', rsp(200), 'Jeweller: buy a gift ($40)');
  toast(_t('ROMANCE MISSION: {0}', m.name), 'good');
}
function finishRom(m) {
  S.mission = null;
  S.mpts = [];
  m.qdone = 1;
  S.aff[m.id] = clamp((S.aff[m.id] || 0) + 25, 0, 100);
  addRep(5);
  S.money += 20;
  sfxCash();
  showTalk(m.name, _t('"¡Ay, qué detalle más lindo!" She hugs you. (+25 affection, +5 rep, +$20)'), [
    {
      label: 'Continue',
      fn: () => {
        mamaMenu({mama: m});
        return 'keep';
      }
    }
  ]);
}
/* shouts, rent, per-frame */
function heckle() {
  let near = null,
    bd = 200;
  for (const p of peds) {
    const d = Math.hypot(p.x - me.x, p.y - me.y);
    if (d < bd && d > 25) {
      bd = d;
      near = p;
    }
  }
  if (!near) return;
  const mm = mamaList().find(x => Math.hypot(x.x - me.x, x.y - me.y) < 240),
    ch = charisma() + ownTier(),
    L = [
      '¡Asere, esa jevita está fuera de tu liga!',
      '¡Dale, campeón, que tú puedes!',
      '¡Ese almendrón tiene más años que mi abuela!',
      '¡Cuidado, que ese novio no se ríe!'
    ];
  let t =
    mm && ch < 6 && Math.random() < 0.3 && S.lastHeck !== L[0] ? L[0] : pick(L.slice(1).filter(x => x !== S.lastHeck));
  S.lastHeck = t;
  if (ch >= 8 && Math.random() < 0.6) t = '¡Asere, ese sí que tiene estilo!';
  S.lastHeck = t;
  ftxt(near.x, near.y - 14, t, '#ffd166');
  toast(_t('Someone shouts: {0}', t));
}
function updateRomance(dt) {
  S.hecklT -= dt;
  S.rentAcc += (PROPS.reduce((a, p) => a + (S.props[p.id] ? p.rent : 0), 0) / 60) * dt;
  MAMAS.forEach(m => {
    if (m.fl > 0) m.fl = Math.max(0, m.fl - dt / 20);
    if (m.dcd > 0) m.dcd -= dt;
  });
  if (S.hecklT <= 0) {
    S.hecklT = rand(80, 140);
    heckle();
  }
  S.mpts.forEach(p => {
    if (p.follow) {
      const q = mamaPos(p.follow);
      if (q) {
        p.x = q.x;
        p.y = q.y;
        p.hidden = false;
      } else p.hidden = true;
    }
  });
  if (S.date) {
    const dd = S.date;
    if (!me.pax.some(p => p.date)) S.date = null;
    else {
      const slip = Math.abs(-me.vx * Math.sin(me.a) + me.vy * Math.cos(me.a));
      if (slip > 110) dd.mood -= (slip - 110) * 0.05 * dt;
      if (me.stall) dd.mood -= 6 * dt;
      dd.mood = Math.min(100, dd.mood + (S.station > 0 ? 1 : 0.5) * dt);
      if (dd.mood <= 0) dateFail('She asked to get out!');
    }
  }
  if (S.mission && S.mission.id === 'rom') {
    const d = S.mission.d;
    d.tl -= dt;
    if (d.tl <= 0) {
      S.aff[d.m.id] = clamp((S.aff[d.m.id] || 0) - 6, 0, 100);
      failMission('She got tired of waiting.');
    }
  }
  if (S.pendDrama && S.mode === 'talk' && false) {
  }
}
window.__romUpdate = updateRomance;
/* drawing */
function drawVenues() {
  ctx.font = 'bold 7px monospace';
  ctx.textAlign = 'center';
  const hr = hourNow(),
    night = hr >= 19 || hr < 6;
  for (const k of ['cafe', 'club', 'fiesta']) {
    const v = VEN[k],
      sx = Math.round(v.x - CX),
      sy = Math.round(v.y - CY);
    if (sx < -60 || sx > VW + 60 || sy < -60 || sy > VH + 40) continue;
    const R = (x, y, w, h, c) => {
        ctx.fillStyle = c;
        ctx.fillRect(sx + x, sy + y, w, h);
      },
      lab = (t, x, y, c) => {
        ctx.fillStyle = '#000';
        ctx.fillText(t, sx + x + 1, sy + y + 1);
        ctx.fillStyle = c;
        ctx.fillText(t, sx + x, sy + y);
      };
    if (k === 'cafe') {
      [-18, 0, 18].forEach((o, i) => {
        R(o - 1, -6, 2, 8, '#6b5a42');
        R(o - 6, -9, 12, 3, ['#e8453c', '#f2c14e', '#3aa0d8'][i]);
        R(o - 3, 0, 6, 3, '#8a5a3a');
      });
      lab(_t('CAFÉ {0}', VOPEN.cafe), 0, -14, '#ffd9a0');
    } else if (k === 'club') {
      R(-26, -24, 52, 11, '#1a0a22');
      R(-26, -24, 52, 1, '#ff4fd8');
      R(-30, -6, 6, 10, '#222');
      R(24, -6, 6, 10, '#222');
      lab('SALÓN ROSADO', 0, -16, night ? '#ff9ae8' : '#8a5a8a');
      if (night) {
        ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = 'rgba(255,79,216,.28)';
        ctx.fillRect(sx - 28, sy - 26, 56, 16);
        ctx.globalCompositeOperation = 'source-over';
      }
      lab(VOPEN.club, 0, -28, '#bda9c4');
    } else {
      for (let i = 0; i < 9; i++)
        R(
          -30 + i * 7,
          -12 + Math.round(Math.sin(i + S.anim * 3)),
          2,
          2,
          ['#e8453c', '#ffd166', '#33e0ff', '#7bd88f'][i % 4]
        );
      R(-31, -14, 1, 16, '#6b5a42');
      R(30, -14, 1, 16, '#6b5a42');
      R(-10, -2, 6, 8, '#222');
      R(6, -2, 6, 8, '#222');
      lab(_t('FIESTA DEL BARRIO {0}', VOPEN.fiesta), 0, -20, '#ffd9a0');
    }
  }
}
function drawProps() {
  for (const p of PROPS) {
    const sx = Math.round(p.x - CX),
      sy = Math.round(p.y - CY);
    if (sx < -30 || sx > VW + 30 || sy < -40 || sy > VH + 30) continue;
    const own = S.props[p.id];
    const R = (x, y, w, h, c) => {
      ctx.fillStyle = c;
      ctx.fillRect(sx + x, sy + y, w, h);
    };
    R(-8, -12, 16, 12, ['#d9c9a0', '#a8c8d8', '#e8b8a8', '#d8a8c8', '#f4f0e0'][p.tier - 1]);
    R(-9, -14, 18, 3, '#9a4a2c');
    R(-2, -6, 4, 6, '#5a3a22');
    R(-6, -9, 3, 3, '#8ab4d8');
    R(3, -9, 3, 3, '#8ab4d8');
    if (p.tier >= 4) R(-9, -17, 18, 3, '#c9a24a');
    if (own) {
      R(9, -18, 1, 12, '#6b5a42');
      R(10, -18, 5, 3, '#7bd88f');
    } else {
      R(9, -10, 1, 10, '#6b5a42');
      R(5, -14, 11, 6, '#fff');
      R(5, -14, 11, 1, '#c33');
      R(7, -12, 7, 1, '#c33');
    }
    if (Math.hypot(p.x - me.x, p.y - me.y) < 110) {
      ctx.font = 'bold 7px monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#000';
      ctx.fillText(p.n.slice(0, 30), sx + 1, sy - 21);
      ctx.fillStyle = own ? '#7bd88f' : '#ffd166';
      ctx.fillText(p.n.slice(0, 30), sx, sy - 22);
      if (!own) {
        ctx.fillStyle = '#fff';
        ctx.fillText(_t('FOR SALE ${0}', p.price), sx, sy - 29);
      }
    }
  }
}
function drawMamas() {
  ctx.font = 'bold 7px monospace';
  ctx.textAlign = 'center';
  MAMAS.forEach((m, i) => {
    const p = mamaPos(m);
    if (!p) return;
    const sx = Math.round(p.x - CX),
      sy = Math.round(p.y - CY);
    if (sx < -20 || sx > VW + 20 || sy < -30 || sy > VH + 20) return;
    const b = Math.round(Math.sin(S.anim * 5 + i)),
      R = (x, y, w, h, c) => {
        ctx.fillStyle = c;
        ctx.fillRect(sx + x, sy + y + b, w, h);
      };
    ctx.fillStyle = 'rgba(20,10,30,.3)';
    ctx.fillRect(sx - 3, sy + 3, 7, 2);
    if (FEM()) {
      R(-2, -3, 5, 5, m.col);
      R(-2, 2, 2, 3, '#2a2a3a');
      R(1, 2, 2, 3, '#2a2a3a');
      R(-4, -3, 2, 4, m.col);
      R(3, -3, 2, 4, m.col);
      R(-1, -6, 3, 3, SKINS[(i + 1) % 5]);
      R(-1, -7, 3, 2, i % 2 ? '#2a1a10' : '#1b1010');
    } else {
      R(-2, -2, 5, 6, m.col);
      R(-3, 2, 7, 2, m.col);
      R(-1, -5, 3, 3, '#d9a066');
      R(-1, -6, 3, 2, '#1b1010');
      R(-2, -5, 1, 4, '#1b1010');
    }
    ctx.fillStyle = '#ff4f8a';
    if ((S.aff[m.id] || 0) >= 30) {
      ctx.fillRect(sx - 2, sy - 12 + b, 2, 2);
      ctx.fillRect(sx + 1, sy - 12 + b, 2, 2);
      ctx.fillRect(sx - 1, sy - 10 + b, 3, 2);
    }
    if (Math.hypot(p.x - me.x, p.y - me.y) < 90) {
      ctx.fillStyle = '#000';
      ctx.fillText(m.name, sx + 1, sy + 13);
      ctx.fillStyle = '#ffb3d9';
      ctx.fillText(m.name, sx, sy + 12);
    }
  });
}
