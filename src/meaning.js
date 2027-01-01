/* What each plate stands for, and which plate a subject gets. The caption is the hidden meaning in one line; `counts` says
   what a fact changes in the drawing. A fact that is not known leaves the drawing its own number. */
export const MEANING = {
  compass: {
    caption: "Many bearings, one needle: a route is chosen, not guessed.",
    counts: "marked bearings = choices on offer",
  },
  columns: {
    caption: "Every provider is a column, and they hold up one roof.",
    counts: "columns = providers",
  },
  arch: {
    caption: "Many stones lean on one keystone, and it holds them all.",
    counts: "stones, always odd",
  },
  shell: {
    caption: "It keeps every room it has lived in: a context window, with one thread through it.",
    counts: "rooms = 6 at 32K of context, two more each time it doubles",
  },
  leaf: {
    caption: "One stem feeds every cell: one key, every model.",
    counts: "pairs of veins",
  },
  delta: {
    caption: "One river, many mouths: a request finds its way to the sea.",
    counts: "mouths = kinds of input",
  },
  orrery: {
    caption: "Bodies of every size keep to one centre: models round one endpoint.",
    counts: "bodies",
  },
  astrolabe: {
    caption: "One plate reads the whole sky: everything has a place you can measure.",
    counts: "stars on the net",
  },
  junction: {
    caption: "The straight track is shut, so the points send the train round: failover.",
    counts: "tracks",
  },
  switchboard: {
    caption: "Any line can be put through to any other, by one operator.",
    counts: "cords = steps to run",
  },
  knot: {
    caption: "It looks like many cords. Follow it: it is one.",
    counts: "crossings, always odd",
  },
  contour: {
    caption: "The red path is worked out, not drawn: the cheapest way over these hills.",
    counts: "summits",
  },
  lens: {
    caption: "Any kind of input goes in, and one point comes out.",
    counts: "rays = kinds of input",
  },
  sky: {
    caption: "The weather changes by itself; the blocks hold still, as a gateway does.",
    counts: "blocks",
  },
  diptych: {
    caption: "Two materials under one edge: what goes in and what comes out.",
    counts: "the cut = input's part of the price, or the share a number states",
  },
  tesserae: {
    caption: "No stone is the picture. Together they are: tokens.",
    counts: "lit stones",
  },
  lock: {
    caption: "Only the right key lifts every pin to the line: bring your own.",
    counts: "pins",
  },
  moon: {
    caption: "One unbroken line draws all of it, and it comes round every month: credit.",
    counts: "phases below it",
  },
}
export const SUBJECTS = Object.keys(MEANING)

/* The first row with a word of the slug or title decides; a slug with none is picked by its hash.
   This list belongs to the editions that use it: once one is published, never edit it. */
export const WORDS = [
  ["byok key keys keychain password secret", "lock"],
  ["failover fallback retry outage uptime reroute migrate migration", "junction"],
  [
    "mcp tool tools plugin connect connector webhook integration bot assistant cli terminal",
    "switchboard",
  ],
  ["price pricing plan plans month monthly credit credits billing", "moon"],
  ["cheap cheaper cheapest cost costs save savings latency speed faster fastest", "contour"],
  ["context memory cache caching window", "shell"],
  ["embed embedding embeddings search rag benchmark leaderboard eval evals", "astrolabe"],
  ["provider providers upstream upstreams partner partners", "columns"],
  ["route router routing choose which compare", "compass"],
  ["agent agents fleet swarm team", "orrery"],
  ["models catalog library", "leaf"],
  ["build building built launch architecture platform", "arch"],
  ["stream streaming pipeline kafka data etl", "delta"],
  ["code token tokens tokenizer", "tesserae"],
  ["image images vision multimodal", "lens"],
]
const BY_WORD = new Map(
  WORDS.flatMap(([words, subject]) => words.split(" ").map((w) => [w, subject])),
)
const RANK = WORDS.map(([, subject]) => subject)

/* the subject that a slug or a title names, if any */
export function subjectOf(text) {
  const found = text
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .map((w) => BY_WORD.get(w))
    .filter(Boolean)
  return found.sort((a, b) => RANK.indexOf(a) - RANK.indexOf(b))[0]
}

