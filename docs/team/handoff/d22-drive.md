# Handoff: lane `d22-drive` (driving, 22 December 2026)

The task: get into a car and drive it himself, then bikes, to 8 or better on the eight-line level (first glance, density, material, life, motion, interface, identity, uniform; the lowest line is the score). Rulings that stand: the courtesy car is free for everyone; bumps never hurt or cost; nobody on foot is ever driven through; on the server a driven car is a hold on its driver's seat with no new message.

**No score exists yet.** Nobody has looked at one new picture of this work.

## Proven by unit tests

- Pull, brake and turn per kind (`VEHICLE_HANDLING`); the drive cut into 1/30 s steps so slow phones do not drive in slow motion.
- People on foot: `stepPastPeople` stops short or goes past; the horn makes them hop aside with a line (`life/nudge.ts`).
- The chase bearing comes round behind the car (`streetBearing`).
- `transit/driveNav.ts` for the map lane: `driveNow()` (position, heading, speed, road; one reused record, read it in the frame loop), `useParkedVehicles()`, `parkedOf()`, `roadAt()`. Streets have ids, no names.
- Springs (`stepSprings`, `kickSprings`, `roadShiver` in the sim), steering-wheel grip points (`hero/wheelGrip.ts`), exhaust and spray arithmetic (`transit/driveAir.ts`).

## Written, never seen on a screen

- Body on springs, paws on the rim, exhaust in the cold, spray and lamp light on the road (`DriveAir.tsx`), the view that sits back and widens with speed, the four get-in gags (`getInGag.ts`, the first is the horn).

## WIP (last commit), never seen on a screen

Before this commit `tsc --build` printed no errors and 104 test files (1,108 tests) passed: content transit and vehicle, client transit, vehicles, scene, `driving.test.ts`, guards. ESLint, the full suite and the e2e spec were not run. The two build scripts came after the typecheck.

- Two wheels: `transit/riderPose.ts` (paws on grips, feet on pegs or pedals, left foot down at a stop, all leaning together), `vehicles/PlayerBike.tsx` (the player's bicycle is now the street's city bike, cranks turning), scooter and motorcycle drawn at `CYCLING.scale`. Their sim footprints are still full size.
- `transit/driverSeat.ts`: the hold on the driver's seat. Until something is bound it says yes to everybody. After merging `t22-backend`, one line where the hold client is made: `bindDriverSeat(seatFromHolds(holds))`. The server's `drive` verb and that car's own top speed in the pose check are the backend's to add.
- `state/driving.ts`: where a car was left is kept on the device (`roomate.leftCars.v1`); the courtesy car goes home the next day (`stillThere`).
- Frame order: `DriveSeat` runs at -2 and `LocalPlayer` at -1, because the rig (a child, so earlier) drew the driver a frame behind his own seat. Found by reading, not measured. It touches `LocalPlayer` in every scene: walk once in the flat to check.

## Not started

- A roommate as passenger. Design: he jogs up from 7 m back, front right door (`fr`), clips `car-enter`, `car-belt`, `car-seated`, `car-exit`, seat `seatRest('front')`, `CarBelt seat="front"`; pull away early and he stops and complains; on getting out he walks off and goes only once out of view.
- `tests/e2e/drive-city.spec.ts` has not been run since any of this. It should wait for `__drive.load` stage `ready` and assert the camera is behind the car.
- `drive.module.css` on the HUD tokens (`--hud-still`, `--hud-lift`; the bottom band is about 152 px).

## How to shoot

```sh
export DRIVE_DIST=/tmp/roomate-drive-dist
tools/stills/drive-build.sh          # frozen page, about 25 s; run again after code changes
pnpm --filter @roomate/client exec vite preview --config "$PWD/tools/stills/drive.vite.config.ts" --port 22915 --strictPort &
flock -w 2400 /tmp/roomate-render.lock timeout -k 5 178 npx tsx tools/stills/drive-strip.ts \
  --url http://localhost:22915 --size 390x844 --pace 5 --limit 172 --out docs/screens/drive-city
```

Also `--kind bicycle|scooter|motorcycle`, `--hour 20` for the lamps, `--only seated,road`. Then 360x740, 844x390, 820x1180, 1180x820, 1440x900. The two scripts were copied into the branch with their paths made relative and have not been run from there.

## Traps

- The only strip taken here reached `ready` after 91 s and then the page crashed on its first picture; the kernel log shows Chrome killed for memory around then. No picture came of it.
- `window.__drive` exists only in a development-mode build with `?debug=1`. There is no `window.__trip`.
- Port 22915 is also this worktree's Playwright port: stop the preview before running the spec.
- `drivenRef.roll` is positive to the left. The hero car's own `roll` is the other sign.
- The chase distance multiplies the street's arm: look again when `t22-controls`' subject framing is merged.
- Vitest here needed `--testTimeout=60000`.

## Other lanes' files touched

- Controls: `scene/CameraRig.tsx`, `cameraFraming.ts`, `cameraView.ts`. On foot the bearing also stays stale whenever the view is fully open; left alone, theirs to decide.
- Movement and bodies: `scene/LocalPlayer.tsx`, `CharacterRig.tsx`, `motion.ts` (`feet`, `tilt`).
- City: `world/life/CityLife.tsx`, `nudge.ts`.

## Placeholders

The bump is the car-door sound, low and slow. Cars other than the hero hatchback have no door beats and no paws on a wheel.

## Next three steps

1. ESLint on the changed files, then the strip at 390x844; look, score, fix the lowest line. Look first at the paws on the rim, the horn line and the driver staying in his seat at speed.
2. The same strip for the bicycle and scooter, stopped and in a turn.
3. The e2e spec, then the passenger.
