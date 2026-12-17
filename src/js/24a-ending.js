/* ==================== the ending: Don Aurelio's last ride ==================== */
// After the player owns five almendrones (S.won), Don Aurelio, who built the first engine of the player's car, appears near
// the garage and asks for one last ride: a farewell tour of four landmarks. The mission is 'last' (see MD in 24-missions.js);
// each stop is a mission point of kind 'laststop' (handler in the MPT table), and the stage counts the stops done.
// The last stop ends the story with an epilogue built from the player's record (showEnding). Playing on afterwards is allowed.
// Depends on: MD, MPT, mkPt, rmPt, completeMission (24-missions.js), paradas, NPCS, SPOTS, GARAGE_Z, S, me, perks and repIdx (27-romance.js).
// Called from: 30-garage.js (win), 28-save.js (load), 30-garage.js setup (new game), 25-npcs.js (dialogue).
// Number of stops in the farewell tour. The last one triggers the epilogue.
const LAST_STOPS = 4;
// What Don Aurelio says at each stop (English; Spanish versions live in STR_ES). Index = stop number.
const LAST_LINES = [
  '"Here I took my wife dancing in 1961. The band is gone, mijo, but the floor is still here."',
  '"In \'59 this street was full of tram bells. Now it is the sound of your engine. Do not tune her too well, I like her grumpy."',
  '"I taught my daughter to drive around here. She learned faster than you, and with less shouting."',
  '"Stop here. Look at the water. Tonight the whole city will be candles and generators, and I have never seen it more beautiful. Keep the car, mijo. Chicho knows how to keep her alive. And do not let anyone turn her into a museum."'
];
/**
 * Puts Don Aurelio next to the garage, as a mission giver NPC for the mission 'last'. Does nothing if he is already there
 * or the game is not won yet.
 * Uses/changes: NPCS (adds one entry with mid 'last'), reads S.won, SPOTS, GARAGE_Z.
 */
function ensureAurelio() {
  if (!S.won || S.done.last || NPCS.some(n => n.mid === 'last')) return;
  let best = SPOTS[0],
    bd = 1e9;
  for (const p of SPOTS) {
    const d = Math.hypot(p.x - GARAGE_Z.x - 60, p.y - GARAGE_Z.y);
    if (d < bd && d > 50) {
      bd = d;
      best = p;
    }
  }
  NPCS.push({type: 'giver', mid: 'last', name: 'Don Aurelio', x: best.x, y: best.y, col: '#d9d4c7'});
}
/**
 * Removes Don Aurelio (new game, or loading a save that is not won yet).
 * Uses/changes: NPCS.
 */
function removeAurelio() {
  for (let i = NPCS.length - 1; i >= 0; i--) if (NPCS[i].mid === 'last') NPCS.splice(i, 1);
}
/**
 * Picks the position of stop i: a landmark taxi stop at least 500 px from the player and from the other stop picks.
 * @param {number} i Stop number 0 to LAST_STOPS - 1. @returns {{x:number,y:number,name:string}} the chosen stop.
 * Uses: paradas (entries with lm = true), me.
 */
function lastStopSpot(i) {
  const lms = paradas.filter(p => p.lm);
  const far = lms.filter(p => Math.hypot(p.x - me.x, p.y - me.y) > 500);
  return pick(far.length ? far : lms);
}
/**
 * Starts the farewell tour: creates the first stop (called from startMission('last')).
 * Uses/changes: S.mpts through mkPt.
 */
function startLastRide() {
  const p = lastStopSpot(0);
  mkPt('laststop', p, _t('Last ride: {0}', p.name), {i: 0, r: 46});
}
/**
 * Handler for a 'laststop' mission point: shows Don Aurelio's line for this stop and creates the next stop, or ends the
 * story after the last one.
 * @param {Object} o The mission point (o.i is the stop number).
 * Uses/changes: S.mission.stage, S.mpts; calls completeMission, showEnding.
 */
function lastStop(o) {
  const sp = Math.hypot(me.vx, me.vy);
  if (sp > 140) {
    toast(_t('Slow down so he can get a good look.'));
    return;
  }
  rmPt(o);
  const i = o.i;
  S.mission.stage = i + 1;
  const last = i >= LAST_STOPS - 1;
  if (!last) {
    const p = lastStopSpot(i + 1);
    mkPt('laststop', p, _t('Last ride: {0}', p.name), {i: i + 1, r: 46});
  }
  showTalk('Don Aurelio', _t(LAST_LINES[i]) + '<br><br><i>' + _t('(Stop {0} of {1})', i + 1, LAST_STOPS) + '</i>', [
    {
      label: last ? _t('Say goodbye') : _t('Drive on'),
      fn: () => {
        if (last) setTimeout(finishLastRide, 120);
      }
    }
  ]);
}
/**
 * Pays the reward, marks the ending as seen, and shows the epilogue.
 * Uses/changes: completeMission (S.done.last, S.money), S.ended, S.achv.
 */
function finishLastRide() {
  completeMission(0);
  removeAurelio();
  S.ended = true;
  achieve('La Última Carrera', _t('You finished the story. Havana keeps going.'));
  setTimeout(showEnding, 500);
}
/**
 * Builds the epilogue as a list of HTML paragraphs from the player's record: reputation, arrests, love life, home, and totals.
 * @returns {string[]} Paragraphs, already translated.
 * Uses: S.rep (repIdx), S.jails, S.aff, S.props, PROPS, S.delivered, S.earned, S.fleetEarn.
 */
function epilogue() {
  const out = [],
    ri5 = repIdx(),
    jails = S.jails || 0,
    friends = perks().friends,
    homes = PROPS.filter(p => S.props[p.id]);
  out.push(
    _t(
      'Don Aurelio steps out, leaves the keys of his old garage on the seat and walks into the evening without looking back.'
    )
  );
  out.push(
    ri5 >= 4
      ? _t('Half the city knows your name now. The other half thinks it does.')
      : ri5 >= 2
        ? _t('Some doors in Havana open when you knock. Others you never tried.')
        : _t('Hardly anyone knows your name yet. Aurelio said that suits a good driver.')
  );
  out.push(
    jails === 0
      ? _t('You were never arrested. Either you were careful, or someone owed you a favour.')
      : jails <= 2
        ? _p(
            jails,
            'You spent {0} night as a guest of the state. They still talk about your bribe.',
            'You spent {0} nights as guests of the state. They still talk about your bribe.'
          )
        : _t('The police station keeps a chair with your name on it.')
  );
  out.push(
    friends === 0
      ? _t('Your love life was mostly the radio and the road.')
      : friends === 1
        ? _t('Someone still listens for the sound of your engine.')
        : _t('Several people wave when they hear your engine. It is complicated.')
  );
  out.push(
    homes.length
      ? _t('You have a roof of your own: {0}.', homes[homes.length - 1].n)
      : _t('Your home is still the front seat.')
  );
  out.push(_t('You carried {0} fares and earned ${1} in all.', S.delivered, Math.floor(S.earned + S.fleetEarn)));
  out.push('<i>' + _t('The city will change. The almendrones will not. Not yet.') + '</i>');
  return out;
}
/**
 * Shows the ending in the win dialog: title FIN, the epilogue paragraphs, and the buttons to keep driving or start again.
 * Uses/changes: S.mode ('won'), #winTxt, #winH.
 */
function showEnding() {
  S.mode = 'won';
  $('winH').textContent = 'FIN';
  $('winTxt').innerHTML = epilogue()
    .map(t => '<p style="margin:7px 0">' + t + '</p>')
    .join('');
  $('win').classList.remove('hidden');
}
