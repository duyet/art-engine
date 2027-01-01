/* What a site does, as a picture: every scene here belongs to one site (PAINTED in meaning.js says which and why). */

import { disc } from "./brush.js"
import { ceil, clamp, cos, floor, hypot, max, min, PI, round, sin, sqrt, TAU } from "./core.js"
import { cloud } from "./fields.js"
import { blossom, leaf } from "./orchard.js"
import {
  ball,
  bubble,
  dot,
  frame,
  line,
  plate,
  rim,
  robot,
  shade,
  slab,
  spark,
  writing,
} from "./things.js"

const count = (k, own, least, most) => clamp(round(k.facts.n ?? own), least, most)
const WOOD = { gold: 3, red: 0.8, deep: 0.5 }
const BARK = { gold: 2, red: 0.8, deep: 1.6 }
const GREEN = ["deep", "leaf", "gold"]
const STRAW = [{ gold: 2, deep: 1 }, "gold", "deep"]

/* AnyRouter. One key, and a way from it to every door; a door that is dark is passed by. n doors. */
export function keys(k) {
  const { W, H, wide } = k,
    M = min(W, H),
    n = count(k, 6, 3, 9),
    turn = wide ? -0.16 : -0.72,
    size = M * 0.5,
    at = frame(W * (wide ? 0.2 : 0.21), H * (wide ? 0.62 : 0.79), size, turn),
    tip = at([0.84, 0])
  k.cloth("ground")
  /* the doors stand along the top and down the right side */
  const tall = M * clamp(0.52 / sqrt(n), 0.15, 0.25),
    edge = tall * 0.62,
    across = ceil(n / 2),
    down = n - across,
    doors = Array.from({ length: n }, (_, i) =>
      wide
        ? [
            W * (i % 2 ? 0.88 : 0.66) + W * 0.02 * sin(i * 2),
            H * 0.17 + ((H * 0.66) / max(1, n - 1)) * i,
          ]
        : i < across
          ? [W * 0.14 + ((W * 0.86 - edge) / max(1, across - 1)) * i, edge + H * 0.01]
          : [
              W - edge * (1.05 + 0.5 * ((i - across) % 2)),
              H * 0.42 + ((H * 0.58 - edge * 1.15) / max(1, down - 1)) * (i - across),
            ],
    ),
    dark = floor(n / 2),
    PAINT = [
      "red",
      "gold",
      "sky",
      "cream",
      "leaf",
      { red: 2, gold: 2 },
      { sky: 2, cream: 1 },
      { leaf: 1, gold: 1 },
      { cream: 2, red: 1 },
    ]
  /* the ways, and the one that turns to the next door */
  doors.forEach(([x, y], i) => {
    const to = i === dark ? doors[i + 1] : [x, y],
      foot = [to[0], to[1] + tall * 0.42],
      mid = [(tip[0] * 1.1 + foot[0] * 0.9) / 2, (tip[1] * 1.25 + foot[1] * 0.75) / 2],
      p =
        i === dark
          ? [
              tip,
              [tip[0] + (x - tip[0]) * 0.5, tip[1] + (y + tall * 0.25 - tip[1]) * 0.75],
              [x - tall * 0.62, y + tall * 0.3],
              [x - tall * 0.75, y + tall * 0.75],
              [foot[0] - tall * 0.62, foot[1] - tall * 0.12],
              [foot[0] - tall * 0.2, foot[1]],
            ]
          : y > tip[1]
            ? [
                tip,
                mid,
                [foot[0] - tall * 0.6, foot[1] - tall * 0.1],
                [foot[0] - tall * 0.2, foot[1]],
              ]
            : [tip, mid, [foot[0] * 0.92 + mid[0] * 0.08, foot[1] + tall * 0.1], foot]
    k.stroke(p, () => M * 0.026, "deep", { dry: 0, alpha: 0.5 })
    k.stroke(p, () => M * 0.016, i === dark ? "red" : "cream", { dry: 0.05, vary: 0.2, body: 1.5 })
  })
  doors.forEach(([x, y], i) => {
    const d = frame(x, y, tall),
      arch = (w, h, top) => [
        ...Array.from({ length: 17 }, (_, j) => {
          const a = PI + (j / 16) * PI
          return [cos(a) * w, top + w + sin(a) * w]
        }),
        [w, h],
        [-w, h],
      ],
      out = d(arch(0.34, 0.46, -0.52)),
      shut = i === dark
    shade(k, out, M * 0.008, M * 0.011)
    slab(k, out, shut ? { ground: 1, deep: 1 } : "cream", { size: tall * 0.07 })
    slab(k, d(arch(0.27, 0.46, -0.45)), shut ? "deep" : PAINT[i % PAINT.length], {
      size: tall * 0.09,
      dir: PI / 2,
      vary: 0.2,
    })
    line(
      k,
      d([
        [-0.4, 0.47],
        [0.4, 0.47],
      ]),
      tall * 0.07,
      shut ? "deep" : "gold",
    )
    /* a small window with a light in it, and a keyhole */
    if (!shut) {
      k.fill(d(disc(0, -0.2, 0.13)), "deep")
      k.fill(d(disc(0, -0.2, 0.1)), { gold: 2, cream: 2 })
      for (const a of [0, PI / 2])
        line(
          k,
          d([
            [cos(a) * 0.1, -0.2 + sin(a) * 0.1],
            [-cos(a) * 0.1, -0.2 - sin(a) * 0.1],
          ]),
          tall * 0.022,
          "deep",
        )
    }
    const hole = shut ? { ground: 2, deep: 1 } : "deep"
    dot(k, ...d([0.13, 0.13]), tall * 0.045, hole)
    line(
      k,
      d([
        [0.13, 0.13],
        [0.13, 0.25],
      ]),
      tall * 0.04,
      hole,
    )
  })
  for (let i = 0; i < 9; i++) {
    const t = i / 8
    leaf(
      k,
      W * (wide ? 0.02 + t * 0.5 : 0.3 + t * 0.36),
      H * 1.03,
      -PI / 2 + (t - 0.5) * 1.1 + k.between(-0.15, 0.15),
      M * k.between(0.14, 0.24),
      M * 0.075,
      i % 3 === 1 ? STRAW : i % 3 ? GREEN : [{ ground: 1, deep: 1 }, "sky", "gold"],
    )
  }
  /* the key */
  const ring = (R) => at(disc(-0.3, 0, R)),
    shaft = plate(-0.1, -0.055, 0.94, 0.11, 0.03),
    teeth = [plate(0.5, 0.03, 0.1, 0.2, 0.015), plate(0.66, 0.03, 0.12, 0.26, 0.015)],
    lit = { gold: 3, cream: 1 }
  const d = size * 0.022
  for (const p of [shaft, ...teeth]) shade(k, at(p), d, d * 1.3, 0.55)
  rim(
    k,
    ring(0.2).map(([x, y]) => [x + d, y + d * 1.3]),
    size * 0.12,
    "deep",
    { alpha: 0.55 },
  )
  for (const p of [...teeth, shaft])
    slab(k, at(p), "gold", { size: size * 0.03, dir: turn, alt: lit, vary: 0.2 })
  for (const u of [-0.02, 0.06, 0.42])
    slab(k, at(plate(u, -0.085, 0.045, 0.17, 0.015)), lit, {
      size: size * 0.02,
      dir: turn + PI / 2,
    })
  rim(k, ring(0.2), size * 0.115, "gold", { vary: 0.22, body: 1.5 })
  rim(k, ring(0.225), size * 0.03, lit, { vary: 0.2, body: 1.6 })
  rim(k, ring(0.145), size * 0.012, { gold: 1, deep: 1 })
  blossom(k, ...at([-0.3, 0]), size * 0.12)
}

