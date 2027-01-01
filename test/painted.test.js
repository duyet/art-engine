/* The painted family. Its editions are a draft until LATEST moves to them; when it does, pin its pictures like the plates. */
import assert from "node:assert/strict"
import { createHash } from "node:crypto"
import { test } from "node:test"
import { drawPlate, renderCard } from "../node/index.js"
import { contrast } from "../src/brand.js"
import { coatFor, coverFor, layoutCard, PAINTED, PATTERNS } from "../src/index.js"

const scene = (variant, more) =>
  drawPlate({ pattern: "gouache", variant, seed: 7, w: 240, h: 150, ...more })
const hash = (o) => createHash("sha256").update(o.data).digest("hex")
const DRAFTS = { anyrouter: 3, duyet: 4, neutral: 2 }

test("a scene is the same each time, another seed is another picture, and it covers the canvas", () => {
  assert.deepEqual(Object.keys(PATTERNS.gouache.variants), Object.keys(PAINTED))
  for (const s of Object.keys(PAINTED)) {
    const one = scene(s)
    assert.equal(hash(one), hash(scene(s)), s)
    assert.notEqual(hash(one), hash(scene(s, { seed: 8 })), s)
    for (let i = 3; i < one.data.length; i += 4) assert.equal(one.data[i], 255, s)
  }
})

test("a fact changes what can be counted", () => {
  for (const s of ["orchard", "current", "pond", "terraces"])
    assert.notEqual(hash(scene(s, { facts: { n: 5 } })), hash(scene(s, { facts: { n: 8 } })), s)
})

test("a picture is a mix of its paints, so it can be stored once and colored later", () => {
  /* with every paint the same grey, only the light on the brushwork is left: no choice may read a color */
  const grey = (hex) =>
    Object.fromEntries(Object.keys(PATTERNS.gouache.palettes.Cobalt).map((k) => [k, hex]))
  const at = (hex) => scene("orchard", { palette: grey(hex) }).data
  const [low, mid, high] = ["#404040", "#606060", "#808080"].map(at)
  let off = 0
  for (let i = 0; i < mid.length; i += 4)
    off = Math.max(off, Math.abs(mid[i] - (low[i] + high[i]) / 2))
  assert.ok(off <= 1, `off by ${off}`)
})

test("type reads on every ground, a brand's own included", () => {
  const coats = { ...PATTERNS.gouache.palettes }
  for (const c of ["#000000", "#ffffff", "#7a3ff2", "#ffe600", "#00ff66"]) coats[c] = coatFor(c)
  for (const [name, c] of Object.entries(coats)) {
    assert.ok(contrast(c.cream, c.ground) >= 4.5, `${name}: ${contrast(c.cream, c.ground)}`)
    assert.ok(contrast(c.ink, c.paper) > 7, name)
  }
})

test("the draft editions draw cards, and say which subjects they know", () => {
  for (const [site, edition] of Object.entries(DRAFTS)) {
    assert.equal(coverFor("a-post", { site, edition }).pattern, "gouache")
    const png = renderCard({ title: "One key", preset: site, edition, size: { w: 600, h: 315 } })
    assert.ok(png.length > 30_000, site)
  }
  assert.throws(() => layoutCard({ title: "x", edition: 2, subject: "lock" }), /orchard, current/)
})
