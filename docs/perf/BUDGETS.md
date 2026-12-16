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

Measured 2026-12-16T01:09:24.606Z, viewport 844x390, production build (`pnpm build:client`) served by `vite preview`, a fresh browser with an empty cache and service workers blocked. The steps run in one browser, in order, so a file fetched by an earlier step is not counted twice: the total is what a new player downloads before playing.

**PASS**: 6.3 MB as served, against 8.0 MB (6.6 MB uncompressed).

Script for the first screen: 984 KB as served, against 450 KB (over).

The first load ends at a defined moment, not when the network goes quiet: the `roomate:first-playable` mark, set once the player's raccoon has loaded and the flat has drawn it, plus 1 s. A file asked for after that arrives late. Late files are measured in the same run and held to their own budget below.

**Arrives late: FAIL**: 5.2 MB as served, against 4.0 MB.

| Step | What happens | Counts toward | Files | As served | Uncompressed |
| --- | --- | --- | ---: | ---: | ---: |
| Title | A new player opens the game: the title screen. | first load | 54 | 3.6 MB | 3.8 MB |
| Character studio | They go on to make their raccoon. | first load | 19 | 0.3 MB | 0.3 MB |
| The flat | Made, they arrive in Flat 3B: up to the player in and the flat drawn. | first load | 55 | 2.4 MB | 2.5 MB |
| Arrives late | What the game asks for once the player can play: late roommates, dressing. | arrives late | 56 | 5.2 MB | 5.2 MB |

Arrives late, largest first:

| File | As served |
| --- | ---: |
| `/assets/pets/tuesday.glb` | 873 KB |
| `/assets/raccoon/bosslady.glb` | 624 KB |
| `/assets/gallery/kit-luxe-palm-bamboo-planter/kit-luxe-palm-bamboo-planter.glb` | 352 KB |
| `/assets/gallery/kit-luxe-palm-potted/kit-luxe-palm-potted.glb` | 236 KB |
| `/assets/gallery/kit-luxe-rattan-sofa/kit-luxe-rattan-sofa.glb` | 225 KB |
| `/assets/gallery/kit-luxe-rattan-armchair/kit-luxe-rattan-armchair.glb` | 219 KB |
| `/assets/gallery/kit-living-plant-money-tree/kit-living-plant-money-tree.glb` | 196 KB |
| `/assets/gallery/kit-luxe-plant-bird-of-paradise/kit-luxe-plant-bird-of-paradise.glb` | 183 KB |
| `/assets/gallery/kit-living-plant-monstera/kit-living-plant-monstera.glb` | 179 KB |
| `/assets/gallery/ph-potted-plant-04/ph-potted-plant-04.glb` | 168 KB |
| `/assets/gallery/kit-kitchen-fruit-bowl-real/kit-kitchen-fruit-bowl-real.glb` | 114 KB |
| `/assets/gallery/kit-luxe-library-wall/kit-luxe-library-wall.glb` | 111 KB |

| Kind | As served |
| --- | ---: |
| model | 3.6 MB |
| script | 1.6 MB |
| image | 0.9 MB |
| font | 0.2 MB |
| style | 0.1 MB |
| document | 0.0 MB |
| other | 0.0 MB |

The twelve largest files:

| File | As served |
| --- | ---: |
| `/assets/raccoon/freeloader.glb` | 830 KB |
| `/assets/raccoon/billpayer.glb` | 808 KB |
| `/assets/raccoon/boss.glb` | 775 KB |
| `/assets/content-C17hQ9PA.js` | 307 KB |
| `/assets/HouseScene-DdXUhYhI.js` | 248 KB |
| `/assets/three-f1Zy36ZF.js` | 201 KB |
| `/assets/FlatGame-BKEHnJgW.js` | 166 KB |
| `/assets/gallery/kit-luxe-clothes-rail/kit-luxe-clothes-rail.glb` | 118 KB |
| `/assets/gallery/kit-luxe-lounge-chair-velvet/kit-luxe-lounge-chair-velvet.glb` | 118 KB |
| `/assets/gallery/ph-modern-wooden-cabinet/ph-modern-wooden-cabinet.glb` | 110 KB |
| `/assets/textures/pbr/oak-boards/1k/color.webp` | 108 KB |
| `/assets/sim-CEFareBE.js` | 96 KB |

## Scenes

Measured 2026-12-14T22:40:54.473Z, viewport 844x390 at 1x, Vite dev server, Chromium with SwiftShader (software GL, no GPU). Each scene is checked against its kind's budget for its tier in `packages/content/src/perf/budgets.ts`.

