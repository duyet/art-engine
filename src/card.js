/* A post card: type on its own paper, and a plate beside it (above it on a tall card). Type never runs over the
   drawing. It uses only what every 2D canvas has, so a page, Node and a Worker lay it out the same way. */
import { contrast, until } from "./brand.js"
import { max, min, mix, round } from "./core.js"
import { coverFor, LATEST, siteArt } from "./covers.js"
import { create, PATTERNS } from "./engine.js"

export const CARD_SIZES = {
  og: { w: 1200, h: 630 },
  thumb: { w: 1200, h: 675 },
  square: { w: 1080, h: 1080 },
  portrait: { w: 1080, h: 1350 },
}

/* The house marks. `d` is SVG path data; `matrix` is what an SVG transform would do to it. */
export const PRESETS = {
  anyrouter: {
    site: "anyrouter",
    name: "AnyRouter",
    logo: {
      viewBox: [203.66, 206.57, 801.34, 801.34],
      matrix: [0.1, 0, 0, -0.1, 0, 1254],
      d: "M5208 9108 c-102 -165 -346 -575 -781 -1313 -671 -1138 -1030 -1742 -1457 -2455 -320 -533 -914 -1530 -928 -1556 -11 -21 -9 -22 41 -26 28 -3 111 -4 182 -3 72 0 279 2 460 3 l330 2 86 143 c80 131 240 395 754 1237 191 314 496 820 1053 1745 145 242 275 461 288 488 13 26 28 47 33 47 10 0 286 -441 973 -1550 233 -377 624 -1006 868 -1397 l445 -712 543 -3 c298 -2 542 -2 542 0 0 2 -93 150 -206 330 -325 515 -1256 2003 -1484 2372 -114 184 -319 517 -457 740 -557 902 -1209 1948 -1228 1968 -10 11 -21 -1 -57 -60z M5600 9175 c0 -3 22 -40 48 -83 64 -101 327 -522 428 -684 l79 -127 970 -3 970 -3 73 -23 c258 -79 443 -233 566 -471 67 -129 97 -253 97 -401 0 -128 -8 -184 -46 -297 -92 -276 -338 -507 -622 -585 -72 -19 -108 -21 -480 -25 -222 -3 -403 -7 -403 -9 0 -2 50 -84 112 -182 128 -205 258 -410 513 -817 100 -159 250 -398 334 -530 83 -132 283 -450 443 -707 l293 -467 538 -1 c295 0 537 2 537 5 0 2 -52 89 -116 192 -64 103 -129 208 -144 233 -23 38 -318 510 -877 1402 -67 108 -123 201 -123 205 1 4 37 30 81 56 182 110 396 310 528 495 140 197 250 446 301 687 31 142 39 438 16 590 -61 405 -251 768 -554 1056 -135 129 -260 215 -437 304 -220 109 -400 162 -634 185 -105 10 -2491 15 -2491 5z",
    },
  },
  duyet: {
    site: "duyet",
    name: "duyet.net",
    logo: {
      viewBox: [10, 10, 44, 44],
      d: "M10 10h14v44H10zM24 10h14v14H24zM24 40h14v14H24zM38 24h14v16H38z",
    },
  },
  neutral: { site: "neutral" },
}

