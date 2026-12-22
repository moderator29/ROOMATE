# New areas (lane `t23-areas`)

Building: **The Green**, agreed by the coordinator on 22 December. Next, one at a time: the Waterfront, Silk Walk, the Old Lanes, Hillcrest, Larkhill, Linden Gate, the Ring Road. Lampside and Airport Edge stay with the places lane. (`docs/world/DISTRICTS-PLAN.md` section 9 still lists the Waterfront as this lane's first and The Green as free; the coordinator's message is later.)

Merged into this branch: `origin/d22-districts` at f0ecdac2 (the kit and Tower Quay) and the base at 394e5da2.

## What exists, what is missing

Districts, from `RIVERSIDE_DISTRICTS` on this branch: 4 of 12 open.

| Rank | District                             | State                       | What a player feels without it                                        |
| ---- | ------------------------------------ | --------------------------- | --------------------------------------------------------------------- |
| 1    | The Green                            | open here, first view built | Nowhere open, green or free to sit; every place is a street or a room |
| 2    | The Waterfront                       | listed                      | A river city whose sea is only reached by plane                       |
| 3    | Lampside                             | listed (places lane)        | Night has clubs but no night street                                   |
| 4    | Silk Walk                            | listed                      | No street that belongs to people on foot                              |
| 5    | The Old Lanes                        | listed                      | Nothing old, crooked or low: the city has no past                     |
| 6    | Hillcrest                            | listed                      | No climb and no view back over the city                               |
| 7    | Larkhill                             | listed                      | Houses with no neighbourhood round them                               |
| 8    | Linden Gate                          | listed                      | Nothing to be let into: no aspiration on the map                      |
| 9    | The Ring Road                        | listed                      | The seams between districts are title cards                           |
| -    | Market Row, Tower Quay, Airport Edge | open (other lanes)          |                                                                       |

