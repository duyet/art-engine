/* Writes a PNG with nothing but zlib. */
import { crc32, deflateSync } from "node:zlib"

const chunk = (type, data) => {
  const out = Buffer.alloc(data.length + 12)
  out.writeUInt32BE(data.length, 0)
  out.write(type, 4, "latin1")
  data.copy(out, 8)
  out.writeUInt32BE(crc32(out.subarray(4, data.length + 8)), data.length + 8)
  return out
}

/* Up to `most` colours that stand for all of them: the box with the widest spread is cut at its middle. */
function reduce(rgba, most) {
  const cell = (i) => ((rgba[i] >> 3) << 10) | ((rgba[i + 1] >> 3) << 5) | (rgba[i + 2] >> 3)
  const sums = new Map()
  for (let i = 0; i < rgba.length; i += 4) {
    const key = cell(i)
    const s = sums.get(key) ?? [0, 0, 0, 0]
    s[0] += rgba[i]
    s[1] += rgba[i + 1]
    s[2] += rgba[i + 2]
    s[3]++
    sums.set(key, s)
  }
  const cells = [...sums].map(([key, [r, g, b, n]]) => ({ key, n, c: [r / n, g / n, b / n] }))
  const measure = (list) => {
    const n = list.reduce((a, b) => a + b.n, 0)
    const mean = [0, 1, 2].map((k) => list.reduce((a, b) => a + b.c[k] * b.n, 0) / n)
    const spread = [0, 1, 2].map((k) => list.reduce((a, b) => a + b.n * (b.c[k] - mean[k]) ** 2, 0))
    const wide = Math.max(...spread)
    return { list, mean, wide, axis: spread.indexOf(wide) }
  }
  const boxes = [measure(cells)]
  while (boxes.length < most) {
    const at = boxes.reduce((best, b, i) => (b.wide > boxes[best].wide ? i : best), 0)
    const { list, mean, wide, axis } = boxes[at]
    if (wide <= 0) break
    const side = (low) => measure(list.filter((c) => c.c[axis] < mean[axis] === low))
    boxes.splice(at, 1, side(true), side(false))
  }
  const index = new Map()
  boxes.forEach((b, i) => {
    for (const c of b.list) index.set(c.key, i)
  })
  return { palette: boxes.map((b) => b.mean.map(Math.round)), at: (i) => index.get(cell(i)) }
}

/* `colors` (2 to 256) makes a file several times smaller; without it every pixel is kept. */
export function encodePng({ width, height, data }, { colors } = {}) {
  if (colors !== undefined && !(Number.isInteger(colors) && colors >= 2 && colors <= 256))
    throw new Error("colors is a whole number from 2 to 256")
  const few = colors && reduce(data, colors)
  const depth = few ? 1 : 3
  const row = width * depth
  const raw = Buffer.alloc((row + 1) * height)
  for (let y = 0; y < height; y++) {
    const at = y * (row + 1) + 1
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4
      if (few) raw[at + x] = few.at(i)
      else for (let c = 0; c < 3; c++) raw[at + x * 3 + c] = data[i + c]
    }
  }
  /* each row as its difference from the one above */
  if (!few)
    for (let y = height - 1; y > 0; y--) {
      const at = y * (row + 1)
      raw[at] = 2
      for (let x = 1; x <= row; x++) raw[at + x] -= raw[at + x - row - 1]
    }
  const head = Buffer.alloc(13)
  head.writeUInt32BE(width, 0)
  head.writeUInt32BE(height, 4)
  head[8] = 8
  head[9] = few ? 3 : 2
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", head),
    ...(few ? [chunk("PLTE", Buffer.from(few.palette.flat()))] : []),
    chunk("IDAT", deflateSync(raw, { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ])
}
