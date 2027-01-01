/* Scenes nobody composed: a world of living.js runs for a while by its own rules, and its state is painted here. */

import { curve, disc } from "./brush.js"
import { clamp, cos, hypot, max, min, PI, round, sin, TAU } from "./core.js"
import * as living from "./living.js"
import { fruit } from "./orchard.js"
import { dot, plate, rim, shade, slab } from "./things.js"

const count = (k, own, least, most) => clamp(round(k.facts.n ?? own), least, most)
/* the worlds live in a space of area 1, so a picture is the same at any size */
const space = (k) => ({
  w: k.W / k.S,
  h: k.H / k.S,
  random: k.r,
  noise: (x, y) => k.n(x, y) * 0.5 + 0.5,
  put: ([x, y]) => [x * k.S, y * k.S],
})

/* Veins. One source, many doors, and the net that requests wore between them; the dark door is shut. */
export function veins(k) {
  const { S } = k,
    { put, ...world } = space(k),
    n = count(k, 10, 2, 16),
    net = living.veins({ ...world, doors: n, thrift: 0.36 })
  for (let i = 0; i < 90; i++) net.step()
  const shut = net.nodes[net.exits[n > 2 ? 1 : 0].node]
  if (n > 2) net.toggle(shut.x, shut.y, 0.06)
  for (let i = 0; i < 110; i++) net.step()

  k.cloth({ ground: 4, deep: 1 }, { lean: 0.02 })
  /* every way that was tried and given up */
  for (const e of net.edges) {
    const a = net.nodes[e.a],
      b = net.nodes[e.b]
    k.stroke(
      [put([a.x, a.y]), put([b.x, b.y])],
      S * k.between(0.002, 0.0045),
      { ground: 2, sky: 1 },
      {
        dry: 0.5,
        alpha: 0.5,
      },
    )
  }
  const lines = net
      .lines(0.00012)
      .map(({ points, use }) => ({
        points: points.map(put),
        wide: use.map((u) => S * (0.0035 + 0.034 * u ** 0.36)),
      }))
      .sort((a, b) => max(...a.wide) - max(...b.wide)),
    along = (wide, by) => (t) => {
      const q = t * (wide.length - 1),
        i = min(wide.length - 1, Math.floor(q)),
        j = min(wide.length - 1, i + 1)
      return (wide[i] + (wide[j] - wide[i]) * (q - i)) * by
    },
    coat = (colour, by, dx, o) => {
      for (const l of lines) {
        const p = l.points.map(([x, y]) => [x + dx, y + dx])
        k.stroke(curve(p, S * 0.006), along(l.wide, by), colour, { raw: true, dry: 0, ...o })
      }
    }
  coat("deep", 1.5, S * 0.007, { alpha: 0.55 })
  coat({ gold: 3, red: 1, deep: 1 }, 1.25, 0, { vary: 0.2 })
  coat("gold", 0.95, 0, { vary: 0.22, body: 1.4 })
  coat({ gold: 1, cream: 3 }, 0.4, -S * 0.0016, { vary: 0.14, body: 1.6, dry: 0.15 })

  const COLOURS = ["red", "sky", "cream", { leaf: 2, gold: 1 }]
  net.exits.forEach((e, i) => {
    const [x, y] = put([net.nodes[e.node].x, net.nodes[e.node].y]),
      off = net.nodes[e.node].shut,
      R = S * (off ? 0.03 : 0.036)
    dot(k, x + S * 0.006, y + S * 0.007, R * 1.12, "deep")
    dot(k, x, y, R * 1.1, off ? { ground: 1, deep: 2 } : "gold")
    if (off) {
      rim(k, disc(x, y, R, 1, 30), S * 0.004, { ground: 2, sky: 1 })
      return
    }
    const c = COLOURS[i % COLOURS.length]
    dot(k, x, y, R * 0.84, c)
    for (let j = 0; j < 5; j++) {
      const a = -2.4 + j * 0.24
      k.dab(x + cos(a) * R * 0.5, y + sin(a) * R * 0.5, R * 0.12, c === "cream" ? "gold" : "cream")
    }
  })
  {
    const s = net.nodes[net.source],
      [x, y] = put([s.x, s.y]),
      R = S * 0.062
    dot(k, x + S * 0.008, y + S * 0.01, R * 1.08, "deep")
    fruit(k, x, y, R, [{ red: 2, deep: 1 }, "red", { red: 1, gold: 2 }])
  }
}