| Scene | Tier | Verdict | Draw calls | Triangles | Texture MB | Geometry MB | Heap MB | Main thread ms (mean / p95) |
| --- | --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Flat 3B, the opening (`flat`) | mid | pass | 46 / 120 | 132,525 / 220,000 | 56.3 / 110 | 6.2 / 48 | 183.5 / 300 | 27.1 / 49.7 (high) |
| Market Row by the corner shop, 11:00 (`street-day`) | mid | **FAIL** | 63 / 150 | **OVER** 336,028 / 300,000 | 29.2 / 150 | 12.8 / 64 | 173.6 / 300 | 20.8 / 73.3 (high) |
| Market Row by the corner shop, 22:00 (`street-night`) | mid | pass | 66 / 150 | 293,223 / 300,000 | 26.1 / 150 | 12.2 / 64 | 158.8 / 300 | 8.7 / 22.8 |
| Market Row from the market hall, 11:00 (`market-hall`) | mid | **FAIL** | 76 / 150 | **OVER** 404,542 / 300,000 | 29.6 / 150 | 10.4 / 64 | 174.6 / 300 | 15.9 / 27.0 (high) |
| Fairlight Square, 13:00 (`square`) | mid | pass | 45 / 150 | 225,633 / 300,000 | 23.3 / 150 | 11.5 / 64 | 149.3 / 300 | 8.3 / 17.4 |
| The Mend from the street, 13:00 (`mend-front`) | mid | pass | 45 / 150 | 243,804 / 300,000 | 23.5 / 150 | 11.6 / 64 | 161.0 / 300 | 12.8 / 43.3 (high) |
| The Mend, front desk (`mend-desk`) | mid | **FAIL** | 39 / 120 | **OVER** 306,329 / 220,000 | 105.2 / 110 | 7.8 / 48 | 212.7 / 300 | 10.9 / 24.3 |
| The Mend, the ward (`mend-ward`) | mid | **FAIL** | 49 / 120 | **OVER** 271,481 / 220,000 | 78.3 / 110 | 7.3 / 48 | 170.1 / 300 | 10.7 / 20.9 |
| The Long Night, inside (`long-night`) | mid | pass | 15 / 120 | 83,160 / 220,000 | 42.3 / 110 | 4.5 / 48 | 123.9 / 300 | 6.5 / 10.1 |
| The grocer, at the counter (`grocer`) | mid | pass | 15 / 120 | 64,892 / 220,000 | 42.3 / 110 | 3.2 / 48 | 141.0 / 300 | 5.2 / 9.7 |

### What each scene holds

| Scene | Passes | Meshes | Instanced (copies) | Skinned | Materials | Programs | Textures (GPU) | Shadow maps | Lights (casting) | Framebuffer |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| `flat` | 1 | 41 | 0 (0) | 3 | 39 | 17 | 6 (12) | 33.6 MB | 3 (1) | 10.5 MB at 1x |
| `street-day` | 1 | 114 | 94 (7,350) | 7 | 37 | 24 | 31 (57) | 0.0 MB | 3 (0) | 10.5 MB at 1x |
| `street-night` | 1 | 126 | 110 (8,859) | 3 | 35 | 26 | 27 (41) | 0.0 MB | 3 (0) | 10.5 MB at 1x |
| `market-hall` | 1 | 110 | 91 (6,776) | 11 | 36 | 23 | 33 (72) | 0.0 MB | 3 (0) | 10.5 MB at 1x |
| `square` | 1 | 105 | 91 (6,422) | 1 | 31 | 22 | 25 (35) | 0.0 MB | 3 (0) | 10.5 MB at 1x |
| `mend-front` | 1 | 109 | 94 (6,807) | 2 | 32 | 20 | 26 (45) | 0.0 MB | 3 (0) | 10.5 MB at 1x |
| `mend-desk` | 1 | 32 | 0 (0) | 14 | 29 | 15 | 14 (29) | 33.6 MB | 3 (1) | 10.5 MB at 1x |
| `mend-ward` | 1 | 32 | 0 (0) | 14 | 29 | 17 | 15 (44) | 33.6 MB | 3 (1) | 10.5 MB at 1x |
| `long-night` | 1 | 11 | 0 (0) | 1 | 9 | 11 | 2 (6) | 33.6 MB | 3 (1) | 10.5 MB at 1x |
| `grocer` | 1 | 11 | 0 (0) | 1 | 10 | 12 | 2 (6) | 33.6 MB | 3 (1) | 10.5 MB at 1x |

### Where the triangles are

The heaviest meshes in each scene, copies included, counted from the scene graph (before frustum culling, without shadow passes). An unnamed mesh shows its type and its material or nearest named parent: give a mesh a `name` to make it findable here.

