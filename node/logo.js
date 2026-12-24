/* Reads a plain one-colour SVG logo: its paths and their transforms. Anything it cannot draw is an error,
   so a logo is never drawn wrong without a word. */
const attributes = (tag) =>
  Object.fromEntries([...tag.matchAll(/([\w:-]+)\s*=\s*"([^"]*)"/g)].map((m) => [m[1], m[2]]))
const times = ([a, b, c, d, e, f], [g, h, i, j, k, l]) => [
  a * g + c * h,
  b * g + d * h,
  a * i + c * j,
  b * i + d * j,
  a * k + c * l + e,
  b * k + d * l + f,
]
const ONE = [1, 0, 0, 1, 0, 0]
function matrixOf(text = "") {
  let m = ONE
  for (const [, name, inside] of text.matchAll(/(\w+)\s*\(([^)]*)\)/g)) {
    const v = inside
      .trim()
      .split(/[\s,]+/)
      .map(Number)
    if (name === "translate") m = times(m, [1, 0, 0, 1, v[0], v[1] ?? 0])
    else if (name === "scale") m = times(m, [v[0], 0, 0, v[1] ?? v[0], 0, 0])
    else if (name === "matrix") m = times(m, v)
    else throw new Error(`The logo uses the transform "${name}", which is not supported`)
  }
  return m
}

/* { d, viewBox, matrix, fill? } for the `logo` of a card. `fill` overrides the ink of the card. */
export function readLogo(svg, { fill } = {}) {
  const source = svg
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<(style|title|desc|metadata|defs)\b[\s\S]*?<\/\1>/g, "")
  const stack = [ONE]
  const found = []
  let viewBox
  for (const [tag, close, name, , self] of source.matchAll(
    /<(\/?)([a-zA-Z]+)((?:[^>"]|"[^"]*")*?)(\/?)>/g,
  )) {
    if (close) {
      if (name === "g") stack.pop()
      continue
    }
    const a = attributes(tag)
    if (name === "svg")
      viewBox = a.viewBox?.split(/[\s,]+/).map(Number) ?? [
        0,
        0,
        parseFloat(a.width),
        parseFloat(a.height),
      ]
    else if (name === "g") {
      if (!self) stack.push(times(stack.at(-1), matrixOf(a.transform)))
    } else if (name === "path") {
      if (a.fill === "none")
        throw new Error("The logo has stroked paths; pass one with filled paths")
      if (a["fill-rule"] === "evenodd")
        throw new Error("The logo uses fill-rule evenodd, which is not supported")
      found.push({ d: a.d, matrix: times(stack.at(-1), matrixOf(a.transform)) })
    } else throw new Error(`The logo uses <${name}>; pass one made only of <path>`)
  }
  if (!found.length || !viewBox || viewBox.length !== 4 || viewBox.some((v) => !Number.isFinite(v)))
    throw new Error("The logo needs a viewBox and at least one <path>")
  const same = found.every((p) => p.matrix.join() === found[0].matrix.join())
  if (!same)
    throw new Error("The paths of the logo have different transforms, which is not supported")
  return {
    viewBox,
    matrix: found[0].matrix,
    d: found.map((p) => p.d).join(" "),
    ...(fill ? { fill } : {}),
  }
}
