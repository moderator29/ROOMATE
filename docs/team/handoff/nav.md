# Handoff: navigation (`t23-nav`), 22 December 2026

For the map agent, who takes this over. The long page is `docs/team/t23/nav.md`: mounting, sizes, rules, decisions, the bay table. This page is what you need today.

## Where it stands

The guide works end to end, seen on Market Row in the harness: small map, prints, pin, door light on foot; larger map and light on the road at the wheel; new way when he leaves it; parking; where the car was left. **It is not in the game yet.** Nothing mounts it until the HUD's lines go in.

Merge order agreed with the lead: districts, map, drive, nav, then the HUD's lines.

| Commit      | What                                                                              | Checked                                                                                                  |
| ----------- | --------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| `49b218d25` | Prints on his own stride, ways that end at the door or the counter                | full unit suite: 8014 passed, 3 failed, all three want pictures that are missing from my sparse checkout |
| `50f4ce5fb` | The map is painted past the edge of a place; a new way is remarked on once a trip | typecheck 0, guide and map tests 61 of 61                                                                |
| `212674e9d` | A shop's way ends at its counter's own customer spot                              | with the next two on top                                                                                 |
| `557349bf0` | `tools/dev/film-nav.ts`                                                           | typecheck and lint; never run                                                                            |
| `3053130e1` | `UNFINISHED`: the lane-wide light, metres under the pin                           | typecheck 0, lint 0 on these files, guide and map tests 62 of 62; no full suite                          |

The branch holds base `ff6dd6d0f` and `t23-map` `697926cd2`. Not run at any point: browser specs, a build, `pnpm perf:shaders`, a phone.

## Files

| Job                                                        | File                                                                                      |
| ---------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| Ways on foot, by road, legs of a trip                      | `packages/sim/src/guide/walk.ts` and `ground.ts`, `lanes.ts` and `drive.ts`, `trip.ts`    |
| Following, leaving, arriving, when a turn is called        | `packages/sim/src/guide/follow.ts`                                                        |
| What to say, crossings, where the pin stands on the screen | `turns.ts`, `crossing.ts`, `marker.ts`, same folder                                       |
| Every number and word                                      | `packages/content/src/guide/` (`tuning.ts`, `look.ts`, `copy.ts`)                         |
| What each street hands the guide; where a place's way ends | `apps/client/src/nav/areas.ts` (`MAKERS`, `spotOf`, `doorOf`, `customerSpot`)             |
| The way being followed                                     | `guideStore.ts` (state), `useGuideFollower.ts` (runs it eight times a second)             |
| Both small maps                                            | `MiniMap.tsx`, `paintMini.ts` (one frame), `sheet.ts` (the ground, by your painter)       |
| Prints, light on the road, pin, door light                 | `GuideTrail.tsx`, with `prints.ts`, `strideNow.ts`, `ribbon.ts`, `marks.ts`, `pressed.ts` |
| Height under the marks                                     | `groundY.ts`, from `streetHeight`                                                         |
| Where he or the car is                                     | `guidePose.ts`, `driveFeed.ts`                                                            |
| The harness page                                           | `apps/client/nav.html`, `nav/harness/`                                                    |

`driveFeed.ts` is a stand-in. When `d22-drive` is on the base it becomes `export { driveNow, useParkedVehicles } from '../world/transit/driveNav.ts'`, with the types beside it, and `feedDrive` in `guide.test.ts` goes.

## The small map's boxes

Set by the HUD lane; the map measures the box it is in and holds no size of its own.

| Screen        | On foot             | At the wheel                                                        |
| ------------- | ------------------- | ------------------------------------------------------------------- |
| Phone upright | 96 x 96             | 144 x 192, x 12, y 96; it rises to y 52 when the chapter line folds |
| 844x390       | 96 x 96, x 12, y 52 | 228 x 98, x 604, y 52                                               |
| 780x360       | 96 x 96, x 12, y 52 | 100 x 92, x 668, y 52                                               |

