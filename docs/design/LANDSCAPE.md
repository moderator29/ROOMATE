# Landscape and planting (Lane 28)

Owner: Lane 28, Cloud C. Written 14 December 2026, late night.
Callers: Lane 2 (city layout, weather), Lane 10 (estates, buildings), Lane 26 (the five showcase homes), Lane 27 (resorts), Lane 31 (planter slots W-03, roof parks W-11, street sections W-18), Lane 21 (street sections).

## 1. What the founder asked for

His words, 14 December (`docs/refs/chat-prompts/2026-12-14-frontend-transformation-camera-world-map.md` §4): "Treat landscaping as an important part of world design." Large shade trees, decorative trees, palm trees, flowering trees, small garden trees, hedges, flower beds, decorative plants, bushes, grass varieties, potted plants, garden borders, ground cover. Correct scale, natural proportions, attractive silhouettes, natural shadowing, no repeated identical arrangements, **no trees floating above the ground, no objects intersecting buildings or roads**. "The environment should look designed by a professional environment artist."

The references (studied, never copied):

| Reference                                                                                                                                                                                                                                    | What we take                                                                                                                      |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| `high-gen/ref-modern-duplex-street.jpg` (THE ROOMATE architecture)                                                                                                                                                                           | Clipped hedges along the back of the pavement, lawns, young street trees with clear stems, nothing on the drive or the path.      |
| `vehicles-residential/ref-curved-villas-street-dusk.jpg`                                                                                                                                                                                     | Verge planting: ornamental grasses, lavender-blue flowering shrubs, clipped balls; young multi-stem trees lit from below at dusk. |
| `vehicles-residential/ref-villa-pergola-terrace-pool.jpg`                                                                                                                                                                                    | Tropical paddle leaves planted against glass, a tall hedge round the pool, planters on the deck.                                  |
| `architecture-interiors/ref-tropical-pavilion-house.jpg`                                                                                                                                                                                     | Palms and fan palms planted up to the walls; layers of height.                                                                    |
| `architecture-interiors/ref-luxury-estate-courtyard-pools.jpg`, `ref-twin-villa-louvres-pool.jpg`, `ref-walled-villa-compound.jpg`, `ref-lake-resort-pool.jpg`, `ref-community-clubhouse-pool-park.jpg`, `ref-rooftop-pool-amphitheatre.jpg` | Pool planting, courtyard planting, boundary hedges, roof planters.                                                                |

## 2. The library: species by form

Every species is data in `packages/content/src/landscape/species.ts`: form, height and spread ranges, clear stem, trunk radius, leaf, bark and flower colours, the climate bands it is hardy in, the settings it may be planted in, the ground clearance it needs, whether it is solid, its wind response and its LOD ladder. All names are ordinary plant names.

| Form       | Species                                                                      | Built as (client, `plantShapes.ts`)                                                                                                                                             |
| ---------- | ---------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Broadleaf  | street plane, field maple, young birch, flowering cherry                     | Tapering trunk, five visible limbs, ~100 leaf-cluster cards on a Fibonacci ellipsoid shell with outward normals so flat cards light like a volume; blossom cards for the cherry |
| Conifer    | Scots pine (rounded cap, tall clear stem), spruce (dense cone to the ground) | Straight stem, whorls of drooping needle-spray ribbons, layered crossed skirt cards for mass, a leader at the top                                                               |
| Palm       | windmill palm (fan), date palm (feather)                                     | Ringed stem from a curved spline; arching frond ribbons (young fronds up, old fronds hang) or fan cards on stiff stalks; a skirt of dead fronds                                 |
| Hedge      | clipped box (0.8–1.1 m), laurel (1.5–1.9 m)                                  | A 1 m module: an opaque core boxed square with leaf clusters standing proud of the top and both faces; instances stretch it to any length                                       |
| Green wall | ivy wall                                                                     | The hedge module, one face only, flat to the wall                                                                                                                               |
| Shrub      | clipped ball, flowering shrub                                                | Opaque core and leaf clusters round it; flower heads on top                                                                                                                     |
| Grass      | feather grass, fountain grass                                                | Crossed blade cards, dark at the root and pale at the tip                                                                                                                       |
| Flowers    | lavender, bedding flowers                                                    | Grass base and flower-head cards                                                                                                                                                |
| Tropical   | paddle plant                                                                 | Broad torn leaves on stalks, radiating up and out                                                                                                                               |
| Lawn       | (a surface, not a species)                                                   | Mown-grass tile in two mowing directions, laid in world space (`Lawns.tsx`)                                                                                                     |

