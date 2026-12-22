# How to stay in budget

For anyone building a street, a room or a vehicle. Read it before you model anything. The numbers are in `docs/perf/RULES.md`; what they were before and after is in `docs/perf/FRAME.md`.

## The budget

At tier `mid`, an ordinary phone, every pass counted: **150 draw calls and 300,000 triangles outdoors, 120 and 220,000 indoors.** Leave 40 calls and 70,000 triangles of that for people. Market Row is over on triangles today, so anything new there has to take away what it adds.

## What things cost

- **A draw call** costs script: three sets its state and uniforms every time. About 0.05 to 0.07 ms each on the measuring machine, so 100 calls is 5 to 7 ms of a frame before anything is drawn. A phone's figure is not known; nobody has measured one.
- **A shadow caster is drawn twice**, once for the picture and once for the shadow. A lamp with its own shadow draws the room again.
- **A close raccoon** is about 6 calls and 10,000 to 20,000 triangles. One in the crowd is a copy: no call of its own.

## Build it this way

1. **One material, one mesh.** Count your materials: that is your draw calls. Put colour in the vertices, not in a new material for each colour.
2. **Many of one thing** (chairs, lamps, bins): one `InstancedMesh`. `scene/props/Prop.tsx` and `world/InstancedParts.tsx` do it for you.
3. **Several shapes of one material, moving**: `kindBatch` in `render/kindBatch.ts`. The bicycles went from nine calls to one.
4. **Something long, like a road or a row of fronts**: merge it, cut it with `tileGeometry` (`perf/tileGeometry.ts`), draw it with `render/TileBatch.tsx`. One call, and only the tiles in view. Do not cut anything under about 3,000 triangles: `tiledGroups` in `perf/tiles.ts` decides that for you.
5. **It never moves and it casts**: pass its mesh to `stillCaster` (`render/stillCasters.ts`), and its shadow is kept between frames. `Prop` takes `still`. Never for something that moves, bends or fades.
6. **Light**: paint it, or use the road's shared lights. Never a new shadow-casting lamp.
7. **Spend triangles near the player.** A detail thinner than a pixel is waste. Past the last place a player can stand, use painted walls (`world/city/towerReach.ts`). Straight edges need two points, not one a metre.
8. **Build once.** Geometry goes in a `useMemo` that depends on the layout, never on the clock, the light or the needs. `useRef(build())` builds again on **every** render: pass `useRef` a value from a `useMemo`. The street planned its whole crowd again each time the lamps moved: 640 ms in one block with the processor slowed four times.
9. **Work over about 10 ms at once** is a hitch. Split it with `taskEach` (`perf/taskEach.ts`), or do it behind the loading card.

What differs by device (how far detail goes, how many people) is a number in `GRAPHICS_TIERS`, `packages/content/src/graphics.ts`. Never read the device in a component.

## Recipes: a richer look, with its price

Each of these is in the game now. Prices are **measured** on Market Row at tier `mid`, one upright view. Copy the one you need. The calls stay the same however many you add; the triangles grow with the count.

| What it gives | How many are there | Calls | Triangles | Copy from |
| --- | --- | ---: | ---: | --- |
| Strings of warm bulbs overhead | 145 bulbs and wires | 2 | 3,200 | `world/city/Festoons.tsx` |
| Washing on lines across the windows, smoke off the flues | 341 pieces | 2 | 2,500 | `FacadeLife` |
| Lit shop signs over a whole row | the row, from one atlas | 2 | 7,100 | `FacadeSigns` |
| Carved shopfronts: frames, sills, goods behind glass | the row, merged | 2 | 12,000 | `Frontage` |
| Shrubs and pots that sway | 375 plants | 4 | 2,300 | `Planting` |
| Cloth on the lamp columns, steam off the stalls | 226 pieces | 2 | 7,600 | `StreetMotion` |
| A flock of pigeons | 21 | 1 | 7,200 | `Pigeons` |
| Bicycles ridden past | all of them | 1 | 2,700 | `world/transit/Cyclists.tsx` |
| Cloth banners that move | two rows | 3 | 2,600 | `world/city/StreetBanners.tsx` |

So a street with every one of these is about 19 calls and 47,000 triangles.

**More lamps.** The light on the road is painted by the road's own material: hand it a list with `useRoadLights` and it uses the nearest. A lamp then costs its post, one copy of a shape already drawn. Its glow at night comes from an emissive colour above 1, which the bloom picks up. No new light object.

**A bevelled edge.** The kit's `chunk` shape has one for 44 triangles against a plain box's 12. Use it for anything within ten metres of the player and the plain box beyond.

**A richer room.** The flat has about 20 calls and 60,000 triangles to spare. That is, for example, forty more props of 1,500 triangles, if they share materials or repeat.

**Something under every object.** `GROUND_SHADOW` pads are one instanced draw for the whole crowd. Add your things to one mesh of pads and nothing floats.

## Check it

1. Add your place to `tools/perf/scenes.ts`: an id, `outdoor` or `interior`, and the query that stands a player in it.
2. With your dev server running, measure it before you start and when you finish:

       flock -w 1500 /tmp/roomate-render.lock pnpm perf:frame --base-url http://127.0.0.1:<port> --scenes <id> --check

`--check` exits 1 when the place is over budget, or when it never stopped arriving. It judges the middle frame of 120. The lines starting `drawn` name the component behind each cost, dearest first: start at the top.

3. If the player walks there, run `pnpm perf:input` the same way. It names anything that holds the game up for more than 50 ms.
4. Look at it, upright at 390x844, at full size. A saving that shows is not a saving.

Hand back both sets of numbers, and say what paid for anything that went up.
