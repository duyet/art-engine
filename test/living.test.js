/* The worlds of src/living.js keep their own laws; a picture of them means what it says only if they do. */
import assert from "node:assert/strict"
import { test } from "node:test"
import { noise, rng } from "../src/core.js"
import { canopy, digest, sandbox, veins } from "../src/living.js"

const space = (seed = 5) => {
  const n = noise(seed)
  return { w: 1.38, h: 0.72, random: rng(seed), noise: (x, y) => n(x, y) * 0.5 + 0.5 }
}

test("veins: a shut door gets nothing, and the others are still reached", () => {
  const net = veins({ ...space(), doors: 6 })
  for (let i = 0; i < 60; i++) net.step()
  const [door, ...others] = net.exits,
    { x, y } = net.nodes[door.node]
  assert.ok(net.nodes[door.node].edges.some((i) => net.edges[i].use > 1e-3))
  assert.equal(net.toggle(x, y, 0.04), true)
  for (let i = 0; i < 120; i++) net.step()
  for (const i of net.nodes[door.node].edges) assert.ok(net.edges[i].use < 1e-4)
  for (const exit of others.filter((e) => !net.nodes[e.node].shut)) {
    let at = net.source
    for (let i = 0; i < 400 && at !== exit.node && at >= 0; i++) at = net.next(at, exit)
    assert.equal(at, exit.node)
  }
})

test("veins: in a wide or a narrow frame, each open door hangs on the source by painted tubes", () => {
  for (const [w, h] of [
    [1.38, 0.72],
    [0.98, 1.02],
    [0.9, 1.11],
  ])
    for (let seed = 1; seed <= 4; seed++) {
      const net = veins({ ...space(seed), w, h, doors: 10, thrift: 0.36 })
      for (let i = 0; i < 90; i++) net.step()
      const { x, y } = net.nodes[net.exits[1].node]
      net.toggle(x, y, 0.06)
      for (let i = 0; i < 110; i++) net.step()
      const ways = net.lines(0.00012).map((l) => [`${l.points[0]}`, `${l.points.at(-1)}`]),
        at = (i) => `${[net.nodes[i].x, net.nodes[i].y]}`,
        reached = new Set([at(net.source)])
      for (let size = 0; size < reached.size; ) {
        size = reached.size
        for (const way of ways)
          if (way.some((p) => reached.has(p))) for (const p of way) reached.add(p)
      }
      const open = net.exits.filter((e) => !net.nodes[e.node].shut)
      assert.ok(open.length > 7)
      for (const e of open) assert.ok(reached.has(at(e.node)), `seed ${seed} at ${w} by ${h}`)
    }
})

test("digest: nobody is lost, and the right side is in lines", () => {
  const talk = digest({ ...space(), voices: 400, lines: 5 })
  for (let i = 0; i < 400; i++) talk.step()
  assert.equal(talk.flock.length, 400)
  const read = talk.flock.filter((v) => v.x > 1.1)
  assert.ok(read.length > 20)
  const off = read.map((v) => Math.min(...talk.rows.map((r) => Math.abs(r.y - v.y))))
  assert.ok(off.filter((d) => d < 0.01).length > read.length * 0.95)
})

test("sandbox: grains are never made or lost inside, and the order they fall in does not matter", () => {
  const run = (drops) => {
    const box = sandbox({ cols: 21, rows: 15, random: rng(1) })
    for (const [x, y, n] of drops) {
      box.drop(x, y, n)
      while (box.settle());
    }
    return box
  }
  const drops = [
      [10, 7, 900],
      [3, 4, 300],
      [18, 12, 77],
    ],
    a = run(drops),
    b = run([...drops].reverse())
  assert.deepEqual(a.sand, b.sand)
  assert.ok(a.lost > 0 && a.sand.every((v) => v < 4))
  assert.equal(a.lost + a.sand.reduce((x, y) => x + y), 1277)
})

test("canopy: every twig hangs on the trunk, and a branch is as thick as all it carries", () => {
  const tree = canopy({ ...space(), light: 300 })
  for (let i = 0; i < 600 && !tree.done; i++) tree.step()
  const wide = tree.widths(),
    tips = tree.nodes.filter((n) => !n.kids).length
  assert.ok(tree.done && tree.fruit.length > 200)
  assert.ok(tree.nodes.every((n, i) => n.from < i))
  assert.ok(Math.abs(wide[0] ** 2 - tips) < 1e-6)
})

test("canopy: a tree of any seed, in a wide or a narrow frame, reaches its light", () => {
  for (const [w, h] of [
    [1.38, 0.72],
    [0.98, 1.02],
    [0.9, 1.11],
  ])
    for (let seed = 1; seed <= 40; seed++) {
      const tree = canopy({ ...space(seed), w, h, light: 400 })
      for (let i = 0; i < 600 && !tree.done; i++) tree.step()
      assert.ok(tree.fruit.length > 150, `seed ${seed} at ${w} by ${h}: ${tree.fruit.length}`)
    }
})
