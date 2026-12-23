# Handoff: games2 (cooking, then chores)

Written 22 December 2026. Branch `t23-games2`, on base `3b3db7284` with the games kit at `d79214ea4`. The full notes are in `docs/team/t23/games2.md`. **Next job: the everyday grip.** Cooking is scored 7 and does not merge before it.

## Done

| What                                                                      | Commit                                                 |
| ------------------------------------------------------------------------- | ------------------------------------------------------ |
| The hunger bug (on the base already)                                      | `6df988cb1`                                            |
| Why a flat scene cut into a chore: a patch for the controls and HUD lanes | `5892de3e7`, `docs/team/t23/patches/scene-waits.patch` |
| Cooking on the games kit                                                  | `4adf1a300`                                            |
| Eight whole vegetables, near and far, for goods                           | `4c69fbe21`                                            |
| He chops what he bought; pieces brown end by end                          | `b934e72f6` and before                                 |
| Days played, last form                                                    | `f85acf1da`                                            |
| Thin smoke, the plate shot, 41 foods, the spec in two                     | the last commit on this branch                         |

**Money.** The client never calls `keep_streak_day` and never reads the old streak table; `apps/client/src/state/dailyStreak.test.ts` holds it to that. With accounts in the build nobody sees a count or a card until the server's answer has one. It goes in at one place, `serverSays()` in `state/dailyStreak.ts`.

## The two faults the lead saw: fixed, and looked at

- **Smoke.** It was a grey smear over his chest. It is a thin thread now (`Wisps.ts`), off pieces that are catching in the pan. On the plate only a burnt dinner has it, and it clears in about five seconds.
- **Framing.** Upright, the plate is shot from further off (`plateTall` in `CookingScene.tsx`). Whole head, plate and card are in view at 390x844, 360x740 and 820x1180, seen with the Night Nurse and the Influencer. The Boss, the biggest head, has **not** been looked at since.

Pictures: `docs/screens/t23-games2/cooking-two-more-cooks.jpg`, `cooking-foods.jpg`, `cooking-strip-390x844.jpg` (the strip is from before these two fixes).

## Next step: the grip (everyday, `6306c6c9b`)

Read `docs/team/held-grip.md`, "Led live, with no clip", at that commit. Merge only when the lead sends the base hash. Nobody has seen the real tools moving in a browser: look at that first, on The Boss, the Night Nurse and one average body (`influencer`), and send faults to the everyday lane.

Today the knife points straight ahead from his paw, and that is what has to change. `Motion.led`, set every frame, takes the place of `me.grip` in `Cast.tsx` and of the whole of `toolAtPaw.ts`; `cookHands.ts` must then give the tool's **working point**, not the wrist. Do not use `fisted`.

Measured from the front of his belly, x to his left, z ahead of him:

| Paw          | Working point              | Points                                                                  |
| ------------ | -------------------------- | ----------------------------------------------------------------------- |
| Knife, right | 0.06 to his right, 0.07 on | across him to his left, 17 degrees ahead                                |
| Steady, left | 0.03 to his left, 0.08 on  | ahead, 35 degrees to his right                                          |
| Spoon, right | 0.07 to his right, 0.09 on | down, a little ahead and left                                           |
| Pan, left    | 0.05 to his right, 0.13 on | across to his right, 30 degrees ahead and 4 cm further on for slim ones |

**The board.** The knife runs across him, so the food can no longer come from the side: it has to come towards or away from him, under the blade. Turn `KITCHEN.board` a quarter, and feed along z. The feed is one function, `onBoard` in `Food.tsx`; `cutShapes.ts` builds every slice along x with its front at +x, so turn the pieces, do not rebuild them. The feeder's pusher (`Cast.tsx`, `Feeder`) moves with it. His left paw is free while he chops: it steadies the food, fingers tucked, which is also the "paw" joke in the rules.

**Both paws have two jobs.** The table gives knife and spoon both to the right paw. Today the spoon is in the left. Either ask everyday for a left-handed spoon, or let him put the knife down to stir. The rules (`packages/sim/src/games/cooking.ts`) let a player stir while food passes the knife, so the change must be quick.

**The pan.** Its handle rises 20 degrees when the pan lies flat. He only lifts it at the end (`panTip` in `frame.ts`). Today it is lifted by nobody: that is the left paw's job with the pan row above. The Nurse's wrist bends 38 degrees with the pan turned 30 degrees ahead, 80 without.

