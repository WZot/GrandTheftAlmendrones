// The newspaper "El Mensajero de La Habana": a small daily paper (1 peso) and a bigger weekend edition (3 pesos), sold by the
// newspaper boys (26d-vendors.js). The paper tells what happened yesterday: the radio bulletins of the last days (plog), the player's
// own numbers (dl: totals at the end of each day) and the taxi drivers' ranking. Day 1 of the game is Monday 6 June 1994.
// Called by: vendorTalk (paperTalk), update loop (paperTick), bulletin (paperLog), the pause menu button (openPaper), key handler (closePaper).
// Depends on: S, CH, cars, LANG, showTalk, toast, sfxCash, fuelPrice, $.

// The date of game day 1.
const PAPER_START = Date.UTC(1994, 5, 6);
const DOW_ES = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
const DOW_EN = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MON_ES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const MON_EN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const SIGNS = [
  ['Aries', 'Aries'],
  ['Tauro', 'Taurus'],
  ['Géminis', 'Gemini'],
  ['Cáncer', 'Cancer'],
  ['Leo', 'Leo'],
  ['Virgo', 'Virgo'],
  ['Libra', 'Libra'],
  ['Escorpio', 'Scorpio'],
  ['Sagitario', 'Sagittarius'],
  ['Capricornio', 'Capricorn'],
  ['Acuario', 'Aquarius'],
  ['Piscis', 'Pisces']
];
// Headlines for a day with no news on the radio: [headline es, en, deck es, en].
const PAPER_HEADS = [
  ['Llegan cinco mil bicicletas chinas al puerto', 'Five thousand Chinese bicycles arrive at the port', 'Se repartirán por los centros de trabajo. Ahora sí hay con qué moverse, dijo un vecino que no recibió ninguna.', 'Now there is something to get around on, said a neighbour who did not get one.'],
  ['Se pide ahorrar electricidad entre las seis y las diez de la noche', 'Residents asked to save electricity from six to ten at night', 'Los expertos recomiendan la vela, la conversación y el dominó. Los vecinos ya lo practican.', 'Experts recommend candles, conversation and dominoes. Neighbours already do.'],
  ['Abren los mercados agropecuarios: precios a la vista', 'Farmers\' markets open: prices on display', 'Los productores traen viandas, frutas y gallinas. Los clientes traen paciencia y una jaba vacía.', 'Growers bring roots, fruit and hens. Customers bring patience and an empty bag.'],
  ['El Malecón amanece lleno de pescadores', 'The Malecón wakes up full of fishermen', 'Con una línea y un anzuelo, medio barrio asegura la comida del día. El mar, por ahora, coopera.', 'With a line and a hook half the neighbourhood secures the day\'s meal. For now the sea cooperates.'],
  ['Los choferes de La Habana, entre la gasolina y la paciencia', 'Havana\'s drivers, between fuel and patience', 'Un almendrón rueda hoy con piezas de cuatro países y la fe de un santo. Nadie sabe cómo.', 'An almendrón runs today on parts from four countries and the faith of a saint. Nobody knows how.'],
  ['Restauran otra fachada en La Habana Vieja', 'Another facade restored in Old Havana', 'Los vecinos aplauden los andamios. Los andamios aplauden a los vecinos. Nadie aplaude a la lluvia.', 'Neighbours applaud the scaffolding. The scaffolding applauds the neighbours. Nobody applauds the rain.'],
  ['Feria del libro: colas más largas que en el pan', 'Book fair: queues longer than at the bakery', 'El público busca novelas, poemas y papel para envolver. Los tres se agotan.', 'The public looks for novels, poems and wrapping paper. All three sell out.'],
  ['Se inaugura una cafetería: abre a las nueve, cierra a las diez', 'A new café opens: open at nine, closed at ten', 'Hubo café, hubo colas y hubo discursos. Faltó azúcar y sobró entusiasmo.', 'There was coffee, queues and speeches. Sugar was short, enthusiasm was not.']
];
// Lines under a headline that comes from the radio news: [es, en].
const PAPER_DECKS = [
  ['Los vecinos lo comentaron toda la noche en los portales, entre café, ron y mucha opinión.', 'The neighbours talked about it all night on the porches, over coffee, rum and plenty of opinion.'],
  ['Las autoridades piden calma. Los vecinos piden más detalles.', 'The authorities ask for calm. The neighbours ask for more details.'],
  ['En la cola del pan ya nadie hablaba de otra cosa.', 'In the bread queue nobody talked about anything else.'],
  ['«Yo lo vi todo», aseguraron al menos treinta personas que estaban en otra parte.', '"I saw it all," said at least thirty people who were somewhere else.']
];
const PAPER_ADS = [
  ['Se vende almendrón del 55, sin motor pero con mucho cariño. Preguntar por Chicho.', 'For sale: \'55 almendrón, no engine but with a lot of love. Ask for Chicho.'],
  ['Cambio bicicleta china por tres latas de gasolina. Trato serio.', 'Swap Chinese bicycle for three jerry cans of gasoline. Serious offer.'],
  ['Caballero serio busca dama con buen humor y ventilador.', 'Serious gentleman seeks lady with good humour and a fan.'],
  ['Clases de inglés a domicilio. Se paga en jabón.', 'English lessons at home. Paid in soap.'],
  ['Se perdió gallo de pelea, responde al nombre de Chancleta. Gratificación.', 'Lost: fighting cock, answers to the name Chancleta. Reward.'],
  ['Arreglo todo menos lo que no se puede arreglar. Preguntar por «El que arregla todo».', 'I fix everything except what cannot be fixed. Ask for "the man who fixes everything".'],
  ['Se alquila cuarto con vista al mar (si te paras en la mesa).', 'Room for rent with a sea view (if you stand on the table).'],
  ['Cambio casete de Los Van Van por pilas de radio.', 'Swap a Los Van Van cassette for radio batteries.'],
  ['Vendo ventilador ruso. Funciona con corriente (cuando hay).', 'Russian fan for sale. Runs on electricity (when there is any).'],
  ['Peluquería «La Coqueta»: corte, tinte y chisme, todo incluido.', '"La Coqueta" hair salon: cut, colour and gossip, all included.'],
  ['Se regala gatica. Come de todo menos comida de gato.', 'Kitten free to a good home. Eats everything but cat food.'],
  ['Compro cualquier pieza de Lada. Pago en el acto, o casi.', 'Buying any Lada part. Cash on the spot, or nearly.']
];
const PAPER_STARS = [
  ['Hoy te espera una cola larga. Lleva paciencia y un termo de café.', 'A long queue awaits you today. Bring patience and a flask of coffee.'],
  ['Alguien te debe un favor, pero no lo pagará hoy.', 'Someone owes you a favour, but will not pay it today.'],
  ['El carro arrancará a la primera. Desconfía.', 'The car will start on the first try. Be suspicious.'],
  ['Un desconocido te invitará a un ron. Acepta, pero mira el vaso.', 'A stranger will offer you a rum. Accept, but check the glass.'],
  ['La luz se irá justo cuando más la necesites.', 'The power will go out just when you need it most.'],
  ['Buen día para el amor y para ahorrar gasolina.', 'A good day for love and for saving fuel.'],
  ['Un vecino te contará algo que ya sabías.', 'A neighbour will tell you something you already knew.'],
  ['Cuidado con los charcos y con las promesas.', 'Beware of puddles and of promises.'],
  ['El dinero llega, pero se queda poco.', 'Money arrives, but it does not stay long.'],
  ['Una brisa del Malecón arreglará tu mal humor.', 'A breeze from the Malecón will mend your mood.'],
  ['Hoy el pollo será pescado y nadie lo notará.', 'Today the chicken will be fish, and nobody will notice.'],
  ['Evita discutir de béisbol con los viejos del dominó.', 'Avoid arguing about baseball with the domino veterans.']
];
const PAPER_WEATHER = [
  ['Calor y bochorno, 32 grados. Mar picada en el Malecón.', 'Hot and muggy, 32 degrees. Choppy sea along the Malecón.'],
  ['Cielo despejado y brisa del noreste. Buen día para pasear.', 'Clear sky and a northeast breeze. A good day for a walk.'],
  ['Chubascos aislados por la tarde en el Vedado.', 'Isolated showers in the Vedado in the afternoon.'],
  ['Noche calurosa. Se esperan apagones en algunos barrios.', 'A hot night. Blackouts expected in some neighbourhoods.'],
  ['Nublado y húmedo. El mar está tranquilo, el tráfico no.', 'Cloudy and humid. The sea is calm, the traffic is not.']
];
const PAPER_EDIT = [
  ['En tiempos difíciles la solución es inventar. Esta semana el barrio inventó una bomba de agua con el motor de una lavadora. Ojalá el país invente tan rápido.', 'In hard times the answer is to invent. This week the neighbourhood built a water pump from a washing machine motor. If only the country invented so fast.'],
  ['Se habla mucho de resistir. Quien ha empujado un almendrón sin gasolina sabe que resistir también es un verbo de brazos.', 'There is a lot of talk about resisting. Whoever has pushed an almendrón without fuel knows that resisting is also a verb of the arms.'],
  ['Los choferes son la sangre de la ciudad: sin ellos, La Habana sería un cuerpo parado. Pero la sangre, a veces, necesita gasolina.', 'The drivers are the blood of the city: without them Havana would be a body at rest. But blood, sometimes, needs fuel.'],
  ['El Malecón es el sofá de La Habana. Esta semana lo vimos lleno de parejas, pescadores y poetas. Que no falte el mar.', 'The Malecón is Havana\'s sofa. This week we saw it full of couples, fishermen and poets. Let the sea never run out.'],
  ['Apagón, cola, rumor y, aun así, carnaval. Un pueblo que baila con la luz apagada no se rinde.', 'Blackout, queue, rumour and, even so, carnival. A people that dances with the lights off does not give up.']
];
const PAPER_LETTERS = [
  ['¿Por qué las colas son más largas los días que llueve? — Un Mojado, Centro Habana', 'Why are the queues longer on rainy days? — A Wet One, Centro Habana'],
  ['Pido que se arregle el bache de la calle Obispo. Ya tiene nombre y vota. — Doña Mercedes', 'I ask that the pothole on Obispo street be fixed. It already has a name and a vote. — Doña Mercedes'],
  ['El taxista que me dejó en la esquina equivocada: te perdono, pero no te saludo. — Una Señora', 'To the driver who left me on the wrong corner: I forgive you, but I will not greet you. — A Lady'],
  ['Mi gallo canta a las tres de la mañana. Los vecinos dicen que es culpa mía. — Anónimo', 'My rooster crows at three in the morning. The neighbours say it is my fault. — Anonymous'],
  ['¿Alguien tiene una pila de radio? A cambio, mi eterno agradecimiento. — Pepe, Vedado', 'Does anybody have a radio battery? In return, my eternal gratitude. — Pepe, Vedado']
];
const PAPER_RECIPES = [
  ['Bistec de cáscara de toronja: hierve la cáscara, sazona con ajo y fríe. Sabe a bistec si cierras los ojos.', 'Grapefruit-peel steak: boil the peel, season with garlic and fry. Tastes like steak if you close your eyes.'],
  ['Picadillo de plátano: ralla el plátano verde, sofríe con cebolla y comino. Rinde para toda la familia.', 'Plantain picadillo: grate green plantain, fry with onion and cumin. Feeds the whole family.'],
  ['Refresco de limón sin azúcar: mucho limón, mucha agua y mucho optimismo.', 'Lemonade without sugar: lots of lemon, lots of water and lots of optimism.']
];
const PAPER_TEAMS = ['Industriales', 'Habana', 'Santiago de Cuba', 'Pinar del Río', 'Villa Clara', 'Matanzas'];
/**
 * Seeded random numbers (mulberry32), so an issue reads the same every time it is opened.
 * @param {number} seed Any integer. @returns {function(): number} A function giving numbers from 0 up to 1.
 */
