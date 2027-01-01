/* More scenes of one site each: the studio's own pages and small apps (PAINTED in meaning.js says which and why). */

import { curve, disc } from "./brush.js"
import { ceil, clamp, cos, floor, hypot, max, min, PI, round, sin, sqrt, TAU } from "./core.js"
import { cloud, walker } from "./fields.js"
import { blossom, fruit, leaf } from "./orchard.js"
import {
  ball,
  bubble,
  dot,
  frame,
  heart,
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
const GREEN = ["deep", "leaf", "gold"]
const STRAW = [{ gold: 2, deep: 1 }, "gold", "deep"]
const BLUE = [{ ground: 1, deep: 1 }, "sky", "gold"]
const LIT = { gold: 3, cream: 2 }

const stars = (k, many, foot = k.H) => {
  for (let i = 0; i < many; i++)
    dot(k, k.r() * k.W, k.r() * foot, k.S * k.between(0.0016, 0.0042), i % 4 ? "cream" : "gold")
}
/* leaves that reach in from the edges */
const border = (k, many, long) => {
  const { W, H } = k
  for (let i = 0; i < many; i++) {
    const a = (i / many) * TAU + k.between(-0.1, 0.1),
      q = k.between(0.55, 0.6) * sqrt(2)
    const x = W * 0.5 + clamp(cos(a) * q, -0.54, 0.54) * W,
      y = H * 0.5 + clamp(sin(a) * q, -0.54, 0.54) * H
    leaf(
      k,
      x,
      y,
      a + PI + k.between(-0.5, 0.5),
      long * k.between(0.8, 1.25),
      long * 0.4,
      k.pick([GREEN, GREEN, STRAW, BLUE, ["leaf", { gold: 3, cream: 1 }, "cream"]]),
    )
  }
}

/* Scale. From an atom to a galaxy on one turning path: every step out is a thousand times wider. */
export function scale(k) {
  const { W, H } = k,
    M = min(W, H),
    cx = W * 0.47,
    cy = H * 0.56
  k.cloth({ ground: 3, deep: 2 }, { lean: 0.02 })
  stars(k, 120)
  const at = (t) => {
      const a = -7.35 + t * 6.6,
        q = 0.03 + 0.5 * t ** 1.05
      return [cx + cos(a) * q * (W * 0.55 + M * 0.45), cy + sin(a) * q * (H * 0.55 + M * 0.45)]
    },
    path = Array.from({ length: 70 }, (_, i) => at(i / 69))
  k.stroke(path, (t) => M * (0.004 + 0.02 * t), { ground: 2, sky: 1 }, { dry: 0.1 })
  k.stroke(path, (t) => M * (0.002 + 0.005 * t), "cream", { dry: 0.2, alpha: 0.9 })
  /* a galaxy, the widest thing there is */
  {
    const [x, y] = at(0.99),
      R = M * 0.36
    for (let i = 0; i < 2600; i++) {
      const arm = i % 3,
        t = (i / 2600) ** 0.72,
        a = (arm * TAU) / 3 + t * 5.2 + k.between(-0.35, 0.35),
        q = R * t,
        u = cos(a) * q,
        v = sin(a) * q * 0.62,
        b = a + 0.3
      k.stroke(
        [
          [x + u, y + v],
          [x + (u + cos(b) * q) / 2, y + (v + sin(b) * q * 0.62) / 2],
          [x + cos(b) * q, y + sin(b) * q * 0.62],
        ],
        M * k.between(0.006, 0.014),
        t < 0.2
          ? "cream"
          : t < 0.45
            ? LIT
            : t < 0.75
              ? i % 5
                ? "sky"
                : "red"
              : i % 3
                ? "sky"
                : { ground: 1, sky: 1 },
        { vary: 0.2, dry: 0.4 },
      )
    }
    ball(k, x, y, R * 0.13, ["gold", "cream", "cream"])
  }
  /* a star */
  {
    const [x, y] = at(0.78),
      R = M * 0.115
    for (let i = 0; i < 34; i++) {
      const a = (i / 34) * TAU,
        q = R * (i % 2 ? 1.5 : 1.3)
      k.stroke(
        [
          [x + cos(a) * R, y + sin(a) * R],
          [x + cos(a + 0.06) * q, y + sin(a + 0.06) * q],
        ],
        R * 0.1,
        i % 2 ? "gold" : "red",
        { dry: 0.5 },
      )
    }
    ball(k, x, y, R, [{ red: 2, gold: 1 }, "gold", LIT])
  }
  /* a world with its moon */
  {
    const [x, y] = at(0.61),
      R = M * 0.1
    ball(k, x, y, R, [{ ground: 1, deep: 1 }, "sky", { sky: 2, cream: 1 }])
    k.within(disc(x, y, R), () => {
      for (const [u, v, q] of [
        [-0.4, -0.35, 0.5],
        [0.45, 0.25, 0.42],
        [-0.15, 0.55, 0.26],
      ])
        for (let i = 0; i < 9; i++)
          k.dab(
            x + (u + k.between(-0.5, 0.5) * q) * R,
            y + (v + k.between(-0.5, 0.5) * q) * R,
            R * 0.18,
            i % 3 ? "leaf" : "gold",
          )
    })
    ball(k, x + R * 1.5, y - R * 0.8, R * 0.24, [{ cream: 1, deep: 1 }, "cream", "cream"])
  }
  /* somebody under a tree, on their own small hill */
  {
    const [x, y] = at(0.455),
      R = M * 0.09,
      hill = disc(x, y, R)
    shade(k, hill, M * 0.004, M * 0.006)
    slab(k, hill, "sky", { size: R * 0.2 })
    k.within(hill, () => {
      slab(k, disc(x, y + R * 1.05, R * 1.05), { leaf: 2, gold: 1 }, { size: R * 0.14 })
      line(
        k,
        [
          [x + R * 0.35, y + R * 0.15],
          [x + R * 0.35, y - R * 0.3],
        ],
        R * 0.1,
        "deep",
      )
      for (let i = 0; i < 16; i++)
        k.dab(
          x + R * (0.35 + k.between(-0.3, 0.3)),
          y - R * (0.42 + k.between(-0.22, 0.22)),
          R * 0.12,
          i % 3 ? "leaf" : "gold",
        )
      walker(k, x - R * 0.3, y + R * 0.22, R * 0.62)
    })
    rim(k, hill, R * 0.07, "cream")
  }
  /* a cell */
  {
    const [x, y] = at(0.315),
      R = M * 0.066
    ball(k, x, y, R, [{ red: 2, gold: 1 }, { red: 1, cream: 1.6 }, "cream"])
    rim(k, disc(x, y, R), R * 0.12, "red")
    dot(k, x + R * 0.15, y - R * 0.1, R * 0.36, "red")
    for (let i = 0; i < 6; i++)
      dot(k, x + cos(i + 1) * R * 0.66, y + sin(i + 1) * R * 0.66, R * 0.08, "gold")
  }
  /* an atom, and past it a point */
  {
    const [x, y] = at(0.14),
      R = M * 0.05
    dot(k, x, y, R * 1.05, { deep: 2, ground: 1 })
    for (let i = 0; i < 3; i++)
      rim(
        k,
        frame(x, y, R, (i * PI) / 3)(disc(0, 0, 0.95, 0.36)),
        R * 0.07,
        ["sky", "cream", "gold"][i],
      )
    dot(k, x, y, R * 0.19, "red")
  }
  dot(k, ...at(0), M * 0.007, "cream")
}

/* oneni. Ex uno omnia: everything opens out of one point, each ring in its own paint. */
export function unfold(k) {
  const { W, H, S, wide } = k,
    cx = W * (wide ? 0.42 : 0.47),
    cy = H * 0.55,
    far = hypot(max(cx, W - cx), max(cy, H - cy)) * 1.05,
    gold = PI * (3 - sqrt(5)),
    step = S * 0.0265,
    n = ceil((far / step) ** 2),
    bands = [
      ["red", { red: 3, gold: 1 }],
      ["gold", { gold: 2, cream: 1 }],
      ["cream", { cream: 3, sky: 1 }],
      [{ red: 2, gold: 2 }, "red"],
      ["sky", { sky: 2, cream: 1 }],
      ["leaf", { leaf: 2, gold: 1 }],
      ["gold", { gold: 2, red: 1 }],
      [{ ground: 2, sky: 1 }, "sky"],
      ["leaf", { leaf: 1, deep: 1 }],
    ]
  k.cloth({ deep: 2, ground: 2 })
  /* from the edge to the middle, so the inner ones lie on top */
  for (let i = n; i >= 1; i--) {
    const a = i * gold + k.seed,
      q = step * sqrt(i),
      t = q / far,
      b = clamp(
        t ** 0.72 * bands.length + 0.35 * k.n(cos(a) * 1.4, sin(a) * 1.4),
        0,
        bands.length - 0.01,
      ),
      [c, lit] = bands[floor(b)],
      long = S * (0.017 + 0.14 * t ** 0.85),
      x = cx + cos(a) * q,
      y = cy + sin(a) * q
    if (x < -long || x > W + long || y < -long || y > H + long) continue
    const p = frame(
        x,
        y,
        long,
        a,
      )([
        [-0.35, 0],
        [0.05, -0.27],
        [0.5, -0.22],
        [0.85, 0],
        [0.5, 0.22],
        [0.05, 0.27],
        [-0.35, 0],
      ]),
      o = curve(p, 3)
    k.fill(
      o.map(([u, v]) => [u + long * 0.05, v + long * 0.07]),
      "deep",
      { alpha: 0.5 },
    )
    k.fill(o, c)
    k.within(o, () => {
      const at = frame(x, y, long, a)
      for (let j = -3; j <= 3; j++)
        k.stroke(
          at([
            [-0.3, j * 0.03],
            [0.25, j * 0.075],
            [0.85, j * 0.012],
          ]),
          long * 0.1,
          j < 0 ? lit : c,
          { vary: 0.2, dry: 0.2, body: 1.2 },
        )
      k.stroke(
        at([
          [-0.3, 0],
          [0.3, 0],
          [0.75, 0],
        ]),
        long * 0.025,
        "deep",
        { alpha: 0.6 },
      )
    })
  }
  dot(k, cx, cy, S * 0.024, "deep")
  dot(k, cx, cy, S * 0.017, "cream")
}

/* Shott. A screenshot on a backdrop, and a brush that paints over the private lines before it is shared. n hidden lines. */
export function redact(k) {
  const { W, H, wide } = k,
    M = min(W, H),
    n = count(k, 2, 1, 4),
    z = M * 0.95,
    turn = -0.07,
    at = frame(W * (wide ? 0.44 : 0.47), H * 0.5, z, turn)
  k.cloth("ground")
  border(k, 22, M * 0.19)
  /* the backdrop */
  const back = at(plate(-0.4, -0.42, 0.8, 0.84, 0.05))
  shade(k, back, z * 0.02, z * 0.028, 0.55)
  slab(k, back, "gold", { size: z * 0.05, dir: 0.5 })
  k.within(back, () => {
    for (let i = 0; i < 150; i++) {
      const u = k.between(-0.5, 0.5),
        v = k.between(-0.5, 0.5),
        t = (u - v) * 0.9 + k.between(-0.25, 0.25),
        c =
          t > 0.42
            ? "red"
            : t > 0.15
              ? { red: 1, gold: 1 }
              : t > -0.15
                ? "gold"
                : t > -0.42
                  ? { gold: 2, cream: 1.5 }
                  : { cream: 3, gold: 1 }
      k.stroke(
        at([
          [u - 0.13, v - 0.1],
          [u, v],
          [u + 0.13, v + 0.1],
        ]),
        z * 0.06,
        c,
        { dry: 0.5, vary: 0.1 },
      )
    }
  })
  /* the phone screen on it */
  const phone = plate(-0.215, -0.365, 0.43, 0.73, 0.055)
  shade(k, at(phone), z * 0.022, z * 0.03, 0.5)
  slab(k, at(phone), "deep", { size: z * 0.03 })
  const screen = at(plate(-0.197, -0.347, 0.394, 0.694, 0.042))
  slab(k, screen, "cream", { size: z * 0.04, dir: turn, vary: 0.06 })
  k.within(screen, () => {
    slab(k, at(plate(-0.2, -0.36, 0.4, 0.115, 0)), "sky", { size: z * 0.025, dir: turn })
    dot(k, ...at([-0.145, -0.295]), z * 0.028, "red")
    writing(
      k,
      at,
      [
        [-0.1, -0.308, 0.2],
        [-0.1, -0.278, 0.12],
      ],
      0.014,
      "deep",
      z,
    )
    /* a talk, left and right */
    const rows = [
      [-0.165, -0.212, 0.22, "sky"],
      [-0.055, -0.137, 0.22, { gold: 3, cream: 2 }],
      [-0.165, -0.062, 0.25, "sky"],
      [-0.085, 0.013, 0.25, { gold: 3, cream: 2 }],
      [-0.165, 0.088, 0.2, "sky"],
      [-0.035, 0.163, 0.2, { gold: 3, cream: 2 }],
      [-0.165, 0.238, 0.26, "sky"],
    ]
    rows.forEach(([x, y, w, c]) => {
      slab(k, at(plate(x, y, w, 0.056, 0.022)), c, { size: z * 0.02, dir: turn, vary: 0.08 })
      writing(k, at, [[x + 0.02, y + 0.028, w - 0.04]], 0.013, "deep", z)
    })
  })
  /* the crop marks */
  for (const [u, v] of [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ]) {
    const [x, y] = [u * 0.268, v * 0.395]
    line(
      k,
      at([
        [x, y - v * 0.06],
        [x, y],
        [x - u * 0.06, y],
      ]),
      z * 0.012,
      "cream",
    )
  }
  /* what is private goes under the paint */
  const HIDE = [-0.034, 0.116, -0.184, 0.266]
  let end
  for (let i = n - 1; i >= 0; i--) {
    const y = HIDE[i],
      from = -0.24 + k.between(-0.02, 0.02),
      to = i ? 0.14 : 0.25
    for (const d of [-0.014, 0.014])
      k.stroke(
        at([
          [from + d, y + d],
          [(from + to) / 2, y + d + k.between(-0.006, 0.006)],
          [to + d * 2, y + d - 0.006],
        ]),
        z * 0.05,
        "red",
        { dry: 0.42, vary: 0.26, body: 2, thin: 0.8 },
      )
    if (!i) end = [to, y]
  }
  /* the brush, loaded with the same red */
  const b = frame(...at([end[0] + 0.0, end[1] + 0.0]), z, -0.72)
  const handle = [
    [0.13, -0.022],
    [0.3, -0.03],
    [0.56, -0.011],
    [0.58, 0],
    [0.56, 0.011],
    [0.3, 0.03],
    [0.13, 0.022],
  ]
  shade(k, b(handle), z * 0.02, z * 0.03, 0.45)
  slab(
    k,
    b(handle),
    { leaf: 2, deep: 0.4 },
    { size: z * 0.014, dir: -0.72, alt: { leaf: 1, gold: 1 }, vary: 0.2 },
  )
  slab(k, b(plate(0.075, -0.032, 0.075, 0.064, 0.006)), "gold", {
    size: z * 0.014,
    dir: 0.85,
    alt: LIT,
  })
  for (let j = -5; j <= 5; j++)
    k.stroke(
      b([
        [0.085, j * 0.0055],
        [0.03, j * 0.0075],
        [-0.03 + Math.abs(j) * 0.005, j * 0.002 + 0.008],
      ]),
      z * 0.0085,
      j % 3 ? "red" : { red: 2, deep: 1 },
      { dry: 0.1, vary: 0.25, body: 1.6 },
    )
}

/* Photos. A camera with a whole landscape in its lens, and prints behind it. */
export function camera(k) {
  const { W, H, wide } = k,
    M = min(W, H),
    z = M * 1.0,
    at = frame(W * 0.5, H * 0.57, z)
  k.cloth("ground")
  const view = (o, x, y, R, kind) => {
    /* a small landscape: sky, sun, hills, water */
    slab(k, o, kind % 2 ? { red: 1, gold: 1.5 } : "sky", { size: R * 0.16, vary: 0.1 })
    k.within(o, () => {
      ball(k, x + R * 0.28, y - R * 0.22, R * 0.2, ["gold", kind % 2 ? "cream" : LIT, "cream"])
      for (const [lift, c, q] of [
        [0.08, kind % 2 ? { red: 2, deep: 1 } : { ground: 2, sky: 1 }, 1.9],
        [0.28, "leaf", 1.3],
        [0.5, { gold: 3, leaf: 0.6 }, 0.9],
      ]) {
        const top = (u) => y + R * (lift + 0.2 * k.n(u * q + kind, lift * 9 + k.seed))
        const p = Array.from({ length: 31 }, (_, i) => [
          x - R * 1.5 + (i / 30) * R * 3,
          top(i / 10),
        ])
        slab(k, [...p, [x + R * 1.5, y + R * 1.6], [x - R * 1.5, y + R * 1.6]], c, {
          size: R * 0.1,
          dir: 0.15,
          vary: 0.2,
        })
      }
    })
  }
  /* the prints */
  const P = wide
    ? [
        [0.13, 0.3, -0.22],
        [0.31, 0.2, 0.1],
        [0.86, 0.3, 0.18],
        [0.7, 0.2, -0.12],
        [0.1, 0.8, 0.16],
        [0.91, 0.82, -0.14],
      ]
    : [
        [0.17, 0.2, -0.2],
        [0.84, 0.2, 0.18],
        [0.5, 0.15, -0.04],
        [0.1, 0.84, 0.14],
        [0.9, 0.86, -0.12],
      ]
  P.forEach(([u, v, a], i) => {
    const q = M * 0.33,
      f = frame(W * u, H * v, q, a),
      paper = f(plate(-0.5, -0.45, 1, 0.98, 0.01)),
      o = f(plate(-0.43, -0.38, 0.86, 0.7, 0.005))
    shade(k, paper, q * 0.025, q * 0.035, 0.5)
    slab(k, paper, "cream", { size: q * 0.06, dir: a, vary: 0.07 })
    view(o, W * u, H * v, q * 0.44, i + 1)
  })
  /* the strap */
  for (const s of [-1, 1])
    k.stroke(
      at([
        [s * 0.36, -0.1],
        [s * 0.47, -0.3],
        [s * 0.34, -0.47],
        [s * 0.1, -0.52],
        [0, -0.6],
      ]),
      () => z * 0.032,
      "red",
      { dry: 0, vary: 0.25, body: 1.4 },
    )
  const body = at(plate(-0.38, -0.2, 0.76, 0.47, 0.055)),
    hump = at([
      [-0.14, -0.19],
      [-0.1, -0.3],
      [0.1, -0.3],
      [0.14, -0.19],
    ])
  for (const p of [hump, body]) shade(k, p, z * 0.02, z * 0.028, 0.55)
  slab(k, hump, { cream: 3, sky: 1 }, { size: z * 0.025 })
  for (const [x, w, c] of [
    [-0.31, 0.1, "gold"],
    [0.2, 0.07, "red"],
    [0.29, 0.055, "gold"],
  ])
    slab(k, at(plate(x, -0.235, w, 0.05, 0.01)), c, { size: z * 0.014, dir: PI / 2 })
  slab(k, body, { deep: 3, ground: 0.6 }, { size: z * 0.03, vary: 0.2 })
  k.within(body, () => {
    slab(
      k,
      at([
        [-0.4, -0.22],
        [0.4, -0.22],
        [0.4, -0.12],
        [-0.4, -0.12],
      ]),
      { cream: 3, sky: 1 },
      { size: z * 0.025, vary: 0.1 },
    )
    slab(
      k,
      at([
        [-0.4, 0.225],
        [0.4, 0.225],
        [0.4, 0.28],
        [-0.4, 0.28],
      ]),
      { cream: 3, sky: 1 },
      { size: z * 0.02, vary: 0.1 },
    )
  })
  slab(k, at(plate(-0.06, -0.275, 0.12, 0.055, 0.01)), "sky", { size: z * 0.016, alt: "cream" })
  dot(k, ...at([0.3, -0.07]), z * 0.02, "red")
  slab(k, at(plate(-0.33, -0.09, 0.08, 0.045, 0.01)), "gold", { size: z * 0.014 })
  const [x, y] = at([0, 0.045]),
    R = z * 0.235
  dot(k, x + z * 0.014, y + z * 0.02, R * 1.02, "deep")
  rim(k, disc(x, y, R * 0.93), R * 0.15, { cream: 3, sky: 1.2 }, { vary: 0.2 })
  rim(k, disc(x, y, R * 0.8), R * 0.14, "deep")
  rim(k, disc(x, y, R * 0.79), R * 0.025, "gold")
  view(disc(x, y, R * 0.71), x, y, R * 0.72, 0)
  k.within(disc(x, y, R * 0.71), () => walker(k, x - R * 0.22, y + R * 0.47, R * 0.28))
  k.stroke(
    [0, 0.35, 0.7].map((d) => [x + cos(3.5 + d) * R * 0.57, y + sin(3.5 + d) * R * 0.57]),
    R * 0.07,
    "cream",
    { alpha: 0.85 },
  )
}

/* Insights. A flower bed that is also a chart: each stalk is a day, and a red thread shows where it is going. n days. */
export function flowerbed(k) {
  const { W, H, S } = k,
    n = count(k, W > H * 1.5 ? 10 : 6, 3, 16),
    soil = H * 0.84,
    gap = (W * 0.9) / n
  k.cloth("ground")
  cloud(k, W * 0.27, H * 0.2, S * 0.17)
  for (let i = 1; i < 6; i++) {
    const y = soil - (soil * 0.92 * i) / 6
    for (let x = W * 0.03; x < W * 0.97; x += S * 0.035)
      line(
        k,
        [
          [x, y],
          [x + S * 0.019, y],
        ],
        S * 0.0028,
        "sky",
        { alpha: 0.75 },
      )
  }
  const tops = Array.from({ length: n }, (_, i) => {
    const t = i / (n - 1)
    return [
      W * 0.05 + gap * (i + 0.5),
      soil - H * clamp(0.24 + 0.42 * t + 0.1 * sin(i * 2.1 + k.seed), 0.2, 0.68),
    ]
  })
  tops.forEach(([x, y], i) => {
    const sway = gap * 0.07 * sin(i * 1.7)
    const stem = curve(
      [
        [x, soil + 4],
        [x + sway, (soil * 2 + y) / 3],
        [x - sway, (soil + y * 2) / 3],
        [x, y],
      ],
      6,
    )
    k.stroke(stem, () => S * 0.0125, { leaf: 2, deep: 1 }, { dry: 0 })
    k.stroke(
      stem.map(([a, b]) => [a - S * 0.002, b]),
      () => S * 0.005,
      { leaf: 1, gold: 1 },
      { dry: 0.1 },
    )
    const many = max(2, round((soil - y) / (S * 0.085)))
    for (let j = 0; j < many; j++) {
      const s = j % 2 ? 1 : -1,
        v = soil - ((soil - y) * (j + 0.35)) / (many + 0.5)
      leaf(
        k,
        x,
        v,
        -PI / 2 + s * 0.95,
        gap * 0.74,
        gap * 0.34,
        j % 3 === 1 ? STRAW : i % 3 === 2 ? BLUE : GREEN,
      )
    }
  })
  line(
    k,
    tops.map(([x, y]) => [x + S * 0.004, y + S * 0.006]),
    S * 0.012,
    "deep",
    { alpha: 0.45 },
  )
  tops.forEach(([x, y], i) =>
    blossom(
      k,
      x,
      y,
      min(gap * 0.62, S * 0.13),
      5 + (i % 3) * 2,
      ["cream", { red: 3, gold: 1 }, "gold", { red: 1, cream: 2 }][i % 4],
    ),
  )
  line(k, tops, S * 0.0085, "red", { vary: 0.25, body: 1.7 })
  for (const [x, y] of tops) {
    dot(k, x, y, S * 0.017, "cream")
    dot(k, x, y, S * 0.0105, "red")
  }
  slab(
    k,
    [
      [-4, soil],
      [W + 4, soil],
      [W + 4, H + 4],
      [-4, H + 4],
    ],
    { deep: 2, red: 0.8, gold: 0.5 },
    { size: S * 0.026, alt: { deep: 1, gold: 1 }, vary: 0.25 },
  )
  for (let x = 0; x < W; x += S * 0.011)
    k.stroke(
      [
        [x, soil + S * 0.014],
        [x + k.between(-1, 1) * S * 0.008, soil - S * k.between(0.004, 0.025)],
      ],
      S * 0.007,
      k.r() < 0.4 ? { leaf: 1, gold: 1 } : "leaf",
      { vary: 0.25 },
    )
}

/* Homelab. A few small houses on one wire, each with its lights on: the machines at home. n houses. */
export function village(k) {
  const { W, H, S } = k,
    M = min(W, H),
    n = count(k, 5, 2, 9),
    ground = (x) => H * 0.77 - S * 0.05 * sin((x / W) * PI) + S * 0.02 * k.n((x / S) * 1.6, k.seed)
  k.cloth((_, y) => ({
    deep: max(0.05, 1.1 - y * 1.5),
    ground: 1.2,
    sky: max(0.01, y * 0.9 - 0.3),
  }))
  stars(k, 90, H * 0.5)
  ball(k, W * 0.82, H * 0.15, M * 0.06, [{ cream: 2, gold: 1 }, "cream", "cream"])
  const ridge = Array.from({ length: 41 }, (_, i) => [
    (i / 40) * W,
    H * 0.5 - S * 0.1 * (0.6 + k.n(i * 0.1, 8 + k.seed)),
  ])
  slab(k, [...ridge, [W, H], [0, H]], { ground: 1, deep: 1.3 }, { size: S * 0.026, dir: 0.3 })
  const near = Array.from({ length: 41 }, (_, i) => [(i / 40) * W, ground((i / 40) * W)])
  slab(
    k,
    [...near, [W, H + 4], [0, H + 4]],
    { leaf: 2, deep: 1.1 },
    { size: S * 0.022, dir: -0.1, alt: { leaf: 2, gold: 0.8 }, vary: 0.2 },
  )
  const gap = W / (n + 0.3),
    PAINT = ["red", "gold", "sky", "cream", { red: 2, gold: 2 }, { leaf: 1, gold: 1.5 }],
    roofs = []
  /* the ones behind go first */
  for (const i of [...Array(n).keys()].sort((a, b) => (b % 2) - (a % 2) || a - b)) {
    const x = gap * (i + 0.65),
      back = i % 2,
      foot = ground(x) + (back ? S * 0.015 : S * 0.115),
      w = min(gap * (back ? 0.95 : 1.1), M * 0.27),
      h = w * [1.35, 1.0, 1.6, 1.15, 1.4][i % 5] * (H / W > 0.9 ? 1.25 : 1),
      at = frame(x, foot, 1),
      c = PAINT[i % PAINT.length],
      roof = [
        [-w * 0.6, -h],
        [0, -h - w * 0.45],
        [w * 0.6, -h],
      ]
    k.fill(
      at([
        [-w * 0.5, -2],
        [w * 0.5, -2],
        [w * 0.95, w * 0.12],
        [-w * 0.15, w * 0.12],
      ]),
      "deep",
      { alpha: 0.45 },
    )
    slab(k, at(plate(-w * 0.5, -h - 2, w, h + 2, 2)), c, { size: w * 0.09, vary: 0.17 })
    slab(
      k,
      at([
        [w * 0.22, -h],
        [w * 0.5, -h],
        [w * 0.5, 0],
        [w * 0.22, 0],
      ]),
      { ...(typeof c === "string" ? { [c]: 2.4 } : c), deep: 1 },
      { size: w * 0.08, dir: PI / 2 },
    )
    slab(k, at(roof), PAINT[(i + 2) % PAINT.length], { size: w * 0.07, dir: 0.4, vary: 0.2 })
    line(k, at([roof[0], roof[2]]), w * 0.05, "deep")
    /* floors like the units of a rack: a lit window and two small lamps on each */
    const floors = max(2, round(h / (w * 0.34)))
    for (let j = 0; j < floors; j++) {
      const y = -h + (j + 0.5) * (h / floors),
        t = h / floors
      slab(k, at(plate(-w * 0.4, y - t * 0.33, w * 0.8, t * 0.66, w * 0.03)), "deep", {
        size: w * 0.05,
      })
      if (j === floors - 1) {
        slab(
          k,
          at(plate(-w * 0.1, y - t * 0.33, w * 0.22, t * 0.66 + t * 0.17, w * 0.02)),
          "gold",
          { size: w * 0.04, dir: PI / 2 },
        )
        continue
      }
      for (let q = 0; q < 3; q++)
        slab(
          k,
          at(plate(-w * 0.34 + q * w * 0.16, y - t * 0.2, w * 0.13, t * 0.4, 1)),
          (i + j + q) % 4 ? { gold: 3, cream: 2 } : { ground: 2, sky: 1 },
          { size: w * 0.04 },
        )
      dot(k, ...at([w * 0.22, y]), w * 0.03, (i + j) % 3 ? { leaf: 1, gold: 1.4 } : "red")
      dot(k, ...at([w * 0.31, y]), w * 0.03, "cream")
    }
    /* the mast */
    const top = -h - w * 0.72
    line(
      k,
      at([
        [0, -h - w * 0.4],
        [0, top],
      ]),
      w * 0.045,
      "deep",
    )
    line(
      k,
      at([
        [-w * 0.1, top + w * 0.05],
        [w * 0.1, top + w * 0.05],
      ]),
      w * 0.04,
      "deep",
    )
    roofs[i] = at([0, top])
  }
  /* the wire, house to house and off both sides */
  const ends = [[-10, roofs[0][1] - S * 0.02], ...roofs, [W + 10, roofs[n - 1][1]]]
  for (let i = 0; i + 1 < ends.length; i++) {
    const [a, b] = [ends[i], ends[i + 1]]
    k.stroke([a, [(a[0] + b[0]) / 2, max(a[1], b[1]) + S * 0.035], b], () => S * 0.0055, "red", {
      dry: 0,
      vary: 0.2,
      body: 1.6,
    })
  }
  for (const p of roofs) {
    for (let i = 0; i < 2; i++) k.fill(disc(...p, S * (0.03 - i * 0.01)), "gold", { alpha: 0.22 })
    dot(k, ...p, S * 0.0105, LIT)
  }
}

/* Burns. A fire that eats tokens: the more it is fed the higher it stands. */
export function bonfire(k) {
  const { W, H, S } = k,
    M = min(W, H),
    x = W * 0.5,
    y = H * 0.8
  k.cloth((u, v) => {
    const d = hypot((u - 0.5) * W, (v - 0.6) * H) / M
    return { deep: max(0.1, d * 2.2 - 0.4), ground: 1.3, red: max(0.01, 0.75 - d * 1.3) }
  })
  slab(
    k,
    [
      [-4, H * 0.83],
      [W + 4, H * 0.81],
      [W + 4, H + 4],
      [-4, H + 4],
    ],
    { deep: 2, ground: 1 },
    { size: S * 0.03, alt: { deep: 2, red: 1 } },
  )
  k.fill(disc(x, y + M * 0.05, M * 0.42, 0.22), { red: 1, deep: 1 }, { alpha: 0.6 })
  /* the logs */
  for (const [a, dx, dy] of [
    [0.28, -0.05, 0.03],
    [-0.3, 0.05, 0.03],
    [0.05, 0, 0.075],
  ]) {
    const at = frame(x + dx * M, y + dy * M, M * 0.52, a)
    shade(k, at(plate(-0.5, -0.07, 1, 0.14, 0.05)), 0, M * 0.015, 0.6)
    slab(
      k,
      at(plate(-0.5, -0.07, 1, 0.14, 0.05)),
      { gold: 1, red: 1, deep: 1.6 },
      { size: M * 0.02, dir: a, alt: { gold: 2, deep: 1 }, vary: 0.25 },
    )
    for (const s of [-1, 1]) {
      k.fill(at(disc(s * 0.46, 0, 0.07)), { gold: 3, cream: 1 })
      rim(k, at(disc(s * 0.46, 0, 0.04)), M * 0.006, { gold: 1, deep: 1 })
    }
  }
  /* the flames, from the widest and darkest to the small bright heart */
  for (const [c, wide2, tall, many] of [
    [{ red: 3, deep: 0.7 }, 0.27, 0.66, 190],
    ["red", 0.235, 0.58, 230],
    [{ red: 1, gold: 1 }, 0.185, 0.46, 210],
    ["gold", 0.135, 0.34, 170],
    [{ gold: 1, cream: 1.5 }, 0.08, 0.21, 110],
  ])
    for (let i = 0; i < many; i++) {
      const u = k.between(-1, 1),
        from = k.r() ** 1.3,
        lick = 0.72 + 0.42 * sin(u * 7 + k.seed + wide2 * 20),
        top = (1 - u * u * 0.75) * lick,
        t0 = from * top * 0.8,
        t1 = min(top, t0 + 0.3),
        at = (t) => [
          x +
            M * wide2 * u * (1 - t * 0.72) * (1 + 0.5 * t) +
            M * 0.045 * sin(t * 6 + u * 4 + k.seed),
          y - M * tall * t,
        ]
      k.stroke(
        [at(t0), at((t0 + t1) / 2), at(t1)],
        (t) => M * 0.032 * (1.15 - t) * (0.6 + wide2 * 2),
        c,
        { vary: 0.17, dry: 0.45, body: 1.5 },
      )
    }
  /* tokens: in a pile beside it, in it, and gone up as sparks */
  const coin = (u, v, R, sq = 0.45) => {
    k.fill(disc(u, v + R * 0.26, R, sq), { gold: 2, deep: 1, red: 0.5 })
    slab(k, disc(u, v, R, sq), "gold", { size: R * 0.4, alt: LIT })
    rim(k, disc(u, v, R * 0.68, sq), R * 0.09, { gold: 2, deep: 1 })
  }
  for (const s of [-1, 1])
    for (const [u, many] of [
      [0.37, 3],
      [0.46, 7],
      [0.55, 4],
    ].map(([a, b]) => [a, b + (s > 0 ? -1 : 1)]))
      for (let i = 0; i < many; i++)
        coin(
          x + s * u * M + k.between(-1, 1) * M * 0.005,
          H * 0.93 - i * M * 0.022 - (u - 0.46) * 0.2 * M,
          M * 0.046,
        )
  for (let i = 0; i < 26; i++) {
    const t = k.r(),
      a = x + M * (0.1 + t * 0.42) * k.between(-1, 1),
      b = y - M * (0.5 + t * 0.32)
    dot(k, a, b, M * k.between(0.004, 0.011), i % 3 ? "gold" : "red")
  }
  for (const [u, v, R] of [
    [-0.19, -0.5, 0.032],
    [0.21, -0.56, 0.028],
    [0.05, -0.7, 0.022],
    [-0.3, -0.66, 0.02],
  ])
    coin(x + u * M, y + v * M, R * M, 0.8)
}

/* Tip. A cup of coffee with the branch it came from: thank you, and back to work. */
export function coffee(k) {
  const { W, H } = k,
    M = min(W, H),
    z = M * 0.95,
    at = frame(W * 0.5, H * 0.56, z)
  k.cloth("ground")
  border(k, 24, M * 0.24)
  /* cherries among the leaves */
  for (let i = 0; i < 13; i++) {
    const a = (i / 13) * TAU + 0.2,
      x = W * 0.5 + clamp(cos(a) * 0.72, -0.46, 0.46) * W,
      y = H * 0.5 + clamp(sin(a) * 0.72, -0.45, 0.45) * H
    for (let j = 0; j < 3; j++)
      fruit(
        k,
        x + cos(a + j * 2.1) * M * 0.028,
        y + sin(a + j * 2.1) * M * 0.028,
        M * 0.032,
        j === 2 && i % 3 === 0
          ? ["leaf", { leaf: 1, gold: 1 }, "gold"]
          : ["red", { red: 3, gold: 1.4 }, "gold"],
      )
  }
  k.fill(at(disc(0.025, 0.25, 0.43, 0.3)), "deep", { alpha: 0.5 })
  slab(k, at(disc(0, 0.215, 0.41, 0.28)), "cream", { size: z * 0.03, vary: 0.1 })
  rim(k, at(disc(0, 0.215, 0.375, 0.28)), z * 0.01, "red")
  k.fill(at(disc(0, 0.205, 0.24, 0.26)), { cream: 3, deep: 0.8 })
  /* the handle, then the cup */
  rim(k, at(disc(0.27, -0.02, 0.105, 1.05)), z * 0.045, "cream", { vary: 0.16, body: 1.5 })
  const cup = at([
    ...Array.from({ length: 13 }, (_, i) => {
      const t = i / 12
      return [-0.28 + 0.14 * t ** 2.4, -0.17 + 0.37 * t]
    }),
    ...Array.from({ length: 13 }, (_, i) => {
      const t = 1 - i / 12
      return [0.28 - 0.14 * t ** 2.4, -0.17 + 0.37 * t]
    }),
  ])
  slab(k, at(disc(0, 0.2, 0.14, 0.3)), { cream: 3, sky: 1 }, { size: z * 0.02 })
  slab(k, cup, "cream", { size: z * 0.03, vary: 0.1 })
  k.within(cup, () => {
    for (let i = 0; i < 22; i++) {
      const x = k.between(0.1, 0.3)
      k.stroke(
        at([
          [x, -0.16],
          [x - 0.02, 0.03],
          [x - 0.09, 0.21],
        ]),
        z * 0.03,
        x > 0.19 ? { cream: 2, sky: 1.4 } : { cream: 4, sky: 1 },
        { dry: 0.4, vary: 0.08 },
      )
    }
    for (const [u, c] of [
      [-0.02, "red"],
      [0.055, "sky"],
    ])
      k.stroke(
        at([
          [-0.3, u],
          [0, u + 0.035],
          [0.3, u],
        ]),
        () => z * 0.018,
        c,
        { dry: 0, vary: 0.22 },
      )
    for (let i = 0; i < 5; i++)
      heart(
        k,
        ...at([-0.19 + i * 0.095, 0.035 - Math.abs(i - 2) * 0.008 - 0.075 + 0.0]),
        z * 0.022,
        "red",
      )
  })
  slab(k, at(disc(0, -0.17, 0.28, 0.27)), { cream: 4, sky: 1 }, { size: z * 0.02 })
  const drink = at(disc(0, -0.163, 0.25, 0.25))
  slab(
    k,
    drink,
    { deep: 2, red: 1, gold: 0.8 },
    { size: z * 0.018, alt: { gold: 2, red: 1, deep: 1 } },
  )
  k.within(drink, () => {
    rim(k, at(disc(0, -0.163, 0.235, 0.25)), z * 0.012, { gold: 3, deep: 0.8 })
    const cream = at(
      Array.from({ length: 30 }, (_, i) => {
        const a = (i / 30) * TAU
        return [
          0.105 * sin(a) ** 3,
          -0.155 - 0.033 * (cos(a) * 0.9 - 0.33 * cos(2 * a) - 0.13 * cos(3 * a)),
        ]
      }),
    )
    slab(k, cream, { cream: 3, gold: 0.6 }, { size: z * 0.012 })
  })
  /* steam */
  for (const [u, tall, c] of [
    [-0.11, 0.24, "sky"],
    [0.0, 0.31, "cream"],
    [0.11, 0.22, "sky"],
  ])
    k.stroke(
      at([
        [u, -0.235],
        [u + 0.035, -0.235 - tall * 0.3],
        [u - 0.03, -0.235 - tall * 0.65],
        [u + 0.02, -0.235 - tall],
      ]),
      (t) => z * 0.026 * sin(PI * min(1, t * 0.86 + 0.12)),
      c,
      { dry: 0.35, vary: 0.14 },
    )
}

/* X algorithm. Forty likes on one side, one copied link on the other, and the link is as heavy. n hearts. */
export function balance(k) {
  const { W, H, wide } = k,
    M = min(W, H),
    n = count(k, 40, 5, 60),
    z = M * (wide ? 1.05 : 0.93),
    at = frame(W * 0.5, H * 0.52, z),
    tilt = 0.05
  k.cloth("ground")
  border(k, 20, M * 0.17)
  const pole = at([
    [-0.022, -0.36],
    [0.022, -0.36],
    [0.032, 0.34],
    [-0.032, 0.34],
  ])
  k.fill(at(disc(0.02, 0.4, 0.24, 0.24)), "deep", { alpha: 0.5 })
  slab(
    k,
    at([
      [-0.2, 0.4],
      [-0.16, 0.345],
      [0.16, 0.345],
      [0.2, 0.4],
    ]),
    "gold",
    { size: z * 0.02, alt: LIT },
  )
  slab(k, pole, "gold", { size: z * 0.014, dir: PI / 2, alt: LIT, vary: 0.2 })
  const arm = frame(...at([0, -0.33]), z, tilt),
    L = arm([-0.31, 0]),
    R = arm([0.31, 0])
  const pan = ([x, y], f) => {
    const foot = y + z * 0.37,
      w = z * 0.185
    for (const s of [-1, 0, 1])
      line(
        k,
        [
          [x, y],
          [x + s * w * 0.95, foot],
        ],
        z * 0.005,
        { gold: 2, cream: 1 },
      )
    k.fill(disc(x, foot, w, 0.2), { gold: 2, deep: 1.4 })
    f(x, foot, w)
    const bowl = [
      [x - w, foot],
      ...Array.from({ length: 19 }, (_, i) => [
        x - w + (i / 18) * 2 * w,
        foot + sin((i / 18) * PI) * w * 0.42,
      ]),
      [x + w, foot],
    ]
    slab(k, bowl, "gold", { size: z * 0.016, alt: LIT, vary: 0.2 })
    k.stroke(
      [
        [x - w, foot],
        [x, foot + w * 0.18],
        [x + w, foot],
      ],
      () => z * 0.013,
      LIT,
      { dry: 0, body: 1.5 },
    )
  }
  pan(L, (x, foot, w) => {
    const base = ceil((sqrt(8 * n + 1) - 1) / 2),
      R0 = min(w * 0.34, (w * 1.15) / base)
    let left = n,
      row = 0
    while (left > 0) {
      const wideRow = min(left, max(1, base - row))
      for (let i = 0; i < wideRow; i++)
        heart(
          k,
          x + (i - (wideRow - 1) / 2) * R0 * 1.6,
          foot - R0 * 0.35 - row * R0 * 1.35,
          R0,
          ["red", { red: 2, gold: 1 }, { red: 1, cream: 1.5 }, "red"][(i + row) % 4],
          k.between(-0.3, 0.3),
        )
      left -= wideRow
      row++
    }
  })
  pan(R, (x, foot, w) => {
    /* two rings of a chain */
    for (const [dx, dy, c] of [
      [-0.3, -0.42, "cream"],
      [0.3, -0.72, "sky"],
    ]) {
      const o = frame(x + dx * w, foot + dy * w, w, -0.46)(plate(-0.52, -0.27, 1.04, 0.54, 0.27, 9))
      rim(
        k,
        o.map(([a, b]) => [a + w * 0.03, b + w * 0.05]),
        w * 0.2,
        "deep",
        { alpha: 0.5 },
      )
      rim(k, o, w * 0.19, c, { vary: 0.2, body: 1.6 })
    }
    const o = frame(x - 0.3 * w, foot - 0.42 * w, w, -0.46)
    line(
      k,
      o([
        [0.1, 0.27],
        [0.25, 0.27],
        [0.43, 0.2],
        [0.52, 0.02],
      ]),
      w * 0.19,
      "cream",
      { vary: 0.2, body: 1.6 },
    )
  })
  slab(
    k,
    arm([
      [-0.33, -0.014],
      [0, -0.03],
      [0.33, -0.014],
      [0.33, 0.014],
      [0, 0.03],
      [-0.33, 0.014],
    ]),
    "gold",
    { size: z * 0.014, dir: tilt, alt: LIT },
  )
  for (const p of [L, R]) dot(k, ...p, z * 0.018, "red")
  dot(k, ...at([0, -0.33]), z * 0.045, "deep")
  dot(k, ...at([0, -0.33]), z * 0.032, "red")
  spark(k, ...at([0, -0.44]), z * 0.05, "cream")
}

/* AI code usage. Lines of a program, each in the color of who wrote it: a pencil or an agent. */
export function lines(k) {
  const { W, H, S, wide } = k,
    M = min(W, H),
    share = clamp(k.facts.share ?? 0.6),
    rows = 13,
    gap = H / (rows + 1)
  k.cloth({ deep: 2.4, ground: 1.6 }, { lean: 0 })
  slab(
    k,
    [
      [-4, -4],
      [W * 0.085, -4],
      [W * 0.085, H + 4],
      [-4, H + 4],
    ],
    { deep: 3, ground: 0.8 },
    { size: S * 0.03, dir: PI / 2 },
  )
  const INDENT = [0, 1, 1, 2, 2, 3, 2, 1, 0, 0, 1, 2, 1],
    AI = ["gold", { gold: 2, cream: 1 }, { red: 2, gold: 1.5 }, "gold"],
    HUMAN = ["cream", { cream: 2, sky: 1 }, "sky", "cream"],
    PLACE = [0, 8, 3, 11, 6, 1, 9, 4, 12, 7, 2, 10, 5],
    mine = (i) => PLACE[i] < rows * share
  let pen, tip
  for (let i = 0; i < rows; i++) {
    const y = gap * (i + 1),
      ai = mine(i)
    line(
      k,
      [
        [W * 0.03, y],
        [W * 0.055, y],
      ],
      gap * 0.14,
      { ground: 1, sky: 1 },
    )
    let x = W * (0.125 + INDENT[i] * 0.06),
      end = W * (wide ? k.between(0.55, 0.86) : k.between(0.56, 0.93))
    for (let j = 0; x < end; j++) {
      const len = W * k.between(0.05, 0.17)
      k.stroke(
        [
          [x, y],
          [x + len / 2, y + k.between(-1, 1) * gap * 0.03],
          [x + len, y],
        ],
        gap * 0.5,
        (ai ? AI : HUMAN)[(i + j) % 4],
        { vary: 0.17, dry: 0.15, thin: 0.75, body: 1.5 },
      )
      x += len + W * 0.022
    }
    if (ai && i > 1 && i < 6) tip = [x, y]
    if (!ai && i > 6 && i < 11) pen = [x, y]
  }
  if (tip) {
    const z = M * 0.36,
      [x, y] = [min(tip[0] + z * 0.36, W - z * 0.34), tip[1] + z * 0.5]
    k.fill(disc(x + z * 0.05, y, z * 0.34, 0.16), "deep", { alpha: 0.6 })
    robot(k, x, y, z, {
      colour: "gold",
      look: -1,
      hands: [
        [-0.5, -0.5],
        [0.4, -0.28],
      ],
    })
  }
  if (pen) {
    const at = frame(min(pen[0], W * 0.74), pen[1], M * 0.5, 0.72),
      o = at([
        [0.12, -0.055],
        [0.74, -0.055],
        [0.74, 0.055],
        [0.12, 0.055],
      ])
    shade(k, o, M * 0.012, M * 0.018, 0.6)
    slab(k, o, "red", { size: M * 0.016, dir: 0.72, alt: { red: 2, gold: 1 }, vary: 0.2 })
    slab(
      k,
      at([
        [0, 0],
        [0.13, -0.055],
        [0.13, 0.055],
      ]),
      { cream: 2, gold: 1.5 },
      { size: M * 0.014, dir: 0.72 },
    )
    k.fill(
      at([
        [0, 0],
        [0.045, -0.019],
        [0.045, 0.019],
      ]),
      "deep",
    )
    slab(
      k,
      at([
        [0.66, -0.057],
        [0.72, -0.057],
        [0.72, 0.057],
        [0.66, 0.057],
      ]),
      "gold",
      { size: M * 0.012 },
    )
    slab(k, at(plate(0.72, -0.055, 0.09, 0.11, 0.03)), { red: 1, cream: 1.6 }, { size: M * 0.014 })
  }
}

/* duyetbot. An agent at its desk, with the list, the letters and a lamp. */
export function assistant(k) {
  const { W, H, S, wide } = k,
    M = min(W, H),
    desk = H * 0.74,
    x = W * (wide ? 0.46 : 0.45)
  k.cloth("ground")
  /* a window, with the evening in it */
  const win = frame(W * (wide ? 0.78 : 0.76), H * 0.27, M * 0.42),
    pane = win(plate(-0.5, -0.5, 1, 1, 0.01))
  slab(k, pane, "sky", { size: M * 0.03 })
  k.within(pane, () => {
    ball(k, ...win([0.2, -0.05]), M * 0.06, ["gold", LIT, "cream"])
    slab(
      k,
      win([
        [-0.6, 0.25],
        [-0.2, 0.08],
        [0.1, 0.2],
        [0.6, 0.1],
        [0.6, 0.6],
        [-0.6, 0.6],
      ]),
      "leaf",
      { size: M * 0.02, dir: 0.2, alt: { leaf: 1, gold: 1 } },
    )
  })
  rim(k, pane, M * 0.026, "cream", { body: 1.4 })
  line(
    k,
    win([
      [0, -0.5],
      [0, 0.5],
    ]),
    M * 0.016,
    "cream",
  )
  line(
    k,
    win([
      [-0.5, 0],
      [0.5, 0],
    ]),
    M * 0.016,
    "cream",
  )
  const z = M * 0.72
  robot(k, x, desk + z * 0.24, z, {
    legs: false,
    look: 0.6,
    hands: [
      [-0.44, -0.27],
      [0.46, -0.3],
    ],
  })
  slab(
    k,
    [
      [-4, desk],
      [W + 4, desk],
      [W + 4, H + 4],
      [-4, H + 4],
    ],
    WOOD,
    { size: S * 0.03, alt: { gold: 3, cream: 1 }, vary: 0.22 },
  )
  line(
    k,
    [
      [0, desk + 2],
      [W, desk + 2],
    ],
    S * 0.01,
    { gold: 2, cream: 1.3 },
  )
  /* the list: done, done, and the next one */
  const at = frame(x - M * 0.3, H * 0.87, M * 0.34, -0.1),
    sheet = at(plate(-0.42, -0.36, 0.84, 0.74, 0.01))
  shade(k, sheet, M * 0.008, M * 0.012, 0.5)
  slab(k, sheet, "cream", { size: M * 0.022, dir: -0.1, vary: 0.07 })
  for (let i = 0; i < 3; i++) {
    const y = -0.2 + i * 0.2
    rim(k, at(plate(-0.33, y - 0.055, 0.11, 0.11, 0.01)), M * 0.006, "deep")
    if (i < 2)
      k.stroke(
        at([
          [-0.33, y - 0.01],
          [-0.285, y + 0.04],
          [-0.18, y - 0.1],
        ]),
        () => M * 0.011,
        "red",
        { raw: true, dry: 0, body: 1.6 },
      )
    writing(k, at, [[-0.15, y, 0.5]], 0.05, "deep", M * 0.34)
  }
  /* letters, a cup and the lamp */
  const l = frame(x + M * 0.24, H * 0.89, M * 0.27, 0.12),
    env = l(plate(-0.5, -0.3, 1, 0.62, 0.02))
  shade(k, env, M * 0.008, M * 0.012, 0.5)
  slab(k, env, "sky", { size: M * 0.022, dir: 0.12 })
  line(
    k,
    l([
      [-0.48, -0.28],
      [0, 0.08],
      [0.48, -0.28],
    ]),
    M * 0.008,
    "deep",
  )
  dot(k, ...l([0, 0.07]), M * 0.02, "red")
  const c = frame(W * 0.9, desk + M * 0.06, M * 0.16)
  rim(k, c(disc(0.35, -0.22, 0.16)), M * 0.014, "red")
  slab(
    k,
    c([
      [-0.33, -0.45],
      [0.33, -0.45],
      [0.27, 0.05],
      [-0.27, 0.05],
    ]),
    "red",
    { size: M * 0.016, dir: PI / 2 },
  )
  k.fill(c(disc(0, -0.45, 0.33, 0.25)), { deep: 2, red: 0.6 })
  const b = frame(W * (wide ? 0.25 : 0.2), H * 0.17, M)
  bubble(k, b, wide ? 0.34 : 0.31, 0.18, "gold", { tail: 1, s: M, inside: "spark" })
}

/* LLM timeline. One string of lanterns: each is a release, hung in the order they came, and the last ones are the brightest. n lanterns. */
export function lanterns(k) {
  const { W, H, S, wide } = k,
    M = min(W, H),
    n = count(k, wide ? 11 : 8, 4, 20)
  k.cloth((_, y) => ({ deep: max(0.05, 1 - y * 1.1), ground: 1.3, sky: max(0.01, y * 0.5 - 0.2) }))
  stars(k, 70, H * 0.7)
  const level = H * 0.8
  slab(
    k,
    [
      [-4, level],
      [W + 4, level],
      [W + 4, H + 4],
      [-4, H + 4],
    ],
    { ground: 1, deep: 1.5 },
    { size: S * 0.016, alt: { ground: 2, sky: 0.7 }, often: 0.3 },
  )
  /* the string comes from far away and passes overhead */
  const at = (t) => {
      const u = t ** 1.45
      return [W * (0.07 + 0.86 * u), H * (0.6 - 0.5 * t ** 1.1) + M * 0.1 * sin(t * PI) ** 2]
    },
    PAINT = ["red", "gold", "cream", { red: 1, gold: 1 }, "sky", { leaf: 1, gold: 1.5 }]
  const path = Array.from({ length: 80 }, (_, i) => at(i / 72))
  k.stroke(path, (t) => S * (0.002 + 0.006 * t), { gold: 2, deep: 1 }, { dry: 0 })
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n,
      [x, y] = at(t),
      R = min(M * (0.02 + 0.1 * t ** 1.4), (W / n) * (0.15 + 0.62 * t)),
      cy = y + R * 1.45,
      c = PAINT[i % PAINT.length]
    for (let j = 0; j < 4; j++)
      k.fill(disc(x, cy, R * (2.1 - j * 0.28)), c === "sky" ? "sky" : "gold", {
        alpha: 0.06 + t * 0.06,
      })
    line(
      k,
      [
        [x, y],
        [x, cy],
      ],
      R * 0.07,
      "deep",
    )
    /* its light on the water */
    for (let j = 0; j < 7; j++) {
      const v = level + (H - level) * ((j + 0.6) / 7) * (0.4 + 0.6 * t),
        w = R * k.between(0.3, 0.95)
      k.stroke(
        [
          [x - w, v],
          [x, v + 1],
          [x + w, v],
        ],
        M * 0.009,
        c,
        { dry: 0.5, alpha: 0.8 },
      )
    }
    const o = disc(x, cy, R, 1.08)
    slab(k, o, c, { size: R * 0.24, dir: PI / 2, vary: 0.15 })
    k.within(o, () => {
      for (const s of [-0.62, -0.22, 0.22, 0.62])
        k.stroke(
          [
            [x + s * R * 0.35, cy - R * 1.1],
            [x + s * R * 1.25, cy],
            [x + s * R * 0.35, cy + R * 1.1],
          ],
          R * 0.05,
          "deep",
          { alpha: 0.55, dry: 0 },
        )
      k.fill(disc(x - R * 0.1, cy + R * 0.1, R * 0.5), "cream", { alpha: 0.35 })
    })
    for (const s of [-1, 1])
      slab(
        k,
        plate(x - R * 0.42, cy + s * R * 1.05 - R * 0.1, R * 0.84, R * 0.2, R * 0.05),
        "deep",
        { size: R * 0.1 },
      )
    for (let j = -1; j <= 1; j++)
      line(
        k,
        [
          [x + j * R * 0.16, cy + R * 1.15],
          [x + j * R * 0.2, cy + R * 1.6],
        ],
        R * 0.07,
        "red",
      )
  }
  walker(k, W * 0.1, level + S * 0.012, S * 0.055)
}
