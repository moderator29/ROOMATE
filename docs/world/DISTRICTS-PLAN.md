# The districts plan

Lane `districts`, 22 December 2026. Branch `d22-districts`.

The founder's words (22 December): "a very big universe with thousands of places ... like a real world ... but all should be furnished well all quality ... all the new areas should have it own unique looks and identity". He rates the look 3 out of 10 and wants 8. Later the same day: roads and new areas are among the things he puts at 2 out of 10, and no place in the game may look like the flat he rejected (small boxy spaces, blank walls, sparse furnishing, flat light).

This page says what is built today, how a big world is made on a phone, the twelve districts, the map, and how many places are real at each stage.

## 1. The city as built (audit, 22 December)

Measured from the code on base `9095358c`, not estimated.

| What                                  |           Number | Where it comes from                                                 |
| ------------------------------------- | ---------------: | ------------------------------------------------------------------- |
| Districts laid out for Riverside      |               12 | `city/riverside-layout.ts`                                          |
| Districts a player can walk           |                2 | Market Row; Airport Edge (kerb and terminal only)                   |
| Districts listed on the map and shut  |               10 | status `listed`                                                     |
| City plan                             | 3,600 by 2,400 m | `RIVERSIDE_BOUNDS`                                                  |
| Walkable street, Market Row           |     266 by 174 m | the generated layout's bounds                                       |
| Street blocks on Market Row           |               12 | 9 streets, 110 lots                                                 |
| Buildings on Market Row               |              106 | 78 drawn as painted street wall, 28 as boxes                        |
| Landmark buildings on Market Row      |               11 | home, market hall, six shops, the Mend, the Overnight, the Deep End |
| Places in the world graph             |               82 | 65 open, 14 listed, 3 closed (`SEED_PLACES`)                        |
| Interiors built                       |               26 | `INTERIORS`                                                         |
| Shops that trade                      |                7 | `VENUES`                                                            |
| Other walkable places                 |                1 | Gull Point (the coast town, reached by flight)                      |
| Review-page districts not in the game |                4 | station quarter, lake resort, podium park, dusk corner              |

How the street is defined and drawn:

- **Data.** `DistrictDef` in `packages/world/src/district/types.ts`: a grid of blocks, a lot rule, a mix of building shapes, a palette, landmarks. `generateDistrict` turns it into lots, buildings, streets and dressing, seeded, the same on every device.
- **Drawing.** `StreetScene.tsx` mounts Market Row only. Buildings came two ways: boxes from the instanced kit (`kit.ts`, "flat matte colour, chunky masses", the art direction of early December) and a painted street wall drawn with the towers' facade materials. Roads are the road kit (`world/road/`): asphalt with patches and wheel tracks, kerbs, paving, tactile strips, crossings, drains, signals and lamps that light the surface.
- **Streaming.** Within Market Row, blocks change level of detail by distance (`streaming.ts`, three tiers with hysteresis) and merged meshes are cut into tiles that are culled out of view. Nothing streams between districts: there is one district.
- **Map.** `apps/client/src/map/`: a drawn city plan with pins, a place list, a place panel and a Go sheet with ways (walk, taxi, rail). Listed districts are named and dimmed.

What is wrong at eye level, from frame's stills of 22 December (`docs/screens/d21-frame/street-day-390x844-after.jpg`, `street-night-...`):

- The shops at the player's own door are boxes: a wall of one colour, a slab awning on a post, a counter of one block.
- The painted street wall has no depth. A shop is a flat picture of shelves.
- By night the road goes brown under the lamps and the shopfronts are flat panels of light.
- The road kit itself is detailed. What reads as cheap is what stands beside it.

Cost of the street today, mid tier, phone upright, from `docs/perf/FRAME.md` (frame lane, build `fabca024`, steady): day 149 draw calls and 363,000 triangles; night 166 and 346,000.

## 2. How a big world is made

A big world on a phone is **districts that stream in and out**. Each is built from a **district kit** and a few **hand-made hero places**. Thousands of addresses come from kits and rules. Identity comes from the kit and the heroes. A district that looks cheap is not shipped.

### The kit, as data

`packages/content/src/districts/kit/types.ts`, `DistrictKit`:

- `ground`: road, pavement and kerb tints, and the paving slab size (the joints a player sees).
- `styles`: building styles. Each has a wall finish (brick, render, stone), wall, trim and frame colours, storey heights, bay width, the window cut (sash, casement, arched, ribbon) and size, how deep the panes sit, the cornice, the roof, the shopfront cut (traditional, modern, arcade, lobby), shares of balconies and awnings, and a weight.
- `furniture`: spacing of lamps, trees, benches, bins, bollards, planters and bike hoops.
- `signage`: painted boards, metal letters or hanging blades, and the board colours.
- `trees`, `light` (lamp colour, share of windows lit, room colours), `life` (townsfolk per 100 m and what they do).
- `budget` and `accent` (map and title card only, never a surface).

