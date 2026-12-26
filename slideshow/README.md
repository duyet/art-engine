# slideshow

Four 1080x1350 PNG slides from one JSON file: a cover with a plate, then three points, each under a strip cut from the same plate zoomed.

The engine has no dependencies and keeps none: this folder is the exception, with its own `package.json` for [sharp](https://sharp.pixelplumbing.com), and it is not part of the published package. Run it from a clone.

## Run

```sh
cd slideshow
npm install
node render.js example.json --preset=tips --out=out
```

That writes `out/1.png` to `out/4.png`. Do not commit the input of a real post: this repository is public.

| Preset | Plate | Ground |
|---|---|---|
| `tips` | lock | paper |
| `problem` | knot | deep |
| `list` | tesserae | deep |

## Input

See [example.json](example.json).

| Key | What it is |
|---|---|
| `series` | the name in the pill |
| `handle` | beside the logo at the foot |
| `hook` | the title of slide 1 |
| `points` | exactly 3, each with a `heading` and either `panels` (a list of short texts) or `number` (one figure, 330px) |
| `logo` | optional: `duyet` (default) or `anyrouter` |

Text never shrinks. What does not fit is an error that names the slide and the field, and nothing is written. Ligatures are off.

## Prompt

Give this to a language model with your notes after it, and save the answer as the input file.

```text
Write the input for a four-slide carousel from the notes below. Answer with JSON only, no code fence:

{
  "series": "...",
  "handle": "@...",
  "hook": "...",
  "points": [
    { "heading": "...", "panels": ["...", "..."] },
    { "heading": "...", "number": "..." },
    { "heading": "...", "panels": ["..."] }
  ]
}

Rules:
- Exactly 3 points. Each has a heading and either "panels" or "number", never both.
- series: at most 24 characters. hook: at most 60 characters. heading: at most 32 characters.
- panels: 1 or 2 per point at most 60 characters each, or 3 at most 32 characters each.
- number: at most 4 characters, such as "3x" or "80%", and only a figure that is in the notes. Use "panels" when the notes have no such figure.
- Plain words and short sentences. No emoji, no hashtags, no arrows or other symbols. Invent no facts.
- Use the handle from the notes, or "@example".

Notes:
```

## Test

```sh
npm test
```

## Fonts

Geist Medium is `../fonts/Geist-Medium.ttf`. `fonts/GeistMono-Medium.ttf` is the static file from [vercel/geist-font v1.10.0](https://github.com/vercel/geist-font/tree/v1.10.0/fonts/GeistMono/ttf), under the SIL Open Font License (`fonts/LICENSE-GeistMono.txt`).
