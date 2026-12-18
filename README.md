<p align="center"><img src="src/images/almendrones.webp" alt="Grand Theft Almendrones" width="560"></p>

**Havana, 1994. One rusting 1955 Chevy. A city that has run out of everything except music.**

A top-down arcade taxi-hustle in the spirit of GTA1 and GTA2, played in a single HTML file: no install, no dependencies, no build step. You are a broke mechanic with one dying *almendrón*. Honk for fares, cram in the passengers, dodge the inspectors, and turn a wreck into a five-car empire. Or steal your way there.

> Open `gta.html` in any modern desktop browser. That is the whole installation.

## What you get

- **A living Havana.** Eleven parks, a Malecón with a beach, a zoo, a palace, landmarks you can give tours of, and traffic of Ladas, Moskvitches, Soviet trucks, horse carriages and buses. It runs on a day and night cycle, in English or Spanish.
- **Taxi hustling with personality.** Talkers who pay for a smooth ride, tipsy passengers who get sick if you corner hard, informers in sunglasses, freelancers the police do not like, newlyweds and tourists on tours.
- **Trouble.** Heat and wanted stars, unmarked police Ladas, checkpoints, bribes, an army that rolls out for a stolen government limousine, and an **army Mi-8 helicopter** with a searchlight that you can only shake off in a garage or a home yard.
- **A city with moods.** Street lamps and lit windows at night; random **apagones** (power cuts) when the whole city goes dark, traffic crawls, parks light **bonfires**, and fares pay more. Evening **comparsas** (conga lines) block the street with a float, dancers and drums.
- **Crime that fits the period.** Steal parked cars and chop them, take over driven ones on foot, hide stolen cars in the yard of a home you own.
- **Homes to buy**, from a tenement room to a villa with a pool, each a real building with its own garage yard. Dress well, date, and keep a love interest happy (or drive the love wagon).
- **Jobs and missions with a story.** A gasoline hunt, a pig to carry without a scratch, a lost chicken, a pirate Wi-Fi, a birthday party where everything goes wrong, a blackout run, **El Balsero** (a family, a beach and a coast guard searchlight), **Radio Pirata** (three hidden antennas and a CDR informer), **El Fotógrafo** (six framed shots), five very different jobs for the **Palacio de la Unidad** (a delegation, a sealed envelope, the Minister's escort, a defector with the Mi-8 on your tail), and a last ride with Don Aurelio.
- **Radio.** Several stations, a news voice, and sound made entirely with the Web Audio API: no audio files.

## Controls

| Key | Action |
| --- | --- |
| `W A S D` / arrows | Drive |
| `Space` | Handbrake (drift). Mash it when the engine has stalled |
| `H` | Honk, which also hails passengers |
| `E` | Garage / gas pump / chop shop / talk |
| `T` | Duct-tape the engine |
| `R` / `Shift+R` | Next / previous radio station |
| `B` / `F` | Bribe / floor it when pulled over |
| `G` | Get out of the car / back in. On foot next to a parked car: take it |
| `M` | Map and waypoints |
| `X` | Mute all sound |
| `V` | News voice on/off |
| `Esc` | Pause menu |

Keyboard only. There are no touch controls yet.

## Good to know

- **Saving:** use **Save game** in the pause menu. The game also autosaves every 60 seconds, and **Continue** on the title screen loads the newest save. Saves live in your browser's local storage; you can export and import a `.json` file. Date passengers, palace passengers and the three newest missions (Balsero, Radio Pirata, Fotógrafo) are not saved mid-way.
- **Settings:** the pause menu has text size (100, 120, 140 percent), screen effects (scanlines and vignette), reduced flashing (steady heat stars, slower siren lights; starts on if your system asks for reduced motion) and a 70 to 150 percent zoom.
- **Fonts and sound:** Lobster and Quicksand are embedded (see `src/fonts/README.md`), so it looks the same offline. Browsers only start audio after your first click or key press.
- **Languages:** English and Spanish, switchable at any time from the title or pause menu. English mode shows a translation next to the Spanish things people say.

## For developers

`gta.html` is generated from `src/`: edit `src/page.html` or a file in `src/js/` and run `node tools/build.js` (or `npm run build`). The files are joined in name order into one script, so the game still works from a double-click and file URLs. `node tools/build.js --check` fails if `gta.html` is out of date; run it before committing.

| File | What it is |
| --- | --- |
| `gta.html` | The game, one self-contained file (generated) |
| `dist/gta.min.html` | The minified release build (GitHub Pages serves it through `index.html`) |
| `src/page.html`, `src/js/*.js` | The sources: markup and CSS, and the game code in 52 files named after the sections (i18n, map, physics, ai-cars, missions, save, ...) |
| `game_concept.md` | Design notes: pitch, mechanics, world, and what is unverified |
| `TODO.md` | Done work, planned work and the ideas list |
| `TESTS.md` | Every test and how to run them |
| `src/images/almendrones.webp` | The logo (embedded in `gta.html` by the build). `node tools/make-logo.js` makes it from the 1600 px original `almendrones.png` |
| `src/images/icon.jpg` | The square icon master. `node tools/make-icons.js` makes the 32 px favicon and the 180 px Apple touch icon from it, and the build embeds both |
| `tools/` | Build, checks and tests |
| `docs/` | i18n report and plan |
| `LICENSE`, `NOTICE` | GPL-3.0 text, copyright notice and attribution term |

**Release build:** `node tools/minify.js` (needs `npm install` once) writes `dist/gta.min.html`: the same file with the test hook (`window.__G`) removed and the script minified, about 326 KB. Only that file in `dist/` is committed; run the step again after each game change.

**Tests:** `npm test` runs everything in parallel in about 30 seconds. See [TESTS.md](TESTS.md).

**Text and languages:** new player-facing text goes through `_t('English template {0}', value)` with the Spanish added to `STR_ES`. Text that changes with the player's gender needs both versions in `GV`. See `docs/i18n-plan.md`.

## Status

Playable, but not fully playtested. See "Not done or unverified" in `game_concept.md` and the list in `TODO.md`.

## License

Copyright (C) 2026 Espen Ottersen <espen@ottersen.ws>

Licensed under the **GNU General Public License v3.0 or later**. See `LICENSE` for the full text and `NOTICE` for the copyright notice.

In short: you may play, share and modify the game, but any version you distribute must also be released under the GPL with its source, so no closed versions. You must keep the copyright notice ("Copyright (C) 2026 Espen Ottersen") in the source and in the About screen of the game (an additional attribution term under GPL section 7(b), spelled out in `NOTICE`).
