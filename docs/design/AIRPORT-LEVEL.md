# Riverside International at the founder's level

Owner: AIRPORT (agent 8), branch `airport`, 15 December 2026.

The founder's ask, word for word, is in `docs/refs/chat-prompts/2026-12-15-airport-alive-and-whole-game.md`. In short, he wants:

- many aircraft, "ready to fly";
- boards that are live, "not statics screens";
- queue lines, small airport cars, lifts, roads and trains;
- the city look, not the toy one.

This document follows `docs/HIGH-GEN-UPGRADE.md` and `docs/design/VISUAL-REBOOT.md`.

## What each reference is matched on

| Reference                                                                       | What is matched                                                                                                                                                                                                                                                            |
| ------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `benchmark/2026-12-15-times-square-level/09-airport-tower-terminal-rail.jpg`    | A round-cabbed control tower on a tapering shaft over a round base building. The rail platform under a long canopy, with the train standing at it. The car park with planted islands and palms. A wide forecourt with palms. Aircraft parked in a row on the apron behind. |
| `benchmark/2026-12-15-times-square-level/10-airport-terminal-roof-monorail.jpg` | One long curved standing-seam metal roof over glazed walls, overhanging deep with a white fascia. An elevated monorail on a concrete box-girder viaduct with round piers, white cars with a dark window band. Aircraft on the concrete apron beyond.                       |
| `benchmark/2026-12-14-next-gen/ref-airport-terminal-monorail-viaduct.jpg`       | The same roof and viaduct language, at the hall's own scale (the kit shell).                                                                                                                                                                                               |
| `benchmark/2026-12-14-next-gen/ref-airport-tower-terminal-rail-carpark.jpg`     | The multi-storey car park's decks and spandrels, and the road with drop-off lanes.                                                                                                                                                                                         |
| `global/24-airport-terminal.png`, `global/22-airport-security-3d.png`           | The inside: lines of light under a warm ceiling, glass onto the apron, and the security line.                                                                                                                                                                              |

## Before

These are the shots taken at the start of the work:

- `docs/screens/airport-*.png` (Lane 1);
- the scratch shots `a1-*` (aerial and window).

In them the airport had:

- one toy aircraft on a painted apron inside the plan;
- a static departures board painted once a minute;
- no landside.

## Options, ranked by impact per effort

1. **Aircraft on the sim clock.** This has the highest impact. The founder's first complaint was that he could see no airplanes.
   - Built as code-built parametric airframes with our own liveries, three LODs, and instanced draws.
   - About 20 aircraft at a time across 16 contact and remote stands. They taxi, take off and land.
   - Done.
2. **Live boards.** Medium effort.
   - Split-flap rows read off the real timetable: statuses change, the boards page between screens, the clock ticks, and the player's own flight shows in gold.
   - Done.
3. **The apron's ground world.** Medium effort.
   - Turnaround crews placed as a pure function of the aircraft poses: belt loaders, tug trains, fuel, catering on scissor lifts, stairs, pushback and follow-me.
   - Done.
4. **The landside.** High effort.
   - Built: curved-roof wings, kerb canopy, the road and its traffic, the monorail and station, the car parks, the rail link with its train, the tower, and palms.
   - Done.
5. **The inside.** High effort, and shared with the interior kit (Lane 7).
   - Done so far: a lit ceiling, and the shell reflecting the sky.
   - Next: polished stone floor, travelators, lifts and escalators from `building/vertical.ts`, more queue belts, and charging seats.

## The plan, and where things are

- **Sim (`packages/sim/src/flight/`).**
  - `airfield.ts`: every aircraft's visit and pose at a sim minute.
  - `path.ts`: taxi geometry.
  - `boards.ts`: board statuses.
  - The sim hook is small. It reads the existing timetable and assigns gates to the gate that has been free longest.
- **Content (`packages/content/src/flight/airfield.ts`).** Airframes, stands, taxi layout, runway, and the show's tuning numbers.
- **Client (`apps/client/src/world/airport/`).**
  - `aircraft/`: geometry, livery atlas and the instanced fleet.
  - `field/`: grass, apron, runway, paint and lights, on CC0 PBR surfaces.
  - `buildings/`: piers, landside and hall ceiling.
  - `apron/`: jet bridges and ground vehicles.
  - `landside/`: traffic.
  - `FlightBoards.tsx` and `flapBoard.ts`: the boards.
  - `AirportWorld.tsx`: mounts the rest. It is mounted in `FlatGame` and in the harness `airport.html`.
- **Loading.** The airport's own textures, about 2.4 MB, sit in `public/assets/airport/` and load only when the airport is drawn.

## Shots

Shots are in `docs/screens/airport/`, named `<view>-<size>.png`. The views are:

- hall
- security
- gate
- service (the apron with vehicles)
- boards
- overview (the exterior from above)

## Honest gaps

- Only the frame of the hall interior is lifted. The furniture is still Lane 1's.
- Vehicles and cars are built from boxes. They read at a distance but are plain up close.
- The ground crew are the raccoon crowd standing in hi-vis. They do not yet walk with the vehicles.
- The in-game camera looks down into the hall, so the aircraft are seen through the glass, not over the shoulder. The chase camera from Systems will change that.
