/* Reads a TrueType font and gives its letters as outlines, so lettering is drawn by the same code as the
   plates and comes out the same on every machine. Covers what the two bundled fonts need: glyf outlines,
   cmap format 4, advance widths and pair kerning (GPOS). No hinting, ligatures or variable axes. */

export class Font {
  constructor(bytes) {
    this.d = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
    const { d } = this
    this.tables = {}
    for (let i = 0; i < d.getUint16(4); i++) {
      const at = 12 + i * 16
      const tag = String.fromCharCode(...[0, 1, 2, 3].map((k) => d.getUint8(at + k)))
      this.tables[tag] = d.getUint32(at + 8)
    }
    for (const tag of ["cmap", "glyf", "head", "hhea", "hmtx", "loca"])
      if (this.tables[tag] === undefined) throw new Error(`Not a TrueType font: no "${tag}" table`)
    this.em = d.getUint16(this.tables.head + 18)
    this.long = d.getInt16(this.tables.head + 50) === 1
    this.widths = d.getUint16(this.tables.hhea + 34)
    this.outlines = new Map()
    this.map = this.readCmap()
    this.pairs = this.tables.GPOS === undefined ? [] : this.readKerning()
  }

  readCmap() {
    const { d } = this
    const base = this.tables.cmap
    const map = new Map()
    for (let i = 0; i < d.getUint16(base + 2); i++) {
      const at = base + d.getUint32(base + 8 + i * 8)
      if (d.getUint16(at) !== 4) continue
      const segments = d.getUint16(at + 6)
      for (let s = 0; s < segments; s += 2) {
        const end = d.getUint16(at + 14 + s)
        const start = d.getUint16(at + 16 + segments + s)
        const delta = d.getUint16(at + 16 + segments * 2 + s)
        const slot = at + 16 + segments * 3 + s
        const offset = d.getUint16(slot)
        for (let c = start; c <= end && c < 0xffff; c++) {
          const raw = offset ? d.getUint16(slot + offset + (c - start) * 2) : c
          const glyph = raw || !offset ? (raw + delta) & 0xffff : 0
          if (glyph) map.set(c, glyph)
        }
      }
      return map
    }
    throw new Error("The font has no format 4 character map")
  }

  advance(glyph) {
    return this.d.getUint16(this.tables.hmtx + Math.min(glyph, this.widths - 1) * 4)
  }

  /* closed outlines of a glyph in font units, y up; curves are cut into short lines */
  outline(glyph, depth = 0) {
    const known = this.outlines.get(glyph)
    if (known) return known
    const { d, tables } = this
    const loca = (g) =>
      this.long ? d.getUint32(tables.loca + g * 4) : d.getUint16(tables.loca + g * 2) * 2
    let at = tables.glyf + loca(glyph)
    let out = []
    if (loca(glyph) !== loca(glyph + 1) && depth < 6) {
      const contours = d.getInt16(at)
      at += 10
      out = contours < 0 ? this.composite(at, depth) : this.simple(at, contours)
    }
    this.outlines.set(glyph, out)
    return out
  }

  simple(at, contours) {
    const { d } = this
    const ends = Array.from({ length: contours }, (_, i) => d.getUint16(at + i * 2))
    at += contours * 2
    at += 2 + d.getUint16(at)
    const count = ends[contours - 1] + 1
    const flags = []
    while (flags.length < count) {
      const flag = d.getUint8(at++)
      flags.push(flag)
      if (flag & 8) for (let n = d.getUint8(at++); n > 0; n--) flags.push(flag)
    }
    const axis = (short, same) => {
      let v = 0
      return flags.map((flag) => {
        if (flag & short) v += flag & same ? d.getUint8(at++) : -d.getUint8(at++)
        else if (!(flag & same)) {
          v += d.getInt16(at)
          at += 2
        }
        return v
      })
    }
    const xs = axis(2, 16)
    const ys = axis(4, 32)
    let from = 0
    return ends.map((end) => {
      const p = []
      for (let i = from; i <= end; i++) p.push([xs[i], ys[i], flags[i] & 1])
      from = end + 1
      return flatten(p)
    })
  }

  composite(at, depth) {
    const { d } = this
    const out = []
    for (;;) {
      const flags = d.getUint16(at)
      const part = d.getUint16(at + 2)
      at += 4
      const wide = flags & 1
      const [dx, dy] = wide
        ? [d.getInt16(at), d.getInt16(at + 2)]
        : [d.getInt8(at), d.getInt8(at + 1)]
      at += wide ? 4 : 2
      const f = () => {
        at += 2
        return d.getInt16(at - 2) / 16384
      }
      let [a, b, c, e] = [1, 0, 0, 1]
      if (flags & 8) a = e = f()
      else if (flags & 64) [a, e] = [f(), f()]
      else if (flags & 128) [a, b, c, e] = [f(), f(), f(), f()]
      for (const line of this.outline(part, depth + 1))
        out.push(line.map(([x, y]) => [a * x + c * y + dx, b * x + e * y + dy]))
      if (!(flags & 32)) return out
    }
  }