**Each body.** The Boss needs knife and spoon 5 cm nearer: put that in the reach rule (`cookStance`, sim, from `COOK_BODIES`), never as a case for one raccoon. Everyday's rig leans from the hips up to 16 degrees by itself, and `cookStance` already leans him 0.1 radians, so take ours out or they add up. Targets: wrist under 70 degrees for knife and steadying paw, under 40 for the spoon. `cookStance.test.ts` runs all 20 bodies at 0.60, 0.75 and 0.94 m; add `LedPaws.report(paw)` to it.

## The kitchen-cooker spec

`tests/e2e/kitchen-cooker.spec.ts` was one long test, cut off twice by the 170 second render limit. It is two now: the wheel to the cupboards, and a pot cooked over the flat. It skipped the phone upright because that size once showed a card asking to be turned; the card is gone, so the skip is gone, here and in `flow-sound.spec.ts`.

**Neither half has passed yet.** Run once each on the phone upright, both ran out of time on this machine's software renderer:

- The first took its picture of the cupboards over the flat, then ran out while shopping. The shopping is taken out of it now (`flow-sound.spec.ts` covers it). Not run since.
- The second walked to the cooker from the running flat and got the cooking game open, then ran out taking the picture. Give it a longer turn, or drop the picture:

  E2E_BASE_URL=http://localhost:26239 npx playwright test kitchen-cooker.spec.ts -g "pot is cooked" --project=phone-upright --workers=1

So the game **does** open from the running flat, but **nobody has looked at it there**, nor seen the flat handed back afterwards.

## The 41 foods

All 41 have been seen on the contact sheet, whole load, slices, golden and black. **Seen in the game itself:** potato, sweet pepper, spring onion, carrot, mushroom, onion, sweet potato, banana. **The other 33 nobody has seen in the pan.** Only 11 have a true whole model; the rest show whole only as the load on the board.

Not clear at a glance on the sheet:

- Leafy greens and bunch of herbs: the same ruffled roll. Herbs do not look like herbs.
- Okra and green beans: near twins. Yam and cassava: near twins.
- Cabbage and lettuce: like limes until they are cut.
- Half a watermelon: the right stripes, the size of a plum.
- Mango and pumpkin wedge: an orange lump each.

Looks are one row each in `packages/content/src/games/cookCuts.ts`; shapes are in `cutShapes.ts`, skins and faces in `cutLook.ts`.

## Known faults

- The Influencer's eyebrows are drawn on the front of the hat, in and out of cooking's light. Not ours: the face or wear lane.
- Every sound is borrowed: a crate for the knife, a griddle for the pan.
- Nobody has played it with a thumb.
- `pnpm perf:shaders` has not been run with cooking's two new shaders (`cutLook.ts`, `Wisps.ts`). In the scene itself 40 to 44 programs were counted.

## Measured

At 390x844 with 15 pieces in the pan: 92 to 104 draw calls, 131,000 to 143,000 triangles. Software renderer only: no frame rate is claimed.

On the last commit: whole-repo typecheck and lint of the touched folders pass; 2,251 unit tests pass and 2 fail, `ledger` and `riverside-layout`, which want pictures this sparse checkout leaves out. The two new pictures were taken just before one line of copy changed ("It fills a belly just the same", since not every cook is a him).

## How to run and film it

- `cd apps/client && npx vite --port 26239 --strictPort --bypass-lock`
- The game: `/?larder=cooker#larder`, shopping in, Cook, a recipe. `&worktop=0.6` for a new kitchen, `&gamepace=2` for pictures.
- The foods: `/?cuts`, or `/?cuts=carrot-bunch,white-onion&across=2`.
- To film it by script, `window.gameHandle` (dev only) has `run.state`, `playing` and `hand` (`x`, `y`, `taps`, `acts`): set `hand` each frame, set `playing` false to hold a frame.

## Not started

- **Chores from the wheel**, first one the washing up. The idea: drag to scrub, three plates, about ten seconds. The payment is `finishAction` in `apps/client/src/game/localGame.ts`, through `applyInteractionToHousehold`. The game must end by calling that and nothing else, with a test that the best and the worst run pay the same. Walking out leaves the ring to run on, as today.
- **A night out**: in Lampside, agreed with areas first. `drink()` in `world/nightlife/tickets/nightOutStore.ts` changes needs that a live flat overwrites; the hunger fix (`screens/larder/feltInFlat.ts`) shows the way.
- **Events, mileposts, collections**: settled by the server, no loss for being away, nothing sold.

## Who waits for whom

- We wait for: everyday's grip on the base; the backend's `useDaysPlayed()` and `usePays('days-played')`.
- Goods waits for the eight models in `PRODUCE_PROPS` to reach the base. Leave their makers in place: cooking shows them on the worktop.
- HUD has our words for the day chip: a calendar leaf, a number, a mark when today counts.
