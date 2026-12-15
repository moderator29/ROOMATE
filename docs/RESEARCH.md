# Research library: what we studied, and what it changes

> **Superseded in part, 15 December 2026 (the founder's chat).** Every
> instruction in this file that asks for a cartoon, chunky, toy, low-poly,
> flat-colour or box-shaped look, or for a cartoon interface, is void. The
> world and the interface are realistic, modern and clean; only the raccoon
> characters keep their style. Low-poly kits may be used only far off in haze,
> never close to the camera. The standard is `docs/REAL-CITY.md`.

Lane 9 (recommendations and research), 14 December 2026. Written from the research
library in the founder's follow-up master directive (§13 and §14 of
`docs/refs/chat-prompts/2026-12-14-skyscrapers-plazas-master-directive.md`) and his
reference frames in `docs/refs/benchmark/2026-12-14-quality-bar/`. Read with
`docs/QUALITY-BAR.md`, which sets the bar; this file says how to reach it with the
stack we have.

Rules this file follows:

- **Reference games are described, never named** (`tools/guards/naming.test.ts`). The
  founder's prompt lists them with their official sites; this file refers to each by
  kind: "the open-world crime game", "the neon city role-playing game", "the life-sim
  series", "the city-builder", "the racing series".
- **Every licence here was read on the source's own page on 14 December 2026**, unless
  marked "not reachable". A licence is checked again on the exact download page before
  any file enters the repository, and logged in `ASSETS.csv` (`CLAUDE.md` §12).
- **No frame rates.** This machine has no GPU (`docs/GRAPHICS.md`). Costs are given in
  draw calls, triangles, texture memory and download size, and as relative GPU weight
  (light, medium, heavy). Every technique is measured on a device before it is called
  cheap.

---

## 0. Where the renderer stands today (read from the code, 14 December)

This is the baseline every recommendation below is measured against.

| Area            | Today                                                                                                                                                                                                        | File                                                                   |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------- |
| Materials       | `MeshLambertMaterial`, flat-shaded, colour per instance, one procedural grain map (`detailMap.ts`). No PBR, no normal or roughness maps.                                                                     | `apps/client/src/world/districtMaterials.ts`                           |
| Tone mapping    | `NeutralToneMapping` in the street, flat, house and preview scenes; ACES only in the portrait booth.                                                                                                         | `world/StreetScene.tsx`, `scene/HouseScene.tsx`                        |
| Environment     | Generated gradient and room environments, no HDRI (a deliberate decision of 5 December, for the character stage: "An HDRI would be a download, a licence line and a megabyte on a phone").                   | `scene/lighting/gradientEnvironment.ts`, `DECISIONS.md`                |
| Shadows         | One sun rig with a fixed shadow map; no cascades. Soft ground shadows under the crowd and the player (`world/life/GroundShadow.tsx`) and under indoor props; none under cars, street furniture or buildings. | `scene/lighting/SunRig.tsx`, `world/life/GroundShadow.tsx`             |
| Post-processing | None. No AO, no bloom, no anti-aliasing pass beyond the canvas default.                                                                                                                                      | (absent)                                                               |
| Textures        | WebP inside GLB with `EXT_meshopt_compression`; no KTX2.                                                                                                                                                     | `DECISIONS.md` 2026-12-05                                              |
| Geometry        | Districts are batched instanced boxes and chunks: **24 draw calls by day, 26 at night, budget 40** (`docs/GRAPHICS.md`, `docs/FEEL.md` §6).                                                                  | `world/InstancedParts.tsx`, `world/building/BlockView.tsx`             |
| LOD             | Distance bands near 45 m, mid 110 m, cull 260 m, hysteresis 12 m.                                                                                                                                            | `world/lodTuning.ts`                                                   |
| Vehicles        | A body box, a cabin box and four wheels, instanced: three draw calls for the whole fleet.                                                                                                                    | `world/transit/fleet.ts`, `DECISIONS.md` "Traffic is three draw calls" |
| Third-party 3D  | None. `ASSETS.csv` lists only our Meshy raccoons, fonts, CC0 and CC-BY sounds, and our own prop sheets.                                                                                                      | `ASSETS.csv`                                                           |

The honest gap against the reference frames: **the ground, the light and the
vehicles.** Flat Lambert boxes cannot show grain, wear, wetness or reflection, and
cars, street furniture and buildings have no soft contact with the ground. The good news is the
architecture: batching, instancing and LOD are already in place, so higher-quality
materials and kit pieces can slot into the same batches rather than multiplying draw
calls.

---

## A. Game-world and city references (visual references only)

None of these is a source of assets, names, logos, maps, vehicles or characters. They
are studied for technique and composition. Licence: all rights reserved by their
owners; **reference only**.

### A1. The open-world crime game (official site, trailers, credits)

- **Studied:** the official trailers and stills the founder's prompt links, and the
  founder's own recordings that show the same class of image.
- **What makes it work:**
  - _Density with order._ Every street edge has a reason: a kerb with height, a drain
    every few metres, a lamp column on a rhythm, trees in pits, parked cars aligned to
    bays. The eye reads "planned city", not "scattered props".
  - _Wet and worn ground._ Asphalt has two or three tones of patching, tyre polish in
    the wheel tracks, and wet areas that mirror the sky. Road paint is broken at the
    edges.
  - _The player is small._ A low third-person camera at about shoulder height with the
    horizon in the upper third, so buildings fill the frame.
  - _Layered depth._ Near props, mid-street buildings, a skyline layer and haze. No
    view ends in emptiness.
