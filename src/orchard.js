/* Painted patterns: things that grow or flow over the whole picture. Each stands for one idea (MEANING in meaning.js) and
   `facts.n` changes something you can count. */

import { curve, disc } from "./brush.js"
import {
  abs,
  atan2,
  clamp,
  cos,
  floor,
  hypot,
  max,
  min,
  PI,
  round,
  sin,
  sqrt,
  TAU,
} from "./core.js"

const count = (k, own, least, most) => clamp(round(k.facts.n ?? own), least, most)
const polar = (u, v, r, a) => [u + cos(a) * r, v + sin(a) * r]
const LIGHT = -2.25
const part = (c) => (typeof c === "string" ? { [c]: 1 } : c)
/* blend("gold", 2, { red: 1 }, 1): paints and mixes in parts, as one mix */
const blend = (...list) => {
  const out = {}
  for (let i = 0; i < list.length; i += 2) {
    const c = part(list[i])
    const sum = Object.values(c).reduce((a, b) => a + b, 0)
    for (const q in c) out[q] = (out[q] ?? 0) + (c[q] / sum) * list[i + 1]
  }
  return out
}

/* a leaf from its stalk: one half in the shade and one in the light, brushed from the rib outward */
export function leaf(k, u, v, angle, long, wide, [dark, lit, rib]) {
  const bow = k.between(-0.16, 0.16),
    at = (t, d) => {
      const a = angle + bow * (t - 0.5) * 2,
        x = t * long,
        y = d * wide * sin(PI * t ** 0.8) ** 0.85 + bow * long * 0.5 * t * (t - 1)
      return [u + cos(a) * x - sin(a) * y, v + sin(a) * x + cos(a) * y]
    },
    side = (s) => [
      ...Array.from({ length: 19 }, (_, i) => at(i / 18, 0)),
      ...Array.from({ length: 19 }, (_, i) => at(1 - i / 18, s)),
    ],
    lightSide = cos(angle + PI / 2 - LIGHT) > 0 ? 1 : -1
  for (const s of [-1, 1]) {
    const c = s === lightSide ? lit : dark,
      outline = side(s * 0.5),
      steps = max(7, floor(long / (k.S * 0.0115)))
    k.fill(outline, c)
    k.within(outline, () => {
      for (let i = -2; i < steps; i++) {
        const t = clamp((i + k.r() * 0.5) / steps, 0, 0.97)
        k.stroke(
          [at(t, 0), at(min(1, t + 0.1), s * 0.26), at(min(1, t + 0.24), s * 0.56)],
          (long / steps) * 1.25,
          c,
          { vary: 0.3, dry: 0.3, body: 1.1 },
        )
      }
      for (let i = 1; i < 7; i++) {
        const t = i / 8
        k.stroke(
          [at(t, 0), at(t + 0.07, s * 0.24), at(min(1, t + 0.19), s * 0.5)],
          k.S * 0.0028,
          rib,
          {
            alpha: 0.75,
          },
        )
      }
    })
  }
  k.stroke(
    Array.from({ length: 8 }, (_, i) => at((i / 7) * 0.98, 0)),
    (t) => k.S * 0.0062 * (1.25 - t),
    rib,
    {
      dry: 0.1,
      body: 1.4,
    },
  )
}

