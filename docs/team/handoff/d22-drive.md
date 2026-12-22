# Handoff: lane `d22-drive` (driving, 22 December 2026)

The task: get into a car and drive it himself, then bikes, to 8 or better on the eight-line level (first glance, density, material, life, motion, interface, identity, uniform; the lowest line is the score). Rulings that stand: the courtesy car is free for everyone; bumps never hurt or cost; nobody on foot is ever driven through; on the server a driven car is a hold on its driver's seat with no new message.

**First strip taken 22 December, after the merge of 2d60da60.** Pictures in `docs/screens/drive-city/`; faults found are under "Seen on the first strip".

## Seen on the first strip

- The chase view never shows the driver: the roof covers him in every frame.
- For the first moment in the car there is no car: `HeroCar` draws nothing until its file and rig are ready, so he sits on air (`cabin-entering`).
- The climb in was not seen in any still: its clock (`seated`) takes the frame's whole time, so one long frame skips the beats.
- The needle on the cabin dial is painted at about 70 and never moves (`cabinTextures.ts`, `paintDials`). The panel and `driveNow()` are right.
- The right paw rests below the rim, not at two o'clock (`cabin-wheel`). Fingers are `d22-everyday`'s; reaching the rim is ours.
- Exhaust reads as one white ball beside the car, not a breath.

## The player's place while he drives

`transit/heardFrom.ts` puts the shell's motion ref on the car every frame: the ear, his footsteps, the pose other players are sent. Doors, stalls and story doorsteps are not offered or counted while he drives past them, and a story journey never steers the car. Other players still see him standing with no car: drawing a remote player's car waits for the server's `drive` hold.

## Measured: `LocalPlayer` ahead of the rig, walking in the flat

Clock stepped by hand (60 Hz, and a 16.7/16.7/33.3 ms pattern), read at the draw. Old order: drawn 27 to 29 mm behind the sim, 147 mm at worst. New order: 0.0 mm in all 341 frames. The new order stays.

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
- Frame order: `DriveSeat` runs at -2 and `LocalPlayer` at -1, because the rig (a child, so earlier) drew the driver a frame behind his own seat. Measured, see above.

## Not started

- A roommate as passenger. Design: he jogs up from 7 m back, front right door (`fr`), clips `car-enter`, `car-belt`, `car-seated`, `car-exit`, seat `seatRest('front')`, `CarBelt seat="front"`; pull away early and he stops and complains; on getting out he walks off and goes only once out of view.
- `tests/e2e/drive-city.spec.ts` has not been run since any of this. It should wait for `__drive.load` stage `ready` and assert the camera is behind the car.
- `drive.module.css` on the HUD tokens (`--hud-still`, `--hud-lift`; the bottom band is about 152 px).

## How to shoot

```sh
export DRIVE_DIST=/tmp/roomate-drive-dist
tools/stills/drive-build.sh          # frozen page, about 25 s; run again after code changes
pnpm --filter @roomate/client exec vite preview --config "$PWD/tools/stills/drive.vite.config.mjs" --port 22915 --strictPort &
flock -w 2400 /tmp/roomate-render.lock timeout -k 5 178 npx tsx tools/stills/drive-strip.ts \
  --url http://localhost:22915 --size 390x844 --pace 5 --limit 172 --out docs/screens/drive-city
```

Also `--kind bicycle|scooter|motorcycle`, `--hour 20` for the lamps, `--only seated,road`. Then 360x740, 844x390, 820x1180, 1180x820, 1440x900. Both scripts run from the branch. A whole drive does not fit one hold: use `--start x,z,facing --leg 1` for the junction onward, and `--lens x,y,z:x,y,z` for a still look into the cabin.

## Traps

- An early strip crashed for memory; on 22 December it ran with 4 GB free, ready after 50 s.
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

1. Fix the lowest line of the first strip. Fingers and grips belong to `d22-everyday` (one system for all hands): leave them.
2. The same strip for the bicycle and scooter, stopped and in a turn.
3. The e2e spec, then the passenger.
