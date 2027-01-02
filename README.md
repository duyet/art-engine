# art-engine

Pictures painted by code, and post cards that carry one. Each picture has a meaning: a post gets a scene that fits its words, and each site has a scene of its own. Older editions draw engraved plates. The same slug gives the same picture for ever. No dependencies and no build step; it runs in a browser and in Node 22.

![A card for a post about bringing your own key: a key lifts five pins to one line](examples/anyrouter-og.png)

## From the command line

```sh
npx --yes github:duyet/art-engine card --preset=duyet --title="Notes on a data platform" --out=card.png
```

In a clone, `node bin/art.js` does the same. `art --help` lists the options and `art list` the plates with their meaning. The command prints the slug and the edition: keep both beside a picture you publish.

## In a Node script

```js
import { writeFileSync } from "node:fs"
import { renderCard, renderPlate } from "@duyet/art-engine/node"

writeFileSync("card.png", renderCard({ preset: "anyrouter", title: "Bring your own key", maxColors: 128 }))
writeFileSync("plate.png", renderPlate({ slug: "byok", site: "anyrouter", w: 1200, h: 630 }))
```

`maxColors` (`colors` for a plate) makes a file about four times smaller.

## On a website

```js
import { coverFor, create, drawCard, LATEST } from "@duyet/art-engine"

// a plate alone: any size, one still picture
const cover = coverFor("my-post", { site: "duyet", edition: LATEST.duyet })
create({ ...cover, grain: 0.75, w: canvas.width, h: canvas.height }).frame(canvas.getContext("2d"))

// a whole card; load Geist and Instrument Serif first (fonts/ has both)
await document.fonts.load("500 20px Geist")
await document.fonts.load('italic 20px "Instrument Serif"')
drawCard(canvas, { preset: "duyet", title: "My post" })
```

`draw(canvas, cover)` also animates the older families, and follows the size of the canvas. A plate takes 0.1 to 0.5 seconds to draw, so for a list of posts make the pictures at build time.

For a live page with every plate, run `python3 -m http.server` here and open `http://localhost:8000/examples/gallery.html`.

Four scenes are not composed at all: `veins`, `digest`, `sandpile` and `canopy` are small simulations that run for a while and are then painted. `examples/living.html` shows the same four alive in p5.js, with seeds, sliders and a canvas you can touch. Open it in a browser; it loads p5.js from a CDN. [The idea behind them](living/philosophy.md).

## For an agent

`skills/art-engine/SKILL.md` teaches a Claude agent to make cards with the command line. In Claude Code, copy or link that folder into `.claude/skills/`; elsewhere add the folder as a skill.

## A card

| Option | What it does |
|---|---|
| `title`, `line` | the type; an error says when it does not fit |
| `slug`, `edition` | pick the picture; made from the title, and the newest edition, when left out |
| `preset` | `anyrouter`, `duyet`, `neutral`, or your own `{ site, name, logo }` |
| `size` | `og` 1200x630, `thumb` 1200x675, `square` 1080x1080, `portrait` 1080x1350, or `{ w, h }` |
| `subject` | a picture by name, instead of the one the slug picks |
| `siteArt` | a domain such as `"aidr.today"`: the scene of that site, on its own ground |
| `facts` | `{ n }` a count or `{ share }` 0 to 1, shown in the drawing |
| `numbers` | up to four `{ label, value }` |
| `logo` | the logo of whoever the post is about, passed in by you: `readLogo(svg)` |
| `colors` | `brandPalette("#rrggbb", { accent, dark })` mixes a set from a brand's own |

The types in `src/index.d.ts` and `node/index.d.ts` describe the rest.

## What is not here

- The strips in a model lab's own pattern, bar charts, code cards and stored recolorable plates are still in the AnyRouter repository.
- In Node, families older than the plates need a full canvas: pass `createCanvas` from a library such as `@napi-rs/canvas`.
- Lettering in Node covers the letters of Geist (Latin and Vietnamese, among others). Another script needs `registerFont`; there is no text shaping.

The drawings are original.

## License

The code and the drawings are [free for any noncommercial purpose, with no AI reuse](LICENSE.md): the [PolyForm Noncommercial License 1.0.0](LICENSE-POLYFORM.md), and a ban on training AI on them or having AI copy or rewrite them into other work. An agent may still run the engine to draw. The licence does not cover the fonts in `fonts/`, which are under the SIL Open Font License (their licences are beside them), or give any right to the AnyRouter and duyet.net names and logos as marks.
