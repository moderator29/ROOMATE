# Performance budgets

Written by `pnpm perf:budgets` and `pnpm perf:first-load` (`tools/perf/`). Do not edit by hand: change the code or the budgets and run them again.

## How a lane uses this

1. **Add your place** to `tools/perf/scenes.ts`: an id, `outdoor` or `interior`, and the query that stands a raccoon in it (`at=<venue>`, `hour=`).
2. **Measure it**: `tools/dev/heavy.sh pnpm perf:budgets --scenes <id>[,<id>] > /tmp/perf.log 2>&1; echo exit $?`. It starts its own Vite dev server (port 51823 by default, `--port` to change, `--base-url` to use one already running), opens each scene headless and writes `docs/perf/scenes.json` and this page. With `--scenes` it updates only those rows. The exit code is 1 when any scene is over budget or raised a console error.
3. **Report the row** in your hand-back: draw calls, triangles and texture memory for the scene you touched, as the gate in `docs/BUILD-FLOW.md` asks.
4. **The first load**: `tools/dev/heavy.sh pnpm build:client` then `tools/dev/heavy.sh pnpm perf:first-load`. It fails over 8 MB.
5. `--tier low|mid|high` measures at that tier (default mid, the gate tier). Until the tier switch lands the tiers differ only in pixel ratio.

CI runs the first-load test and the scenes marked `ci` in `tools/perf/scenes.ts` on every push (job "Performance budgets").

## What the numbers are, honestly

- **No frame rate is measured or claimed.** The measuring machine has no GPU; Chromium renders with SwiftShader, in software. A frame rate from it would be a lie.
- **Draw calls and triangles** are exact: what three.js submitted in one frame, every pass included (shadow maps too), the largest frame of a 30-frame run.
- **Texture and geometry memory** are estimates from the scene graph (`apps/client/src/perf/sceneCost.ts`): each unique texture priced by size and format with its mip chain, each vertex, index and instance buffer by its bytes, each shadow map by its size. A driver may pad; a target made outside the scene graph is not seen. Texture MB counts textures plus shadow maps; the framebuffer is listed apart, because it follows the screen, not the scene.
- **Main-thread ms** is real time on the measuring machine for one frame of script: every frame callback plus the render submission. It is comparable only with itself, run to run, on the same machine. It is not a device number.
- **Heap** is the page's script heap after the scene settles. The scene harness runs the dev server (its `?at=` instrument is dev-only), so script time and heap read higher than the shipped build.

## First load

Measured 2026-12-14T17:55:44.633Z, viewport 844x390, production build (`pnpm build:client`) served by `vite preview`, a fresh browser with an empty cache and service workers blocked. The steps run in one browser, in order, so a file fetched by an earlier step is not counted twice: the total is what a new player downloads before playing.

**PASS**: 3.1 MB as served, against 8.0 MB (3.3 MB uncompressed).

Script for the first screen: 776 KB as served, against 450 KB (over).

| Step | What happens | Files | As served | Uncompressed |
| --- | --- | ---: | ---: | ---: |
| Title | A new player opens the game: the title screen. | 25 | 1.6 MB | 1.7 MB |
| Character studio | They go on to make their raccoon. | 0 | 0.0 MB | 0.0 MB |
| The flat | Made, they arrive in Flat 3B and the game draws. | 26 | 1.6 MB | 1.6 MB |

| Kind | As served |
| --- | ---: |
| model | 1.8 MB |
| script | 0.8 MB |
| image | 0.4 MB |
| font | 0.2 MB |
| style | 0.0 MB |
| document | 0.0 MB |
| other | 0.0 MB |

The twelve largest files:

| File | As served |
| --- | ---: |
| `/assets/raccoon/freeloader.glb` | 604 KB |
| `/assets/raccoon/boss.glb` | 590 KB |
| `/assets/raccoon/billpayer.glb` | 582 KB |
| `/assets/FlatGame-DP5Xseo1.js` | 212 KB |
| `/assets/three-DoS8o8VK.js` | 168 KB |
| `/assets/WornItems-B6cXgZBQ.js` | 125 KB |
| `/assets/HouseScene-B8JrJ0sY.js` | 120 KB |
| `/assets/portraits/boss-body.png` | 69 KB |
| `/assets/main-D-w9Jafl.js` | 68 KB |
| `/assets/react-b9vXRZYF.js` | 58 KB |
| `/fonts/nunito-400-latin.woff2` | 39 KB |
| `/fonts/nunito-700-latin.woff2` | 39 KB |

