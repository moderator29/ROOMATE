# Loading rules

For anyone adding a place, a screen, a model or an animation. The game is opened on a phone, and the flat's freeze on 21 December came from breaking these, not from the network.

## The three steps, and what may be in each

| Step | What belongs in it | Script budget, as served |
|---|---|---|
| The landing | The site. No three.js, no game code before Play is pressed or the page is idle. | 110 KB |
| The shell (`App`) | Boot, title, routing, the player's save. No three.js, no menu, no place. | 580 KB |
| The flat (`FlatScreen`) | What is needed to stand in the flat. Nothing about anywhere else. | 1,500 KB |

Everything downloaded before the player can walk: 8 MB. What follows quietly after: 4 MB. The numbers are `SCRIPT_BUDGETS` and `FIRST_LOAD_BUDGET` in `packages/content/src/perf/budgets.ts`. They go down, not up.

## Adding a place

1. Load it with `loadChunk(() => import(...))` through `apps/client/src/game/places.tsx`. `FlatGame` never imports a place outright. If the place has several parts, make one group file for them, as `airportPlace.ts` does.
2. Draw it in a `Suspense` of its own, so a place on its way never takes down what is on screen.
3. The rest of the game may need to know a place exists (its id, its name). Keep those in a file with no 3D in it, as `commercePlaces.ts` is. Importing the id from the scene file pulls the whole scene into the flat.
4. A place inside `HouseScene` or `StreetScene` is held behind the card until it is ready. A place with a `<Canvas>` of its own mounts `<WorldWarmUp key={place} />` in it if a portal leads there. Without it, the crossing waits 25 seconds.
5. Free what you make: geometry, materials, textures and render targets, in the effect's cleanup. Anything prefiltered is kept per renderer, never per page: a texture dies with its canvas.

## Adding a screen

Export it from `apps/client/src/screens/menus.ts` and add it to `Router` with `menu('Name')`. Never import a screen into `App`, `Router` or the flat. A picture on a menu is a picture: a live canvas needs a reason.

## Doing work without freezing the page

- Nothing over 50 ms in one go on the way in. Work out a thing when it is first used, as the clips in `authorClips.ts` are, not for every raccoon when his model arrives.
- Many copies of a shape: build it once and copy its numbers (`props/shapes.tsx`). Do not build a geometry per part and merge them.
- Copying or measuring a body: pose a clone, never the loaded source.
- Heavy arithmetic goes to a worker, as garment cutting does.

## Models and textures

Limits per kind are `ASSET_BUDGETS` in `packages/content/src/perf/assetBudgets.ts`; `pnpm asset:intake` holds a new model to them and `pnpm asset:check <file.glb> --kind <kind>` measures one already here.

| Kind | Triangles, nearest | Texture side | Whole set |
|---|---|---|---|
| Character | 12,000 | 1024 | 2 MB |
| Small repeated prop | 1,200 | 512 | 250 KB |
| Prop | 2,000 | 1024 | 500 KB |
| Furniture | 5,000 | 1024 | 800 KB |
| Tree | 8,000 | 1024 | 900 KB |
| Building piece | 20,000 | 2048 | 2 MB |

- Geometry is meshopt, textures KTX2 through the intake (`useAssetGLTF`). Phones get the 1k surface sets, never 2k.
- Animation: a new clip in a character file is paid by every player who loads him. Prefer an authored clip, which costs only its keys.
- A replaced file keeps its name safely: hand-named files are cached for a day and re-checked, not for a year.

## The check

```
tools/dev/heavy.sh pnpm build:client
pnpm perf:chunks
```

It opens every script file of the build on its own, and fails if one breaks as it runs or if a step is over its script budget. Run it on any branch that adds an import, a place or a screen: type checks and unit tests cannot see either fault. For the downloads as well, take the render lock and run `pnpm perf:first-load`.
