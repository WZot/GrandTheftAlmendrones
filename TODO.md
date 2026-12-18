# TODO: Grand Theft Almendrones

Priority: **P0** do first (blocks other work or risks data loss), **P1** next, **P2** later.
Sizes: S = under 1 hour, M = a few hours, L = a day or more.

Line numbers refer to `gta.html` as of 2026-12-16 and will drift.

---

## 0. Repo hygiene (P0, S)

- [x] Make a first commit.
- [x] Add a short `README.md`.
- [x] Add a licence (GPL-3.0-or-later, with attribution term in NOTICE).
- [ ] Decide how to split the file (see section 6) before the next big feature. Committing first gives a safe starting point.

---

## 1. i18n rewrite (P0, L)

### Why it has to change
Translation is done by pattern-matching on finished English text, not by looking up keys. Today it works through these pieces (lines ~271–320):

- `I18N_PAIRS`: English string → Spanish string, built up over several `.push()` calls.
- `I18N_FULL`: a few whole-string overrides.
- `GSW`: about 9 lines of regexes that swap gender (`her` → `him`, `mamacita` → `papacito`, `novio` → `novia` and so on).
- A `MutationObserver` that rewrites every text node and `title` attribute that appears.
- Patched `CanvasRenderingContext2D.fillText` and `strokeText`, so canvas text is translated too (44 `fillText` calls).
- About 87 `toast(...)` calls and 19 `innerHTML` writes, all with English literals.
- Inline Spanish in the data, like the news ticker `{es:'…',en:'(news static)'}`.

The result is slow (every DOM change runs a big alternation regex), fragile (a changed English string silently loses its translation), and impossible to check. Gender is handled by regex over English and Spanish, so a rule like `\bher\b → him` can corrupt a sentence it was never meant for.

### Target design
- [ ] **One string table with keys.** `STR.en` and `STR.es`, e.g. `'garage.title'`, `'toast.saved'`. A single `t(key, params)` function. No runtime text rewriting, no `MutationObserver`, no patched canvas methods.
- [ ] **Parameters, not concatenation.** Use `t('mission.reward', {amount: 120})`, not `'You earn $'+n`. Spanish word order differs, so strings must be whole sentences.
- [x] **Plurals.** A small helper for one/other (`1 passenger`, `3 passengers`; `1 pasajero`, `3 pasajeros`). **Done:** `_p(n, one, other, ...)` in `04-i18n-core.js`, checked by `tools/i18n-check.js`; used for the overloaded and jail texts. No other current text needs it.
- [ ] **Gender as data.** Give each string optional variants (`key.m`, `key.f`) or pass `{g:'f'}`. Replace the `GSW` regex list. Cover the player's gender and the love interest's gender separately, because the current code ties them together.
- [ ] **Static HTML.** Mark static text with `data-i18n="key"` and fill it in once at startup and on language change.
- [ ] **Canvas text.** Call `t()` where the text is drawn. Remove the `fillText` patch.
- [ ] **Voice.** `speak()` hardcodes `es-ES`. Pick the voice language from the string's language, and consider `es-CU`/`es-MX` where available. Check that the news voice still makes sense in English mode (the ticker shows `(news static)`).
- [ ] **Language choice.** Keep the flag switcher. Also read `navigator.language` on first run.

### Migration plan
1. [x] Write a script that extracts every user-visible English literal (toasts, `innerHTML`, `textContent`, `fillText`, mission and NPC dialogue, shop items, achievement names) into a draft key table. Review the output by hand. **Done:** `tools/i18n-extract.js`, the report in `docs/i18n-report.md` and the plan in `docs/i18n-plan.md`. Result: few words are missing (11 whole sentences, 22 HTML snippets), but about 334 joined strings and 43 gender regexes are the real problem. **Update:** `_t()` and the `STR_ES` table exist and 217 text sites are converted (see the status section in `docs/i18n-plan.md`; check with `node tools/i18n-check.js`). Static HTML, data tables, whole-text lookup and gender variants (`GV` table) are done too. Still open: plurals, native-speaker review, optional removal of the page observer and canvas patch.
2. [ ] Convert one module at a time (HUD, then pause menu, then garage, then missions, then romance, then NPC talk). Keep the old layer running until the last module is done.
3. [ ] Add a **missing-translation report**: in a debug mode, `t()` logs any key with no Spanish text, and a test lists keys that exist in `en` but not `es`.
4. [ ] Delete `I18N_PAIRS`, `I18N_FULL`, `GSW`, `i18nWalk`, `trNode`, `trAttr`, the observer and the canvas patch.
5. [ ] Review all Spanish with a native or Cuban-Spanish reader. The current Spanish has only been spot-checked. Check slang (`jevita`, `papito`, `compañero`) and register.
6. [ ] Decide what stays Spanish in the English version on purpose (`almendrón`, `mamacita`, `¡ALTO, COMPAÑERO!`, `TALLER DE CHICHO`) and record that in a short glossary.

### Acceptance checks
- [ ] Switching language at any point (title, mid-drive, in a modal, mid-dialogue) updates all visible text, including canvas text.
- [ ] A full playthrough in each language, with both genders, shows no English in Spanish mode and no Spanish gaps in English mode, other than the intentional glossary words.
- [ ] No string-table key is missing in either language (automated).

---

## 2. Save system (P0/P1)

