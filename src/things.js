/* Things the scenes of a site are built from: a robot for an agent, a sheet of paper, a speech bubble, a slab of painted
   wood. Each is drawn in its own small space and put down through `frame`. */

import { disc } from "./brush.js"
import { cos, hypot, max, min, PI, sin } from "./core.js"

/* a place for a thing: its own units go through this to the picture. s is the length of one unit, a its turn */
export const frame = (x, y, s, a = 0) => {
  const c = cos(a),
    q = sin(a),
    put = ([u, v]) => [x + (u * c - v * q) * s, y + (u * q + v * c) * s]
  return (p) => (typeof p[0] === "number" ? put(p) : p.map(put))
}

/* a rectangle with round corners */
export const plate = (x, y, w, h, r = 0.02, n = 5) => {
  const q = min(r, w / 2, h / 2),
    out = []
  for (const [cx, cy, a] of [
    [x + w - q, y + q, -PI / 2],
    [x + w - q, y + h - q, 0],
    [x + q, y + h - q, PI / 2],
    [x + q, y + q, PI],
  ])
    for (let i = 0; i <= n; i++)
      out.push([cx + cos(a + (i / n) * (PI / 2)) * q, cy + sin(a + (i / n) * (PI / 2)) * q])
  return out
}

/* an outline filled with strokes that all run one way; `alt` is a second paint that shows here and there */
export function slab(k, outline, colour, o = {}) {
  const { dir = 0, size = k.S * 0.024, alt, often = 0.22, vary = 0.13, dry = 0.35, body = 1 } = o,
    xs = outline.map((p) => p[0]),
    ys = outline.map((p) => p[1]),
    [x0, x1, y0, y1] = [min(...xs), max(...xs), min(...ys), max(...ys)],
    [cx, cy, R] = [(x0 + x1) / 2, (y0 + y1) / 2, hypot(x1 - x0, y1 - y0) / 2],
    at = frame(cx, cy, 1, dir)
  k.fill(outline, colour)
  k.within(outline, () => {
    for (let v = -R; v < R + size; v += size * 0.62)
      for (let u = -R * k.between(1, 1.4); u < R; ) {
        const len = max(size * 3, R * k.between(0.35, 0.9)),
          q = v + k.between(-0.25, 0.25) * size
        k.stroke(
          at([
            [u, q],
            [u + len / 2, q + k.between(-0.2, 0.2) * size],
            [u + len, q],
          ]),
          size * k.between(0.85, 1.25),
          alt && k.r() < often ? alt : colour,
          { vary, dry, body },
        )
        u += len * 0.8
      }
  })
}

/* a line of even width along an outline or an open path, corners kept */
export const line = (k, p, width, colour, o = {}) =>
  k.stroke(p, () => width, colour, { raw: true, dry: 0, vary: 0.12, ...o })
export const rim = (k, p, width, colour, o) => line(k, [...p, p[0], p[1]], width, colour, o)

/* the soft dark a thing leaves beside itself */
export const shade = (k, outline, dx, dy, alpha = 0.45) =>
  k.fill(
    outline.map(([x, y]) => [x + dx, y + dy]),
    "deep",
    { alpha },
  )

/* a round spot with a clean edge, for eyes, buttons and holes */
export const dot = (k, x, y, R, colour) => {
  const o = disc(x, y, R, 1, 28)
  k.fill(o, colour)
  k.within(o, () =>
    k.stroke(
      [0, 0.5, 1].map((d) => [x + cos(d * PI + 2.6) * R * 0.55, y + sin(d * PI + 2.6) * R * 0.55]),
      R * 0.8,
      colour,
      { vary: 0.2, body: 1.4 },
    ),
  )
}

/* rows of writing nobody can read: [x, y, width] of each row */
export function writing(k, at, rows, size, colour, s, o = {}) {
  for (const [x, y, w] of rows) {
    let u = x
    while (u < x + w - size * 0.5) {
      const len = min(k.between(1.6, 5.5) * size, x + w - u)
      k.stroke(
        at([
          [u, y],
          [u + len / 2, y + k.between(-0.08, 0.08) * size],
          [u + len, y],
        ]),
        size * s,
        colour,
        { dry: 0.15, vary: 0.2, thin: 0.7, ...o },
      )
      u += len + size * 0.9
    }
  }
}

/* a speech bubble; its tail points down, to the left (-1) or to the right (1) */
export function bubble(k, at, w, h, colour, { tail = -1, s, inside } = {}) {
  const body = plate(-w / 2, -h / 2, w, h, h * 0.36, 8),
    point = [
      [tail * w * 0.08, h * 0.42],
      [tail * w * 0.34, h * 0.86],
      [tail * w * 0.34, h * 0.4],
    ]
  for (const p of [body, point]) shade(k, at(p), s * 0.014, s * 0.02, 0.35)
  k.fill(at(point), colour)
  slab(k, at(body), colour, { size: s * h * 0.17, vary: 0.11 })
  if (inside === "dots")
    for (let i = -1; i <= 1; i++) dot(k, ...at([i * w * 0.2, 0]), s * h * 0.095, "deep")
  if (inside === "spark") spark(k, ...at([0, 0]), s * h * 0.38, "red")
  if (inside === "lines")
    writing(
      k,
      at,
      [
        [-w * 0.34, -h * 0.16, w * 0.68],
        [-w * 0.34, h * 0.13, w * 0.46],
      ],
      h * 0.1,
      "deep",
      s,
    )
}