## Scenes

Measured 2026-12-14T18:08:31.868Z, viewport 844x390 at 1x, Vite dev server, Chromium with SwiftShader (software GL, no GPU). Each scene is checked against its kind's budget for its tier in `packages/content/src/perf/budgets.ts`.

| Scene | Tier | Verdict | Draw calls | Triangles | Texture MB | Geometry MB | Heap MB | Main thread ms (mean / p95) |
| --- | --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Flat 3B, the opening (`flat`) | mid | pass | 42 / 120 | 146,660 / 220,000 | 53.5 / 110 | 6.4 / 48 | 286.7 / 300 | 27.2 / 39.5 (high) |
| Market Row by the corner shop, 11:00 (`street-day`) | mid | **FAIL** | 34 / 150 | **OVER** 456,262 / 300,000 | 25.5 / 150 | 5.4 / 64 | 219.4 / 300 | 146.0 / 211.5 (high) |
| Market Row by the corner shop, 22:00 (`street-night`) | mid | **FAIL** | 29 / 150 | **OVER** 389,985 / 300,000 | 21.3 / 150 | 4.8 / 64 | 191.2 / 300 | 48.1 / 79.4 (high) |
| Market Row from the market hall, 11:00 (`market-hall`) | mid | **FAIL** | 30 / 150 | **OVER** 447,605 / 300,000 | 26.9 / 150 | 3.1 / 64 | **OVER** 323.0 / 300 | 145.2 / 213.2 (high) |
| Fairlight Square, 13:00 (`square`) | mid | **FAIL** | 22 / 150 | **OVER** 306,223 / 300,000 | 17.1 / 150 | 3.9 / 64 | 164.7 / 300 | 53.6 / 85.2 (high) |
| The Mend from the street, 13:00 (`mend-front`) | mid | **FAIL** | 22 / 150 | **OVER** 330,233 / 300,000 | 18.5 / 150 | 4.2 / 64 | 144.2 / 300 | 145.6 / 271.6 (high) |
| The Mend, front desk (`mend-desk`) | mid | **FAIL** | 34 / 120 | **OVER** 303,141 / 220,000 | 103.8 / 110 | 7.3 / 48 | 253.0 / 300 | 10.9 / 15.8 |
| The Mend, the ward (`mend-ward`) | mid | **FAIL** | 39 / 120 | **OVER** 354,430 / 220,000 | 103.8 / 110 | 7.3 / 48 | 256.8 / 300 | 11.6 / 18.8 |
| The Long Night, inside (`long-night`) | mid | pass | 15 / 120 | 83,160 / 220,000 | 42.3 / 110 | 4.5 / 48 | 141.1 / 300 | 8.4 / 15.6 |
| The grocer, at the counter (`grocer`) | mid | pass | 15 / 120 | 64,892 / 220,000 | 42.3 / 110 | 3.2 / 48 | 190.8 / 300 | 6.1 / 13.0 |

### What each scene holds

| Scene | Passes | Meshes | Instanced (copies) | Skinned | Materials | Programs | Textures (GPU) | Shadow maps | Lights (casting) | Framebuffer |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| `flat` | 1 | 37 | 0 (0) | 3 | 35 | 14 | 4 (10) | 33.6 MB | 3 (1) | 10.5 MB at 1x |
| `street-day` | 1 | 33 | 15 (10,966) | 11 | 28 | 18 | 11 (32) | 0.0 MB | 3 (0) | 10.5 MB at 1x |
| `street-night` | 1 | 28 | 17 (12,478) | 4 | 23 | 20 | 8 (19) | 0.0 MB | 3 (0) | 10.5 MB at 1x |
| `market-hall` | 1 | 28 | 15 (10,396) | 11 | 23 | 15 | 12 (37) | 0.0 MB | 3 (0) | 10.5 MB at 1x |
| `square` | 1 | 23 | 15 (10,040) | 1 | 18 | 16 | 5 (10) | 0.0 MB | 3 (0) | 10.5 MB at 1x |
| `mend-front` | 1 | 25 | 15 (10,422) | 3 | 20 | 15 | 6 (14) | 0.0 MB | 3 (0) | 10.5 MB at 1x |
| `mend-desk` | 1 | 22 | 0 (0) | 14 | 20 | 10 | 13 (26) | 33.6 MB | 3 (1) | 10.5 MB at 1x |
| `mend-ward` | 1 | 22 | 0 (0) | 14 | 20 | 10 | 13 (30) | 33.6 MB | 3 (1) | 10.5 MB at 1x |
| `long-night` | 1 | 11 | 0 (0) | 1 | 9 | 12 | 2 (6) | 33.6 MB | 3 (1) | 10.5 MB at 1x |
| `grocer` | 1 | 11 | 0 (0) | 1 | 10 | 11 | 2 (6) | 33.6 MB | 3 (1) | 10.5 MB at 1x |

