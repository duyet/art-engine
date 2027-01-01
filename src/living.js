/* Four small worlds that run by a few rules. Nobody draws their pictures: they come out of the rules, one step at a time.
   living/philosophy.md says what they are about. The scenes of emergent.js paint the state after some steps; the p5.js page
   in living/ shows the same worlds alive.

   All of them live in a space w wide and h high (an area of about 1), and take `random`, a seeded source of 0..1. They
   know nothing of pixels or paint, so a picture is the same at any size. */
import { abs, atan2, cos, floor, hypot, max, min, PI, round, sin, sqrt } from "./core.js"

const between = (random, a, b) => a + (b - a) * random()

/* points in a box, each as far as it can get from the ones before */
const spread = (random, many, [x0, y0, x1, y1], from = []) => {
  const out = []
  for (let i = 0; i < many; i++) {
    let best,
      far = -1
    for (let t = 0; t < 24; t++) {
      const p = [between(random, x0, x1), between(random, y0, y1)],
        d = min(...[...from, ...out].map((q) => hypot(p[0] - q[0], p[1] - q[1])), 9)
      if (d > far) [best, far] = [p, d]
    }
    out.push(best)
  }
  return out
}

/* Veins. A net of thin tubes between one source and many doors. Each step one request goes to one door; a tube that carries
   much grows wide, an idle one shrinks (the rule that slime molds and leaves live by). Requests that change their mind leave
   loops in the net, so when a place is shut there is another way round.
   `thrift`: high, one trunk and no spare; low, many ways. */