- [x] **Validate loaded data (P0, S).** Done: `sanitizeSave()` whitelists keys and clamps values; applies to browser saves and imported files. Fuzz test now in `tools/test-save.js`. `applySave` does `Object.assign(S, d.S)` and `Object.assign(me, d.me)` with no checks. Whitelist keys and check types and ranges (money is a finite number, `fuel` and `brk` within 0–100, `own` is an array of known cars, etc.). This matters most for imported `.json` files.
- [x] **Migrations (P0, S).** Done: `SAVE_VER`, `SAVE_MIGRATIONS` and `migrateSave()`; newer or unknown versions are refused. Only `v:1` is accepted. Add a `migrate(d)` step that upgrades older versions, so a later schema change doesn't strand players.
- [x] **Passengers and active missions are saved (P1, M).** Taxi passengers (with destination, fare and timers) and all seven story missions and the romance quests are saved and rebuilt on load, including mission points, counters, timers and the chicken's position. Mission points are now data plus a named handler (`MPT`), not closures. Not saved: a date in progress (a note says so), waiting passengers at stops (they respawn).
- [x] **Autosave indicator (P1, S).** A small "💾 Saved" mark shows after every save. Autosave now also runs during missions; it still skips dates and pull-overs.
- [ ] **Save slots (P2, M).** One manual slot and one autosave today.
- [x] **Storage failure (P1, S).** Save and autosave both warn and point to Export to file (autosave warns once per session).
- [x] **Test (P1, M).** Done: `node tools/test-save.js` (round trip with a stolen car, and 400 fuzzed saves; none throw or leave NaN). `node tools/test-smoke.js` opens every dialog and mission in both languages and genders.

---

## 3. Playtesting and balance (P1, L)

- [ ] One complete playthrough from title to the win screen. Note how long it takes and when the money feels too easy or too slow.
- [ ] Tune: fare pay, tip window, fuel price, repair cost, permit price ($120) and duration (4 min), bribe scaling by stars, fleet car costs, rival income, property rent.
- [ ] Check the goal ("own 5 almendrones") against how long the average run takes.
- [ ] Check that there is no loop that yields money with no risk (for example parking with passengers away from cops, or mission rewards that can be repeated).
- [ ] Check the heat system: cooling rate, lay-low, repaint to shake heat, bribe vs. flee odds. Make sure arrest and sinking never lose too much progress.
- [x] Soft-lock scenarios, automated: `node tools/test-softlock.js` (broke and out of fuel, sinking and arrest with and without a stolen car, walking into the sea). `node tools/test-monkey.js [seconds] [seed]` presses random keys and reports script errors, impossible values, leaving the world and 20 s stuck spells; three seeds (90 s, 150 s, 150 s) were clean. Still by hand: stuck in a building, waypoint on an unreachable tile (the map refuses sea clicks).
- [ ] Record bugs in a list in this file or in issues.

---

## 4. Game design gaps (P1, M)

- [x] **Side systems now pay off. Done:** reputation rank gives +3% tips per rank, love interests with affection 50 or more cut bribes by 10% each (max 40%), homes cut the arrest fine by 10% per tier (max 50%). Rent income already existed. Shown in the HUD and the pause stats. The numbers are first guesses for the balance pass. Original item: **Connect the side systems to the taxi loop.** Do romance, property and reputation affect earnings (tips, fare quality, rent income, cheaper bribes)? Decide and make it visible in the UI. Right now they read as parallel tracks.
- [x] **A real ending. Done (bittersweet):** after the win, Don Aurelio appears by the garage and asks for a farewell tour of four landmarks (mission 'La Última Carrera', $300). The last stop shows an epilogue built from reputation, arrests, love life, homes and totals, then you can keep playing. Written lines are first drafts and need a native Spanish review. Original item: **A real ending.** The win screen at 5 cars just offers "Keep hustling". Consider a reputation or clean-dates goal, a final mission, or an epilogue.
- [x] **Parque Zoológico built.** The eighth park: a cross of paths, four fenced pens (elephant, giraffe, flamingos, monkeys), a gate, a zoo keeper who sells peanuts, and a tourist landmark stop. Adding it changed one building block elsewhere on the map (56 tiles near the top right), so very old saves may show a slightly different building there. Original item: **Build or remove Parque Zoológico.** The eighth park name exists in `PN` but there is no eighth park. Either build it (animals are already in the game) or drop the name.
- [ ] **More than 7 missions.** Variety, and repeatable jobs once the story missions are done.
- [ ] **Clarify tone** in `game_concept.md`: affectionate period comedy. Review the romance and "mamacita" writing against that.
- [ ] Update the concept doc's pitch to lead with the tension (overloaded, unlicensed, one stall from losing the fare).

---

## 4b status: pedestrians, ambulance and car theft (first version done)

**Crashing into people**
- [x] The player's car checks for pedestrians. Slow touches only make them shout and step away. Faster hits injure (ambulance called), very fast hits can kill (about 40% from 95 px/s, always above 150 px/s).
- [x] Some people jump aside in time when a car comes fast (about 60%, once per person).
- [x] An ambulance (white van with a red cross and a red and white beacon) drives to the person, treats them for 4 s, then leaves. A fatality is taken away. Injured people get up on their own after 75 s if no ambulance comes.
- [x] Witnesses (a cop in view, or three or more people nearby) decide the heat: injury 2 stars if seen, +0.5 if not; fatality 3 stars if seen, 1.5 if not. Reputation drops. A fatality makes passengers flee and loses their fares. Staying nearby and stopped for 3 s to help takes away half a star and gives +1 reputation.
- [x] Mild gore: a small blood stain that fades after about 80 s. The pause menu has a **Blood ON/OFF** switch (saved in the browser).
- [x] AI cars now brake for people on the road.
- [x] The ambulance stops at the nearest road point and a two-person crew walks to the patient (also deep inside parks), treats them, walks back and boards before the ambulance leaves. Pedestrians that jump aside now move about 12 px, not 27.
- [ ] Not done: AI cars hitting people, people crossing at crosswalks (today they stay on pavements, so hits mostly happen when you drive onto them), fines or damages for staying at the scene, tow truck, witnesses remembering you, animals.