- `flat`: Mesh (BufferGeometry, MeshLambertMaterial #ffffff) 18,482; Mesh (BufferGeometry, MeshLambertMaterial #ffffff) 11,256; geometry_0 10,463; geometry_0 10,321; geometry_0 10,285; Mesh (BufferGeometry, MeshLambertMaterial #ffffff) 9,680; Mesh (BufferGeometry, MeshBasicMaterial #ffffff) 412; Mesh (BufferGeometry, MeshBasicMaterial #ffffff) 224. Characters (skinned): 31,069 in 3 meshes.
- `street-day`: Mesh (LatheGeometry, MeshLambertMaterial #2a2724) 55,680 (464 copies); Mesh (BufferGeometry, MeshStandardMaterial #ffffff) 23,072; Mesh (BufferGeometry, MeshStandardMaterial #ffffff) 14,012; Mesh (BufferGeometry, MeshStandardMaterial #ffffff) 11,536; Mesh (BufferGeometry, MeshLambertMaterial #ffffff) 11,000 (10 copies); geometry_0 10,498; geometry_0 10,497; geometry_0 10,463. Characters (skinned): 61,708 in 7 meshes.
- `street-night`: Mesh (LatheGeometry, MeshLambertMaterial #2a2724) 55,680 (464 copies); Mesh (BufferGeometry, MeshStandardMaterial #ffffff) 23,072; Mesh (BufferGeometry, MeshStandardMaterial #ffffff) 14,012; Mesh (BufferGeometry, MeshStandardMaterial #ffffff) 11,536; geometry_0 10,498; geometry_0 10,463; geometry_0 10,108; Mesh (BufferGeometry, MeshLambertMaterial #ffffff) 9,856 (224 copies). Characters (skinned): 31,069 in 3 meshes.
- `market-hall`: Mesh (LatheGeometry, MeshLambertMaterial #2a2724) 55,680 (464 copies); Mesh (BufferGeometry, MeshLambertMaterial #ffffff) 33,000 (30 copies); Mesh (BufferGeometry, MeshStandardMaterial #ffffff) 23,072; Mesh (BufferGeometry, MeshStandardMaterial #ffffff) 14,012; Mesh (BufferGeometry, MeshLambertMaterial #ffffff) 12,012 (273 copies); Mesh (BufferGeometry, MeshStandardMaterial #ffffff) 11,536; Mesh (BoxGeometry, MeshLambertMaterial #ffffff) 10,836 (903 copies); geometry_0 10,508. Characters (skinned): 86,774 in 11 meshes.
- `square`: Mesh (LatheGeometry, MeshLambertMaterial #2a2724) 45,600 (380 copies); Mesh (BufferGeometry, MeshStandardMaterial #ffffff) 23,072; Mesh (BufferGeometry, MeshStandardMaterial #ffffff) 14,012; Mesh (BufferGeometry, MeshStandardMaterial #ffffff) 11,536; Mesh (BufferGeometry, MeshLambertMaterial #ffffff) 11,440 (220 copies); Mesh (BufferGeometry, MeshLambertMaterial #aaa69d) 10,560 (220 copies); geometry_0 10,463; Mesh (BufferGeometry, MeshLambertMaterial #ffffff) 9,832. Characters (skinned): 10,463 in 1 meshes.
- `mend-front`: Mesh (LatheGeometry, MeshLambertMaterial #2a2724) 55,200 (460 copies); Mesh (BufferGeometry, MeshStandardMaterial #ffffff) 23,072; Mesh (BufferGeometry, MeshStandardMaterial #ffffff) 14,012; Mesh (BufferGeometry, MeshStandardMaterial #ffffff) 11,536; geometry_0 10,463; Mesh (BufferGeometry, MeshLambertMaterial #ffffff) 9,832; Mesh (BufferGeometry, MeshLambertMaterial #ffffff) 9,568 (184 copies); Mesh (BufferGeometry, MeshLambertMaterial #ffffff) 9,440. Characters (skinned): 15,311 in 2 meshes.
- `mend-desk`: Mesh (BufferGeometry, MeshLambertMaterial #ffffff) 18,654; geometry_0 10,566; geometry_0 10,513; geometry_0 10,513; geometry_0 10,513; geometry_0 10,498; geometry_0 10,473; geometry_0 10,463. Characters (skinned): 145,324 in 14 meshes.
- `mend-ward`: Mesh (BufferGeometry, MeshLambertMaterial #ffffff) 18,654; geometry_0 10,513; geometry_0 10,463; Mesh (BufferGeometry, MeshLambertMaterial #ffffff) 10,452; geometry_0 10,331; geometry_0 10,321; geometry_0 10,312; geometry_0 10,108. Characters (skinned): 106,004 in 14 meshes.
- `long-night`: Mesh (BufferGeometry, MeshLambertMaterial #ffffff) 18,208; geometry_0 10,463; Mesh (BufferGeometry, MeshLambertMaterial #ffffff) 10,452; Mesh (BufferGeometry, MeshLambertMaterial #ffffff) 1,600; Mesh (BufferGeometry, MeshBasicMaterial #ffffff) 816; Mesh (BufferGeometry, MeshLambertMaterial #ffffff) 756; Mesh (BufferGeometry, MeshBasicMaterial #ffffff) 72; Mesh (BufferGeometry, MeshBasicMaterial #ffffff) 28. Characters (skinned): 10,463 in 1 meshes.
- `grocer`: Mesh (BufferGeometry, MeshLambertMaterial #ffffff) 10,540; geometry_0 10,463; Mesh (BufferGeometry, MeshLambertMaterial #ffffff) 10,200; Mesh (BufferGeometry, MeshLambertMaterial #ffffff) 968; Mesh (BufferGeometry, MeshLambertMaterial #ffffff) 456; Mesh (BufferGeometry, MeshBasicMaterial #ffffff) 80; Mesh (BufferGeometry, MeshBasicMaterial #ffffff) 28; Mesh (BufferGeometry, MeshBasicMaterial #ffffff) 28. Characters (skinned): 10,463 in 1 meshes.

### Where the texture memory is

The largest textures in each scene (estimate, mip chain included), then the shadow maps.

- `flat`: Material_0_baseColor 1024x1024 5.6 MB; Material_0_baseColor 1024x1024 5.6 MB; Material_0_baseColor 1024x1024 5.6 MB; PMREM 256x256 3.1 MB; image 512x512 1.4 MB; image 512x512 1.4 MB. Shadow maps 33.6 MB.
- `street-day`: image 1024x1024 5.6 MB; Material_0_baseColor 1024x1024 5.6 MB; PMREM 256x256 3.1 MB; image 512x512 1.4 MB; image 512x512 1.4 MB; image 512x512 1.4 MB; image 512x512 1.4 MB; image 512x512 1.4 MB. Shadow maps 0.0 MB.
- `street-night`: image 1024x1024 5.6 MB; Material_0_baseColor 1024x1024 5.6 MB; PMREM 256x256 3.1 MB; image 512x512 1.4 MB; image 512x512 1.4 MB; image 512x512 1.4 MB; image 512x512 1.4 MB; compressed 1024x1024 KTX2 0.7 MB. Shadow maps 0.0 MB.
- `market-hall`: image 1024x1024 5.6 MB; Material_0_baseColor 1024x1024 5.6 MB; PMREM 256x256 3.1 MB; image 512x512 1.4 MB; image 512x512 1.4 MB; image 512x512 1.4 MB; image 512x512 1.4 MB; image 512x512 1.4 MB. Shadow maps 0.0 MB.
- `square`: image 1024x1024 5.6 MB; Material_0_baseColor 1024x1024 5.6 MB; PMREM 256x256 3.1 MB; image 512x512 1.4 MB; image 512x512 1.4 MB; compressed 1024x1024 KTX2 0.7 MB; compressed 1024x1024 KTX2 0.7 MB; compressed 1024x1024 KTX2 0.7 MB. Shadow maps 0.0 MB.
- `mend-front`: image 1024x1024 5.6 MB; Material_0_baseColor 1024x1024 5.6 MB; PMREM 256x256 3.1 MB; image 512x512 1.4 MB; image 512x512 1.4 MB; compressed 1024x1024 KTX2 0.7 MB; compressed 1024x1024 KTX2 0.7 MB; compressed 1024x1024 KTX2 0.7 MB. Shadow maps 0.0 MB.
- `mend-desk`: Material_0_baseColor 1024x1024 5.6 MB; Material_0_baseColor 1024x1024 5.6 MB; Material_0_baseColor 1024x1024 5.6 MB; Material_0_baseColor 1024x1024 5.6 MB; Material_0_baseColor 1024x1024 5.6 MB; Material_0_baseColor 1024x1024 5.6 MB; Material_0_baseColor 1024x1024 5.6 MB; Material_0_baseColor 1024x1024 5.6 MB. Shadow maps 33.6 MB.
- `mend-ward`: Material_0_baseColor 1024x1024 5.6 MB; Material_0_baseColor 1024x1024 5.6 MB; Material_0_baseColor 1024x1024 5.6 MB; Material_0_baseColor 1024x1024 5.6 MB; Material_0_baseColor 1024x1024 5.6 MB; Material_0_baseColor 1024x1024 5.6 MB; Material_0_baseColor 1024x1024 5.6 MB; PMREM 256x256 3.1 MB. Shadow maps 33.6 MB.
- `long-night`: Material_0_baseColor 1024x1024 5.6 MB; PMREM 256x256 3.1 MB. Shadow maps 33.6 MB.
- `grocer`: Material_0_baseColor 1024x1024 5.6 MB; PMREM 256x256 3.1 MB. Shadow maps 33.6 MB.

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

First load: 8.0 MB in all, 450 KB of script for the first screen; arrives late: 4.0 MB. Main-thread time above 12 ms a frame is flagged, never failed.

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