export function veins({ w, h, random, doors = 7, thrift = 0.5, cells = 900, pace = 0.12 }) {
  const size = sqrt((w * h) / (cells * 0.866)),
    cols = round(w / size),
    rows = round(h / (size * 0.866)),
    nodes = [],
    edges = []
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < cols; i++)
      nodes.push({
        x: ((i + 0.25 + (j % 2) / 2) / cols) * w + between(random, -0.34, 0.34) * size,
        y: ((j + 0.5) / rows) * h + between(random, -0.34, 0.34) * size,
        edges: [],
        shut: false,
      })
  const join = (a, i, j) => {
    if (i < 0 || i >= cols || j >= rows) return
    const b = j * cols + i,
      length = hypot(nodes[a].x - nodes[b].x, nodes[a].y - nodes[b].y)
    nodes[a].edges.push(edges.length)
    nodes[b].edges.push(edges.length)
    edges.push({ a, b, length, wide: between(random, 0.5, 1), use: 0, flow: 0 })
  }
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < cols; i++) {
      const a = j * cols + i,
        odd = j % 2
      join(a, i + 1, j)
      join(a, i - 1 + odd, j + 1)
      join(a, i + odd, j + 1)
    }
  const near = (x, y) => {
      let best = 0,
        d = 1e9
      nodes.forEach((n, i) => {
        const q = hypot(n.x - x, n.y - y)
        if (q < d) [best, d] = [i, q]
      })
      return best
    },
    source = near(w * 0.13, h * between(random, 0.42, 0.58)),
    home = [nodes[source].x, nodes[source].y],
    exits = spread(random, doors, [w * 0.36, h * 0.1, w * 0.94, h * 0.9], [home]).map(([x, y]) => ({
      node: near(x, y),
      pressure: new Float64Array(nodes.length),
    })),
    N = nodes.length,
    r = new Float64Array(N),
    p = new Float64Array(N),
    Ap = new Float64Array(N),
    push = new Float64Array(N),
    times = (v, out) => {
      for (let i = 0; i < N; i++) out[i] = v[i] * 1e-7
      for (const e of edges) {
        const q = (e.pull * (v[e.a] - v[e.b])) / e.length
        out[e.a] += q
        out[e.b] -= q
      }
    }
  let turn = 0
  const world = { nodes, edges, source, exits, near }

  /* the pressure that sends one request from the source to a door, by conjugate gradients from the last answer */
  const solve = (exit, rounds) => {
    const v = exit.pressure
    push.fill(0)
    push[source] = 1
    push[exit.node] = -1
    for (const e of edges) e.pull = nodes[e.a].shut || nodes[e.b].shut ? 1e-7 : e.wide
    times(v, Ap)
    let rr = 0
    for (let i = 0; i < N; i++) {
      r[i] = push[i] - Ap[i]
      p[i] = r[i]
      rr += r[i] * r[i]
    }
    for (let t = 0; t < rounds && rr > 1e-10; t++) {
      times(p, Ap)
      let pAp = 0
      for (let i = 0; i < N; i++) pAp += p[i] * Ap[i]
      const a = rr / pAp
      let next = 0
      for (let i = 0; i < N; i++) {
        v[i] += a * p[i]
        r[i] -= a * Ap[i]
        next += r[i] * r[i]
      }
      for (let i = 0; i < N; i++) p[i] = r[i] + (next / rr) * p[i]
      rr = next
    }
  }
  world.step = (rounds = 60) => {
    const open = exits.filter((e) => !nodes[e.node].shut)
    if (!open.length) return
    const exit = open[turn++ % open.length]
    solve(exit, rounds)
    let cost = 0
    for (const e of edges) {
      e.flow = (e.pull * (exit.pressure[e.a] - exit.pressure[e.b])) / e.length
      e.use += (e.flow * e.flow - e.use) * min(1, 1.6 / open.length) * 0.6
      e.want = e.use ** (1 / (1 + thrift))
      cost += e.want ** thrift * e.length
    }
    /* there is only so much tube to go round */
    const share = (0.9 / cost) ** (1 / thrift)
    for (const e of edges) e.wide += (max(1e-5, e.want * share * 40) - e.wide) * pace
  }
  /* shut or open everything within `reach` of a place; gives back whether it is shut now */
  world.toggle = (x, y, reach) => {
    const hit = nodes.filter((n, i) => i !== source && hypot(n.x - x, n.y - y) < reach),
      shut = !hit.some((n) => n.shut)
    for (const n of hit) n.shut = shut
    return shut
  }
  /* where a request at `node` goes next on its way to a door: downhill, the wide way more often */
  world.next = (node, exit) => {
    let sum = 0
    const ways = []
    for (const i of nodes[node].edges) {
      const e = edges[i],
        to = e.a === node ? e.b : e.a,
        q = e.wide * (exit.pressure[node] - exit.pressure[to])
      if (q > 0 && e.use > 1.2e-4 && !nodes[to].shut) {
        ways.push([to, q * q])
        sum += q * q
      }
    }
    let t = random() * sum
    for (const [to, q] of ways) {
      t -= q
      if (t <= 0) return to
    }
    return -1
  }
  /* lines of tubes wider than `least`, each from one fork to the next, so they can be painted in one go */
  world.lines = (least) => {
    const on = edges.map((e) => e.use > least),
      kept = nodes.map((n) => n.edges.filter((i) => on[i])),
      held = (i) => i === source || exits.some((e) => e.node === i)
    /* a tube that leads nowhere is not a way */
    const loose = nodes.map((_, i) => i).filter((i) => kept[i].length === 1)
    while (loose.length) {
      const i = loose.pop()
      if (held(i) || kept[i].length !== 1) continue
      const [q] = kept[i],
        to = edges[q].a === i ? edges[q].b : edges[q].a
      on[q] = false
      kept[i] = []
      kept[to] = kept[to].filter((j) => j !== q)
      if (kept[to].length === 1) loose.push(to)
    }
    const end = (i) => kept[i].length !== 2 || held(i),
      out = [],
      walk = (from, first) => {
        const path = [from],
          use = []
        let at = from,
          i = first
        while (i !== undefined && on[i]) {
          on[i] = false
          const e = edges[i]
          at = e.a === at ? e.b : e.a
          path.push(at)
          use.push(e.use)
          if (end(at)) break
          i = kept[at].find((j) => on[j])
        }
        out.push({ points: path.map((n) => [nodes[n].x, nodes[n].y]), use })
      }
    nodes.forEach((_, i) => {
      if (end(i)) for (const e of kept[i]) if (on[e]) walk(i, e)
    })
    nodes.forEach((_, i) => {
      for (const e of kept[i]) if (on[e]) walk(i, e)
    })
    return out
  }
  return world
}