function paperRng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
/** @param {string} s Text. @returns {string} The text safe to put in HTML. */
function pex(s) {
  return String(s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'})[c]);
}
/** @param {string[]} p A [Spanish, English] pair. @returns {string} The text in the current language, safe for HTML. */
function PP(p) {
  return pex(LANG === 'es' ? p[0] : p[1]);
}
/** @returns {number} The game day (day 1 is the first day). */
function dayNo() {
  return 1 + Math.floor((S.startHour + S.clock / 15) / 24);
}
/** @param {number} day Game day. @returns {Date} The calendar date of that day (UTC). */
function paperDate(day) {
  return new Date(PAPER_START + (day - 1) * 864e5);
}
/** @param {number} day Game day. @returns {boolean} True on Saturday and Sunday: the weekend edition. */
function paperIsWeekend(day) {
  const w = paperDate(day).getUTCDay();
  return w === 6 || w === 0;
}
/**
 * Remembers a radio bulletin for the paper (the last 40 are kept).
 * @param {string} es Spanish text. @param {string} en English text. Uses/changes: S.plog.
 */
function paperLog(es, en) {
  if (!S.plog) return;
  const last = S.plog[S.plog.length - 1];
  if (last && last[1] === es) return;
  S.plog.push([dayNo(), String(es).slice(0, 200), String(en).slice(0, 200)]);
  if (S.plog.length > 40) S.plog.shift();
}
/**
 * Each frame: when a new game day has begun, stores the totals at the end of the day (S.dl) for the paper.
 * Record: [day, fares, earned, jails, money, fleet earnings, dates, missions done]. At most 16 days are kept.
 * Uses/changes: S.dl, S.dayLast.
 */
function paperTick() {
  const d = dayNo();
  if (!(S.dayLast < d)) return;
  if (d - S.dayLast > 20) S.dayLast = d - 20;
  while (S.dayLast < d) {
    S.dl.push([
      S.dayLast,
      S.delivered || 0,
      S.earned || 0,
      S.jails || 0,
      Math.max(0, S.money),
      S.fleetEarn || 0,
      S.dates || 0,
      Object.keys(S.done || {}).length
    ]);
    if (S.dl.length > 16) S.dl.shift();
    S.dayLast++;
  }
}
/**
 * What happened during one day, from the end-of-day totals.
 * @param {number} day Game day. @returns {{fares:number,earn:number,jails:number,fleet:number,dates:number,missions:number}|null} Null if unknown.
 */
function paperDayStat(day) {
  const a = S.dl.find(r => r[0] === day),
    b = day <= 1 ? [0, 0, 0, 0, 0, 0, 0, 0] : S.dl.find(r => r[0] === day - 1);
  if (!a || !b) return null;
  return {
    fares: a[1] - b[1],
    earn: Math.round(a[2] - b[2]),
    jails: a[3] - b[3],
    fleet: Math.round(a[5] - b[5]),
    dates: a[6] - b[6],
    missions: a[7] - b[7]
  };
}
/**
 * The totals of the seven days before a given day.
 * @param {number} day Game day. @returns {{fares:number,earn:number,jails:number,fleet:number,dates:number,missions:number,n:number}}
 */
function paperWeekStat(day) {
  const t = {fares: 0, earn: 0, jails: 0, fleet: 0, dates: 0, missions: 0, n: 0};
  for (let d = Math.max(1, day - 7); d < day; d++) {
    const s = paperDayStat(d);
    if (!s) continue;
    t.n++;
    for (const k in s) t[k] += s[k];
  }
  return t;
}
/**
 * The bulletins of the last days, newest last, without repeats.
 * @param {number} from First day to include. @returns {string[][]} Entries [day, es, en].
 */
function paperNews(from) {
  const seen = {};
  return S.plog.filter(r => r[0] >= from && !seen[r[1]] && (seen[r[1]] = 1));
}
/**
 * The masthead: title, date line and price.
 * @param {number} day Game day. @param {boolean} wk True for the weekend edition. @returns {string} HTML.
 */
function paperMast(day, wk) {
  const dt = paperDate(day),
    es = DOW_ES[dt.getUTCDay()] + ' ' + dt.getUTCDate() + ' de ' + MON_ES[dt.getUTCMonth()] + ' de ' + dt.getUTCFullYear(),
    en = DOW_EN[dt.getUTCDay()] + ' ' + dt.getUTCDate() + ' ' + MON_EN[dt.getUTCMonth()] + ' ' + dt.getUTCFullYear();
  return (
    '<div class="mast"><div class="ears"><span>' +
    pex(LANG === 'es' ? 'Año XXXV · No. ' : 'Year XXXV · No. ') +
    (8000 + day) +
    '</span><span>' +
    pex(wk ? VL('Edición de fin de semana', 'Weekend edition') : VL('Edición diaria', 'Daily edition')) +
    '</span><span>' +
    pex(wk ? VL('3 pesos', '3 pesos') : VL('1 peso', '1 peso')) +
    '</span></div><h1>El Mensajero</h1><div class="sub">' +
    pex(VL('de La Habana', 'of Havana')) +
    '</div><div class="date">' +
    pex(LANG === 'es' ? es : en) +
    '</div></div>'
  );
}
/** @param {string} title Box heading. @param {string} body HTML. @param {string} [cls] Extra class. @returns {string} HTML. */
function paperBox(title, body, cls) {
  return '<div class="box ' + (cls || '') + '"><h4>' + pex(title) + '</h4>' + body + '</div>';
}
/**
 * The taxi report: what the player did yesterday (or in the last seven days).
 * @param {object|null} st Stat object from paperDayStat or paperWeekStat. @param {boolean} wk Weekly text.
 * @returns {string} HTML paragraph.
 */
function paperReport(st, wk) {
  const who = CH.name ? pex(CH.name) : '',
    sub = who ? VL('El chofer ' + who, 'Driver ' + who) : VL('El chofer', 'The driver');
  if (!st || (wk && !st.n)) return '<p>' + pex(VL('Esta edición no tiene datos del taxi. El cronista estaba haciendo cola.', 'This issue has no taxi figures. The reporter was standing in a queue.')) + '</p>';
  const when = wk ? VL('en la semana', 'this week') : VL('ayer', 'yesterday');
  let h;
  if (st.fares > 0)
    h = VL(
      sub + ' hizo ' + st.fares + ' viaje' + (st.fares === 1 ? '' : 's') + ' ' + when + ' y ganó $' + st.earn + ' en el taxi.',
      sub + ' made ' + st.fares + ' trip' + (st.fares === 1 ? '' : 's') + ' ' + when + ' and earned $' + st.earn + ' in the cab.'
    );
  else
    h = VL(
      sub + ' no hizo ni un viaje ' + when + '. ¿Se habrá enfermado el almendrón?',
      sub + ' did not make a single trip ' + when + '. Has the almendrón fallen ill?'
    );
  if (st.fleet > 0) h += ' ' + VL('La flota aportó $' + st.fleet + '.', 'The fleet added $' + st.fleet + '.');
  if (st.missions > 0) h += ' ' + VL('Se cumplieron ' + st.missions + ' encargo' + (st.missions === 1 ? '' : 's') + '.', st.missions + ' job' + (st.missions === 1 ? ' was' : 's were') + ' done.');
  if (st.dates > 0) h += ' ' + VL('Hubo ' + st.dates + ' cita' + (st.dates === 1 ? '' : 's') + ' romántica' + (st.dates === 1 ? '' : 's') + ', según los vecinos.', 'There ' + (st.dates === 1 ? 'was a romantic date' : 'were ' + st.dates + ' romantic dates') + ', say the neighbours.');
  if (st.jails > 0) h += ' ' + VL('Pasó ' + (st.jails === 1 ? 'una noche' : st.jails + ' noches') + ' en el calabozo.', 'Spent ' + (st.jails === 1 ? 'a night' : st.jails + ' nights') + ' in the cells.');
  return '<p>' + h + '</p>';
}
/**
 * The ranking of the taxi drivers by money earned (rivals and the player, totals so far).
 * @returns {string} HTML table.
 */
function paperRanking() {
  const rows = cars
    .filter(c => c.kind === 'rival' && c.st)
    .map(c => ({n: c.st.name, f: c.st.fares, e: Math.floor(c.st.earn)}));
  rows.push({n: (CH.name || '?') + ' ★', f: S.delivered, e: Math.floor(S.earned), me: 1});
  rows.sort((a, b) => b.e - a.e);
  return (
    '<table class="rank">' +
    rows.map((r, i) => '<tr' + (r.me ? ' class="me"' : '') + '><td>' + (i + 1) + '.</td><td>' + pex(r.n) + '</td><td>' + r.f + '</td><td>$' + r.e + '</td></tr>').join('') +
    '</table>'
  );
}
// The photos already made, by day: {url, where}.
const paperShots = {};
/**
 * The photo of an issue: the game itself drawn at one of the landmarks, in daylight, and cut out of the canvas. The landmark and the
 * framing are chosen from the day, so the same issue always has the same photo, wherever the player is. The camera, the clock and
 * the blackout are put back at once and the next frame draws the normal view again.
 * @param {number} day Game day of the issue. @returns {{url:string,where:string}|null} Null if the canvas cannot be read.
 * Uses/changes: paperShots; briefly S.cam, S.shake, S.clock, S.apagonT; draws on the game canvas through render().
 */
function paperShot(day) {
  if (paperShots[day]) return paperShots[day];
  const keep = {x: S.cam.x, y: S.cam.y, sh: S.shake, clock: S.clock, ap: S.apagonT};
  try {
    const rn = paperRng(day * 104729 + 5),
      lm = LMS[Math.floor(rn() * LMS.length)],
      w = Math.min(300, cv.width),
      h = Math.round(w * 0.56),
      o = document.createElement('canvas');
    S.cam.x = lm.x + (rn() - 0.5) * 70;
    S.cam.y = lm.y + (rn() - 0.5) * 50;
    S.shake = 0;
    S.apagonT = 0;
    S.clock = 15 * ((((13 - S.startHour) % 24) + 24) % 24) + 15 * 24 * Math.floor(S.clock / 360);
    render();
    o.width = w;
    o.height = h;
    o.getContext('2d').drawImage(cv, Math.round((cv.width - w) / 2), Math.round((cv.height - h) / 2), w, h, 0, 0, w, h);
    const url = o.toDataURL('image/jpeg', 0.82);
    if (url.length > 200) paperShots[day] = {url, where: lm.name};
  } catch (e) {}
  S.cam.x = keep.x;
  S.cam.y = keep.y;
  S.shake = keep.sh;
  S.clock = keep.clock;
  S.apagonT = keep.ap;
  try {
    render();
  } catch (e) {}
  return paperShots[day] || null;
}
/**
 * The photo and its caption.
 * @param {number} day Game day of the issue. @returns {string} HTML, or an empty string if there is no photo.
 */
function paperPhoto(day) {
  const s = paperShot(day);
  return s
    ? '<div class="photo"><img alt="" src="' + s.url + '"></div><div class="cap">' + pex(VL('Foto del día: ' + s.where + '.', 'Photo of the day: ' + s.where + '.')) + '</div>'
    : '';
}
/**
 * Builds the HTML of one issue.
 * @param {number} day The day of the issue. @returns {string} HTML for #paperBody.
 * Uses: S.dl, S.plog, cars (the ranking), CH, fuelPrice.
 */
function paperIssue(day) {
  const wk = paperIsWeekend(day),
    rn = paperRng(day * 7919 + 13),
    shuf = a => a.map(v => [rn(), v]).sort((x, y) => x[0] - y[0]).map(x => x[1]),
    news = paperNews(wk ? day - 7 : day - 1),
    gen = PAPER_HEADS[Math.floor(rn() * PAPER_HEADS.length)],
    top = news.length ? news[news.length - 1] : null,
    deck = PAPER_DECKS[Math.floor(rn() * PAPER_DECKS.length)],
    head = top ? [top[1], top[2], deck[0], deck[1]] : gen,
    ads = shuf(PAPER_ADS),
    stars = shuf(PAPER_STARS),
    fuel = fuelPrice(),
    rate = 95 + Math.floor(rn() * 40);
  let h = '<div class="sheet' + (wk ? ' wk' : '') + '">' + paperMast(day, wk);
  if (wk) h += '<div class="stamp">' + pex(VL('Edición especial', 'Special edition')) + '</div>';
  h += '<div class="hl"><h2>' + PP(head.slice(0, 2)) + '</h2><p class="deck">' + PP(head.slice(2)) + '</p></div>';
  const prices =
    '<p>' +
    pex(VL('Gasolina: $' + fuel + ' por punto de tanque' + (S.shortage > 0 ? ' (hay escasez)' : '') + '.', 'Petrol: $' + fuel + ' per tank point' + (S.shortage > 0 ? ' (shortage)' : '') + '.')) +
    '</p><p>' +
    pex(VL('El dólar en la calle: ' + rate + ' pesos.', 'The dollar on the street: ' + rate + ' pesos.')) +
    '</p>';
  const weather = '<p>' + PP(PAPER_WEATHER[Math.floor(rn() * PAPER_WEATHER.length)]) + '</p>';
  if (!wk) {
    h += paperPhoto(day);
    h += paperBox(VL('El taxi', 'The cab'), paperReport(paperDayStat(day - 1), false));
    if (news.length > 1)
      h += paperBox(
        VL('En breve', 'In brief'),
        news.slice(-4, -1).reverse().map(r => '<p>' + pex(LANG === 'es' ? r[1] : r[2]) + '</p>').join('')
      );
    h += paperBox(VL('El tiempo y los precios', 'Weather and prices'), weather + prices);
    h += paperBox(VL('Anuncios', 'Classifieds'), ads.slice(0, 2).map(a => '<p>' + PP(a) + '</p>').join(''));
    h += paperBox(VL('Horóscopo', 'Horoscope'), '<p><b>' + pex(SIGNS[day % 12][LANG === 'es' ? 0 : 1]) + '.</b> ' + PP(stars[0]) + '</p><p><b>' + pex(SIGNS[(day + 5) % 12][LANG === 'es' ? 0 : 1]) + '.</b> ' + PP(stars[1]) + '</p>');
  } else {
    const wsc = paperWeekStat(day),
      t1 = PAPER_TEAMS[Math.floor(rn() * 6)],
      t2 = PAPER_TEAMS[(PAPER_TEAMS.indexOf(t1) + 1 + Math.floor(rn() * 5)) % 6],
      s1 = 1 + Math.floor(rn() * 9),
      s2 = Math.floor(rn() * 8),
      s3 = 1 + Math.floor(rn() * 7),
      s4 = Math.floor(rn() * 7),
      t3 = PAPER_TEAMS[(PAPER_TEAMS.indexOf(t1) + 2) % 6],
      t4 = PAPER_TEAMS[(PAPER_TEAMS.indexOf(t1) + 3) % 6];
    h += '<div class="cols">' + paperPhoto(day);
    h += paperBox(VL('Informe del taxi de la semana', 'The week in the cab'), paperReport(wsc, true));
    h += paperBox(VL('Los choferes de la semana', 'The drivers of the week'), paperRanking() + '<p class="fine">' + pex(VL('Totales hasta hoy.', 'Totals so far.')) + '</p>');
    if (news.length)
      h += paperBox(
        VL('Esta semana en la ciudad', 'This week in the city'),
        news.slice(-6).reverse().map(r => '<p>' + pex(LANG === 'es' ? r[1] : r[2]) + '</p>').join('')
      );
    const ed = PAPER_EDIT[Math.floor(rn() * PAPER_EDIT.length)];
    h += paperBox(VL('Editorial', 'Editorial'), '<p><i>' + PP(ed) + '</i></p>');
    h += paperBox(
      VL('Béisbol', 'Baseball'),
      '<p>' + pex(t1 + ' ' + s1 + ', ' + t2 + ' ' + s2) + '</p><p>' + pex(t3 + ' ' + s3 + ', ' + t4 + ' ' + s4) + '</p><p class="fine">' + pex(VL('El estadio, lleno. Los vecinos, también de opiniones.', 'The stadium was full. So were the neighbours, of opinions.')) + '</p>'
    );
    h += paperBox(VL('Cartas al director', 'Letters to the editor'), shuf(PAPER_LETTERS).slice(0, 2).map(a => '<p>' + PP(a) + '</p>').join(''));
    h += paperBox(VL('Cartelera', 'What is on'), '<p>' + pex(VL('Sábado: baile en el Salón Rosado, entrada 5 pesos.', 'Saturday: dance at the Salón Rosado, 5 pesos.')) + '</p><p>' + pex(VL('Domingo: fiesta del barrio y chiringuito en la playa, desde el mediodía.', 'Sunday: neighbourhood party and the beach bar, from noon.')) + '</p><p>' + pex(VL('Al caer la tarde, comparsa por la ciudad (si no hay apagón).', 'At dusk, a conga line through the city (if there is no blackout).')) + '</p>');
    h += paperBox(VL('Receta de la semana', 'Recipe of the week'), '<p>' + PP(PAPER_RECIPES[Math.floor(rn() * PAPER_RECIPES.length)]) + '</p>');
    h += paperBox(VL('El tiempo y los precios', 'Weather and prices'), weather + prices);
    h += paperBox(VL('Anuncios clasificados', 'Classifieds'), ads.slice(0, 5).map(a => '<p>' + PP(a) + '</p>').join(''));
    h += paperBox(
      VL('Horóscopo', 'Horoscope'),
      SIGNS.map((sg, i) => '<p><b>' + pex(sg[LANG === 'es' ? 0 : 1]) + '.</b> ' + PP(stars[i % stars.length]) + '</p>').join('')
    );
    h += '</div>';
  }
  return h + '<div class="foot">' + pex(VL('El Mensajero de La Habana · Una voz del barrio · Imprime la tinta que alcance', 'El Mensajero de La Habana · A voice of the neighbourhood · Printed with whatever ink is left')) + '</div></div>';
}
/**
 * Opens the paper of a day.
 * @param {number} day Game day of the issue. @returns {void}
 * Uses/changes: S.mode becomes 'paper'; fills #paperBody; shows #paper and hides the pause menu.
 */
function openPaper(day) {
  if (S.mode !== 'play' && S.mode !== 'paused' && S.mode !== 'talk') return;
  if (!(day >= 1)) {
    toast(VL('Compra un periódico a un voceador primero.', 'Buy a paper from a newspaper boy first.'), 'warn');
    return;
  }
  paperShot(day);
  S.mode = 'paper';
  $('talk').classList.add('hidden');
  $('pause').classList.add('hidden');
  $('paperBody').innerHTML = paperIssue(day);
  $('paperBody').scrollTop = 0;
  $('paper').classList.remove('hidden');
}
/** Closes the paper and goes back to the game. Uses/changes: S.mode, DOM. */
function closePaper() {
  $('paper').classList.add('hidden');
  S.mode = 'play';
}
/**
 * The newspaper boy's dialog: buy today's paper (1 peso, weekend edition 3 pesos) or read the one already bought today again.
 * @param {object} n The NPC. Uses/changes: S.money, S.paperD.
 */
function paperTalk(n) {
  const day = dayNo(),
    wk = paperIsWeekend(day),
    price = wk ? 3 : 1,
    have = S.paperD === day;
  showTalk(
    VL('El voceador', 'The newspaper boy'),
    VQ(
      wk ? '¡El Mensajero, edición del fin de semana! ¡Más páginas, más chisme, tres pesos nada más!' : '¡El Mensajero! ¡Lea las noticias de ayer, y los anuncios de hoy! Un peso, compañero.',
      wk ? 'The weekend edition! More pages, more gossip, only three pesos!' : 'Read yesterday\'s news and today\'s ads! One peso, comrade.'
    ),
    [
      have
        ? {label: VL('Leer otra vez', 'Read again'), fn: () => openPaper(day)}
        : {
            label: VL('Comprar el periódico $' + price, 'Buy the paper $' + price),
            dis: S.money < price,
            fn: () => {
              S.money -= price;
              S.paperD = day;
              sfxCash();
              openPaper(day);
            }
          },
      {label: VL('No, gracias', 'No, thanks'), pink: 1}
    ]
  );
}
