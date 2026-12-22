# Lane `nav`: the way there (t23, 22 December 2026)

The map's language while the player is moving: a mini map, a way that is always walkable or drivable, and the trail on the ground.

## Plan

- [x] Routing rules on foot and by road, pure, with node tests over the shipped world
- [x] Following a way: leaving it, a new one, the next turn, arriving, parking
- [x] The way out of a room, floor by floor, to somewhere on the street
- [x] Map for the HUD's `map` slot, from the map lane's drawing; `useGuidePose`
- [x] Trail on the ground and the marker at its end
- [x] The shared pin (`usePin`) sets the way
- [ ] First view: on foot at 390x844 over the live street
- [ ] The driving map, seen while driving
- [ ] The flat's floor plan, seen
- [ ] The other five playing sizes, night, rain
- [ ] Cost of a frame on a phone (nobody has measured one)

## Mounting

| What                    | Line                                                     | Where                                           | Who                       |
| ----------------------- | -------------------------------------------------------- | ----------------------------------------------- | ------------------------- |
| Lend the player's place | `useGuidePose(motion);` from `nav/guidePose.ts`          | `FlatGame`, after `motion` is made              | not in yet                |
| Map on foot and indoors | `registerHudSlot('map', SlotMap)` from `nav/MiniMap.tsx` | start-up                                        | when the HUD's slot lands |
| Map at the wheel        | `registerHudSlot('drive-map', DriveMap)`                 | start-up                                        | when that slot exists     |
| Trail                   | `<GuideTrail />` from `nav/GuideTrail.tsx`               | a child of `StreetScene`, beside `PlayPresence` | not in yet                |

`SlotMap` and `DriveMap` take no props. Each fills the box it is in and is one button: its label reads out the next step, and pressing it opens the map screen (`useRouter().go('map')`). The slot draws the corners, the rim and the shadow. Only one of the two may be mounted at a time, because each runs the follower.

At the wheel the car's place comes from the drive lane's `driveNow()` and `useParkedVehicles()` (`world/transit/driveNav.ts` on `d22-drive`, `fa7cb93c`), so `StreetScene` needs no edit. Until that file is on this branch, `nav/driveFeed.ts` stands in with the same names and shapes; switching over makes it one re-export.

## Sizes and places

Offsets leave out the safe areas.

| Screen                   | On foot (the HUD lane's box)                         | At the wheel (accepted, the HUD lane places it)                   |
| ------------------------ | ---------------------------------------------------- | ----------------------------------------------------------------- |
| Phone upright            | 96 x 96, x 12, y 96, or y 146 with the job line open | 144 x 192, x 12, y 96, or y 146 with the job line open            |
| Phone sideways           | 96 x 96, x 12, y 52                                  | 128 x 176, right 12, y 52; left 12 when the stick is on the right |
| 700 px or more both ways | 128 x 128                                            | 168 x 216, from the same corner, y 92 or higher                   |

The driving box is a square map with 48 px under it for the next turn. Alone it covers 8.4 percent at 390x844, 10.4 at 360x740, 6.8 at 844x390 and 3.8 at 820x1180. The whole HUD while driving has not been measured against 35 and 55 percent. Its clearances were read from the stylesheets on `d21-upright` and `d22-drive`; the tightest, sideways above "Get out", is about 10 px and needs measuring.

## Setting a way

`useGuide` in `nav/guideStore.ts`:

| Call                | Does                                                                                  |
| ------------------- | ------------------------------------------------------------------------------------- |
| `toPlace(address)`  | the way to a place's street door. False when it has none                              |
| `toPoint(area, at)` | a pin, in that street's metres, moved to open ground up to 24 m away. False otherwise |
| `toCar(car, area)`  | back to a car from `useParkedVehicles()`                                              |
| `stop()`            | ends it and lifts the shared pin                                                      |

Dropping the shared pin on any map calls these by itself. `status` is `none`, `guiding`, `parked`, `ride`, `lost` or `arrived`.

## The rules (`packages/sim/src/guide`)

| Call                                            | Gives                                                                  |
| ----------------------------------------------- | ---------------------------------------------------------------------- |
| `walkGuide(area)`, `footRoute(guide, from, to)` | the way on foot, or null                                               |
| `driveNet(area)`, `driveRoute(net, car, door)`  | the way by road, ending at a free kerb bay, or null                    |
| `planTrip(planOf, ask)`                         | the legs: drive, walk, or a ride where the place is not on this street |
| `stepsOf`, `nextStep`                           | what to say, and how far off                                           |
| `startFollowing`, `follow`                      | how far along, whether it was left, whether he is there                |

`nav/areas.ts` holds the wiring: `guidePlan(address)` and `spotOf(address)`. The area is made from the boxes the raccoon bumps into, the `RoadNetwork` the road kit draws and the crossings it paints. A new district joins with one entry in `MAKERS`.

## Decisions

- **On foot, a grid of weighed ground, not hand-laid paths.** Half-metre squares, each open only if a raccoon anywhere in it is clear. Shops put out tables and boards, and a hand-laid path goes stale the day one moves. The router the map has (`walkRoute`) runs down the middle of the road and straight to the door.
- **The router in `ai/navigate.ts` was not reused outdoors.** It counts squares, so a road is as good as a pavement to it. It still walks the roommates round the flat.
- **A metre of road costs nine of pavement**, so he crosses at the paint, and a raccoon who starts out in the road still gets a way off it.
- **A drive ends at a kerb bay.** Walked metres count three times driven ones when bays are compared.
- **Another district is a ride, never a line.** Market Row and Tower Quay are not joined in 3D.
- **A turn is named by the street if it has a name, else by what stands at the corner, else plainly.** No street has a name in the data yet. The map lane will own them; they go in `GuideArea.streetNames`, by road segment.
- **Paw prints on the pavement, chevrons in the lane.** Each print keeps its place, so he walks up to it.

## Proved, and how

`packages/sim/src/guide/guide.test.ts` (rules on a made-up place) and `apps/client/src/nav/world.test.ts` (the shipped world):

- Market Row, Tower Quay and Gull Point: routes between points spread every 25 m, each walked again with the game's own collision every 5 cm. This is a sample of pairs, not every pair.
- Every lane, and every bay, clear of buildings; drives from every lane, facing two ways, to a sample of places.
- Nothing past the quay wall or the waterline.
- Every open place in the registry to every other: a way on foot, or a ride the map sells with an empty purse at four hours of the day.

Not covered: walls moved by an event, and people and cars in the way.

## Found in the world

- **The Market Hall stands over its pavement.** Its east wall is at x 55.52 and the kerb of the street beside it at 55.4, so there is no footway along that side and the wall is 11 cm over the road. The guide goes round and offers no bay there. For the owner of Market Row.
- **"Walk" is offered to places with no street to them**, such as the airport 1.4 km away. The journey is played as a trip, so nobody walks through a wall, but its line on the map is straight. For the map lane.