### Where the triangles are

The heaviest meshes in each scene, copies included, counted from the scene graph (before frustum culling, without shadow passes). An unnamed mesh shows its type and its material or nearest named parent: give a mesh a `name` to make it findable here.

- `flat`: Mesh 20,242; Mesh 11,256; geometry_0 10,463; geometry_0 10,321; geometry_0 10,285; Mesh 9,908; Mesh 460; Mesh 300
- `street-day`: Mesh 137,192 (3,118 copies); Mesh 55,680 (464 copies); Mesh 31,356 (2,613 copies); Mesh 29,196 (2,433 copies); geometry_0 10,508; geometry_0 10,498; geometry_0 10,498; geometry_0 10,497
- `street-night`: Mesh 137,192 (3,118 copies); Mesh 55,680 (464 copies); Mesh 31,356 (2,613 copies); Mesh 29,196 (2,433 copies); Mesh 15,888 (1,324 copies); geometry_0 10,508; geometry_0 10,498; geometry_0 10,463
- `market-hall`: Mesh 127,776 (2,904 copies); Mesh 55,680 (464 copies); Mesh 31,900 (29 copies); Mesh 31,356 (2,613 copies); Mesh 24,492 (2,041 copies); geometry_0 10,566; geometry_0 10,508; geometry_0 10,498
- `square`: Mesh 122,408 (2,782 copies); Mesh 45,600 (380 copies); Mesh 31,356 (2,613 copies); Mesh 23,472 (1,956 copies); Mesh 11,440 (220 copies); Mesh 10,560 (220 copies); geometry_0 10,463; Mesh 9,832
- `mend-front`: Mesh 134,772 (3,063 copies); Mesh 55,200 (460 copies); Mesh 31,356 (2,613 copies); Mesh 23,196 (1,933 copies); geometry_0 10,463; geometry_0 10,444; geometry_0 10,444; Mesh 9,860 (493 copies)
- `mend-desk`: Mesh 18,490; geometry_0 10,566; geometry_0 10,513; geometry_0 10,513; geometry_0 10,513; geometry_0 10,498; geometry_0 10,473; geometry_0 10,463
- `mend-ward`: Mesh 18,490; geometry_0 10,566; geometry_0 10,513; geometry_0 10,513; geometry_0 10,513; geometry_0 10,498; geometry_0 10,473; geometry_0 10,463
- `long-night`: Mesh 18,208; geometry_0 10,463; Mesh 10,452; Mesh 1,600; Mesh 816; Mesh 756; Mesh 72; Mesh 28
- `grocer`: Mesh 10,540; geometry_0 10,463; Mesh 10,200; Mesh 968; Mesh 456; Mesh 80; Mesh 28; Mesh 28

## The budgets

From `packages/content/src/perf/budgets.ts`. A change is a dated line in `docs/DECISIONS.md`.

| Tier | Kind | Draw calls | Triangles | Texture MB | Geometry MB | Heap MB |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| low | outdoor | 90 | 150,000 | 64 | 32 | 200 |
| low | interior | 80 | 120,000 | 48 | 24 | 200 |
| mid | outdoor | 150 | 300,000 | 150 | 64 | 300 |
| mid | interior | 120 | 220,000 | 110 | 48 | 300 |
| high | outdoor | 300 | 700,000 | 320 | 128 | 450 |
| high | interior | 220 | 450,000 | 220 | 96 | 450 |

First load: 8.0 MB in all, 450 KB of script for the first screen. Main-thread time above 12 ms a frame is flagged, never failed.
