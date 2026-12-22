# Handoff: games

22 December. Branch `t23-games`. The full record is `docs/team/t23/games.md`; this page is enough to go on.

## Done

- **The hall porter's shift**, a game of three vans and about fifty seconds, waiting to be merged. **Fun: not yet tried by a person.**
- **The games kit** (`apps/client/src/games/kit`, `packages/{sim,content}/src/games`), which `games2`'s cooking runs on. How to use it: §8 of the lane page.
- **Work shifts that are played** pay the listed wage and experience however they went (`played: true`).
- Six activities that were copies or places are gone; nine rows are left (§9).

Main commits: 28cc34a0c the kit, ec122f062 the tuning, e4e59086c the six, d79214ea4 feet, slip, card states and cost. After it: his paws on a stool, and the drawn raccoon gone from behind a portrait (`RaccoonMark.tsx`, used by every portrait).

## Measured

On the commit that brings this page, or the one before it where said: 73 draw calls and 193,000 triangles upright, 114 and 267,000 sideways; feet slide 0.0002 cm a step (43 before); a paw is always on the load (never before). The three scripted thumbs are in §11. No frame rate: no device. Checks: see the last section.

## Known faults

- Nobody has played it or watched it at speed on a phone.
- Short-armed raccoons (the Cook) hold the stool with one paw most of the time. The other reaches and falls 3 cm short on average.
- 38 shader programs in his canvas, 31 earlier. Not traced. `pnpm perf:shaders` was not run.
- Coming back from a game over a live flat, the first two frames took up to two and a half times the usual one in software. Look at it on a phone.

## When `t22-backend` lands

1. `playedPayNow` (`apps/client/src/screens/work/playedPay.ts`) must answer from `useWorkPay('shift')` and `useWorkLeft()`. Its second number is `practice.shifts`. Today it always says `paid`.
2. `finishShift` must go on passing `played: true` to `payForShift`, or the wage hangs on the score again. Their version of it does not have that line. `playedShift.test.ts` fails if it is lost.
3. Their slip can be `waiting` or `refused`. `PlayedSlip.tsx` must show `work.paid.waiting` or `work.paid.refused` in place of the wage, and strike the pay sound only when `done.pay` is `paid`. Today it does neither, because the wage has always arrived.
4. `shiftSeed` is for the dice. Their `runId` is the payment's.

## Next: a bathtub on skates, on The Green

Not started. The idea is §10 of the lane page: two laps on the ice, one thumb (`slide`) leans the tub, the nose turns before the tub does, and every duck touched climbs in and makes it heavier. Fewest ducks wins, then time. It pays nothing. The hole never ends a run; he floats and the queue objects.

The `areas` lane built the course, `GREEN_RINK` in `packages/content/src/districts/kit/greenRink.ts` on `t23-areas`:

- `lane`: 128 points `{ x, z, width }`, closed, in skating order, 148 m, 5 m wide, 5.6 m by the hole. It starts and ends 5 m off the jetty.
- `hole`: a circle, radius 2 m; the lane's edge is about 1.6 m from the water. The turn beside it is the tightest, about 3.4 m: a heavy tub should slide wide there.
- `islet`: a circle, radius 6.4 m. `boxes`: deck and jetty. `boarding`: four places with facings. `ice`: -0.32, where the blades stand.
- The bridge has about 1.4 m of air at the lane's edges and 1.7 m in the middle, by arithmetic; nobody has driven through. Racing tubs leave their sails off. The long straight is the left bank and the bridge, 35 m.
- They draw the tubs from `{ x, z, facing, lean, speed, riders, ducks }`, at most four, and the ducks from `{ x, z, facing, doing }`, and tie up the skating tubs while a game runs. Take the count of queuing ducks from their data.

First step: rules in `packages/sim/src/games/tub.ts` on the kit's `GameRules`, with the scripted thumbs of `thumbs.testkit.ts`; then one view, shown to the lead alone before the rest. With friends, who holds which duck must be settled in the room, by `backend`.

After it: one cabinet at Tilt Hall, penalties, bowling, the gym, basketball; and the crate sorter, the other shifts and the bins.

## Run it and film it

`cd apps/client && pnpm exec vite --port <port>`, then `/?work=hall-porter&clock=1:6:0#work` with a resident card and a work permit in the Jar (`tests/e2e/laneM-seed.ts` seeds them). `?gamepace=6` runs the rules faster.

For frames at a true time step in the software renderer: in the page, `window.gameRoot` is the canvas's state and `window.gameHandle` the run and the hand. Call `gameRoot.setFrameloop('never')`, set `gameHandle.hand.x` (-1 to 1), then `gameRoot.advance(seconds)` a thirtieth at a time and take a picture after each.

Browser spec: `tests/e2e/porter.spec.ts`, project `phone-upright`.

## Who waits

- `games2`: a tablet held upright now has a clear card at the foot; it has not been checked with their plate.
- `areas`: nothing. They are not to wait for the tub.

## Checks

On the tree of the commit that brings this page, which holds the base at 3b3db7284: typecheck, lint and a production build are clean. Unit suite: 7,863 pass, 3 fail (`ledger`, `riverside-layout`, `reviewCamera`), all three looking for pictures this sparse checkout does not have. The four porter specs pass, and the portrait one fails on the code before it. The other work specs last ran just before the card states went in. Not run: a real phone, `pnpm perf:shaders`.
