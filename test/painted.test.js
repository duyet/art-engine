/* The painted family. Its editions are published: painted.json pins their pictures like the plates. */
import assert from "node:assert/strict"
import { createHash } from "node:crypto"
import { readFileSync } from "node:fs"
import { test } from "node:test"
import { drawPlate, renderCard } from "../node/index.js"
import { contrast } from "../src/brand.js"
import {
  coatFor,
  coverFor,
  LATEST,
  layoutCard,
  PAINTED,
  PATTERNS,
  sceneOf,
  siteArt,
} from "../src/index.js"

const scene = (variant, more) =>
  drawPlate({ pattern: "gouache", variant, seed: 7, w: 240, h: 150, ...more })
const hash = (o) => createHash("sha256").update(o.data).digest("hex")
const EDITIONS = { anyrouter: 3, duyet: 4, neutral: 2 }
const pins = JSON.parse(readFileSync(new URL("painted.json", import.meta.url)))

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
  for (const s of Object.keys(PAINTED).filter((s) => !/nothing|share/.test(PAINTED[s].counts)))
    assert.notEqual(hash(scene(s, { facts: { n: 2 } })), hash(scene(s, { facts: { n: 9 } })), s)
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

test("the painted editions draw cards, and say which subjects they know", () => {
  for (const [site, edition] of Object.entries(EDITIONS)) {
    assert.equal(coverFor("a-post", { site, edition }).pattern, "gouache")
    const png = renderCard({ title: "One key", preset: site, edition, size: { w: 600, h: 315 } })
    assert.ok(png.length > 30_000, site)
  }
  assert.throws(() => layoutCard({ title: "x", edition: 2, subject: "lock" }), /orchard, current/)
})

/* a coarse look, 12x8 cells of 16 levels: the same on every machine, and it moves when a drawing does */
const look = (o) => {
  let out = ""
  for (let j = 0; j < 8; j++)
    for (let i = 0; i < 12; i++) {
      let sum = 0
      for (let y = 0; y < 18; y++)
        for (let x = 0; x < 20; x++) sum += o.data[((j * 18 + y) * 240 + i * 20 + x) * 4 + 1]
      out += Math.floor(sum / 360 / 16).toString(16)
    }
  return out
}

test("a scene and a slug keep their picture", () => {
  assert.deepEqual(Object.keys(pins.looks), Object.keys(PAINTED))
  for (const [s, want] of Object.entries(pins.looks)) {
    const now = look(scene(s))
    for (let i = 0; i < want.length; i++)
      assert.ok(
        Math.abs(parseInt(now[i], 16) - parseInt(want[i], 16)) <= 1,
        `${s} changed: add a scene instead`,
      )
  }
  for (const [key, want] of Object.entries(pins.slugs)) {
    const [slug, site, edition] = key.split(" ")
    const c = coverFor(slug, { site, edition: Number(edition) })
    assert.equal(`${c.variant} ${c.palette} ${c.seed}`, want, key)
  }
})

test("words pick the scene, and every site has one of its own", () => {
  assert.equal(sceneOf("byok-with-openrouter"), "keys")
  assert.equal(sceneOf("My homelab on Kubernetes"), "village")
  assert.equal(sceneOf("2026-12-26-hello"), undefined)
  const sites = Object.values(PAINTED).flatMap((p) => p.site ?? [])
  assert.equal(new Set(sites).size, sites.length)
  for (const s of sites) assert.ok(PATTERNS.gouache.palettes[siteArt(s).palette], s)
  assert.equal(layoutCard({ title: "x", siteArt: "aidr.today" }).cover.variant, "news")
  assert.throws(() => siteArt("example.com"), /No scene for "example.com"/)
})

test("the newest edition is a painted one and its scenes spread out", () => {
  for (const [site, edition] of Object.entries(EDITIONS)) {
    assert.equal(LATEST[site], edition)
    for (let i = 0; i < 400; i += 8) {
      const seen = new Set(
        Array.from({ length: 8 }, (_, j) => coverFor(`post-${i + j}`, { site, edition }).variant),
      )
      assert.ok(seen.size >= 3, `${site} ${i}: ${[...seen]}`)
    }
  }
})