/* a ball of fruit: strokes run from pole to pole and change colour with the light */
export function fruit(
  k,
  u,
  v,
  R,
  [shade, body, glow],
  { tilt = k.between(-0.5, 0.5), squash = 1 } = {},
) {
  const c = cos(tilt),
    s = sin(tilt),
    at = (lat, lon) => {
      const x = cos(lat) * sin(lon) * R,
        y = sin(lat) * R * squash
      return [u + x * c - y * s, v + x * s + y * c]
    },
    tone = (lat, lon) => {
      const [x, y] = at(lat, lon),
        a = (x - u) / R,
        b = (y - v) / R,
        z = sqrt(max(0, 1 - a * a - b * b))
      return a * cos(LIGHT) * 0.72 + b * sin(LIGHT) * 0.72 + z * 0.62
    }
  k.fill(disc(u, v, R, 1), shade)
  k.within(disc(u, v, R, 1), () => {
    const rows = max(90, floor((R / k.S) * 1500))
    for (let i = 0; i < rows; i++) {
      const lon = k.between(-1.5, 1.5),
        lat = k.between(-1.45, 1.2),
        t = tone(lat + 0.15, lon) + k.between(-0.13, 0.13),
        color =
          t < 0.05
            ? blend(shade, 3, "deep", 1.6)
            : t < 0.34
              ? blend(shade, 1, body, 0.6)
              : t < 0.72
                ? body
                : t < 0.93
                  ? blend(body, 1, glow, 0.9)
                  : blend(glow, 3, "cream", 0.8)
      k.stroke([at(lat, lon), at(lat + 0.2, lon), at(lat + 0.42, lon)], R * 0.085, color, {
        vary: 0.15,
        dry: 0.35,
      })
    }
    for (let i = 0; i < 26; i++) {
      const lat = k.between(-1.1, 1.1),
        lon = k.between(-1.1, 1.1)
      if (tone(lat, lon) > 0.3) k.dab(...at(lat, lon), R * 0.016, "cream", { alpha: 0.75 })
    }
  })
  /* the eye of the fruit and its star of leaves */
  const top = at(-1.22, 0)
  for (let i = 0; i < 5; i++) {
    const a = tilt + (i * TAU) / 5
    k.stroke(
      [top, polar(...top, R * 0.13, a), polar(...top, R * 0.24, a + 0.25)],
      R * 0.085,
      "deep",
      { thin: 0.2 },
    )
  }
}

/* a fruit cut across: rind, pith, and rooms of juice round one centre */
export function cut(k, u, v, R, [rind, flesh], rooms = 9) {
  const turn = k.r() * TAU
  k.fill(disc(u, v, R), rind)
  k.fill(disc(u, v, R * 0.92), "cream")
  for (let i = 0; i < 46; i++) {
    const a = (i * TAU) / 46
    k.stroke(
      [polar(u, v, R * 0.965, a), polar(u, v, R * 0.965, a + 0.1), polar(u, v, R * 0.965, a + 0.2)],
      R * 0.07,
      rind,
      { vary: 0.22 },
    )
  }
  for (let i = 0; i < rooms; i++) {
    const a = turn + ((i + 0.5) * TAU) / rooms,
      half = PI / rooms - 0.045,
      outline = [
        polar(u, v, R * 0.1, a),
        ...Array.from({ length: 9 }, (_, j) => {
          const t = j / 4 - 1
          return polar(u, v, R * (0.83 - 0.05 * t ** 4), a + half * t * 0.93)
        }),
      ]
    k.fill(outline, flesh)
    k.within(outline, () => {
      for (let j = 0; j < 26; j++) {
        const b = a + half * k.between(-1, 1),
          from = k.between(0.1, 0.7),
          c = k.r()
        k.stroke(
          [
            polar(u, v, R * from, b),
            polar(u, v, R * (from + 0.1), b),
            polar(u, v, R * (from + 0.2), b),
          ],
          (t) => R * 0.05 * (0.35 + t),
          c < 0.55
            ? flesh
            : c < 0.8
              ? blend(flesh, 1, "gold", 1)
              : c < 0.92
                ? blend(flesh, 2, "deep", 1)
                : blend(flesh, 1, "cream", 1),
          { vary: 0.2 },
        )
      }
    })
  }
  k.dab(u, v, R * 0.06, "gold")
}

