/* The brush the "gouache" family is painted with. Every mark is a stroke of thick paint: it has bristles, runs dry at its
   end and leaves a ridge, and a last pass lights that relief. It writes pixels by itself, so it needs no canvas: a page, a
   Worker and Node paint the same picture.

   A pixel is always a weighted mix of the palette's roles, and the weights never depend on the colours (see press.js). */
import {
  abs,
  ceil,
  clamp,
  cos,
  floor,
  hypot,
  max,
  min,
  noise,
  rgb,
  rng,
  sin,
  sqrt,
  TAU,
} from "./core.js"

/* ground: the field behind everything. deep: shade and night. gold, cream, red, leaf, sky: the paints */
export const PAINTS = ["ground", "deep", "gold", "cream", "red", "leaf", "sky"]

const SIZE = 256
/* smooth noise that repeats every 256 cells, read between its points */
const field = (seed) => {
  const r = rng(seed),
    g = Float32Array.from({ length: SIZE * SIZE }, () => r() * 2 - 1)
  return (x, y) => {
    const i = floor(x),
      j = floor(y),
      a = x - i,
      b = y - j,
      o = (j & 255) << 8,
      q = ((j + 1) & 255) << 8,
      s = i & 255,
      t = (i + 1) & 255,
      u = a * a * (3 - 2 * a)
    return (g[o + s] * (1 - u) + g[o + t] * u) * (1 - b) + (g[q + s] * (1 - u) + g[q + t] * u) * b
  }
}

/* points about `step` apart on a smooth line through `p` */
export const curve = (p, step = 6) => {
  if (p.length < 3) return p
  const at = (i) => p[min(p.length - 1, max(0, i))],
    out = []
  for (let i = 0; i < p.length - 1; i++) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)],
      n = max(1, ceil(hypot(c[0] - b[0], c[1] - b[1]) / step))
    for (let j = 0; j < n; j++) {
      const t = j / n
      out.push(
        [0, 1].map(
          (e) =>
            0.5 *
            (2 * b[e] +
              (c[e] - a[e]) * t +
              (2 * a[e] - 5 * b[e] + 4 * c[e] - d[e]) * t * t +
              (3 * b[e] - a[e] - 3 * c[e] + d[e]) * t * t * t),
        ),
      )
    }
  }
  out.push(at(p.length - 1))
  return out
}
export const disc = (u, v, r, squash = 1, n = 48) =>
  Array.from({ length: n }, (_, i) => [
    u + cos((i * TAU) / n) * r,
    v + sin((i * TAU) / n) * r * squash,
  ])