/* Digest. Many voices come in on the left, each going its own way. Each one only looks at its neighbours and turns as they
   do; the doubt that keeps them apart fades on the way, and what is left on the right is a few lines one can read.
   `doubt`: how far a voice may stray from its neighbours. */
export function digest({
  w,
  h,
  random,
  noise,
  voices = 1100,
  lines = 7,
  doubt = 0.25,
  swirl = 0.66,
  reach = 0.055,
}) {
  const top = h * 0.14,
    gap = (h * 0.72) / max(1, lines - 1),
    rows = Array.from({ length: lines }, (_, i) => ({
      y: lines === 1 ? h / 2 : top + gap * i,
      end: w * (i ? between(random, 0.8, 0.97) : 0.97),
      many: 0,
    })),
    calm = (x) => {
      const t = min(1, max(0, (x / w - 0.3) / 0.34))
      return t * t * (3 - 2 * t)
    },
    /* still at the edges, so what comes in on the left goes out on the right */
    rumor = (x, y) => {
      const side = (t) => min(1, max(0, t)) ** 2 * (3 - 2 * min(1, max(0, t)))
      return (
        (noise(x * 2.3, y * 2.3) - 0.5) *
        side(x / 0.2) *
        side((w * 0.68 - x) / (w * 0.3)) *
        side(y / 0.1) *
        side((h - y) / 0.1)
      )
    },
    enter = (v, x) => {
      v.x = x
      v.y = between(random, 0, h)
      v.a = between(random, -PI, PI)
      v.hue = random()
      v.long = between(random, 0.6, 1.5)
      v.row = null
      v.past = []
      return v
    },
    flock = Array.from({ length: voices }, () => enter({}, between(random, -0.05, w * 0.95))),
    wide = floor(w / reach) + 3,
    world = { flock, rows, calm }
  let stir = null
  world.step = () => {
    for (const q of rows) q.many = 0
    for (const v of flock) if (v.row) v.row.many++
    const bins = new Map(),
      key = (x, y) => floor(y / reach + 1) * wide + floor(x / reach + 1)
    for (const v of flock) {
      const q = key(v.x, v.y)
      if (bins.has(q)) bins.get(q).push(v)
      else bins.set(q, [v])
    }
    for (const v of flock) {
      const order = calm(v.x) * (stir ? min(1, hypot(v.x - stir[0], v.y - stir[1]) / 0.2) : 1)
      let sx = cos(v.a),
        sy = sin(v.a),
        px = 0,
        py = 0
      const q = key(v.x, v.y)
      for (const o of [-wide - 1, -wide, -wide + 1, -1, 0, 1, wide - 1, wide, wide + 1])
        for (const u of bins.get(q + o) ?? []) {
          const dx = u.x - v.x,
            dy = u.y - v.y,
            d = hypot(dx, dy)
          if (d > reach || u === v) continue
          sx += cos(u.a)
          sy += sin(u.a)
          if (d < reach * 0.4 && d > 0) {
            px -= dx / d
            py -= dy / d
          }
        }
      /* rumors run in eddies. They are the curl of a noise field, so nobody piles up anywhere, and a steady drift to the
         right carries all of it along: it is how one reads */
      const many = hypot(sx, sy) || 1,
        here = rumor(v.x, v.y),
        ex = 1 + ((rumor(v.x, v.y + 0.01) - here) / 0.01) * swirl,
        ey = -((rumor(v.x + 0.01, v.y) - here) / 0.01) * swirl,
        pace = hypot(ex, ey),
        free = 1 - order
      /* a voice joins a line near it that still has room */
      if (order <= 0.05) v.row = null
      else if (!v.row) {
        const load = (q) => abs(q.y - v.y) / gap + (q.many / voices) * lines * 2.5
        v.row = rows.reduce((a, b) => (load(b) < load(a) ? b : a))
        v.row.many++
      }
      const a =
          atan2(ey * 0.75 + (sy / many) * pace * 0.25, ex * 0.75 + (sx / many) * pace * 0.25) +
          between(random, -1, 1) * doubt * free,
        fast = min(pace, 3.2) * free + order
      v.vx = cos(a) * fast + px * 0.06 * free
      v.vy = sin(a) * fast + py * 0.06 * free
      if (v.row) v.vy = v.vy * free + max(-1, min(1, ((v.row.y - v.y) / gap) * 5)) * order
      v.order = order
    }
    for (const v of flock) {
      v.a = atan2(v.vy, v.vx)
      v.past.push([v.x, v.y])
      if (v.past.length > 22) v.past.shift()
      v.x += v.vx * 0.0032
      v.y += v.vy * 0.0032
      if (v.x > (v.row ? v.row.end : w + 0.04) || v.x < -0.09)
        enter(v, between(random, -0.08, -0.02))
    }
  }
  /* a hand in the crowd: doubt comes back around it */
  world.stir = (at) => {
    stir = at
  }
  return world
}

