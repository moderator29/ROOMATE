# Roads and street construction

**Lane 21, 14 December 2026, late night.** Owner of roads, pavements,
crossings, kerbs, drains, markings, junctions and street furniture since
"Three machines and twenty-four lanes" (`docs/LANES.md`). Lane 2 keeps the
render pipeline (the asphalt and stone material sets, sky, light, post), the
city and district layout, landscaping and weather; Lane 21 builds the road
kit that Lane 2's layout uses, with Lane 2's materials when they land.

Read with: `docs/QUALITY-BAR.md`, `docs/BUILD-FLOW.md`, `docs/design/STREETS.md`
(road kinds, districts), `docs/design/DISTRICT-KITS.md` (per-district ground,
kerbs, lamps), `docs/design/WEATHER.md` §6 and §7 (one `wetness` value, wet
ground, puddles), `docs/research/library/roads-junctions.md` (Global Street
Design Guide dimensions, R-46) and `docs/IDEAS.md` R-43 (one deck generator).

> "The road itself must be treated as a major production-quality asset. We
> need a proper street system, not flat ground with a grey texture."
> (the next-generation directive, §4)

> "He named the ground especially. The ground must look built: asphalt with
> grain, patching and wet patches, paving slabs with joints and edge stones,
> kerbs with height, drains, manholes, tactile paving at crossings, road
> paint that is worn at the edges." (`docs/BUILD-FLOW.md`, 19:00)

---

## 1. What we match

| Reference                                                                                         | What the road kit takes from it                                                                                                |
| ------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| `quality-bar/ref-downtown-crossing.jpg`, `high-gen/ref-board-street-level.jpg`                    | Zebra bars running along the road, stop lines, buff tactile pads at the kerb, a wet road with sheen, kerbs that read as a step |
| `high-gen/ref-modern-duplex-street.jpg` (and `quality-bar/ref-residential-street.jpg`)            | A curved residential carriageway with no paint, a pale granite kerb with a visible edge, verge and footway, driveways          |
| `quality-bar/ref-plaza-*.jpg`                                                                     | Large slabs with dark joints, a granite edge to the road, yellow edge lines, a gutter, inset drains                            |
| `next-gen/ref-rainy-downtown-taxi-sportscar.jpg`                                                  | Wet asphalt: darker, smoother, the signals and lamps stretched into streaks; box hatching; a signal head with a back plate     |
| `vehicles-residential/ref-stylised-city-street-car.jpg`                                           | Layered markings: double centre lines, box hatching, a diamond, a kerb with a white edge line, railings at the kerb            |
| `vehicles-residential/ref-curved-villas-street-dusk.jpg`, `ref-stylised-boulevard-skyline.jpg`    | A planted median, a dashed centre on a gentle curve, verges with planting, a pale footway edge                                 |
| `architecture-interiors/ref-residential-tower-boulevard.jpg`, `ref-retail-street-towers-dusk.jpg` | Wide boulevards with medians; a pedestrian street paved edge to edge with planters and lit bollards                            |

Ours, not theirs: invented names only, no real sign system copied (signs are
pictograms and numerals), our own paint colours (white, a warm yellow, a muted
red-brown cycle lane), global and neutral.

---

## 2. What the kit is

A **road network** is data (`packages/content/src/road/types.ts`): nodes where
roads meet (`signals`, `give-way`, `roundabout`, `end`) and segments between
them, each carrying a **road class** and optional curve points, crossings and a
rise for a bridge. The client kit turns it into a street:

