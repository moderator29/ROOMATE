# Handoff: the places lane (`d22-places`), 22 December, 10:30 UTC

Moving to its own machine because the shared one ran out of memory.

Order of work given to the lane: 1 mall, 2 station, 3 Lampside, 4 Gull Point and its
Salty Gull sign, 5 airport, 6 the Mend, 7 Glasswharf jets and plain fronts. Also an audit
table of every public place, and a list of shop types with no stock. The bar (`LEVEL.md`):
eight lines, the lowest is the score, below 8 is fixed before moving on. The mall is the
showpiece: light through the atrium, dark accents, stocked fronts, shoppers with somewhere
to go, one joke a floor. Every place keeps its id, position, entrance, hours and one-line
identity in content for the map lane.

**No item is finished.** First pictures of the mall in the game: `docs/screens/d22-places/mall/`.

## Done and checked

| Commit     | What                                                                                                                                      | Checked by                                                                               |
| ---------- | ----------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| `ed508ac4` | Glasswharf's water jets                                                                                                                   | tests; no picture                                                                        |
| `d6b56b68` | Riverside Central as a place you walk into                                                                                                | tests; no picture                                                                        |
| `32c45896` | `tools/world/shoot-places.ts`, perf scenes, before pictures                                                                               | used                                                                                     |
| `6701ed88` | Hall camera (`hallBlockers.ts`), ground floor inlay, sock sculpture, Original Bin, three stalls, blooms, tiled fittings, new arrival spot | client typecheck exit 0 just before the last small edits; 123 tests; eslint; sketch only |

## Unproven: the last commit, marked WIP

- Levels 1 and 2 as places (`content/mall/upperFloors.ts`), ids
  `.../plaza-block/galleria-level-1` and `-level-2`, with portals by escalator and lift.
  Forkyard is now reached from Level 2, not by lift from the ground floor.
- The jokes: a rope maze to a shutter that never opens (Level 1), a mourned doughnut
  (Level 2). Their people, and the stalls' keepers, are in `mallCast.ts`.
- `FloorProbe.tsx` used to capture at world (-1, 1.6, 0), outside the mall as the game
  places it. It now stands in the mall's metres and waits until drawing is let go.
- The Galleria is a map destination for the first time (`destinations.ts`).
- Content typecheck passed before the film reel was added. **The client typecheck was never
  completed on this commit: killed twice for memory (137), then stopped.** eslint NOT RUN on it.
- Tests on it: `world/mall` 56 of 56. The wider run (70 files) was 596 of 599; the night
  cast failure was then fixed. The other two: `riverside-layout` needs `docs/refs`, which
  this checkout left out; `crowdSpacing` is a timing test, 16.7 ms against 12, on a loaded
  machine. Neither has been re-run on a quiet one.

## Solved: why the mall drew black (22 December, session E)

Two faults, neither of them the suspects named before (`FloorProbe`, `WorldWarmUp`).

1. **Black, 0 draw calls. Development builds only.** `PostStack` made its composer in a
   memo and disposed it in an effect. React's StrictMode replays the effects of whatever
   mounts after the canvas, so the replay disposed the composer (which empties its passes)
   and nothing made another: it went on holding the frame and drew nothing. The flat's
   stack mounts with its canvas, which React does not replay. Shown by running the old code
   with only StrictMode taken out of the served page: it drew. Now one effect builds and
   disposes it. `render/postStack.test.ts`.
2. **No shoppers. A player would have met this one.** `Crowd` tested people in the mall's
   metres against a frustum in the world's. `life/localFrustum.ts` and its test.

## Measured

**Nothing counts yet.** Every picture and number taken from the dev server on 5378 between
12:50 and 14:15 on 22 December is void: the server had lived through a merge and served an
old `content/city/crowd.ts` beside new code. A walker's head was turned by a number that was
not there, so walkers had no heads. `tools/world/servedFresh.ts` now holds every module a
page loaded against the disk, and `shoot-places.ts` refuses the picture if one differs.
Restart the server after every merge and every change in `packages/`.

The first cost of the three floors, before the cost work: 207 calls and 422,697 triangles
(ground), 135 and 323,523 (Level 1), 223 and 617,635 (Level 2). The limits inside a building
are 150 and 300,000. From the code, what the fabric and furniture draw from each arrival is
about 144,000, 62,000 and 117,000 triangles, before the player, the crowd and the socks.
`world/mall/mallCost.test.ts` holds the fabric to its share.

