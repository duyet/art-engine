import { canopy, digest, sandpile, veins } from "./emergent.js"
import { crossing, harvest, terraces } from "./fields.js"
import { current, orchard, pond } from "./orchard.js"
import {
  assistant,
  balance,
  bonfire,
  camera,
  coffee,
  flowerbed,
  lanterns,
  lines,
  redact,
  scale,
  unfold,
  village,
} from "./pages.js"
import { keys, news, pigeonholes, plots, sandbox, shelves } from "./sites.js"

/* every painted scene by its subject; what each stands for is in PAINTED in meaning.js, in the same order */
export const SCENES = {
  orchard,
  current,
  pond,
  terraces,
  harvest,
  crossing,
  keys,
  plots,
  shelves,
  news,
  sandbox,
  pigeonholes,
  scale,
  unfold,
  redact,
  camera,
  flowerbed,
  village,
  bonfire,
  coffee,
  balance,
  lines,
  assistant,
  lanterns,
  veins,
  digest,
  sandpile,
  canopy,
}
