# Grand Theft Almendrones

A top-down 2D arcade taxi-hustle game set in Havana, 1994, in the spirit of GTA1 and GTA2. You are a broke mechanic with one rusting 1955 *almendrón*. Honk for passengers, cram them in, dodge the inspectors, keep the engine alive, and build a fleet of five cars.

The whole game is one HTML file with no dependencies and no build step.

## Run it

Open `gta.html` in a modern desktop browser. That is all.

- Headings and text use Lobster and Quicksand, embedded in the file (see `src/fonts/README.md`), so it looks the same offline.
- The pause menu has display settings: text size (100, 120, 140 percent), screen effects (scanlines and vignette) and reduced flashing (steady heat stars, slower siren lights; starts on if your system asks for reduced motion).
- Sound uses the Web Audio API and the browser's speech synthesis (for the news voice). Browsers only start audio after your first click or key press.
- Keyboard only. There are no touch controls yet.

## Controls

| Key | Action |
| --- | --- |
| `W A S D` / arrows | Drive |
| `Space` | Handbrake (drift). Mash it when the engine has stalled |
| `H` | Honk, which also hails passengers |
| `E` | Garage / gas pump / chop shop |
| `T` | Duct-tape the engine |
| `R` / `Shift+R` | Next / previous radio station |
| `B` / `F` | Bribe / floor it when pulled over |
| `G` | Get out of the car / back in. On foot next to a parked car: take it |
| `M` | Map and waypoints |
| `X` | Mute all sound |
| `V` | News voice on/off |
| `Esc` | Pause menu |

## Saving

Use **Save game** in the pause menu. The game also autosaves every 60 seconds, and **Continue** on the title screen loads the newest save. Saves live in your browser's local storage. You can also export a save to a `.json` file and import it again. Passengers and active missions are not saved.

## Languages

English and Spanish, switchable at any time from the title or pause menu.

## Project files

| File | What it is |
| --- | --- |
| `gta.html` | The game, one self-contained file (generated, opens by double-click) |
| `src/page.html`, `src/js/*.js` | The sources: markup and CSS, and the game code in 52 files named after the sections (i18n, map, physics, ai-cars, missions, save, ...) |
| `game_concept.md` | Design notes: pitch, mechanics, world, and what is unverified |
| `TODO.md` | Planned work, with the i18n rewrite as a top priority |
| `LICENSE` | GPL-3.0 text |
| `NOTICE` | Copyright notice and attribution term |
| `tools/` | Checks and tests (below) |
| `docs/` | i18n report and plan |

## Building

`gta.html` is built from `src/`. Edit `src/page.html` or a file in `src/js/`, then run `node tools/build.js`. The files are joined in name order into one script (no module loader, so the game still works from a double-click and file URLs). `node tools/build.js --check` fails if `gta.html` is out of date; run it before committing.

## Release build

`node tools/minify.js` writes `dist/gta.min.html` (needs `npm install` once): the same single file with the test hook (`window.__G`) removed, the script minified with terser, and CSS comments stripped. About 580 KB becomes about 326 KB (115 KB gzipped). `node tools/test-release.js` checks that it loads without errors. `--keep-debug` keeps the hook so the other tests can run on the minified code (`GAME_FILE=dist/gta.min.debug.html node tools/test-smoke.js`). Only `dist/gta.min.html` is committed (GitHub Pages serves it); run the minify step again after each game change.

## Tests

Need Node 22 or newer and Chrome (set `CHROME` if it is not in the usual place). No packages to install.

- `node tools/i18n-check.js`: every English template has Spanish, placeholders and HTML tags match.
**Running the tests.** `npm test` runs all tests in parallel in about 30 seconds. Most run without a browser: `tools/nodepage.js` runs the game in jsdom (a DOM written in JavaScript) with a fake clock and a canvas that draws nothing, so a 5 second wait costs a fraction of a second. The four tests that need real layout or sound (`fit`, `scroll`, `newgame`, `sirens`) run in headless Chrome beside the others. `npm run test:quick` is the build and translation checks plus a short set (about 6 seconds). `npm run test:chrome` runs every test in headless Chrome like before (several minutes; worth doing before a release). Name tests to run only those: `node tools/run-tests.js save zoo`; `-j N` sets how many run at once; `--verbose` shows all output. `npm run test:serial` is the old one-after-another chain. A single test file runs in Chrome by default; set `GTA_ENGINE=node` to run it without a browser. Run times are saved in `tools/.test-times.json` (not committed) so the slowest tests start first.