/* ---------- SVG path data to polygons, so a logo is drawn by any canvas ---------- */
const COUNT = { M: 2, L: 2, H: 1, V: 1, C: 6, S: 4, Q: 4, T: 2, A: 7, Z: 0 }
export function outlines(d) {
  const out = []
  let p = [0, 0],
    start = [0, 0],
    line,
    pull,
    last = "",
    cmd = "",
    at = 0
  const skip = () => {
    while (at < d.length && /[\s,]/.test(d[at])) at++
  }
  const number = (flag) => {
    skip()
    const m = (flag ? /^[01]/ : /^[+-]?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?/i).exec(d.slice(at, at + 40))
    if (!m) throw new Error(`Bad path data at ${at}: "${d.slice(at, at + 12)}"`)
    at += m[0].length
    return Number(m[0])
  }
  const bezier = (q) => {
    const n = q.length - 1
    for (let s = 1; s <= 16; s++) {
      const t = s / 16
      let r = [p, ...q.slice(1)]
      for (let k = n; k > 0; k--)
        r = r.slice(1).map((b, i) => [0, 1].map((j) => r[i][j] + (b[j] - r[i][j]) * t))
      line.push(r[0])
    }
    p = q[n]
  }
  for (skip(); at < d.length; skip()) {
    if (/[a-z]/i.test(d[at])) cmd = d[at++]
    else if (cmd === "M") cmd = "L"
    else if (cmd === "m") cmd = "l"
    else if (/^z?$/i.test(cmd)) throw new Error(`Bad path data at ${at}`)
    const C = cmd.toUpperCase()
    if (COUNT[C] === undefined) throw new Error(`Unknown path command "${cmd}"`)
    const v = Array.from({ length: COUNT[C] }, (_, i) => number(C === "A" && (i === 3 || i === 4)))
    const [ox, oy] = cmd === C ? [0, 0] : p
    const xy = (i) => [v[i] + ox, v[i + 1] + oy]
    const mirrored = (kinds) =>
      kinds.includes(last) && pull ? [2 * p[0] - pull[0], 2 * p[1] - pull[1]] : p
    if (C === "M") {
      p = start = xy(0)
      line = [p]
      out.push(line)
    } else if (!line) throw new Error("Path data has to start with M")
    else if (C === "Z") {
      p = start
      line = [p]
      out.push(line)
    } else if (C === "L") line.push((p = xy(0)))
    else if (C === "H") line.push((p = [v[0] + ox, p[1]]))
    else if (C === "V") line.push((p = [p[0], v[0] + oy]))
    else if (C === "A") arcTo(v, xy(5))
    else {
      const q =
        C === "C"
          ? [p, xy(0), xy(2), xy(4)]
          : C === "S"
            ? [p, mirrored("CS"), xy(0), xy(2)]
            : C === "Q"
              ? [p, xy(0), xy(2)]
              : [p, mirrored("QT"), xy(0)]
      pull = q[q.length - 2]
      bezier(q)
    }
    last = C
  }
  return out.filter((l) => l.length > 2)

  /* an elliptical arc by its centre, as the SVG specification works it out */
  function arcTo([a, b, turn, large, sweep], to) {
    let [rx, ry] = [Math.abs(a), Math.abs(b)]
    if (rx && ry && (p[0] !== to[0] || p[1] !== to[1])) {
      const [c, s] = [Math.cos((turn * Math.PI) / 180), Math.sin((turn * Math.PI) / 180)]
      const [dx, dy] = [(p[0] - to[0]) / 2, (p[1] - to[1]) / 2]
      const [x, y] = [c * dx + s * dy, c * dy - s * dx]
      const grow = Math.sqrt(max(1, (x / rx) ** 2 + (y / ry) ** 2))
      rx *= grow
      ry *= grow
      const k =
        (large === sweep ? -1 : 1) * Math.sqrt(max(0, 1 / ((x / rx) ** 2 + (y / ry) ** 2) - 1))
      const [u, w] = [(k * rx * y) / ry, (-k * ry * x) / rx]
      const from = Math.atan2((y - w) / ry, (x - u) / rx)
      let by = Math.atan2((-y - w) / ry, (-x - u) / rx) - from
      if (sweep && by < 0) by += Math.PI * 2
      if (!sweep && by > 0) by -= Math.PI * 2
      const mid = [c * u - s * w + (p[0] + to[0]) / 2, s * u + c * w + (p[1] + to[1]) / 2]
      for (let i = 1; i < 32; i++) {
        const t = from + (by * i) / 32
        const [e, f] = [rx * Math.cos(t), ry * Math.sin(t)]
        line.push([mid[0] + c * e - s * f, mid[1] + s * e + c * f])
      }
    }
    line.push(to)
    p = to
  }
}

/* A logo in one colour, `size` high. Returns its width. */
function drawLogo(ctx, logo, x, y, size, fill) {
  const [left, top, w, h] = logo.viewBox
  const k = size / h
  const [a, b, c, d, e, f] = logo.matrix ?? [1, 0, 0, 1, 0, 0]
  ctx.fillStyle = logo.fill ?? fill
  ctx.beginPath()
  for (const line of outlines(logo.d)) {
    line.forEach(([u, v], i) => {
      const at = [x + (a * u + c * v + e - left) * k, y + (b * u + d * v + f - top) * k]
      if (i) ctx.lineTo(...at)
      else ctx.moveTo(...at)
    })
    ctx.closePath()
  }
  ctx.fill()
  return w * k
}