**Stealing cars**
- [x] 14 parked cars around the city (30% locked, some with alarms). On foot, press **G** next to one to take it (a locked car needs G twice). Your own almendrón stays where it was and is marked on the map. Go back to it on foot with **G**.
- [x] A stolen car has a hot mark. While it is hot, a cop who sees the car chases you at 2 stars. The mark fades over 30 s while no cop sees you, and resets to full whenever one does. A cop who sees you take it gives 2 stars at once; an alarm or a crowd gives half a star.
- [x] A **desguace (chop shop)** appears on the map after your first theft. Drive in and press **E**: sell the car (price depends on model and wear, 30% less while hot), strip it for parts (60% of the price plus 2 duct tape), or re-plate and repaint it for $60 to clear the mark and keep it. After a sale you walk back to your own car.
- [x] Stolen cars drive a little slower than your tuned almendrón (Lada 0.92, Moskvitch 0.9). Chicho's garage refuses them. Arrest or sinking takes the stolen car away and sends you to the garage as before. Saved games remember the stolen car, your parked car and the hot timer.
- [ ] Not done: adding a stolen car to your fleet, the owner running after you, taxi and cop cars, a daily cap on the chop shop, switching cars with passengers aboard (it is blocked for now), the stolen car's own upgrades.

---

## 4a. Visuals and layout (P1)

### Police cars should look like police cars (P1, S–M)
Cops use the same `carSprite()` generator as civilians, with a `cop` option (around lines 739 and 849). The chase effect adds a flashing glow (around line 1964), but the body still reads as an ordinary car.
- [x] **Livery.** Done: white and blue Lada with a red and blue roof light bar. Still check it at the lowest zoom.
- [ ] **Unmarked Ladas.** The game also has unmarked Ladas (the "un Lada sin marcas" inspectors). They should look plain from far away and show a small clue up close (a small antenna, a dash light), so players can learn to spot them.
- [ ] **Inspectors vs. cops.** Give corrupt inspectors a different look from the police, for instance an olive or grey car with a light on the roof, so the two threats are easy to tell apart.
- [x] **Lights and siren (partly).** Done: the light bar alternates red and blue only while chasing. Still to do: reduced-flash option.
- [ ] **Ambulance and tow truck** (section 4b) get their own liveries in the same style, so emergency vehicles are easy to read.
- [ ] **Other vehicles.** Check that taxis, rivals and fleet cars are also easy to tell apart at a glance.

### Margins so the HUD doesn't cover the car (P1, S–M)
The camera is clamped to the world (`CX=clamp(…,0,WPX-VW)` and the same for `CY`, around line 1909). So near the edges of the map the car moves toward the screen corners, where the HUD panels sit: top left (money and heat), top right (minimap), bottom left (engine, fuel, seats, radio) and bottom right (speed). The car can end up hidden under them.
- [x] **Allow the camera to scroll past the world edge** by a margin that matches the HUD size, and draw something sensible in the margin (open sea on the north, a dark or brick border elsewhere, not a hard black edge). Keep the pre-rendered world unchanged and only fill the extra area.
- [ ] **Or keep the car out of the HUD zones**: compute a "safe rectangle" on screen that excludes the HUD panels, and shift the camera so the car stays inside it. The `--ui` scale and the minimap size toggle change the panel sizes, so measure them (for example with `getBoundingClientRect`) instead of using fixed numbers.
- [x] **Match the zoom.** Done: margins are measured from the real panel rectangles and scale with zoom and UI scale.
- [ ] **Check the corners**: Malecón at the north edge (car at the top, under the top-left and minimap panels), the south edge (bottom panels), and both sides. Test with the minimap small and large and the on-foot mode.
- [ ] **Related:** the map modal, pause menu and talk dialogue should also stay clear of the HUD. Test at a small window size and at the lowest zoom.

---

## 4b. New game features (P1, design first)

What the code does today, so the work below starts from the right place:
- Pedestrians (`peds`, about 30 around the player) walk and have a `flee` field, but I found no car-vs-pedestrian collision. Only the on-foot player gets hit by cars (`stun`, around line 1790).
- Heat rises when an unmarked Lada sees you with no permit while carrying passengers, or with more than 6 passengers (around line 945), and when you bump a cop (+0.5, around line 1882).
- Static parked wrecks already exist (`kind:'wreck'`, `static:true`, around line 1502). They are scenery and can't be driven.

### Crashing into people (P1, M)
- [ ] **Car vs. pedestrian collision.** Check cars (player, AI, fleet) against `peds`. Scale the outcome with speed:
  - Slow (below about 20 km/h): the pedestrian jumps away or is nudged, shouts, and the player gets a small fine or a heckle. No injury.
  - Medium: the pedestrian is knocked down and hurt, lies on the ground and calls for help.
  - Fast: the pedestrian is badly hurt or killed. The crash is a serious offence.
- [ ] **Dodge animation.** When a car comes fast at a pedestrian within a short distance, they leap aside. This is the "jump away" outcome and should depend on the pedestrian's reaction time, so it is not guaranteed.
- [ ] **Ambulance.** An injured pedestrian triggers an ambulance that drives to the spot with siren and light, treats them, and leaves. Reuse the AI car code (`updateAI`) and add a new `kind:'ambulance'` with a route to the target.
- [ ] **Consequences.** Decide the rules and tune them in the balance pass:
  - Witnesses: an injury that a cop or a crowd sees raises heat. One nobody sees does not.
  - Passengers react (they bail, or refuse to pay, and the fare may be lost).
  - Reputation drops, and families or NPCs you know remember it.
  - A fine or damages fee if you stop and help. Staying at the scene is better than fleeing.
