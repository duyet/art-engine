/* A hash of everything a picture asks the canvas to do. It needs no canvas and does not depend on how one
   smooths an edge, so the pins hold on every machine. The numbers in pictures.json come from the
   AnyRouter repository, where this function was first written: keep it as it is. */
import { createHash } from "node:crypto"

const SIZE = { w: 240, h: 135 }

export function drawing(create, options) {
  const hash = createHash("sha1")
  const word = (v) =>
    typeof v === "number"
      ? String(Math.round(v) || 0)
      : typeof v === "string" || typeof v === "boolean"
        ? String(v)
        : Array.isArray(v)
          ? v.map(word).join()
          : "o"
  const canvas = (width, height) => {
    const state = {}
    const image = (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) })
    const ctx = new Proxy(state, {
      get: (_, name) => {
        if (name in state) return state[name]
        if (name === "createImageData") return image
        if (name === "getImageData") return (_x, _y, w, h) => image(w, h)
        return (...args) => {
          hash.update(`${name}(${args.map(word).join()});`)
          const data = args[0]?.data
          if (name === "putImageData" && data) hash.update(data.filter((_v, i) => i % 97 === 0))
          return { addColorStop: (at, c) => hash.update(`${at.toFixed(2)}${c}`) }
        }
      },
      set: (_, name, value) => {
        state[name] = value
        hash.update(`${name}=${word(value)};`)
        return true
      },
    })
    return { width, height, getContext: () => ctx }
  }
  const main = canvas(SIZE.w, SIZE.h)
  create({ ...options, ...SIZE, createCanvas: canvas }).frame(main.getContext("2d"))
  return hash.digest("hex").slice(0, 12)
}
