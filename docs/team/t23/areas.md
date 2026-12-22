# New areas (lane `t23-areas`)

Building: **The Green**, agreed by the coordinator on 22 December. After it: Lampside (the coordinator, 22 December), as one place with the `games2` lane's night out. The Waterfront is the districts lane's. Also this lane's now: the shared planting, for every place.

Merged into this branch: `origin/d22-districts` at f0ecdac2 (the kit and Tower Quay) and the base at 7b45b2f0a.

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
- **Names.** Crumb Walk, The Long Waddle (round the lake), Second Thoughts (the bridge), Plug Jetty.

- **Winter** (`GREEN_WINTER`, shown while `seasonNow()` says so; summer is kept). The lake freezes but for one hole. Twenty-four ducks queue for it behind a rope, nine seconds each, and the clean one hurries back to the end. The tubs are on skates. The band stands in its blocks of ice, back in spring, halfway through the chorus. Somebody built a snow raccoon with breadsticks for arms. Red stems stand where the tulips were. Snow cover, snowfall, breath, bank shapes, snow grain, bare trees and the short afternoon are the street's own (`world/winter`), not copies.

### Checklist

- [x] First view in the running game, summer and winter; on the map as open
- [x] Winter by season, with a test that beds, people, plumes and obstacles follow it
- [x] Paths named, walkable, joined to the loop (the bridge is drawn, not walkable)
- [x] Under 350,000 triangles at 390x844, 360x740 and 844x390
- [ ] Coordinator's word on the winter arrival (light waits for the new sky: `lightHour` replaces one line in `GreenScene.tsx`)
- [x] The far tree cards, fixed at the source (8f651cb1a), and near leaves with the same cause (98d97e40e): three turns a normal round on the back of a two-sided surface, so a plant seen from behind was lit from below. The cards can be merged alone; the leaves need the cards first. Before and after in `docs/screens/t23-areas/`
- [x] Shaders on The Green, counted with the street's own census: 70 of 127, no faults
- [x] The Damp Biscuit, inside (`GREEN_CAFE`, content `districts/kit/greenCafe.ts`): counter, stove, tables from the seat table, the one dry biscuit under glass, tub number four on its ropes. Walked into from the deck, no loading; the camera follows through the doors. Proofs `docs/screens/t23-areas/cafe-*.jpg`
- [x] Order something hot, through the shared counter: the brand `damp-biscuit`, and one line in `orderCountersAt`. The chalk board is the first four lines of the brand's menu
- [ ] The four weekend regulars (the life lane's data) take over their seats: `cafeSeat`, `GREEN_CAFE_STANDS`
- [ ] Night, with pools of light
- [ ] Its own door (`docs/design/ARRIVALS.md`)
- [ ] The rink's shape and the ducks' places as data in content, for the tub-skating game (the `games` lane builds it; this lane owns the lake, tubs, ducks and jetty)
- [ ] Jog and picnic: something small to do, no timer, no grade
- [ ] Joining the ducks' queue and being let in: planned with the cafe
- [ ] Tub hire; feeding the ducks; sitting
- [ ] The islet and bridge walkable
- [ ] Sound bed, rain, a way out on foot

## Contracts

- **Map and nav lanes.** `GREEN_PATHS` (content, `districts/kit/greenLines.ts`) is every footpath: `id`, `name` (16 letters or fewer), `kind`, `width`, `points` in district metres. The loop ends on its first point; every other path starts or ends on a point of the loop. Agreed with the map lane. Do not route on Second Thoughts yet. `GREEN_SHORE` is the lake's outline.
- **Any scene with a slope.** `floorAt(x, z)` lifts the player's group, as `GreenPlay.tsx` does.

## Requests (through the lead)

- **HUD lane:** the counter pill (`world/venue/prompt.module.css`) is drawn off the bottom left corner in every place that has one, the Forkyard too. `.reach` in `ui/surface.module.css` sets `position: relative`, which beats the pill's own `position: absolute`. Measured on the base ff6dd6d0f: x -64, y 828 at 390x844.
- **Sound lane, later:** the cafe wants a stove's crackle, an urn's slow bubble, cups, and the wind only when the doors are near; the lake wants blades on ice and an impatient queue.
- **Staff rota (lead to say who edits it):** a keeper at The Damp Biscuit 8:00 to 18:00 every day.

Closed: the snow's square sparkle close to the lens is with the frame lane. The `surfaceMaterial.ts` fix is on the base and this lane's workaround is gone. The far tree cards are this lane's own work now. The season is ruled: winter.

## Decisions

- **No light of its own.** An early build had its own sun and exposure (`ParkLight`); it was taken out the same day, before it was ever pushed, on the lead's ruling that the frame lane's new sky arrives by merging. The Green mounts the districts' shared `DistrictLight`, `SkyDome` and `SeaEnvironment`, as Tower Quay does. The street's light is put together inside `StreetScene.tsx`, so the new one has to be reachable from those three, or given as a component to mount here.
- **The lake is a real mirror**, drawn at half size from the big shapes only, with the frame's shadows reused.
- **No `DistrictKit` entry.** The kit describes streets of buildings; the park has none.
- **The first view faces the camera's resting bearing**, so the district's compass is not the city's: the towers past the trees are the city, not a particular district.