/* Digest. Voices that go every way on the left, and the few lines they agree on at the right. */
export function digest(k) {
  const { S } = k,
    { put, ...world } = space(k),
    n = count(k, 7, 2, 12),
    talk = living.digest({ ...world, lines: n, voices: 1150 })
  for (let i = 0; i < 420; i++) talk.step()
  k.cloth((x) => ({ ground: 5, deep: 0.3 + 2.2 * (1 - x) }), { lean: 0.01 })
  /* everyone comes in with a color of their own */
  const PAINT = [
    "gold",
    "sky",
    { red: 1, gold: 1 },
    "cream",
    { ground: 1, deep: 3 },
    "red",
    "gold",
    { sky: 1, cream: 2 },
  ]
  /* the quiet ones first, the lines on top */
  for (const v of [...talk.flock].sort((a, b) => a.order - b.order)) {
    if (v.past.length < 4 || v.past[0][0] < -0.2) continue
    const calm = v.order ?? 0,
      from = talk.calm(v.past[0][0]),
      path = [...v.past, [v.x, v.y]].map(put),
      head = v.row === talk.rows[0],
      c =
        v.hue < calm * 1.25 - 0.12
          ? head
            ? "gold"
            : "cream"
          : PAINT[Math.floor(v.hue * PAINT.length)],
      wide = S * (0.008 + 0.006 * v.long * (1 - from) + (head ? 0.011 : 0.006) * calm)
    k.stroke(path.slice(round((1 - min(1, v.long * 0.8)) * 6)), wide, c, {
      dry: 0.3 * (1 - calm),
      vary: 0.2 - calm * 0.1,
      body: 1.2,
      thin: 0.3 + calm * 0.5,
    })
  }
  /* the gaps between words */
  for (const row of talk.rows)
    for (let x = world.w * 0.6; x < row.end - 0.06; ) {
      x += k.between(0.05, 0.17)
      if (x > row.end - 0.03) break
      k.stroke(
        [put([x, row.y - 0.013]), put([x + 0.002, row.y + 0.013])],
        S * 0.011,
        { ground: 5, deep: 1 },
        { dry: 0, vary: 0.06, body: 0.4, thin: 1 },
      )
    }
}

const SAND = [null, { sky: 2, ground: 1 }, "gold", "cream"]
const HOT = [{ red: 1, deep: 2 }, { red: 2, deep: 1 }, "red", { red: 1, gold: 1 }]

/* Sandpile. Grains dropped in a few places; cells that hold four topple. The picture is the sand when it is still. */
export function sandpile(k) {
  const { W, H, S } = k,
    m = S * 0.05,
    size = S * 0.0092,
    { random } = space(k),
    sites = count(k, 1, 1, 9),
    odd = (v) => Math.floor(v) - (Math.floor(v) % 2 ? 0 : 1),
    cols = odd((W - m * 2) / size),
    rows = odd((H - m * 2) / size),
    box = living.sandbox({ cols, rows, random, sites, floor: k.seed % 3 }),
    grains = round((cols * rows * 2.05) / box.places.length),
    x0 = (W - cols * size) / 2,
    y0 = (H - rows * size) / 2
  for (const [x, y] of box.places) box.drop(x, y, grains)
  while (box.settle());
  /* one grain more, and what it sets off */
  const still = box.fell.slice()
  const limit = cols * k.between(1.5, 6)
  let best = [0, 0, 0]
  for (let t = 0; t < 40 && best[2] < limit; t++) {
    const before = box.fell.slice(),
      i = Math.floor(random() * cols * rows)
    box.drop(i % cols, Math.floor(i / cols), 1)
    while (box.settle());
    const many = box.fell.reduce((a, v, j) => a + (v > before[j] ? 1 : 0), 0)
    if (many > best[2] && many < cols * rows * 0.16) best = [t, i, many]
    if (best[0] === t) still.set(before)
  }
  const moved = (i) => box.fell[i] > still[i]

  k.cloth({ ground: 1, deep: 2 }, { lean: 0 })
  const inner = plate(
    x0 - size * 0.6,
    y0 - size * 0.6,
    cols * size + size * 1.2,
    rows * size + size * 1.2,
    0,
  )
  slab(
    k,
    plate(m * 0.25, m * 0.25, W - m * 0.5, H - m * 0.5, S * 0.02),
    { gold: 3, red: 1, deep: 0.4 },
    {
      alt: { gold: 3, red: 2, deep: 1 },
      size: S * 0.02,
    },
  )
  shade(k, inner, -S * 0.004, -S * 0.006, 0.7)
  k.fill(inner, { deep: 3, ground: 1 })
  k.within(inner, () => {
    for (let y = 0; y < rows; y++)
      for (let x = 0; x < cols; x++) {
        const i = y * cols + x,
          v = box.sand[i],
          hot = moved(i)
        if (!v && !hot) continue
        const u = x0 + x * size,
          q = y0 + (y + 0.5) * size
        k.stroke(
          [
            [u - size * 0.1, q],
            [u + size * 1.1, q + k.between(-0.08, 0.08) * size],
          ],
          () => size * k.between(0.84, 1.04),
          hot ? HOT[v] : SAND[v],
          { raw: true, dry: 0.05, body: 0.4 + v * 0.4, vary: 0.16 },
        )
      }
  })
}

