/* Painted views: a wide place and something small in it. Each stands for one idea (MEANING in meaning.js). */

import { disc } from "./brush.js"
import { abs, clamp, cos, floor, max, min, PI, round, sin, sqrt, TAU } from "./core.js"

const count = (k, own, least, most) => clamp(round(k.facts.n ?? own), least, most)

/* a cloud: round heaps on a flat foot, shade first and light last, every stroke bent round its heap */
export function cloud(k, u, v, size) {
  const heaps = []
  for (let i = 0; i < 9; i++) {
    const t = (i + k.between(0.2, 0.8)) / 9,
      high = sin(PI * t) ** 0.9
    heaps.push([u + (t - 0.5) * size * 2.1, v - size * 0.1, size * (0.13 + 0.16 * high)])
    if (high > 0.55)
      heaps.push([
        u + (t - 0.5) * size * 1.5,
        v - size * k.between(0.28, 0.42),
        size * k.between(0.2, 0.28),
      ])
    if (high > 0.85)
      heaps.push([
        u + (t - 0.5) * size * 1.2,
        v - size * k.between(0.5, 0.66),
        size * k.between(0.17, 0.25),
      ])
  }
  heaps.sort((a, b) => a[1] - b[1])
  const foot = v + size * 0.04,
    sheet = [
      [u - size * 1.6, v - size * 1.4],
      [u + size * 1.6, v - size * 1.4],
      [u + size * 1.6, foot],
      [u - size * 1.6, foot],
    ]
  k.within(sheet, () => {
    for (const [x, y, R] of heaps) {
      k.fill(disc(x, y, R), { sky: 1, cream: 2 })
      const many = 64
      for (let i = 0; i < many; i++) {
        const q = R * sqrt(1 - i / many) * 0.97,
          a = k.r() * TAU,
          lit = cos(a + 0.35 + 2.1) * (q / R) * 0.8 + 0.28 + k.between(-0.16, 0.16)
        k.stroke(
          [0, 0.3, 0.6].map((d) => [x + cos(a + d) * q, y + sin(a + d) * q]),
          R * 0.2,
          lit > 0.1 ? "cream" : lit > -0.25 ? { cream: 3, sky: 1 } : { sky: 2, cream: 1.6 },
          { dry: 0.3, vary: 0.05, body: 1 },
        )
      }
    }
  })
  /* the foot runs out into the sky */
  for (let i = 0; i < 16; i++) {
    const x = u + k.between(-1.15, 0.95) * size
    k.stroke(
      [
        [x, foot + k.between(-0.05, 0.03) * size],
        [x + size * 0.15, foot],
        [x + size * k.between(0.25, 0.45), foot + size * 0.01],
      ],
      size * 0.05,
      k.r() < 0.5 ? { cream: 2, sky: 1 } : { sky: 2, cream: 1 },
      { dry: 0.8 },
    )
  }
}

/* somebody, seen from far away, in a coat and a wide hat */
export function walker(k, x, y, size) {
  k.stroke(
    [
      [x - size * 0.06, y],
      [x - size * 0.04, y - size * 0.3],
    ],
    size * 0.09,
    "deep",
    { dry: 0 },
  )
  k.stroke(
    [
      [x + size * 0.1, y],
      [x + size * 0.03, y - size * 0.3],
    ],
    size * 0.09,
    "deep",
    { dry: 0 },
  )
  k.fill(
    [
      [x - size * 0.2, y - size * 0.18],
      [x + size * 0.19, y - size * 0.22],
      [x + size * 0.07, y - size * 0.76],
      [x - size * 0.07, y - size * 0.76],
    ],
    "red",
    { vary: 0.12 },
  )
  k.dab(x, y - size * 0.8, size * 0.075, "deep")
  k.fill(
    [
      [x - size * 0.22, y - size * 0.79],
      [x + size * 0.22, y - size * 0.79],
      [x, y - size * 1.0],
    ],
    { gold: 2, cream: 1 },
  )
  k.stroke(
    [
      [x - size * 0.22, y - size * 0.785],
      [x + size * 0.22, y - size * 0.785],
    ],
    size * 0.045,
    "deep",
    { dry: 0 },
  )
}

