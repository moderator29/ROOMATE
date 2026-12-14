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

Measured 2026-12-14T18:10:32.711Z, viewport 844x390, production build (`pnpm build:client`) served by `vite preview`, a fresh browser with an empty cache and service workers blocked. The steps run in one browser, in order, so a file fetched by an earlier step is not counted twice: the total is what a new player downloads before playing.

**PASS**: 3.2 MB as served, against 8.0 MB (3.3 MB uncompressed).

Script for the first screen: 778 KB as served, against 450 KB (over).

| Step | What happens | Files | As served | Uncompressed |
| --- | --- | ---: | ---: | ---: |
| Title | A new player opens the game: the title screen. | 25 | 1.6 MB | 1.7 MB |
| Character studio | They go on to make their raccoon. | 19 | 0.3 MB | 0.3 MB |
| The flat | Made, they arrive in Flat 3B and the game draws. | 7 | 1.3 MB | 1.3 MB |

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
| `/assets/FlatGame-C1yar9ny.js` | 214 KB |
| `/assets/three-CwKrV1Nv.js` | 168 KB |
| `/assets/WornItems-Wg0FT3es.js` | 126 KB |
| `/assets/HouseScene-DRp53l1Y.js` | 120 KB |
| `/assets/portraits/boss-body.png` | 69 KB |
| `/assets/main-BuABaDF6.js` | 68 KB |
| `/assets/react-b9vXRZYF.js` | 58 KB |
| `/fonts/nunito-400-latin.woff2` | 39 KB |
| `/fonts/nunito-700-latin.woff2` | 39 KB |

## Scenes

Measured 2026-12-14T20:35:28.851Z, viewport 844x390 at 1x, Vite dev server, Chromium with SwiftShader (software GL, no GPU). Each scene is checked against its kind's budget for its tier in `packages/content/src/perf/budgets.ts`.

| Scene | Tier | Verdict | Draw calls | Triangles | Texture MB | Geometry MB | Heap MB | Main thread ms (mean / p95) |
| --- | --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Flat 3B, the opening (`flat`) | mid | pass | 42 / 120 | 146,660 / 220,000 | 53.5 / 110 | 6.4 / 48 | 188.6 / 300 | 40.7 / 66.3 (high) |
| Market Row by the corner shop, 11:00 (`street-day`) | mid | **FAIL** | 68 / 150 | **OVER** 346,262 / 300,000 | 22.0 / 150 | 5.2 / 64 | 144.2 / 300 | 190.3 / 298.9 (high) |
| Market Row by the corner shop, 22:00 (`street-night`) | mid | pass | 69 / 150 | 282,023 / 300,000 | 22.7 / 150 | 5.1 / 64 | 134.4 / 300 | 46.3 / 75.2 (high) |
| Market Row from the market hall, 11:00 (`market-hall`) | mid | **FAIL** | 67 / 150 | **OVER** 383,729 / 300,000 | 27.1 / 150 | 3.2 / 64 | 143.6 / 300 | 150.8 / 227.0 (high) |
| Fairlight Square, 13:00 (`square`) | mid | pass | 43 / 150 | 183,483 / 300,000 | 17.1 / 150 | 3.9 / 64 | 124.6 / 300 | 56.6 / 85.7 (high) |
| The Mend from the street, 13:00 (`mend-front`) | mid | pass | 48 / 150 | 203,969 / 300,000 | 18.5 / 150 | 4.2 / 64 | 129.3 / 300 | 102.9 / 136.3 (high) |
| The Mend, front desk (`mend-desk`) | mid | **FAIL** | 34 / 120 | **OVER** 303,141 / 220,000 | 103.8 / 110 | 7.3 / 48 | 195.6 / 300 | 10.7 / 21.2 |
| The Mend, the ward (`mend-ward`) | mid | **FAIL** | 39 / 120 | **OVER** 275,790 / 220,000 | 76.9 / 110 | 6.8 / 48 | 182.7 / 300 | 11.3 / 20.8 |
| The Long Night, inside (`long-night`) | mid | pass | 15 / 120 | 83,160 / 220,000 | 42.3 / 110 | 4.5 / 48 | 136.9 / 300 | 5.1 / 8.5 |
| The grocer, at the counter (`grocer`) | mid | pass | 15 / 120 | 64,892 / 220,000 | 42.3 / 110 | 3.2 / 48 | 138.1 / 300 | 5.2 / 10.1 |