- [ ] **Fatalities and a little gore.** A very fast hit can kill. Allow a small amount of gore, nothing heavy: a small blood splat on the ground that fades after a while, in the game's pixel-art style. No dismemberment, no large pools. Keep the comic fall and the bandage icon for non-fatal hits. Fatalities carry the heaviest consequences (high heat, big reputation loss, passengers flee, the fare is lost). Add an option to turn the blood off (and consider it for the age rating if the game is ever published). Mention the intent in `game_concept.md`.
- [ ] **Animals.** Decide whether the same rules apply to animals (chickens, pig). They already flee and have a mission.
- [ ] **Audio and text.** New sound effects (thud, siren, shout) and strings in the new i18n table.

### Fewer harsh police reactions (P1, S–M)
**Status:** first version done (commit message: police tiers). Minor offences (no permit with passengers, more than 6 passengers) need 3 s in a cop's view (within 170 px). Then: warning, then a small fine ($12 plus $3 per passenger), then a chase. Strikes fade by 1 per 100 s, and there is a 25 s cooldown between notices. Light cop bumps (impact 25–40) no longer add heat. The HUD shows `👮 watching: <reason>`. Already-wanted players are still chased at once. Not done: the tiered heat for serious offences (waits for the pedestrian and theft features), a difficulty option, and a warning sound.
- [ ] **Separate minor and serious offences.** Today any violation (no permit with passengers, overloaded, existing heat) gives instant heat 1. Define tiers:
  - *Minor:* missing permit, 7 passengers, light bumps, a red light. Result: a **warning first**, then a small fine. Heat stays at 0.
  - *Moderate:* repeated minor offences, fleeing a stop, hitting a cop car. Heat 1 to 2.
  - *Serious:* injuring a pedestrian, stolen cars, repeated flight. Heat 3 and up.
- [ ] **Grace and patience.** A cop notices a minor offence only after a few seconds in view, so quick passes and corners don't count. Add a cooldown after a warning or a paid fine.
- [ ] **Smaller penalties for small things.** Lower bribe costs for minor stops. Let the player talk or pay without a chase. Keep the bribe scaling for higher heat.
- [ ] **Cop bump.** A light touch at low speed should not add heat. Today any impact above 25 adds 0.5.
- [ ] **Make the rules visible.** Show on the HUD why a cop is interested ("no permit", "overloaded"), so the player can fix it.
- [ ] **Setting.** Consider a difficulty option, since "forgiving" is a matter of taste.

### Stealing cars (P1, L)
- [x] **Parked cars with nobody in them.** Done in the first version (see "Stealing cars" above: 14 parked cars, press G). What is left is the wrecks (`kind:'wreck'`), which are still scenery only. Original text: Place driveable parked cars along the kerb (extend or reuse the `wreck` mechanism, but with `static:false` when entered). Variety of models, colours and condition (fuel, engine wear).
- [ ] **Enter a car.** Walk up and press `G` (as for your own car). Short animation. A locked or alarmed car sometimes.
- [ ] **Consequences:**
  - A witness (pedestrian, cop, the owner) can raise heat or shout. The owner may come running.
  - A stolen car is marked. Cops chase it on sight. The mark **fades over time** if you stay out of sight: it decays while no cop or witness sees the car, and resets when one does. Repainting at the garage or the chop shop clears it at once. Tune the decay time in the balance pass (a few in-game hours, or a few real minutes).
  - Taxi and cop cars can't be stolen the same way.
- [ ] **Chop shop.** A new location on the map (hidden, shown only after you hear of it from an NPC or finish a mission). Drive a stolen car in and choose:
  - *Sell it* for cash. Price depends on model, condition and fuel. Selling a car with a fresh stolen mark pays less, since the shop takes a risk.
  - *Strip it for parts* (cheaper upgrades, or a free repair).
  - *Re-plate and repaint it* to clear the mark, so you can keep it or add it to the fleet.
  - Needs a rule so this doesn't break the economy of buying fleet cars at Chicho's garage. Cap how much it pays per day.
  - Add it to the map legend, the minimap and the i18n table. Decide its tone and NPC (a mechanic cousin of Chicho?).
- [ ] **Switching cars.** What happens to your passengers, your own car (stays parked and may get towed), and saved state? `snapshot()` currently stores one `me` car and a fleet array. Both need to learn about "the car I'm driving".
- [ ] **Save compatibility.** Add the new fields in a migration step (see section 2).