const sky = (k, foot, from, to) =>
  k.cloth(
    (_, y) => {
      const t = clamp((y * k.H) / foot + k.between(-0.12, 0.12))
      return { [from]: max(0.01, 1 - t), [to]: max(0.01, t * 0.75) }
    },
    { foot, size: k.S * 0.05, lean: -0.03 },
  )

/* Steps cut into a hill, each holding its own water, and all fed from the one above: a pipeline. n steps. */
export function terraces(k) {
  const { W, H, S } = k,
    n = count(k, 11, 4, 22),
    top = H * 0.36
  sky(k, H * 0.45, "ground", "sky")
  cloud(k, W * k.between(0.62, 0.8), H * 0.26, S * 0.17)
  /* far hills */
  for (const [base, tall, c, key] of [
    [0.33, 0.13, { ground: 2, sky: 1 }, 3],
    [0.39, 0.1, { leaf: 1, ground: 1.2 }, 9],
  ]) {
    const y = (x) => H * base - H * tall * (0.5 + 0.8 * k.n((x / S) * 1.5, key + k.seed * 0.1))
    const line = Array.from({ length: 61 }, (_, i) => [(i / 60) * W, y((i / 60) * W)])
    k.fill([...line, [W, H * 0.6], [0, H * 0.6]], c)
    k.within([...line, [W, H * 0.6], [0, H * 0.6]], () => {
      for (let i = 0; i < 150; i++) {
        const x = k.r() * W,
          v = y(x) + k.r() * H * 0.16,
          d = k.n((x / S) * 4, key) > 0 ? 1 : -1
        k.stroke(
          [
            [x, v],
            [x + d * S * 0.03, v + S * 0.03],
            [x + d * S * 0.07, v + S * 0.05],
          ],
          S * 0.017,
          k.r() < 0.3 ? { ...c, deep: 1 } : c,
          { vary: 0.14 },
        )
      }
    })
  }
  /* the height of step i, 0 to n: every step takes a share of the hill that is never nothing, so no two banks meet */
  const share = (i, x) =>
      0.5 + (i / n) * 1.3 + 1.5 * k.n((x / S) * 1.5 + i * 0.1, i * 0.27 + k.seed) * (0.45 + i / n),
    line = (i) => (x) => {
      let sum = 0,
        all = 0
      for (let j = 0; j < n; j++) {
        const q = max(0.46, share(j, x))
        all += q
        if (j < i) sum += q
      }
      const t = sum / all,
        roll = S * 0.13 * k.n((x / S) * 1.25 + 3, k.seed + t * 0.5) * (0.3 + t)
      return top + roll + (H * 1.05 - top) * t ** 1.12 - (x / W - 0.5) * H * 0.14 * (1 - t)
    },
    COLORS = [
      "gold",
      { gold: 2, leaf: 1 },
      "sky",
      "leaf",
      { gold: 3, cream: 1 },
      { leaf: 2, gold: 1 },
      { sky: 2, cream: 1 },
    ]
  let last = 0
  for (let i = 0; i <= n; i++) {
    const [a, b] = [line(i), line(i + 1)],
      steps = 90,
      xs = Array.from({ length: steps + 1 }, (_, j) => -4 + ((W + 8) * j) / steps),
      shape = [...xs.map((x) => [x, a(x)]), [W + 4, H + 4], [-4, H + 4]],
      deepBy = S * (0.008 + 0.022 * (i / n))
    let c = floor(k.r() * COLORS.length)
    if (c === last) c = (c + 1) % COLORS.length
    last = c
    const color = COLORS[c],
      water = c === 2 || c === 6
    k.fill(shape, color)
    k.within(shape, () => {
      const thick = S * (0.007 + 0.016 * (i / n)),
        rows = max(3, floor((S * (0.05 + 0.1 * (i / n))) / (thick * 0.6)))
      for (let q = 0; q < rows; q++)
        for (let x = -k.r() * S * 0.1; x < W; ) {
          const len = S * k.between(0.05, 0.16),
            t = q / rows,
            at = (u) => a(u) + (b(u) - a(u)) * t * 1.05 + deepBy * 0.5
          if (water)
            k.stroke(
              [x, x + len / 2, x + len].map((u) => [u, at(u)]),
              thick,
              k.r() < 0.16 ? "cream" : color,
              { dry: 0.5, vary: 0.1 },
            )
          else
            for (let u = x; u < x + len; u += thick * 1.1) {
              const v = at(u)
              k.stroke(
                [
                  [u, v + thick * 1.3],
                  [u + thick * 0.2, v],
                  [u + thick * 0.55, v - thick * 1.1],
                ],
                thick * 0.62,
                k.r() < 0.12 ? "cream" : color,
                { vary: 0.26, thin: 0.25 },
              )
            }
          x += len
        }
    })
    /* the bank: its shadow on the step below, and light along the top */
    const edge = (off) => xs.filter((_, j) => j % 2 === 0).map((x) => [x, a(x) + off])
    k.stroke(edge(-deepBy * 0.22), deepBy * 0.78, { deep: 2, leaf: 1.2 }, { dry: 0, vary: 0.14 })
    k.stroke(
      edge(deepBy * 0.26),
      max(1.6, deepBy * 0.3),
      { gold: 1, cream: 1 },
      { dry: 0.1, vary: 0.2, body: 1.8 },
    )
  }
  const on = max(2, round(n * 0.52)),
    x = W * k.between(0.24, 0.42)
  walker(k, x, line(on)(x) - S * 0.004, S * 0.085)
}