/* Canopy. A tree grown toward the light, a step at a time; where a twig arrived, a leaf or a fruit. */
export function canopy(k) {
  const { W, H, S } = k,
    { put, ...world } = space(k),
    fruits = count(k, 34, 0, 90),
    tree = living.canopy(world)
  for (let i = 0; i < 600 && !tree.done; i++) tree.step()
  const wide = tree.widths(),
    thick = (i) => S * 0.0021 * wide[i] ** 0.98,
    at = (i) => put([tree.nodes[i].x, tree.nodes[i].y]),
    land = tree.ground * S,
    trunk = at(0)
  k.cloth((_, v) => ({ ground: 5, sky: 2.2 * v ** 1.5 }), { foot: land + S * 0.02, lean: 0.03 })
  /* the light it grew to */
  const sun = [W * (trunk[0] < W / 2 ? 0.8 : 0.2), H * 0.24]
  for (let i = 0; i < 260; i++) {
    const a = k.r() * TAU,
      q = S * 0.1 * (1 + k.r() ** 2 * 3.4),
      b = a + k.between(0.1, 0.3),
      on = (c) => [sun[0] + cos(c) * q, sun[1] + sin(c) * q]
    k.stroke(
      [on(a), on((a + b) / 2), on(b)],
      S * k.between(0.004, 0.012),
      { ground: 2, gold: 2, cream: 1 },
      {
        alpha: clamp(1.15 - q / (S * 0.42)) * 0.8,
        dry: 0.5,
      },
    )
  }
  dot(k, sun[0], sun[1], S * 0.085, { gold: 2, cream: 1 })
  k.cloth({ leaf: 3, deep: 1.4, gold: 0.5 }, { top: land, size: S * 0.03, lean: -0.02, vary: 0.14 })
  for (let i = 0; i < 90; i++) {
    const x = k.r() * W,
      y = k.between(land - S * 0.004, H)
    k.stroke(
      [
        [x, y + S * 0.02],
        [x + S * k.between(-0.01, 0.01), y - S * k.between(0.005, 0.022)],
      ],
      S * 0.005,
      i % 3 ? "leaf" : "gold",
    )
  }
  const lines = tree.branches(wide),
    bark = (colour, by, dx, least, o) => {
      for (const path of lines) {
        const w = path.map((i, j) => (j ? thick(i) : thick(path[min(1, path.length - 1)])))
        if (w[0] < least) continue
        /* the foot of the trunk spreads */
        const p = path.map((i) => at(i)).map(([x, y]) => [x + dx, y])
        if (p.length > 1)
          k.stroke(
            p,
            (t) => {
              const i = min(w.length - 1, round(t * (w.length - 1))),
                foot = path[0] === 0 ? 1 + 1.1 * max(0, 1 - t * 14) ** 2 : 1
              return max(S * 0.0022, w[i] * by * foot)
            },
            colour,
            { raw: p.length < 4, dry: 0, thin: 1, ...o },
          )
      }
    }
  bark("deep", 1.16, S * 0.0015, 0, { vary: 0.1 })
  bark({ red: 2, gold: 2, deep: 3 }, 0.86, 0, S * 0.004, { vary: 0.26, body: 1.5 })
  bark({ gold: 3, red: 1, deep: 1 }, 0.3, -S * 0.0016, S * 0.011, {
    vary: 0.2,
    body: 1.5,
    dry: 0.3,
  })
  /* leaves point the way the twig was going; the lit ones come last */
  const GREENS = [
      { leaf: 3, deep: 2 },
      "leaf",
      { leaf: 4, gold: 1 },
      { leaf: 2, gold: 1 },
      { leaf: 1, gold: 1 },
      { leaf: 2, sky: 1 },
      { gold: 3, leaf: 1 },
    ],
    spots = [...tree.fruit],
    twigs = tree.nodes.map((_, i) => i).filter((i) => i && wide[i] < 3.2)
  GREENS.forEach((green, layer) => {
    for (const i of twigs) {
      if (k.r() > (layer < 5 ? 0.3 : 0.12)) continue
      const n = tree.nodes[i],
        f = tree.nodes[n.from],
        a = Math.atan2(n.y - f.y, n.x - f.x) + k.pick([-1, 1]) * k.between(0.3, 1.3),
        [x, y] = put([n.x, n.y]),
        long = S * k.between(0.02, 0.036),
        bow = k.between(-0.3, 0.3)
      k.stroke(
        [0, 0.33, 0.66, 1].map((t) => [
          x + cos(a + bow * t) * long * t,
          y + sin(a + bow * t) * long * t,
        ]),
        (t) => long * 0.46 * sin(PI * min(1, t * 0.94 + 0.03)) ** 0.8,
        green,
        { dry: 0.06, vary: 0.26, body: 1.5 },
      )
    }
  })
  const ripe = [...spots].sort((a, b) => a.ripe - b.ripe),
    hung = []
  for (const b of ripe) {
    if (hung.length >= fruits) break
    const p = put([b.x, b.y])
    if (hung.some((q) => hypot(q[0] - p[0], q[1] - p[1]) < S * 0.045)) continue
    hung.push(p)
    fruit(k, p[0], p[1] + S * 0.008, S * k.between(0.013, 0.019), [
      { red: 2, deep: 1 },
      "red",
      { red: 1, gold: 2 },
    ])
  }
}
