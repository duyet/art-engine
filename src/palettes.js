/* Turns five colours, dark to light, and an accent into a palette for each of the four cover families.
   AnyRouter's own palettes come from here, and so does a card in a model lab's colours. */
import { contrast, until } from "./brand.js"
import { mix } from "./core.js"

export function paletteFrom([c0, c1, c2, c3, c4], accent = c3) {
  return {
    cells: { tissue: [c0, c1, c2, c3, c4], wall: mix(c4, c3, 0.25), stain: c0, spot: accent },
    dial: { left: mix(c0, c1, 0.55), right: c2, ink: c4, face: mix(c0, c1, 0.25), accent },
    grain: { back: c4, colors: [c0, mix(c1, c2, 0.4), c2, c3] },
    collage: {
      flat: [c2, c3, mix(c1, c2, 0.5), mix(c4, c3, 0.35), accent],
      dark: c0,
      graph: mix(c4, c3, 0.3),
      stone: mix(c3, c4, 0.35),
      shell: c4,
      ink: c0,
      accent,
    },
  }
}

/* AnyRouter: a deep ground, one bright hue and butter light. The butter is in all five, so they read as one set */
export const GLOW = {
  Amber: paletteFrom(["#1a0a03", "#5a2003", "#bb4d00", "#f2a23c", "#fbeba7"], "#e4572e"),
  Copper: paletteFrom(["#1c0708", "#5b1616", "#b5382a", "#f08a5d", "#fde2b3"], "#f2b03c"),
  Indigo: paletteFrom(["#0b0d2a", "#1f2566", "#3f4fc4", "#8ea2f5", "#fbeec2"], "#f2a23c"),
  Teal: paletteFrom(["#04191b", "#0b4146", "#14808a", "#6cc5b9", "#fbeec2"], "#f28a3c"),
  Plum: paletteFrom(["#1b0720", "#4d1650", "#9a3486", "#e88bb0", "#fdeac4"], "#f2a23c"),
}

/* The papers and inks of the "plate" family; the roles are in press.js. `paper` lies under a card's type, so it is light
   enough for dark ink and never white. Each set has one light, one warm, one cool and one deep panel, and one accent. */
const papers = (paper, pale, tint, second, deep, spot) => ({
  paper,
  pale,
  tint,
  second,
  deep,
  ink: mix("#1b1814", deep, 0.22),
  chalk: mix("#f5eedb", paper, 0.18),
  spot,
})
export const PAPERS = {
  /* AnyRouter */
  Butter: papers("#f2dd9c", "#fbf6e3", "#e7b25a", "#9cc0b6", "#24435f", "#c5452a"),
  Sage: papers("#c3d8cb", "#f6f3e4", "#f1d988", "#86aed0", "#1d4640", "#d0522e"),
  Sky: papers("#b7d0e6", "#f7f4e9", "#f3dd96", "#93b89f", "#1c3d6e", "#cf5530"),
  Clay: papers("#edc2a2", "#faf2e1", "#e4b14e", "#8fb5b6", "#54262f", "#b63a2b"),
  Lilac: papers("#d3c8e6", "#f8f3ea", "#f1d286", "#9dbbd8", "#3a2d66", "#d2563a"),
  Fern: papers("#bcd2a0", "#f7f4e2", "#f3e09c", "#e7b49a", "#22472f", "#c6462b"),
  /* duyet.net */
  Kraft: papers("#dccfb9", "#f5eede", "#cdaf84", "#9db3ab", "#43301f", "#b5472b"),
  Stone: papers("#d3cdc0", "#fcf8ea", "#f5dd95", "#aabab2", "#2b333d", "#bf492c"),
  Cyanotype: papers("#c9d8e2", "#f5f3e9", "#e2cf9f", "#a3c2d6", "#174678", "#c4502f"),
  Lichen: papers("#d3dabc", "#f6f3e3", "#b7c58b", "#e3c795", "#2a4130", "#b94a2a"),
  "Madder rose": papers("#e9cdc4", "#faf3e8", "#dda796", "#a9c1c6", "#552834", "#a93a35"),
  "Slate blue": papers("#cbd2e0", "#f6f3ea", "#e9ca8a", "#9fb3cf", "#28304f", "#c4552f"),
  /* neutral: for a page of no brand */
  Linen: papers("#ddd8cc", "#f7f4ea", "#d9c08e", "#a9b7b3", "#33383a", "#b4492d"),
  Mist: papers("#cdd8d8", "#f5f4ec", "#e0cb96", "#a3b9c2", "#26404a", "#bf5230"),
  Moss: papers("#d0d6c0", "#f5f3e5", "#dfc688", "#a7bba0", "#2f3f33", "#b84d2d"),
  Rosewood: papers("#e2d0c6", "#f8f2e7", "#dcb58e", "#abbcbb", "#46302f", "#ad4330"),
}

/* One box of paint for everything painted: gold, cream, red, leaf and sky hardly change, so all sites look like one hand.
   Only the ground does. paper, ink, chalk and spot are the same paints under the names a card uses. */
export const coat = (ground, deep, more = {}) => {
  const box = {
    ground,
    deep,
    gold: "#d9a441",
    cream: "#f7ecd2",
    red: "#d8402a",
    leaf: "#2c5a3c",
    sky: "#8fb4ec",
    ...more,
  }
  return { ...box, paper: box.cream, ink: deep, chalk: box.cream, spot: box.red }
}
export const COATS = {
  Cobalt: coat("#3560c4", "#121a33"),
  Night: coat("#1f2f63", "#0d1228", { sky: "#7f9fe0" }),
  Lagoon: coat("#1f6f78", "#0c2429", { sky: "#8fcfd0" }),
  Madder: coat("#b8352a", "#2a0f16", { red: "#f0783a", sky: "#f2a99a", leaf: "#274a3a" }),
}

/* The same box on a ground mixed from a brand's own color, for a post about somebody else's product. The ground stays deep
   enough for cream type and light enough to part from the shade. */
export const coatFor = (brand) => {
  const dark = until(brand, "#0a0d16", (c) => contrast(c, "#f7ecd2") >= 4.6)
  const ground = until(dark, "#ffffff", (c) => contrast(c, "#0a0d16") >= 1.7)
  return coat(ground, mix(ground, "#07090f", 0.8), { sky: mix(ground, "#ffffff", 0.52) })
}