/* One tree on a field the wind runs over: what stands still while everything else moves. */
export function harvest(k) {
  const { W, H, S } = k,
    ridge = (x) =>
      H * (0.56 - 0.13 * sin((x / W) * PI * 0.9 + 0.35)) + S * 0.02 * k.n((x / S) * 1.3, k.seed)
  sky(k, H * 0.62, "ground", "sky")
  cloud(k, W * k.between(0.26, 0.38), H * 0.37, S * 0.27)
  const line = Array.from({ length: 61 }, (_, i) => [(i / 60) * W, ridge((i / 60) * W)])
  /* behind: a blue hill */
  const far = line.map(([x], i) => [x, H * 0.52 - S * 0.06 * (0.6 + k.n(i * 0.07, 50 + k.seed))])
  k.fill([...far, [W, H], [0, H]], { ground: 2, leaf: 1, sky: 0.6 }, { vary: 0.1 })
  const hill = [...line, [W, H + 4], [0, H + 4]]
  k.fill(hill, { gold: 3, deep: 0.5 })
  const treeX = W * k.between(0.66, 0.76)
  k.within(
    hill.map(([x, y]) => [x, y - S * 0.012]),
    () => {
      const strokes = 7600
      for (let i = 0; i < strokes; i++) {
        const t = (i / strokes) ** 1.15,
          x = k.between(-0.05, 1) * W,
          y = ridge(clamp(x, 0, W)) + (H * 1.05 - ridge(clamp(x, 0, W))) * t,
          near = 0.25 + t * 1.15,
          gust = k.n((x / S) * 2.6 + t * 2, t * 5 + k.seed * 0.3),
          a = -1.2 + gust * 0.9,
          L = S * 0.05 * near,
          q = gust + k.between(-0.35, 0.35)
        k.stroke(
          [
            [x, y],
            [x + cos(a) * L * 0.5, y + sin(a) * L * 0.55],
            [x + cos(a + 0.5) * L * 0.95, y + sin(a + 0.28) * L * 0.95],
          ],
          S * 0.0075 * near,
          q > 0.42
            ? { cream: 2, gold: 1 }
            : q > -0.12
              ? "gold"
              : q > -0.42
                ? { gold: 3, red: 0.7, deep: 0.5 }
                : { gold: 1, deep: 1 },
          { vary: 0.2, thin: 0.25, dry: 0.3, body: 1.2 },
        )
      }
      /* poppies, thicker where it is near */
      for (let i = 0; i < 230; i++) {
        const x = k.r() * W,
          t = k.r() ** 0.6
        if (k.n((x / S) * 2.2 + 70, t * 2.4) < 0.08) continue
        const y = ridge(x) + (H - ridge(x)) * t,
          R = S * 0.0105 * (0.3 + t)
        for (let j = 0; j < 3; j++)
          k.dab(
            x + k.between(-0.7, 0.7) * R,
            y + k.between(-0.4, 0.4) * R,
            R * 0.8,
            j ? "red" : { red: 2, deep: 1 },
            { body: 1.5 },
          )
      }
    },
  )
  /* the tree, its crown leaning with the wind */
  const ty = ridge(treeX) + S * 0.006,
    tall = S * 0.2
  k.stroke(
    [
      [treeX - S * 0.004, ty],
      [treeX, ty - tall * 0.4],
      [treeX + S * 0.012, ty - tall * 0.75],
    ],
    (t) => S * 0.013 * (1.5 - t),
    "deep",
    { dry: 0 },
  )
  for (const [off, c, many] of [
    [0, "deep", 150],
    [-0.07, { leaf: 3, deep: 1 }, 110],
    [-0.16, { leaf: 2, gold: 1.3 }, 50],
  ])
    for (let i = 0; i < many; i++) {
      const a = k.r() * TAU,
        q = sqrt(k.r()),
        x = treeX + S * 0.012 + cos(a) * q * tall * 0.52 + off * tall * 0.9,
        y = ty - tall * 0.82 + sin(a) * q * tall * 0.36 * (1 - 0.25 * cos(a)) + off * tall * 0.8
      k.stroke(
        [
          [x, y],
          [x + S * 0.011, y - S * 0.004],
          [x + S * 0.022, y - S * 0.001],
        ],
        S * 0.012,
        c,
        { vary: 0.2, body: 1.3 },
      )
    }
  const wx = treeX - W * k.between(0.17, 0.24)
  walker(k, wx, ridge(wx) + S * 0.05, S * 0.06)
}