/* ---------- type ---------- */
const FAMILY = "Geist, system-ui, sans-serif"
const setFont = (ctx, size, family) => {
  ctx.font = `500 ${size}px ${family}`
}
const widthOf = (ctx, text, size, family, tracking = 0) => {
  setFont(ctx, size, family)
  return ctx.measureText(text).width + tracking * size * [...text].length
}
/* letter by letter, since not every canvas has letterSpacing; measuring from the start keeps the kerning */
function setText(ctx, text, { x, y, size, family, tracking = 0, fill }) {
  setFont(ctx, size, family)
  ctx.textAlign = "left"
  ctx.textBaseline = "alphabetic"
  ctx.fillStyle = fill
  if (!tracking) return ctx.fillText(text, x, y)
  let before = ""
  ;[...text].forEach((c, i) => {
    before += c
    const at = ctx.measureText(before).width - ctx.measureText(c).width
    if (c !== " ") ctx.fillText(c, x + at + i * tracking * size, y)
  })
}
/* the biggest size at which the text fits, in lines of about the same length */
function fit(ctx, text, { width, height, sizes, most, lead, tracking, family }) {
  const words = text.split(/\s+/).filter(Boolean)
  for (const size of sizes) {
    const w = (s) => widthOf(ctx, s, size, family, tracking)
    const wrap = (limit) =>
      words.reduce((out, word) => {
        const last = out[out.length - 1]
        if (last !== undefined && w(`${last} ${word}`) <= limit)
          out[out.length - 1] = `${last} ${word}`
        else out.push(word)
        return out
      }, [])
    let lines = wrap(width)
    if (lines.length > most || lines.length * size * lead > height) continue
    if (lines.some((l) => w(l) > width)) continue
    for (let limit = width * 0.97; limit > width * 0.3; limit *= 0.97) {
      const next = wrap(limit)
      if (next.length > lines.length || next.some((l) => w(l) > limit)) break
      lines = next
    }
    return { size, lines }
  }
}

const slugOf = (title) =>
  title
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-|-$/g, "")

/* Works out everything about a card but its pixels: size, the plate, its colours and the panels. */
export function layoutCard(o) {
  if (!o.title?.trim()) throw new Error("A card needs a title")
  const preset = typeof o.preset === "object" ? o.preset : PRESETS[o.preset ?? "neutral"]
  if (!preset)
    throw new Error(`Unknown preset "${o.preset}". Use one of: ${Object.keys(PRESETS).join(", ")}`)
  const size = typeof o.size === "object" ? o.size : CARD_SIZES[o.size ?? "og"]
  if (!size)
    throw new Error(`Unknown size "${o.size}". Use one of: ${Object.keys(CARD_SIZES).join(", ")}`)
  const { w, h } = size
  if (!(Number.isInteger(w) && Number.isInteger(h) && min(w, h) >= 300 && max(w, h) <= 4096))
    throw new Error("A card is 300 to 4096 whole pixels a side")
  const { site } = preset
  const edition = o.edition ?? LATEST[site]
  const slug = o.slug ?? slugOf(o.title)
  const cover = o.siteArt ? siteArt(o.siteArt) : coverFor(slug, { site, edition })
  const painted = cover.pattern === "gouache"
  if (!painted && cover.pattern !== "plate")
    throw new Error(`Edition ${edition} of "${site}" has no plates; draw it with create()`)
  if (o.subject) {
    const subjects = Object.keys(PATTERNS[cover.pattern].variants)
    if (!subjects.includes(o.subject))
      throw new Error(`Unknown subject "${o.subject}". Use one of: ${subjects.join(", ")}`)
    cover.variant = o.subject
  }
  const colors = {
    side: painted ? "ground" : "paper",
    ...(o.colors ?? PATTERNS[cover.pattern].palettes[cover.palette]),
    ...(o.side ? { side: o.side } : {}),
  }
  const tall = h >= w * 0.95
  const split = tall ? round(h * 0.48) : round(w * (painted ? 0.5 : 0.6))
  return {
    w,
    h,
    slug,
    edition,
    preset,
    cover,
    colors,
    art: tall ? { x: 0, y: 0, w, h: split } : { x: split, y: 0, w: w - split, h },
    type: tall ? { x: 0, y: split, w, h: h - split } : { x: 0, y: 0, w: split, h },
  }
}