/* duyet.net. A field laid out in rows and columns like a table, and small agents that tend it. n columns. */
export function plots(k) {
  const { W, H, S } = k,
    n = count(k, 5, 3, 9),
    top = H * 0.3,
    rows = 6
  k.cloth(
    (_, y) => {
      const t = clamp((y * H) / top + k.between(-0.15, 0.15))
      return { ground: max(0.01, 1 - t), sky: max(0.01, t * 0.8) }
    },
    { foot: top + S * 0.04, size: S * 0.045, lean: -0.03 },
  )
  cloud(k, W * k.between(0.66, 0.8), H * 0.2, S * 0.13)
  const hill = (x) => top - H * 0.05 * (0.9 + 0.9 * k.n((x / S) * 1.4, 4 + k.seed)),
    far = Array.from({ length: 41 }, (_, i) => [(i / 40) * W, hill((i / 40) * W)])
  slab(
    k,
    [...far, [W, top + S * 0.05], [0, top + S * 0.05]],
    { ground: 1.4, leaf: 1, sky: 0.5 },
    {
      size: S * 0.018,
      dir: 0.25,
    },
  )
  const vx = W * 0.56,
    depth = (r) => top + (H * 1.06 - top) * (r / rows) ** 1.55,
    wideAt = (r) => (W / n) * (0.5 + 0.95 * (r / rows) ** 1.3),
    at = (c, r) => [vx + (c - n / 2) * wideAt(r) - (r / rows) * W * 0.04, depth(r)]
  k.fill(
    [
      [0, top],
      [W, top],
      [W, H],
      [0, H],
    ],
    { leaf: 2, deep: 1 },
  )
  const COLORS = [
    "gold",
    { leaf: 2, gold: 1 },
    "sky",
    { gold: 3, cream: 1.6 },
    "leaf",
    { red: 2, gold: 2 },
    { gold: 2, leaf: 1 },
  ]
  for (let r = 0; r < rows; r++) {
    for (let c = -3; c < n + 3; c++) {
      const g = 0.045,
        cell = [
          at(c + g, r + g),
          at(c + 1 - g, r + g),
          at(c + 1 - g, r + 1 - g),
          at(c + g, r + 1 - g),
        ]
      if (cell.every((p) => p[0] < 0) || cell.every((p) => p[0] > W)) continue
      const head = r === 0,
        q = ((((c * 3 + r * 5 + k.seed) % 7) + 7) % 7) | 0,
        color = head ? "red" : COLORS[q],
        water = !head && q === 2,
        near = (r + 1) / rows,
        up = [cell[0][0] - cell[3][0], cell[0][1] - cell[3][1]],
        lean = Math.atan2(up[1], up[0])
      shade(k, cell, 0, S * 0.006 * near, 0.7)
      slab(k, cell, color, {
        dir: water || head ? 0 : lean,
        size: S * (0.008 + 0.02 * near),
        alt: water ? "cream" : head ? { red: 2, gold: 1 } : { cream: 1, gold: 1 },
        often: water ? 0.14 : 0.18,
        vary: 0.24,
      })
      if (water || head) continue
      /* what grows there, in straight rows */
      k.within(cell, () => {
        const many = 5
        for (let i = 0; i < many; i++)
          for (let j = 0; j < 7; j++) {
            const [x, y] = at(c + (i + 0.5) / many, r + (j + 0.6) / 7),
              z = S * (0.004 + 0.0125 * near)
            k.stroke(
              [
                [x - z * 0.5, y],
                [x, y - z * 1.5],
                [x + z * 0.4, y - z * 2.2],
              ],
              z * 0.75,
              q === 4 || q === 1 ? { leaf: 2, gold: 2 } : q === 5 ? "red" : { leaf: 2, deep: 0.6 },
              { vary: 0.25, thin: 0.3 },
            )
            if (j % 2 === i % 2)
              k.dab(x + z * 0.4, y - z * 2.2, z * 0.42, q === 4 ? "gold" : "cream")
          }
      })
    }
  }
  /* the agents, each at work on its own plot */
  for (const [c, r, size, look, hands] of [
    [
      n * 0.5 - 1.1,
      2.1,
      0.1,
      1,
      [
        [-0.4, -0.3],
        [0.5, -0.45],
      ],
    ],
    [
      n * 0.5 + 0.9,
      2.95,
      0.135,
      -1,
      [
        [-0.5, -0.5],
        [0.4, -0.28],
      ],
    ],
    [
      n * 0.5 - 0.55,
      4.4,
      0.24,
      1,
      [
        [-0.42, -0.28],
        [0.55, -0.5],
      ],
    ],
  ]) {
    const [x, y] = at(c, r),
      z = S * size
    k.fill(disc(x + z * 0.08, y, z * 0.34, 0.25), "deep", { alpha: 0.5 })
    /* a rake, held */
    const s = look,
      h = look > 0 ? hands[1] : hands[0]
    line(
      k,
      [
        [x + h[0] * z - s * z * 0.03, y - z * 0.95],
        [x + h[0] * z + s * z * 0.12, y + z * 0.02],
      ],
      z * 0.045,
      "gold",
    )
    line(
      k,
      [
        [x + h[0] * z - z * 0.04, y + z * 0.02],
        [x + h[0] * z + s * z * 0.3, y + z * 0.0],
      ],
      z * 0.06,
      "deep",
    )
    robot(k, x, y, z, { look, hands })
  }
}