### Other ideas worth considering (P2)
- [ ] **Traffic accidents between AI cars**, with a crowd and a tow truck. Makes the city feel alive, and reuses the ambulance.
- [ ] **Weather and time of day.** There is a clock already. Rain that lowers grip, and night driving with headlights and fewer fares.
- [x] **Fuel black market and rationing. Done:** every gas station has a stock (45 to 100 at the start). Other drivers use it up, a tanker refills 0.3 a second (nothing during a shortage), and one visit gives at most 60. A dry station says SIN COMBUSTIBLE and the big map shows the stock. Two street sellers (Papo) sell a 30-fuel can for $45 ($80 in a shortage), 12% watered down. Tested by `tools/test-fuel.js`.
- [ ] **Hurricane or blackout event.** A rare city-wide event with new missions and risks.
- [x] **Tourist fares. Done:** 35% of landmark tourists want a tour of three sights. Stop for 2 seconds at each (slower than 60 px/s, within 62 px) for a photo fee of 12% and a tip bonus of 8% per photo. The seat shows 📷 1/3, and a tour in progress is saved. Tested by `tools/test-tour.js`.
- [x] **Passenger personalities. Done:** talkers (tip for a smooth ride), drunks (pay more, sick if you crash or slide), informers (report you after 4 s of offences; a clean ride tips). Tourists already existed. Original item: **Passenger personalities.** Talkers, chickens or goats as cargo, a drunk who may be sick, an informer who tips off the police.
- [ ] **Car customisation.** Horns, paint jobs, stickers and a radio upgrade. Some exist already (paint). Extend it.
- [ ] **Chases and street races** against rivals for pink slips. Works with the rival driver stats.
- [ ] **Daily and weekly goals** and a stats screen, so there is a reason to return.
- [ ] **Photo mode or a replay of the last chase.**
- [ ] **A proper title music and sound pass.**

---

### Night driving: headlights (P1, S) — done
- [x] Headlights now use a soft, blurred cone drawn into a light map that is multiplied over the scene, so they reveal the road and buildings at night. Small glows mark each lamp.
- [ ] Follow-up: test the cost on a slow machine with many cars on screen, and add a short beam flicker or brightening for the main beam if wanted.
- [ ] Follow-up: street lamps and lit windows could use the same light map.

---

### AI driving (P1) — first pass done
- [x] AI cars no longer swing wide into the opposing lane in corners. They now pick the next turn early, slow down for it, and steer at a point ahead along the lane (pure pursuit through the junction). In a 60 s headless test of cars near the player, the average distance from the lane line went from about 4–8 px to under 1 px, and time spent in the opposing lane on straight road went from 8–17% to 0%. Traffic speed stayed about the same.
- [x] Fixed a bug in the first version where right turns aimed at a point behind the car, so cars spun in circles. The lane lines now meet at the right crossing point. Headless test (60 s, cars near the player): lane error 1.4 px (was 4.7), opposing lane 1.7% (was 11%), stopped cars 3% (was 12.7%), mean speed 51 (was 42), and no spinning cars.
- [ ] Left turns still cross the centre line at junctions, which is correct, but check that two cars cutting across each other don't deadlock.
- [ ] Rivals and cops use the same path code. Tune cop cornering at chase speed, and check the fleet cars.
- [ ] Add a repeatable test that measures lane error and stopped cars (the scripts are in the scratchpad, not in the repo).
- [ ] Traffic rules: stop signs or traffic lights at busy junctions, and giving way to the player.

- [x] AI cars now also look in the direction they are turning for other cars (and the player), and take corners a little slower. Debug counters `S.aiHits`, `S.meHits` (contact frames) are available for tests. Headless 80 s test, AI-vs-AI contacts: 611–658 before the AI rewrite, 41–70 after. With the player parked in a busy junction for 90 s: player contacts 1158 before, 483 after.
- [ ] If crashes still feel too frequent while driving, find out where (junctions, left turns, merging) and tune that case.

### Radio after prison (P1) — done
- [x] The radio station is saved when you are arrested and put back on release, and the news interruption state is cleared. I could not reproduce a station change in a test (the station value never changed), so if you still hear something different after prison, tell me what you hear.

---

## 5. Assets, accessibility and platforms (P1/P2)

- [x] **Fonts offline (P1, S).** Embed a subset of Lobster and Quicksand as base64, or accept the fallback and test how it looks. Confirm the layout still fits with the fallback fonts. **Done:** Lobster and Quicksand (latin subset, 45 KB) are embedded as base64 by the build; checked offline in headless Chrome.
- [ ] **Never seen fonts render (P1, S).** Open it in a browser and check headings and HUD.
- [ ] **Touch and mobile controls (P2, L).** A virtual stick and buttons for honk, handbrake, enter/exit car, and menu. Scale the 960×600 stage properly on small screens and rotate-lock to landscape.
- [x] **Readability (P1, S).** HUD text is 11–12 px. Offer a larger UI scale (a `--ui` variable already exists, so wire it to a setting). **Done:** a text size setting in the pause menu (100, 120, 140 percent, saved). Tested that the HUD stays inside the stage; not yet checked by eye.
- [x] **Effects toggle (P2, S).** Option to turn off the scanlines and vignette overlay, and a reduced-flash option for the blinking heat stars. **Done:** screen effects and reduced flashing settings (reduced flashing also starts on for `prefers-reduced-motion`).
- [ ] **Remappable keys (P2, M)**, and gamepad support (P2, M).
- [ ] **Audio (P2, S).** Separate volume sliders for music, effects and voice. Check that audio starts only after the first user gesture on all browsers.
- [ ] **Speech voices (P2, S).** `speechSynthesis` voices differ a lot between browsers. Have a quiet fallback if no Spanish voice exists.

---

## 6. Code structure (P1/P2)

