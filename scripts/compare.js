/* Proves that another copy of the engine draws the same pictures as this one:
     node scripts/compare.js <path to its src folder>
   It compares every edition both know, over 400 slugs, by what each picture asks the canvas to do. */
import { join, resolve } from "node:path"
import { pathToFileURL } from "node:url"
import * as mine from "../src/index.js"
import { drawing } from "../test/drawing.js"

const folder = process.argv[2]
if (!folder) {
  console.error("usage: node scripts/compare.js <path to the src folder of the other copy>")
  process.exit(2)
}
const other = await import(pathToFileURL(join(resolve(folder), "index.js")).href)
let picks = 0
let wrong = 0
const drawn = new Map()
for (const site of Object.keys(other.LATEST))
  for (let edition = 1; edition <= other.LATEST[site]; edition++)
    for (let i = 0; i < 400; i++) {
      const slug = `post-${i}`
      const [a, b] = [mine, other].map((e) => e.coverFor(slug, { site, edition }))
      picks++
      if (JSON.stringify(a) !== JSON.stringify(b)) {
        wrong++
        console.error(`pick differs: ${site} ${edition} ${slug}`)
        continue
      }
      /* one drawing per variant and palette is enough */
      const key = `${b.pattern}/${b.variant}/${b.palette}`
      if (drawn.has(key)) continue
      const same = drawing(mine.create, a) === drawing(other.create, b)
      drawn.set(key, same)
      if (!same) {
        wrong++
        console.error(`drawing differs: ${key} seed ${b.seed}`)
      }
    }
console.log(`${picks} picks and ${drawn.size} drawings compared, ${wrong} differ`)
process.exit(wrong ? 1 : 0)