/* kb. Every shelf full, and one thread from note to note: what is written down and linked is found again. n linked notes. */
export function shelves(k) {
  const { W, H, S } = k,
    links = count(k, 5, 2, 9),
    rows = H > W * 0.6 ? 4 : 3,
    tall = H / rows,
    COLORS = [
      "red",
      "gold",
      "sky",
      "cream",
      "leaf",
      { ground: 2, sky: 1 },
      { red: 2, gold: 2 },
      { leaf: 1, gold: 1 },
      { red: 2, deep: 1 },
      { cream: 2, gold: 1 },
    ],
    spines = []
  k.cloth({ deep: 3, ground: 1 }, { lean: 0 })
  for (let r = 0; r < rows; r++) {
    const foot = (r + 1) * tall - tall * 0.09
    let x = -S * k.between(0, 0.05),
      last = -1,
      thing = k.between(0.25, 0.7) * W
    while (x < W) {
      if (x > thing) {
        /* room for something that is not a book */
        const z = tall * 0.62,
          cx = x + z * 0.5
        if (r % 3 === 0) {
          for (let i = 0; i < 8; i++)
            leaf(
              k,
              cx,
              foot - z * 0.42,
              -PI / 2 + (i - 3.5) * 0.33,
              z * k.between(0.5, 0.78),
              z * 0.2,
              i % 3 ? GREEN : STRAW,
            )
          slab(
            k,
            [
              [cx - z * 0.25, foot - z * 0.44],
              [cx + z * 0.25, foot - z * 0.44],
              [cx + z * 0.18, foot],
              [cx - z * 0.18, foot],
            ],
            "red",
            { size: z * 0.09 },
          )
        } else if (r % 3 === 1) robot(k, cx, foot, z * 1.05, { look: -1 })
        else {
          line(
            k,
            [
              [cx, foot - z * 0.3],
              [cx, foot - z * 0.04],
            ],
            z * 0.07,
            "gold",
          )
          line(
            k,
            [
              [cx - z * 0.2, foot - z * 0.03],
              [cx + z * 0.2, foot - z * 0.03],
            ],
            z * 0.07,
            "gold",
          )
          ball(k, cx, foot - z * 0.56, z * 0.32, [
            { sky: 1, ground: 1 },
            "sky",
            { sky: 1, cream: 1 },
          ])
          k.within(disc(cx, foot - z * 0.56, z * 0.32), () => {
            for (let i = 0; i < 9; i++)
              k.dab(
                cx + k.between(-0.28, 0.28) * z,
                foot - z * (0.56 + k.between(-0.25, 0.25)),
                z * 0.075,
                i % 3 ? "leaf" : "gold",
              )
          })
        }
        x += z * 1.08
        thing = x + W * k.between(0.7, 1.2)
        continue
      }
      const w = tall * k.between(0.1, 0.25),
        h = tall * k.between(0.58, 0.83),
        lean = k.r() < 0.1 ? k.between(0.1, 0.18) : 0
      let c = floor(k.r() * COLORS.length)
      if (c === last) c = (c + 1) % COLORS.length
      last = c
      const at = frame(x + (lean ? h * sin(lean) * 0 : 0), foot, 1, lean),
        o = at(plate(0, -h, w, h, w * 0.13))
      shade(k, o, w * 0.1, 0, 0.5)
      slab(k, o, COLORS[c], { dir: PI / 2 + lean, size: w * 0.24, vary: 0.17 })
      const ink =
        ["cream", "gold", "sky"].includes(COLORS[c]) || c === 9 ? "deep" : { gold: 2, cream: 1 }
      const kind = floor(k.r() * 4)
      for (const v of kind === 0
        ? [0.12, 0.17, 0.85]
        : kind === 1
          ? [0.1, 0.9]
          : kind === 2
            ? [0.24, 0.72, 0.76]
            : [0.87])
        line(
          k,
          at([
            [w * 0.04, -h * (1 - v)],
            [w * 0.96, -h * (1 - v)],
          ]),
          max(1.5, h * 0.022),
          ink,
        )
      if (w > tall * 0.14)
        writing(
          k,
          (p) =>
            typeof p[0] === "number"
              ? at([w * 0.5 + p[1], -h * 0.68 + p[0]])
              : p.map(([a, b]) => at([w * 0.5 + b, -h * 0.68 + a])),
          [[0, 0, h * k.between(0.2, 0.34)]],
          w * 0.16,
          ink,
          1,
        )
      spines.push({ x: at([w / 2, -h * 0.5])[0], y: at([w / 2, -h * 0.5])[1], w, h })
      x += w + (lean ? h * sin(lean) * 0.9 : 0) + S * 0.002
    }
    slab(
      k,
      [
        [-4, foot],
        [W + 4, foot],
        [W + 4, foot + tall * 0.09],
        [-4, foot + tall * 0.09],
      ],
      WOOD,
      { size: tall * 0.035, vary: 0.22 },
    )
    line(
      k,
      [
        [0, foot + tall * 0.008],
        [W, foot + tall * 0.008],
      ],
      tall * 0.014,
      { gold: 2, cream: 1 },
    )
    k.fill(
      [
        [-4, foot + tall * 0.09],
        [W + 4, foot + tall * 0.09],
        [W + 4, foot + tall * 0.14],
        [-4, foot + tall * 0.14],
      ],
      "deep",
      { alpha: 0.5 },
    )
  }
  /* the linked notes: far apart, left to right, up and down */
  const knots = []
  for (let i = 0; i < links; i++) {
    const wish = [
      W * (0.12 + (0.76 * i) / (links - 1)),
      H * (i % 2 ? 0.24 : 0.72) + k.between(-0.1, 0.1) * H,
    ]
    knots.push(
      spines.reduce((a, b) =>
        hypot(a.x - wish[0], a.y - wish[1]) < hypot(b.x - wish[0], b.y - wish[1]) ? a : b,
      ),
    )
  }
  const path = knots.flatMap((p, i) => {
    const q = knots[i + 1]
    return q
      ? [
          [p.x, p.y],
          [(p.x + q.x) / 2 + S * 0.03 * (i % 2 ? 1 : -1), (p.y + q.y) / 2 + S * 0.05],
        ]
      : [[p.x, p.y]]
  })
  k.stroke(
    path.map(([x, y]) => [x + S * 0.005, y + S * 0.007]),
    () => S * 0.013,
    "deep",
    { dry: 0, alpha: 0.5 },
  )
  k.stroke(path, () => S * 0.0095, "red", { dry: 0, vary: 0.25, body: 1.7 })
  for (const p of knots) {
    dot(k, p.x, p.y, S * 0.018, "cream")
    dot(k, p.x, p.y, S * 0.011, "red")
  }
}