| Stage                                            | File                                          | Pure?        |
| ------------------------------------------------ | --------------------------------------------- | ------------ |
| Classes, kerb, paving, markings, lamps, surfaces | `packages/content/src/road/*.ts`              | data         |
| Signal phases (shared with Lane 12's traffic)    | `packages/sim/src/road/signal.ts`             | yes          |
| Layout: junction footprints, kerb runs, paint    | `apps/client/src/world/road/layout.ts`        | yes          |
| Streetlight placement                            | `apps/client/src/world/road/streetlights.ts`  | yes          |
| Generated texture pixels                         | `apps/client/src/world/road/roadTextures.ts`  | yes (pixels) |
| Geometry, one merged mesh per material           | `apps/client/src/world/road/buildRoad.ts`     | three        |
| Materials and the wet / light-pool shader patch  | `apps/client/src/world/road/roadMaterials.ts` | three        |
| The scene component                              | `apps/client/src/world/road/RoadKit.tsx`      | R3F          |
| The harness at `/roads.html`                     | `apps/client/src/world/road/harness/`         | dev          |

### 2.1 Road classes (real widths, `classes.ts`)

Kerb to kerb, left to right looking along a segment. Traffic keeps to the
**left**, because that is what the Row's traffic already does
(`world/transit/lanes.ts`); `DRIVE_SIDE` is the single switch and Lane 12 owns
it.

| Class         | Bands                                                      | Kerb to kerb | Footway | Verge | Corner radius | Centre line |
| ------------- | ---------------------------------------------------------- | ------------ | ------- | ----- | ------------- | ----------- |
| `main`        | cycle 1.6, 2 x 3.5, planted median 2.4, 2 x 3.5, cycle 1.6 | 19.6 m       | 4.0 m   | —     | 8 m           | median      |
| `commercial`  | parking 2.4, 3.4, 3.4, parking 2.4                         | 11.6 m       | 3.6 m   | —     | 5 m           | dashed      |
| `residential` | parking 2.1, 3.0, 3.0, parking 2.1                         | 10.2 m       | 2.0 m   | 1.2 m | 6 m           | none        |
| `side`        | one way 3.6, parking 2.1                                   | 5.7 m        | 1.8 m   | —     | 4 m           | none        |
| `gated`       | 3.0, 3.0                                                   | 6.0 m        | 1.6 m   | 2.0 m | 7 m           | none        |

These follow the Global Street Design Guide's urban numbers (3.0 to 3.5 m
lanes, 2.0 to 2.5 m parking, footways of 2 to 6 m by class). Its argument for
**small corner radii** is followed on the shopping and side streets; the main
road keeps 8 m for buses. Radii are tuning in content and can come down further
once Lane 12's turning paths are measured against them.

### 2.2 Construction (`construction.ts`)

- **Kerb:** 0.14 m upstand, 0.30 m granite stone, 25 mm bevel on the road arris.
  Profile: face, bevel, top, back. A **gutter channel** 0.3 m wide in front.
- **Dropped kerb** at every crossing: down to 20 mm over the crossing's width,
  with a 0.9 m ramp either side; the footway behind falls to meet it, and a
  paved path crosses any verge.
- **Tactile paving** 0.8 m deep behind every dropped kerb, buff, blistered.
- **Footway:** 600 mm square concrete slabs, 6 mm joints, each slab its own
  shade; joints follow the kerb round a curve.
- **Verge:** grass between kerb and footway where the class has one, 30 mm below
  the kerb top.
- **Median:** a kerbed, planted island with noses stopping short of the crossings.

### 2.3 Junctions

Every corner between two neighbouring arms is a kerb arc tangent to both arms'
kerb lines: its centre is where the two kerb lines, pushed out by the radius,
cross. Each arm's carriageway starts where its arcs end (its **mouth**). The
junction's own surface is the polygon of mouths and arcs, so a crossroads, a T
and a skewed junction are one rule. Two arms in a line (the far side of a T)
meet in a straight kerb.

At a **signalled** node, every arm gets: a zebra 1 m out from the mouth, 3 m
deep across the full carriageway; dropped kerbs and tactile paving at both
ends; a 0.3 m stop line 1.2 m before it across the inbound lanes; a solid centre
line for 12 m before the stop line; and approach arrows (a left-turn arrow on the
kerb lane of a multi-lane approach, straight on the others). At a **give-way**
node: dashed give-way lines and a triangle. Mid-block crossings are listed on
the segment.

A **turning head** (a cul-de-sac's end, `head` on an `end` node) is a circle
of kerb with the footway outside it, eased into the street's kerbs by 4 m
fillets. The street's last stretch into it (the head's radius plus the
fillet) must be straight, or the fillets miss the street's kerbs.

Still to come at junctions: roundabouts with splitter islands.

### 2.4 Markings