- [x] **Split the single IIFE into source files (P1, L). Done, with a build step.** `src/page.html` plus 52 files in `src/js/` (named after the old section banners, i18n split into data and mechanism) are joined by `node tools/build.js` into the one-file `gta.html`. I chose a build step over ES modules because ES modules do not load from `file://` in Chrome, and the game should still open by double-click. Still open: real module boundaries (the files share one scope, so any file can touch any variable), and linting. Original item:  Suggested split following the existing section banners: `i18n`, `map`, `render`, `physics`, `ai-cars`, `player`, `passengers`, `heat`, `audio`, `missions`, `npcs`, `animals`, `romance`, `save`, `garage`, `hud`, `input`. Use ES modules, with a small build step (or a bundler script) if a single-file release is still wanted.
- [ ] **Move data out of code (P2, M).** Missions, shop items, NPC dialogue, stations and achievements into plain data files.
- [x] **Long lines: done where it was safe.** The 38,000-character legacy pairs table is now one pair per line (same data, checked by comparing the loaded Spanish table before and after). Three help-text entries of 3,000 to 4,000 characters stay as single string literals, because the i18n checker matches keys literally. Original item: **Break up the 2 lines longer than 1,000 characters** and the very dense lines in the i18n and save sections.
- [x] **Markup injection (done, partly).** The character name is now cleaned on every path (`cleanName`), saves were already sanitized, and `tools/test-xss.js` loads markup in every save text field and the name and checks nothing is injected. The `innerHTML` writes remain (they only receive game text and sanitized values). Original item: **Replace `innerHTML` writes (19 uses) (P2, M)** with a small helper, so text from saves, imports or the player's character name can never become markup. Check `CH.name` in particular.
- [x] **Tests (P2, M).** Done (`tools/test-*.js`, see the README). Original item: A headless test (Node or Playwright) that loads the page, starts a game, runs a few seconds, and checks for console errors. Add the save round-trip and the i18n key check from sections 1 and 2.
- [ ] **Lint and format** config (ESLint, Prettier) once the code is split.
- [ ] Remove or document `window.__G`, which exposes internals for debugging.

---

## 7. Performance (P2)

- [ ] Profile on a low-end laptop. The world is pre-rendered, which is good. Check frame time with many cars, NPCs and animals in view.
- [ ] Remove the per-frame `hud()` DOM writes where values have not changed.
- [ ] Check memory growth in a long session (`trMemo` map, toast nodes, particles).

---

## Suggested order

1. Commit and README (section 0).
2. Save validation, migrations and round-trip test (section 2). Small, and it protects players.
3. i18n string table and extraction script (section 1). Do this before adding more content, because every new string costs more under the current system.
4. One full playthrough and a balance pass (section 3).
5. Design gaps and the end goal (section 4), then the new features in 4b: police tiers first (smallest, and changes how everything else feels), then pedestrian collisions and the ambulance, then car theft with the chop shop. The visual items in 4a (police livery and HUD margins) are small and can be done at any point, so do them early for a quick improvement.
6. Module split (section 6), then touch controls and accessibility (section 5).

## Deferred on purpose

- [ ] Remappable keys and gamepad support. Not now (decided with the project owner).

## Map and garage changes (done)

