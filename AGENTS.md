# AGENTS.md

The plate engine for anyrouter.dev, duyet.net and Claude agents. Plain JavaScript, no dependencies, no build step. Read `CONTRIBUTING.md` before changing a drawing.

- `src/`: the engine and the cards. Runs in a browser; imports only its own files, so the folder can be copied.
  - `covers.js` slug to picture, frozen editions. `meaning.js` captions and words. `press.js` tools of a plate. `instruments.js`, `nature.js` the 18 plates. `palettes.js`, `brand.js` colors. `card.js` layout, presets, logo paths.
  - `brush.js` the paint and brush of the `gouache` family, the newest editions. `orchard.js`, `fields.js` scenes for posts, `sites.js`, `pages.js` the scene of each site, `things.js` what they share (a robot, a page, a bubble), `scenes.js` the list.
  - `living.js` four simulations with no pixels in them, `emergent.js` the scenes that paint their state.
  - `cells.js`, `dial.js`, `grain.js`, `collage.js` families of older editions, `maths.js` free to use by name.
- `node/`: `canvas.js` a small canvas (filled shapes only, no scaling), `font.js` TrueType outlines and kerning, `png.js`, `logo.js`.
- `living/`: the same simulations alive in p5.js, made with Anthropic's algorithmic-art skill: `philosophy.md` first, then `viewer.html` on the skill's template. `npm run examples` writes `examples/living.html` from it. p5.js comes from a CDN in that page only.
- `slideshow/`: four carousel slides from JSON. The one folder with a dependency (sharp, in its own `package.json`); run its tests there. Not in the published package.
- `bin/art.js`: the command line. `skills/art-engine/SKILL.md` documents it for agents; change both together.
- `test/editions.test.js`: what may never change. `test/reference/`: pictures made by the source repositories; never draw them again with this code.

Rules:

- Never edit the pins in `test/` to make a change pass. Add a variant or an edition.
- `npm test` before every commit. After a visible change run `npm run examples` and look at the pictures.
- No dependency, no logo or picture of a third party, no secret.
- `npm run sites -- <folder>` draws the share cards of our other sites; add a site there, and commit its card in its own repo.
- `node scripts/compare.js <other src>` proves that another copy draws the same.

Lessons, each with what stops it from coming back. Add to them in the same pull request as the fix:

- **A new card, and the old picture still live, twice.** The first time the card's address had no version. The second time the new `?v=` was opened before the deploy was out, so the edge stored the old picture there. Raise `?v=` in the commit that changes the card, never open the new address yourself, and ask `node scripts/live-card.js <page> <file>`, which reads the page first. Give it the file as it is on `main` of the site's repo: an old checkout says a good card is wrong. A card is live when it says `ok`.
- **A simulation that was right for one seed in one frame.** Some canopies stopped as saplings on half-width cards, and it was seen only after the push to main. A law in `test/living.test.js` runs over several seeds in the wide, the square and the tall frame, and a new scene is looked at in all three before it is merged.
- **Saying that a thing is broken, or works, from the wrong measure.** Measure what gets painted, with the settings of the scene, and see a new check fail once before you believe it.