- **Improves:** Lane 2 (streets, ground, districts), Lane 3 (camera height and
  framing), Lane 1 (parked and moving traffic placement).
- **Type:** visual reference. **Compatible:** the ideas are; the engine's techniques
  (ray-traced reflections, huge texture budgets) are not. See §G for phone-browser
  equivalents.

### A2. The neon city role-playing game (official site, trailers)

- **Studied:** the official site, the founder's plaza frames (`ref-plaza-*`,
  `1ce1749c-*`, `5c27d63f-*`) that show the same kind of scene.
- **What makes it work:** vertical layering (walkways and ramps over plazas), signage
  as light sources, big paving slabs with dark joints and inset drains, bollards and
  planters that define pedestrian space, emissive signs that bloom slightly against a
  hazy sky.
- **Improves:** Lane 2 (Tower Quay plazas, the Long Night's street at night), Lane 5
  (signage type and lit wayfinding pillars as a model for in-world UI).
- **Type:** visual reference. **What we do not take:** its dark sci-fi palette. Ours is
  warm and everyday (`docs/QUALITY-BAR.md`, "What stays ours").

### A3. The life-sim series (official site, trailers)

- **Studied:** the official pages on households, build mode and social interactions.
- **What makes it work:** every object is an affordance (a chair offers "sit", a fridge
  offers "eat"), needs explain behaviour at a glance, a camera that cuts away walls,
  and small expressive reactions that sell personality.
- **Improves:** Lane 3 (interaction framework: approach, align, animate, state change),
  Lane 7 (interiors), Lane 4 (creator and wardrobe), Lane 8 (story beats).
- **Type:** interaction reference. ROOMATE already has the affordance model; the lesson
  is that every interaction ends in a visible animation, never an instant state flip.

### A4. The city-builder (official site, trailers; the site returned HTTP 406 here)

- **Studied:** from the founder's description and its public trailers.
- **What makes it work:** a road hierarchy (highway, arterial, local, pedestrian) that
  sets width, markings and furniture; districts that read from above by roof colour
  and density; public transport lines drawn as coloured routes over the map.
- **Improves:** Lane 2 (road hierarchy in `packages/world` district generation), Lane 5
  (the map's zoom levels and transit lines), Lane 1 (bus and train routes that exist on
  both the map and the street).
- **Type:** systems and layout reference.

### A5. The racing series (official site, trailers)

- **Studied:** the official site's car presentation.
- **What makes it work:** car paint is two layers (base colour plus a clear coat with a
  sharp reflection), wheels have depth (rim, spokes, tyre sidewall), lights are
  emissive with a bloom halo, and a car sits low with tyres visibly touching the road.
- **Improves:** Lane 1 (vehicle materials and the dealership preview), Lane 5 (the 3D
  showroom screen).
- **Type:** visual reference. Technique for us: `MeshPhysicalMaterial` with
  `clearcoat` on the body, an environment map to reflect, emissive light lenses. No car
  maker's shape, badge or name.

---

## B. Environment-art and architecture breakdowns

| Source       | Reached?                                              | What it is useful for                                                                                                                                                                                                                      | Lane | Type             | Licence                                                 |
| ------------ | ----------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---- | ---------------- | ------------------------------------------------------- |
| 80 Level     | Yes (search did not surface city breakdowns directly) | Production breakdowns: modular kits, trim sheets, vertex-colour wear, decal passes. Search terms that pay: "modular city", "trim sheet", "road material", "urban environment breakdown".                                                   | 2, 7 | Technique        | Articles are copyright; read, never copy images.        |
| ArtStation   | **Not reachable** (HTTP 403 from this machine)        | Portfolio breakdowns of city streets and night lighting. A lane with a browser can search "urban environment breakdown", "modular building kit", "asphalt material".                                                                       | 2, 7 | Visual reference | Each artwork is the artist's copyright. Reference only. |
| Games Artist | Yes                                                   | Environment, prop, material and stylised breakdowns (e.g. recent environment breakdowns of 28 November and 7 December 2026). The Material category is the one to mine for ground surfaces.                                                 | 2, 7 | Technique        | Copyright; reference only.                              |
| ArchDaily    | Yes                                                   | Real façades for the building kit: residential terraces, mixed-use blocks, glass towers, hotels, malls, stations. The source for believable proportions (storey 3.0 to 3.5 m, ground-floor retail 4 to 5 m, mullion spacing 1.2 to 1.5 m). | 2    | Visual reference | Photos are copyright; reference only.                   |
| Dezeen       | Yes                                                   | Contemporary interiors and shopfronts: material pairings (oak and terrazzo, brushed steel and glass), lighting in cafés and shops. Feeds Lane 7's interior upgrade and Lane 2's shop insides.                                              | 7, 2 | Visual reference | Copyright; reference only.                              |

**What to take from them, concretely:**

1. **Trim sheets over unique textures.** One 1024 or 2048 texture holding strips of
   cornice, sill, kerb face, window frame and fascia, mapped onto many kit pieces.
   This is how a small team gets detailed façades for a few megabytes.
2. **Vertex-colour wear and grime.** Dirt at the base of walls and under sills is
   painted in vertex colour and blended in the shader, so no extra texture is needed.
3. **Decals for the story of the ground.** Oil stains, patches, drains, manholes, road
   paint and puddles are separate decal layers over a tiling base, so the base can
   tile without the repetition showing.
4. **Real proportions.** The kit uses metre-true heights, so the raccoon's scale reads
   against doors (2.1 m), counters (0.9 m) and kerbs (0.12 to 0.15 m).

---

## C. Asset sources: licence and fit for a phone browser

Licences read on 14 December 2026. **A web game ships its files to the player's
browser**, where anyone can save them. That matters for any licence that asks us to
stop end users extracting the asset (see CGTrader below). CC0 has no such clause, which
is why CC0 stays our first choice (`CLAUDE.md` §12).

| Source                           | Licence (as read)                                                                                                                                                                                                                                                                      | Commercial | Attribution                         | Web-game caveat                                                                                                                                                                                                                          | Best for us                                                                                                                       |
| -------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- | ----------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| **Poly Haven**                   | CC0 for every HDRI, texture and model. Site logos, renders and text are not CC0; scraping is barred by the terms.                                                                                                                                                                      | Yes        | Not required                        | None. Download by hand or the documented API, not by scraping pages.                                                                                                                                                                     | HDRIs, ground and façade textures, a few street props.                                                                            |
| **ambientCG**                    | CC0 1.0, covering files and previews.                                                                                                                                                                                                                                                  | Yes        | Not required                        | None.                                                                                                                                                                                                                                    | Asphalt, road, paving, tactile paving, manhole covers, road-line decals, façades.                                                 |
| **Kenney**                       | CC0 for all game assets. Do not use the Kenney logo separately.                                                                                                                                                                                                                        | Yes        | Not required                        | None. Style is low-poly and flat-coloured: evaluate before mixing with PBR (the directive warns against dropping a low-detail kit into a high-quality scene).                                                                            | Blockout and layout kits (roads, suburban, commercial), furniture, nature.                                                        |
| **Quaternius**                   | **Mixed signals.** Pack pages (Downtown City MegaKit, Cars, Universal Animation Library) say CC0. The site's licence page shows the "Quaternius Asset License v1.0": commercial use, no attribution, but redistribution of the assets themselves barred.                               | Yes        | Not required                        | Record the exact text on the pack page at download, and the QAL clause in `DECISIONS.md`. Shipping a GLB inside our game is use in a product, which both texts allow.                                                                    | Downtown City MegaKit (315 modular city pieces, May 2026), Cars, Public Transport, Modular Train, animals, the animation library. |
| **Fab** (incl. Quixel Megascans) | Fab Standard License: commercial use, modify, ship inside a project; not resell or give away standalone. Personal and Professional tiers grant the same rights. Some listings are CC-BY instead. Quixel's own page (November 2026) says the full Megascans library is now free on Fab. | Yes        | Not under Standard; yes under CC-BY | Usable outside Unreal ("any compatible tools"). The page did not say whether shipped files must be protected: read the full EULA before the first Fab file. Megascans are photoreal and heavy (4K to 8K): only as a source to bake down. | Scanned ground and plants as bake sources; check the EULA first.                                                                  |
| **Sketchfab**                    | Per model. The store's Standard license allows commercial use without standalone redistribution; Editorial forbids commercial use. Free downloads carry a Creative Commons licence chosen by the author (CC0, CC-BY, CC-BY-SA, CC-BY-ND, CC-BY-NC…).                                   | Per model  | Per model                           | Avoid NC and ND. Avoid anything with a car maker's shape or badge. Log the exact licence per file.                                                                                                                                       | Individual hero props when CC0 or CC-BY.                                                                                          |
| **CGTrader**                     | Royalty-Free: may be used as "Incorporated Product" in a game; buyer must take "commercially reasonable measures to prevent the end user from gaining access" to the model. Editorial: news use only. Buyer is responsible for trademarks.                                             | Yes        | No                                  | **Poor fit for a browser game**: our GLBs are fetchable. Do not buy without a dated decision and a protection plan.                                                                                                                      | Only if nothing CC0 exists and the founder approves the spend.                                                                    |
| **Poly Pizza**                   | **Not reachable** (HTTP 403). Known to mix CC0 and CC-BY per model.                                                                                                                                                                                                                    | Per model  | Per model                           | Check each model's page.                                                                                                                                                                                                                 | Quick low-poly props.                                                                                                             |
| **Mixamo**                       | Adobe help page: royalty-free in personal, commercial and non-profit work, including games; needs a free Adobe ID. Adobe staff FAQ (2022): do not redistribute the raw files; no ML training.                                                                                          | Yes        | Optional                            | Clips baked into our GLB are use in a product. The account must belong to ROOMATE (`CLAUDE.md` §11): the founder signs in, not us.                                                                                                       | Humanoid clips to retarget (see §D).                                                                                              |

---

## D. Character animation and production tools

| Tool                                   | Reached?                                         | What it gives ROOMATE                                                                                                                                                                                                                                                                                                                  | Lane | Licence                                             |
| -------------------------------------- | ------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---- | --------------------------------------------------- |
| Mixamo                                 | Site yes; FAQ blocked (403), read through search | Hundreds of humanoid clips (sit, lie down, pick up, phone, dance, door open). Our raccoons are Meshy-rigged on a Mixamo-style biped, so retargeting is plausible, but raccoon proportions (short legs, big head) need per-clip fixes: foot contact, hand reach, head clearance. Waiting since 5 December on the founder's Adobe login. | 3    | Royalty-free in games; no raw redistribution        |
| Quaternius Universal Animation Library | Yes                                              | 120+ clips (8-way locomotion, jog, sprint, sit, swim, emotes) on a universal humanoid rig, GLB, with and without root motion. **The six movement speeds and the crowd** can come from here without an Adobe account. Retargeting caveats as above.                                                                                     | 3    | CC0 per pack page                                   |
| Blender                                | Not reachable (403) here; known                  | Retargeting, LOD generation (Decimate), UV unwrapping for trim sheets, baking Megascans down to phone textures, exporting glTF. Scriptable headless for a repeatable pipeline.                                                                                                                                                         | 3, 2 | GPL tool; output is ours                            |
| glTF-Transform (already in our stack)  | Known                                            | `meshopt`, `resize`, `ktx2` (via `toktx`), `dedup`, `prune`, `simplify` for LODs. The one-command asset pipeline.                                                                                                                                                                                                                      | all  | MIT                                                 |
| Adobe Substance 3D                     | Not reachable (403)                              | Material authoring (Designer) and painting (Painter). ambientCG also publishes Substance `.sbsar` versions of paving and asphalt, which allow tweaking tile size and wear before export.                                                                                                                                               | 2    | Paid subscription; would need the founder's account |

---

## E. Interface, product and interaction references

| Source                         | Reached?                          | What it teaches                                                                                                                                                                                                                                                                                                                                                                                                             | Lane |
| ------------------------------ | --------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---- |
| Apple HIG, Designing for games | Yes (read via its data feed)      | Let people play straight away; great defaults from the device; **teach through play**, with any written tutorial as a reference, not a gate; defer permission requests until the moment they are needed. iOS text: default 17 pt, **minimum 11 pt**; buttons default **44x44 pt**, minimum 28x28. Menus must work at 16:10, 19.5:9 and 4:3 without hiding content; use safe areas.                                          | 5, 4 |
| Apple HIG, Maps                | Yes (read via its data feed)      | Keep the map interactive; a **muted style** when the map carries rich custom content; **search plus category filters** (their own example is a mall's store types); **clear selection styling** (outline and colour change); **cluster** nearby points and expand them as people zoom; custom annotations in the app's own style, two or three characters max in a pin label; strong contrast between controls and the map. | 5    |
| Mobbin                         | Yes (most content behind a login) | Real shipped flows: search, place detail sheets, booking and confirmation, wallets. Use for the order of steps, not the look.                                                                                                                                                                                                                                                                                               | 5, 4 |
| Game UI Database               | **Not reachable** (403)           | Shipped game HUDs, maps, inventories, creators, filterable by screen type. A lane with a browser should study map screens and character creators.                                                                                                                                                                                                                                                                           | 5, 4 |
| Dribbble                       | Yes                               | Visual exploration only. Treat as concept, not proof that a flow works.                                                                                                                                                                                                                                                                                                                                                     | 5    |
| Behance                        | **Not reachable** (403)           | Whole design-system case studies.                                                                                                                                                                                                                                                                                                                                                                                           | 5    |

Our rules already exceed Apple's minimums (44 px targets, 14 px text in `CLAUDE.md`
§6). Keep them.

---

## F. Concrete asset shortlist by need

All CC0. Names are the exact IDs on the source, read from the sources' own catalogues on
14 December 2026. **Before download:** open the asset page, confirm the licence line,
pick the 1K (or 2K for hero surfaces) version, and log it in `ASSETS.csv`.

### F1. The ground (Lane 2, highest priority: the founder named it)

| Need                          | Poly Haven                                                                                                                       | ambientCG                                                                                      | Notes                                                                                                                              |
| ----------------------------- | -------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| Asphalt, clean and worn       | `asphalt_02`, `asphalt_03`, `asphalt_05`, `clean_asphalt`, `worn_asphalt`, `road_damaged_clean`                                  | `Asphalt031`, `Asphalt033`, `Road007`, `Road012A–C`, `Road014A–C`, `Road015A–C`                | `RoadNNN` sets include lane paint baked in: useful for one hero road, but our markings should be decals so they follow our layout. |
| Asphalt in snow (snow region) | `asphalt_snow`, `snow_floor`                                                                                                     |                                                                                                | Lane 2 weather.                                                                                                                    |
| Road markings                 |                                                                                                                                  | `RoadLines001` to `RoadLines011` (decal-ready, with alpha)                                     | Worn edges come with the texture, which is exactly the founder's "road paint that is worn at the edges".                           |
| Pavement slabs (plazas)       | `concrete_pavement`, `concrete_pavement_02`, `concrete_pavement_03`, `concrete_pavers_02/03`, `square_tiles_03`, `large_pebbles` | `PavingStones070` onwards (179 results; `PavingStones136`, `PavingStones150`–`153` are recent) | The plaza frames (`ref-plaza-*`) need large stone slabs with dark joints: pick a large-format slab, not brick pavers.              |
| Brick and herringbone paving  | `brick_pavement`, `brick_pavement_02/03`, `herringbone_pavement_02/04`, `brick_crosswalk`                                        |                                                                                                | Market Row and residential streets.                                                                                                |
| Tactile paving at crossings   |                                                                                                                                  | `TactilePaving001` to `TactilePaving007`                                                       | Directly answers "tactile paving at crossings".                                                                                    |
| Kerb and edge stones          | `concrete_floor_worn_001` (kerb face), granite from `granular_concrete`                                                          | "Paving Edge" category                                                                         | A kerb is a mesh with height (0.12 to 0.15 m) plus a trim strip, not a texture alone.                                              |
| Manholes and drains           | model `water_manhole_cover`                                                                                                      | `ManholeCover001` to `ManholeCover011`, `Grate001/002`                                         | As decals (flat) on the road, so they cost no draw call beyond the decal batch.                                                    |
| Puddles and wet patches       |                                                                                                                                  | `Ground050` (puddle), `Leaking006`                                                             | Better as a roughness mask than a texture: see §G "wet roads".                                                                     |
| Grass, soil, gravel           |                                                                                                                                  | `Grass001`–`008`, `Gravel020`–`043`, `Ground037`                                               | Verges, parks, The Green.                                                                                                          |
| Driveways                     | `grooved_concrete_driveway`, `interlocking_concrete_pavers`                                                                      |                                                                                                | The residential frame shows a pale concrete driveway.                                                                              |

### F2. Buildings (Lanes 2 and 7)

| Need                                  | Source and ID                                                                                                                                                 | Notes                                                                                                                                                                                                                                                                   |
| ------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Modular downtown kit                  | **Quaternius Downtown City MegaKit** (May 2026, 315 modular pieces, shared texture sets, glTF; part free, full kit via the paid Source tier)                  | The single best fit for Tower Quay and downtown: modular storeys, shopfronts and roof pieces on one atlas. The paid Source version adds a fake window-interior shader and vertex-colour wear (the two techniques in §B); buying it is a money decision for the founder. |
| Low-poly kits for layout and blockout | Kenney City Kit Commercial (50), Suburban (40), Industrial (40), Roads (90), Modular Buildings (100)                                                          | Flat-coloured. Use for blockout and for distant LOD, re-materialled with our PBR set. Not as finished hero buildings.                                                                                                                                                   |
| Façade textures                       | ambientCG `Facade001`–`025C` (glass curtain walls and office grids), Poly Haven `concrete_tile_facade`, `exterior_wall_cladding`, `exterior_wall_cladding_02` | Glass curtain walls for towers; cladding for the residential frame's cream render.                                                                                                                                                                                      |
| Brick                                 | ambientCG `Bricks097`–`Bricks113B`; Poly Haven `brick_wall_001`–`13`, `dark_brick_wall`, `painted_brick`                                                      | The residential frame pairs cream render with dark brick at ground level.                                                                                                                                                                                               |
| Concrete                              | ambientCG `Concrete023`–`Concrete049`; Poly Haven `concrete_wall_001`–`008`, `brushed_concrete`                                                               | Towers, plazas, stairs.                                                                                                                                                                                                                                                 |
| Metal and roof                        | ambientCG `Metal032`–`Metal064`, `CorrugatedSteel009`, `RoofingTiles012A`–`014A`                                                                              | Plant rooms, fascia, roof edges.                                                                                                                                                                                                                                        |
| Interiors (Lane 7)                    | ambientCG `WoodFloor039`–`064`, `Tiles131`–`144`; Poly Haven furniture category (85 models)                                                                   | Floors and finishes for the interior upgrade.                                                                                                                                                                                                                           |

### F3. Vehicles (Lane 1)

| Source                                                      | What                                    | Fit                                                                                                                                                                      |
| ----------------------------------------------------------- | --------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Kenney Car Kit (45, CC0, v3.1 April 2026)                   | Sedans, SUVs, taxi, police, van, truck… | Clean, consistent, cheap. Stylised: upgrade the body to a clear-coat material, add emissive lights and real tyre sidewalls, and they read far better than today's boxes. |
| Quaternius Cars (8, CC0)                                    | Eight cars                              | Same style family; fills gaps.                                                                                                                                           |
| Quaternius Public Transport (CC0)                           | Bus, tram-type vehicles                 | Buses for Lane 1's bus line.                                                                                                                                             |
| Kenney Train Kit (100, CC0), Quaternius Modular Train (CC0) | Trains, track, platforms                | Train stations.                                                                                                                                                          |
| Kenney Watercraft Kit (45, CC0)                             | Boats, ferry                            | Saltmere ferry.                                                                                                                                                          |
| Poly Haven `covered_car`                                    | A car under a cover                     | A parked-car prop with photoreal materials.                                                                                                                              |

The founder's bar is premium sports cars, supercars and executive saloons with
convincing proportions. No CC0 source reliably offers those at the founder's level.
The realistic path: CC0 cars as the common traffic, and **two to four original hero
cars** for the dealership and ownership (Meshy text-to-3D from our own brief, in the
Lane 3 budget, or a Blender model), each under the triangle budget below. A dated
decision before spending.

### F4. Street props (Lane 2)

Poly Haven (CC0): `street_lamp_01`, `street_lamp_02`, `fire_hydrant`,
`concrete_road_barrier`, `concrete_road_barrier_02`, `modular_street_seating`,
`painted_wooden_bench`, `planter_box_01`–`03`, `planter_pot_clay`, `potted_plant_01`–`04`,
`CoffeeCart_01`, `WetFloorSign_01`, `CashRegister_01`, `cardboard_box_01`,
`hand_truck`; the "hidden_alley" collection (39 models). These are photoreal and
often 5k to 40k triangles: decimate to LOD0 under 2,000 for anything repeated, and
instance them.

Kenney City Kit Roads and Quaternius Modular Streets Pack (CC0): traffic lights,
signs, bollards, bins, bus stops, cones. Low-poly; re-material.

### F5. Trees and planting (Lane 2)

Poly Haven: `jacaranda_tree`, `island_tree_01`–`03`, `tree_small_02`, `fir_tree_01`,
`pine_tree_01`, and the plants category (57). Kenney Nature Kit (330) and Quaternius
Stylized Nature MegaKit for distance and forest density. Street trees should be one
hero mesh with **alpha-tested leaf cards** at LOD0 and an impostor (a camera-facing
textured quad) beyond about 60 m.

### F6. HDRIs, by time of day and weather (Lane 2 lighting, Lane 5 weather)

Poly Haven only. Use 1K for lighting (the PMREM prefilter blurs it anyway) and a
separate sky dome or our own gradient sky for the visible background.

| Mood                  | Candidates                                                                                                                                                                    |
| --------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Clear midday city     | Urban category (502), midday subset; pick one with a street-canyon horizon.                                                                                                   |
| Overcast, soft        | `kloofendal_overcast`, `binnenalster`, `cambridge`, `limehouse`, `konzerthaus`, `hotel_rooftop_balcony`                                                                       |
| Golden hour, sunset   | Sunrise-sunset category (228), e.g. `evening_road_01`                                                                                                                         |
| Night city            | `modern_buildings_night`, `rooftop_night`, `cobblestone_street_night`, `shanghai_bund`, `hansaplatz`, `neuer_zollhof`, `night_bridge`, `dresden_station_night`, `street_lamp` |
| Indoor (shops, cafés) | `warm_restaurant_night`, `warm_bar` and the indoor category                                                                                                                   |
| Pure sky (no ground)  | `*_puresky` variants, e.g. `kloofendal_misty_morning_puresky`                                                                                                                 |

A note on neutrality: several HDRIs are captured in identifiable real places. As
lighting they are invisible, but **never show an HDRI as the visible background** in
a way that a real skyline can be recognised (`CLAUDE.md` §5, global game).

---

## G. three.js techniques and what they cost

Our stack: three.js 0.187, R3F 9, drei 10.7, WebGL 2 only. Every addon named below is
present in the installed three (checked: `examples/jsm/csm/`, `loaders/KTX2Loader.js`,
`libs/basis/`, `geometries/DecalGeometry.js`, `BatchedMesh`). New npm packages
(`postprocessing`, `n8ao`) need a dated line in `DECISIONS.md` (`CLAUDE.md` §7).

Cost scale, per frame, relative: **light** (a few percent of a mid phone's frame),
**medium** (worth a tier switch), **heavy** (high tier only). Measure on a device.

| Technique                                                             | What it buys against the reference                                                                 | Cost                                                                                                                                                                                                                                                                                                                                        | Tier                                                       | Notes                                                                                                                                                                                                                                                                                                                        |
| --------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **`MeshStandardMaterial` (PBR) in place of Lambert**                  | Grain, wear, roughness variation, reflections: the end of "plastic" concrete and "carpet" asphalt. | Medium per pixel (per-fragment lighting and env lookup); **no extra draw calls** if the batches keep one material each.                                                                                                                                                                                                                     | Mid and high; Lambert stays the low tier                   | Keep the batch structure in `districtMaterials.ts`: one PBR material per batch, colour still per instance. The biggest single visual jump.                                                                                                                                                                                   |
| **HDRI environment through PMREM**                                    | Image-based light and reflections; shade that is bluish and sun that is warm.                      | One-off prefilter at load; per-frame cost is inside the PBR shader. A 1K `.hdr` is about 1.5 to 3 MB; store it as RGBE PNG or 512 px to keep the 8 MB first load.                                                                                                                                                                           | All (low gets the gradient env)                            | Replaces `gradientEnvironment.ts` on mid and high. Reverses a past decision, so it needs a dated line in `DECISIONS.md`.                                                                                                                                                                                                     |
| **Tone mapping: AgX or ACES** in place of Neutral                     | Highlights that roll off (lit windows, signs, wet reflections) instead of clipping.                | Free (part of the output shader).                                                                                                                                                                                                                                                                                                           | All                                                        | Pick by screenshot against the night frame (`ref-night-corner-cafe`); the three curves treat saturated lights differently, so judge on the neon and the lit awnings.                                                                                                                                                         |
| **Exponential height fog**                                            | Depth and haze; hides the LOD cull distance; "no view ends in void".                               | Light.                                                                                                                                                                                                                                                                                                                                      | All                                                        | `FogExp2` plus a skyline layer of low-poly towers inside the fog.                                                                                                                                                                                                                                                            |
| **CSM, cascaded shadow maps** (`three/addons/csm/CSM.js`)             | Sharp shadows near the raccoon and shadows that still reach the end of the street.                 | One extra shadow render per cascade: 2 cascades on mid, 3 or 4 on high, about doubling to quadrupling shadow-pass draw calls. 1024² per cascade on mid, 2048² on high.                                                                                                                                                                      | Mid and high                                               | Every PBR material must be passed through `csm.setupMaterial`. Low tier keeps the single fitted shadow plus blob shadows.                                                                                                                                                                                                    |
| **Soft shadow filtering** (PCFSoft)                                   | Soft shadow edges like the reference.                                                              | Light to medium.                                                                                                                                                                                                                                                                                                                            | Mid and high                                               | VSM is softer but leaks; PCFSoft is the safe default.                                                                                                                                                                                                                                                                        |
| **Blob and contact shadows**                                          | Nothing floats: a dark soft ellipse under every character, car and prop.                           | Light: one instanced quad batch, **one draw call** for all of them. drei `ContactShadows` is heavier (an extra depth render): use it only in the studio and creator.                                                                                                                                                                        | All                                                        | The single cheapest fix for "floating objects".                                                                                                                                                                                                                                                                              |
| **N8AO** (npm `n8ao`, CC0)                                            | Ambient occlusion in corners, under benches, at kerb lines, where walls meet the ground.           | Medium to heavy at full res. `halfRes` gives about 2x to 4x speed-up; quality modes Performance to Ultra (8 to 64 samples). Needs WebGL 2 (we have it).                                                                                                                                                                                     | High, maybe mid at half res and "Performance"              | Use `N8AOPostPass` inside pmndrs `postprocessing`. Set quality once at start: changing it recompiles shaders.                                                                                                                                                                                                                |
| **pmndrs `postprocessing`** (Zlib)                                    | One merged pass for bloom, tone mapping, vignette, colour grade, SMAA.                             | Each `EffectPass` merges its effects into one full-screen pass. Bloom: medium (mip chain). SMAA: light to medium. Using it means renderer `antialias: false`.                                                                                                                                                                               | Mid and high                                               | Tone mapping moves into `ToneMappingEffect`, renderer set to `NoToneMapping`. Keep bloom subtle (`docs/GRAPHICS.md`: "avoid excessive bloom").                                                                                                                                                                               |
| **KTX2 / Basis Universal** (`KTX2Loader`, transcoder in `libs/basis`) | PBR sets without blowing memory on phones.                                                         | GPU memory about a quarter to an eighth of RGBA8 (a 1K RGBA8 texture with mips is about 5.3 MB on the GPU; as ASTC or ETC2 about 0.7 to 1.4 MB). ETC1S for colour and roughness (smallest download), UASTC for normal maps (quality). Transcoder wasm adds about 0.5 MB once.                                                               | All                                                        | The enabling step for every texture above. glTF-Transform's `ktx2` command (needs `toktx`) does it in the pipeline. Revisits the 2026-12-05 WebP decision for world textures only; raccoons can stay WebP.                                                                                                                   |
| **Meshopt geometry compression**                                      | Smaller GLB downloads.                                                                             | Decode on load, negligible.                                                                                                                                                                                                                                                                                                                 | All                                                        | Already used for the raccoons; extend to every kit GLB.                                                                                                                                                                                                                                                                      |
| **Instancing and `BatchedMesh`**                                      | Hundreds of lamps, bollards, trees, cars for a handful of draw calls.                              | `InstancedMesh`: one draw call per mesh and material however many copies. `BatchedMesh` (three r159+): different meshes sharing one material in one call, with per-instance visibility.                                                                                                                                                     | All                                                        | We already instance. `BatchedMesh` suits a kit with many distinct props on one atlas (the Downtown MegaKit's shared textures).                                                                                                                                                                                               |
| **LOD and impostors**                                                 | Detail near, cheap far, a skyline that does not cost a city.                                       | drei `<Detailed>` swaps meshes by distance (no extra calls, more memory). Impostors: one textured quad per distant tree or tower, one draw call per batch.                                                                                                                                                                                  | All                                                        | Our LOD bands (45 / 110 / 260 m) already exist in `lodTuning.ts`; kits need three levels each: LOD0 full, LOD1 about 40%, LOD2 box or impostor.                                                                                                                                                                              |
| **Decals**                                                            | Road paint, patches, oil, drains, manholes, puddles: the ground's story without unique textures.   | Three ways, cheapest first: (1) **mesh decals**, flat quads a few millimetres above the road, instanced with an alpha texture atlas: one draw call for all of them; (2) `DecalGeometry`, projected onto meshes: one geometry per decal, fine for a few hero marks; (3) screen-space deferred decals: not practical in our forward renderer. | All                                                        | Use (1) for everything on flat ground. ambientCG `RoadLines*`, `ManholeCover*` and `Grate*` as the atlas sources. Push polygon offset to stop z-fighting.                                                                                                                                                                    |
| **Trim sheets and texture atlases**                                   | Detailed façades and kerbs on one texture; fewer materials, fewer calls.                           | One texture set (2K) for a whole kit. Requires UV work in Blender.                                                                                                                                                                                                                                                                          | All                                                        | The production technique behind every modular city breakdown.                                                                                                                                                                                                                                                                |
| **Wet roads**                                                         | The night-café frame: wet asphalt mirroring lit windows.                                           | Cheap version: lower roughness in a puddle mask, plus the env map, plus a few stretched emissive streaks under lights: light. Real reflections (`Reflector` planar or screen-space reflections): heavy, a second scene render.                                                                                                              | Cheap on all, planar only on high and only on hero streets | Lane 2 weather drives a single `wetness` uniform shared by every ground material.                                                                                                                                                                                                                                            |
| **Lit windows and interior mapping**                                  | Towers with varied lit windows at night; shopfronts with depth.                                    | Emissive window mask on the façade atlas, randomised per instance: free. Interior mapping (a fake room behind glass via a cube-map lookup in the shader): light to medium per window pixel, no geometry.                                                                                                                                    | All for emissive, mid and high for interior mapping        | Quaternius' Source tier ships a fake-interior shader; the technique can also be written in `onBeforeCompile` the way `detailShaderPatch` already patches our materials.                                                                                                                                                      |
| **Frustum and distance culling**                                      | Only what the camera sees is drawn.                                                                | three culls per object by bounding sphere; an `InstancedMesh` is culled as one whole, so split instanced batches per street block.                                                                                                                                                                                                          | All                                                        | Today a district batch can be one giant instanced mesh: split by block so the far side of the district is culled.                                                                                                                                                                                                            |
| **Device quality tiers**                                              | The best image a device can hold, and a good fallback.                                             | None by itself.                                                                                                                                                                                                                                                                                                                             | All                                                        | Low: Lambert or unlit-plus-baked, blob shadows, no post, pixel ratio 1.25. Mid: PBR, HDRI, 2 CSM cascades, SMAA, bloom, KTX2 1K. High: plus N8AO half-res, 3 to 4 cascades, 2K hero textures, interior mapping. Detect on first frames and drop a tier on sustained slow frames (pixel ratio first, as `CLAUDE.md` §3 says). |

### Budgets to keep while doing this

- **Draw calls:** the street budget is 40 (`docs/FEEL.md`). PBR, HDRI and decals add
  none if they reuse batches; CSM and post add passes, not object calls. Count passes
  separately and report both.
- **Triangles:** today a district is about 40,000. A target for the new street at LOD0
  within 45 m: 150,000 to 250,000 on mid, measured; raccoons stay under 12,000 each.
  Repeated props under 2,000 at LOD0; cars under 8,000 at LOD0, 1,500 at LOD1.
- **First load under 8 MB** (`CLAUDE.md` §9): the HDRI, the ground set and one district
  kit at 1K KTX2 fit; everything else streams after the first frame.
- **Texture memory:** aim under 150 MB on mid phones, counted from the KTX2 sizes, not
  the download.

---

## H. Further research (the prompt's §13F), the useful answers

| Problem                        | What the research says works on a phone browser                                                                                                                                                                                                                                                                                                              | Lane |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---- |
| Realistic asphalt              | A tiling base with two scales of noise (macro tone variation every 10 to 20 m, micro grain), decals for paint and patches, roughness lowered in wheel tracks. Never one texture stretched over a road.                                                                                                                                                       | 2    |
| Modular buildings              | A grid (for example 3 m storey, 1.5 m bay), pieces snapped to it, one trim sheet and one atlas per district style, variation by piece choice and per-instance tint, never by unique textures.                                                                                                                                                                | 2    |
| Procedural city generation     | We already generate districts in `packages/world`. Add a road hierarchy (arterial, local, pedestrian) that drives width, markings and furniture rhythm, and lot rules that pick a building type by district.                                                                                                                                                 | 2    |
| Urban night lighting           | Light pools from streetlights are faked: an emissive lamp head, a soft radial decal on the ground under it, bloom; real point lights only for the few nearest (three's forward renderer pays per light per pixel). Lit windows from an emissive mask. The street already does the pools and the lit windows; what it lacks is reflection, signage and bloom. | 2    |
| NPC crowds                     | Distance tiers: full skinned animation near, reduced bone updates mid, baked vertex animation or impostors far. We already bake crowd animation (`crowdBake.ts`); add the far tier.                                                                                                                                                                          | 3    |
| Traffic simulation             | Lane graph with stop lines and simple car-following (keep a gap, brake for the car ahead, wait at red). Cars on rails along lanes, wheels rotating by distance travelled.                                                                                                                                                                                    | 1    |
| Camera collision               | Raycast or sphere-cast from the character to the desired camera spot against a simplified collision layer (boxes, not render meshes); pull the camera in, ease it back out; fade occluding meshes instead of snapping when the cast is short.                                                                                                                | 3    |
| Indoor and outdoor transitions | Cut away or fade the ceiling and the camera-side walls when inside, switch the environment map and fog, and narrow the camera's allowed distance.                                                                                                                                                                                                            | 3, 7 |
| Interactive world maps         | One source of places for both map and world (the directive's §18). Clustering by zoom (a grid or quadtree per zoom level), muted base style, category filters, place sheet from the side in landscape.                                                                                                                                                       | 5    |
| Multimodal navigation          | Route over a graph of walk edges, road edges and transit lines with transfer costs; offer only modes whose network reaches both ends; show stages, time and fare before confirm.                                                                                                                                                                             | 1, 5 |
| Responsive mobile HUD          | Thumb arcs on the bottom corners, status along the top, a hide-HUD toggle, nothing over the middle (`CLAUDE.md` §3). Apple's minimums are below ours: keep ours.                                                                                                                                                                                             | 5    |
| Onboarding                     | Teach through play; written help as a reference, not a gate (Apple HIG, games).                                                                                                                                                                                                                                                                              | 5, 8 |
| Accessibility in 3D            | Reduce motion setting (camera bob, shake), text size, high-contrast outlines on interactables, subtitles for speech, colour never the only signal.                                                                                                                                                                                                           | 5    |
| Character animation blending   | Blend trees by speed (six speeds blend from one parameter), foot-lock or stride matching to stop sliding, additive layers for look-at and lean.                                                                                                                                                                                                              | 3    |
| Real-time multiplayer          | We already run Colyseus with server authority and client prediction. Keep NPCs and traffic deterministic from a shared seed and clock, so only player state goes over the wire.                                                                                                                                                                              | 6    |

---

## I. What this research changes, in one list

1. Move the street from Lambert to PBR, lit by an HDRI, on mid and high tiers, with
   Lambert kept as the low tier. (Lane 2, with Lane 6 checking performance.)
2. Build the ground from CC0 sets as a tiling base plus an instanced decal batch for
   paint, drains, manholes, patches and puddles. (Lane 2.)
3. Extend the blob shadows the crowd already has to cars, props and buildings now; add CSM and N8AO on high. (Lane 2.)
4. Adopt KTX2 for world textures in the asset pipeline. (Lane 2 with the coordinator.)
5. Evaluate the Quaternius Downtown City MegaKit as the base of Tower Quay. (Lane 2.)
6. Replace the box traffic with CC0 car kits re-materialled with clear coat and lights;
   commission a few original hero cars for ownership. (Lane 1.)
7. Use the Quaternius animation library to cover the six movement speeds without an
   Adobe account. (Lane 3.)
8. Build the map to Apple's map principles: muted base, clusters, filters, clear
   selection, side sheet. (Lane 5.)

Each of these is ranked and owned in `docs/IDEAS.md`.
