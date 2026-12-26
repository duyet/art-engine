/* Four 1080x1350 slides from a JSON file: a cover with a plate, then three points under strips cut from the
   same plate zoomed. Type is filled outlines, so it is the same on every machine; sharp makes the PNG. */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs"
import { join, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import { parseArgs } from "node:util"
import sharp from "sharp"
import { Font } from "../node/font.js"
import { createCanvas, renderPlate } from "../node/index.js"
import { contrast } from "../src/brand.js"
import { PRESETS as MARKS } from "../src/card.js"

const W = 1080
const H = 1350
const M = 72
const INNER = W - 2 * M
const ART = 610
const STRIP = 300
const FOOT = 1250
/* content stops here, above the logo and handle */
const BOTTOM = 1190
const ROLES = ["paper", "pale", "tint", "second", "deep", "ink", "chalk", "spot"]

/* `spots`: where the three strips are cut from the zoomed plate, 0 to 1 across and down */
const preset = (colors, look) => ({
  palette: Object.fromEntries(colors.split(" ").map((c, i) => [ROLES[i], `#${c}`])),
  ...look,
})
export const PRESETS = {
  tips: preset("f7c93e fff3c9 ee8f2a e9793a 5a2003 2a1206 fff3d2 d43d22", {
    plate: "lock",
    n: 3,
    seed: 11,
    zoom: 1.9,
    ground: "paper",
    spots: [
      [0, 0.12],
      [0.62, 0.45],
      [1, 0.9],
    ],
  }),
  problem: preset("8fbbe0 f5f3e9 efcf7f 5b9ad6 123f78 0d1e36 f7f1df e2532c", {
    plate: "knot",
    seed: 25,
    zoom: 1.7,
    ground: "deep",
    spots: [
      [0.35, 0.2],
      [0.7, 0.55],
      [0.3, 0.9],
    ],
  }),
  list: preset("a9d3a6 f6f4e2 f0d67a 5fae86 0f5a3c 0c2419 f7f2dd e2562f", {
    plate: "tesserae",
    n: 3,
    seed: 39,
    zoom: 1.6,
    ground: "deep",
    spots: [
      [0.95, 0.15],
      [0.05, 0.85],
      [0.6, 0.5],
    ],
  }),
}

const face = (file) => new Font(readFileSync(new URL(file, import.meta.url)))
const SANS = face("../fonts/Geist-Medium.ttf")
const MONO = face("./fonts/GeistMono-Medium.ttf")

/* The plate lettering is left out: fillText does nothing on the canvases it is drawn on. */
const silent = (w, h) => {
  const canvas = createCanvas(w, h)
  canvas.getContext("2d").fillText = () => {}
  return canvas
}

/* ---------- type ---------- */
function setLine(text, { font, size, tracking = 0 }, where) {
  let set
  try {
    set = font.set(text, size)
  } catch (error) {
    throw new Error(`${where}: ${error.message}`)
  }
  const extra = tracking * size
  return {
    ...set,
    placed: set.placed.map((g, i) => ({ ...g, x: g.x + i * extra })),
    width: set.width + extra * (set.placed.length - 1),
  }
}
const widthOf = (text, style, where) => setLine(text, style, where).width

/* one line of letters as a path, `y` on the baseline */
function draw(text, x, y, style, fill, where = "text") {
  const { placed, k } = setLine(text, style, where)
  let d = ""
  for (const g of placed)
    for (const line of style.font.outline(g.glyph))
      d += `M${line.map(([u, v]) => `${(x + g.x + u * k).toFixed(2)} ${(y - v * k).toFixed(2)}`).join("L")}Z`
  return `<path fill="${fill}" d="${d}"/>`
}

function wrap(text, style, width, where) {
  const words = text.trim().split(/\s+/)
  for (const word of words)
    if (widthOf(word, style, where) > width)
      throw new Error(`${where} does not fit: the word "${word}" is wider than its box`)
  const at = (limit) =>
    words.reduce((lines, word) => {
      const joined = lines.length && `${lines.at(-1)} ${word}`
      if (joined && widthOf(joined, style, where) <= limit) lines[lines.length - 1] = joined
      else lines.push(word)
      return lines
    }, [])
  let lines = at(width)
  /* lines of about the same length, so no word is left alone at the end */
  for (let limit = width * 0.97; limit > width * 0.5; limit *= 0.97) {
    const next = at(limit)
    if (next.length > lines.length || next.some((l) => widthOf(l, style, where) > limit)) break
    lines = next
  }
  return lines
}

/* wrapped lines from `top` down; `height` is what they take */
function block(text, { x, top, width, style, lead, fill }, where) {
  const lines = wrap(text, style, width, where)
  const step = style.size * lead
  const svg = lines.map((l, i) =>
    draw(l, x, top + step * i + step * 0.5 + style.size * 0.355, style, fill, where),
  )
  return { svg: svg.join(""), height: lines.length * step }
}
const mustFit = (bottom, limit, where) => {
  if (bottom > limit)
    throw new Error(`${where} does not fit: ${Math.ceil(bottom - limit)}px too tall; shorten it`)
}

/* ---------- input ---------- */
export function validate(input) {
  const text = (value, name) => {
    if (typeof value !== "string" || !value.trim())
      throw new Error(`"${name}" has to be a non-empty string`)
  }
  if (!input || typeof input !== "object") throw new Error("The input has to be a JSON object")
  for (const key of ["series", "handle", "hook"]) text(input[key], key)
  if (input.logo !== undefined && !["duyet", "anyrouter"].includes(input.logo))
    throw new Error('"logo" is "duyet" or "anyrouter"')
  if (!Array.isArray(input.points) || input.points.length !== 3)
    throw new Error('"points" has to be a list of exactly 3')
  for (const [i, p] of input.points.entries()) {
    const at = `points[${i}]`
    text(p?.heading, `${at}.heading`)
    if ((p.panels === undefined) === (p.number === undefined))
      throw new Error(`"${at}" needs either "panels" or "number", not both`)
    if (p.number !== undefined) {
      text(p.number, `${at}.number`)
      continue
    }
    if (!Array.isArray(p.panels) || !p.panels.length)
      throw new Error(`"${at}.panels" has to be a non-empty list`)
    for (const [j, s] of p.panels.entries()) text(s, `${at}.panels[${j}]`)
  }
  return input
}

/* ---------- slides ---------- */
function frame(input, { palette, ground }, n, top) {
  const where = `slide ${n}`
  const ink = ground === "deep" ? palette.chalk : palette.ink
  const onSpot =
    contrast(palette.spot, palette.chalk) > contrast(palette.spot, palette.ink)
      ? palette.chalk
      : palette.ink
  const mono = { font: MONO, size: 30 }
  const series = { ...mono, tracking: 0.08 }
  const count = `${n}/4`
  const countWidth = widthOf(count, mono, where)
  const label = input.series.toUpperCase()
  const pill = widthOf(label, series, `${where} series`) + 56
  if (pill > INNER - countWidth - 32) throw new Error(`${where} series does not fit; shorten it`)

  const mark = MARKS[input.logo ?? "duyet"].logo
  const [left, high, w, h] = mark.viewBox
  const size = 44
  const k = size / h
  const handleX = M + w * k + 20
  const handle = { font: MONO, size: 34 }
  if (handleX + widthOf(input.handle, handle, `${where} handle`) > W - M)
    throw new Error(`${where} handle does not fit; shorten it`)

  return [
    `<rect x="${M}" y="${top}" width="${pill}" height="56" rx="28" fill="${palette.spot}"/>`,
    draw(label, M + 28, top + 38, series, onSpot, `${where} series`),
    draw(count, W - M - countWidth, top + 38, mono, ink),
    `<g transform="translate(${M} ${FOOT - size / 2}) scale(${k}) translate(${-left} ${-high})${mark.matrix ? ` matrix(${mark.matrix.join(" ")})` : ""}"><path fill="${ink}" d="${mark.d}"/></g>`,
    draw(input.handle, handleX, FOOT + 11, handle, ink, `${where} handle`),
  ].join("")
}

function cover(input, look) {
  const { palette, ground } = look
  const style = { font: SANS, size: 100, tracking: -0.035 }
  const fill = ground === "deep" ? palette.chalk : palette.ink
  const hook = block(
    input.hook,
    { x: M, top: 756, width: INNER, style, lead: 1.06, fill },
    "slide 1 hook",
  )
  mustFit(756 + hook.height, BOTTOM, "slide 1 hook")
  return frame(input, look, 1, ART + 48) + hook.svg
}

function body(input, look, i) {
  const { palette, ground } = look
  const n = i + 2
  const point = input.points[i]
  const fill = ground === "deep" ? palette.chalk : palette.ink
  const where = `slide ${n}`
  let svg = frame(input, look, n, STRIP + 48)
  const heading = block(
    point.heading,
    {
      x: M,
      top: 448,
      width: INNER,
      style: { font: SANS, size: 80, tracking: -0.03 },
      lead: 1.1,
      fill,
    },
    `${where} heading`,
  )
  mustFit(heading.height, 80 * 1.1 * 3, `${where} heading`)
  svg += heading.svg
  let top = 448 + heading.height + 44

  if (point.number !== undefined) {
    const style = { font: SANS, size: 330, tracking: -0.05 }
    const width = widthOf(point.number, style, `${where} number`)
    if (width > INNER)
      throw new Error(`${where} number does not fit: it is wider than the slide at 330px`)
    mustFit(top + 330, BOTTOM, `${where} number`)
    /* figures are about 0.71 of the size high; centred in the room that is left */
    const baseline = (top + BOTTOM) / 2 + 330 * 0.355
    const color = ground === "deep" ? palette.tint : palette.spot
    return svg + draw(point.number, M, baseline, style, color, `${where} number`)
  }

  point.panels.forEach((text, j) => {
    const inner = block(
      text,
      {
        x: M + 120,
        top: top + 40,
        width: INNER - 160,
        style: { font: SANS, size: 46 },
        lead: 1.3,
        fill: palette.ink,
      },
      `${where} panel ${j + 1}`,
    )
    const height = inner.height + 80
    mustFit(top + height, BOTTOM, `${where} panel ${j + 1}`)
    svg += `<rect x="${M}" y="${top}" width="${INNER}" height="${height}" rx="28" fill="${palette.pale}"/>`
    svg += draw(
      String(j + 1).padStart(2, "0"),
      M + 40,
      top + 40 + 46 * 0.65 + 46 * 0.355 - 5,
      { font: MONO, size: 34 },
      palette.spot,
    )
    svg += inner.svg
    top += height + 24
  })
  return svg
}

/* The four PNGs, in order. Every text is laid out first, so what does not fit is said before any drawing. */
export async function renderSlides(input, name) {
  validate(input)
  if (!Object.hasOwn(PRESETS, name))
    throw new Error(`Unknown preset "${name}". Use one of: ${Object.keys(PRESETS).join(", ")}`)
  const look = PRESETS[name]
  const type = [cover(input, look), ...input.points.map((_, i) => body(input, look, i))]

  const { palette, plate, n, seed, zoom, ground, spots } = look
  const art = { palette, seed, grain: 0.75, createCanvas: silent }
  const picture = { ...art, subject: plate, facts: n ? { n } : {} }
  const paper = renderPlate({ ...art, pattern: "plate", ground, w: W, h: H })
  const front = renderPlate({ ...picture, w: W, h: ART })
  const [zw, zh] = [Math.round(W * zoom), Math.round(ART * zoom)]
  const big = renderPlate({ ...picture, w: zw, h: zh })
  const strips = await Promise.all(
    spots.map(([x, y]) =>
      sharp(big)
        .extract({
          left: Math.round((zw - W) * x),
          top: Math.round((zh - STRIP) * y),
          width: W,
          height: STRIP,
        })
        .png()
        .toBuffer(),
    ),
  )
  return Promise.all(
    [front, ...strips].map((top, i) =>
      sharp(paper)
        .composite([
          { input: top, left: 0, top: 0 },
          {
            input: Buffer.from(
              `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">${type[i]}</svg>`,
            ),
            left: 0,
            top: 0,
          },
        ])
        .removeAlpha()
        .png()
        .toBuffer(),
    ),
  )
}

async function main() {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: { preset: { type: "string" }, out: { type: "string" } },
  })
  if (positionals.length !== 1 || !values.preset || !values.out)
    throw new Error("Usage: node render.js <input.json> --preset=tips|problem|list --out=<folder>")
  const input = JSON.parse(readFileSync(positionals[0], "utf8"))
  const slides = await renderSlides(input, values.preset)
  mkdirSync(values.out, { recursive: true })
  for (const [i, png] of slides.entries()) writeFileSync(join(values.out, `${i + 1}.png`), png)
  console.log(`4 slides in ${resolve(values.out)}`)
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url))
  main().catch((error) => {
    console.error(error.message)
    process.exitCode = 1
  })