### What each scene holds

| Scene | Passes | Meshes | Instanced (copies) | Skinned | Materials | Programs | Textures (GPU) | Shadow maps | Lights (casting) | Framebuffer |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| `flat` | 1 | 37 | 0 (0) | 3 | 35 | 14 | 4 (10) | 33.6 MB | 3 (1) | 10.5 MB at 1x |
| `street-day` | 1 | 124 | 107 (10,965) | 10 | 27 | 18 | 12 (42) | 0.0 MB | 3 (0) | 10.5 MB at 1x |
| `street-night` | 1 | 135 | 123 (12,477) | 5 | 24 | 20 | 9 (22) | 0.0 MB | 3 (0) | 10.5 MB at 1x |
| `market-hall` | 1 | 117 | 104 (10,402) | 11 | 23 | 15 | 13 (36) | 0.0 MB | 3 (0) | 10.5 MB at 1x |
| `square` | 1 | 112 | 104 (10,040) | 1 | 18 | 16 | 5 (10) | 0.0 MB | 3 (0) | 10.5 MB at 1x |
| `mend-front` | 1 | 117 | 107 (10,422) | 3 | 20 | 15 | 6 (14) | 0.0 MB | 3 (0) | 10.5 MB at 1x |
| `mend-desk` | 1 | 22 | 0 (0) | 14 | 20 | 10 | 13 (26) | 33.6 MB | 3 (1) | 10.5 MB at 1x |
| `mend-ward` | 1 | 22 | 0 (0) | 14 | 20 | 10 | 14 (43) | 33.6 MB | 3 (1) | 10.5 MB at 1x |
| `long-night` | 1 | 11 | 0 (0) | 1 | 9 | 11 | 2 (6) | 33.6 MB | 3 (1) | 10.5 MB at 1x |
| `grocer` | 1 | 11 | 0 (0) | 1 | 10 | 12 | 2 (6) | 33.6 MB | 3 (1) | 10.5 MB at 1x |

### Where the triangles are

The heaviest meshes in each scene, copies included, counted from the scene graph (before frustum culling, without shadow passes). An unnamed mesh shows its type and its material or nearest named parent: give a mesh a `name` to make it findable here.

