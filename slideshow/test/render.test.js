import assert from "node:assert/strict"
import { spawnSync } from "node:child_process"
import { mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { test } from "node:test"
import { fileURLToPath } from "node:url"
import { renderSlides, validate } from "../render.js"

const at = (file) => fileURLToPath(new URL(`../${file}`, import.meta.url))
const example = () => JSON.parse(readFileSync(at("example.json"), "utf8"))
const changed = (change) => {
  const input = example()
  change(input)
  return input
}

test("the example makes 4 slides of 1080x1350", () => {
  const out = mkdtempSync(join(tmpdir(), "slides-"))
  try {
    const run = spawnSync(
      "node",
      [at("render.js"), at("example.json"), "--preset=tips", `--out=${out}`],
      {
        encoding: "utf8",
      },
    )
    assert.equal(run.status, 0, run.stderr)
    assert.deepEqual(readdirSync(out).sort(), ["1.png", "2.png", "3.png", "4.png"])
    for (const file of readdirSync(out)) {
      const png = readFileSync(join(out, file))
      assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [1080, 1350])
    }
  } finally {
    rmSync(out, { recursive: true })
  }
})

test("text that does not fit is an error that names it", async () => {
  const fails = (change, message) => assert.rejects(renderSlides(changed(change), "tips"), message)
  const long = "word ".repeat(80)
  await fails((i) => (i.series = long), /slide 1 series does not fit/)
  await fails((i) => (i.handle = long), /handle does not fit/)
  await fails((i) => (i.hook = long), /slide 1 hook does not fit/)
  await fails((i) => (i.points[0].heading = long), /slide 2 heading does not fit/)
  await fails((i) => (i.points[0].panels = [long]), /slide 2 panel 1 does not fit/)
  await fails((i) => (i.points[1].number = "1,000,000"), /slide 3 number does not fit/)
  await fails((i) => (i.hook = "w".repeat(40)), /wider than its box/)
})

test("bad input is refused", async () => {
  const bad = (change, message) => assert.throws(() => validate(changed(change)), message)
  bad((i) => delete i.handle, /"handle"/)
  bad((i) => (i.hook = " "), /"hook"/)
  bad((i) => i.points.pop(), /exactly 3/)
  bad((i) => (i.points[0].number = "1"), /either "panels" or "number"/)
  bad((i) => delete i.points[0].panels, /either "panels" or "number"/)
  bad((i) => (i.points[0].panels = []), /non-empty list/)
  bad((i) => (i.logo = "acme"), /"logo"/)
  await assert.rejects(renderSlides(example(), "nope"), /Unknown preset/)
})