/* Sandbox. The sand pile of Bak, Tang and Wiesenfeld: a cell that holds four grains topples, one to each side. Order of
   toppling does not matter, and whatever goes over the wall is gone: nothing that happens in the box leaves the box. */
export function sandbox({ cols, rows, random, sites = 3, floor: level = 0 }) {
  const sand = new Int32Array(cols * rows).fill(level),
    fell = new Int32Array(cols * rows),
    pairs = spread(random, floor(sites / 2), [cols * 0.08, rows * 0.16, cols * 0.4, rows * 0.84]),
    places = pairs.flatMap(([x, y]) => [
      [floor(x), floor(y)],
      [cols - 1 - floor(x), floor(y)],
    ])
  if (sites % 2) places.unshift([floor(cols / 2), floor(rows / 2)])
  let loose = []
  const world = { cols, rows, sand, fell, places, lost: 0 }
  world.drop = (x, y, grains) => {
    if (x < 0 || y < 0 || x >= cols || y >= rows) return
    const i = y * cols + x
    sand[i] += grains
    if (sand[i] > 3) loose.push(i)
  }
  /* one round: every cell that is too high topples once. Gives back how many did */
  world.settle = () => {
    const now = loose,
      give = (i, n) => {
        const before = sand[i]
        sand[i] += n
        if (before < 4 && sand[i] > 3) loose.push(i)
      }
    loose = []
    let many = 0
    for (const i of now) {
      const n = sand[i] >> 2
      if (!n) continue
      many++
      sand[i] -= n * 4
      fell[i] += n
      const x = i % cols
      if (x) give(i - 1, n)
      else world.lost += n
      if (x < cols - 1) give(i + 1, n)
      else world.lost += n
      if (i >= cols) give(i - cols, n)
      else world.lost += n
      if (i < cols * (rows - 1)) give(i + cols, n)
      else world.lost += n
    }
    return many
  }
  return world
}

/* Canopy. A tree that is not told its shape: points of light hang in the air, each pulls the nearest twig, and is gone when
   the twig gets there (space colonization, Runions and others). A branch is as thick as all it carries, the rule Leonardo
   wrote down. `reach`: how far a twig can see light. `stride`: how far it grows in a step. */