/* AI;DR. The day's paper with its stories in order, and the talk about them rising off the page; one voice is the AI. n stories. */
export function news(k) {
  const { W, H, wide } = k,
    M = min(W, H),
    n = count(k, 3, 2, 5),
    z = M * (wide ? 0.98 : 0.86),
    at = frame(W * (wide ? 0.4 : 0.47), H * (wide ? 0.66 : 0.66), z, -0.09)
  k.cloth("ground")
  /* the sheets below */
  for (const [a, dx, c] of [
    [0.1, 0.05, { cream: 3, sky: 1 }],
    [0.0, 0.02, { cream: 3, gold: 1 }],
  ]) {
    const o = frame(
      W * (wide ? 0.4 : 0.47) + dx * z,
      H * 0.66 + dx * z * 0.4,
      z,
      a,
    )(plate(-0.43, -0.4, 0.86, 1.0, 0.006))
    shade(k, o, z * 0.016, z * 0.02)
    slab(k, o, c, { size: z * 0.04, dir: a, vary: 0.08 })
  }
  const sheet = at(plate(-0.43, -0.4, 0.86, 1.05, 0.006))
  shade(k, sheet, z * 0.016, z * 0.022)
  slab(k, sheet, "cream", { size: z * 0.05, dir: -0.09, vary: 0.06 })
  /* its name, between two rules */
  line(
    k,
    at([
      [-0.38, -0.345],
      [0.38, -0.345],
    ]),
    z * 0.006,
    "deep",
  )
  writing(k, at, [[-0.3, -0.275, 0.6]], 0.066, "deep", z, { thin: 0.9 })
  line(
    k,
    at([
      [-0.38, -0.205],
      [0.38, -0.205],
    ]),
    z * 0.014,
    "deep",
  )
  line(
    k,
    at([
      [-0.38, -0.187],
      [0.38, -0.187],
    ]),
    z * 0.005,
    "deep",
  )
  /* the stories, the first one largest */
  const step = 0.5 / n
  for (let i = 0; i < n; i++) {
    const y = -0.13 + i * step,
      R = 0.05 - i * 0.007
    dot(k, ...at([-0.33, y + 0.03]), z * R * 0.92, "red")
    for (let j = 0; j <= i; j++)
      line(
        k,
        at([
          [-0.33 + (j - i / 2) * 0.018, y + 0.008],
          [-0.33 + (j - i / 2) * 0.018, y + 0.052],
        ]),
        z * 0.0085,
        "cream",
      )
    writing(
      k,
      at,
      [
        [-0.25, y + 0.012, 0.3 - i * 0.02],
        [-0.25, y + 0.058, 0.22],
      ],
      0.032 - i * 0.004,
      "deep",
      z,
    )
    writing(
      k,
      at,
      [
        [-0.25, y + 0.1, 0.29],
        [-0.25, y + 0.123, 0.25],
      ].slice(0, n > 3 ? 1 : 2),
      0.011,
      { deep: 1, ground: 1, cream: 1 },
      z,
    )
  }
  /* a picture on the page: the sun comes up over the sea */
  const photo = at(plate(0.11, -0.13, 0.27, 0.27, 0.004))
  slab(k, photo, "sky", { size: z * 0.03, dir: -0.09 })
  k.within(photo, () => {
    ball(k, ...at([0.25, 0.03]), z * 0.07, ["gold", { gold: 2, red: 2 }, "gold"])
    slab(
      k,
      at(plate(0.05, 0.04, 0.4, 0.2, 0)),
      { deep: 1, sky: 2 },
      { size: z * 0.02, alt: "gold", often: 0.3 },
    )
  })
  rim(k, photo, z * 0.006, "deep")
  for (let c = 0; c < 2; c++)
    writing(
      k,
      at,
      Array.from({ length: 8 }, (_, i) => [0.11 + c * 0.14, 0.17 + i * 0.027, 0.125]),
      0.01,
      { deep: 1, ground: 1, cream: 1 },
      z,
    )
  writing(
    k,
    at,
    Array.from({ length: 6 }, (_, i) => [-0.38 + (i % 2) * 0.24, 0.42 + floor(i / 2) * 0.03, 0.21]),
    0.01,
    { deep: 1, cream: 1 },
    z,
  )
  /* the talk about it */
  const talk = wide
    ? [
        [0.8, 0.27, 0.34, 0.2, { gold: 3, cream: 0.6 }, -1, "spark"],
        [0.63, 0.13, 0.22, 0.13, "sky", -1, "dots"],
        [0.86, 0.6, 0.24, 0.14, "cream", -1, "lines"],
        [0.1, 0.16, 0.24, 0.14, "leaf", 1, "none"],
        [0.7, 0.84, 0.17, 0.1, { deep: 2, ground: 1 }, -1, "none"],
      ]
    : [
        [0.66, 0.15, 0.37, 0.215, { gold: 3, cream: 0.6 }, -1, "spark"],
        [0.23, 0.12, 0.27, 0.155, "sky", 1, "dots"],
        [0.88, 0.4, 0.27, 0.15, "leaf", -1, "lines"],
      ]
  for (const [u, v, w, h, c, tail, inside] of talk)
    bubble(k, frame(W * u, H * v, M, k.between(-0.05, 0.05)), w, h, c, { tail, s: M, inside })
  for (let i = 0; i < 7; i++) {
    const [u, v] = wide
      ? [k.between(0.55, 0.97), k.between(0.05, 0.9)]
      : [k.between(0.04, 0.96), k.between(0.03, 0.3)]
    if (talk.every((t) => hypot((t[0] - u) * W, (t[1] - v) * H) > M * 0.2))
      spark(k, W * u, H * v, M * k.between(0.016, 0.03), "cream")
  }
}