All paint in one merged mesh (one draw call for a whole district), lying 4 mm
over the asphalt with polygon offset. Real dimensions: centre 0.12 m (3 m dash,
6 m gap), lane lines 0.10 m (3 m, 9 m), edge 0.15 m, stop line 0.30 m, give-way
0.20 m (0.6 m, 0.3 m), zebra bars 0.5 m with 0.5 m gaps, arrows 5 m long. Cycle
lanes are coloured asphalt. **Wear** is seeded per piece and scaled by the
class's own wear, and erodes the paint in world space, so no two dashes wear
alike. Paint never carries words.

---

## 3. Materials, and Lane 2's hook

Seven materials draw every road: asphalt, gutter, kerb, paving, tactile, verge,
paint. Each is a `MeshStandardMaterial` (albedo, roughness and normal maps;
reflections from the scene environment) with one shared shader patch:

- **World-space variation:** slow changes of tone over 23 m and 4 m, so a tile
  never repeats where a player looks.
- **Asphalt:** relaid patches with darker surface and sealed seams (more on
  worn classes), wheel tracks polished smoother, oil down the middle of each lane.
- **Paint:** worn through to the asphalt in world space.
- **Wet** (§4).
- **Light on the ground** (§5).

**The hook.** `setRoadMaterialSet(set)` takes Lane 2's sets (albedo, roughness
and normal for asphalt, paving, kerb, tactile, verge; metres per tile on each
texture's repeat). Until they land, the kit **generates** its maps at load from
the numbers in `surface.ts` (`roadTextures.ts`): no image bytes on the first
load, the same surface on every device. Lane 2's CC0 sets (Poly Haven
`clean_asphalt` / `worn_asphalt`, `concrete_pavement_02`, `granite_tile`; ambientCG
`Asphalt031`/`033`, `PavingStones*`) swap in with one call; nothing else changes.

Texture memory of the generated set: about 11 MB on the GPU with mipmaps
(asphalt and paving 512², the rest 256²). Lane 23's KTX2 pipeline will cut that.

---

## 4. Wet roads (`WEATHER.md` §6–7)

One uniform, `wetness` 0 to 1, set with `setRoadWetness`. It:

- darkens porous surfaces (albedo x 0.55 when soaked);
- drops roughness to 0.32, and flattens the stones' normals;
- above 0.35 fills **puddles** where the world noise is lowest, up to 22% of the
  open road, roughness 0.04 (a mirror);
- raises the sky's reflection in the wet surface (x2.6) and more in a puddle;
- stretches lamps and signals into streaks (§5).

Lane 2's weather sim sets the value; the kit only reads it.

---

## 5. Light on the road

Streetlamps, signal heads and shopfronts light the road without being scene
lights. `useRoadLights(lights, on)` hands the nearest 24 (8 on the low tier) to
the road's shared uniforms in view space each frame; the shader lights the
surface with three's own physical BRDF: a **pool** under each lamp that ends at
its range, and a **specular glint** that reaches four times further, so on a wet
road each lamp becomes the long reflection the rain references show. A street
of thirty lamps costs no draw calls more than a street of none.

Streetlights by class (`STREETLIGHT`): 10 m columns every 30 m on both kerbs of
the main road (4000 K), 8 m every 24 m on the shopping street (2700 K), 6 m every
28 m staggered in the homes (3000 K), lower and warmer in the gated estate.

---

## 5b. The furniture line: a neat street

The founder, 14 December: "make it organized neat street". Everything that
stands on a footway stands on **one line** (`FURNITURE_LINE.zoneOffset`, 0.55 m
behind the kerb face, on the verge where there is one), on **one even rhythm**
per class (15 m main, 12 m shopping, 14 m homes, 11 m side, 10 m gated), at the
same distances along both kerbs so the two sides line up. Lamps take every
other slot (both kerbs on lit streets, alternating kerbs in the homes); the
other slots are open for trees (Lane 28), benches, bins, bollards and cabinets.

**Keep-clear zones** (`FURNITURE_LINE.keepClear`): a crossing with its dropped
kerbs plus 2 m, a driveway with its ramps plus 1 m, 1.5 m either side of a door
the buildings hand in, and 3 m from a junction mouth. A slot in a zone is left
**empty**, never nudged, so the rhythm stays even. The footway behind the line is
the clear walking line, at least 1.5 m. `furniture.test.ts` fails if any slot
lands in a zone or leaves the rhythm.