/* The same for the painted scenes, a list of their own: the plates and their words are frozen. */
export const PAINTED = {
  orchard: {
    caption: "One branch feeds every fruit on it: one key, every model.",
    counts: "fruits = models or parts",
  },
  current: {
    caption: "The red thread never stops at a stone: a request finds the way past what is down.",
    counts: "stones = what it gets round",
  },
  pond: {
    caption: "Leaves of every size share one water: many hands, one pool.",
    counts: "leaves = members",
  },
  terraces: {
    site: "cv.duyet.net",
    ground: "Cobalt",
    caption: "Each step holds its water and feeds the next: a pipeline, built by hand.",
    counts: "steps",
  },
  harvest: {
    caption: "The wind moves everything but the tree: what stays when the tools change.",
    counts: "nothing",
  },
  crossing: {
    caption: "A small boat and one light to steer by: starting before the map is done.",
    counts: "nothing",
  },
  /* one scene for one site: what it does, drawn */
  keys: {
    site: "anyrouter.dev",
    ground: "Cobalt",
    caption:
      "One key, a way to every door; the dark one is passed by. One key, every model, and failover.",
    counts: "doors = models or providers",
  },
  plots: {
    site: "duyet.net",
    ground: "Cobalt",
    caption:
      "A field in rows and columns, tended by small agents: data platforms and the agents on them.",
    counts: "columns",
  },
  shelves: {
    site: "kb.duyet.net",
    ground: "Lagoon",
    caption:
      "Every shelf is full, and a thread runs from note to note: knowledge, written down and linked.",
    counts: "linked notes",
  },
  news: {
    site: "aidr.today",
    ground: "Madder",
    caption:
      "The day's paper with its stories in order, and the talk about it. One voice is the AI.",
    counts: "ranked stories",
  },
  sandbox: {
    site: "oma.duyet.net",
    ground: "Night",
    caption: "Whatever the agent builds, it builds inside the box.",
    counts: "nothing",
  },
  pigeonholes: {
    site: "agentstate.app",
    ground: "Night",
    caption:
      "One wall all the agents share: talks, tokens and state, and a lock on what somebody holds.",
    counts: "columns",
  },
  scale: {
    site: "scaleofuniverse",
    ground: "Night",
    caption: "An atom, a cell, a person, a world, a star, a galaxy: one path out.",
    counts: "nothing",
  },
  unfold: {
    site: "oneni.vn",
    ground: "Night",
    caption: "Ex uno omnia: everything opens out of one point.",
    counts: "nothing",
  },
  redact: {
    site: "shott.duyet.net",
    ground: "Lagoon",
    caption: "A screenshot on a backdrop, and a brush over the lines that stay private.",
    counts: "hidden lines",
  },
  camera: {
    site: "photos.duyet.net",
    ground: "Lagoon",
    caption: "A whole landscape in one lens, and the prints behind it.",
    counts: "nothing",
  },
  flowerbed: {
    site: "insights.duyet.net",
    ground: "Cobalt",
    caption: "A flower bed that is a chart: every stalk is a day, and the thread is the trend.",
    counts: "days",
  },
  village: {
    site: "homelab.duyet.net",
    ground: "Night",
    caption: "A few houses on one wire, built like server racks: the machines at home.",
    counts: "houses = machines",
  },
  bonfire: {
    site: "burn.duyet.net",
    ground: "Night",
    caption: "A fire fed with coins: tokens, burned.",
    counts: "nothing",
  },
  coffee: {
    site: "tip.duyet.net",
    ground: "Madder",
    caption: "A cup of coffee among the branches it came from: thank you.",
    counts: "nothing",
  },
  balance: {
    site: "x-algo.duyet.net",
    ground: "Night",
    caption: "Forty likes on one side, one copied link on the other.",
    counts: "hearts = likes that weigh one link",
  },
  lines: {
    site: "ai-percentage.duyet.net",
    ground: "Cobalt",
    caption: "Lines of a program, warm where an agent wrote them and cool where a pencil did.",
    counts: "the share of lines the agent wrote",
  },
  assistant: {
    site: "agent-assistant.duyet.net",
    ground: "Lagoon",
    caption: "An agent at its desk, with the list, the letters and an idea.",
    counts: "nothing",
  },
  lanterns: {
    site: "llm-timeline.duyet.net",
    ground: "Night",
    caption:
      "Lanterns on one string in the order they were hung: releases, and the newest is the brightest.",
    counts: "lanterns = releases",
  },
  /* scenes that nobody composed: a few rules run, and the picture is what comes of it (living/philosophy.md) */
  veins: {
    caption:
      "Ways that are used grow wide, and when a door is shut the net finds a way round: a gateway that routes.",
    counts: "doors = models or providers",
  },
  digest: {
    caption: "Everyone talks at once, doubt fades, and a few lines are left to read.",
    counts: "lines that are left",
  },
  sandpile: {
    caption: "The sand topples as it likes, and nothing that happens in the box leaves the box.",
    counts: "places where the sand falls",
  },
  canopy: {
    caption:
      "A tree that is not told its shape: it grows to the light, and carries what it reached.",
    counts: "fruits",
  },
}

/* The words that pick a painted scene, as WORDS does for the plates. It belongs to the painted editions. */
export const PAINTED_WORDS = [
  ["sandbox sandboxes container containers isolation isolated", "sandbox"],
  ["byok key keys keychain password", "keys"],
  ["failover fallback retry outage uptime reroute route router routing", "current"],
  ["private privacy secret secrets redact screenshot security zdr", "redact"],
  ["pool share shared community", "pond"],
  ["state memory session sessions lease lock queue cache caching", "pigeonholes"],
  ["compare comparison vs versus benchmark benchmarks eval evals ranking weights", "balance"],
  ["price pricing cost costs cheap cheaper token tokens burn credit credits billing", "bonfire"],
  ["release releases launch launched timeline", "lanterns"],
  ["kubernetes k8s k3s homelab server servers cluster node nodes selfhost", "village"],
  ["news digest newsletter media", "news"],
  ["knowledge docs note notes wiki book books reading rag search library", "shelves"],
  ["agent agents assistant bot bots claude codex chatbot mcp", "assistant"],
  ["code coding programming typescript python rust javascript vibe", "lines"],
  ["clickhouse data warehouse table tables sql spark etl database platform", "plots"],
  ["analytics metrics dashboard monitoring traffic insights usage observability", "flowerbed"],
  ["photo photos camera travel image images vision", "camera"],
  ["model models catalog providers provider", "orchard"],
  ["pipeline kafka stream streaming airflow", "terraces"],
  ["coffee thanks support", "coffee"],
]
const BY_PAINTED = new Map(
  PAINTED_WORDS.flatMap(([words, scene], i) => words.split(" ").map((w) => [w, [i, scene]])),
)
/* the scene that a slug or a title names, if any */
export function sceneOf(text) {
  const found = text
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .flatMap((w) => (BY_PAINTED.has(w) ? [BY_PAINTED.get(w)] : []))
  return found.sort((a, b) => a[0] - b[0])[0]?.[1]
}
