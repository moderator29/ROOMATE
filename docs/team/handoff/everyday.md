# Everyday lane: handoff (22 December 2026)

Branch `d22-everyday`. It holds the base tip `ff6dd6d0f` (the walk). The coordinator has merged it up to `6306c6c9b`; everything after that is new. The bodies lane takes over.

Read first: `docs/team/held-grip.md` (how a thing says how it is held, and paws led live).

## Done

- **Hand-held things**, closed on by each body's own fingers: a bottle in five ways (plain, splutter, grand, nervy, greedy), a mug in two, a sandwich in two. The flat's interactions roll an outcome in `packages/sim/src/interact/handheld.ts`, called from `localGame.ts`.
- **The arm to the face**: elbow out, wrist straight, rim on the lips (`armReach.ts`).
- **Paws led with no clip** (`Motion.led`, `ledPaws.ts`): knife, spoon, pan, and an empty paw that steadies. The cooking game drives these. He leans from the hips, 16° at most, when work is past his reach.
- **Builds** (`evenly.ts`): the rig stretches each body by its build, which put paws 2 to 5 cm off. Arms are now solved without the stretch.
- **The Freeloader's three**: the inside of a sleeve is in shade (`shadeInside`, every body), the bottle's plastic has an edge (`edgedGlass`), and the label and level face the lens. Scored 8 by this lane; the coordinator has not scored it.
- **Armpits** eased at load (`armpitWeights.ts`): 36 ms a model on average, 16 to 51, in node on a busy machine.

Pictures: `docs/screens/everyday/`. `tools-in-paws.jpg`, `six-bodies.jpg` and the Freeloader's strip are from the present code. The Boss's and the Student's strips are older than the walk merge and the build fix.

## Not done, and the next step for each

1. **Two paws, tray first.** Nothing is built; this is the plan.
   - The thing leads and both paws follow it: work out its place from his body, then give `LedPaws` one `LedPaw` for each paw with the same `at` and `turn`. Draw the shape once, not from either paw.
   - Inputs: width, height, depth, weight. A tray is taken palms up under the rims, a box palms flat on its sides.
   - Its place: in front of the belly at that height, 2 cm clear, at the height where the wrists are straightest. Search once for each body, as `easiest()` does. Big bellies (Boss, Landlord) reach only the near end of the sides.
   - Turn it by his heading only, never by his lean, and it stays level.
   - Asked for: level within 3° while he walks, nothing sliding, clear of the belly on all 20, and a put-down on a table (0.56) for the food court. The walk lane sets `motion.inHand` and stops the arm swing when both paws are full.
   - Then the shop's goods: `goodsHeld.ts` on `origin/d22-goods`. 151 of 308 need two paws. Grips are proven only for a radius of 0.038 to 0.040 and a pinch up to 0.045; widen by test, and go to two paws where one cannot close.
2. **Step stool.** Nothing is built. When a worktop is above his easy reach he hooks a stool out with a foot, hops up and works from there; standing height is the worktop less his easy reach. Easy reach is `at('sip-mug', 0).spots.right.y - 0.15` in the test kit. Figures quoted before `6306c6c9b` (0.41 to 0.60) were taken without the build, so measure again. games2 has a hop-up stand-in to replace. The bench's worktop should stand at 0.60.
3. **The Boss's knife.** His work goes 5 cm nearer than everybody's, and still falls up to 6 mm short with his chest held 8° back. On the bench his steadying fingertips looked about 1 cm off the carrot. Check it with games2's real food, not the bench's box. `ledPaws.test.ts` has the places.
4. **Empty paws, the wheel and the bars.** Finger joints are the one system for every hand. Still to do: the easy hand at all times without fighting a gesture, wheel and handlebar holds for the driving lane, the cost of `jointPaws` and of the six extra bones, and a test that an unclosed paw moves no skin by more than 1 mm.
5. **Not started**: washing up, shower and bath, phone, laptop and TV, picking up and putting down.
6. **Multiplayer.** No use of the everyday outcomes was found in `apps/server`; `localGame.ts` rolls them. The action contract wants the server to settle each once, at the end of the hold.

## A new tool, in five lines

1. Sizes in `TOOL_SIZES` and an id in `TOOL_IDS` (`packages/content/src/handheld/tools.ts`).
2. An entry in `HELD_TOOLS`: `grip` (`under(height, slant)` for a handle beneath the palm, `stirring(height)` for a stick in the fist), `solid` for the fingers, `work` for the point that is led.
3. Its shape in `toolShapes.ts`: +y from the butt to the working end, +z the side that goes down.
4. A place and a heading for it in `ledPaws.test.ts`, on all 20 bodies: short under 3 mm, and a limit on the wrist.
5. A look from the front: add it to `Lineup.tsx` and run `everyday-line.spec.ts`.

## Tests

- After the last code change: 447 passed (handheld, fur, plastic, shader foundation, guards). `tsc --build` and eslint clean on the changed files.
- At `6306c6c9b`: 1362 passed (all of client scene, perf, handheld content, guards), and `pnpm typecheck` exit 0.
- **Not run**: `pnpm typecheck` from zero since `6306c6c9b`, the whole suite, the whole lint, any size but 390x844 for the strips, a real flat or home, any phone.
- **Not seen moving**: the led tools. Stills only.

## Watch out

- The merge commit `e460f50bf` says armpits are eased "in a tenth of the time". It is about a fifth: 164 ms before, 36 after.
- `pawFit.test.ts` asks fingers to come in by 0.5 mm, where it asked for 2: on real builds the Shopkeeper's manage 0.8 and the Freeloader's 1.6.
- Evening the skin round the elbow was tried for the Freeloader's hem. It changed nothing that could be seen, so it was dropped.
- On the bench the walk looks airborne at 2.2 m/s with very slow frames. That may be the bench and not the walk.
- Shared files this lane changed: `CharacterRig.tsx`, `tailWeights.ts`, `furLife.ts`, `props/materials.ts`, `motion.ts`, `characterLod.ts`, `SkinnedGarment.tsx`, `wearSockets.ts`, `localGame.ts`, `motionLife.ts`, `actingFeel.ts`, `authorClips.ts`, `faceDriver.ts`, `expressions.ts`, `posedBody.testkit.ts`, `seatBody.ts`, `city/conversation.ts`.