export function paint({ w: W, h: H, seed = 1, pal, facts = {}, relief = 1 }, compose) {
  const S = sqrt(W * H),
    r = rng(seed * 31 + 7),
    n = noise(seed + 5),
    hair = field(seed + 11),
    tooth = field(seed + 12),
    C = new Float32Array(W * H * 3),
    Z = new Float32Array(W * H),
    colours = {
      ...Object.fromEntries(PAINTS.map((k) => [k, rgb(pal[k])])),
      dark: [0, 0, 0],
      light: [255, 255, 255],
    }
  let mask = null

  /* "gold", or parts: { gold: 3, red: 1 } */
  const mixed = (c) => {
    if (typeof c === "string") return colours[c]
    let sum = 0
    const out = [0, 0, 0]
    for (const k in c) {
      sum += c[k]
      for (let i = 0; i < 3; i++) out[i] += colours[k][i] * c[k]
    }
    return out.map((v) => v / sum)
  }
  const lay = (o, [a, b, c], much, high) => {
    const i = o * 3
    C[i] += (a - C[i]) * much
    C[i + 1] += (b - C[i + 1]) * much
    C[i + 2] += (c - C[i + 2]) * much
    Z[o] += (high - Z[o]) * much
  }

  /* how much of each pixel an outline covers, as spans with soft ends */
  const cover = (outline) => {
    let top = H,
      foot = 0,
      left = W,
      right = 0
    for (const [x, y] of outline) {
      top = min(top, y)
      foot = max(foot, y)
      left = min(left, x)
      right = max(right, x)
    }
    top = max(0, floor(top))
    foot = min(H, ceil(foot) + 1)
    left = max(0, floor(left) - 1)
    right = min(W, ceil(right) + 1)
    const w = max(0, right - left),
      h = max(0, foot - top),
      a = new Float32Array(w * h),
      ROWS = 3
    for (let y = top; y < foot; y++)
      for (let s = 0; s < ROWS; s++) {
        const v = y + (s + 0.5) / ROWS,
          cuts = []
        for (let i = 0, j = outline.length - 1; i < outline.length; j = i++) {
          const [x0, y0] = outline[j],
            [x1, y1] = outline[i]
          if (y0 > v !== y1 > v) cuts.push(x0 + ((v - y0) / (y1 - y0)) * (x1 - x0))
        }
        cuts.sort((p, q) => p - q)
        for (let c = 0; c + 1 < cuts.length; c += 2) {
          const from = max(left, cuts[c]),
            to = min(right, cuts[c + 1])
          for (let x = floor(from); x < to; x++)
            a[(y - top) * w + x - left] += (min(x + 1, to) - max(x, from)) / ROWS
        }
      }
    return { left, top, w, h, a }
  }
  const through = (x, y) => {
    if (!mask) return 1
    const i = x - mask.left,
      j = y - mask.top
    return i < 0 || j < 0 || i >= mask.w || j >= mask.h ? 0 : mask.a[j * mask.w + i]
  }

  const k = {
    W,
    H,
    S,
    wide: W > H * 1.15,
    r,
    n,
    seed,
    facts,
    between: (a, b) => a + (b - a) * r(),
    pick: (list) => list[floor(r() * list.length)],

    /* One stroke. `width` may be a function of the way along, 0 to 1. `dry`: how far it breaks into streaks at its end.
       `vary`: how much the bristles differ in lightness. `body`: how thick the paint stands. */
    stroke(points, width, colour, o = {}) {
      const { dry = 0.35, vary = 0.16, body = 1, thin = 0.5, alpha = 1, second } = o,
        p = o.raw ? points : curve(points, max(3, S * 0.008)),
        m = p.length,
        base = mixed(colour),
        other = second ? mixed(second) : null,
        ou = r() * 200,
        ov = r() * 200,
        fine = typeof width === "function" ? width(0.5) : width,
        bristles = max(1.5, fine / max(1.5, S * 0.0026)),
        L = [],
        R = [],
        B = []
      if (m < 2) return
      let run = 0
      for (let i = 0; i < m; i++) {
        const a = p[max(0, i - 1)],
          b = p[min(m - 1, i + 1)],
          len = hypot(b[0] - a[0], b[1] - a[1]) || 1,
          nx = -(b[1] - a[1]) / len,
          ny = (b[0] - a[0]) / len,
          t = i / (m - 1),
          end = thin + (1 - thin) * sqrt(clamp(min(t, 1 - t) * 7)),
          half = (typeof width === "function" ? width(t) : width * end) / 2 + 0.6
        if (i) run += hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])
        L.push([p[i][0] + nx * half, p[i][1] + ny * half])
        R.push([p[i][0] - nx * half, p[i][1] - ny * half])
        B.push([run, half, t])
      }
      const corner = (A, B1, D, a, b, d) => {
        const det = (B1[0] - A[0]) * (D[1] - A[1]) - (D[0] - A[0]) * (B1[1] - A[1])
        if (abs(det) < 1e-6) return
        const x0 = max(0, ceil(min(A[0], B1[0], D[0]) - 0.5)),
          x1 = min(W - 1, floor(max(A[0], B1[0], D[0]) - 0.5)),
          y0 = max(0, ceil(min(A[1], B1[1], D[1]) - 0.5)),
          y1 = min(H - 1, floor(max(A[1], B1[1], D[1]) - 0.5))
        for (let y = y0; y <= y1; y++)
          for (let x = x0; x <= x1; x++) {
            const px = x + 0.5 - A[0],
              py = y + 0.5 - A[1],
              g = (px * (D[1] - A[1]) - (D[0] - A[0]) * py) / det,
              e = ((B1[0] - A[0]) * py - px * (B1[1] - A[1])) / det
            /* half open, so two halves of a piece never both paint the pixel between them */
            if (g < 0 || e < 0 || g + e >= 1) continue
            const inside = through(x, y)
            if (inside <= 0) continue
            const f = 1 - g - e,
              u = a[0] * f + b[0] * g + d[0] * e,
              along = a[1] * f + b[1] * g + d[1] * e,
              half = a[2] * f + b[2] * g + d[2] * e,
              t = a[3] * f + b[3] * g + d[3] * e,
              edge = clamp((1 - abs(u)) * half),
              v = along / (S * 0.05),
              b1 = hair(ou + (u + 1) * bristles * 0.5, ov + v),
              b2 = hair(ou + 90 + (u + 1) * bristles * 1.3, ov + v * 1.6),
              bristle = b1 * 0.65 + b2 * 0.35,
              /* the paint runs out toward the end, and a little at the sides */
              left = 1 - dry * clamp((t - 0.45) * 1.9) * 1.25 - dry * 0.45 * u * u,
              paint = clamp((left + bristle * 0.75) * 2.6) * edge * inside * alpha
            if (paint <= 0.004) continue
            const way = clamp(bristle * 0.5 + 0.5),
              tone = bristle * vary,
              to = tone > 0 ? 255 : 0,
              z = abs(tone),
              o2 = y * W + x,
              i = o2 * 3,
              q = other ? way * 0.8 : 0
            for (let c = 0; c < 3; c++) {
              let w = other ? base[c] + (other[c] - base[c]) * q : base[c]
              w += (to - w) * z
              C[i + c] += (w - C[i + c]) * paint
            }
            const rim = u * u * u * u * 0.5
            Z[o2] += ((bristle * 0.9 + rim) * body - Z[o2]) * paint
          }
      }
      for (let i = 0; i < m - 1; i++) {
        const [s0, h0, t0] = B[i],
          [s1, h1, t1] = B[i + 1],
          a = [-1, s0, h0, t0],
          b = [1, s0, h0, t0],
          c = [-1, s1, h1, t1],
          d = [1, s1, h1, t1]
        corner(L[i], R[i], L[i + 1], a, b, c)
        corner(R[i], R[i + 1], L[i + 1], b, d, c)
      }
    },
    /* flat paint inside an outline, brushed on thin */
    fill(outline, colour, { alpha = 1, vary = 0.05 } = {}) {
      const m = cover(outline),
        c = mixed(colour)
      for (let j = 0; j < m.h; j++)
        for (let i = 0; i < m.w; i++) {
          const x = m.left + i,
            y = m.top + j,
            a = min(1, m.a[j * m.w + i]) * through(x, y) * alpha
          if (a <= 0) continue
          const t = (tooth(x / (S * 0.05), y / (S * 0.012)) + tooth(x / 3, y / 2.2) * 0.6) * vary,
            to = t > 0 ? 255 : 0
          lay(
            y * W + x,
            c.map((v) => v + (to - v) * abs(t)),
            a,
            t * 1.2,
          )
        }
    },
    /* what f paints stays inside the outline (and inside the outline around it) */
    within(outline, f) {
      const before = mask,
        next = cover(outline)
      if (before)
        for (let j = 0; j < next.h; j++)
          for (let i = 0; i < next.w; i++)
            next.a[j * next.w + i] *= through(next.left + i, next.top + j)
      mask = next
      f()
      mask = before
    },
    /* a round spot of paint, put down and lifted */
    dab(u, v, radius, colour, o = {}) {
      const a = r() * TAU,
        d = radius * 0.5
      k.stroke(
        [
          [u - cos(a) * d, v - sin(a) * d],
          [u, v],
          [u + cos(a) * d, v + sin(a) * d],
        ],
        (t) => 2 * radius * sqrt(max(0.02, 1 - (t * 2 - 1) ** 2)),
        colour,
        { dry: 0.05, vary: 0.1, ...o },
      )
    },
    /* strokes side by side over the whole picture or a band of it */
    cloth(colour, { top = 0, foot = H, size = S * 0.045, lean = 0.05, ...o } = {}) {
      k.fill(
        [
          [0, top],
          [W, top],
          [W, foot],
          [0, foot],
        ],
        typeof colour === "function" ? colour(0.5, (top + foot) / 2 / H) : colour,
      )
      for (let y = top; y < foot + size; y += size * 0.5)
        for (let x = -r() * S * 0.3; x < W; ) {
          const len = S * k.between(0.16, 0.4),
            c = typeof colour === "function" ? colour(x / W, y / H) : colour,
            v = y + k.between(-0.3, 0.3) * size
          k.stroke(
            [
              [x, v],
              [x + len / 2, v + k.between(-1, 1) * size * 0.25 + len * lean * 0.5],
              [x + len, v + len * lean],
            ],
            size * k.between(0.8, 1.3),
            c,
            { dry: 0.5, vary: 0.07, body: 0.55, ...o },
          )
          x += len * 0.72
        }
    },
  }
  compose(k)

  /* ---------- light on the paint ---------- */
  const data = new Uint8ClampedArray(W * H * 4),
    lift = (1.15 * relief * 1000) / max(700, S)
  for (let y = 0, o = 0; y < H; y++)
    for (let x = 0; x < W; x++, o++) {
      const dx = Z[o] - Z[x ? o - 1 : o],
        dy = Z[o] - Z[y ? o - W : o],
        /* linen under the paint */
        weave =
          (sin(x * 2.1 + tooth(x / 40, y / 9) * 1.5) + sin(y * 2.1 + tooth(x / 9, y / 40) * 1.5)) *
          0.008,
        grit = hair(x * 0.9, y * 0.9) * 0.022,
        t = clamp((dx + dy) * 0.17 * lift, -0.26, 0.3) + (weave + grit) * relief,
        to = t > 0 ? 255 : 0,
        a = abs(t)
      for (let c = 0; c < 3; c++) data[o * 4 + c] = C[o * 3 + c] + (to - C[o * 3 + c]) * a
      data[o * 4 + 3] = 255
    }
  return { width: W, height: H, data }
}

/* A scene as a variant of the engine: painted once, then laid on the canvas. */
export const painting = (scene) => (env) => {
  let done, grain
  return (ctx) => {
    if (grain !== env.grain) {
      const w = ceil(env.w * env.scale),
        h = ceil(env.h * env.scale),
        relief = env.grain / 0.75,
        { data } = paint({ w, h, seed: env.seed, pal: env.pal, facts: env.facts, relief }, scene)
      done = env.canvas(w, h)
      const x = done.getContext("2d"),
        image = x.createImageData(w, h)
      image.data.set(data)
      x.putImageData(image, 0, 0)
    }
    grain = env.grain
    ctx.drawImage(done, 0, 0, env.w, env.h)
  }
}
/* one bare coat of a paint, for the type of a card */
export const coatOf = (role) =>
  painting((k) =>
    k.cloth(role === "paper" ? "cream" : role, { size: k.S * 0.06, body: 0.4, vary: 0.035 }),
  )