export function canopy({
  w,
  h,
  random,
  noise,
  light = 1100,
  reach = 0.2,
  stride = 0.011,
  take = 0.026,
}) {
  const ground = h * 0.9,
    foot = w * between(random, 0.44, 0.56),
    buds = [],
    nodes = [{ x: foot, y: ground, from: -1, kids: 0, born: 0 }],
    fork = h * between(random, 0.66, 0.72)
  for (let t = 0; buds.length < light && t < light * 30; t++) {
    const x = between(random, w * 0.04, w * 0.96),
      y = between(random, h * 0.04, h * 0.76),
      u = (x - foot) / (w * 0.5),
      v = (y - h * 0.42) / (h * 0.4)
    /* a wide crown with gaps the sky shows through */
    if (u * u + v * v < 1 && v < 0.8 - 0.6 * (1 - u * u) ** 2 && noise(x * 9, y * 9) > 0.42)
      buds.push({ x, y, near: 0, d: 1e9 })
  }
  let age = 0
  const fruit = [],
    world = { nodes, buds, fruit, ground, done: false },
    see = (i) => {
      for (const b of buds) {
        const d = hypot(nodes[i].x - b.x, nodes[i].y - b.y)
        if (d < b.d) [b.near, b.d] = [i, d]
      }
    },
    grow = (from, a) => {
      const n = nodes[from]
      nodes.push({
        x: n.x + cos(a) * stride,
        y: n.y + sin(a) * stride,
        from,
        kids: 0,
        born: age,
      })
      n.kids++
      see(nodes.length - 1)
    }
  see(0)
  world.step = () => {
    if (world.done) return
    age++
    const tip = nodes.length - 1
    if (nodes[tip].y > fork && nodes.length < 400 && nodes[tip].born === age - 1)
      return grow(tip, -PI / 2 + (noise(age * 0.06, 3) - 0.5) * 1.5)
    const pulls = new Map()
    for (const b of buds) {
      if (b.d > reach) continue
      const n = nodes[b.near],
        p = pulls.get(b.near) ?? [0, 0]
      p[0] += (b.x - n.x) / b.d
      p[1] += (b.y - n.y) / b.d
      pulls.set(b.near, p)
    }
    /* a trunk that sees no light yet goes on up */
    if (!pulls.size && !fruit.length && buds.length && nodes[tip].y > h * 0.3)
      return grow(tip, -PI / 2)
    const before = nodes.length
    for (const [i, [x, y]] of pulls)
      if (nodes[i].kids < 3) grow(i, atan2(y, x) + between(random, -0.22, 0.22))
    for (let i = buds.length - 1; i >= 0; i--)
      if (buds[i].d < take) {
        fruit.push({ x: buds[i].x, y: buds[i].y, node: buds[i].near, born: age, ripe: random() })
        buds.splice(i, 1)
      }
    if (nodes.length === before || nodes.length > 9000) world.done = true
  }
  /* hang more light around a place */
  world.shine = (x, y, many = 24, wide = 0.07) => {
    for (let i = 0; i < many; i++) {
      const a = between(random, 0, 2 * PI),
        q = sqrt(random()) * wide,
        b = { x: x + cos(a) * q, y: y + sin(a) * q, near: 0, d: 1e9 }
      nodes.forEach((n, j) => {
        const d = hypot(n.x - b.x, n.y - b.y)
        if (d < b.d) [b.near, b.d] = [j, d]
      })
      buds.push(b)
    }
    world.done = false
  }
  /* the width of every twig, tips 1: areas add up where branches meet */
  world.widths = () => {
    const area = new Float64Array(nodes.length)
    for (let i = nodes.length - 1; i >= 0; i--) {
      if (!nodes[i].kids) area[i] = 1
      if (i) area[nodes[i].from] += area[i]
    }
    return area.map((a) => sqrt(a))
  }
  /* branches as whole lines, the trunk first: each goes on along its thickest child */
  world.branches = (wide = world.widths()) => {
    const heir = new Int32Array(nodes.length).fill(-1),
      out = []
    for (let i = 1; i < nodes.length; i++) {
      const f = nodes[i].from
      if (heir[f] < 0 || wide[i] > wide[heir[f]]) heir[f] = i
    }
    nodes.forEach((n, i) => {
      if (i && heir[n.from] === i) return
      const path = i ? [n.from, i] : [0]
      for (let j = heir[i]; j >= 0; j = heir[j]) path.push(j)
      out.push(path)
    })
    return out
  }
  return world
}