Two kits exist: `MARKET_ROW_KIT` and `TOWER_QUAY_KIT` (`kits.ts`).

### The builder

`apps/client/src/world/kit/`:

- `kitBuilding.ts` builds one plot: a wall with depth (panes set back behind masonry piers and spandrels), every window with a sill, a head and a frame, arched heads where the style asks, string courses, balconies with railings, window boxes, a shopfront with pilasters, a panelled stall riser, mullioned glass, a door, a named board and a striped awning with a valance or lamps on swan necks, a house door with a hood and steps, a cornice on dentils or a coped parapet, and the roof's own kit (stair head, plant, chimneys with pots, a drainpipe).
- `kitTextures.ts` paints what cannot be geometry: a brick bond with its relief, one sheet of sixteen rooms and five shop displays behind the glass with a second sheet saying what glows at night, and a sheet of shop names.
- `KitStreet.tsx` draws plots as one merged mesh per material per 64 m tile: nine materials, so nine draw calls a tile near you and seven far off.
- `kitRoom.ts` furnishes the shop behind the glass: a real room three metres deep with a boarded floor, shelves of stock, a counter and hanging lamps (tailor, grocer, café, bookshop, lobby), its light worked out once per corner so it costs no lamp and no texture.
- `kitCounter.ts` is a pavement counter cut for a 1.31 m raccoon (top at 0.78 m).

### Streaming and level of detail