/* oma. A wooden box of sand: whatever the agent builds, it builds inside the box. */
export function sandbox(k) {
  const { W, H, wide } = k,
    M = min(W, H),
    z = M * (wide ? 1.12 : 0.98),
    at = frame(W * 0.5, H * (wide ? 0.56 : 0.56), z),
    quad = (a, b, c, d) => at([a, b, c, d])
  k.cloth("ground")
  /* the garden round it */
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * TAU + k.between(-0.1, 0.1),
      x = W * 0.5 + cos(a) * W * k.between(0.54, 0.6),
      y = H * 0.5 + sin(a) * H * k.between(0.54, 0.6)
    leaf(
      k,
      x,
      y,
      a + PI + k.between(-0.5, 0.5),
      M * k.between(0.17, 0.27),
      M * 0.085,
      k.pick([
        GREEN,
        GREEN,
        STRAW,
        ["leaf", { gold: 3, cream: 1 }, "cream"],
        [{ ground: 1, deep: 1 }, "sky", "gold"],
      ]),
    )
  }
  const B = -0.14, // floor at the back
    F = 0.3, // floor at the front
    b = 0.35,
    f = 0.45,
    up = 0.13
  shade(
    k,
    quad([-b, B], [b, B], [f + 0.03, F + 0.02], [-f - 0.03, F + 0.02]),
    z * 0.03,
    z * 0.035,
    0.55,
  )
  slab(k, quad([-b, B - up], [b, B - up], [b, B + 0.02], [-b, B + 0.02]), BARK, {
    size: z * 0.022,
    vary: 0.25,
  })
  for (const s of [-1, 1])
    slab(
      k,
      quad([s * b, B - up], [s * f, F - up], [s * f, F], [s * b, B]),
      { gold: 2, red: 0.8, deep: 1 },
      { size: z * 0.022, dir: s * 1.36, vary: 0.25 },
    )
  /* sand, in heaps and furrows */
  const heap = (u) => B - 0.01 - 0.035 * (0.5 + k.n(u * 4, 3 + k.seed)),
    sand = at([
      ...Array.from({ length: 21 }, (_, i) => [-b + (2 * b * i) / 20, heap(i / 5)]),
      [f - 0.01, F],
      [-f + 0.01, F],
    ])
  k.within(quad([-b, B - up], [b, B - up], [f, F], [-f, F]), () => {
    k.fill(sand, { gold: 3, cream: 1 })
    k.within(sand, () => {
      for (let i = 0; i < 900; i++) {
        const v = k.between(0, 1),
          x = k.between(-0.46, 0.46),
          y = B - 0.04 + v * (F - B + 0.05),
          g = k.n(x * 7, y * 12 + k.seed)
        k.stroke(
          at([
            [x, y],
            [x + 0.03, y + 0.012 * sin(x * 20 + v * 6)],
            [x + 0.065, y + 0.006],
          ]),
          z * (0.007 + 0.008 * v),
          g > 0.2
            ? { cream: 2, gold: 1.4 }
            : g < -0.25
              ? { gold: 3, deep: 0.5, red: 0.3 }
              : { gold: 3, cream: 1 },
          { vary: 0.15, dry: 0.4 },
        )
      }
    })
  })
  /* the castle */
  const SAND = { gold: 3, cream: 1.8 },
    DARK = { gold: 3, deep: 0.8, red: 0.4 },
    tower = (x, y, w, h) => {
      k.fill(at(disc(x + w * 0.2, y, w * 0.72, 0.28)), "deep", { alpha: 0.35 })
      const t = [
        [x - w * 0.5, y],
        [x - w * 0.43, y - h],
        [x + w * 0.43, y - h],
        [x + w * 0.5, y],
      ]
      slab(k, at(t), SAND, { size: z * 0.016, dir: PI / 2, vary: 0.13 })
      k.within(at(t), () =>
        slab(
          k,
          at([
            [x + w * 0.14, y],
            [x + w * 0.12, y - h],
            [x + w, y - h],
            [x + w, y],
          ]),
          DARK,
          { size: z * 0.014, dir: PI / 2 },
        ),
      )
      for (let i = 0; i < 3; i++)
        slab(
          k,
          at(plate(x - w * 0.52 + i * w * 0.38, y - h - w * 0.24, w * 0.27, w * 0.28, 0.003)),
          i === 2 ? DARK : SAND,
          { size: z * 0.012 },
        )
      k.fill(at(plate(x - w * 0.1, y - h * 0.72, w * 0.18, h * 0.2, w * 0.09)), "deep")
    }
  tower(0.06, 0.02, 0.12, 0.2)
  tower(0.24, 0.03, 0.12, 0.16)
  slab(
    k,
    at([
      [0.03, 0.09],
      [0.05, -0.02],
      [0.27, -0.02],
      [0.3, 0.1],
    ]),
    SAND,
    { size: z * 0.018, alt: DARK },
  )
  k.fill(at([...disc(0.16, 0.045, 0.034).slice(24), [0.194, 0.1], [0.126, 0.1]]), "deep")
  tower(0.15, -0.0, 0.14, 0.28)
  tower(0.01, 0.1, 0.1, 0.13)
  tower(0.32, 0.11, 0.1, 0.13)
  line(
    k,
    at([
      [0.15, -0.3],
      [0.15, -0.45],
    ]),
    z * 0.007,
    "deep",
  )
  slab(
    k,
    at([
      [0.152, -0.45],
      [0.265, -0.415],
      [0.152, -0.375],
    ]),
    "red",
    { size: z * 0.016 },
  )
  /* the agent, its bucket and spade */
  const rx = -0.2,
    ry = 0.185
  k.fill(at(disc(rx + 0.02, ry, 0.12, 0.25)), "deep", { alpha: 0.4 })
  robot(k, ...at([rx, ry]), z * 0.34, {
    look: 1,
    colour: "sky",
    hands: [
      [-0.42, -0.25],
      [0.5, -0.42],
    ],
  })
  const hand = [rx + 0.17, ry - 0.143]
  line(
    k,
    at([
      [hand[0] - 0.02, hand[1] - 0.08],
      [hand[0] + 0.035, hand[1] + 0.1],
    ]),
    z * 0.014,
    WOOD,
  )
  slab(
    k,
    at([
      [hand[0] + 0.005, hand[1] + 0.09],
      [hand[0] + 0.06, hand[1] + 0.075],
      [hand[0] + 0.075, hand[1] + 0.14],
      [hand[0] + 0.045, hand[1] + 0.165],
    ]),
    "red",
    { size: z * 0.014 },
  )
  const bx = -0.345,
    by = 0.235
  k.stroke(
    at([
      [bx - 0.045, by - 0.085],
      [bx, by - 0.15],
      [bx + 0.045, by - 0.085],
    ]),
    () => z * 0.007,
    "deep",
    { dry: 0 },
  )
  slab(
    k,
    at([
      [bx - 0.05, by - 0.09],
      [bx + 0.05, by - 0.09],
      [bx + 0.038, by],
      [bx - 0.038, by],
    ]),
    "red",
    { size: z * 0.015 },
  )
  k.fill(at(disc(bx, by - 0.09, 0.05, 0.25)), { gold: 3, cream: 1 })
  /* the front plank goes last: it holds everything in */
  const front = quad(
    [-f - 0.02, F - up * 0.72],
    [f + 0.02, F - up * 0.72],
    [f + 0.02, F + 0.07],
    [-f - 0.02, F + 0.07],
  )
  slab(k, front, WOOD, { size: z * 0.026, vary: 0.24, alt: { gold: 3, cream: 1 } })
  line(
    k,
    at([
      [-f - 0.02, F - up * 0.7],
      [f + 0.02, F - up * 0.7],
    ]),
    z * 0.012,
    { gold: 2, cream: 1.4 },
  )
  line(
    k,
    at([
      [-f, F - 0.012],
      [f, F - 0.012],
    ]),
    z * 0.005,
    "deep",
  )
  for (const [x, y, h] of [
    [-b, B - up, 0.1],
    [b, B - up, 0.1],
    [-f - 0.01, F - up, 0.215],
    [f + 0.01, F - up, 0.215],
  ]) {
    const w = y > 0 ? 0.062 : 0.045
    slab(
      k,
      at(plate(x - w / 2, y - 0.02, w, h, 0.008)),
      { gold: 3, red: 0.9, deep: 0.2 },
      { size: z * 0.016, dir: PI / 2, vary: 0.22 },
    )
    dot(k, ...at([x, y + 0.015]), z * 0.007, "deep")
    if (y > 0) dot(k, ...at([x, y + 0.16]), z * 0.007, "deep")
  }
}

