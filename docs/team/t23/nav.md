# Lane `nav`: the way there (t23, 22 December 2026)

The map's language while the player is moving: a mini map, a way that is always walkable or drivable, and the trail on the ground.

## Plan

- [x] Routing rules on foot and by road, pure, with node tests over the shipped world
- [x] Following a way: leaving it, a new one, the next turn, arriving, parking
- [x] The way out of a room, floor by floor, to somewhere on the street
- [x] Map for the HUD's `map` slot, from the map lane's drawing; `useGuidePose`
- [x] Trail on the ground and the marker at its end
- [x] The shared pin (`usePin`) sets the way
- [x] First view: on foot at 390x844 and 360x740 over the live street, in the harness (`/nav.html`)
- [x] The driving map against the real drive (`d22-drive` at `4b5764a6e`), in a throwaway worktree, since removed. One full trip, put together from three part runs: see below
- [ ] A line in `StreetScene`: `useSignalClock(signalClock)` from `nav/signalClock.ts`. Without it the game cannot say Cross or Wait and says Crossing
- [ ] The driving map at 100 px (780x360) and at the other sizes
- [ ] The flat's floor plan, seen
- [ ] Night, winter and rain; the other playing sizes
- [ ] Street names in the next turn (`0d32bc8e5` on `t23-map`, waiting for the lead's word)
- [ ] Ferries on the water: the lines and both piers onto the map lane's one river (`packages/content/src/city/river.ts`, not landed yet), with a test that no ferry point is on land. Until then no ferry is drawn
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

| Screen                   | On foot (`map`)                                      | At the wheel (`drive-map`, as drawn at `75536201` on `d21-upright`) |
| ------------------------ | ---------------------------------------------------- | ------------------------------------------------------------------- |
| Phone upright            | 96 x 96, x 12, y 96, or y 146 with the job line open | 144 x 192, x 12, y 96                                               |
| 844x390                  | 96 x 96, x 12, y 52                                  | 128 x 176, x 704, y 52                                              |
| 780x360                  | 96 x 96, x 12, y 52                                  | 100 x 148, x 668, y 52                                              |
| 700 px or more both ways | 128 x 128                                            | asked for: 168 x 216 from the same corner                           |

The driving box is a square map with 48 px under it for the next turn. It mirrors when the stick is on the right. Neither map holds a size of its own: each measures the box it is in.

Alone the driving map covers 8.4 percent at 390x844, 10.4 at 360x740 and 6.8 at 844x390; the map on foot 2.8 at 390x844. This lane has not measured the whole HUD while driving.

**On foot, up on the map is up on the screen**: it turns with the camera, so a trail that leaves to the right does so on both. At the wheel, up is the way the car points. A tick on the rim marks north.

**Surfaces by night.** The strip under the map stands on the kit's `useGround('clock-live')`: daylight by day, ink from 18:42 to 06:12, eased. The first view's pictures were taken before this, with the strip in ink at noon; it has not been looked at since.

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
- **A car has parked when it has stopped within 4 m of its bay**, not when it goes by. Found on the drive trial: it said to park, at 18 km/h, up to 7 m early, and never found the way again if he drove on. Now a car that goes by its bay is off the way like any other.
- **Paw prints on the pavement, chevrons in the lane.** Each print keeps its place, so he walks up to it.

## Proved, and how

`packages/sim/src/guide/guide.test.ts` (rules on a made-up place) and `apps/client/src/nav/world.test.ts` (the shipped world):

- Market Row, Tower Quay and Gull Point: routes between points spread every 25 m, each walked again with the game's own collision every 5 cm. This is a sample of pairs, not every pair.
- Every lane, and every bay, clear of buildings; drives from every lane, facing two ways, to a sample of places.
- Nothing past the quay wall or the waterline.
- Every open place in the registry to every other: a way on foot, or a ride the map sells with an empty purse at four hours of the day.

Not covered: walls moved by an event, and people and cars in the way.

## Cost

Measured in headless Chromium on the shared build machine, not on a phone, with other lanes' work running:

| Work                                                             | Time                             | When                                                       |
| ---------------------------------------------------------------- | -------------------------------- | ---------------------------------------------------------- |
| One frame of the map, 96 px on foot / 144 px driving, both at 2x | 0.04 ms / 0.03 ms of script      | at most 15 / 24 times a second, and not when nothing moved |
| Painting the ground, Market Row                                  | 59 ms the first time, 4 ms after | place entered, or the light moves a quarter hour           |
| Building the city's drawing (map lane)                           | 58 ms                            | once                                                       |
| Working out the walkable ground and the lanes                    | 138 ms together                  | first way asked for; the lanes now only when driving       |
| One route on foot                                                | 2.5 ms                           | a new target, or the way is left                           |

The trail adds two meshes while a way is shown, and none otherwise.

## Seen on the drive trial (`d22-drive` at `4b5764a6e`, merged in a throwaway tree, never pushed)

### The trip, and which run each part comes from

`drive-trip-390x844.jpg`, left to right, and `drive-844x390.jpg`. Chase view as it is today. My test driver holds the player's own stick and pedal.

| Part                                                                               | Run                                | Seen                                                                                                         |
| ---------------------------------------------------------------------------------- | ---------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| Get in, pull away, a junction with the next turn ("14 m, Fairlight Lane")          | third, from beyond the crossing    | yes, first picture                                                                                           |
| 844x390, map on the right                                                          | second, held up behind the van     | yes                                                                                                          |
| Get in, leave the way on purpose, a new way, arrive, stop, get out, the car's mark | last, one run, from Fairlight Lane | yes, the other four pictures. The mark was looked at after moving him 35 m off by hand                       |
| The strip saying "Here" on stopping in the bay                                     | last, at the start of the run only | not at its end: the driver stopped over 4 m past the bay, nose in the snow bank, so the strip still said Now |

`driveNow()` against the car's transform in the scene, while moving: 9 readings in the last run, up to 10.4 m/s, and one at 2.1 m/s in the third. No difference in x, z or heading.

The drive was run at 2.5 to 4 times its pace (`window.__drive.pace`), so how it handles, and that overshoot, prove nothing about the real drive. The last run started from a car I parked on Fairlight Lane, not from its own kerb. Two strips were cut short ("Park for Fairlight Sq…", "Out you get. Then w…") and are shorter since; the shorter ones have not been seen in a picture.

### Two faults, for session E

To reproduce them. Market Row, 390x844, page opened with `debug=1&hour=10.6&weather=bright` on day 2, `window.__drive.pace = 3`, the courtesy car (`courtesy-1`, hatchback) taken from its own kerb and steered for Fairlight Square.

The car stood at x -28.12, z 23.20, heading -1.069 (radians, 0 is +z), speed 0, from the first of these frames to the last reading at second 3151.1. `driveNow()` and the car's own transform in the scene agree on all three. It is 104.9 m along `street-e2`.

| Picture                         | Game time | Signal second | What it shows                                                                                                                                                                                                                                                                                                |
| ------------------------------- | --------- | ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `drive-lens-inside-vehicle.jpg` | 10:44     | 3126.5        | **Ground not drawn?** (session E's reading, not proven; the file's name is my first guess.) Buildings, bollards, a bin and snow banks stand in place, but the road, its markings and the car are missing and flat blue is there instead. The visible meshes and the frame's draw calls were **not recorded** |
| `drive-van-on-zebra.jpg`, first | 10:46     | 3128.8        | The van stands on the mid-block zebra, stopped behind another car                                                                                                                                                                                                                                            |
| second                          | 10:51     | 3136.6        | The same van. Different walkers at its near side                                                                                                                                                                                                                                                             |
| third                           | 10:55     | 3142.6        | The same                                                                                                                                                                                                                                                                                                     |
| fourth                          | 10:59     | 3147.8        | The same, with four or more walkers bunched beside it                                                                                                                                                                                                                                                        |

- The times come from the signal second, which my harness counts beside the street's own clock (same start, same ticks). The clock in the pictures stands still at 10:36 because the game's loop does not run in the harness.
- This lane's own pieces were mounted in the blue frame: the driving map, and the trail (one mesh of gold chevrons and the pin). Whether they have a part in it is not known.
- The van's own position was **not recorded**: it is on the crossing at about x -31, westbound. It was still there at second 3151.1, when the turn ended.

## Found in the world

- **The Market Hall stands over its pavement.** Its east wall is at x 55.52 and the kerb of the street beside it at 55.4, so there is no footway along that side and the wall is 11 cm over the road. The guide goes round and offers no bay there. For the owner of Market Row.
- **"Walk" is offered to places with no street to them**, such as the airport 1.4 km away. The journey is played as a trip, so nobody walks through a wall, but its line on the map is straight. For the map lane.