- A district is cut into **64 m tiles**. A tile is built the first time it is wanted and kept.
- **Full** within 70 m of the viewer (measured to the tile's edge): everything above.
- **Far** from 70 m to 420 m: the same walls, panes, board and cornice, with nothing small. The test holds a far building under 35% of its full triangles.
- **None** past 420 m. Twelve metres of slack at each boundary so an edge never flickers.
- Towers and the far skyline use the towers' own materials and their far cut (`CityTowers`, six draw calls for all of them).
- **Between districts**: one district is in memory at a time, with its neighbours' skylines as far towers on the horizon. A journey (walk to the edge, taxi, rail, car) changes district behind a title card. Two districts in memory at once is stage 4 below and needs frame's say.

### Budgets, per district, mid tier, in view

- **150 draw calls. 300,000 triangles.** The same as the street's budget in `docs/perf/BUDGETS.md`.
- A kit street's share: 9 draw calls a tile near you, 7 past that (about 32 on a phone), 14,000 triangles a building in full (test-held), about 90,000 for the buildings in view.
- Roads, furniture and planting: 30 calls. Towers and skyline: 8. Crowd and traffic: 40. Sky, light, post and the player: the rest.
- Textures: three painted sheets a district (panes 1024 by 512 twice, signs 2048 by 1024), plus the shared baked sets. No download for the kit's own pictures.

## 3. The twelve districts

Riverside's twelve are already laid out in `city/riverside-layout.ts` and named on the map. The names are kept. Each gets a kit and heroes. No country's landmarks, signs, currency or flags anywhere.

1. **Market Row** (built, being rebuilt). The warm brick high street outside Number 14. Painted timber shopfronts under striped awnings, sash windows with stone sills, cast lamp columns, a hand-painted name over every door, stalls at the east end. Heroes: Number 14, the market hall, Fairlight Square, the Mend, the Overnight. It is the first street a player sees, so it is the first customer of the kit.
2. **Tower Quay** (the first new district). The tall end of town on the river. Pale stone podiums with double-height lobbies, glass towers above, a granite plaza with a clock, a broad quay walk under cool white lamps, old brick warehouses turned into restaurants at the water. Heroes: the plaza and its clock, the quay with its railings and mooring posts, Keyhole Lettings, a coffee kiosk, the viewing steps.
3. **The Ring Road**. Riverside Central and the bus station. Wide carriageways, a concourse canopy in steel and glass, bus bays with shelters, taxi rank, a footbridge. Concrete, yellow paint and departure boards. The seam every other district meets.
4. **Silk Walk**. A street with no cars. Narrow, paved wall to wall in small setts, shop windows on both sides, café tables in the middle, strings of lamps overhead, planters and benches. Fabric awnings in one family of colours.
5. **Lampside**. The night. Darker stone and brick, black-painted fronts, tall arched club doors, vertical neon blades, queue rails, a small music hall, wet-look asphalt. Quiet and shuttered by day; its real look is after dark.
6. **The Old Lanes**. Brick lanes on the river. Crooked narrow streets, old warehouses with hoist beams and loading doors, cobbles, iron bollards, a landing stage, workshops and a pub yard. The lowest, oldest roofs in the city.
7. **The Green**. The park and the lake. Gravel paths, lawns, a bandstand, a boathouse, courts, a playground, a kiosk, low warm lamps. Timber and glass pavilions. The skyline of Tower Quay across the water.
8. **The Waterfront**. The harbour, the ferry pier and a strip of beach. A sea wall and promenade, fish stalls, boat sheds painted in faded colours, a lighthouse-less breakwater with a beacon, rope, nets, gulls.
9. **Larkhill**. Family houses a short ride out. Hedges, driveways, front gardens, a corner bakery, a school crossing, a playground. Render and timber, pitched roofs, street trees every house.
10. **Hillcrest**. Stone and glass on the rise. Terraced streets that climb, retaining walls, long views back to the towers, modern houses with flat roofs and big windows, quiet.
11. **Linden Gate**. Walled villas. A gatehouse, an avenue of limes, high walls with planted tops, roof terraces, pools seen through gates. The one district a player must be let into.
12. **Airport Edge** (kerb and terminal built). Runways, hangars and the long glass terminal. Drop-off lanes, a car park, a control tower, aircraft on the apron seen from the kerb.

Glasswharf (the plaza complex, built as interiors) stands inside Tower Quay and takes its street from it. Saltmere, the next city, has Gull Point built.

## 4. The map

- Every district is drawn in its own accent with its name, its one-line identity, what is there (shops, homes, stations, heroes) and the ways to get there with time and fare.
- A district not yet built says what it is and is never offered as a destination.
- **Discovery is a moment**: the first time a player stands in a district, a title card eases in over the game in the HUD's style: the name, the line, the accent. It is remembered, so it happens once, and the map marks the district as found.

## 5. The scale ladder, honestly

What "thousands of places" means at each stage, and what each costs.

| Stage                    | Walkable                                       |                                     Addresses |       Enterable | What it costs                                                 |
| ------------------------ | ---------------------------------------------- | --------------------------------------------: | --------------: | ------------------------------------------------------------- |
| 0. Today                 | 1 street district, 1 coast town, kerbs         |                                 106 buildings |    26 interiors | built                                                         |
| 1. The kit proves itself | Market Row rebuilt; Tower Quay                 |                                     about 170 | 26 plus 3 spots | this lane, days                                               |
| 2. The ring              | plus Ring Road, Silk Walk, Lampside, Old Lanes |                                     about 600 |              40 | one kit and 3 to 5 heroes each; a week a district at this bar |
| 3. All twelve            | all of Riverside                               | about 1,500 buildings, 4,000 doors with flats |              70 | six more kits; homes lane supplies house interiors by type    |
| 4. Seamless              | districts stream while walking and driving     |                                      the same |        the same | a tile streamer across districts, shared with frame and drive |
| 5. Cities                | Saltmere and a third city                      |                                  5,000 and up |             150 | a city is 6 to 12 kits and a layout                           |

Rules that keep the ladder honest:

- A door that is drawn and cannot be entered says so in words. Flats above shops are addresses, not interiors, until the homes lane furnishes that type.
- "Thousands of places" is true at stage 3 in addresses and at stage 5 in buildings. It is never true in hand-furnished interiors on a phone, and it should not be: every interior the game opens is furnished to the bar.
- Nothing ships below the bar to reach a count.

## 6. Order of work

1. The kit and Market Row's first thirty metres (the four buildings at the player's door), day and night, for the coordinator to see.
2. The rest of Market Row: every box building and the painted wall, replaced by the kit; the road's night colour.
3. Tower Quay end to end, reachable from the map, with its heroes and three spots to use.
4. The map: district identity, what is there, the discovery card.
5. The next district, same bar.

## 7. For the drive lane

Nothing in Market Row's road network has moved: the kit rebuilds buildings on their own footprints and the road kit is unchanged.

Tower Quay's roads are `TOWER_QUAY_ROADS` in `packages/content/src/districts/kit/towerQuay.ts`, the same `RoadNetwork` data the road kit reads, in the district's own metres (origin at its middle, +x east, +z south):

| Road           | Class                                              | From       | To         | Notes                                                                                                                                                                          |
| -------------- | -------------------------------------------------- | ---------- | ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Quay Street    | `main` (cycle lane, two lanes each way, a median)  | (-210, 20) | (210, 20)  | Signals at Plumb Lane (x -40, a yellow box) and Halyard Street (x 50); a zebra 96 m along the west stretch and 40 m along the east; a signalled crossing between the junctions |
| Plumb Lane     | `commercial` (parking, one lane each way, parking) | (-40, -30) | (-40, 150) | Ends at the quay walk; a loading bay 24 to 44 m south of Quay Street                                                                                                           |
| Halyard Street | `commercial`                                       | (50, -30)  | (50, 150)  | Ends at the quay walk                                                                                                                                                          |