export function blossom(k, u, v, R, petals = 5, paint = "cream") {
  const turn = k.r() * TAU
  for (let i = 0; i < petals; i++) {
    const a = turn + (i * TAU) / petals
    for (let j = 0; j < 9; j++) {
      const b = a + k.between(-0.42, 0.42),
        far = R * (1 - abs(b - a) * 0.55) * k.between(0.88, 1.04)
      k.stroke(
        [
          polar(u, v, R * 0.1, a + (b - a) * 0.3),
          polar(u, v, far * 0.6, b),
          polar(u, v, far, a + (b - a) * 0.8),
        ],
        (t) => R * 0.2 * (0.45 + 0.75 * sin(PI * min(1, t * 0.85 + 0.1))),
        j < 2 ? blend(paint, 2, "sky", 1) : paint,
        { vary: 0.12, dry: 0.15, body: 1.3 },
      )
    }
  }
  for (let i = 0; i < 9; i++) {
    const a = k.r() * TAU,
      q = polar(u, v, R * k.between(0.2, 0.36), a)
    k.stroke([[u, v], q], R * 0.035, "gold")
    k.dab(...q, R * 0.05, i % 3 ? "gold" : "red")
  }
  k.dab(u, v, R * 0.1, "red")
}

/* One branch feeds every fruit on it. n fruits; one of them is cut open. */
export function orchard(k) {
  const { W, H, S, wide } = k,
    n = count(k, 5, 1, 12)
  k.cloth("ground")
  const spine = wide
      ? [
          [-0.06, 0.86],
          [0.18, 0.7],
          [0.4, 0.66],
          [0.6, 0.44],
          [0.82, 0.36],
          [1.08, 0.1],
        ]
      : [
          [0.1, 1.06],
          [0.3, 0.82],
          [0.34, 0.6],
          [0.6, 0.44],
          [0.62, 0.22],
          [0.94, -0.06],
        ],
    main = curve(
      spine.map(([x, y]) => [x * W, (y + k.between(-0.03, 0.03)) * H]),
      8,
    ),
    along = (t) => main[floor(clamp(t, 0, 0.995) * (main.length - 1))],
    way = (t) => {
      const [a, b] = [along(t - 0.02), along(t + 0.02)]
      return atan2(b[1] - a[1], b[0] - a[0])
    },
    size = S * clamp(0.3 / sqrt(n), 0.085, 0.16),
    fruits = [],
    cutAt = floor(k.r() * n)
  /* fruit takes turns on both sides of the branch, clear of the one before */
  for (let i = 0; i < n; i++) {
    let best,
      most = -1e9
    for (let j = 0; j < 90; j++) {
      const t = k.between(0.05, 0.96),
        side = j % 2 ? 1 : -1,
        R = size * k.between(0.86, 1.16),
        [u, v] = along(t),
        a = way(t) + (side * PI) / 2 + k.between(-0.5, 0.5),
        [x, y] = polar(u, v, R * k.between(1.35, 2.3), a),
        gap = min(...fruits.map((f) => hypot(f.x - x, f.y - y) - f.R - R), S * 0.3),
        edge = min(x - R * 0.35, W - R * 0.35 - x, y - R * 0.35, H - R * 0.35 - y),
        clear = min(...main.map((m) => hypot(m[0] - x, m[1] - y))) - R * 1.08,
        good = gap + min(0, edge) * 4 + min(0, clear) * 3
      if (good > most) {
        most = good
        best = { x, y, R, u, v, a, t }
      }
    }
    fruits.push(best)
  }
  const sprig = (t, side, long) => {
    const [u, v] = along(t),
      a = way(t) + side * k.between(0.65, 1.15)
    return { u, v, a, long }
  }
  const leaves = []
  for (let i = 0; i < 28; i++)
    leaves.push(sprig(0.01 + i * 0.0362, i % 2 ? 1 : -1, S * k.between(0.17, 0.3)))
  /* a few come in from the edge, so the branch is part of a whole tree */
  for (let i = 0; i < 7; i++) {
    const top = i % 2 === 0
    leaves.push({
      u: W * k.between(0.02, 0.98),
      v: top ? -S * 0.05 : H + S * 0.05,
      a: (top ? 1 : -1) * PI * 0.5 + k.between(-0.7, 0.7),
      long: S * k.between(0.2, 0.28),
    })
  }
  const TONES = [
    ["deep", "leaf", "gold"],
    ["leaf", { gold: 3, cream: 1 }, "cream"],
    ["deep", "leaf", "gold"],
    [{ gold: 2, deep: 1 }, "gold", "deep"],
    [{ ground: 1, deep: 1 }, "sky", "gold"],
  ]
  for (const q of leaves) {
    const tip = polar(q.u, q.v, S * 0.03, q.a)
    k.stroke([[q.u, q.v], tip], S * 0.009, { gold: 2, deep: 1 })
    leaf(k, ...tip, q.a, q.long, q.long * k.between(0.36, 0.48), k.pick(TONES))
  }
  const wood = (p, w) => {
    k.stroke(p, (t) => w * (1.25 - t * 0.6), "deep", { dry: 0, vary: 0.08 })
    k.stroke(
      p.map(([x, y]) => [x - w * 0.08, y - w * 0.12]),
      (t) => w * 0.72 * (1.25 - t * 0.6),
      { gold: 3, deep: 1.3 },
      { dry: 0.1, vary: 0.3, body: 1.5 },
    )
    k.stroke(
      p.map(([x, y]) => [x - w * 0.16, y - w * 0.28]),
      (t) => w * 0.2 * (1.2 - t * 0.6),
      { gold: 2, cream: 1 },
      { dry: 0.5 },
    )
  }
  for (const f of fruits) {
    const top = polar(f.x, f.y, f.R * 0.9, f.a + PI)
    wood([[f.u, f.v], polar(...top, f.R * 0.3, f.a + PI + 0.5), top], S * 0.011)
  }
  wood(
    main.filter((_, i) => i % 4 === 0),
    S * 0.03,
  )
  fruits.forEach((f, i) => {
    if (i === cutAt) cut(k, f.x, f.y, f.R * 1.08, [{ red: 2, gold: 2 }, "red"], 9)
    else
      fruit(
        k,
        f.x,
        f.y,
        f.R,
        i % 3 === 1
          ? [{ gold: 2, red: 1, deep: 0.5 }, "gold", "cream"]
          : ["red", { red: 3, gold: 2 }, "gold"],
      )
  })
  for (let i = 0; i < 5; i++) {
    const t = 0.1 + i * 0.19 + k.between(-0.04, 0.04),
      [u, v] = along(t),
      [x, y] = polar(u, v, S * 0.035, way(t) + (i % 2 ? 1 : -1) * 1.4)
    if (fruits.every((f) => hypot(f.x - x, f.y - y) > f.R * 1.2))
      blossom(k, x, y, S * k.between(0.05, 0.068))
  }
}

