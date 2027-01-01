#!/usr/bin/env node
/* Draws a plate or a card from the command line. */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs"
import { dirname } from "node:path"
import { parseArgs } from "node:util"
import { readLogo, renderCard, renderPlate } from "../node/index.js"
import {
  brandPalette,
  CARD_SIZES,
  coatFor,
  LATEST,
  layoutCard,
  MEANING,
  PAINTED,
  PRESETS,
} from "../src/index.js"

const HELP = `art-engine: pictures drawn by code

  art card  --title="..." --out=card.png [options]    a post card: type and a plate
  art plate --slug=...    --out=plate.png [options]   the plate alone
  art list                                            the subjects and what they mean

  --preset=${Object.keys(PRESETS).join("|")}   (neutral)
  --slug=...        what picks the picture; the title when left out
  --size=${Object.keys(CARD_SIZES).join("|")}|WxH   (og; a plate: 1200x630)
  --edition=N       a frozen edition, to draw a published picture again (the newest)
  --subject=...     a plate by name instead of the one the slug picks
  --n=N --share=S   facts the plate shows: a count, or a share from 0 to 1. Only true ones.
  --colors=N        2 to 256 colors, for a much smaller file
 card only
  --site=...        the one picture of a site by its domain, e.g. aidr.today; list names them
  --line="..."      one line under the title
  --number="Label=Value"   a big figure; up to four times
  --logo=file.svg   the logo of whoever the post is about, made of filled paths
  --brand=#rrggbb [--accent=#rrggbb] [--dark]   colors mixed from a brand's own`

const fail = (message) => {
  console.error(`error: ${message}`)
  process.exit(1)
}
function sizeOf(text) {
  const m = /^(\d+)x(\d+)$/.exec(text)
  if (m) return { w: Number(m[1]), h: Number(m[2]) }
  return CARD_SIZES[text] ?? fail(`Unknown size "${text}"`)
}
const numberOf = (text, name) => {
  const v = Number(text)
  return Number.isFinite(v) ? v : fail(`--${name} is not a number`)
}

function main() {
  const string = { type: "string" }
  const flag = { type: "boolean" }
  const { values: v, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      title: string,
      line: string,
      slug: string,
      preset: string,
      size: string,
      edition: string,
      subject: string,
      n: string,
      share: string,
      colors: string,
      logo: string,
      site: string,
      brand: string,
      accent: string,
      out: string,
      dark: flag,
      help: { type: "boolean", short: "h" },
      number: { type: "string", multiple: true },
    },
  })
  const [command] = positionals
  if (v.help || !command) return console.log(HELP)
  if (command === "list") {
    for (const [name, { caption, counts, site }] of Object.entries({ ...MEANING, ...PAINTED }))
      console.log(
        `${name.padEnd(12)} ${caption}\n${" ".repeat(13)}--n: ${counts}${site ? `\n${" ".repeat(13)}--site=${site}` : ""}`,
      )
    return
  }
  if (!["card", "plate"].includes(command)) fail(`Unknown command "${command}"`)
  if (!v.out) fail("--out is missing")
  const preset = v.preset ?? "neutral"
  if (!PRESETS[preset]) fail(`Unknown preset "${preset}"`)
  const size = sizeOf(v.size ?? "og")
  const facts = {
    ...(v.n === undefined ? {} : { n: numberOf(v.n, "n") }),
    ...(v.share === undefined ? {} : { share: numberOf(v.share, "share") }),
  }
  const edition = v.edition === undefined ? LATEST[preset] : numberOf(v.edition, "edition")
  const colors = v.colors === undefined ? undefined : numberOf(v.colors, "colors")
  let png
  let what
  if (command === "plate") {
    if (!v.slug) fail("--slug is missing")
    const { subject } = v
    png = renderPlate({ slug: v.slug, site: preset, edition, subject, facts, colors, ...size })
    what = `${v.slug}, edition ${edition}`
  } else {
    const card = {
      title: v.title ?? fail("--title is missing"),
      line: v.line,
      slug: v.slug,
      preset,
      size,
      edition,
      subject: v.subject,
      facts,
      numbers: v.number?.map((text) => {
        const at = text.indexOf("=")
        if (at < 1) fail(`--number="${text}" should be "Label=Value"`)
        return { label: text.slice(0, at), value: text.slice(at + 1) }
      }),
      logo: v.logo && readLogo(readFileSync(v.logo, "utf8")),
      siteArt: v.site,
    }
    /* a brand's own color: the ground of a painting, or every ink of a plate */
    if (v.brand)
      card.colors =
        layoutCard(card).cover.pattern === "gouache"
          ? coatFor(v.brand)
          : brandPalette(v.brand, { accent: v.accent, dark: v.dark })
    const { cover, slug } = layoutCard(card)
    png = renderCard({ ...card, maxColors: colors })
    what = `${cover.variant}: ${{ ...MEANING, ...PAINTED }[cover.variant].caption} (slug ${slug}, edition ${edition})`
  }
  mkdirSync(dirname(v.out), { recursive: true })
  writeFileSync(v.out, png)
  console.log(`${v.out}  ${size.w}x${size.h}  ${Math.round(png.length / 1024)} KB\n${what}`)
}

try {
  main()
} catch (error) {
  fail(error.message)
}
