# Handoff: lane `d22-drive` (driving, 22 December 2026)

Get into a car and drive it himself, then bikes, to 8 or better on the eight lines of `docs/design/THE-LEVEL.md`. The lane was wound down before its strip was complete, so **the eight scores were never given**. The last score anybody gave was the coordinator's 5 for the turn, on the build before the corner fix.

Pictures: `docs/screens/d22-drive/` (this day's strip, plain names) and `docs/screens/drive-city/` (earlier, and the framing pair).

## Rulings that stand

- The courtesy car is free. Bumps never hurt or cost. Nobody on foot is ever driven through. A driven car is a hold on its driver's seat, with no new network message.
- The courtesy car, and only that one, has an open roof: a real hole, an edge, the panel slid back, his two **ears** through it and the brow under the edge. If the ears and the arm on the sill cannot both be had, the arm wins.
- Whole head out of the window is not the default. It is kept for the Freeloader and the bikes (numbers below).
- In the chase view the lens may not enter his own car, a building or another vehicle. The courtesy car's top speed stays 44 km/h.
- Do not merge `t22-controls` or `d21-frame` into this branch.

## What is done, by commit

| Commit          | What                                                                                                                           | Checked on it                                                                                                                                                                         |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `4b5764a6`      | merge, driver on his seat, drawn on the simulated spot                                                                         | whole suite 7,658 passed; typecheck, lint                                                                                                                                             |
| `e52a6b0d2`     | `sky` required on every fleet (one commit on `3b3db7284`)                                                                      | typecheck, lint; 494 of 495 (the ledger guard failed for want of a folder in a sparse checkout)                                                                                       |
| `8e19717a3`     | nobody stops on a zebra he cannot leave; the bay ahead stays clear when he gets in                                             | new tests pass, and fail on the old code (37 s on the stripes)                                                                                                                        |
| `1cafc0507`     | `e52a6b0d2` merged in                                                                                                          | typecheck                                                                                                                                                                             |
| `c39c985ed`     | side view when standing, sunroof, cyclists wait at the open door, snow on cars, thinner exhaust, districts' `fc2f7aec8` merged | typecheck; 346 of 346 in vehicle, winter, transit, vehicles                                                                                                                           |
| the last commit | easing down in corners, more lean, lens against vehicles, room behind a driven car, contacts logged                            | typecheck, and lint of the files changed today; 365 of 365 in transit (sim, content, client), client vehicles and the nudge test. NOT run: whole suite, whole lint, e2e, perf:shaders |

**Seen on a screen:** sitting in, pulling away, 30, 44, braking, 60-odd degrees of a turn, climbing in and out, standing with ears and arm out. **Written and never seen:** everything in the last commit, the snow on cars, a cyclist at the door, the night view, the sunroof from the front, the side and above.

## Measured

- Car, `driveNow()` and panel agree in every picture taken: 0, 19.7/20, 30.2/30, 42.3/42, 44.
- 0 to 44 km/h in about 3.4 s. Bay to 44 across the zebra and the crossing once, never held.
- Full-lock radius of the hatchback: 8.9 m at 44, 4.9 at 35, 3.3 at 25, 2.8 at 20 km/h. The carriageway is 13.2 m.
- Corner, thumb hard over on the screen, from 40 km/h, no brake, 24 approaches in Market Row, left and right, four moments of putting the thumb over: **old code, all 24 approaches fail, 144 of 192 runs** touch a kerb or bump. New code with the first numbers, none. With the numbers now in (`DRIVING.corner`: eases at 5 m/s², the brake is 7.5, down to 26 km/h) it fits up to 3 m late; at 4.5 m late the right turn touches the kerb. This was a script beside the test, not the test itself.
- Zebra, old build: pass 1 held 1.0 s by people and over in 5.4 s; pass 2 never away in 39 s, see below.
- Traffic at 08:00 in the sim, four to ten minutes: **about 78 of 108 vehicles stand still at any moment with no player at all**. The zebra rule does not cause it (75.8 to 77.9 with it, 75.8 to 76.2 without). A driven car in the lane with 6 m of room behind it, or none, makes no difference (80.4 and 80.4; 78.3 and 78.4). Nobody has looked into why so many stand; it is most likely too many vehicles for that hour's roads.
- Cost: 203 to 218 calls when this lane began, 212 to 271 in the pictures of today. Not worked on.

## Not done, and the next step for each

1. **The turn, again.** `--part turn`. First change the tool: `push()` points the stick at a fixed way in the _world_; hold it hard left on the _screen_ instead (a touch at `centre.x - reach`). `window.__drive.bumps` now lists every contact with what, where and km/h: print it, and print why the run ended. No picture so far proves a 90 degree corner.
2. **The corner test on the old code, as a test.** `cornering.test.ts`: set `DRIVING.corner` to `mps: 999, yawMostRadPerS: 99` and see it fail.
3. **The stop.** `--part city` in a hold of its own. Three attempts ran out of time before he pulled away; ignore every "stopped from 0 km/h in 0.0 m" in old logs.
4. **The van.** A film from session D (`docs/screens/t23-lead/drive-turn-film-390x844.jpg` on `origin/t23-lead`, commit 4c6f8def1, shot on `1cafc0507`) shows the lens passing through a van behind him. The cure is in `chase.ts` (`openBehind`, `clearOfOthers`) with a test: pulling out from between two vans with a third passing, never inside one and no step of the lens over 0.75 m in a 1/30 s frame. The test found the bob on its first run (a metre up in two frames) and the rise is now eased. It has not been run on the old code. To check in pictures: the lens does not bob when a car passes beside him; the car is still visible between two vans; a car left at the kerb holds nobody up.
5. **Zebra from his own bay.** `--part held` now starts at the kerb. The 39 s case: the tool had put him down in the running lane, perhaps on top of a vehicle. Find out; if a player can get stuck like that by himself it is a fault.
6. **Getting out** on the newest build, with the joint to the walk after it (no slide, no pop).
7. **Sunroof height.** `DRIVER_LIFE.roof.liftM` is 0.34. In `standing-sunroof-ears-and-arm` both ears and the paw read at phone size. `--part roof` walks the view round him: look for a gap under him, legs in the dash, ears cutting the edge.
8. **Night:** `--part view,road --only road-30 --hour 20 --tag night-`. The roof may not leak light; the headlamp cone was a grey block over the bonnet in the map lane's pictures.
9. **The eight scores.**
10. **Reduced motion for the lean** is written (`calm` in `DriveSeat.tsx`), without a test.
11. **Cost under 150 calls:** not started. Ask places for the crowd and districts for shop fronts.
12. **Car snow** treats every parked car as snowed on for ever and every moving one as bare (`carSnow.ts`); nothing yet times it with `snowOnCar`'s seconds. A showroom would need `underCover`.
13. **Small and unexplained:** the pale film over the road in frame 15 of that film; the van's own driver, very bright from behind.
14. **Then:** handling of other hatchbacks (they lean out of the window), the bikes' strip, `tests/e2e/drive-city.spec.ts` (not run since any of this), the roommate as passenger, binding `driverSeat.ts` to the server's holds (`claim()` null means no room; a `no-answer` gets its own line), `useSignalClock` in `StreetScene` when the map lane's branch is on the base, and `pnpm perf:shaders`.

## For controls

- Lens in the chase view, upright: 8.2 m back, 1.9 m up, 10.3 degrees down, 70 degrees of view. Wide: 6.4, 1.8, 8, 55. No sideways offset. Flat out: 14% further back and 6 degrees wider. Hold these until the turn is seen.
- Standing or crawling it comes 16 degrees round to his side, gone by 18 km/h; in a corner it comes round in 620 ms. The stick is read as if it were square behind.
- Agreed terms, all in `chase.ts` with tests: our slot is after `camera.lookAt`; 700 ms blend both ways with position, aim and view together; his own look round eases home in 1.5 s once moving and stays when still; walls and cars hold; nothing moves while the door is shut or the game paused; reduced motion cuts and drops the speed effects; a turned phone is eased. The next drag must start from what was drawn (`round`).
- `driveNav.ts` gained `onDrive(tell)`: called in the frame the car moved, for a read-out that must not lag.

## Head out of the window, for the Freeloader and the bikes

Never built or seen. In `DRIVER_LIFE`, three to try with `sill: [1.08, 1.1, 0.25]`: `outM 0.3, outRad 0.5`; `outM 0.34, outRad 0.65`; `outM 0.2, outRad 0.65`. What a bought hatchback has now is `0.24 / 0.28`: shoulder and arm out, face hidden by the roof.

## Build, serve, shoot

```sh
/home/user/lanes/heavy.sh env DRIVE_DIST=/tmp/roomate-drive-dist bash tools/stills/drive-build.sh
cd apps/client && DRIVE_DIST=/tmp/roomate-drive-dist pnpm exec vite preview \
  --config "$PWD/../../tools/stills/drive.vite.config.mjs" --port 22915 --strictPort &
flock -w 5400 /tmp/roomate-render.lock timeout -k 5 178 npx tsx tools/stills/drive-strip.ts \
  --url http://localhost:22915 --limit 172 --step 100 --out docs/screens/d22-drive --part turn
```

Parts: `climb`, `out`, `road` (`--only road-30|road-top`), `turn`, `city` (pull away, 20 m, stop), `held` (the zebra), `look` (`--tune`, a list of numbers to try), `roof`, `view`. Several with commas share one page load. Also `--hour`, `--kind`, `--who`, `--tag`, `--size`, `--profile`.

The tool steps the page one exact frame at a time, waits between, and draws only the frames it photographs: about 5 s a picture instead of 15. Every frame is still simulated. Judge easing only at `--step 100` or finer.

## Traps

- The page needs 85 to 110 s of a 178 s hold just to load. Give each hold one or two parts.
- `pgrep -f script.sh` also matches the subshell that started a preview, so a script waiting for it never ends. Look for your own process before saying it waits for the lock.
- `streetCars` clears the bays round his places in the row, never round the cars still standing: otherwise a van reappears on his nose as he sits down.
- `traffic` reads `walkersRef`: on foot the player's spot, at the wheel the car's flanks. It is emptied when he gets out.
- Tools run by `tsx` read `packages/content/dist`: build it after changing a number.
- A `page.evaluate` of a function with a named inner function fails with `__name is not defined`.
- Port 22915 is this worktree's Playwright port too.

## Other lanes' files touched

`scene/CameraRig.tsx`, `cameraView.ts`, `cameraFraming.ts`, `LocalPlayer.tsx`, `CharacterRig.tsx`; `world/StreetScene.tsx`; `world/life/nudge.ts`, `CityLife.tsx`; `presence/vehicleFootprints.ts` (boxes now carry `topM`); `packages/sim/src/transit/traffic.ts`, `yield.ts`; `packages/content/src/city/crowd.ts` (`HOP_ASIDE`).

## Worktrees

`/home/user/lanes/drive-cam` holds a throwaway merge of controls' `770cd1c36` with probes, committed as `9bf765fbf` on the local branch `d22-drive-cam-throwaway`, **not pushed**: it contains `t22-controls`, which may not come into this branch. `chase.ts` replaced it. `/home/user/lanes/drive-sky` is clean at `e52a6b0d2`.