With the stick on the right the sideways box mirrors to x 12, and the map should then sit on the left of its words. That is built (`data-outer`) and **never seen**. Tablet and desktop have not been looked at.

## How the ways are made, and their times

- **On foot:** half-metre squares over the boxes the raccoon bumps into, plus the pavement counters. A metre of road costs nine of pavement and paint costs 1.75, so he crosses at the paint. Then the line is pulled tight.
- **By road:** the lanes the road kit draws, one way each, joined at junctions, ending at a kerb bay and never at a door. Walked metres count three times driven ones.
- **The guide gives metres, not minutes.** No time is worked out here. The map's minutes come from `ways.ts`: the walk from `TRAVEL_MODES` (its `walk` speed, through `WALK_KPH`), the taxi from `HAIL_FARE` (24 km/h and its wait), rides from the timetable. Time left on a long trip is not built; if it is, take it from there.
- A way of kind `longwalk` has no line. Never guide along it.
- **The tests to keep green:** `packages/sim/src/guide/guide.test.ts`, `apps/client/src/nav/guide.test.ts` and `world.test.ts`. The last walks and drives the shipped world, every door and every bay.
- You asked for `footRoute` in `apps/client/src/map/streets.test.ts`: it can go in now, `footRoute(guidePlan(address).walk, from, to)`.

## The light on the road: unfinished

The approved thin ribbon (`50f4ce5fb`) scored 5 when filmed: with the drive's low camera his own car hides it. The last commit replaces it with light as wide as the lane (2.7 m), two bright edges, a faint fill and faint pointers, starting beside the car. Its numbers are first guesses: `GUIDE_RIBBON` in `look.ts`.

Seen once, standing: `docs/screens/t23-nav/light-on-the-road-standing.jpg`, old on the left, new on the right, the same frozen frame, 390x844, `d22-drive` at `c39c985ed`. **It does not pass the rule yet.** The gold is plain to see behind the car but reads as a glow under it, with a hard line where it starts; beside the car hardly any of it shows; and round the turn it is still a thin line, because the lens is so low that the road ahead is squeezed flat. Nothing at 30 or 44 km/h: in the one run that was moving, traffic stopped him.

What I would try next: start it further back and fade it in, so there is no hard line; and at the turn itself something that stands up a little, or a wider bright patch on the far side, since anything flat is nearly edge-on from this lens. Standing up would break "lies flat on the road", so ask first.

The rule it is judged by, from the coordinator: one picture, old and new side by side, the same turn, the same camera, his car in the way, 390x844. It must read in one second in snow and must not look like road paint. Show it standing, at 30 km/h and at 44 km/h, because the camera changes with speed. The camera is the drive lane's; read it, never copy its values, they are not final. **The lead judges that picture before anything else is built on it.**

Cost of the old one: one draw call and 84 triangles at 32 m. The new one has the same one call and at most 222 triangles by construction; not measured.

## "Here", and the last metres on foot

The coordinator saw "4 m", "Now", "Now" with a turn arrow in the film I sent. **That film was taken before the fix**, by seconds; I did not notice and should have said. On the code now, no turn is said in the last 6 m (`GUIDE_TURN.lastM`) and the last word is "Here" (`MiniMap.tsx`, `said`). **Neither has been filmed since, and no test covers the 6 m.** First thing to do: film it again.

Also not seen: the metres under the pin (last commit), and the gold print when the camera is straight behind him (`hiddenByHim`, tested only in numbers).

## Merging

- **The clash with `t23-map`, or with any base that adds a folder, is `packages/content/src/index.ts`**: both sides add export lines at the end. Keep both, `export * from './guide/index.js';` among them.
- When the base brings the Market Row cut (`dc059a26e`), take its `world/venue/stands.ts`, which puts customers 0.85 m from the kerb, and run `world.test.ts` again. The way's end is read from `streetCounters(...).stand`, stepping back to the pavement if that is in the road. Session E may later move the hatch into the shopfront, customer 0.45 m from the glass: the walking squares open about 0.65 m from a wall, so the way would end some 0.2 m short of that spot. I have not tested it.
- `counterFeet` in `areas.ts` types the counters' widths (2.8, market 4.4), copied from `VenueCounters.tsx`. If the cut changes them, change these.
- `lightAt` in your `draw/colours.ts` still waits for the shared light clock: at 19:30 in winter the street was at night and the map at dusk.

