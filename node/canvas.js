/* The part of a 2D canvas that plates and cards need, in plain JavaScript: no native canvas library, and
   every machine draws the same pixels. It fills and clips polygons, copies pixels and sets lettering from
   font outlines. It has no curves, strokes, gradients or scaling; the older families need a full canvas. */

/**
 * How much of each pixel a path covers. Every edge adds the area to its right,
 * so a running sum along a row is the winding number.
 */
function cover(paths, x0, y0, x1, y1) {
  let left = Number.POSITIVE_INFINITY
  let top = Number.POSITIVE_INFINITY
  let right = Number.NEGATIVE_INFINITY
  let bottom = Number.NEGATIVE_INFINITY
  for (const path of paths)
    for (const [x, y] of path) {
      if (x < left) left = x
      if (x > right) right = x
      if (y < top) top = y
      if (y > bottom) bottom = y
    }
  left = Math.max(x0, Math.floor(left))
  top = Math.max(y0, Math.floor(top))
  right = Math.min(x1, Math.ceil(right))
  bottom = Math.min(y1, Math.ceil(bottom))
  const w = right - left
  const h = bottom - top
  if (!(w > 0 && h > 0)) return null

  const row = w + 2
  const sum = new Float32Array(row * h)
  for (const path of paths)
    for (let i = 0; i < path.length; i++) {
      const a = path[i]
      const b = path[(i + 1) % path.length]
      if (a[1] === b[1]) continue
      const sign = a[1] < b[1] ? 1 : -1
      const [from, to] = sign > 0 ? [a, b] : [b, a]
      const slope = (to[0] - from[0]) / (to[1] - from[1])
      const start = Math.max(from[1], top)
      const end = Math.min(to[1], bottom)
      for (let y = Math.floor(start); y < end; y++) {
        const ya = Math.max(y, start)
        const yb = Math.min(y + 1, end)
        const height = (yb - ya) * sign
        const u0 = from[0] + (ya - from[1]) * slope - left
        const v0 = from[0] + (yb - from[1]) * slope - left
        const u = Math.min(w, Math.max(0, u0))
        const v = Math.min(w, Math.max(0, v0))
        const lo = Math.min(u, v)
        const hi = Math.max(u, v)
        const at = (y - top) * row
        const first = Math.floor(lo)
        if (hi <= first + 1) {
          const part = height * (first + 1 - (lo + hi) / 2)
          sum[at + first] += part
          sum[at + first + 1] += height - part
          continue
        }
        // The edge crosses several pixels of this row: share it out.
        const per = height / (hi - lo)
        let before = 0
        let x = first
        for (; x < hi; x++) {
          const enter = Math.max(lo, x)
          const leave = Math.min(hi, x + 1)
          const here =
            ((leave - enter) * per * (enter + leave - 2 * lo)) / 2 +
            (x + 1 - leave) * per * (leave - lo)
          sum[at + x] += here - before
          before = here
        }
        sum[at + x] += height - before
      }
    }
  const data = new Float32Array(w * h)
  for (let y = 0; y < h; y++) {
    let winding = 0
    for (let x = 0; x < w; x++) {
      winding += sum[y * row + x]
      data[y * w + x] = Math.min(1, Math.abs(winding))
    }
  }
  return { x: left, y: top, w, h, data }
}

const both = (a, b) => {
  const x = Math.max(a.x, b.x)
  const y = Math.max(a.y, b.y)
  const w = Math.max(0, Math.min(a.x + a.w, b.x + b.w) - x)
  const h = Math.max(0, Math.min(a.y + a.h, b.y + b.h) - y)
  const data = new Float32Array(w * h)
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++)
      data[j * w + i] =
        a.data[(y + j - a.y) * a.w + x + i - a.x] * b.data[(y + j - b.y) * b.w + x + i - b.x]
  return { x, y, w, h, data }
}

class Context {
  fillStyle = "#000000"
  globalAlpha = 1
  globalCompositeOperation = "source-over"
  font = ""
  textAlign = "left"
  textBaseline = "alphabetic"
  imageSmoothingEnabled = true
  constructor(canvas, fonts) {
    this.canvas = canvas
    this.fonts = fonts
    this.clipMask = null
    this.at = { x: 0, y: 0, angle: 0 }
    this.paths = []
    this.stack = []
  }

  save() {
    this.stack.push({
      fillStyle: this.fillStyle,
      globalAlpha: this.globalAlpha,
      globalCompositeOperation: this.globalCompositeOperation,
      font: this.font,
      textAlign: this.textAlign,
      clip: this.clipMask,
      at: this.at,
    })
  }
  restore() {
    const state = this.stack.pop()
    if (!state) return
    const { clip, at, ...rest } = state
    Object.assign(this, rest)
    this.clipMask = clip
    this.at = at
  }
  /** Moves and turns lettering only; paths come in pixels. */
  translate(x, y) {
    this.at = { ...this.at, x: this.at.x + x, y: this.at.y + y }
  }
  rotate(angle) {
    this.at = { ...this.at, angle: this.at.angle + angle }
  }

  beginPath() {
    this.paths = []
  }
  moveTo(x, y) {
    this.paths.push([[x, y]])
  }
  lineTo(x, y) {
    this.paths[this.paths.length - 1].push([x, y])
  }
  /** A filled path is closed as it is. */
  closePath() {}
  rect(x, y, w, h) {
    this.paths.push([
      [x, y],
      [x + w, y],
      [x + w, y + h],
      [x, y + h],
    ])
  }

