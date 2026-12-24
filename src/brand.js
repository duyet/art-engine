/* Mixes a full set of plate colours from one brand colour, for a post about somebody else's product. */
import { max, min, mix, rgb } from "./core.js"

const NIGHT = "#0a0d16"
const WARM = "#fbf8f0"
const PEBBLE = "#c9c4b6"
const luminance = (hex) =>
  rgb(hex)
    .map((v) => v / 255)
    .map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
    .reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0)
export const contrast = (a, b) => {
  const [x, y] = [luminance(a), luminance(b)]
  return (max(x, y) + 0.05) / (min(x, y) + 0.05)
}
/* the first step from `from` toward `to` that passes; `to` itself when none does */
export const until = (from, to, passes) => {
  for (let t = 0; t < 1; t += 0.04) {
    const c = mix(from, to, t)
    if (passes(c)) return c
  }
  return to
}

/* `accent` is a second colour of the brand. `dark` sets the type on the deep panel, for a brand whose own pages are dark. */
export function brandPalette(brand, { accent = brand, dark = false } = {}) {
  for (const c of [brand, accent])
    if (!/^#[0-9a-f]{6}$/i.test(c)) throw new Error(`Not a #rrggbb color: "${c}"`)
  const other = contrast(accent, brand) > 1.15 ? accent : brand
  /* never plain black, and dark enough for light type */
  const deep = until(mix(brand, NIGHT, 0.74), "#000000", (c) => luminance(c) <= 0.045)
  const ink = mix("#161412", deep, 0.4)
  /* light enough for the ink that crosses every panel */
  const soft = (c, y) =>
    until(mix(c, PEBBLE, 0.12), WARM, (m) => luminance(m) >= y && contrast(m, ink) > 6)
  const lifted = until(brand, WARM, (c) => contrast(c, deep) >= 2.1)
  return {
    paper: soft(mix(WARM, brand, 0.17), 0.5),
    pale: mix(WARM, brand, 0.06),
    tint: soft(other, 0.6),
    second: soft(mix(brand, PEBBLE, 0.3), 0.36),
    deep,
    ink,
    chalk: mix(WARM, brand, 0.05),
    spot: until(lifted, NIGHT, (c) => contrast(c, WARM) >= 1.9),
    side: dark ? "deep" : "paper",
  }
}