A raccoon on foot is kept inside x -150 to 150, z -49.3 to 112 (`quayObstacles`). The roads run on past that to the far towers so a car is not driven off an edge, but nothing is built past the walkable bounds yet. The district is not joined to Market Row by a road you can drive: a journey from the map is the way in. Joining them is stage 2 of the scale ladder.

## 8. Tower Quay as built (22 December)

- **Plan:** `packages/content/src/districts/kit/towerQuay.ts`. **Client:** `apps/client/src/world/towerQuay/` (`quayPlan.ts`, `QuayGround.tsx`, `QuayScene.tsx`, `QuayPlay.tsx`, `QuayHud.tsx`). **Harness:** `/districts.html?district=quay&view=street|square|quay|above`.
- **What stands:** 25 kit buildings in three styles (stone podium with a lobby, stone arcade, brick warehouse), six towers on podiums and fifteen on the skyline, Meridian Square in granite with a clock that keeps the game's time, Ledger Coffee with tables and stools, the quay walk with a wall, railing, lamp columns, benches, mooring posts, life rings and a viewer, the river and the far bank, avenue trees, parked cars, townsfolk on the benches, in the queue, at the rail and outside the lobbies.
- **To use:** the clock, the coffee board, the viewer, the lettings window, the door into Tern House (a real lobby, lifts and Studio 12A), and the way back to Market Row.
- **On the map:** the district is open, and Meridian Square and the Quay Walk are destinations a journey lands at. A district's panel now lists what is open inside it.
- **Seats:** bench tops 0.30 m, 0.36 m deep; stools 0.30 m; table tops 0.52 m; the kiosk counter 0.80 m (`QUAY_SEAT`, tested).
- **Not there yet:** no moving traffic or walking crowd (people stand, sit and queue), no interiors behind the shopfronts except Tern House, no bus shelter or tram stop of its own, no sound bed, no winter dressing, and Tern House's lobby has no door back out to the quay (leaving is by the map).

## 9. Build a district with the kit

For any lane taking a district. Nothing in the builder is edited; five pieces of data and one scene make a district.

1. **Who has what** (22 December). The districts lane: **Market Row, Fern Close, Tower Quay, the Waterfront**, and the counts of the station quarter and the coast. The places lane: **Lampside, Airport Edge**. The areas lane (`t23-areas`): **the Green**. Free: the Ring Road, Silk Walk, the Old Lanes, Larkhill, Hillcrest, Linden Gate.
2. **The kit.** Add one `DistrictKit` to `packages/content/src/districts/kit/kits.ts` (`types.ts` says what each field does) and its shop names to `KIT_SHOP_NAMES`. Give it walls, a window cut, a shopfront cut and a lamp colour no other district has: that is its identity from across a street.
3. **The plan.** Roads as a `RoadNetwork` (drawn by the road kit, `KitRoads.tsx`), and plots: centre, width, depth, `out` (which way the front looks, radians about y, 0 is +z), storeys, shop or house, `doorX`. `towerQuay.ts` in content and `quayPlan.ts` in the client are the pattern.
4. **The buildings.** `<KitStreet kit plots signs counters night viewerRef shadows />`. Pass `viewerRef` so far tiles drop to their outline. A shop's `display` is one of `DISPLAYS`; its room comes with it.
5. **The street.** If the layout handed to `DistrictView` leaves out buildings the kit draws, pass the whole one as `street`, or their doors get lamp columns and their windows light no pavement. `StreetFurniture`, the frontage and the kerb snow draw plain past 14 m from the camera (`render/levelTiles.ts`): keep new pieces in those batches. `StreetFurniture` for benches, bins, lamps, cabinets and cycle hoops, `TrafficSignals` for signals, `signalBodyParts` for their poles and housings. They are merged by material: add parts, not meshes.
6. **Light at night.** Hand lamps to `useRoadLights` with a real cut-off (`STREETLIGHT.coneCos`, 0.72): pools with dark between them. A wide cone turns the road brown.
7. **Then the heroes**: two or three hand-made places, people with somewhere to go, a sound bed, winter, and the map card. Shoot at 390x844 by day and by night with `tools/world/shoot-street.ts`, and on Market Row `?at=spot:<x>:<z>:<degrees>` stands the raccoon anywhere.

The map draws from the same data: buildings from the plots (`x`, `z`, `width`, `depth`, `out`, `storeys`), roads from the `RoadNetwork`, colour from the kit's `accent`.

**Every district lists its slabs.** `blocks` is a rectangle for every slab drawn behind the footways at the kerb's height, kept in the plan (Tower Quay: `TOWER_QUAY_BLOCKS`), and the scene draws from the same list. People stand on `streetHeight(roads, district)`; a district without its slabs has everybody ankle deep behind the pavement. Hold each district to no `streetHoles(...)` in its own test.
