/* ==================== English glosses for Spanish speech ==================== */
// In English mode, lines that characters say in Spanish get an English translation next to them, so the dates and talks
// stay playable without Spanish. In Spanish mode nothing is added. Keys are the exact Spanish lines (also the female-player
// variants); a key with {0} or {1} matches any text in that place. Looked up by gloss(), which showTalk() (23-talk.js) and
// toast() (33-hud.js) call. tools/gloss-check.js lists quoted Spanish lines in the source that have no entry here.
const GLOSS = {
  'Todavía hay luz, señor. Salimos de noche, cuando la guardia no ve bien.':
    'There is still light, sir. We leave at night, when the guard cannot see well.',
  '¡Mira qué elegancia, compadre! Ni en La Habana de antes.':
    'Look at that elegance, pal! Not even in the Havana of old.',
  '¡Con ese porte te dejan pasar hasta en el Tropicana!': "With that bearing they'd let you into the Tropicana!",
  '¡Ese sí sabe vestirse, mi hermano!': 'That one knows how to dress, brother!',
  '¡Ese motor suena como una olla de presión!': 'That engine sounds like a pressure cooker!',
  '¡Llévalo al cementerio de carros, compay!': 'Take it to the car graveyard, pal!',
  '¡Eso echa más humo que una locomotora!': 'That puts out more smoke than a locomotive!',
  '¡Mi abuelo tenía un reloj más fiable que ese carro!': 'My grandfather had a watch more reliable than that car!',
  '¡Se te cae a pedazos, asere!': "It's falling apart on you, buddy!",
  '¡Ese carro necesita cariño, mi hermano!': 'That car needs some love, brother!',
  '¡Oye, ese motor está pidiendo auxilio!': 'Hey, that engine is calling for help!',
  '¡Dale un arreglito a ese almendrón, que se queja!': 'Give that almendrón a little fix, it is complaining!',
  '¡Qué bien suena ese motor, compadre!': 'That engine sounds great, pal!',
  '¡Ese almendrón está como nuevo!': 'That almendrón looks brand new!',
  '¡Este sí que lo cuida, qué belleza!': 'This one really takes care of it, what a beauty!',
  '¡Se te ahogó, mi hermano! ¡Empuja!': 'It stalled on you, brother! Push!',
  '¡Ábrele el capó y échale una oración!': 'Open the hood and say a prayer!',
  '¡Oye, que ya vas en vapor!': "Hey, you're running on fumes!",
  '¡Busca gasolina, que el tanque llora!': 'Find some gas, the tank is crying!',
  '¡Ese caballo trabaja más que el ministro!': 'That horse works harder than the minister!',
  '¡Dale zanahorias, que no hay gasolina!': "Give him carrots, there's no gasoline!",
  '¡Cuidado, que ahí va un ministro!': 'Careful, there goes a minister!',
  '¡Ese carro es del Palacio, compay!': 'That car is from the Palace, pal!',
  '¡Viva el amor, compadre!': 'Long live love, pal!',
  '¡Ese carro huele a boda!': 'That car smells like a wedding!',
  '¡Ese carro no es tuyo, ¿verdad?!': "That car isn't yours, is it?!",
  '¡Mira quién maneja… con prisa!': "Look who's driving… in a hurry!",
  '¡Compañero, ese traje lo usó mi tío en el 59!': 'Comrade, my uncle wore that suit in 59!',
  '¡Ese sombrero ya vio tiempos mejores!': 'That hat has seen better days!',
  '¡Qué apagón, compadre! No se ve ni el almendrón!': 'What a blackout, pal! You cannot even see the almendrón!',
  '¡Con esta oscuridad hasta el farol tiene miedo!': 'In this darkness even the streetlight is scared!',
  '¡Ese taxi va más lleno que la guagua!': 'That taxi is more packed than the bus!',
  '¡Que no se rompa el eje, que van seis!': "Don't let the axle break, there are six of them!",
  '¡Corre, que viene la policía!': 'Run, the police are coming!',
  '¡Eso, huye, que tú puedes!': 'That is it, run, you can do it!',
  'Una delegación extranjera visita La Habana y quieren verlo todo. Tres paradas, una foto en cada una, y ni un frenazo. Es gente muy fina.':
    'A foreign delegation is visiting Havana and wants to see everything. Three stops, a photo at each, and not a single hard brake. They are very refined people.',
  'Este sobre no ha pasado por ninguna oficina. Si ve una patrulla, usted no me conoce. Y llegue a tiempo, compañero.':
    'This envelope has not been through any office. If you see a patrol, you do not know me. And arrive on time, comrade.',
  'El Ministro sale en su coche. Sígalo de cerca, que lo vean a usted detrás, hasta el destino. Con la policía encima, ni se acerque.':
    'The Minister is leaving in his car. Follow close, let them see you behind him, all the way to the destination. With the police on you, do not even come near.',
  'Un técnico quiere irse del país. Oficialmente usted nunca lo vio. El ejército lo busca con un helicóptero. Escóndase en un garaje o un patio si lo ve.':
    'A technician wants to leave the country. Officially you never saw him. The army is looking for him with a helicopter. Hide in a garage or a yard if you see it.',
  'El coche es suyo, compañero. Cuídelo; en estos tiempos nadie regala nada. Por ahora no hay más trabajo, pero el Palacio no olvida.':
    'The car is yours, comrade. Look after it; in these times nobody gives anything away. There is no more work for now, but the Palace does not forget.',
  'Esto no me conviene.': 'This does not suit me.',
  'Alto ahí, compañero. El Palacio no es un parque. Bueno… hoy sí.':
    'Halt, comrade. The Palace is not a park. Well… today it is.',
  'Los carros oficiales no tienen gasolina, pero la guardia sigue en pie.':
    'The official cars have no petrol, but the guard still stands.',
  'Si quiere hablar con alguien, el secretario está en la plaza. Y no toque los carros.':
    'If you want to talk to someone, the secretary is on the forecourt. And do not touch the cars.',
  'El coche es suyo, compañero. Cuídelo; en estos tiempos nadie regala nada.':
    'The car is yours, comrade. Look after it; in these times nobody gives anything away.',
  'Por los servicios prestados… este coche queda a su disposición. Está en el taller de Chicho. Sin preguntas, compañero.':
    "For services rendered… this car is at your disposal. It is at Chicho's garage. No questions, comrade.",
  'El funcionario ya lo espera en la puerta, compañero. No lo haga esperar.':
    'The official is already waiting for you at the gate, comrade. Do not keep him waiting.',
  'Compañero, el Palacio necesita choferes de confianza. Los carros oficiales no tienen gasolina… ni repuestos. Lleve a un funcionario sin un solo golpe y hablamos.':
    'Comrade, the Palace needs drivers it can trust. The official cars have no petrol… or spare parts. Take an official without a single bump and we will talk.',
  'El compañero quedó satisfecho. Tengo otro para usted.': 'The comrade was satisfied. I have another one for you.',
  'Una más, y el coche oficial es suyo. Aunque sea prestado.':
    'One more, and the official car is yours. Even if only on loan.',
  'Con ese carro robado no. Aquí no entra nadie sospechoso.':
    'Not with that stolen car. Nobody suspicious comes in here.',
  'Sin permiso en regla no hay Palacio.': 'No Palace without a proper permit.',
  'Con la policía detrás, tampoco. Venga cuando se enfríe.':
    'Not with the police behind you, either. Come back when it cools down.',
  'Primero deje a sus pasajeros, compañero.': 'Drop your passengers first, comrade.',
  'NO DEBERÍAS HABER ENCONTRADO ESTO.': 'YOU WERE NOT SUPPOSED TO FIND THIS.',
  'Una lata de gasolina… <b>${0}</b>. Precio justo, compadre.': 'A can of gasoline… <b>${0}</b>. Fair price, friend.',
  '¡Bienvenido al Zoológico! El elefante se llama Pancho. La jirafa no tiene nombre: está muy alta para oírnos.':
    'Welcome to the Zoo! The elephant is called Pancho. The giraffe has no name: she is too tall to hear us.',
  'Pancho llegó en el 61 y nunca se fue. Los monos se escapan cada mes y siempre vuelven a la hora de comer.':
    "Pancho arrived in '61 and never left. The monkeys escape every month and always come back for lunch.",
  'Una turista con dinero espera en {0}.': 'A tourist with money is waiting at {0}.',
  'Esto no se lo cuentes a nadie.': "Don't tell anyone about this.",
  'Psst. Gasolina, mi hermano. Sin cola, sin ración, sin preguntas. Lata de treinta litros.':
    'Psst. Petrol, brother. No queue, no ration, no questions. A thirty-litre can.',

  'Aquí solo compramos carros que no son tuyos, hermano.': "We only buy cars that aren't yours, brother.",
  '¿Qué traes, hermano? Sin preguntas… casi.': 'What have you brought, brother? No questions asked… almost.',
  'Documentos, compañero. Ay, qué problema… tal vez podemos <i>resolverlo</i>.':
    'Papers, comrade. Oh, what a problem… maybe we can <i>sort it out</i>.',
  'Documentos, compañera. Ay, qué problema… tal vez podemos <i>resolverlo</i>.':
    'Papers, comrade. Oh, what a problem… maybe we can <i>sort it out</i>.',
  '¿La gallina de Marta? Yo vi algo… pregúntale a Chino, que él lo ve todo.':
    "Marta's chicken? I saw something… ask Chino, he sees everything.",
  '¡Ay, asere! Una gallina pasó corriendo. Dicen que Abuelo Pepe le dio maíz.':
    'Oh, buddy! A chicken ran past. They say Grandpa Pepe gave it corn.',
  'Fifí? Está por la zona, escondida. Mira bien, ¡se mueve rápido!':
    "Fifí? She's around here, hiding. Look carefully, she moves fast!",
  'Se me acabó… ¡se me cayó la última botella!': "I'm out… I dropped the last bottle!",
  'El camión del hielo se descompuso.': 'The ice truck broke down.',
  'El casete se enredó, hermano.': 'The tape got tangled, brother.',
  'Se me quemó el lechón. Pasa por el otro.': 'I burned the roast pig. Try the other seller.',
  '¡Gracias otra vez, compadre! Siempre te debo una.': 'Thanks again, friend! I always owe you one.',
  'Ya tienes una misión en curso: <b>{0}</b>. Termínala primero.':
    'You already have a mission under way: <b>{0}</b>. Finish it first.',
  '¡Helado de mamey, de coco, de guayaba! Dos pesos y se acaba el calor, mi hermano.':
    'Ice cream of mamey, coconut, guava! Two pesos and the heat is over, my brother.',
  '¡Croquetas, pan con lechón y frituras! Cuatro pesos y sales como nuevo.':
    'Croquettes, pork sandwiches and fritters! Four pesos and you leave like new.',
  '¡Cafecito calentico, mi vida! Tres pesos y te quito el sueño.':
    "Nice hot coffee, my dear! Three pesos and I'll chase your sleep away.",
  '¡Tranca! Siéntate, muchacho, que te enseñamos cómo se juega.':
    "Domino! Sit down, kid, we'll show you how it's played.",
  '¡Tranca! Siéntate, muchacha, que te enseñamos cómo se juega.':
    "Domino! Sit down, girl, we'll show you how it's played.",
  '¡Doble nueve y se acabó!': "Double nine and that's the game!",
  '¿Un refrigerador? ¿Un almendrón? ¿Un televisor? Dime qué se rompió y lo arreglo con alambre.':
    "A fridge? A almendrón? A television? Tell me what broke and I'll fix it with wire.",
  '¿El Wi-Fi? Ahora mismo funciona por allá…': 'The Wi-Fi? Right now it works over there…',
  'El más barato vende a ${0}, por allá.': 'The cheapest one sells at ${0}, over there.',
  '¿Fifí? Pregunta con {0}.': 'Fifí? Ask {0}.',
  'Hay un control en {0}. No pases por ahí sin permiso.':
    "There's a checkpoint at {0}. Don't go through there without a permit.",
  'Dicen que el Lada gris del fondo es policía. Ojo.': 'They say the grey Lada at the back is police. Careful.',
  'A Doña Marta se le perdió la gallina, y yo sé dónde está… pero no te lo digo gratis.':
    "Doña Marta lost her chicken, and I know where it is… but I won't tell you for free.",
  'Yaneisy y su prima no se hablan desde el carnaval.': "Yaneisy and her cousin haven't spoken since carnival.",
  'El primo de Chicho vende guayaberas a buen precio.': "Chicho's cousin sells guayabera shirts at a good price.",
  'Hoy hay fiesta en el barrio esta noche. Todo el mundo va.':
    "There's a party in the neighbourhood tonight. Everybody goes.",
  'Casas, cuartos, apartamentos… con papeles (más o menos). ¿Cuánto traes en el bolsillo?':
    'Houses, rooms, apartments… with papers (more or less). How much have you got in your pocket?',
  'Flores, perfume, ron… todo para conquistar, mi hijo.':
    'Flowers, perfume, rum… everything for winning hearts, my son.',
  'Un hombre con estilo abre todas las puertas… y algunos corazones.':
    'A man with style opens every door… and a few hearts.',
  'Me crié en el Vedado. Mi abuela me enseñó el casino antes que a leer.':
    'I grew up in the Vedado. My grandmother taught me casino dancing before reading.',
  'Maykel dice que es mi novio, pero yo no firmé nada. Ya veremos.':
    "Maykel says he's my boyfriend, but I didn't sign anything. We'll see.",
  'Sueño con bailar una rueda de casino en el Malecón con todo el barrio aplaudiendo.':
    'I dream of dancing a casino wheel on the Malecón with the whole neighbourhood clapping.',
  'Yo no me quedo en casa ni un sábado. La música me llama.':
    "I don't stay home on a single Saturday. The music calls me.",
  'Alexei era mi ex… todavía cree que tiene derecho a opinar.': 'Alexei was my ex… he still thinks he has a say.',
  'Algún día cantaré en el Malecón. Mientras, bailo.': "One day I'll sing on the Malecón. Until then, I dance.",
  'Leo poesía en el café. Nadie me entiende, y está bien.':
    "I read poetry at the café. Nobody understands me, and that's fine.",
  'Mi padre era trovador. Me dejó una guitarra sin cuerdas.':
    'My father was a troubadour. He left me a guitar with no strings.',
  'Me gustan los hombres que escuchan más de lo que hablan.': 'I like men who listen more than they talk.',
  'Me gustan las mujeres que escuchan más de lo que hablan.': 'I like women who listen more than they talk.',
  'Viví en Madrid diez años. Volví porque el mar de allá no huele a casa.':
    "I lived in Madrid for ten years. I came back because the sea there doesn't smell like home.",
  'Quien quiera algo conmigo, que tenga estilo… y algo en el bolsillo.':
    'Whoever wants something with me needs style… and something in their pocket.',
  'Quien quiera algo conmigo, que tenga estilo y paciencia.':
    'Whoever wants something with me needs style and patience.',
  'Nací con un tambor en la mano. Mi mamá dice que lloré en clave.':
    'I was born with a drum in my hand. My mom says I cried in clave rhythm.',
  'Aquí nadie se aburre. Y el que se aburre, se va.': 'Nobody gets bored here. And whoever does, leaves.',
  'Un día monto mi propia orquesta. Con trompeta y todo.': "One day I'll start my own orchestra. Trumpet and all.",
  'Mi novio me dejó por teléfono. Cuba me curó rápido.': 'My boyfriend dumped me by phone. Cuba cured me fast.',
  'Mi novia me dejó por teléfono. Cuba me curó rápido.': 'My girlfriend dumped me by phone. Cuba cured me fast.',
  'No sé si me voy a ir. Si encuentro un motivo para quedarme…':
    "I don't know if I'll leave. If I find a reason to stay…",
  'Vine por dos semanas. Llevo ya cuatro meses.': "I came for two weeks. It's been four months already.",
  'Mayelín dice que es mi novia, pero yo no firmé nada. Ya veremos.':
    "Mayelín says she's my girlfriend, but I didn't sign anything. We'll see.",
  'Alexandra era mi ex… todavía cree que tiene derecho a opinar.':
    'Alexandra was my ex… she still thinks she has a say.',
  'Mi madre era trovadora. Me dejó una guitarra sin cuerdas.':
    'My mother was a troubadour. She left me a guitar with no strings.',
  '¡Asere, esa jevita está fuera de tu liga!': 'Hey buddy, that girl is out of your league!',
  '¡Asere, esa papi está fuera de tu liga!': 'Hey buddy, that guy is out of your league!',
  '¡Asere, ese papi está fuera de tu liga!': 'Hey buddy, that guy is out of your league!',
  '¡Dale, campeón, que tú puedes!': 'Go on, champ, you can do it!',
  '¡Ese almendrón tiene más años que mi abuela!': 'That almendrón is older than my grandmother!',
  '¡Cuidado, que ese novio no se ríe!': "Careful, that boyfriend isn't laughing!",
  '¡Asere, ese sí que tiene estilo!': "Hey buddy, that one's got style!",
  '¿Y tú quién eres?': 'And who are you?',
  'Ah, eres el del almendrón. Qué simpático.': "Ah, you're the one with the almendrón. How nice.",
  'Mira quién llegó… ya te echaba de menos.': 'Look who showed up… I was already missing you.',
  'Mi rey… ¿qué vamos a hacer hoy?': 'My king… what are we going to do today?',
  'Mi reina… ¿qué vamos a hacer hoy?': 'My queen… what are we going to do today?',
  'Tus ojos son el Malecón al atardecer, y yo sin paraguas.':
    "Your eyes are the Malecón at sunset, and I'm without an umbrella.",
  'Si fueras un almendrón, te compraba aunque no tuvieras motor.':
    "If you were an almendrón, I'd buy you even without an engine.",
  'Estás tremenda, mi reina. Te invito a lo que tú quieras.':
    "You look amazing, my queen. I'll treat you to whatever you want.",
  'Eso se lo dices a todas, ¿no?': "You say that to all of them, don't you?",
  'Ay, ya, ya… no seas pesado.': "Oh, enough, enough… don't be annoying.",
  'Ay, por favor.': 'Oh, please.',
  'Qué cosas dices…': 'The things you say…',
  'Tú sí que sabes.': 'You really know how.',
  'Me estás sonrojando.': "You're making me blush.",
  '¿Qué haces con MI jevita, asere?': 'What are you doing with MY girl, buddy?',
  '¿Qué haces con MI papito, asere?': 'What are you doing with MY guy, buddy?',
  'Mi vida, tenemos que hablar…': 'My love, we need to talk…',
  '¡Qué lindo, justo lo que quería!': 'How lovely, exactly what I wanted!',
  'Ay, gracias… qué detalle.': 'Oh, thank you… what a nice gesture.',
  'Todavía no te conozco tanto como para contarte eso…': "I don't know you well enough yet to tell you that…",
  '¿Sabías que el hielo cuesta más que el ron en este barrio?':
    'Did you know ice costs more than rum in this neighbourhood?',
  'Dicen que llueve el jueves. Dicen muchas cosas.': 'They say it will rain on Thursday. They say a lot of things.',
  'Me gusta cómo hablas. Sigue.': 'I like how you talk. Keep going.',
  'Unas rosas me alegrarían el día. La floristería las vende… pero tráemelas antes de que me vaya de aquí.':
    'Some roses would make my day. The flower shop sells them… but bring them before I leave here.',
  'Quiero un casete con un bolero. Los vendedores de casetes… uno de ellos siempre tiene el casete enredado.':
    'I want a cassette with a bolero. The cassette sellers… one of them always has a tangled tape.',
  'Es mi cumpleaños y nadie se acordó. Un detalle de la joyería me haría feliz.':
    "It's my birthday and nobody remembered. A little something from the jeweller would make me happy.",
  '¿Una cita? Apenas nos conocemos…': 'A date? We barely know each other…',
  'Eres simpático, pero… no sé. Necesitas más estilo.': "You're nice, but… I don't know. You need more style.",
  'Eres simpática, pero… no sé. Necesitas más estilo.': "You're nice, but… I don't know. You need more style.",
  'Eres la canción que no me sé, pero quiero cantar.': "You're the song I don't know, but want to sing.",
  'Prometo no hablar de motores… más de diez minutos.':
    'I promise not to talk about engines… for more than ten minutes.',
  'Me gustas, y no sé disimular.': "I like you, and I can't hide it.",
  'Hay noches que se quedan a vivir en la memoria.': 'Some nights come to live in your memory.',
  'Con una mano manejo, con la otra sujeto el paraguas.': 'With one hand I drive, with the other I hold the umbrella.',
  'Quédate un rato más. Aquí. Conmigo.': 'Stay a little longer. Here. With me.',
  'Si pudiera, detenía el reloj del Capitolio.': "If I could, I'd stop the clock on the Capitolio.",
  'Te regalo mi última lata de gasolina. Eso es amor.': "I'll give you my last can of gasoline. That's love.",
  '¿Te puedo besar?': 'May I kiss you?',
  'Llámame mañana.': 'Call me tomorrow.',
  'Lo pasé bien.': 'I had a good time.',
  'Mejor seguimos siendo amigos…': 'Better if we stay friends…',
  '¡Ay, qué detalle más lindo!': 'Oh, what a lovely gesture!',
  'Nada mal para un mecánico': 'Not bad for a mechanic',
  '¿Qué haces para divertirte?': 'What do you do for fun?'
};
// Entries with placeholders become regular expressions once: [regex, translation with $1, $2].
const GLOSS_RE = [];
for (const k in GLOSS)
  if (/\{\d\}/.test(k)) {
    const src = k.replace(/[.*+?^$()|[\]\\]/g, '\\$&').replace(/\\?\{\d\}/g, '(.+?)');
    GLOSS_RE.push([new RegExp(src), GLOSS[k].replace(/\{(\d)\}/g, (m, i) => '$' + (+i + 1))]);
  }