## 6. Budgets (harness, measured with `renderer.info`, 14 December)

Whole frame, including the harness's stand-in buildings, sky and lamps; the
road itself is always **seven** draw calls and streetlights four (five at night
with their glow sprites).

| Scene                                                      | Draw calls (day / night) | Triangles (day / night) |
| ---------------------------------------------------------- | ------------------------ | ----------------------- |
| Signalled crossroads with box, bays, drains, 340 m x 300 m | 28 / 21                  | 64,350 / 46,138         |
| Curved residential street, 240 m, with lots                | 28 / 21                  | 19,786 / 14,618         |
| Gated estate road with driveways and a turning head        | 33 / 24                  | 14,073 / 10,215         |

Road textures on the GPU: 9.3 MB with the approved KTX2 asphalt and paving
streamed in (11.3 MB on the generated maps alone). The KTX2 files are 1.3 MB
plus a 0.6 MB transcoder, fetched only when a road is drawn.

Day counts include the sun's shadow pass.
First-load cost: 0 bytes (generated maps draw first).

## 7. The signal contract (with Lane 12)

`packages/sim/src/road/signal.ts`, pure:

- `signalAt(junctionId, seconds)` returns both approach groups' aspects
  (`green`, `amber`, `red`), the walk aspect (`walk`, `flash`, `wait`) and the
  seconds until the next change. A junction loops: group A moves, group B
  moves, then everyone walks, with amber and all-red between. Each junction is
  offset by a hash of its id.
- `signalSeconds(day, minuteOfDay)` turns the sim clock into signal seconds
  (real seconds at normal speed, from `CLOCK.secondsPerSimHour`), so a skipped
  hour lands on the right phase.
- `approachGroups(headings)`: the pair of arms most nearly opposite is group A
  (the through road), every other arm group B.
- `crossingSignalAt(seconds, requestedAt, lastWalkEndedAt)`: a push-button
  mid-block crossing.

