/* Draws the share card of each site outside the duyet.net monorepo: npm run sites -- <folder>
   A site commits the file it gets here. The apps of duyet.net draw theirs in duyet/monorepo. */
import { mkdirSync, writeFileSync } from "node:fs"
import { join } from "node:path"
import { renderCard } from "../node/index.js"

const out = process.argv[2]
if (!out) throw new Error("Say where the cards go: npm run sites -- <folder>")
mkdirSync(out, { recursive: true })

/* The marks of our own products, as filled paths. */
const OMA = {
  viewBox: [6, 6, 52, 52],
  d:
    "M22 6.25H42A15.75 15.75 0 0 1 57.75 22V42A15.75 15.75 0 0 1 42 57.75H22A15.75 15.75 0 0 1 6.25 42V22A15.75 15.75 0 0 1 22 6.25Z" +
    "M22 11.75A10.25 10.25 0 0 0 11.75 22V42A10.25 10.25 0 0 0 22 52.25H42A10.25 10.25 0 0 0 52.25 42V22A10.25 10.25 0 0 0 42 11.75Z" +
    "M19.945 16.055L30.945 27.055A2.75 2.75 0 0 1 27.055 30.945L16.055 19.945A2.75 2.75 0 0 1 19.945 16.055Z" +
    "M32 25A7 7 0 0 1 32 39A7 7 0 0 1 32 25Z",
}
const bar = (y) => `M5 ${y}H19A2 2 0 0 1 19 ${y + 4}H5A2 2 0 0 1 5 ${y}Z`
const AGENTSTATE = { viewBox: [3, 3, 18, 18], d: bar(4) + bar(10) + bar(16) }
const SHOTT = {
  viewBox: [0, 10, 70, 70],
  d: "M0 30H34A16 16 0 0 1 50 46V80H0ZM22 10H34A36 36 0 0 1 70 46V58A6 6 0 0 1 58 58V46A24 24 0 0 0 34 22H22A6 6 0 0 1 22 10Z",
}
const ONENI = {
  viewBox: [0, 0, 0.6688, 0.6991],
  matrix: [1, 0, 0, 1, 0.0492, 0.6073],
  d: "M0.2852 0.0117Q0.2095 0.0117 0.1521 -0.0222Q0.0947 -0.0562 0.0627 -0.1167Q0.0308 -0.1772 0.0308 -0.2573Q0.0308 -0.3374 0.0627 -0.3982Q0.0947 -0.459 0.1521 -0.4932Q0.2095 -0.5273 0.2852 -0.5273Q0.3613 -0.5273 0.4185 -0.4932Q0.4756 -0.459 0.5076 -0.3982Q0.5396 -0.3374 0.5396 -0.2573Q0.5396 -0.1772 0.5076 -0.1167Q0.4756 -0.0562 0.4185 -0.0222Q0.3613 0.0117 0.2852 0.0117ZM0.2852 -0.0913Q0.3247 -0.0913 0.3538 -0.1113Q0.3828 -0.1313 0.3987 -0.1687Q0.4146 -0.2061 0.4146 -0.2573Q0.4146 -0.3091 0.3987 -0.3464Q0.3828 -0.3838 0.3538 -0.4041Q0.3247 -0.4243 0.2852 -0.4243Q0.2456 -0.4243 0.2163 -0.4041Q0.187 -0.3838 0.1711 -0.3464Q0.1553 -0.3091 0.1553 -0.2573Q0.1553 -0.2056 0.1711 -0.1685Q0.187 -0.1313 0.2163 -0.1113Q0.2456 -0.0913 0.2852 -0.0913Z",
}

/* `subject`: another scene than the site's own, on the same ground */
const card = (file, siteArt, name, logo, title, line, subject) => {
  const preset = { site: "neutral", name, logo }
  const png = renderCard({ preset, siteArt, subject, title, line, maxColors: 256 })
  writeFileSync(join(out, `${file}.png`), png)
  console.log(`${file}.png  ${Math.round(png.length / 1024)} KB`)
}

card(
  "aidr-home",
  "aidr.today",
  "AI;DR",
  undefined,
  "AI news today, ranked every 30 minutes",
  "In English and Vietnamese. Every item links to its source.",
  "digest",
)
card("aidr", "aidr.today", "aidr.today", undefined, "AI;DR", "AI news digest, ranked, with a short summary.")
card(
  "oma",
  "oma.duyet.net",
  "oma",
  OMA,
  "Open Managed Agents",
  "Open-source alternative to Claude Managed Agents.",
  "sandpile",
)
card("oma-console", "oma.duyet.net", "oma", OMA, "Console", "Manage agents, sessions, and infrastructure.")
card(
  "agentstate",
  "agentstate.app",
  "AgentState",
  AGENTSTATE,
  "State and coordination for AI agent fleets",
  "State, leases, claims, tokens, and conversations.",
)
card("oneni", "oneni.vn", "oneni", ONENI, "Ex uno omnia.", "Từ một điểm khởi đầu, kiến tạo nên tất cả.")
card(
  "shott",
  "shott.duyet.net",
  "Shott",
  SHOTT,
  "Make screenshots worth sharing",
  "Hide private details and add a backdrop, on your iPhone.",
)
card(
  "scale",
  "scaleofuniverse",
  "Scale",
  undefined,
  "From the Planck length to the observable universe",
  "Zoom through 62 powers of ten.",
)