// Spanish lines sorted longest first, so a long line wins over a shorter one that is part of it.
const GLOSS_KEYS = Object.keys(GLOSS)
  .filter(k => !/\{\d\}/.test(k))
  .sort((a, b) => b.length - a.length);
/**
 * Adds English translations after the Spanish lines found in a text (English mode only).
 * @param {string} s The text (HTML when plain is false). @param {boolean} [plain] True for plain text: the translation is
 * added in brackets instead of italics. @returns {string} The text, with each known Spanish line followed by its translation.
 * Uses: LANG, GLOSS, GLOSS_KEYS, GLOSS_RE.
 */
function gloss(s, plain) {
  if (LANG !== 'en' || !s || typeof s !== 'string') return s;
  const wrap = en => (plain ? ' (' + en + ')' : ' <i>(' + en + ')</i>');
  const hits = []; // [end position, text to insert]; ranges already used are in taken
  const taken = [];
  const free = (a, b) => !taken.some(([x, y]) => a < y && b > x);
  const add = (a, b, en) => {
    if (!free(a, b)) return;
    taken.push([a, b]);
    const e = s[b] === '"' || s[b] === '»' ? b + 1 : b;
    hits.push([e, wrap(en)]);
  };
  for (const k of GLOSS_KEYS) {
    let i = s.indexOf(k);
    while (i >= 0) {
      add(i, i + k.length, GLOSS[k]);
      i = s.indexOf(k, i + k.length);
    }
  }
  for (const [re, en] of GLOSS_RE) {
    const m = re.exec(s);
    if (m) add(m.index, m.index + m[0].length, m[0].replace(re, en));
  }
  hits.sort((a, b) => b[0] - a[0]);
  for (const [e, t] of hits) s = s.slice(0, e) + t + s.slice(e);
  return s;
}
