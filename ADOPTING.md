# Moving the two sites to this repository

Both repositories hold a copy of `src/`. Here the drawings are the same; `node scripts/compare.js <their packages/art/src>` proves it, and it should say `0 differ` before and after the move.

## Get the package

It is private and not on npm. Two ways:

- **Git dependency**: `"@duyet/art-engine": "github:duyet/art-engine#<commit>"`. Every machine and build that installs needs read access to the repository (a deploy key or token). Pin a commit, never a branch.
- **Vendored**: `npm pack` here, commit the `.tgz` there and depend on `file:`. No access is needed at install time. Good when the site's build must not hold a token.

If the repository becomes public, the first way needs no token.

## anyrouter

1. Run the comparison on `packages/art/src`.
2. Add the package to the root and to every package that imports the engine.
3. Point imports of `packages/art/src/index.js` at `@duyet/art-engine`, and imports of a single file at `@duyet/art-engine/src/<file>.js`. They are in `scripts/` (`build-post-art.ts`, `build-lab-themes.ts`, `lib/art-picture.ts`, `lib/art-card.ts`, `lib/plate-card.ts`) and in tests. `packages/lib/src/og` only names the folder in comments.
4. Keep `@napi-rs/canvas` in `lib/art-picture.ts`. With it the pixels do not change at all, and edition 1 needs it.
5. Do not rebuild `public/post-art/`: its files are frozen and pinned.
6. Delete `packages/art`, change the pointers in `docs/kb/ui/code-drawn-art-engine.md`, and run the art tests, the typecheck and `check:app-boundaries`.

Lab strips, charts and code cards stay there and go on using the engine.

## duyet/monorepo

This is about the branch `claude/plate-art`.

1. Run the comparison on `packages/art/src`.
2. In `packages/art` delete `src/`, `node/canvas.ts` and the fonts. Keep `node/posts.ts`: how neighbours in a list are spread belongs to the blog. Import `coverFor`, `hashOf` and `SUBJECTS` from `@duyet/art-engine`.
3. In `node/render.ts` replace the small canvas and the lettering through sharp:
   ```js
   import { drawPlate } from "@duyet/art-engine/node"
   const { data } = drawPlate({ pattern: "plate", ...cover, w, h })
   return sharp(data, { raw: { width: w, height: h, channels: 4 } })
   ```
   Plates without lettering come out the same to the pixel. On the others the edges of a few letters change.
4. Share cards: `renderCard({ preset: "duyet", title, slug, edition: 3, maxColors: 128 })`. The slug has to be the last part of the post's path, and where `platesFor` moved a post to another plate pass that as `subject`. The type is set a little differently from the present card, so look at some before switching; or keep `renderPlateCard` as it is.
5. Raise `PLATES_VERSION` in `apps/blog/scripts/generate-covers.ts` and compare a few posts with the live site.

## After that

Change drawings only here. A site picks up a change by moving its pinned commit, and new posts get it by passing the new edition.
