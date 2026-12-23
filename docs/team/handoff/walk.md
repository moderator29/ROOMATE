# Handoff: the walk (`d22-walk`), 22 December 2026

To the bodies lane. Base merged in: `3b3db7284`. The coordinator took this branch up to `468027b62`; everything after that is new to the base. "Seen" means a picture was looked at; the rest is proved in node only.

## Done

| What                                                           | Where                                                  | Proof                                                                     |
| -------------------------------------------------------------- | ------------------------------------------------------ | ------------------------------------------------------------------------- |
| Steps up and down kerbs, hops them at a run                    | `scene/walk/ground.ts`, `walkRig.ts`                   | Seen live, `docs/screens/walk/kerb-live.jpg`; 8                           |
| Stands on the front steps of number 14 and the Deep End        | `world/road/frontSteps.ts`, in `marketRowGround`       | Tested; live reading 0.310 on the first step                              |
| Shadow discs 1.5 cm over their owner's own ground              | `world/life/Crowd.tsx`, `GroundShadow.tsx`             | Tested                                                                    |
| Shadow colour nearly black, so it never lightens a dark carpet | `GROUND_SHADOW` in `content/city/crowd.ts`             | Tested; **not seen**                                                      |
| Keeps the bin bag or mug in his paw while he walks             | `TAKEN_ALONG`, `sim/interact/hands.ts`, `HeldTool.tsx` | Seen live, `bag-to-the-loo-live.jpg`                                      |
| The bag is a tied sack that swings and sags on the floor       | `SackShape.tsx`, `TOOL_LOOK.sack`                      | Seen                                                                      |
| The Boss: belly on a spring, heavy heel, arms off his sides    | `GAIT_MANNER.boss`, `FUR_LIFE.belly`                   | Seen, `boss-side.jpg`; 8 from the side                                    |
| Put somewhere new, feet, lean and ground height let go at once | `scene/walk/placed.ts`                                 | Tested (jump, slow frame at a run, small correction, train); **not seen** |
| A foot is always down on slow frames                           | `GAIT_FEEL.lock.slowFrame`                             | Node, 2 to 60 frames a second; **not seen**                               |

## Open, with the next step for each

1. **The jump.** The rule is in. Next: put a raccoon at a new spot on the photo stage and through a door in play, and look at the legs.
2. **Shadow colour.** `#0b0e09` at 0.36 in place of `#46503f` at 0.46. Next: look at it on the mall's dark carpet and on snow, and tune `opacity` only.
3. **Two full paws.** Agreed with everyday: a tool id held in both paws, set after the life layer, switches the arm swing off. Their `handsFree` counts `held`, `inHand`, `grip` and `led`. `CharacterRig.tsx` changed on both branches: keep their `handsFree`, and keep `weigh` where it is now, before the turn is worked out. Next: when the tray lands, check nobody swings an arm through it.
4. **The tail.** `ede5042af` was wrong and is reverted; do not bring it back. It spread the swing along the fur, which stopped a torn wedge at the root but let one side of the tail turn more than the other, so the Boss's tail caved in like a bowl (75% of its volume kept at 0.8 radians before, 46% after). I judged it by edge stretch alone, before looking. In its place `tailRoom.ts` measures how far each tail can swing to each side and still keep 88% of its volume. Only the Boss, the Gym Bro, the Crypto Degen and the Nurse are limited, each on one side. **Not seen.** Next: `node_modules/.bin/tsx tools/dev/shoot-walk.ts <dev server> <out> boss 2.2 behind`, and look at frames 2, 3, 6 and 7, where the wedge was. If it shows, raise `FUR_LIFE.room.keeps`.
5. **Everyday's walk row** (`docs/screens/everyday/six-bodies.jpg`: a leg kicked right back, tails hanging under them). Mostly its bench, partly my rig. At about 15 frames a second and slower a held foot was carried back further than a leg reaches, so in up to a third of frames both feet were off the floor; at 30 and 60 it never happened. It is fixed in the rig. The low tails are, I think, the same hanging bodies, not a tail fault. Next: everyday reshoots the row on this branch.
6. **The bag against his leg.** His apron and foot showed through it. It now hangs out to his side (`outBy`, `outM`). **Not seen.** Next: `shoot-walk.ts <server> <out> server 2.2 side 360x420 held=bin-bag`.
7. **Two people passing on a kerb**, after the clash with bodies' step-aside: not looked at. `WalkStrip`'s `meet=` now sends the other one past on the far side, so the turned shoulder can be seen; not reshot.
8. **Number 14 with its rebuilt street.** The steps are read from `HERO_CORNER.entrance` and the layout. Next: run `kerb.test.ts` on the merged tree, then stand him at the door live. My last live run slid along the wall and the camera went into the planter (controls' lane).
9. **Shader count** has not been run since the belly. Budget 127, last 123. I added uniforms and no new shader family. Next: `tools/perf/shaders.ts --dist <dir> --build` under the render lock, then put `docs/perf/street-shaders.json` back.
10. **Walk to stand** onto `standClipFor(id)`, once motion's branch meets this one.
11. **Tower Quay's kerbs**: I found no walkable scene to check them in.
12. **Placeholders**: a thing put down early eases away and leaves nothing on the floor; roommates do not keep what they pick up, only the player does.

## For other lanes

- Life and drive read `marketRowGround()` and add no height of their own.
- `weigh`, `plant`, `drive` are called in that order every frame. `weigh` finds the jumps, so a caller that skips it brings the stretched leg back.

## Numbers

Node, on the real models, 60 frames a second: a planted foot slides at most 4.3 cm in all through a corner at a run (Shopkeeper), 3.3 cm on a start, 1.9 cm on a stop. No phone was measured.

## Tests

- Run on the final source: 212 test files chosen for this work, 1,915 passed, 2 failed. Both failures look for pictures under `docs/screens` and `docs/refs` that are in the commit but not in this sparse checkout.
- `pnpm typecheck` 0, eslint 0 on every file changed since `468027b62`.
- Not run: the full suite, the story and journey tests, end-to-end tests, screenshots at the six playing sizes (live runs were 390x844 only).