/* A current that parts round every stone and closes again: a request finds the way past what is down. n stones. */
export function current(k) {
  const { W, H, S } = k,
    n = count(k, 4, 1, 9),
    stones = []
  k.cloth({ ground: 3, deep: 1 })
  for (let i = 0; i < n; i++) {
    let best,
      most = -1e9
    for (let j = 0; j < 60; j++) {
      const R = S * clamp(0.21 / sqrt(n), 0.06, 0.15) * k.between(0.65, 1.35),
        x = k.between(0.1, 0.92) * W,
        y = k.between(0.14, 0.86) * H,
        gap = min(S * 0.5, ...stones.map((s) => hypot(s.x - x, s.y - y) - (s.R + R) * 1.35))
      if (gap > most) {
        most = gap
        best = { x, y, R }
      }
    }
    stones.push(best)
  }
  /* flow past round bodies, and a slow swell of its own */
  const flow = (x, y) => {
    let a = 1,
      b = 0.16 * sin(x / (S * 0.3) + k.seed) + 0.1 * sin(x / (S * 0.13) + y / (S * 0.3))
    for (const s of stones) {
      const dx = x - s.x,
        dy = y - s.y,
        d = max(dx * dx + dy * dy, s.R * s.R * 0.8),
        q = (s.R * s.R * 1.12) / (d * d)
      a -= q * (dx * dx - dy * dy)
      b -= q * 2 * dx * dy
    }
    const len = hypot(a, b) || 1
    return [a / len, b / len]
  }
  const gap = S * 0.0165,
    near = new Map(),
    cell = gap,
    key = (x, y) => floor(x / cell) * 100003 + floor(y / cell),
    free = (x, y, id) => {
      for (let i = -1; i <= 1; i++)
        for (let j = -1; j <= 1; j++)
          for (const q of near.get(key(x + i * cell, y + j * cell)) ?? [])
            if (q[2] !== id && hypot(q[0] - x, q[1] - y) < gap * 0.72) return false
      return true
    },
    trace = (x, y, id) => {
      const walk = (dir) => {
        const p = []
        let [u, v] = [x, y]
        for (let i = 0; i < 900; i++) {
          const [a, b] = flow(u, v)
          u += a * dir * S * 0.007
          v += b * dir * S * 0.007
          if (
            u < -S * 0.04 ||
            u > W + S * 0.04 ||
            v < -S * 0.04 ||
            v > H + S * 0.04 ||
            !free(u, v, id)
          )
            break
          if (stones.some((s) => hypot(s.x - u, s.y - v) < s.R * 1.05)) break
          p.push([u, v])
        }
        return p
      }
      const p = [...walk(-1).reverse(), [x, y], ...walk(1)]
      for (const q of p) {
        const c = key(...q)
        if (!near.has(c)) near.set(c, [])
        near.get(c).push([...q, id])
      }
      return p
    },
    threads = []
  /* the one in red goes first, so it runs the whole way */
  const first = [...stones].sort((a, b) => abs(a.y - H * 0.55) - abs(b.y - H * 0.55))[0]
  threads.push(trace(first.x, first.y - first.R * 1.28, 0))
  for (let i = 1; i < 2600; i++) {
    const x = k.r() * W,
      y = k.r() * H
    if (stones.some((s) => hypot(s.x - x, s.y - y) < s.R * 1.08) || !free(x, y, i)) continue
    threads.push(trace(x, y, i))
  }
  const COLORS = [
    "gold",
    "gold",
    "gold",
    { gold: 2, cream: 1 },
    "sky",
    "sky",
    "cream",
    { gold: 2, deep: 1 },
    { sky: 1, ground: 1 },
  ]
  threads.forEach((p, i) => {
    if (p.length < 5 || i === 0) return
    const color = k.pick(COLORS)
    for (let at = 0; at < p.length - 4; ) {
      const len = floor(k.between(26, 90)),
        part = p.slice(at, at + len).filter((_, j, a) => j % 3 === 0 || j === a.length - 1)
      if (part.length > 2)
        k.stroke(part, gap * k.between(0.66, 0.92), color, {
          dry: 0.35,
          vary: 0.24,
          body: 1.3,
          thin: 0.35,
        })
      at += len + 1
    }
  })
  for (const s of stones) {
    const shape = disc(s.x, s.y, s.R).map(([x, y]) => {
      const a = atan2(y - s.y, x - s.x),
        q = 1 + 0.09 * k.n(cos(a) * 1.4 + s.x, sin(a) * 1.4 + s.y)
      return [s.x + cos(a) * s.R * q, s.y + sin(a) * s.R * 0.94 * q]
    })
    k.fill(shape, "deep")
    k.within(shape, () => {
      for (let i = 0; i < 90; i++) {
        const q = k.between(0.05, 1),
          a = k.r() * TAU,
          lit = cos(a - LIGHT) * q
        k.stroke(
          [0, 0.16, 0.32].map((d) => polar(s.x, s.y, s.R * q, a + d)),
          s.R * 0.1,
          lit > 0.62 ? { deep: 2, sky: 1 } : lit > 0.3 ? { deep: 5, sky: 1 } : "deep",
          { vary: 0.14 },
        )
      }
      for (let i = 0; i < 40; i++)
        k.dab(
          ...polar(s.x, s.y, s.R * sqrt(k.r()), k.r() * TAU),
          S * 0.0022,
          k.r() < 0.7 ? "gold" : "cream",
          { alpha: 0.8 },
        )
    })
  }
  const red = threads[0].filter((_, i, a) => i % 4 === 0 || i === a.length - 1)
  k.stroke(red, gap * 1.15, "red", { dry: 0, vary: 0.2, body: 1.8 })
}

