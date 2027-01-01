export type Family = "cells" | "dial" | "grain" | "collage"
/** `plate`: engraved and painted plates on panels of different paper. */
export type Pattern =
  Family | "plate" | "gouache" | "curve" | "growth" | "field" | "tiling" | "chaos"
export type Site = "anyrouter" | "duyet" | "neutral"
/** Hex colours under the names one family's drawings use; see `palettes` in PATTERNS. */
export type Palette = Record<string, string | string[]>
/** Every colour a plate is mixed from, by role. `paper` lies under a card's type. */
export type PlatePalette = Record<
  "paper" | "pale" | "tint" | "second" | "deep" | "ink" | "chalk" | "spot",
  string
>
/** The roles in the order their weights are stored. */
export const ROLES: readonly (keyof PlatePalette)[]
/** What a post knows that its plate can show. Leave out what is not known: nothing is guessed. */
export interface PlateFacts {
  /** What the subject counts; see `counts` in MEANING. */
  n?: number
  /** `diptych`: where the cut stands. `lines`: the part an agent wrote. 0 to 1. */
  share?: number
}
/** The hidden meaning of each plate, in one line, and what a fact changes in it. */
export const MEANING: Record<string, { caption: string; counts: string }>
export const SUBJECTS: readonly string[]
/** The same for the painted scenes, the `gouache` family. */
export const PAINTED: Record<
  string,
  { caption: string; counts: string; site?: string; ground?: string }
>
/** Words of a slug or title, and the painted scene each picks. */
export const PAINTED_WORDS: readonly (readonly [words: string, scene: string])[]
/** The painted scene the words of a slug or title name, if any. */
export function sceneOf(text: string): string | undefined
/** The one picture of a site, by its domain ("aidr.today"); `site` in PAINTED lists them. */
export function siteArt(site: string): Cover
/** The paints of the `gouache` family on a ground mixed from a brand's own color (#rrggbb). */
export function coatFor(brand: string): Record<string, string>
/** Words of a slug or title, and the subject each picks. */
export const WORDS: readonly (readonly [words: string, subject: string])[]
/** The subject the words of a slug or title name, if any. */
export function subjectOf(text: string): string | undefined

export interface PatternInfo {
  name: string
  /** The moment, in seconds, a still picture shows. */
  still: number
  variants: Record<string, { name: string; note: string }>
  palettes: Record<string, Palette>
}
export const PATTERNS: Record<Pattern, PatternInfo>

export interface Cover {
  pattern: Family | "plate" | "gouache"
  variant: string
  palette: string
  seed: number
}
export interface CoverOptions {
  site?: Site
  /** Which frozen list to pick from. Leave it out unless the slug was published with another one. */
  edition?: number
}
/** The newest edition per site, for things made today. Store the number with what you publish. */
export const LATEST: Readonly<Record<Site, number>>
/** The same slug, site and edition give the same picture for ever. */
export function coverFor(slug: string, options?: CoverOptions): Cover
/** The colour to show until the picture is drawn, and a paper and ink for type beside it. */
export function coloursOf(cover: { pattern: Pattern; palette: string | Palette }): {
  plain: string
  paper: string
  ink: string
}
export function hashOf(text: string): number
/** A palette per family from five hex colours, dark to light, and an accent. */
export function paletteFrom(colours: readonly string[], accent?: string): Record<Family, Palette>

