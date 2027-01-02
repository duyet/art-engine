/* Is a new share card really out? node scripts/live-card.js <page address> <card file in the site's repo>
   It reads the page first and asks only for the card the page links. Asking for a new ?v= before the deploy is out
   makes the edge keep the old picture under the new address, for as long as that site caches its cards. */
import { readFileSync } from "node:fs"

const [page, file] = process.argv.slice(2)
if (!file) throw new Error("node scripts/live-card.js <page address> <card file>")
const html = await (await fetch(page)).text()
const tag = html.match(/<meta[^>]*["']og:image["'][^>]*>/)?.[0]
const link = tag?.match(/content=["']([^"']+)/)?.[1].replaceAll("&amp;", "&")
if (!link) throw new Error(`${page} links no og:image`)
const answer = await fetch(new URL(link, page))
const same = answer.ok && Buffer.from(await answer.arrayBuffer()).equals(readFileSync(file))
const keep = answer.headers.get("cache-control") ?? "no cache-control"
console.log(`${same ? "ok" : "NOT THE FILE"}  ${link}  (${keep})`)
if (!same)
  console.log(
    "The page may still be the old one: wait for the deploy. If the page is new, raise ?v= and deploy again.",
  )
process.exit(same ? 0 : 1)