- [x] **The map is 3 block rows (42 tiles) taller in the north.** `NB = 3` in `src/js/07-constants.js`; the original city keeps its parks, superblocks and palms (it is generated first with the old random seeds) and sits `NB` rows lower. The north has its own seeds, two new parks (Parque Quinta de los Molinos, Jardines de la Tropical), new street names (HST) and 14 pickup points. Pickup point ids of the old city did not change. Save version 2 moves old saves south (`SAVE_MIGRATIONS[1]`). Test: `node tools/test-north.js`.
- [x] The engine hum and sirens are silent in the pause menu.
- [x] Walking away from the car: a cop crashing into the parked car, or boxing it in, no longer raises heat or arrests you. Cops now go after the walking player too (`ACT()` in `copAI`, `updateHeat` and the cornered check; on foot the pull-over dialog offers bribe or run). Test: `node tools/test-copfoot.js`.
- [x] The garage works for a stolen car: repair, fuel, tape, taxi permit, paint (changes the stolen car's colour) and **Re-register under the table** ($100, clears the hot timer). Engines and parts stay for your own almendrón.
- [x] **Tests without a browser.** `tools/nodepage.js` (jsdom, fake clock, no-op canvas) and `tools/run-tests.js` (parallel, slowest first, smoke split in four): the full set takes about 30 s instead of 5+ minutes. Still in Chrome: `fit`, `scroll`, `newgame`, `sirens`.
- [x] **Zebra crossings.** Two causes. (1) The test: the first two parts did not switch off the "rude" flag (about 6 % of cars never stop, by design), and the third part could start a car closer to the crossing than it can brake. (2) The game: at a crossing a car only watched 46 px beside its lane, too little for a walker stepping in while the car is fast; it now watches 46 px plus 0.7 px per px/s of speed (`footBlock` in `14-ai-cars.js`). `test-zebra.js` passed 25 of 25 runs without a browser, and in Chrome.
- [x] **HUD never covers the player.** Could not reproduce an overlap with the existing camera margins; `node tools/test-hudcover.js` (Chrome) now checks 36 places per window shape (corners, edges, past the shore, car and on foot, minimap large and hidden) and fails when the margins are removed.
- [x] The credit and the licence moved from the title card to an About dialog (title screen and pause menu). Tested by `tools/test-about.js`.
- [x] **Palacio de la Unidad and the government limousine. Done:** a fictional palace (the eleventh park, in the north) with a walled forecourt, a gate stop, two guards and a secretary who is the job hub. Take official rides (a VIP waits at the gate; carry him without a crash or a hard slide). Three smooth rides earn a limousine in the garage car park. The limousine is long and heavy, seats 4 and is fast. Stealing one of the two on the forecourt (locked, alarm) gives heat 3 at once, a hot timer of 90 s instead of 30, and up to two army trucks. Tested by `tools/test-palace.js`.
  - Ideas for later: more palace jobs after the limousine (VIP convoys, an escort), the limousine as a prestige passenger magnet, a night guard shift at the palace.
- [x] The pause menu has an About tab (key 5) with the credit and the licence.
- [x] The minimap and the big map keep the shape of the map after the northern expansion.
- [x] **Dash rework.** Cash sits above the radio, the heat stars stand beside the gauges, the chips (permit, fleet, hotline, reputation) have fixed widths, the radio box is fixed at three lines, and the zoom rocker and sound button sit small at the lower left. Destination arrows are a HUD layer above the minimap and clock. The zoom runs from 70 to 150 percent, with 100 as normal.
- [x] **Info popups.** Hover or click a dash part (watch, cash, lamps, compass, stars, chips, zoom, sound) for a short explanation. The reputation chip explains rank, charisma, clean dates, homes and perks. The text is in Spanish too.
- [x] **Homes are real buildings.** Each of the five homes takes a whole plain block (never a park or landmark), from a tenement yard to a villa with a pool. Once bought, the gate opens and the casa, casona and villa have a yard where the car can park. `tools/test-props.js`.
  - Ideas for later: keep a parked car safe from theft and cops at a home, a garage slot per home, events at home (a party, a visit), the room and the apartment getting a bike or scooter spot.
- [x] The loose pig trots, pauses to sniff and faces the way it walks.
- [x] An expired taxi permit always shows red on the dash, and buying a new one clears the police's earlier notices.
- [x] The `tour` test no longer fails now and then: it returned a list of stops with passengers in it, which cannot be turned into JSON, whenever someone happened to be waiting at a stop.
- [x] **Love wagon.** Heart trail, a music-box honk that makes people swoon and toss pesos, newlyweds who book a romantic tour, a hot timer 60% longer. `tools/test-love.js`.
- [x] **Home garages.** Park a stolen car in the yard of a home you own (casa 1, casona 2, villa 4 cars): no heat, nobody can take it. Fetch it there. `tools/test-homegarage.js`.
- [x] **Unmarked police Ladas.** About a third of the patrol cars are plain Ladas in grey, olive, blue-grey, beige or brown, with a thin antenna as the only clue. A magnetic light flashes on the roof once they chase, and the toasts say it was undercover.
  - Not done: corrupt inspectors at checkpoints with their own look (the checkpoint code has no separate inspector car).
- [x] **Crashes and a tow truck.** A hard hit between two traffic cars near the player stops both with hazard lights, people gather, and after about 14 s a yellow tow truck hauls them away. At most two crashed cars at a time, and a new crash waits 40 to 80 s. `tools/test-crash.js`.
  - Ideas for later: drivers who get out and argue, the player can help or claim a tip, a tow truck that takes the player's illegally parked car, police attending a crash.

- [x] **Lit city at night.** Street lamps, lit windows with candles, generators at the garages and the palace gate. `src/js/32a-citylights.js`.
- [x] **Apagón.** A night power cut (70-110 s): darkness, slower traffic, more crashes, police see less, fares +30%. `tools/test-apagon.js`.
- [x] **Army Mi-8.** Comes with heat 4 or a hot limousine, searchlight at night, keeps the cops on the trail, cannot see into garages or home yards, leaves after about 70 s. `tools/test-heli.js`.
- [x] **Palace jobs, five different ones.** Official ride, foreign delegation (a three-stop tour), the sealed envelope (no police, on time), the Minister's escort (an AI limousine you follow, a blackout at night) and the defector (the Mi-8 hunts you). The limousine comes after job 3. `src/js/25a-palacejobs.js`, `tools/test-palacejobs.js`.
- [x] **Three more missions.** El Balsero (after dark, a family to a beach cove past a coast guard searchlight; hide behind the wall and buildings, dash when the beam is away), Radio Pirata (three antennas, 5 s still at each, a CDR informer patrols), El Fotógrafo (six scenes, park slowly pointing the way of the arrow for three stars, a bump costs a star). They are not saved mid-mission: a loaded game starts them again. `src/js/24b-missions2.js`, `tools/test-missions2.js`.
- [x] **Park lights and bonfires.** Lamps along the paths, cobbles and bridges of every park (never on grass or the sports court); in a blackout they go out and about six parks in ten get a bonfire with flames and an orange glow.
- [x] **More street vendors and a newspaper.** Peanut sellers (a tip about a waiting fare on your map), guarapo presses (less engine wear, tips +10%), cigar rollers (a cigar halves the next bribe), newspaper boys. **El Mensajero de La Habana**: a small daily (1 peso) with yesterday's radio news, your own taxi figures, weather, prices, ads and a horoscope, and a bigger weekend edition (3 pesos, Saturday and Sunday) with the drivers' ranking, baseball, editorial, letters, recipe and classifieds. The last paper you bought can be reread from the pause menu. `src/js/26d-vendors.js`, `26e-paper.js`, `tools/test-paper.js`.
- [x] **Horns, exhaust pipes and engines.** Six special horns (La Cucaracha, ship, rooster, cow, truck air horn, jazz trumpet) with their own sound, text over the car and what passers-by shout; five exhaust pipes (stock, rusty can, sport pipe with crackles, chrome burble, whisper) that change the engine sound; three more engines (GAZ Volga, ZIL truck V8, Peugeot diesel) with their own sound. All in Chicho's garage, saved. `src/js/21b-horns.js`, `tools/test-horns.js`.
- [x] **Comparsa.** An evening conga line with a float, twelve dancers and drums; follow it slowly for tips and reputation. `tools/test-carnival.js`.

### Ideas worth considering (collected, not planned)
- **A lit city at night.** Street lamps with pools of light, lit windows, neon signs, the garage glowing. (Being built with the apagón.)
- **A tropical storm.** Rain, darker sky, wet roads with reflections, wipers, thunder and lightning, less grip.
- **Waves over the Malecón.** In a storm, big waves wash over the sea wall and push cars sideways; a timed run earns a "Valiente" bonus. Needs the storm first.
- **Stunt jumps.** Hidden ramps launch the car, the game slows down, the camera pulls back, and you score height and spin. Reuses the flying car code.
- **Neighbourhood watch (a CDR).** People on a block remember a stolen car or a crash and report you; heat grows faster on blocks that know you, and fades if you stay away.
- **Police helicopter with a searchlight.** Dropped as it does not fit early 1990s Havana; the army's Mi-8 replaces it (see below).
- **Corrupt inspectors at checkpoints** with their own look (olive car, a light on the roof).
- **Street races for pink slips** against rivals.
- **Photo mode or a replay of the last chase.**
- **Carnival extras:** a daily carnival schedule, floats that block side streets, a dance contest at the end.
- CDR neighbourhood watch (neighbours who report a stolen car or a loud taxi at night).
- Carnival extras: costumes, a second float, confetti.
- Mission ideas (chosen from the list of eight): **El Casamiento** (a wedding: bride, groom, cake and band move separately), **Santero's errand** (sacred items at night, no crashes, no police), **Carrera de la Malecón** (a street race with a stake), **CDR vigilance** (neighbours report you at night, three secret packages), **Hurricane evacuation** (four families to shelters in a storm, flooded streets). Built: El balsero, Radio pirata, El Fotógrafo.
- Small ideas with a big payoff (suggested, not chosen):
  - **Living dashboard:** the radio dial glows in the station's colour and a small equaliser bounces to the music.
  - **Neon and rain reflections at night:** wet streets mirror lamps and neon in smeared stripes (works with the lit city and the storm).
  - **Drift smoke and tyre marks:** handbrake turns leave black marks on the asphalt that fade over minutes, with smoke puffs.
  - **Photo mode (P):** freezes the game, hides the dashboard, adds a vintage filter and a frame with the logo, saves a PNG.
  - **Bumper stickers:** bought at the garage; passers-by comment on them (builds on the heckle lines).
  - **Slow-motion near miss:** passing a car or a pedestrian by a hair triggers half a second of slow motion, a whoosh and a "¡Cuidado!".
  - **Domino table at night:** sit down with the old men and play a quick round for a few pesos.
  - **Rooftop view:** climb up for a zoomed-out night view of the lit city and the glowing Malecón.
  - **Radio and news that react to you:** the announcer mentions your last stunt, your arrests or your fleet size.
  - **Sunset and fireworks:** the sky turns orange and the sun sinks into the sea at dusk; fireworks over the harbour on special days.
- Twenty more ideas (suggested, not chosen):
  - **Engine sounds per car:** V8 rumble, Moskvitch buzz, tractor diesel clatter, backfires at a fast downshift.
  - **Horn variety:** buy a horn that plays La Cucaracha, a ship's horn or a rooster; passers-by react to each.
  - **Overheating:** steam from the hood, coast to the kerb and pour in a bottle of water (small repair mini-game).
  - **Hitchhiker on the roof:** pays little, cheers at jumps and drifts.
  - **Puddles and splashes:** driving through one soaks pedestrians, who shout or laugh.
  - **Street vendors:** peanut cones, guarapo juice, a cigar roller; buy something for a small boost. (Chosen: more vendors, see the vendor entry in the done list.)
  - **Street baseball:** kids with a stick and a ball; hit the ball with the car and the crowd cheers or scolds.
  - **Chess and dominoes in the park:** old men argue loudly; listen in for gossip and tips.
  - **Strays that follow you:** feed a dog or cat and it becomes a dashboard mascot.
  - **Laundry lines and balconies:** residents wave, shout down, or drop a rose on a date night.
  - **Salsa from open windows:** music gets louder near a bar or party, each place with its own tune.
  - **Fireflies and a harbour glow** at night.
  - **Cigar smoke and early-morning fog:** hazy before sunrise, headlights make cones.
  - **Moon and stars:** a clear night sky with a moon that changes phase.
  - **Daily newspaper:** headlines recap what you did. (Chosen: built as a small weekly paper.)
  - **Black-market deals:** a stranger offers a cassette, a part or a rumour for a favour; the radio plays your cassette.
  - **Reputation wall in the garage:** photos of your best drives, fleet and rivals.
  - **Lottery tickets:** buy from a vendor, check the number in the news next day, sometimes win big.
  - **Weather forecast on the radio:** the announcer warns of a storm hours ahead.
  - **Day-of-the-week rhythm:** Sundays church crowds and quiet roads, Fridays parties, Mondays commuter traffic and checkpoints.
- More ideas (suggested after the paper, not chosen):
  - **Bonfires on paths:** in a blackout the park bonfires can still stand on grass; move them onto paths like the lamps.
  - **Rivals earn faster:** a bigger pickup range and better pay, maybe fares with a destination, so the drivers' ranking in the paper is a real race.
  - **More news for the paper:** missions done, a big tip, a date, a crash you caused, a chase; each becomes a line.
  - **Lottery tickets:** buy one from a vendor, the weekend paper prints the winning number, sometimes you win.
  - **Salsa from open windows:** music gets louder near a bar or party, each place with its own tune.
  - **Horn and exhaust extras:** a horn that plays the radio station's jingle; an exhaust that shoots flames at night; passers-by who dance to La Cucaracha.
  - **Dashboard charms:** fuzzy dice, a saint's medal, a flag on the antenna; small perks and a visible detail on the car.