/** The part of a 2D canvas the engine needs. A browser canvas and `@napi-rs/canvas` both fit. */
export interface CanvasLike {
  width: number
  height: number
  // biome-ignore lint/suspicious/noExplicitAny: each canvas library has its own context type
  getContext(type: "2d"): any
}
export interface ArtOptions {
  pattern?: Pattern
  variant?: string
  palette?: string | Palette
  seed?: number
  /** 0 (none) to 1 (heavy). */
  grain?: number
  /** An element on top of the canvas; dials centre behind it. */
  card?: { x: number; y: number; w: number; h: number } | null
  /** Plates: numbers to encode in the drawing. */
  facts?: PlateFacts
  /** Plates: draw bare paper of this role instead of a picture, to set type on. */
  ground?: keyof PlatePalette | "ground"
  /** Plates: pixels per unit, when the canvas is scaled. `draw` sets it. */
  scale?: number
  /** Font of the dial numerals. */
  font?: string
}
export interface CreateOptions extends ArtOptions {
  w: number
  h: number
  /** Needed outside a browser. */
  createCanvas?: (w: number, h: number) => CanvasLike
}
/** Draws one still frame at a time; runs in Node with any canvas library. */
export function create(options: CreateOptions): {
  still: number
  // biome-ignore lint/suspicious/noExplicitAny: each canvas library has its own context type
  frame(ctx: any, t?: number): void
  setGrain(grain: number): void
}
/** Draws into a canvas in the page and animates it. Returns a function that stops it. */
export function draw(
  canvas: HTMLCanvasElement,
  options?: ArtOptions & { animate?: boolean; time?: number },
): () => void

// ── Cards ───────────────────────────────────────────────────────────────────

/** The colours of a card: a plate's, and which panel the type stands on. */
export type CardColors = PlatePalette & { side?: "paper" | "deep" | "ground" }
/** A full set of colours from one brand colour (#rrggbb), for a post about somebody else's product. */
export function brandPalette(
  brand: string,
  options?: {
    /** A second colour of the brand. */
    accent?: string
    /** Light type on the deep panel, for a brand whose own pages are dark. */
    dark?: boolean
  },
): CardColors

/** A one-colour logo as SVG path data. `readLogo` in the Node entry makes one from an SVG file. */
export interface Logo {
  d: string
  /** x, y, width, height. */
  viewBox: readonly [number, number, number, number] | readonly number[]
  /** What the SVG's transform does to the path: a, b, c, d, e, f. */
  matrix?: readonly number[]
  /** The ink of the card when left out. */
  fill?: string
}
export interface Preset {
  /** Whose editions and palettes the picture is picked from. */
  site: Site
  name?: string
  logo?: Logo
}
export const PRESETS: Record<"anyrouter" | "duyet" | "neutral", Preset>
export type CardSize = "og" | "thumb" | "square" | "portrait"
export const CARD_SIZES: Record<CardSize, { w: number; h: number }>

export interface CardOptions {
  title: string
  /** One line under the title. */
  line?: string
  /** What picks the picture; made from the title when left out. Pass it when a title may change. */
  slug?: string
  /** "neutral" when left out. */
  preset?: keyof typeof PRESETS | Preset
  /** "og" (1200x630) when left out. */
  size?: CardSize | { w: number; h: number }
  /** The newest when left out. Store the number you used. */
  edition?: number
  /** A plate by name, instead of the one the slug picks. */
  subject?: string
  /** A domain from PAINTED: the card shows that site's own scene on its own ground. */
  siteArt?: string
  /** What the plate shows. Only numbers that are true, best ones printed on the card. */
  facts?: PlateFacts
  /** Up to four big figures. */
  numbers?: readonly { label: string; value: string }[]
  /** The logo of whoever the post is about, beside the house mark. */
  logo?: Logo
  /** Painted cards: what the type stands on. The ground of the picture when left out. */
  side?: "paper" | "deep" | "ground"
  colors?: CardColors
  /** 0 to 1; 0.75 when left out. */
  grain?: number
  /** CSS families of the type; load them before you draw. Geist when left out. */
  fontFamily?: string
  /** CSS families of the lettering on the plate. Instrument Serif when left out. */
  plateFont?: string
  createCanvas?: (w: number, h: number) => CanvasLike
}
export interface Box {
  x: number
  y: number
  w: number
  h: number
}
export interface CardLayout {
  w: number
  h: number
  slug: string
  edition: number
  preset: Preset
  cover: Cover
  colors: CardColors
  art: Box
  type: Box
}
/** What a card will be, without drawing it: the slug, edition and plate to store beside it. */
export function layoutCard(options: CardOptions): CardLayout
/** Draws a card, and gives the canvas the card's size. Throws when the words do not fit. */
export function drawCard(canvas: CanvasLike, options: CardOptions): CardLayout