Place types with no interior on this branch (the 26 in `INTERIORS` are homes, the Row's shops, a mall, two clubs, a hotel, a hospital, a terminal, a showroom and a lettings office), ranked the same way:

1. An outdoor cafe you can sit in: The Damp Biscuit, being built here.
2. A cinema or a small theatre: somewhere to go together and sit still. Silk Walk.
3. A school or night class (`docs/design/SCHOOL.md`). Old Lanes.
4. A gym and courts: the sports centre is data and a review page. The Green's courts, later.
5. A fish market and an arcade on a pier. Waterfront.
6. A bakery, a library, a laundrette, the Watchhouse. Larkhill and the Old Lanes.
7. A farm shop, once there is countryside.

## What makes a view weak (Tower Quay and Market Row, shot 22 December before the f0ecdac2 merge)

Harness, 390x844, mid tier. Tower Quay's street view: a tree trunk in the middle of the frame, 503 draw calls, 405,026 triangles. Its square: the kiosk's blank back is the subject and the lower half is one blurred slab, 136 calls, 192,602 triangles. The Row in the game: a good subject, but the counter crops his friends.

Lowest line in both squares: density (4). The lessons used here:

- An upright phone is a slot about 27 degrees wide that looks 13 degrees down. Ground fills three quarters of it, so ground has to be worth looking at, and flat water is a thin line. Hence a rise to arrive on.
- The street camera comes to rest at one bearing in every place (`CAMERA.yaw`). A view laid out along any other bearing is never seen on arrival.
- A shared sky fill hides shadows on open ground.

## The Green, the plan

Everything is written in metres ahead of the arrival and to its right (`packages/content/src/districts/kit/theGreen.ts`), so a number says where in the first view a thing stands.

- **First view.** Foreground: a gravel walk edged in setts, tulip and lavender beds, an oak's canopy over the top, a duck patrol, the park's board ("Ducks run this lake. Bread is due Friday."). Middle: the lake, a bathtub with a shower curtain for a sail, the boathouse on its deck. Background: the bandstand's islet and bridge, two rows of trees, the city past them. Light: the shared district sun, waiting for the new sky.
- **Ground.** A 2.8 m rise, a lake about 90 by 60 m with a real shore, wooded banks 4.6 m high, a path all the way round.
- **Heroes.** The boathouse cafe, The Damp Biscuit (walk in from the deck, no loading); the bandstand on its islet; the tub jetty.
- **To do, ours.** Tub hire: paddle a claw-foot bathtub round the lake with alternating thumbs. The games lane owns the rules of mini-games, so this lane builds the tub, the lake and the mount, and agrees the rules with them.
- **Night.** Warm pools under the lanterns, lit cafe windows, strings of bulbs over the deck, all of it again in the water, and dark lawns between.
- **Names.** Crumb Walk, The Long Waddle (round the lake), Second Thoughts Bridge, Plug Jetty.

### Checklist

- [x] First view by day, in the running game
- [x] On the map as open; a journey lands at the arrival
- [x] Lake with a real reflection, wakes and lapping; tubs, ducks, walkers, a duck patrol, falling leaves, wind in the grass
- [x] Paths named
- [ ] Coordinator's word on the first view (its light waits for the new sky)
- [ ] Sideways and desktop: lawns need more on them, and sideways is over the triangle budget
- [ ] Its own door (`docs/design/ARRIVALS.md`): the park gate, taken straight on, with a duck standing in the gap. The warm-up behind the door is mounted; an arrival has not been filmed since
- [ ] Night, with pools of light
- [ ] The cafe's inside, furnished to the bar
- [ ] Tub hire; feeding the ducks; sitting on benches and the rug
- [ ] The islet and bridge walkable
- [ ] Sound bed, winter, rain, a way out on foot

## Contracts

- **Map lane.** The Green has no roads, so it has no `RoadNetwork`. `GREEN_PATHS` (content) is every footpath: `id`, `name`, `kind`, `width`, `points` in district metres; a `loop` closes on itself, and the lake path is given as the shore it follows. `GREEN_PLAN.shore` through `greenPoint` is the lake's outline. `RoadSegment` on this branch has no `name` field, on Tower Quay's roads either; tell this lane the shape your test reads if it is not this.
- **Any scene with a slope.** `floorAt(x, z)` lifts the player's group, as `GreenPlay.tsx` does.

## Requests (through the lead)

1. **Districts lane: `apps/client/src/world/districts/surfaceMaterial.ts` never projects its textures in metres.** `patch()` swaps `vMapUv` and its siblings for `dUv` in the shader before three expands its `#include` chunks, and those names exist only inside the chunks, so nothing is swapped and every surface uses the mesh's own UVs. A merged box shows one whole tile per face however big it is, and a mesh with no UVs shows one flat colour. Seen here: a gravel path was blank until this lane wrote its own UVs (`layTexture` in `theGreen/build.ts`). It is the likely cause of Tower Quay's blurred square. Fix: replace the chunk includes with their expanded text first, then swap the names.
2. **Whoever owns the landscape: far tree cards show their fold.** From 95 m a broadleaf card is lit one half bright and one half dark. The Green draws its bank trees as real shapes instead (`BankTrees.tsx`).
3. **Lead: which season.** `SEASON` is winter and the Row is under snow; Tower Quay and The Green are in leaf. A player walks from snow into tulips. Winter for The Green (bare trees, a frozen lake to skate tubs on) is planned after the night, unless the ruling is that the city turns to summer.

## Decisions

- **No light of its own.** An early build had its own sun and exposure (`ParkLight`); it was taken out the same day, before it was ever pushed, on the lead's ruling that the frame lane's new sky arrives by merging. The Green mounts the districts' shared `DistrictLight`, `SkyDome` and `SeaEnvironment`, as Tower Quay does. The street's light is put together inside `StreetScene.tsx`, so the new one has to be reachable from those three, or given as a component to mount here.
- **The lake is a real mirror**, drawn at half size from the big shapes only, with the frame's shadows reused.
- **No `DistrictKit` entry.** The kit describes streets of buildings; the park has none.
- **The first view faces the camera's resting bearing**, so the district's compass is not the city's: the towers past the trees are the city, not a particular district.
