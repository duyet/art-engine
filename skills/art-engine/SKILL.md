---
name: art-engine
description: Makes post thumbnails, OG images and covers as gouache paintings drawn by code, each with a meaning. Use when asked for a card, cover, thumbnail or share image for AnyRouter, duyet.net or a post without a brand, or for "art like the other covers".
---

# Paintings and post cards

Needs Node 22 and access to the repository. Nothing to install in a clone:

```sh
git clone https://github.com/duyet/art-engine && cd art-engine
node bin/art.js card --preset=anyrouter --title="Bring your own key" --colors=128 --out=card.png
```

## Steps

1. Pick the preset: `anyrouter`, `duyet`, or `neutral` for anything else.
2. Run `node bin/art.js list` and choose the scene whose meaning fits the post. The share card of a whole site takes `--site=aidr.today` instead. The words of the slug often pick it already; `--subject=` sets it by hand.
3. Draw it. Sizes: `og` (links), `thumb` (posts on X), `square`, `portrait`, or `WxH`.
4. Open the PNG and look: does the title read at a small size, does the picture fit the text?
5. Hand over the picture with its meaning in one line (the command prints it; it is also good alt text), the slug and the edition.

## A post about somebody else's product

```sh
node bin/art.js card --preset=anyrouter --size=thumb --colors=128 \
  --title="<model name>" --number="Context=<value>" --number="Input / 1M=<value>" \
  --subject=lanterns --brand="#rrggbb" --logo=logo.svg --out=launch.png
```

- Take the colors and the logo from the company's own site or press kit. The logo is an SVG made of filled paths; the command refuses one it would draw wrong. Do not add it to this repository. The brand color becomes the ground of the painting.
- `--n` and `--share` put a fact into the drawing. `list` says what each picture counts. The engraved plates of the older editions (`--edition=2` for anyrouter, `3` for duyet, `1` for neutral) also take `--accent` and `--dark`.

## Rules

- Print and encode only facts you checked. Without a fact leave the option out.
- The same slug and edition draw the same plate for ever. To draw a published picture again pass both `--slug` and `--edition`.
- Keep titles short. "The title does not fit" means fewer words, not a smaller size.
- Never paste a photo, a painting or a screenshot under or over a picture.
- To add or change a drawing, read `CONTRIBUTING.md` first.