/* Leaves of every size on one water. n pads. */
export function pond(k) {
  const { W, H, S } = k,
    n = count(k, 11, 2, 24),
    pads = []
  k.cloth(
    (x, y) =>
      k.n(x * 3, y * 9) > 0.18
        ? { ground: 4, sky: 1 }
        : k.n(x * 3 + 9, y * 9) > 0.25
          ? { ground: 3, deep: 1 }
          : "ground",
    { size: S * 0.03, lean: 0 },
  )
  for (let i = 0; i < n; i++) {
    let best,
      most = -1e9
    const R =
      S *
      clamp(0.5 / sqrt(n), 0.05, 0.24) *
      (i < 2 ? 1.35 : i < n * 0.5 ? 0.9 : 0.5) *
      k.between(0.85, 1.15)
    for (let j = 0; j < 120; j++) {
      const x = k.between(-0.02, 1.02) * W,
        y = k.between(-0.02, 1.02) * H,
        gap = min(S * 0.05, ...pads.map((p) => hypot(p.x - x, p.y - y) - p.R - R))
      const good = gap - abs(hypot(x - W * 0.5, y - H * 0.5)) * 0.02
      if (good > most) {
        most = good
        best = { x, y, R }
      }
    }
    pads.push({ ...best, turn: k.r() * TAU })
  }
  /* rings on the water */
  for (const p of pads)
    for (let i = 1; i < 4; i++)
      for (let j = 0; j < 7; j++) {
        const a = k.r() * TAU,
          R = p.R + S * 0.014 * i
        k.stroke(
          [0, 0.25, 0.5].map((d) => polar(p.x, p.y, R, a + d)),
          S * 0.0045,
          { sky: 2, cream: i === 1 ? 1 : 0 },
          { dry: 0.7, alpha: 0.85 - i * 0.16 },
        )
      }
  const TONES = [
    ["leaf", { leaf: 1, gold: 1 }, "gold"],
    ["deep", "leaf", "gold"],
    [{ gold: 2, leaf: 1 }, "gold", "deep"],
    ["leaf", { leaf: 2, sky: 1 }, "cream"],
  ]
  pads.forEach((p, i) => {
    const [dark, lit, vein] = TONES[i % TONES.length],
      notch = 0.085,
      edge = Array.from({ length: 60 }, (_, j) => {
        const a = p.turn + notch + ((TAU - notch * 2) * j) / 59
        return polar(p.x, p.y, p.R * (1 + 0.025 * k.n(cos(a) * 3 + i * 7, sin(a) * 3)), a)
      }),
      shape = [[p.x, p.y], ...edge]
    k.fill(
      shape.map(([x, y]) => [x + S * 0.01, y + S * 0.014]),
      "deep",
      { alpha: 0.6 },
    )
    k.fill(shape, dark)
    k.within(shape, () => {
      const spokes = max(40, floor((p.R / S) * 700))
      for (let j = 0; j < spokes; j++) {
        const a = p.turn + (TAU * (j + k.r())) / spokes,
          from = k.between(0.05, 0.6),
          shine = cos(a - LIGHT) * 0.5 + 0.5 + k.between(-0.3, 0.3)
        k.stroke(
          [
            polar(p.x, p.y, p.R * from, a),
            polar(p.x, p.y, p.R * (from + 0.25), a + 0.02),
            polar(p.x, p.y, p.R * (from + 0.5), a + 0.05),
          ],
          (t) => p.R * 0.075 * (0.5 + t),
          shine > 0.72 ? lit : shine > 0.4 ? blend(dark, 1, lit, 1) : dark,
          { vary: 0.24, body: 1.2 },
        )
      }
      /* veins that bend and fork before the rim */
      const veins = p.R > S * 0.1 ? 15 : 11
      for (let j = 0; j < veins; j++) {
        const a = p.turn + notch + ((TAU - notch * 2) * (j + 0.5)) / veins,
          bend = k.between(-0.09, 0.09),
          fork = polar(p.x, p.y, p.R * 0.62, a + bend)
        k.stroke(
          [[p.x, p.y], polar(p.x, p.y, p.R * 0.3, a + bend * 0.3), fork],
          (t) => S * 0.0044 * (1.3 - t * 0.5),
          vein,
          { dry: 0.1, body: 1.6 },
        )
        for (const s of [-1, 1])
          k.stroke(
            [
              fork,
              polar(p.x, p.y, p.R * 0.82, a + bend + s * 0.07),
              polar(p.x, p.y, p.R * 1.01, a + bend + (s * 2.1) / veins / 1.35),
            ],
            (t) => S * 0.0033 * (1.2 - t * 0.6),
            vein,
            { dry: 0.2, body: 1.5 },
          )
      }
    })
    k.stroke(
      edge.filter((_, j) => j % 2 === 0),
      S * 0.0058,
      vein,
      { dry: 0.2, vary: 0.25, body: 1.6 },
    )
    k.dab(p.x, p.y, S * 0.007, vein)
  })
  const buds = pads.filter((p) => p.R > S * 0.07).slice(0, 4)
  buds.forEach((p, i) =>
    lotus(k, ...polar(p.x, p.y, p.R * 0.86, k.r() * TAU), S * (i ? 0.062 : 0.092), i),
  )
}

