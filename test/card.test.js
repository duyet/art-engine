import assert from "node:assert/strict"
import { execFileSync, spawnSync } from "node:child_process"
import { mkdtempSync, readFileSync, rmSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { test } from "node:test"
import { fileURLToPath } from "node:url"
import { inflateSync } from "node:zlib"
import { createCanvas, readLogo, renderCard, renderPlate } from "../node/index.js"
import { brandPalette, contrast } from "../src/brand.js"
import { outlines } from "../src/card.js"
import { CARD_SIZES, layoutCard, PRESETS } from "../src/index.js"

const CLI = fileURLToPath(new URL("../bin/art.js", import.meta.url))
const sizeOf = (png) => [png.readUInt32BE(16), png.readUInt32BE(20)]

test("a card is drawn in every preset and size, the same each time", () => {
  for (const preset of Object.keys(PRESETS))
    for (const size of Object.keys(CARD_SIZES)) {
      const card = {
        title: "One key for every model",
        line: "A line.",
        preset,
        size,
        maxColors: 32,
      }
      const png = renderCard(card)
      assert.deepEqual(sizeOf(png), [CARD_SIZES[size].w, CARD_SIZES[size].h])
      assert.ok(png.length > 30_000, `${preset} ${size} looks empty`)
      if (size === "og") assert.ok(png.equals(renderCard(card)))
    }
})

test("a PNG holds all its rows", () => {
  const png = renderPlate({ slug: "byok", w: 120, h: 60, colors: 16 })
  const at = png.indexOf("IDAT")
  const data = png.subarray(at + 4, at + 4 + png.readUInt32BE(at - 4))
  assert.equal(inflateSync(data).length, 121 * 60)
})

test("what does not fit or does not exist is an error, not a broken card", () => {
  assert.throws(() => layoutCard({ title: " " }), /needs a title/)
  assert.throws(() => layoutCard({ title: "x", preset: "nope" }), /Unknown preset/)
  assert.throws(() => layoutCard({ title: "x", subject: "nope" }), /Unknown subject/)
  assert.throws(() => layoutCard({ title: "x", preset: "duyet", edition: 1 }), /has no plates/)
  assert.throws(() => renderCard({ title: "word ".repeat(200) }), /title does not fit/)
  assert.throws(
    () => renderPlate({ slug: "x", site: "duyet", edition: 1, w: 90, h: 90 }),
    /full canvas/,
  )
})

test("a palette from any brand color reads", () => {
  for (const brand of ["#000000", "#ffffff", "#808080", "#ff0000", "#00ff66", "#1a2bff", "#ffe600"])
    for (const dark of [false, true]) {
      const p = brandPalette(brand, { dark })
      assert.ok(contrast(p.chalk, p.deep) > 7, `${brand} deep`)
      for (const panel of ["paper", "pale", "tint", "second"])
        assert.ok(contrast(p[panel], p.ink) > 5.9, `${brand} ${panel}`)
    }
  assert.throws(() => brandPalette("red"), /#rrggbb/)
})

test("SVG paths become outlines", () => {
  assert.deepEqual(outlines("M0 0h4v4H0z"), [
    [
      [0, 0],
      [4, 0],
      [4, 4],
      [0, 4],
    ],
  ])
  assert.deepEqual(outlines("m1 1 2 0 0 2z"), [
    [
      [1, 1],
      [3, 1],
      [3, 3],
    ],
  ])
  const [circle] = outlines("M-5 0a5 5 0 1 0 10 0a5 5 0 1 0-10 0z")
  for (const [x, y] of circle) assert.ok(Math.abs(Math.hypot(x, y) - 5) < 1e-9)
  assert.ok(circle.length > 60)
  const [curve] = outlines("M0 0C0 10 10 10 10 0S20-10 20 0T30 0Q35 5 40 0")
  assert.deepEqual(curve.at(-1), [40, 0])
  assert.throws(() => outlines("M0 0 L x"), /Bad path/)
})

test("a logo is read whole or refused", () => {
  const svg = (inside) =>
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10">${inside}</svg>`
  const logo = readLogo(svg('<g transform="translate(1,2) scale(2)"><path d="M0 0h4v4z"/></g>'))
  assert.deepEqual(logo.matrix, [2, 0, 0, 2, 1, 2])
  for (const bad of [
    '<circle r="3"/>',
    '<path d="M0 0" fill="none"/>',
    '<path d="M0 0" fill-rule="evenodd"/>',
    "",
  ])
    assert.throws(() => readLogo(svg(bad)))
})

test("lettering is kerned and has a width", () => {
  const ctx = createCanvas(10, 10).getContext("2d")
  ctx.font = "500 100px Geist"
  const w = (s) => ctx.measureText(s).width
  assert.ok(w("To") < w("T") + w("o") - 3)
  assert.ok(w("mm") > w("ii"))
})

test("the command line writes a card and says what is wrong", () => {
  const dir = mkdtempSync(join(tmpdir(), "art-"))
  try {
    const out = join(dir, "a", "card.png")
    const args = [
      "card",
      "--title=Bring your own key",
      "--number=Price=$0",
      "--size=600x340",
      `--out=${out}`,
    ]
    assert.match(execFileSync("node", [CLI, ...args], { encoding: "utf8" }), /a way to every door/)
    assert.deepEqual(sizeOf(readFileSync(out)), [600, 340])
    const bad = spawnSync("node", [CLI, "card", "--title=x"], { encoding: "utf8" })
    assert.equal(bad.status, 1)
    assert.match(bad.stderr, /--out is missing/)
  } finally {
    rmSync(dir, { recursive: true })
  }
})
