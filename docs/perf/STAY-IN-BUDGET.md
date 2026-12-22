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

## Check it

1. Add your place to `tools/perf/scenes.ts`: an id, `outdoor` or `interior`, and the query that stands a player in it.
2. With your dev server running, measure it before you start and when you finish:

       flock -w 1500 /tmp/roomate-render.lock pnpm perf:frame --base-url http://127.0.0.1:<port> --scenes <id> --check

`--check` exits 1 when the place is over budget, or when it never stopped arriving. It judges the middle frame of 120. The lines starting `drawn` name the component behind each cost, dearest first: start at the top.

3. If the player walks there, run `pnpm perf:input` the same way. It names anything that holds the game up for more than 50 ms.
4. Look at it, upright at 390x844, at full size. A saving that shows is not a saving.

Hand back both sets of numbers, and say what paid for anything that went up.