/* AgentState. A wall of pigeonholes that all the agents share: letters are talks, coins are tokens, and the locked one is
   taken until its agent lets go. n columns. */
export function pigeonholes(k) {
  const { W, H, S } = k,
    cols = count(k, W > H * 1.9 ? 9 : W > H * 1.2 ? 6 : 4, 3, 12),
    cell = W / (cols + 0.3),
    rows = max(2, Math.ceil(H / cell)),
    tall = H / (rows + 0.12 - 0.35),
    w = cell * 0.84,
    h = tall * 0.8,
    lockAt = [floor(cols * 0.55), 1]
  k.cloth(WOOD, { lean: 0, size: S * 0.03, vary: 0.2 })
  const use = (c, r) => [3, 0, 2, 1, 5, 4][(c + r * 2 + (c >> 2) + k.seed) % 6]
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) {
      const x = cell * (0.15 + c) + cell * 0.08,
        y = tall * (0.1 + r),
        hole = plate(x, y, w, h, cell * 0.05),
        q = min(w, h),
        cx = x + w / 2,
        foot = y + h
      rim(
        k,
        hole.map(([a, b]) => [a + cell * 0.012, b + cell * 0.018]),
        cell * 0.035,
        { gold: 2, cream: 1.3 },
      )
      if (c === lockAt[0] && r === lockAt[1]) {
        /* taken: a red door with a padlock on it */
        slab(k, hole, "red", { dir: PI / 2, size: q * 0.09, vary: 0.2 })
        rim(k, plate(x + q * 0.07, y + q * 0.07, w - q * 0.14, h - q * 0.14, 2), q * 0.022, {
          red: 1,
          deep: 1,
        })
        const at = frame(cx, y + h * 0.54, q)
        k.stroke(
          at([
            [-0.13, 0],
            [-0.13, -0.17],
            [0, -0.28],
            [0.13, -0.17],
            [0.13, 0],
          ]),
          () => q * 0.055,
          "deep",
          { dry: 0 },
        )
        shade(k, at(plate(-0.2, -0.03, 0.4, 0.31, 0.04)), q * 0.02, q * 0.03)
        slab(k, at(plate(-0.2, -0.03, 0.4, 0.31, 0.04)), "gold", {
          size: q * 0.06,
          alt: { gold: 2, cream: 1 },
        })
        dot(k, ...at([0, 0.09]), q * 0.04, "deep")
        line(
          k,
          at([
            [0, 0.09],
            [0, 0.19],
          ]),
          q * 0.035,
          "deep",
        )
        continue
      }
      slab(k, hole, { deep: 3, ground: 1.6 }, { size: q * 0.11, vary: 0.08 })
      k.within(hole, () => {
        k.fill(
          [
            [x, y],
            [x + w, y],
            [x + w, y + h * 0.16],
            [x, y + h * 0.16],
          ],
          "deep",
          { alpha: 0.6 },
        )
        k.fill(
          [
            [x, foot - h * 0.1],
            [x + w, foot - h * 0.1],
            [x + w, foot],
            [x, foot],
          ],
          { ground: 2, sky: 1 },
        )
        const kind = use(c, r),
          f = foot - h * 0.05
        if (kind === 0 || kind === 4) {
          /* letters, standing */
          const many = 4
          for (let i = 0; i < many; i++) {
            const at = frame(x + w * (0.16 + i * 0.2), f, q, 0.16 + i * 0.05),
              o = at(plate(-0.06, -0.62 - (i % 2) * 0.08, 0.38, 0.62 + (i % 2) * 0.08, 0.01)),
              c1 = ["cream", "sky", "cream", { gold: 2, cream: 2 }][(i + c) % 4]
            shade(k, o, -q * 0.02, 0, 0.4)
            slab(k, o, c1, { size: q * 0.07, dir: 0.2, vary: 0.09 })
            if (i === many - 1) {
              writing(
                k,
                at,
                [
                  [0.0, -0.46, 0.25],
                  [0.0, -0.38, 0.18],
                ],
                0.035,
                "deep",
                q,
              )
              dot(k, ...at([0.22, -0.56]), q * 0.04, "red")
            }
          }
        } else if (kind === 1) {
          /* tokens in piles */
          for (const [u, many] of [
            [0.28, 4],
            [0.56, 7],
            [0.8, 3],
          ])
            for (let i = 0; i < many; i++) {
              const o = disc(
                x + w * u + k.between(-1, 1) * q * 0.012,
                f - q * (0.05 + i * 0.075),
                q * 0.125,
                0.42,
              )
              k.fill(
                o.map(([a, b]) => [a, b + q * 0.035]),
                { gold: 2, deep: 1, red: 0.5 },
              )
              slab(k, o, i % 2 ? "gold" : { gold: 3, cream: 1 }, { size: q * 0.05 })
            }
        } else if (kind === 2)
          robot(k, cx, f + q * 0.02, q * 0.72, {
            colour: ["sky", "cream", { leaf: 1, gold: 1.4 }][(c + r) % 3],
            look: c < cols / 2 ? 1 : -1,
          })
        else if (kind === 3) {
          bubble(k, frame(x + w * 0.42, y + h * 0.37, q), 0.55, 0.3, "sky", {
            s: q,
            inside: "dots",
          })
          bubble(k, frame(x + w * 0.64, y + h * 0.7, q), 0.46, 0.24, "cream", {
            tail: 1,
            s: q,
            inside: "lines",
          })
        } else {
          /* rolled papers */
          for (const [u, v] of [
            [0.25, 0.13],
            [0.52, 0.13],
            [0.78, 0.13],
            [0.385, 0.355],
            [0.655, 0.355],
            [0.52, 0.575],
          ]) {
            const [a, b] = [x + w * u, f - q * v]
            k.fill(disc(a, b, q * 0.125), { cream: 3, gold: 1 })
            k.stroke(
              Array.from({ length: 22 }, (_, i) => [
                a + cos(i * 0.62) * q * 0.0052 * i,
                b + sin(i * 0.62) * q * 0.0052 * i,
              ]),
              () => q * 0.018,
              { deep: 1, gold: 1 },
              { dry: 0 },
            )
            rim(
              k,
              disc(a, b, q * 0.12),
              q * 0.025,
              (u * 100) % 2 > 1 ? "cream" : { cream: 2, gold: 1 },
            )
          }
        }
      })
    }
}