  /* the pair adjustment lookups of the "kern" feature */
  readKerning() {
    const { d } = this
    const base = this.tables.GPOS
    const features = base + d.getUint16(base + 6)
    const lookups = base + d.getUint16(base + 8)
    const wanted = new Set()
    for (let i = 0; i < d.getUint16(features); i++) {
      const at = features + 2 + i * 6
      if (d.getUint32(at) !== 0x6b65726e) continue
      const feature = features + d.getUint16(at + 4)
      for (let k = 0; k < d.getUint16(feature + 2); k++)
        wanted.add(d.getUint16(feature + 4 + k * 2))
    }
    return [...wanted]
      .sort((a, b) => a - b)
      .map((i) => {
        const lookup = lookups + d.getUint16(lookups + 2 + i * 2)
        const type = d.getUint16(lookup)
        const subs = []
        for (let k = 0; k < d.getUint16(lookup + 4); k++) {
          let sub = lookup + d.getUint16(lookup + 6 + k * 2)
          let kind = type
          if (type === 9) {
            kind = d.getUint16(sub + 2)
            sub += d.getUint32(sub + 4)
          }
          if (kind === 2) subs.push(sub)
        }
        return subs
      })
  }

  covered(at, glyph) {
    const { d } = this
    const count = d.getUint16(at + 2)
    if (d.getUint16(at) === 1) {
      for (let i = 0; i < count; i++) if (d.getUint16(at + 4 + i * 2) === glyph) return i
      return -1
    }
    for (let i = 0; i < count; i++) {
      const r = at + 4 + i * 6
      const start = d.getUint16(r)
      if (glyph >= start && glyph <= d.getUint16(r + 2)) return d.getUint16(r + 4) + glyph - start
    }
    return -1
  }

  classOf(at, glyph) {
    const { d } = this
    if (d.getUint16(at) === 1) {
      const i = glyph - d.getUint16(at + 2)
      return i >= 0 && i < d.getUint16(at + 4) ? d.getUint16(at + 6 + i * 2) : 0
    }
    for (let i = 0; i < d.getUint16(at + 2); i++) {
      const r = at + 4 + i * 6
      if (glyph >= d.getUint16(r) && glyph <= d.getUint16(r + 2)) return d.getUint16(r + 4)
    }
    return 0
  }

  kern(left, right) {
    const { d } = this
    const bits = (v) => {
      let n = 0
      for (; v; v &= v - 1) n++
      return n * 2
    }
    let sum = 0
    for (const lookup of this.pairs)
      for (const sub of lookup) {
        const index = this.covered(sub + d.getUint16(sub + 2), left)
        if (index < 0) continue
        const [first, second] = [d.getUint16(sub + 4), d.getUint16(sub + 6)]
        const size = bits(first) + bits(second)
        /* the horizontal advance comes after the two placements */
        const value = (at) => (first & 4 ? d.getInt16(at + bits(first & 3)) : 0)
        if (d.getUint16(sub) === 1) {
          const set = sub + d.getUint16(sub + 10 + index * 2)
          let found = false
          for (let i = 0; i < d.getUint16(set) && !found; i++) {
            const at = set + 2 + i * (2 + size)
            if (d.getUint16(at) !== right) continue
            sum += value(at + 2)
            found = true
          }
          if (found) break
          continue
        }
        const a = this.classOf(sub + d.getUint16(sub + 8), left)
        const b = this.classOf(sub + d.getUint16(sub + 10), right)
        sum += value(sub + 16 + (a * d.getUint16(sub + 14) + b) * size)
        break
      }
    return sum
  }

  /* glyphs with their place on the line, and the width of all, for type of `size` pixels */
  set(text, size) {
    const k = size / this.em
    const glyphs = [...text].map((c) => {
      const glyph = this.map.get(c.codePointAt(0))
      if (glyph === undefined) throw new Error(`The font has no letter for "${c}"`)
      return glyph
    })
    let x = 0
    const placed = glyphs.map((glyph, i) => {
      if (i) x += this.kern(glyphs[i - 1], glyph)
      const at = x * k
      x += this.advance(glyph)
      return { glyph, x: at }
    })
    return { placed, width: x * k, k }
  }
}

/* a TrueType contour: quadratic curves, with a point implied between two control points */
function flatten(points) {
  const n = points.length
  if (n < 2) return []
  const middle = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 1]
  const full = []
  points.forEach((p, i) => {
    full.push(p)
    const next = points[(i + 1) % n]
    if (!p[2] && !next[2]) full.push(middle(p, next))
  })
  const start = full.findIndex((p) => p[2])
  const at = (i) => full[(start + i) % full.length]
  const out = [at(0).slice(0, 2)]
  for (let i = 1; i <= full.length; i++) {
    const p = at(i)
    if (p[2]) {
      out.push(p.slice(0, 2))
      continue
    }
    const [a, b] = [at(i - 1), at(i + 1)]
    for (let s = 1; s <= 8; s++) {
      const t = s / 8
      const u = 1 - t
      out.push([0, 1].map((k) => u * u * a[k] + 2 * u * t * p[k] + t * t * b[k]))
    }
    i++
  }
  return out
}