**Textures.** One 1024x512 foliage atlas of eight cells (broadleaf cluster, needle spray, feather frond, fan leaf, grass tuft, blossom, paddle leaf, bark), painted at start-up by a small deterministic software painter (`foliageAtlas.ts`). Zero bytes on the first load. Cells are painted in near-white greys; the species colour (vertex colour) and the plant's own tint (instance colour) give the hue, so one cell serves a lime birch and a dark laurel. Transparent texels are filled with the cell's mean leaf grey so mips never halo.

## 3. Climate bands and settings

Bands, from `docs/design/WEATHER.md`: **temperate** (Riverside), **warm coast** (Saltmere), **snowy north** (Whitepine). `REGION_CLIMATE` maps a region to its band.

Settings: `street` (commercial kerbs), `residential` (house streets), `median`, `verge`, `front-garden`, `estate`, `park`, `forest`, `pool`, `plaza`, `roof-terrace`, `balcony`.

`PLANTING_PALETTES[band][setting]` is a weighted species list (`palettes.ts`). Highlights:

| Setting                | Temperate                                               | Warm coast                               | Snowy north          |
| ---------------------- | ------------------------------------------------------- | ---------------------------------------- | -------------------- |
| Street                 | plane, maple, the odd pine                              | date palms, some planes                  | maple, pine, spruce  |
| Residential street     | maple, young birch, cherry                              | date and windmill palms                  | birch, maple, spruce |
| Verge                  | feather grass, lavender, flowering shrub, clipped balls | fountain grass, lavender, balls, paddle  | feather grass, balls |
| Front garden           | birch, maple, cherry, a spruce                          | windmill palm, cherry, date palm, paddle | spruce, birch, maple |
| Pool                   | paddle, windmill palm, fountain grass                   | paddle, date and windmill palms, grass   | clipped balls, grass |
| Roof terrace / balcony | birch, grasses, balls, lavender                         | paddle, windmill palm, grass             | grass, balls         |

A test fails if any palette lists a species outside its hardiness bands (no palm in the snowy north, ever).

## 4. Placement rules (the API)

Pure, deterministic functions in `packages/world/src/landscape/`. Randomness is a hash of each record's own id, so a plant is the same on every device and adding a tree at one end of a street never reshuffles the other end. **Every rule returns only records that pass `clearOf`.**

`clearOf(record, keepouts)` refuses a plant when, at ground level:

- its clearance circle (trunk and pit, root ball, or the hedge's depth along its whole run) touches a carriageway, a driveway, a path or crossing (`openings`), or a building footprint;
- it stands within its clearance plus 2.2 m of a door;
- a tree's crown, after its lean, would reach through a wall (it may come within 85% of its radius: outer leaves brush a facade, never pass through it).

`fitCrown` first makes a street tree fit as a real one is made to: it leans up to 0.1 rad away from the facade towards the light, then is pruned narrower, down to 80% of its species' smallest crown; past that it is not planted.

| Call                                                                  | Use                                                                                                                       |
| --------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| `plantAlong(context, from, to, { spacing, container, species })`      | Street trees, avenues, medians. 9 m centres by default, with jitter along the kerb only.                                  |
| `hedgeAlong(context, from, to, { height: 'low' \| 'tall', species })` | A clipped hedge in ~1.2 m modules, broken exactly where a drive, path or door crosses it.                                 |
| `vergeAlong(context, from, to, width)`                                | Verge and bed strips: grasses, flowering shrubs, balls.                                                                   |
| `scatterIn(context, area, { density, minGap, forms, y, container })`  | Gardens, beds, woodland: deterministic dart throwing with a minimum gap.                                                  |
| `poolPlanting(context, pool, sides, out)`                             | A palm at each planted corner, then a tropical bed along each named side, set back off the coping.                        |
| `plantersAt(context, points, { container, soil })`                    | Roof-terrace and balcony planters and pots, at any storey (`y`).                                                          |
| `plantSlot(kind, slot, band, keepouts)`                               | **The one call for a slot**: `tree-pit`, `planter`, `pot`, `bed`, `roof-park`, `green-wall`. Returns `{ plants, lawns }`. |
| `lawn(id, bounds, y)`                                                 | A lawn rectangle on the ground or a roof.                                                                                 |
| `districtPlanting(layout, band)` / `keepoutsOf(layout)`               | Lane 2's seam: plants a generated district from its own `dressing` list (see §7).                                         |

**Every building works** (the founder, 14 December: lifts, entrances, roads): a caller passes every entrance, lift lobby and stair door in `doors`, and every drive, path, crossing and lobby apron in `openings`. Roof, podium and terrace planting (`y > 0`) stands on a building, so it is not tested against roads or footprints; it is tested against `doors` and `openings`, and the caller passes the roof's own lift lobby, stair head and walkways there.

`PlantingContext` is `{ id, band, setting, keepouts }`; `Keepouts` is `{ roads, footprints, doors, openings }` in district metres.

**Neat streets** (the founder, 14 December: "make it organized neat street"): in every setting except `park`, `forest` and `estate` (`isNatural`), trees stand on an exact rhythm with no jitter, verges and beds are regular staggered borders with no rolled gaps, and front-garden trees sit on the garden's centre line. Natural scatter is kept for parks, forest and wild ground. Tested in `landscape.test.ts` ("neat streets"). The rolled points Lane 2's layout hands over still carry its own ±0.6 m jitter along the kerb; Lane 21's road kit rhythm should replace them (asked in the hand-back).

## 5. Levels of detail

Each species carries `lod: { near, mid, far }` in metres from the camera (trees 38/95/320, palms 40/100/320, hedges 32/90/200, low planting 26/60/140).

| Tier               | What draws                                                                                                     | Cost per plant                                                                                                           |
| ------------------ | -------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| Near               | Full shape                                                                                                     | broadleaf 356 tris (cherry 426), pine 304, spruce 464, palms 364–416, hedge module 76, shrub 54–74, grass 12, flowers 20 |
| Mid                | Fewer, larger cards, fewer sides                                                                               | broadleaf 138, conifers 112–162, palms 120–132, hedge 34, grass 6                                                        |
| Far (trees)        | A baked impostor: two crossed cards showing the species photographed once, at start-up, from its own near mesh | 4 tris                                                                                                                   |
| Far (low planting) | Its mid shape, until `lod.far`                                                                                 | as mid                                                                                                                   |
| Beyond `lod.far`   | Nothing                                                                                                        | 0                                                                                                                        |

Tiers are recomputed from the camera only when it has moved 2 m.

**Draw calls: four for all planting, whatever the species mix** (`Planting.tsx`): one `BatchedMesh` holds every species' near and mid geometry with one material (a plant changes tier by changing which geometry its instance points at); one instanced mesh of far impostors; one instanced mesh of contact shadows; one instanced mesh of containers (tree pits, planters, pots). Lawns add one. On a device without the multi-draw extension three.js falls back to one call per visible plant; the device tiers should cap density there (see §9).

Measured (unit test arithmetic, `planting.test.ts` budget: near < 1,400, mid < 400 tris per plant):

| Scene                      | Plants | All near (worst case) | All mid | Draw calls                    |
| -------------------------- | ------ | --------------------- | ------- | ----------------------------- |
| Market Row, planted        | 482    | 56,900                | 23,100  | 4 (was 2 for the blob crowns) |
| Residential harness street | 552    | 45,600                | 19,500  | 4 + 1 lawn                    |

In a frame only plants inside 38 m are near; the harness's street frame reports 24k triangles for the whole scene, buildings included.

## 6. Wind

`windMaterial.ts`: a Lambert material (the district's own) whose vertex shader adds, after the instance or batch matrix, a lean downwind with a slow gust and a rock at the species' rate, a little cross-sway, and a per-card shiver. Each vertex carries its sway (metres at the top in a gale, scaled by height share to the power 1.6, so the root never moves), its flutter and its rate in an `aWind` attribute, so one material serves every species. The phase is the plant's own position, so a street never rocks in step.

Strength: `WIND_BY_WEATHER` (bright 0.3, overcast 0.55, rain 0.85), eased over a couple of seconds so a shower makes the trees pick up rather than snap. `windFromSpeed(m/s)` (gale = 17 m/s) is ready for Lane 2's `windMps` from `WEATHER.md` the day it is exported; `<Planting wind={…} windBearing={…} />` takes it directly.

## 7. Seam with Lane 2's layout

Lane 2's generator still decides _where_ street furniture goes: `dressing` rolls trees and planters per 100 m of pavement and keeps them off corners, crossings and hand-dressed fronts. The kit no longer draws a tree (`kit.ts` `case 'tree'` returns nothing) or a planter's shrub blob (the tub stays, sized by `STREET_PLANTER`). `districtPlanting(layout, band)` grows a library species at each rolled point, fits it to the walls, drops it if it would stand in the road, on a door or in a building, and adds a clipped hedge and a bed round each courtyard. In the game, `StreetScene` draws `<Planting plants={MARKET_ROW_PLANTING.plants} weather={weather.id} />`.

## 7b. Seam with Lane 10's building kit

`keepoutsOfBuilding(building, level)` reads an assembled building's own records (`packages/world/src/landscape/buildingSeam.ts`, structurally typed on Lane 10's `AssembledBuilding`): on the ground its colliders, its doors and a 3 m clear zone each way from every drive and path mouth; at every level its lobbies and a 1.8 m landing apron in front of each lift that stops there. `plantBuilding(building, band, streetKeepouts)` fills the kit's planting slots (`tree`, `hedge`, `bed`, `planter`), each against its own level's keepouts, so a roof bed never covers a lift landing and a front hedge breaks for the path. `mergeKeepouts` joins a street's keepouts to a building's. `wallsOf(building)` drops the colliders the kit gave its own stand-in hedges and trunks, because those are the slots the library plants (its `plantObstacles` collides there instead). `/landscape.html?scene=kit` assembles Lane 10's real bungalow shells, duplexes and Tern House with the kit's own assembler and materials, strips the kit's placeholder planting, and plants every slot through `plantBuilding`.

## 8. The residential showcase (Lane 26's five homes)

What each home's surroundings get from the API, in the order Lane 10 and Lane 26 call it:

| Home                    | Planting                                                                                                                                                                                                                                                                                                                 |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Bungalow neighbourhood  | `residential` street trees in the verge (`plantAlong`), verge beds (`vergeAlong`), a low box hedge on every frontage broken for drives and paths (`hedgeAlong`), a lawn (`lawn`), one or two young garden trees (`scatterIn` with `front-garden`), a bed under the front windows, a pot by the door (`plantSlot('pot')`) |
| Family duplex estate    | As above with a tall laurel hedge on side boundaries, terrace planters over the garages (`plantersAt` at the terrace storey)                                                                                                                                                                                             |
| Premium luxury compound | Tall hedges inside the boundary wall, a mature tree per court (`scatterIn` with `estate`), `poolPlanting` on three sides, a green wall (`plantSlot('green-wall')`)                                                                                                                                                       |
| High-rise development   | Avenue trees at the podium (`plantAlong`), raised planters on the plaza (`plantSlot('planter')`), a roof park (`plantSlot('roof-park')`), balcony boxes (`plantersAt` with `balcony`)                                                                                                                                    |
| Luxury penthouse        | Roof-terrace planters with multi-stem trees and grasses, pool planting on the deck, paddle plants against the glass                                                                                                                                                                                                      |

**In code: `showcasePlanting(site)`** (`packages/world/src/landscape/showcase.ts`). Lane 10 or Lane 26 describes a `ShowcaseSite`: `id` (a `ShowcaseId` from `content/homes`), `band`, street-level `keepouts`, `kerbs` and `verges`, `plots` (each with `footprint`, `door`, `garden`, `boundary`, `sides`, `bed`, `terraces` with `y` and `kind: 'balcony' | 'deck'`, `pool` with its planted `sides` and `y`, `greenWall`), an optional podium `plaza` (planter points) and an optional `roof` (`bounds`, `y`, and the `lobby` kept clear). It returns `{ plants, lawns }`. One recipe per home, so the five read differently (tested): bungalows get residential trees at 9.5 m, a low box hedge, a lawn, one young tree per garden and a pot by the door; the duplex estate gets street trees at 12 m, tall laurel between neighbours, a pair of pots and terrace boxes; the compound gets tall laurel inside its wall, estate trees that may scatter, pool planting with palms and a green wall, and no street trees; the high-rise gets avenue trees in pits, long plaza planters, balcony boxes and a roof park round the lift lobby; the penthouse gets long deck planters in an exact rhythm and planting round the plunge pool, sixty metres up.

**Shared planters.** A long planter (`plantSlot('planter')` of 2 m² or more, a roof park's edge) is one box drawn once (`planterBox` on its first plant); the plants in it stand on its soil. A plant in a planter or pot never spreads wider than its container (`fitContainer`).

**Colliders.** `plantObstacles(plants)` turns planting into boxes for the existing collision path: a tree blocks at its trunk (a player walks under the canopy), a hedge along its run, a planter or pot as its box; low plants, tree pits and anything above the ground block nothing. Market Row's obstacles include them (`apps/client/src/world/marketRow.ts`).

`/landscape.html` is the harness that proves these calls on a street in the image-2 language, in each band, by day and night (`?scene=larkhill|compound|high-rise|penthouse`, `?band=`, `?hour=`, `?weather=`, `?cam=`).

## 9. What is next

- EZ-Tree (MIT) offline pass for hero broadleaf trees at the near tier, committed as meshopt glTF through Lane 23's intake; the procedural shapes stay as mid and as the fallback. Needs a dated DECISIONS line and a devDependency when it is done.
- Forest kit for the founder's forest brief: ferns, fallen branches, rocks, roots, clearings, paths (Lane 18's forest destination).
- Seasons: autumn colour and bare winter crowns for temperate broadleaf (a per-species season tint and a crown-density uniform), settled snow on conifers in Whitepine.
- Device tiers: a planting density factor and a near-distance factor per tier, read from Lane 23's budget harness.