## Filming without a GPU

`tools/dev/film-nav.ts`, usage at its top. It loads the page once, holds the page's clock, and moves it on 66 ms at a time, so the speed is true however slow the machine is. The clean-up of my scratch script into this file has **not been run**.

```
cd apps/client && node node_modules/vite/bin/vite.js --port 24415 --strictPort --host 127.0.0.1
```

- **Restart Vite after editing or copying files under it.** Otherwise modules are loaded twice and the script talks to a second, empty guide.
- `window.__navStage`: `stand`, `toPlace('block-c/late-shelf')`, `toPoint`, `stop`, `detour(x, z)` (drive off the route on purpose), `car()`, `now()`. `walk=1` in the address makes him walk or drive by himself.
- The walk I filmed: stand `-20.5,18.6,-1.5708`, then `toPlace("block-c/late-shelf")`. The turn I filmed: car parked at x -47, z 24.5, facing -1.5708 with `window.__drive.driving.getState().park('courtesy-1', {...})`, then `click:drive-get-in`, `toPlace("fairlight-square")`.
- **The real drive needs a throwaway tree** until it is on the base: this branch, `git merge -X theirs --no-commit origin/d22-drive`, the drive's side for `world/kit/*`, `StreetScene.tsx`, `marketRow.ts`, `kerbSnow.ts` and `frontage.ts`, ours for `districts/kit/kits.ts`, the two export lines back in `content/src/index.ts`, and `driveFeed.ts` as above. Never push it.

## Rides that are true in the game

- **Buses, metro and ferries** are in `packages/content/src/rail/network.ts` with stops, timetables and fares; `planJourneys` plans on them and the map sells what it returns. The guide only says "Too far to walk. Take a ride."
- **Taxis (the Flag)** run from 05:00 to 01:00 (`HAIL_FARE`). In my test, at 03:00 nothing sold a way between districts, and only the free walk home was left.
- **Market Row and Tower Quay are not joined in 3D.** The guide never draws a line between them.
- **Ferry lines cross land.** The river ferry (`ferry-river`) and its piers were laid before your river. You said built ground wins and that Tower Quay Steps (470, 110) and Harbour Pier (400, 470) may both have to move. Not started: move the piers and lines onto `RIVER_LINE`, with a test by `onRiver` that no ferry point is on land. The guide draws no ferry. **I did not check whether the map still sells one.**
- Glasswharf Plaza to Forkyard, its food court: the map offers no way at any hour. Two homes in Fern Close have no walk between them.

## Known faults

- Behind a camera straight at his back, his body hides most prints.
- After a stop, which foot leads is a guess until the rig lends its stride (`lendStride`, asked of the bodies lane through the coordinator).
- Gull Point's ground is a fixed height. On Tower Quay five doors on the quay side read height 0; I did not find out whether that is right.
- The blue frame on the drive trial ("ground not drawn?") has no known cause.

## Waiting on this

- **HUD:** mounts `SlotMap`, `DriveMap`, `useGuidePose(motion)` and `<GuideTrail />` once this is on the base.
- **Drive:** adds `useSignalClock(signalClock)` (`nav/signalClock.ts`) in `StreetScene`; keep that name and path.
- **Session E:** cuts the snow at the bays in `bayStretches(net)`; the table is in `docs/team/t23/nav.md`.

## Next, in order

1. Film the last 12 m on foot again.
2. The light on the road, one picture, three speeds, to the lead.
3. The mirrored sideways box, then tablet and desktop.
4. After the merge: ferries, time left on long trips, Gull Point's ground, rain, a sign at the edge of the screen for the wrong way.
