/* Editions are frozen: the same slug, site and edition give the same picture for ever. A failure here means
   published pictures would change. Do not update the numbers; add an edition or a variant instead. */
import assert from "node:assert/strict"
import { readdirSync, readFileSync } from "node:fs"
import { test } from "node:test"
import { gunzipSync } from "node:zlib"
import { drawPlate } from "../node/index.js"
import { contrast } from "../src/brand.js"
import { coverFor, create, LATEST, MEANING, PATTERNS, SUBJECTS, subjectOf } from "../src/index.js"
import { drawing } from "./drawing.js"

const read = (path) => readFileSync(new URL(path, import.meta.url))
const pins = JSON.parse(read("pictures.json"))
const FAMILIES = ["cells", "dial", "grain", "collage", "plate"]
const pick = (slug, site, edition) => {
  const c = coverFor(slug, { site, edition })
  return `${c.pattern}/${c.variant} ${c.palette} ${c.seed}`
}

test("every variant draws what the source repositories draw", () => {
  const all = FAMILIES.flatMap((pattern) =>
    Object.keys(PATTERNS[pattern].variants).map((variant) => ({ pattern, variant })),
  )
  const now = all.map((a) => [`${a.pattern}/${a.variant}`, drawing(create, { ...a, seed: 7 })])
  assert.deepEqual(Object.fromEntries(now), pins)
})

test("a slug keeps its picture", () => {
  const want = {
    "pricing anyrouter 1": "cells/neuron Copper 16721",
    "2026-12-26-google-gemini-helium anyrouter 1": "cells/neuron Amber 30717",
    "pricing anyrouter 2": "plate/moon Sky 16721",
    "models anyrouter 2": "plate/leaf Fern 20937",
    "byok anyrouter 2": "plate/lock Sage 18328",
    "mcp anyrouter 2": "plate/switchboard Sage 76091",
    "herdr duyet 1": "cells/onion Ink 33771",
    "grok-bot duyet 1": "cells/fibre Iodine 54175",
    "clickhouse duyet 1": "grain/smoke Lagoon 73508",
    "i-dont-read-code-anymore duyet 2": "dial/compass Straw 16308",
    "grok-bot duyet 2": "cells/leaf Iodine 54175",
    "i-dont-read-code-anymore duyet 3": "plate/tesserae Lichen 16308",
    "grok-bot duyet 3": "plate/switchboard Kraft 54175",
    "open-managed-agents duyet 3": "plate/orrery Madder rose 58273",
    "pricing neutral 1": "plate/moon Linen 16721",
    "hello-world neutral 1": "plate/diptych Moss 7358",
  }
  const now = Object.keys(want).map((key) => {
    const [slug, site, edition] = key.split(" ")
    return [key, pick(slug, site, Number(edition))]
  })
  assert.deepEqual(Object.fromEntries(now), want)
  assert.deepEqual({ ...LATEST }, { anyrouter: 3, duyet: 4, neutral: 2 })
  assert.equal(pick("pricing", "anyrouter"), want["pricing anyrouter 1"])
  assert.equal(pick("grok-bot", "duyet"), want["grok-bot duyet 2"])
  assert.throws(() => coverFor("x", { edition: 9 }), /No edition 9/)
})

/* reference/ holds pictures drawn by the source repositories' own renderers, as gzipped RGB of 480x270:
   duyet-* by packages/art of duyet/monorepo, anyrouter-* by a full canvas library as in anyrouter. */
test("the pixels match pictures drawn by the source repositories", () => {
  const files = readdirSync(new URL("reference/", import.meta.url)).filter((f) => f.endsWith(".gz"))
  assert.equal(files.length, 5)
  for (const file of files) {
    const [, site, slug] = /^([a-z]+)-(.*)\.gz$/.exec(file)
    const want = gunzipSync(read(`reference/${file}`))
    const edition = { duyet: 3, anyrouter: 2 }[site]
    const { data } = drawPlate({ slug, site, edition, w: 480, h: 270 })
    let sum = 0
    for (let i = 0; i < want.length; i++)
      sum += Math.abs(want[i] - data[((i / 3) | 0) * 4 + (i % 3)])
    /* the lettering is set by another library there, and a full canvas smooths edges its own way */
    const most = { duyet: 0.05, anyrouter: 2 }[site]
    assert.ok(sum / want.length <= most, `${file}: off by ${sum / want.length} of 255 on average`)
  }
})

test("each edition picks all its 18 plates, and sites share no palette", () => {
  const palettes = {}
  for (const [site, edition] of Object.entries({ anyrouter: 2, duyet: 3, neutral: 1 })) {
    const seen = new Set()
    palettes[site] = new Set()
    for (let i = 0; i < 3000; i++) {
      const c = coverFor(`post-${i}`, { site, edition })
      assert.ok(PATTERNS[c.pattern].variants[c.variant] && PATTERNS[c.pattern].palettes[c.palette])
      seen.add(c.variant)
      palettes[site].add(c.palette)
    }
    assert.equal(seen.size, 18)
  }
  const all = Object.values(palettes).flatMap((p) => [...p])
  assert.equal(new Set(all).size, all.length)
})

test("every plate has a meaning, and words pick it", () => {
  assert.deepEqual(["byok", "failover-routing", "claude-api-pricing", "post-7"].map(subjectOf), [
    "lock",
    "junction",
    "moon",
    undefined,
  ])
  for (const s of SUBJECTS) {
    assert.ok(MEANING[s].caption.length > 20 && MEANING[s].counts, s)
    assert.equal(PATTERNS.plate.variants[s].note, MEANING[s].caption)
  }
})

test("a fact changes the drawing, and another seed another one", () => {
  const plate = (variant, more) => drawing(create, { pattern: "plate", variant, seed: 7, ...more })
  for (const variant of ["shell", "columns", "delta", "lens", "arch", "lock"])
    assert.equal(new Set([4, 6, 8].map((n) => plate(variant, { facts: { n } }))).size, 3, variant)
  assert.notEqual(plate("diptych", { facts: { share: 0.2 } }), plate("diptych"))
  for (const s of SUBJECTS) assert.notEqual(plate(s, { seed: 8 }), pins[`plate/${s}`], s)
})

test("ink reads on every panel of every palette", () => {
  for (const [name, p] of Object.entries(PATTERNS.plate.palettes)) {
    assert.ok(contrast(p.paper, p.ink) > 7 && contrast(p.chalk, p.deep) > 7, name)
    for (const panel of [p.tint, p.second]) assert.ok(contrast(panel, p.ink) > 6, name)
  }
})

test("a plate stays a mix of its palette, and the engine imports nothing from outside", () => {
  const dir = new URL("../src/", import.meta.url)
  for (const f of readdirSync(dir).filter((f) => f.endsWith(".js"))) {
    const code = readFileSync(new URL(f, dir), "utf8")
    for (const [, from] of code.matchAll(/from "([^"]+)"/g))
      assert.match(from, /^\.\/[a-z]+\.js$/, f)
    if (!["press.js", "instruments.js", "nature.js"].includes(f)) continue
    const modes = [...code.matchAll(/globalCompositeOperation = "([^"]+)"/g)].map((m) => m[1])
    const allowed = f === "press.js" ? ["source-over", "destination-out"] : ["source-over"]
    assert.ok(
      modes.every((m) => allowed.includes(m)),
      f,
    )
    assert.doesNotMatch(code, /createLinearGradient|createRadialGradient/, f)
  }
})
