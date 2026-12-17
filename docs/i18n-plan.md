# i18n: what the extraction found and what to do

Source: `docs/i18n-report.md`, made by `tools/i18n-extract.js` (read-only, run it again any time:
`node tools/i18n-extract.js > docs/i18n-report.md`). The counts come from pattern matching, so treat them as estimates.

## What the numbers say

- **The word list is in good shape.** About 787 text-like strings in the script. 436 English strings have an exact Spanish pair (623 pairs in total), about 160 are names and place names, and about 143 are Spanish already. Only **11 whole English sentences and 22 static HTML snippets have no pair.** The translation job is not big.
- **The mechanism is the problem, not the missing words.**
  - About **334 places join a quoted string to a value with `+`** (prices, names, counts). Those strings are translated in pieces by substring, which is where wrong Spanish word order and missed translations come from.
  - 16 of those pieces have no pair at all (for example `"Reward: <b>$" + amount`), so they stay English in Spanish mode.
  - Gender is handled by **43 regex rules** over finished text (`her` becomes `him`, `mamacita` becomes `papacito`). Each new sentence can be caught by a rule it was not written for.
  - Every text change on screen runs through a `MutationObserver`, and canvas text is translated by patching `fillText`.
- **Some strings are mixed.** Dialogue such as `"Precio justo, compadre." ... You have $` mixes Spanish and English in one string.

## Recommended approach

Keep the old layer working while moving over, module by module, so the game never breaks.

1. **Add the new core** (small): `STR = {en:{}, es:{}}`, `t(key, params)` with `{name}` placeholders, a `plural()` helper, and gender variants (`key.m` / `key.f`, picked by the player's gender and by the love interest's gender, which today are tied together).
2. **Convert the joined strings first** (the ~334 `+` sites). These are the ones that go wrong. Start with the pause menu, garage and HUD, then missions, then romance and NPC talk. Each converted string loses its pair entry and its gender regex.
3. **Convert the 33 gaps** from the report while doing it. Most are already inside the modules above.
4. **Static HTML**: add `data-i18n` keys and fill them in once, and again on language change.
5. **Canvas text**: call `t()` where the text is drawn, then remove the `fillText` patch.
6. **Remove** `I18N_PAIRS`, `I18N_FULL`, `GSW`, the observer and the patch when nothing uses them. A test checks that every key exists in both languages.
7. **Native-speaker review** of the Spanish, especially slang and register.

## What to decide first

- Should the Spanish flavour words (`almendrón`, `mamacita`, `compadre`) stay in the English text on purpose? The pair table and the report show many do. A short glossary would settle it.
- Do you want more languages later (for example Norwegian)? If yes, build the plural and gender helpers for general use, not only for Spanish.

## Why this was not done in one go

The conversion touches most of the 2,100 lines and would be hard to review as one change. It is safer in steps, each with a screenshot check in both languages.

## Status (step 1 and 2 done)

- **Core added:** `_t(template, ...args)` with `{0}`, `{1}` placeholders and the `STR_ES` table (next to `I18N_PAIRS` in `gta.html`). In Spanish the whole template is looked up, then the values are filled in, so word order can differ. A missing entry falls back to the English template, which the old layer still translates by pieces. The name is `_t` because `t` is a local variable name in many functions.
- **Converted:** 217 text sites (every `toast`, `ftxt`, `showTalk` and the HUD/menu/garage/romance strings that joined text with `+`). 220 templates, 187 Spanish entries (the rest are Spanish already or names). The old layer had been turning `<small>` into `<pequeño>`; the templates do not go through it any more.
- **Check:** `node tools/i18n-check.js` fails if a template has no Spanish entry, if placeholders or HTML tags differ, or if an entry is unused. Run it before committing.
- **Not yet done:** static HTML (`data-i18n`), canvas text, gender variants (the 43 `GSW` rules still run over the finished text), plural helper, strings in data tables (mission and NPC definitions), the pause-menu stats list, then removing `I18N_PAIRS`, `GSW`, the observer and the `fillText` patch.
- **New text rule:** write new player-facing text with `_t()` and add the Spanish to `STR_ES`. Do not add new pairs to `I18N_PAIRS`.

### Update: static HTML done

- 75 static texts carry `data-i18n="<English HTML>"`. `i18nStatic()` fills them from `STR_ES` at start and on each language change. The checker reads these keys too: 289 templates, 252 Spanish entries, 0 problems.
- **What is left is data, not code paths.** About 300 English literals sit in data tables: mission and NPC definitions, wardrobe and gift items, property descriptions, romance scene lines, news items, shop rows and a few map labels. They cannot use `_t()` where they are defined, because the table is built once and the language can change later.
- **Decision needed before the last step.** Two ways to finish:
  1. *Translate where the text is shown.* Wrap the places that print table text (`showTalk`, `toast`, `row()`, map labels and so on) in `_t(text)`, with the Spanish added to `STR_ES`. Then the old observer and `fillText` patch can go. About 300 entries plus about 40 display sites.
  2. *Keep the old layer for table text only.* Nothing else to change now; the pair table stays and the observer keeps running. Less work, but the hidden-bug risk (for example a pair matching inside a longer sentence) stays.

### Update: substring layer removed (decision 1 carried out, with one shortcut)

- **Gone:** the substring matcher (`I18N.re`) and the pair-by-fragment lookups. `tr()` now only matches a **whole text** (`trExact`): exact, then without a menu number ("3. "), then with numbers turned into `{0}` ("Cash $900" finds "Cash ${0}"), then a known text followed by a number or price ("Roses $12"). A word can no longer match inside a longer sentence.
- **Merged:** every old pair and `I18N_FULL` entry is now a whole-text entry in `STR_ES` (filled at start by one line). New text goes straight into `STR_ES`.
- **Shortcut:** the page-level lookup (DOM observer and `fillText` patch) still exists. It is the safety net for text from data tables and menu labels that arrives whole. The full "wrap every display site" job would need about 40 more edits for little gain, so I did not do it. Table text is found by exact lookup, which is safe.
- **Audit:** I ran every NPC, property, love interest, mission, garage, map and pull-over screen in Spanish with a log of texts the table did not know. Real English leftovers went from about 130 to none (what remains in the log is Spanish text, names and street names). More mixed sites were converted to `_t()` (bribe, wardrobe, gifts, mission lines, dance title, Chicho's greeting).
- **Still open:** gender. The 43 `GSW` rules still rewrite finished text when the player is a woman. The next step is real per-gender templates for the romance text, then deleting `GSW`.
- Run `node tools/i18n-check.js` before committing text changes (0 problems now).

### Update: gender rules replaced by an explicit table

- The 43 regex rules (`GSW`) are gone. `GV` is a plain table of 126 whole texts with their other-gender version ("She laughs…" / "He laughs…", "Traje de lino" / "Vestido de lino"). It was generated from the old rules, so it can be read and corrected line by line.
- `_t()` looks the template up in `GV` when the player is a woman, before the values are filled in; the page lookup does the same for whole texts. Names are never touched.
- **Checked:** the all-screens tour ran in English and Spanish, as a man and as a woman. Every romance, drama and wardrobe text came out with the right gender, and the character screen hint was missing Spanish (fixed).
- **To add gendered text now:** write both versions and add the pair to `GV`.
- **Still open:** a plural helper, native-speaker review, and removing the page observer and the `fillText` patch (optional, see the shortcut note above).
