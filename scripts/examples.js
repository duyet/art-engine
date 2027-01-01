/* Draws the pictures in examples/ again: npm run examples */
import { writeFileSync } from "node:fs"
import { renderCard, renderPlate } from "../node/index.js"
import { coatFor } from "../src/index.js"

const save = (name, png) => {
  writeFileSync(new URL(`../examples/${name}.png`, import.meta.url), png)
  console.log(`examples/${name}.png  ${Math.round(png.length / 1024)} KB`)
}
const card = (name, options) => save(name, renderCard({ maxColors: 128, ...options }))

card("anyrouter-og", {
  preset: "anyrouter",
  title: "Bring your own key",
  line: "One endpoint, your keys, every model.",
})
card("duyet-thumb", { preset: "duyet", size: "thumb", title: "Notes on building a data platform" })
card("neutral-square", { size: "square", title: "What stays when the tools change" })
/* an invented product: its own colors, and its own numbers */
card("launch-portrait", {
  preset: "anyrouter",
  size: "portrait",
  title: "Example Model One",
  line: "An invented model, to show a launch card.",
  subject: "orchard",
  numbers: [
    { label: "Context", value: "1M" },
    { label: "Input / 1M tokens", value: "$0.50" },
  ],
  logo: { viewBox: [0, 0, 24, 24], d: "M12 0L24 12L12 24L0 12zM12 7L7 12L12 17L17 12z" },
  colors: coatFor("#7a3ff2"),
})
card("site-card", {
  preset: { site: "neutral", name: "AI;DR" },
  title: "AI news today, ranked every 30 minutes",
  siteArt: "aidr.today",
})
save(
  "plate-contour",
  renderPlate({ slug: "cheap-and-fast", edition: 1, w: 1200, h: 630, colors: 128 }),
)
