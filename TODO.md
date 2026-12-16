# TODO: Grand Theft Almendrones

Priority: **P0** do first (blocks other work or risks data loss), **P1** next, **P2** later.
Sizes: S = under 1 hour, M = a few hours, L = a day or more.

Line numbers refer to `gta.html` as of 2026-12-16 and will drift.

---

## 0. Repo hygiene (P0, S)

- [ ] Make a first commit. `gta.html` and `game_concept.md` are untracked and `main` has no commits.
- [ ] Add a short `README.md`: what the game is, how to open it (just open `gta.html`), controls, how saves work.
- [ ] Add a licence, or a note saying none applies.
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
- [ ] **Plurals.** A small helper for one/other (`1 passenger`, `3 passengers`; `1 pasajero`, `3 pasajeros`).
- [ ] **Gender as data.** Give each string optional variants (`key.m`, `key.f`) or pass `{g:'f'}`. Replace the `GSW` regex list. Cover the player's gender and the love interest's gender separately, because the current code ties them together.
- [ ] **Static HTML.** Mark static text with `data-i18n="key"` and fill it in once at startup and on language change.
- [ ] **Canvas text.** Call `t()` where the text is drawn. Remove the `fillText` patch.
- [ ] **Voice.** `speak()` hardcodes `es-ES`. Pick the voice language from the string's language, and consider `es-CU`/`es-MX` where available. Check that the news voice still makes sense in English mode (the ticker shows `(news static)`).
- [ ] **Language choice.** Keep the flag switcher. Also read `navigator.language` on first run.

### Migration plan
1. [ ] Write a script that extracts every user-visible English literal (toasts, `innerHTML`, `textContent`, `fillText`, mission and NPC dialogue, shop items, achievement names) into a draft key table. Review the output by hand.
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

- [ ] **Validate loaded data (P0, S).** `applySave` does `Object.assign(S, d.S)` and `Object.assign(me, d.me)` with no checks. Whitelist keys and check types and ranges (money is a finite number, `fuel` and `brk` within 0–100, `own` is an array of known cars, etc.). This matters most for imported `.json` files.
- [ ] **Migrations (P0, S).** Only `v:1` is accepted. Add a `migrate(d)` step that upgrades older versions, so a later schema change doesn't strand players.
- [ ] **Save passengers and active missions (P1, M).** Currently dropped. Either save them, or tell the player clearly that a save during a mission restarts it.
- [ ] **Autosave conditions (P1, S).** It skips saving during missions, dates and pull-overs, which can leave long gaps. Show a small "saved" indicator.
- [ ] **Save slots (P2, M).** One manual slot and one autosave today.
- [ ] **Storage failure (P1, S).** `saveGame` shows a toast on failure. Also surface it at autosave time, and suggest Export to file when storage is blocked (private browsing).
- [ ] **Test (P1, M).** Round-trip test: `snapshot()` → `loadGame()` → `snapshot()` should give the same data. Use the existing `window.__G` hook.

---

## 3. Playtesting and balance (P1, L)

- [ ] One complete playthrough from title to the win screen. Note how long it takes and when the money feels too easy or too slow.
- [ ] Tune: fare pay, tip window, fuel price, repair cost, permit price ($120) and duration (4 min), bribe scaling by stars, fleet car costs, rival income, property rent.
- [ ] Check the goal ("own 5 almendrones") against how long the average run takes.
- [ ] Check that there is no loop that yields money with no risk (for example parking with passengers away from cops, or mission rewards that can be repeated).
- [ ] Check the heat system: cooling rate, lay-low, repaint to shake heat, bribe vs. flee odds. Make sure arrest and sinking never lose too much progress.
- [ ] Look for soft-locks: stuck in a building, out of fuel with no money, car sunk with no money for the fee, character walking into water, waypoint on an unreachable tile.
- [ ] Record bugs in a list in this file or in issues.

---

## 4. Game design gaps (P1, M)

- [ ] **Connect the side systems to the taxi loop.** Do romance, property and reputation affect earnings (tips, fare quality, rent income, cheaper bribes)? Decide and make it visible in the UI. Right now they read as parallel tracks.
- [ ] **A real ending.** The win screen at 5 cars just offers "Keep hustling". Consider a reputation or clean-dates goal, a final mission, or an epilogue.
- [ ] **Build or remove Parque Zoológico.** The eighth park name exists in `PN` but there is no eighth park. Either build it (animals are already in the game) or drop the name.
- [ ] **More than 7 missions.** Variety, and repeatable jobs once the story missions are done.
- [ ] **Clarify tone** in `game_concept.md`: affectionate period comedy. Review the romance and "mamacita" writing against that.
- [ ] Update the concept doc's pitch to lead with the tension (overloaded, unlicensed, one stall from losing the fare).

---

## 5. Assets, accessibility and platforms (P1/P2)

- [ ] **Fonts offline (P1, S).** Embed a subset of Lobster and Quicksand as base64, or accept the fallback and test how it looks. Confirm the layout still fits with the fallback fonts.
- [ ] **Never seen fonts render (P1, S).** Open it in a browser and check headings and HUD.
- [ ] **Touch and mobile controls (P2, L).** A virtual stick and buttons for honk, handbrake, enter/exit car, and menu. Scale the 960×600 stage properly on small screens and rotate-lock to landscape.
- [ ] **Readability (P1, S).** HUD text is 11–12 px. Offer a larger UI scale (a `--ui` variable already exists, so wire it to a setting).
- [ ] **Effects toggle (P2, S).** Option to turn off the scanlines and vignette overlay, and a reduced-flash option for the blinking heat stars.
- [ ] **Remappable keys (P2, M)**, and gamepad support (P2, M).
- [ ] **Audio (P2, S).** Separate volume sliders for music, effects and voice. Check that audio starts only after the first user gesture on all browsers.
- [ ] **Speech voices (P2, S).** `speechSynthesis` voices differ a lot between browsers. Have a quiet fallback if no Spanish voice exists.

---

## 6. Code structure (P1/P2)

- [ ] **Split the single IIFE into modules (P1, L).** Suggested split following the existing section banners: `i18n`, `map`, `render`, `physics`, `ai-cars`, `player`, `passengers`, `heat`, `audio`, `missions`, `npcs`, `animals`, `romance`, `save`, `garage`, `hud`, `input`. Use ES modules, with a small build step (or a bundler script) if a single-file release is still wanted.
- [ ] **Move data out of code (P2, M).** Missions, shop items, NPC dialogue, stations and achievements into plain data files.
- [ ] **Break up the 2 lines longer than 1,000 characters** and the very dense lines in the i18n and save sections.
- [ ] **Replace `innerHTML` writes (19 uses) (P2, M)** with a small helper, so text from saves, imports or the player's character name can never become markup. Check `CH.name` in particular.
- [ ] **Tests (P2, M).** A headless test (Node or Playwright) that loads the page, starts a game, runs a few seconds, and checks for console errors. Add the save round-trip and the i18n key check from sections 1 and 2.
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
5. Design gaps and the end goal (section 4).
6. Module split (section 6), then touch controls and accessibility (section 5).