/* a star of four points: where the AI is */
export function spark(k, x, y, R, colour) {
  const p = Array.from({ length: 64 }, (_, i) => {
    const a = (i / 64) * PI * 2
    return [x + R * cos(a) ** 3, y + R * sin(a) ** 3]
  })
  k.fill(p, colour)
  k.within(p, () => {
    for (let i = 0; i < 4; i++) {
      const a = (i * PI) / 2
      k.stroke(
        [
          [x, y],
          [x + cos(a) * R * 0.5, y + sin(a) * R * 0.5],
          [x + cos(a) * R, y + sin(a) * R],
        ],
        R * 0.22,
        colour,
        { vary: 0.25 },
      )
    }
  })
}

/* An agent. It stands on (x, y), `size` is its height. `hands` are two points in its own space: -1 is its head, 0 its feet. */
export function robot(k, x, y, size, o = {}) {
  const { colour = "cream", face = "deep", legs = true, lean = 0, look = 0 } = o,
    hands = o.hands ?? [
      [-0.42, -0.3],
      [0.42, -0.3],
    ],
    at = frame(x, y, size, lean),
    fine = size * 0.07,
    body = plate(-0.25, -0.6, 0.5, 0.42, 0.1),
    head = plate(-0.24, -0.98, 0.48, 0.34, 0.11),
    part = (p) => {
      shade(k, at(p), size * 0.02, size * 0.025, 0.4)
      slab(k, at(p), colour, { size: size * 0.07, vary: 0.12, dir: lean })
    }
  if (legs)
    for (const u of [-0.12, 0.12]) {
      line(
        k,
        at([
          [u, -0.2],
          [u, -0.03],
        ]),
        fine,
        "deep",
      )
      line(
        k,
        at([
          [u - 0.07, -0.02],
          [u + 0.07, -0.02],
        ]),
        fine * 1.1,
        "deep",
      )
    }
  hands.forEach(([u, v], i) => {
    const side = i ? 1 : -1
    k.stroke(
      at([
        [side * 0.24, -0.5],
        [(side * 0.34 + u) / 2 + side * 0.06, (-0.42 + v) / 2],
        [u, v],
      ]),
      () => fine,
      "deep",
      { dry: 0 },
    )
    dot(k, ...at([u, v]), fine * 0.85, colour)
  })
  line(
    k,
    at([
      [0, -0.97],
      [0, -1.1],
    ]),
    fine * 0.6,
    "deep",
  )
  dot(k, ...at([0, -1.13]), fine * 0.8, "red")
  line(
    k,
    at([
      [0, -0.66],
      [0, -0.58],
    ]),
    fine * 1.6,
    "deep",
  )
  part(body)
  part(head)
  k.fill(at(plate(-0.18, -0.91, 0.36, 0.2, 0.08)), face)
  for (const u of [-0.08, 0.08]) dot(k, ...at([u + look * 0.03, -0.81]), size * 0.034, "gold")
  k.fill(at(plate(-0.1, -0.5, 0.2, 0.13, 0.03)), { sky: 2, deep: 1 })
  dot(k, ...at([0.14, -0.29]), size * 0.025, "red")
}

/* a heart */
export function heart(k, x, y, R, colour, turn = 0) {
  const at = frame(x, y, R, turn),
    p = at(
      Array.from({ length: 30 }, (_, i) => {
        const a = (i / 30) * PI * 2
        return [
          0.95 * sin(a) ** 3,
          -(0.8 * cos(a) - 0.33 * cos(2 * a) - 0.13 * cos(3 * a) - 0.06 * cos(4 * a)),
        ]
      }),
    )
  slab(k, p, colour, { size: R * 0.45, dir: -0.8, vary: 0.2 })
}

/* a round thing with light on one side: a sun, a coin, a world */
export function ball(k, x, y, R, [dark, body, lit]) {
  const o = disc(x, y, R)
  k.fill(o, body)
  k.within(o, () => {
    for (let i = 0; i < 90; i++) {
      const a = k.r() * PI * 2,
        q = R * Math.sqrt(k.r()),
        t = cos(a + 2.25) * (q / R) + k.between(-0.2, 0.2)
      k.stroke(
        [0, 0.3, 0.6].map((d) => [x + cos(a + d) * q, y + sin(a + d) * q]),
        R * 0.17,
        t > 0.45 ? lit : t < -0.35 ? dark : body,
        { vary: 0.13, body: 1.1 },
      )
    }
  })
}