- `flat`: Mesh (BufferGeometry, MeshLambertMaterial #ffffff) 20,242; Mesh (BufferGeometry, MeshLambertMaterial #ffffff) 11,256; geometry_0 10,463; geometry_0 10,321; geometry_0 10,285; Mesh (BufferGeometry, MeshLambertMaterial #ffffff) 9,908; Mesh (BufferGeometry, MeshLambertMaterial #ffffff) 460; Mesh (BufferGeometry, MeshBasicMaterial #ffffff) 300. Characters (skinned): 31,069 in 3 meshes.
- `street-day`: Mesh (LatheGeometry, MeshLambertMaterial #2a2724) 55,680 (464 copies); Mesh (BufferGeometry, MeshLambertMaterial #ffffff) 13,376 (304 copies); Mesh (BufferGeometry, MeshLambertMaterial #ffffff) 13,156 (299 copies); Mesh (BufferGeometry, MeshLambertMaterial #ffffff) 12,408 (282 copies); Mesh (BufferGeometry, MeshLambertMaterial #ffffff) 11,660 (265 copies); Mesh (BufferGeometry, MeshLambertMaterial #ffffff) 10,780 (245 copies); Mesh (BufferGeometry, MeshLambertMaterial #ffffff) 10,692 (243 copies); geometry_0 10,508. Characters (skinned): 71,010 in 10 meshes.
- `street-night`: Mesh (LatheGeometry, MeshLambertMaterial #2a2724) 55,680 (464 copies); Mesh (BufferGeometry, MeshLambertMaterial #ffffff) 13,376 (304 copies); Mesh (BufferGeometry, MeshLambertMaterial #ffffff) 13,156 (299 copies); Mesh (BufferGeometry, MeshLambertMaterial #ffffff) 12,408 (282 copies); Mesh (BufferGeometry, MeshLambertMaterial #ffffff) 11,660 (265 copies); Mesh (BufferGeometry, MeshLambertMaterial #ffffff) 10,780 (245 copies); Mesh (BufferGeometry, MeshLambertMaterial #ffffff) 10,692 (243 copies); geometry_0 10,566. Characters (skinned): 52,143 in 5 meshes.
- `market-hall`: Mesh (LatheGeometry, MeshLambertMaterial #2a2724) 55,680 (464 copies); Mesh (BufferGeometry, MeshLambertMaterial #ffffff) 35,200 (32 copies); Mesh (BufferGeometry, MeshLambertMaterial #ffffff) 15,356 (349 copies); Mesh (BufferGeometry, MeshLambertMaterial #ffffff) 13,376 (304 copies); Mesh (BufferGeometry, MeshLambertMaterial #ffffff) 12,408 (282 copies); Mesh (BufferGeometry, MeshLambertMaterial #ffffff) 11,396 (259 copies); Mesh (BoxGeometry, MeshLambertMaterial #ffffff) 10,836 (903 copies); Mesh (BufferGeometry, MeshLambertMaterial #ffffff) 10,604 (241 copies). Characters (skinned): 109,579 in 11 meshes.
- `square`: Mesh (LatheGeometry, MeshLambertMaterial #2a2724) 45,600 (380 copies); Mesh (BufferGeometry, MeshLambertMaterial #ffffff) 11,836 (269 copies); Mesh (BufferGeometry, MeshLambertMaterial #ffffff) 11,660 (265 copies); Mesh (BufferGeometry, MeshLambertMaterial #ffffff) 11,440 (220 copies); Mesh (BufferGeometry, MeshLambertMaterial #ffffff) 11,264 (256 copies); Mesh (BufferGeometry, MeshLambertMaterial #ffffff) 10,780 (245 copies); Mesh (BufferGeometry, MeshLambertMaterial #ffffff) 10,692 (243 copies); Mesh (BufferGeometry, MeshLambertMaterial #aaa69d) 10,560 (220 copies). Characters (skinned): 10,463 in 1 meshes.
- `mend-front`: Mesh (LatheGeometry, MeshLambertMaterial #2a2724) 55,200 (460 copies); Mesh (BufferGeometry, MeshLambertMaterial #ffffff) 11,836 (269 copies); Mesh (BufferGeometry, MeshLambertMaterial #ffffff) 11,792 (268 copies); Mesh (BufferGeometry, MeshLambertMaterial #ffffff) 11,572 (263 copies); Mesh (BufferGeometry, MeshLambertMaterial #ffffff) 11,264 (256 copies); Mesh (BufferGeometry, MeshLambertMaterial #ffffff) 10,472 (238 copies); geometry_0 10,463; geometry_0 10,444. Characters (skinned): 31,351 in 3 meshes.
- `mend-desk`: Mesh (BufferGeometry, MeshLambertMaterial #ffffff) 18,490; geometry_0 10,566; geometry_0 10,513; geometry_0 10,513; geometry_0 10,513; geometry_0 10,498; geometry_0 10,473; geometry_0 10,463. Characters (skinned): 145,324 in 14 meshes.
- `mend-ward`: Mesh (BufferGeometry, MeshLambertMaterial #ffffff) 18,490; geometry_0 10,513; geometry_0 10,463; Mesh (BufferGeometry, MeshLambertMaterial #ffffff) 10,452; geometry_0 10,331; geometry_0 10,321; geometry_0 10,312; geometry_0 10,108. Characters (skinned): 106,004 in 14 meshes.
- `long-night`: Mesh (BufferGeometry, MeshLambertMaterial #ffffff) 18,208; geometry_0 10,463; Mesh (BufferGeometry, MeshLambertMaterial #ffffff) 10,452; Mesh (BufferGeometry, MeshLambertMaterial #ffffff) 1,600; Mesh (BufferGeometry, MeshBasicMaterial #ffffff) 816; Mesh (BufferGeometry, MeshLambertMaterial #ffffff) 756; Mesh (BufferGeometry, MeshBasicMaterial #ffffff) 72; Mesh (BufferGeometry, MeshBasicMaterial #ffffff) 28.
- `grocer`: Mesh (BufferGeometry, MeshLambertMaterial #ffffff) 10,540; geometry_0 10,463; Mesh (BufferGeometry, MeshLambertMaterial #ffffff) 10,200; Mesh (BufferGeometry, MeshLambertMaterial #ffffff) 968; Mesh (BufferGeometry, MeshLambertMaterial #ffffff) 456; Mesh (BufferGeometry, MeshBasicMaterial #ffffff) 80; Mesh (BufferGeometry, MeshBasicMaterial #ffffff) 28; Mesh (BufferGeometry, MeshBasicMaterial #ffffff) 28.

### Where the texture memory is

The largest textures in each scene (estimate, mip chain included), then the shadow maps.

- `flat`: Material_0_baseColor 1024x1024 5.6 MB; Material_0_baseColor 1024x1024 5.6 MB; Material_0_baseColor 1024x1024 5.6 MB; PMREM 256x256 3.1 MB. Shadow maps 33.6 MB.
- `street-day`: image 1024x1024 5.6 MB; Material_0_baseColor 1024x1024 5.6 MB; PMREM 256x256 3.1 MB; image 512x512 1.4 MB; image 512x512 1.4 MB; image 512x512 1.4 MB; image 512x512 1.4 MB; image 512x512 1.4 MB. Shadow maps 0.0 MB.
- `street-night`: image 1024x1024 5.6 MB; Material_0_baseColor 1024x1024 5.6 MB; PMREM 256x256 3.1 MB; image 512x512 1.4 MB; image 512x512 1.4 MB; image 512x512 1.4 MB; image 512x512 1.4 MB; image 512x512 1.4 MB. Shadow maps 0.0 MB.
- `market-hall`: image 1024x1024 5.6 MB; Material_0_baseColor 1024x1024 5.6 MB; PMREM 256x256 3.1 MB; image 512x512 1.4 MB; image 512x512 1.4 MB; image 512x512 1.4 MB; image 512x512 1.4 MB; image 512x512 1.4 MB. Shadow maps 0.0 MB.
- `square`: image 1024x1024 5.6 MB; Material_0_baseColor 1024x1024 5.6 MB; PMREM 256x256 3.1 MB; image 512x512 1.4 MB; image 512x512 1.4 MB. Shadow maps 0.0 MB.
- `mend-front`: image 1024x1024 5.6 MB; Material_0_baseColor 1024x1024 5.6 MB; PMREM 256x256 3.1 MB; image 512x512 1.4 MB; image 512x512 1.4 MB; image 512x512 1.4 MB. Shadow maps 0.0 MB.
- `mend-desk`: Material_0_baseColor 1024x1024 5.6 MB; Material_0_baseColor 1024x1024 5.6 MB; Material_0_baseColor 1024x1024 5.6 MB; Material_0_baseColor 1024x1024 5.6 MB; Material_0_baseColor 1024x1024 5.6 MB; Material_0_baseColor 1024x1024 5.6 MB; Material_0_baseColor 1024x1024 5.6 MB; Material_0_baseColor 1024x1024 5.6 MB. Shadow maps 33.6 MB.
- `mend-ward`: Material_0_baseColor 1024x1024 5.6 MB; Material_0_baseColor 1024x1024 5.6 MB; Material_0_baseColor 1024x1024 5.6 MB; Material_0_baseColor 1024x1024 5.6 MB; Material_0_baseColor 1024x1024 5.6 MB; Material_0_baseColor 1024x1024 5.6 MB; Material_0_baseColor 1024x1024 5.6 MB; PMREM 256x256 3.1 MB. Shadow maps 33.6 MB.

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

## Vehicles

From `packages/content/src/perf/vehicleBudgets.ts`, for the vehicle collection programme (`docs/LANES.md`). Lane 19 sources against these numbers; the intake script reduces a source model to them. Every vehicle ships as a set: **hero** (showroom, and the player's own vehicle up close, interior included), **LOD0** (street distance near the camera), **LOD1** (mid distance, no interior), **LOD2** (far, one merged mesh on a shared atlas), then an instanced **stand-in** per class. Paint is a material colour, never a texture, so a paint swap costs nothing. Textures are KTX2; maps are base colour, ORM and normal.

Per vehicle, mid tier (triangles, materials = draw calls, largest texture):

| Class | Examples | Hero | LOD0 | LOD1 | LOD2 | Download, whole set |
| --- | --- | --- | --- | --- | --- | ---: |
| Car | hatchback, saloon, coupe, SUV, convertible, supercar, taxi | 50,000 tris, 8 mat, 2048 px | 10,000 tris, 4 mat, 1024 px | 3,000 tris, 2 mat, 512 px | 600 tris, 1 mat, shared atlas | 3.0 MB |
| Large | pickup, van, delivery van, bus, fire engine | 60,000 tris, 8 mat, 2048 px | 14,000 tris, 4 mat, 1024 px | 3,500 tris, 2 mat, 512 px | 800 tris, 1 mat, shared atlas | 3.5 MB |
| Motorcycle | superbike, sports, naked, cruiser, adventure, cafe racer, commuter | 40,000 tris, 6 mat, 2048 px | 8,000 tris, 3 mat, 1024 px | 2,000 tris, 2 mat, 512 px | 400 tris, 1 mat, shared atlas | 2.5 MB |
| Scooter | maxi-scooter, retro, electric, everyday | 25,000 tris, 5 mat, 2048 px | 6,000 tris, 3 mat, 1024 px | 1,500 tris, 2 mat, 512 px | 300 tris, 1 mat, shared atlas | 1.8 MB |
| Bicycle | city, road, cruiser, e-bike; spokes as an alpha texture from LOD1 | 20,000 tris, 4 mat, 1024 px | 5,000 tris, 2 mat, 1024 px | 1,200 tris, 1 mat, 512 px | 250 tris, 1 mat, shared atlas | 1.2 MB |

By tier (triangle budgets above are multiplied by the scale; a vehicle past the last band is a stand-in; past the count at a level, the farthest drop a level):

| Tier | Triangle scale | LOD0 / LOD1 / LOD2 end at | Largest texture | Most at LOD0 / LOD1 / LOD2 |
| --- | ---: | --- | ---: | --- |
| low | 0.5 | 15 / 40 / 100 m | 1024 px | 2 / 8 / 20 |
| mid | 1 | 25 / 60 / 150 m | 2048 px | 4 / 10 / 30 |
| high | 1.6 | 35 / 90 / 220 m | 2048 px | 6 / 14 / 40 |

**Traffic in one street view**, parked vehicles included, mid tier: 90,000 triangles, 20 draw calls, 40 MB of vehicle textures loaded at once. It sits inside the street's own budget above.

**The showroom** (Lane 25): 60 draw calls, 160,000 triangles, 96 MB of textures, with up to 2 hero vehicles (Compare). It is measured as a scene once it is added to `tools/perf/scenes.ts`.
