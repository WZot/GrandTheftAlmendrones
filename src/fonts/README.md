# Embedded fonts

The game embeds two fonts as base64 in the built `gta.html`, so it looks the same offline. `tools/build.js` reads these files.

| File | Font | Used for | Source |
|---|---|---|---|
| `lobster-latin.woff2` | Lobster, regular | Headings, money, logo | Google Fonts (latin subset) |
| `quicksand-latin.woff2` | Quicksand, variable weight 300 to 700 | Body text, buttons | Google Fonts (latin subset) |

Both fonts are licensed under the SIL Open Font License 1.1 (<https://openfontlicense.org>), as listed on Google Fonts. The fonts are not covered by the GPL of the game code. Lobster is by Impallari Type; Quicksand is by Andrew Paglinawan and the Quicksand Project Authors. The latin subset covers Spanish letters and punctuation (á é í ó ú ñ ü ¿ ¡). Emoji come from the system.

To update a font, download the new woff2 file from Google Fonts, replace it here, and run `node tools/build.js`.
