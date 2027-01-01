/* Plates and cards as PNG files in Node, with no canvas library. */
import { readFileSync } from "node:fs"
import { coverFor, create, drawCard, LATEST } from "../src/index.js"
import { PlateCanvas } from "./canvas.js"
import { Font } from "./font.js"
import { encodePng } from "./png.js"

export { readLogo } from "./logo.js"
export { encodePng } from "./png.js"

const bundled = (file) => new Font(readFileSync(new URL(`../fonts/${file}`, import.meta.url)))
const fonts = new Map()
const ready = () => {
  if (!fonts.has("Geist")) fonts.set("Geist", bundled("Geist-Medium.ttf"))
  if (!fonts.has("Instrument Serif"))
    fonts.set("Instrument Serif", bundled("InstrumentSerif-Italic.ttf"))
  return fonts
}
/* Adds a TrueType font (the bytes of a .ttf) under a family name. */
export function registerFont(family, bytes) {
  fonts.set(family, new Font(bytes))
}
/* A canvas that draws plates and cards. For the older families pass one of a full canvas library instead. */
export const createCanvas = (w, h) => new PlateCanvas(w, h, ready())

/* The pixels of the picture of a slug, or of the options of `create`. */
export function drawPlate({
  slug,
  site = "neutral",
  edition = LATEST[site],
  subject,
  w,
  h,
  ...art
}) {
  const cover = slug === undefined ? { pattern: "plate" } : coverFor(slug, { site, edition })
  const options = { ...cover, ...(subject ? { variant: subject } : {}), ...art }
  if (!["plate", "gouache"].includes(options.pattern) && !art.createCanvas)
    throw new Error(
      `"${options.pattern}" needs a full canvas: pass createCanvas from a library such as @napi-rs/canvas`,
    )
  const make = art.createCanvas ?? createCanvas
  const canvas = make(w, h)
  const font = '"Instrument Serif", Georgia, serif'
  create({ grain: 0.75, font, ...options, w, h, createCanvas: make }).frame(canvas.getContext("2d"))
  const data = canvas.data?.length === w * h * 4 ? canvas.data : pixelsOf(canvas)
  return { width: w, height: h, data }
}
const pixelsOf = (c) => c.getContext("2d").getImageData(0, 0, c.width, c.height).data

export const renderPlate = ({ colors, ...options }) => encodePng(drawPlate(options), { colors })

/* A post card as a PNG; `maxColors` makes a smaller file. */
export function renderCard({ maxColors, ...options }) {
  const canvas = createCanvas(1, 1)
  drawCard(canvas, { createCanvas, ...options })
  return encodePng(canvas, { colors: maxColors })
}