- `node tools/test-save.js`: save round trip and a fuzz run on the loader.
- `node tools/test-softlock.js`: broke and out of fuel, sinking, arrest and walking into the sea.
- `node tools/test-settings.js`: the display settings, that they persist, that the HUD fits at every text size, and the plural helper.
- `node tools/test-models.js`: the extra vehicles (Soviet truck, motorcycle, Ural with sidecar, horse carriage, love wagon) and the stolen-car countdown.
- `node tools/test-konami.js`: the Konami code easter egg (flying DeLorean).
- `node tools/test-water.js`: fish in the lakes, shark fins and dolphins in the sea, animated fountains.
- `node tools/test-extras.js`: extra radio stations and Radio Macuto, the horn, the rubber duck, the hidden spot, 5% zoom steps.
- `node tools/test-gloss.js`: English translations next to Spanish speech (English mode only); `tools/gloss-check.js` lists Spanish lines that lack one.
- `node tools/test-zoo.js`: the eighth park (Parque Zoológico): pens, fences, landmark, keeper, peanuts.
- `node tools/test-ending.js`: Don Aurelio, the four-stop farewell tour, saving mid-tour, the epilogue and its Spanish.
- `node tools/test-props.js`: the five homes for sale are real buildings (a tenement room up to a villa with a pool), each on a whole plain block, with a gate that opens for cars once bought.
- `node tools/test-love.js`: the love wagon's hearts, honk fans, newlyweds and hot timer.
- `node tools/test-apagon.js`: the night power cut, the lit city and the blackout.
- `node tools/test-heli.js`: the army's Mi-8: arrival, sight, cover in garages and yards, fuel.
- `node tools/test-carnival.js`: the comparsa: float, dancers, tips, honk, end of street.
- `node tools/test-palacejobs.js`: the five palace jobs: delegation tour, envelope, Minister's escort, defector and the Mi-8.
- `node tools/test-heckle.js`: what passers-by shout, by the car's shape, the outfit, a blackout and a full car.
- `node tools/test-missions2.js`: the missions El Balsero (a searchlight on the beach), Radio Pirata (antennas and an informer) and El Fotógrafo (six framed shots).
- `node tools/test-homegarage.js`: parking stolen cars in the yard of an owned home.
- `node tools/test-crash.js`: crashes between traffic cars, onlookers and the tow truck.
- `node tools/test-perks.js`: tip, bribe and fine perks from reputation, love interests and homes.
- `node tools/test-traits.js`: passenger personalities (pay rules, sickness, tip-offs, saving).
- `node tools/test-about.js`: the About dialog opens from the title and the pause menu, and Enter or Esc close it first.
- `node tools/test-copfoot.js`: cops chase the walking player; F lets the walker run.
- `node tools/test-palace.js`: the Palacio de la Unidad, its secretary and official rides, the limousine reward, the army after a stolen limousine.
- `node tools/test-fuel.js`: gas station stock, the 60 ration, dry stations, the tanker and the fuel sellers.
- `node tools/test-hudcover.js`: the HUD never covers the car or the walker (Chrome only).
- `node tools/test-tour.js`: tourist tours with three sights, fee, tip and save.
- `node tools/test-newgame.js`: the real first-run path: title screen, Start, character dialog, "Start hustling", the car drives.
- `node tools/test-fit.js`: the stage and canvas cover the whole window, also on very wide and very tall windows.
- `node tools/test-scroll.js`: dialogs scroll with the mouse wheel, and the wheel still zooms during play.
- `node tools/test-pump.js`: the gas pump's offered price and the price paid agree.
- `node tools/test-reach.js`: a parked car can be taken from beside its door but not from far away; the desguace yard is reachable.
- `node tools/test-carjack.js`: taking over driven cars on foot, parked motorcycles and horse carts, owners who spot a thief.
- `node tools/test-garage-free.js`: stolen-car heat can be shaken off, stored cars survive a save, and a freelancer's rocking-car scene runs and ends.
- `node tools/test-north.js`: the three northern block rows (landmarks and pickup points in place), migration of version 1 saves, the garage for a stolen car (repair, paint, permit, re-register) and no heat from a parked-car crash while on foot.
- `node tools/test-clues.js`: mission markers never stand on a character; where they overlap, the marker wins the E key.
- `node tools/test-sirens.js`: the police and ambulance sirens sound different and are only heard when their own kind is near.
- `node tools/test-zebra.js`: cars stop for the walking player on a zebra crossing or on the road. It can fail now and then (about 1 run in 8): a car about 90 px away can still stop too late when a walker steps into its lane.
- `node tools/test-release.js`: loads the release build (`dist/gta.min.html`, make it first with `node tools/minify.js`) and plays 10 seconds.
- `node tools/test-xss.js`: puts markup in the character name and in every text field of a loaded save, opens the text screens, and checks that nothing is injected.
- `node tools/test-monkey.js [seconds] [seed]`: random key presses; reports errors, impossible values and being stuck.
- `node tools/test-smoke.js`: opens every dialog and mission in English and Spanish, as a man and as a woman, and fails on any script error. Also lists Spanish texts that still look English.

New player-facing text goes through `_t('English template {0}', value)` with the Spanish added to `STR_ES`. Text that changes with the player's gender needs both versions in `GV`. See `docs/i18n-plan.md`.

## Status

Playable, but not fully playtested. See "Not done or unverified" in `game_concept.md` and the list in `TODO.md`.

## License

Copyright (C) 2026 Espen Ottersen <espen@ottersen.ws>

Licensed under the **GNU General Public License v3.0 or later**. See `LICENSE` for the full text and `NOTICE` for the copyright notice.

In short: you may play, share and modify the game, but any version you distribute must also be released under the GPL with its source, so no closed versions. You must keep the copyright notice and the credit line "Created by Espen Ottersen" in the source and in the About screen of the game (an additional attribution term under GPL section 7(b), spelled out in `NOTICE`).