Timings live in `content/road/signals.ts`. **The heads on the poles and the cars
that obey them call the same function with the same id and clock, so they can
never disagree.** Lane 12: read `signalAt` for each lane's approach group at its
stop line (the layout gives each junction's arms with headings); stop on red,
and on amber when `secondsToChange` is under your stopping time.

---

## 8. Elevated roads and bridges: one deck generator (R-43, with Lane 14)

One generator serves Lane 14's rail viaduct and monorail and the road kit's
flyovers and bridges. Lane 14's requirements, agreed 14 December:

1. **Explicit heights.** Input is a centreline with a height per point
   (`{ x, y, z }[]`, the same as Lane 14's `TrackPoint.y`), not only a
   segment's `rise`. A road segment's `rise` becomes such a centreline.
2. **Curves.** Polyline corners are filleted to a minimum radius per profile
   (road: by speed; monorail: Lane 14's number), then sampled evenly.
3. **Station decks.** A centreline can carry widened sections (`from`, `to`,
   `width`, an optional canopy flag) for elevated platforms and canopies, with
   tapered transitions.
4. **Profiles.** Road deck (carriageway plus parapets and a footway), box
   girder, **monorail** (a beam on a box girder, carried on **T-shaped piers**),
   and footbridge.
5. **Piers** every 25 to 30 m, dropped to the ground, placed so they skip
   **both tracks and roads below** (the caller passes keep-out footprints:
   road carriageways from this kit's layout, Lane 14's track corridors), with
   at least 6 m clearance over a road. Expansion joints at each pier.
6. **Ramps** with transition curves, roads under 6% slope.
7. **Location and shape:** pure geometry in `apps/client/src/world/road/deck/`
   with **no React and no scene objects**: functions from centreline, profile
   and keep-outs to vertex buffers and pier records, so Lane 14 imports it
   directly. A small R3F wrapper lives beside the road kit, not in `deck/`.
8. **Collision:** the deck top is a height function the walker and vehicle
   code can query (`deckHeightAt(x, z)`).

## 9. Planting slots (Lane 28)

Tree pits in the footway and planters are **slots** the kit leaves, not trees it
draws: a slot is a position, a pit size and a kind (`pit`, `planter`, `median`).
Lane 28's planting fills them. Medians and verges are surfaces the kit builds;
what grows on them is Lane 28's.

---

## 10. Street sections per district (with Lane 31's W-18)

A street section is data: a `RoadClass` in `packages/content/src/road/classes.ts`
(bands, footway, verge, corner radius, centre line, wear, speed), with the
kerb, paving and lamp numbers beside it. A district that wants its own section
(Larkhill's granite kerb and verge, Tower Quay's 6 m plaza footway, the Old
Lanes' one-way with cobbled gutters) adds a class or a variant there; nothing in
the client kit changes. Changes from W-18 come through the coordinator.

## 11. Assets

The kit imports **no third-party asset**: every texture is generated from the
numbers in `surface.ts`. Any CC0 set (asphalt, paving, granite; lamp or bollard
meshes) comes only through the main coordinator's approval (Lane 33 sources,
Lane 34's gallery), then through `setRoadMaterialSet` or the furniture kit.

## 12. Using the kit in a district (the adapter, live on Market Row)

`districtRoadNetwork(layout)` (`apps/client/src/world/road/districtNetwork.ts`)
turns a generated district's grid into a road network: every crossing of two
streets is a node, each street is cut at its nodes, the section comes from the
district's kind (`ROAD_SECTION_OF_DISTRICT`, data in `content/road/classes.ts`).
The junction nearest the district's middle is signalled with box hatching,
every other crossroads and T gives way, the four corners are square bends, and
every stretch of 40 m or more has a zebra at its middle.

**In the running game since 14 December (parity ruling):** `DistrictView` draws
Market Row's streets through `<RoadKit>`, `<RoadFixtures>` and
`<TrafficSignals>` (heads on the sim clock: `hour x CLOCK.secondsPerSimHour`).
The old ground pass is reduced to `blockGround` (one slab per block, flush with
the footway) and `streetFurniture(layout, true)` (signs, barriers, postboxes
and hydrants only; its signals, drains, bumps and kerb strips are the kit's
now). Market Row's section (`market`) puts the kerb exactly where the old
pavement edge was (2.4 m in from the 18 m street's edge), so the parked cars,
the owned-car kerb spots and the traffic lanes stand where they did. Shots:
`docs/screens/roads/marketrow-game-*.jpg`, walked to in the game by
`tests/e2e/lane2-street.spec.ts` (29 draw calls resting, under the 40 budget;
33 before).

**Furniture (§5b) since the same day:** Market Row's generated lamps, trees,
benches, bins and planters are left out of `MARKET_ROW_LAYOUT`, and the old
pass's signs, hydrants, postboxes, drains and signals are no longer drawn.
Everything on the street is the kit's, placed by rule (`furnish.ts`): lamps
on the line (a lamp whose slot is kept clear takes the next free one, so no
stretch goes dark), then per class a fixed pattern of tree pit, bench with
bin, cycle hoops, cabinet or hydrant, a speed sign at the first open slot of
each kerb, bollards either side of every dropped kerb and a bin at every
crossing. Pieces, lamps, signal bodies and drains are merged per material
(`StreetFurniture.tsx`): Market Row rests at 37 draw calls on a phone (34 on
tablet and desktop), inside the 40 budget.

## 13. Work in order

1. **Done in the first hand-back:** this document; classes, construction and
   surface data; the signal contract; the layout (junctions, kerb runs, paint);
   generated PBR materials with wet response and light pools; kerbs, gutters,
   dropped kerbs, tactile, footways, verges, medians; streetlights; the harness.
2. **Drains and edges:** gullies every 20 to 30 m on the low side, manholes,
   inset linear drains on plazas, driveways with dropped kerbs, parking bays and
   loading zones, box hatching, kerb paint; estate roads (cul-de-sac turning
   heads, gated entries) for the residential showcase.
3. **Furniture and signals:** signal poles and mast arms showing `signalAt`, push
   buttons, street signs (pictograms and numerals), bus shelters, bollards,
   benches, bins, utility cabinets, bike racks, planters and tree-pit slots,
   railings; cars sitting on the road with wheels down.
4. **Bridges and the elevated road**, on the deck generator of §8.
5. **Roundabouts** with a central island and splitter islands.