/* Draws a card into a canvas and sets the canvas to the card's size. Fonts have to be loaded before. */
export function drawCard(canvas, o) {
  const card = layoutCard(o)
  const { w, h, preset, cover, colors, art, type } = card
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext("2d")
  const createCanvas =
    o.createCanvas ??
    ((a, b) => Object.assign(document.createElement("canvas"), { width: a, height: b }))
  const family = o.fontFamily ?? FAMILY
  const panel = (box, options) => {
    const c = createCanvas(box.w, box.h)
    create({
      pattern: cover.pattern,
      palette: colors,
      grain: o.grain ?? 0.75,
      font: o.plateFont ?? '"Instrument Serif", Georgia, serif',
      ...options,
      w: box.w,
      h: box.h,
      createCanvas,
    }).frame(c.getContext("2d"))
    ctx.drawImage(c, box.x, box.y)
  }
  panel(type, { ground: colors.side, seed: 3 })
  panel(art, { variant: cover.variant, seed: cover.seed, facts: o.facts ?? {} })

  const ground = colors[colors.side]
  const ink = ["deep", "ground"].includes(colors.side) ? colors.chalk : colors.ink
  const muted = until(mix(ink, ground, 0.26), ink, (c) => contrast(c, ground) >= 5.2)
  const k = min(type.w / (cover.pattern === "gouache" ? 600 : 720), type.h / 540)
  const pad = 56 * k
  const width = type.w - pad - 44 * k
  const top = type.y + pad
  let foot = type.y + type.h - 58 * k

  /* the house mark, and a partner's beside it */
  let x = type.x + pad
  const mark = 46 * k
  if (preset.logo) x += drawLogo(ctx, preset.logo, x, top, mark, ink) + 14 * k
  if (preset.name) {
    const name = { size: 38 * k, tracking: -0.021, family }
    setText(ctx, preset.name, { ...name, x, y: top + mark * 0.79, fill: ink })
    x += widthOf(ctx, preset.name, name.size, family, name.tracking) + 24 * k
  }
  if (o.logo) {
    if (preset.logo || preset.name) {
      ctx.fillStyle = muted
      ctx.fillRect(x, top + 4 * k, max(1, 2 * k), mark - 8 * k)
      x += 24 * k
    }
    drawLogo(ctx, o.logo, x, top, mark, ink)
  }

  if (o.numbers?.length) {
    if (o.numbers.length > 4) throw new Error("A card has room for four numbers")
    const gap = 40 * k
    const label = 18 * k
    const at = (size) =>
      o.numbers.map((n) =>
        max(widthOf(ctx, n.value, size, family, -0.03), widthOf(ctx, n.label, label, family)),
      )
    const total = (size) => at(size).reduce((a, b) => a + b, gap * (o.numbers.length - 1))
    const size = [88, 76, 66, 58, 50, 44, 38].map((s) => s * k).find((s) => total(s) <= width)
    if (!size) throw new Error("The numbers do not fit; shorten them or pass fewer")
    let left = type.x + pad
    at(size).forEach((wide, i) => {
      const { value, label: text } = o.numbers[i]
      setText(ctx, text, {
        x: left,
        y: foot - size * 0.74 - 16 * k,
        size: label,
        family,
        fill: muted,
      })
      const fill = i ? ink : until(colors.spot, ink, (c) => contrast(c, ground) >= 4.6)
      setText(ctx, value, { x: left, y: foot, size, family, tracking: -0.03, fill })
      left += wide + gap
    })
    foot -= size * 0.74 + label + 70 * k
  }
  const put = ({ size, lines }, more) => {
    lines.forEach((text, i) => {
      const y = foot - (lines.length - 1 - i) * size * more.lead
      setText(ctx, text, { ...more, x: type.x + pad, y, size, family })
    })
    foot -= lines.length * size * more.lead
  }
  if (o.line) {
    const sizes = [32, 30, 28, 26, 24].map((s) => s * k)
    const line = fit(ctx, o.line, { width, height: 130 * k, sizes, most: 3, lead: 1.3, family })
    if (!line) throw new Error("The line under the title does not fit; shorten it")
    put(line, { lead: 1.3, fill: muted })
    foot -= 30 * k
  }
  const sizes = [168, 152, 138, 124, 114, 104, 96, 88, 80, 72, 64, 56, 50, 44, 38].map((s) => s * k)
  const height = foot - (top + mark + 30 * k)
  const title = { width, height, sizes, most: 5, lead: 1.02, tracking: -0.04, family }
  const set = fit(ctx, o.title, title)
  if (!set) throw new Error("The title does not fit; shorten it")
  put(set, { lead: 1.02, tracking: -0.04, fill: ink })
  return card
}