/* One small boat and a whole sea of light to steer by. */
export function crossing(k) {
  const { W, H, S, wide } = k,
    level = H * (wide ? 0.42 : 0.38),
    mx = W * k.between(0.56, 0.7),
    R = S * 0.115,
    my = level - R * 1.05
  k.cloth("ground", { foot: level })
  /* level strokes that take the light of the moon as they come near it */
  for (let y = 0; y < level + S * 0.01; y += S * 0.011)
    for (let x = -k.r() * S * 0.1; x < W; ) {
      const len = S * k.between(0.07, 0.19),
        far = Math.hypot((x + len / 2 - mx) * 0.62, y - my) / R + k.between(-0.35, 0.35)
      k.stroke(
        [
          [x, y],
          [x + len / 2, y + k.between(-1, 1) * S * 0.004],
          [x + len, y],
        ],
        S * 0.019,
        far < 1.25
          ? { cream: 1, sky: 2 }
          : far < 1.9
            ? "sky"
            : far < 2.9
              ? { sky: 1, ground: 1.3 }
              : far < 4.3
                ? { sky: 0.4, ground: 2 }
                : far < 5.6
                  ? "ground"
                  : { ground: 3, deep: 1 },
        { vary: 0.09, dry: 0.5, body: 0.9 },
      )
      x += len * 0.8
    }
  k.fill(disc(mx, my, R), { cream: 2, gold: 1 })
  k.within(disc(mx, my, R), () => {
    for (let i = 0; i < 130; i++) {
      const a = k.r() * TAU,
        q = R * sqrt(k.r())
      k.stroke(
        [0, 0.35, 0.7].map((d) => [mx + cos(a + d) * q, my + sin(a + d) * q]),
        R * 0.13,
        cos(a + 2.25) * q > -R * 0.1 ? "cream" : { cream: 2, gold: 1.2 },
        { vary: 0.1, body: 1.3 },
      )
    }
  })
  /* the sea, from the horizon to the eye */
  k.fill(
    [
      [0, level],
      [W, level],
      [W, H],
      [0, H],
    ],
    { ground: 2, deep: 1 },
  )
  const rows = 64
  for (let j = 0; j < rows; j++) {
    const t = (j / rows) ** 1.5,
      y = level + (H * 1.02 - level) * t,
      near = 0.2 + t * 1.5
    for (let x = -k.r() * S * 0.1; x < W; ) {
      const len = S * near * k.between(0.05, 0.13),
        mid = x + len / 2,
        beam = abs(mid - mx) / (S * (0.055 + t * 0.2)),
        lit = beam + k.between(-0.55, 0.9),
        wave = k.n(((mid / S) * 3) / near, j * 0.35),
        c =
          lit < 0.55
            ? "gold"
            : lit < 0.95
              ? { gold: 1, cream: 1.3 }
              : wave > 0.28
                ? "sky"
                : wave > -0.05
                  ? { ground: 3, sky: 0.8 }
                  : wave > -0.35
                    ? "ground"
                    : { ground: 1, deep: 1 },
        up = S * 0.007 * near * (1 + wave)
      k.stroke(
        [
          [x, y],
          [mid, y - up],
          [x + len, y],
        ],
        S * 0.0125 * near,
        c,
        { vary: 0.16, dry: 0.5, body: 1.2, thin: 0.25 },
      )
      x += len * 0.82
    }
  }
  /* the boat */
  const bx = mx - S * k.between(0.27, 0.34),
    by = level + (H - level) * 0.24,
    z = S * 0.085
  k.stroke(
    [
      [bx - z * 0.5, by + z * 0.13],
      [bx, by + z * 0.17],
      [bx + z * 0.55, by + z * 0.12],
    ],
    z * 0.1,
    { deep: 2, ground: 1 },
    { dry: 0.5 },
  )
  k.fill(
    [
      [bx - z * 0.52, by - z * 0.07],
      [bx + z * 0.58, by - z * 0.1],
      [bx + z * 0.36, by + z * 0.12],
      [bx - z * 0.34, by + z * 0.12],
    ],
    "deep",
  )
  k.stroke(
    [
      [bx, by],
      [bx + z * 0.02, by - z * 1.22],
    ],
    z * 0.04,
    "deep",
    { dry: 0 },
  )
  const sail = [
    [bx + z * 0.06, by - z * 1.18],
    [bx + z * 0.38, by - z * 0.66],
    [bx + z * 0.52, by - z * 0.2],
    [bx + z * 0.06, by - z * 0.18],
  ]
  k.fill(sail, "red")
  k.within(sail, () => {
    for (let i = 0; i < 9; i++)
      k.stroke(
        [
          [bx + z * 0.06, by - z * (1.15 - i * 0.11)],
          [bx + z * 0.55, by - z * (0.95 - i * 0.11)],
        ],
        z * 0.11,
        i % 4 === 3 ? { red: 2, gold: 1 } : "red",
        { vary: 0.22 },
      )
  })
  k.fill(
    [
      [bx - z * 0.05, by - z * 1.05],
      [bx - z * 0.05, by - z * 0.18],
      [bx - z * 0.38, by - z * 0.18],
    ],
    { red: 2, gold: 1.4 },
    { vary: 0.14 },
  )
}