function lotus(k, u, v, R, i) {
  const main = i % 2 ? { cream: 3, red: 0.5 } : { red: 3, cream: 1.2 },
    turn = k.r() * TAU
  for (const [far, petals, c] of [
    [1, 9, main],
    [0.78, 8, { cream: 3, red: 1 }],
    [0.5, 6, "cream"],
  ])
    for (let j = 0; j < petals; j++) {
      const a = turn + far * 2 + (j * TAU) / petals,
        L = R * far
      const shape = [
        [u, v],
        polar(u, v, L * 0.55, a - 0.34),
        polar(u, v, L * 0.82, a - 0.17),
        polar(u, v, L, a),
        polar(u, v, L * 0.82, a + 0.17),
        polar(u, v, L * 0.55, a + 0.34),
      ]
      k.fill(curve([...shape, shape[0]], 4), blend(c, 4, "deep", 0.5))
      k.within(curve([...shape, shape[0]], 4), () => {
        for (let q = 0; q < 8; q++) {
          const b = a + k.between(-0.3, 0.3)
          k.stroke(
            [polar(u, v, L * 0.2, b), polar(u, v, L * 0.62, b), polar(u, v, L, a + (b - a) * 0.2)],
            L * 0.12,
            q < 2 ? "red" : c,
            { vary: 0.16, body: 1.3 },
          )
        }
      })
    }
  k.dab(u, v, R * 0.17, "gold", { body: 2 })
  for (let j = 0; j < 9; j++) k.dab(...polar(u, v, R * 0.11, (j * TAU) / 9), R * 0.022, "deep")
}
