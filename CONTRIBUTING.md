# Contributing

`npm test` has to pass. There is nothing to install. `npm run examples` draws the pictures in `examples/` again.

## Three rules

1. **Editions are frozen.** Published links and scheduled posts keep their picture. Never edit an entry of `EDITIONS` (`src/covers.js`), a row of `WORDS` (`src/meaning.js`), a palette, or a drawing that is out. If `test/editions.test.js` fails, the change is wrong, not the number. Add a variant or an edition instead.
2. **A plate means something.** One subject, one idea, told in one line. If the caption does not explain why it is this drawing, it is not ready. A number in a drawing is a true one: a fact that is not known leaves the drawing its own number, which says nothing.
3. **Original art only.** Never copy an artwork, a layout, a character or a logo, and commit no picture of somebody else's work. Another company's logo is never in this repository; the caller passes it in.

## Add a plate

1. Draw it in `src/instruments.js` or `src/nature.js` as `plate((k) => { ... })`. `k` holds the tools of `src/press.js`: `panels`, `line`, `hatch`, `engrave`, `paint`, `cord`, `note`, `letter`. Lengths follow `k.S`, `k.wide` tells a wide canvas from a tall one, and `k.facts.n` is the count, if known.
2. Make it look like the others: two or three hard-edged panels, one drawing that runs across a cut, one accent, much empty paper.
3. Use only `source-over`, no gradient and no choice that reads a color. Stored plates are recolored by weights, and a test checks this.
4. Register it in `src/plates.js`.
5. Give it a caption and what it counts in `src/meaning.js`.
6. Look at it wide, tall and at 216x144, with three seeds and in a dark and a light palette.
7. Add its hash to `test/pictures.json`. Take it from the failure of the first test, and add only the new line.

Now it can be drawn by name. To let slugs pick it, add an edition per site in `src/covers.js` with a list that has it, and raise `LATEST`. The lists of the editions before stay as they are. `WORDS` serves every edition, so a word for the new plate needs a list of its own for the new edition too.

## Add a preset

Add a site with its own palettes to `src/covers.js` and `src/palettes.js` (no palette is shared between sites), and its name and logo to `PRESETS` in `src/card.js`. Only for sites of our own; anybody else passes `preset: { site: "neutral", name, logo }`.

## Card layout

Cards are not frozen: type, margins and sizes may get better. The plate on a card is.
