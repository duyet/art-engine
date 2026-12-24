import type { ArtOptions, CanvasLike, CardOptions, Logo, Site } from "../src/index.js"

export interface PlateOptions extends ArtOptions {
  w: number
  h: number
  /** Picks the plate, its palette and its seed. Leave it out to set those yourself. */
  slug?: string
  /** "neutral" when left out. */
  site?: Site
  /** The newest when left out. */
  edition?: number
  /** A plate by name, instead of the one the slug picks. */
  subject?: string
  /** A full canvas library's; the families before the plates need one. */
  createCanvas?: (w: number, h: number) => CanvasLike
}
export interface Pixels {
  width: number
  height: number
  /** RGBA. */
  data: Uint8ClampedArray
}
export function drawPlate(options: PlateOptions): Pixels
/** `colors` (2 to 256) makes a file several times smaller. */
export function renderPlate(options: PlateOptions & { colors?: number }): Buffer
/** A post card as a PNG. `maxColors` (2 to 256) makes a file several times smaller. */
export function renderCard(options: CardOptions & { maxColors?: number }): Buffer
export function encodePng(pixels: Pixels, options?: { colors?: number }): Buffer
/** A logo from an SVG made of filled paths. Throws on anything it would draw wrong. */
export function readLogo(svg: string, options?: { fill?: string }): Logo
/** Adds a TrueType font under a family name, for `fontFamily` and `plateFont`. */
export function registerFont(family: string, bytes: Uint8Array): void
/** The small canvas plates and cards are drawn on: filled shapes and lettering only. */
export function createCanvas(w: number, h: number): CanvasLike