  covered() {
    const { width, height } = this.canvas
    const c = this.clipMask
    return c
      ? cover(this.paths, c.x, c.y, c.x + c.w, c.y + c.h)
      : cover(this.paths, 0, 0, width, height)
  }
  clip() {
    const mask = this.covered()
    if (!mask) this.clipMask = { x: 0, y: 0, w: 0, h: 0, data: new Float32Array(0) }
    else this.clipMask = this.clipMask ? both(this.clipMask, mask) : mask
  }
  fill() {
    const mask = this.covered()
    if (mask) this.stamp(mask)
  }
  fillRect(x, y, w, h) {
    const paths = this.paths
    this.paths = []
    this.rect(x, y, w, h)
    this.fill()
    this.paths = paths
  }
  /** The font a CSS font string asks for: a family that is known, else serif for italic, sans for the rest. */
  face() {
    const [, px, families] = /([\d.]+)px\s*(.*)$/.exec(this.font) ?? []
    if (!px) throw new Error(`No font size in "${this.font}"`)
    const named = families.split(",").map((f) => f.trim().replace(/["']/g, ""))
    const known = named.find((f) => this.fonts.has(f))
    const family = known ?? (/italic/.test(this.font) ? "Instrument Serif" : "Geist")
    return { font: this.fonts.get(family), size: Number(px) }
  }
  measureText(text) {
    const { font, size } = this.face()
    return { width: font.set(text, size).width }
  }
  /** Letters are filled outlines, on the baseline. */
  fillText(text, x, y) {
    const { font, size } = this.face()
    const { placed, width, k } = font.set(text, size)
    const left = x - ({ center: width / 2, right: width, end: width }[this.textAlign] ?? 0)
    const cos = Math.cos(this.at.angle)
    const sin = Math.sin(this.at.angle)
    const paths = this.paths
    for (const { glyph, x: along } of placed) {
      this.paths = font.outline(glyph).map((line) =>
        line.map(([gx, gy]) => {
          const [u, v] = [left + along + gx * k, y - gy * k]
          return [this.at.x + u * cos - v * sin, this.at.y + u * sin + v * cos]
        }),
      )
      this.fill()
    }
    this.paths = paths
  }

  /** Lays the fill colour on, or takes ink off, as much as the mask says. */
  stamp(mask) {
    const { width, data } = this.canvas
    const [r, g, b] = rgb(this.fillStyle)
    const erase = this.globalCompositeOperation === "destination-out"
    const m = this.clipMask ? both(mask, this.clipMask) : mask
    for (let j = 0, k = 0; j < m.h; j++)
      for (let i = 0, o = ((m.y + j) * width + m.x) * 4; i < m.w; i++, k++, o += 4) {
        const a = m.data[k] * this.globalAlpha
        if (a <= 0) continue
        if (erase) data[o + 3] *= 1 - a
        else over(data, o, r, g, b, a)
      }
  }

  createImageData(w, h) {
    return { width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }
  }
  getImageData(x, y, w, h) {
    const image = this.createImageData(w, h)
    const { width, data } = this.canvas
    for (let j = 0; j < h; j++) {
      const from = ((y + j) * width + x) * 4
      image.data.set(data.subarray(from, from + w * 4), j * w * 4)
    }
    return image
  }
  putImageData(image, x, y) {
    const { width, data } = this.canvas
    const row = image.width * 4
    for (let j = 0; j < image.height; j++)
      data.set(image.data.subarray(j * row, (j + 1) * row), ((y + j) * width + x) * 4)
  }
  /** Lays one canvas on another at its own size. */
  drawImage(source, x, y, w = source.width, h = source.height) {
    if (w !== source.width || h !== source.height)
      throw new Error("This canvas does not scale images; pass another createCanvas")
    const { width, height, data } = this.canvas
    const c = this.clipMask
    for (let j = 0; j < source.height; j++)
      for (let i = 0; i < source.width; i++) {
        const u = x + i
        const v = y + j
        if (u < 0 || v < 0 || u >= width || v >= height) continue
        const inside = !c || (u >= c.x && v >= c.y && u < c.x + c.w && v < c.y + c.h)
        if (!inside) continue
        const from = (j * source.width + i) * 4
        const a = (source.data[from + 3] / 255) * (c ? c.data[(v - c.y) * c.w + u - c.x] : 1)
        if (a <= 0) continue
        const [r, g, b] = [source.data[from], source.data[from + 1], source.data[from + 2]]
        over(data, (v * width + u) * 4, r, g, b, a)
      }
  }
}

/** A color as #rgb or #rrggbb. Nothing else is needed here, so anything else is a mistake. */
function rgb(color) {
  if (!/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(color)) throw new Error(`Not a hex color: "${color}"`)
  const hex = color.slice(1)
  return hex.length === 3
    ? [...hex].map((c) => Number.parseInt(c + c, 16))
    : [0, 2, 4].map((i) => Number.parseInt(hex.slice(i, i + 2), 16))
}

/** Lays a color with coverage `a` over the pixel at `o`. */
function over(data, o, r, g, b, a) {
  const under = (data[o + 3] / 255) * (1 - a)
  const alpha = a + under
  data[o] = (r * a + data[o] * under) / alpha
  data[o + 1] = (g * a + data[o + 1] * under) / alpha
  data[o + 2] = (b * a + data[o + 2] * under) / alpha
  data[o + 3] = alpha * 255
}

export class PlateCanvas {
  constructor(width, height, fonts) {
    this.size = [width, height]
    this.data = new Uint8ClampedArray(width * height * 4)
    this.context = new Context(this, fonts)
  }
  get width() {
    return this.size[0]
  }
  get height() {
    return this.size[1]
  }
  /** A new size empties the canvas, as in a browser. */
  set width(width) {
    this.resize(width, this.height)
  }
  set height(height) {
    this.resize(this.width, height)
  }
  resize(width, height) {
    this.size = [width, height]
    this.data = new Uint8ClampedArray(width * height * 4)
  }
  getContext() {
    return this.context
  }
}
