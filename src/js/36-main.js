// Startup and the requestAnimationFrame loop: runs the fixed-step update and the per-mode timers, then draws.
// Uses: S, me, update, render, hud, engAudio and the mode handlers (bust, jailEnd, sinkEnd, renderRivals, ...) from other files.
// Called by: nothing; this file runs last and starts the game when the script loads.
/* ==================== main loop ==================== */
setup();
S.mode = 'title';
// last: timestamp of the previous frame (ms). acc: leftover seconds not yet spent on fixed update steps.
let last = performance.now(),
  acc = 0;
/**
 * One animation frame: advances the simulation, handles timed modes, then renders and updates the HUD and engine sound.
 * @param {number} now Timestamp in ms from requestAnimationFrame.
 * Uses/changes: S.anim, S.mode, S.pullT, S.jail, S.sink, S.rivT, S.cam, me position while sinking.
 */
function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  S.anim += dt;
  updateWater(dt);
  if (S.mode === 'play') {
    // Fixed 1/60 s steps; at most 4 per frame, and if the cap is hit the backlog is dropped instead of catching up.
    acc += dt * cutTick(dt);
    let n = 0;
    while (acc >= 1 / 60 && n < 4) {
      update(1 / 60);
      acc -= 1 / 60;
      n++;
    }
    if (n === 4) acc = 0;
  } else acc = 0;
  if (S.mode === 'pull') {
    S.pullT -= dt;
    const e = $('pullTm');
    if (e) e.textContent = _t('Decide now! {0}s, or it is prison.', Math.max(0, Math.ceil(S.pullT)));
    if (S.pullT <= 0) bust('Could not pay or flee');
  }
  if (S.mode === 'jail') {
    S.jail.t += dt;
    drawJail();
    if (S.jail.t > 6.8) jailEnd();
  }
  if (S.mode === 'sink' && S.sink) {
    const k = S.sink;
    k.t += dt;
    me.x += k.vx * dt;
    me.y += k.vy * dt;
    // Sinking car drifts and slows (velocity is multiplied by 0.2 per second); the camera follows it.
    k.vx *= Math.pow(0.2, dt);
    k.vy *= Math.pow(0.2, dt);
    S.cam.x += (me.x - S.cam.x) * Math.min(1, dt * 3);
    S.cam.y += (me.y - S.cam.y) * Math.min(1, dt * 3);
    if (k.t > 0.7) $('sinkMsg').classList.add('on');
    if (k.t > 4.6) sinkEnd();
  }
  if (S.mode === 'rivals') {
    S.rivT = (S.rivT || 0) - dt;
    if (S.rivT <= 0) {
      S.rivT = 0.5;
      renderRivals();
    }
  }
  if (window.__danceStep && S.mode === 'dance') window.__danceStep(dt);
  if (S.mode === 'title') {
    S.cam.x = me.x + Math.sin(S.anim * 0.15) * 60;
    S.cam.y = me.y - 30;
  }
  render();
  hud();
  engAudio();
  requestAnimationFrame(frame);
}
i18nInit();
requestAnimationFrame(frame);
// Test hook: exposes internals on window.__G for tests and debugging; the minified release removes this statement.
/*DEBUG-START*/
window.__G = {
  // camera and view size, read-only (the HUD overlap test measures where the player is on screen)
  get CX() {
    return CX;
  },
  get CY() {
    return CY;
  },
  get VW() {
    return VW;
  },
  get VH() {
    return VH;
  },
  missionSnap,
  paxSnap,
  autoSave,
  GV,
  WPX,
  HPX,
  X: {
    nearZebra,
    footBlock,
    footBlock,
    placeOnRoad,
    spawnPed,
    carjack,
    nearestDriven,
    ownerStep,
    tileAt,
    T,
    CHOP_Z,
    GARAGE_Z,
    nearestParked,
    cutTick,
    fireStep,
    FIRE_PX,
    stealCar,
    parkedEntry,
    carSprite,
    rockStart,
    STASH_MAX,
    storeCar,
    fetchCar,
    shopRows,
    newCar,
    AU,
    GAS_Z,
    nextClue,
    rsp,
    mkPt,
    gatherInteractables,
    secretSpot,
    readSecret,
    honkStreak,
    playMore,
    MACUTO,
    updateMacuto,
    wlife,
    startFish,
    startShark,
    startDolphins,
    updateWater,
    konami,
    toggleFly,
    flyEnd,
    modelColour,
    rollModel,
    capacity,
    VCAP,
    MPT,
    paradas,
    spawnPax,
    startSink,
    sinkEnd,
    bust,
    jailEnd,
    addWp,
    walkOk,
    MAMAS,
    HECKLE,
    vendorTalk,
    HORN_DEFS,
    EXHAUST,
    hornReact,
    hornText,
    ENG,
    CH,
    paperTalk,
    paperIssue,
    paperTick,
    paperLog,
    paperIsWeekend,
    openPaper,
    closePaper,
    dayNo,
    openPull,
    cityLights,
    beamHits,
    NPCS,
    get zooAn() {
      return zooAn;
    },
    get pigeons() {
      return pigeons;
    },
    MD,
    PROPS,
    npcTalk,
    propMenu,
    dateMenu,
    danceMenu,
    drama,
    openGarage,
    openRivals,
    openMap,
    openPull,
    startMission,
    startRomMission,
    missionLines,
    dateLines,
    pauseStats,
    showTalk,
    toast,
    mapPOIs,
    failMission
  },
  hasPair: v => I18N.m.has(v) || I18N_FULL[v.trim()] !== undefined,
  pairs: () => [...I18N.m],
  full: () => I18N_FULL,
  STR_ES,
  _t,
  _p,
  gloss,
  ZOO_FEED,
  ensureAurelio,
  palaceTalk,
  makePalaceLimos,
  hotMax,
  toMil,
  PALACE_JOBS,
  lastStop,
  epilogue,
  showEnding,
  LAST_LINES,
  perks,
  perkText,
  TRAITS,
  TALK_LINES,
  rollTrait,
  updateTraits,
  paxJolt,
  updatePax,
  cycleUI,
  toggleFX,
  toggleCalm,
  MW,
  crews,
  CHOP_Z,
  toggleFoot,
  stealCar,
  nearestParked,
  openChop,
  hitPed,
  stains,
  peds,
  fx,
  startEscort,
  endEscort,
  queuePalaceJob,
  PALACE_JOB,
  PALACE_TOTAL,
  startCarnival,
  endCarnival,
  updateHeli,
  startApagon,
  blackoutOn,
  cityLights,
  maybeCrash,
  prepareSave,
  sanitizeSave,
  migrateSave,
  snapshot,
  STATIONS,
  BEACHES,
  MCH,
  tileAt,
  T,
  checkSink,
  openGarage,
  openPull,
  PARKS,
  loadGame,
  newestSave,
  readSave,
  MAMAS,
  PROPS,
  VEN,
  mamaMenu,
  mamaPos,
  startDance,
  danceKey,
  runDate,
  startRide,
  buyProp,
  setPropBays,
  propYard,
  homeGarage,
  propMenu,
  boutique,
  charisma,
  addRep,
  startRomMission,
  drama,
  heckle,
  bust,
  openRivals,
  setZoom,
  setMini,
  renderRivals,
  startMission,
  MD,
  NPCS,
  animals,
  gatherInteractables,
  completeMission,
  showTalk,
  megas,
  world,
  tiles,
  S,
  me,
  cars,

  paradas,
  cps,
  update,
  startGame,
  K,

  buy,
  render,
  TS,
  hud
};
/*DEBUG-END*/