## Faults, and where each stands

- **Shoppers in shards beside the lens**: solved, on the base (`life/farCopy.ts`).
- **Level 1's arrival inside the escalator's head**: moved in content; no picture yet.
- **Seats at 0.46**: 0.30 in content (`MALL_CUT`); no picture yet.
- **Green feet**: the street's shadow disc is 15 cm up, to clear a kerb. The mall passes
  `shadeMetres` to `Crowd`, a stopgap to drop when the walk lane's shadows follow the ground.
- **The player beige**: he wears the flat's walls as his reflection, at 1.15, on top of the
  mall's own sun. The bodies lane's `e0d585835` cures it at its source for every room; until it
  is on the base his fur in the mall is a known fault and not this lane's.
- **No rings on his tail from behind**: in his texture (`boss.glb`), for the bodies lane.
  Both sides of him, drawn with the texture alone and no light:
  `docs/screens/d22-places/boss-texture-front-and-back.png`.
- **The door can open before the player is shown** (`ArriveFade` waits for his shaders and
  the door does not): with the loading lane.

## Commands

The tools that lived in `/tmp` are in `docs/team/handoff/d22-places-tools/`, saved as `.txt`
so lint and typecheck leave them alone. Drop the suffix and fix the absolute paths inside.

```sh
# The camera is not in the base yet. The view worktree is only this merge, never pushed:
git worktree add --detach ../d22-places-view origin/t22-controls
cd ../d22-places-view && git merge d22-places      # it merged clean here, twice
pnpm install
cd apps/client && npx vite --port 5378 --strictPort --host 127.0.0.1

# One place, from the view worktree. Vantages are in world/venue/stands.ts:
# galleria, galleria-atrium, galleria-east, galleria-1, galleria-2, galleria-queue,
# galleria-doughnut, station, station-gates
flock -w 2400 /tmp/roomate-render.lock timeout 175 npx tsx ../d22-places/tools/world/shoot-places.ts \
  --base-url http://127.0.0.1:5378 --out <dir> --at galleria --near-only --patience 140

# What the scene is doing when it will not draw
timeout 150 npx tsx probe.mts --at galleria --secs 100

# Offline sketch, about 20 s, no browser: "x,z,yaw;..." name size floor
./go.sh "-29.6,1.9,276;-21,5.4,285" out 390x844 g      # V=1 prints triangles by material
```

The sketch shows shape and rough light only: no textures, signs, crowd or banners.
Yaw 270 puts the camera to the west, looking east. ImageMagick's `montage` is needed.

## Traps

- `tsc` reads other packages' built types: after a content change use `tsc --build`, or
  every new export looks missing.
- Exit 137 is a killed process, not a result. Put typecheck, lint and long test runs
  through `ROOMATE_HEAVY_SLOTS=1 tools/dev/heavy.sh`.
- The mall is built round its own middle: plan = mall + (40, 12) (`GALLERIA_OFFSET`).
  On the upper floors the mall is lowered under him; his feet stay at y 0.
- The arrival in `city/places.ts` repeats numbers from `mall/`; a test holds the ground
  floor's together, none holds the two upper floors'.
- Counted offline, ground floor fitted: about 186,000 static triangles in all, before
  the camera leaves any out and before the crowd. The view's limit is 150 calls and
  300,000 triangles.
- `d22-places` here is a sparse checkout without `docs/refs` or other lanes' pictures.

## Next three steps

1. Finish the client typecheck and eslint, run the probe, find why the mall draws black,
   and fix it with a test.
2. Shoot `galleria`, `galleria-1`, `galleria-2` at 390x844 through the new camera, look,
   measure calls and triangles per floor, score on the eight lines, fix the lowest line.
   Still to do there: light shafts and a darker fill, shop sheets in play (`GalleriaPlace`
   does not pass `onEnterUnit`), and the other five sizes. Report it alone.
3. The station the same way: the arrival is 2.8 m inside the doors, so the lens is pulled
   in by the front wall, and the train ride does not yet arrive into the hall.

Not started: Lampside, Gull Point, the airport, the Mend, the rest of Glasswharf's fronts,
the audit table, the list of shop types with no stock, the check that every place has
hours and a line for the map. Before pictures of Forkyard, the airport, the Mend and
Glasswharf are in `docs/screens/d22-places/before/`; the mall's sketches are in `sketch/`.
