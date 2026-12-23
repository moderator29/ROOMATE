# Handoff: controls lane (camera, first minute, scene waits)

Branch `t22-controls`, 22 December 2026. It lands **after** motion and the HUD (`d21-upright`), which are pushed together. Nothing here has been merged with `ff6dd6d0f` or later: the last base inside is `2a251fca1`.

Longer reading: `docs/team/controls-report.md`, `docs/team/camera-contract.md`, `docs/DECISIONS.md` (last entries).

## Do this first

1. Wait for the hash that holds motion **and** the HUD. Merge that base into `t22-controls`. Do not rebase or force.
2. Conflicts to expect: `scene/CharacterRig.tsx`, `dev/DevRoutes.tsx`, `world/life/Crowd.tsx`. Walking side: theirs. Camera side: this branch. The files where motion holds an older copy of the camera work are listed in `docs/team/MOTION-MERGE-22DEC.md` on `t22-lead`; this branch wins there except the ones marked "both".
3. Then run all the browser proof once, on that tree (list below), and the full reversal with the real planted turn.
4. Then the near-lens clearing (`near-lens-wip.patch` beside this file).

Things to join up in that merge:

- **One answer to "can he see the room".** `roomInSight()` in `perf/worldLoad.ts`. The HUD's `MoveCard.tsx` (their `45a3447c4`) asks the store by hand (`stage === 'ready' && !curtainUp`): make it ask `roomInSight()`, which also waits for the loading card to finish lifting.
- `ui/CoachMark.tsx` and `CoachMark.module.css`: on 22 December these were the same text here and at `45a3447c4`, so the change (a `leaving` prop, two CSS rules) already stands on the HUD's version.
- The fridge meal is on the base through the coordinator's patch, with `game/thiefIsFed.test.ts`. Here it is `f77b7db7d`, tested in `game/sceneWaits.test.ts`. Same lines in `localGame.ts`: take either, and drop `thiefIsFed.test.ts`.
- The world behind a full-screen game is no longer drawn (`2d8491980`). Check that the camera comes back right when such a game closes. Not looked at yet.

## Done

| What                                                                                                          | Commit                   |
| ------------------------------------------------------------------------------------------------------------- | ------------------------ |
| His size is a fifth of the screen, indoors and out; furniture in the way clears whole, with what stands on it | `0d5b181f3`, `2b70cceb3` |
| First look on arrival, counted from when he can be seen                                                       | `35b4b267d`              |
| Out of doors the view runs along the street with a horizon                                                    | `770cd1c36`              |
| The view opens behind the way he faces, whichever mounts first                                                | `e064a000c`              |
| A scene waits for the job he chose, and a breath after                                                        | `eaf700fed`              |
| What the 3am thief takes feeds him                                                                            | `f77b7db7d`              |
| Nothing opens over a new player on the tour, and the tour cannot mute the flat                                | `74143eb2a`              |
| The driving slot: a ride can take the lens (`scene/camera/rideLens.ts`)                                       | `3079a630f`              |

## Not done

- **Near-lens clearing.** Written, not merged: `docs/team/handoff/near-lens-wip.patch`, cut on `07b5cf07c`. It no longer applies to `Crowd.tsx` and `crowdBake.ts`: the base now leaves out far copies beside the lens (`farCopy.ts`), so keep that rule and let this fade act on the full copy. `StreetFurniture.tsx` is rewritten on `d22-districts`; the hook is a few lines in their `put`/`add`. Snow banks are one mesh and market stalls are instanced: neither can be cleared by piece yet, and the snowbank at the lower left of Market Row counts as a fault. Its last run had three failures in `sideStep.test.ts`, all in the test's own geometry; the correction has not been run.
- **The cut sink unit and the pale wall tops.** At the cooker the sink unit is sliced on a diagonal; it belongs to the counter run (`id: sink`, x 11.6, z 1.0) and should go with it. In the bathroom and bedroom C a pale wall top fills the lower left corner.
- **Number 14.** Waits for session E's newer hash. Shoot with `tools/dev/shoot-outdoors.ts`, `at=corner-shop&hour=12&spot=-21.3,18,270`, once plain and once with `playerlate=4000`: both must look west along the street from behind him. 390x844, then 844x390. The square too.
- **Specs still owed:** outdoors at the six sizes; the fade while walking; indoors at the other five sizes (`camera-framing`, "every playing size"); a re-run of `controls-handover`; a rest test that fails when its guard is removed.
- **A pretend ride in the real game.** The slot has unit tests only. Session E's own ride will be the first real use.
- The house's confrontations (the landlord's knock on rent day) wait for nothing. That was left alone on purpose: rent has a deadline.
- "Learn to interact" is a large card and stands over the lower half of him. It is the HUD's to shape.

## Rulings to keep

- **20 percent.** He stands a fifth of the screen's height, indoors and out (`CAMERA_SUBJECT`, `CAMERA_STREET.frame`). Decided; the quarter stays only as a named preset.
- **Why mount order matters (`e064a000c`).** The camera and his raccoon each run once a frame, in whichever order they mounted. When the camera ran first it read the heading of the last place and opened looking the wrong way. The place now tells the camera where he stands and which way he faces in one step, before either runs (`openViewAt` in `scene/cameraView.ts`). Never split position from heading, and never solve it with a frame priority. In `LocalPlayer.tsx` this lane has two lines: `playerFacing.radians` in the arrivals effect, and `playerBody.speed`, by which the first look knows he is walking.
- **The step aside must survive the walk merge (`b5e382dcc`).** His pace is the larger of his own speed and the step aside; it is nought when the walk rig says he is stalled; and `drive()` gets that same pace for its "moving" test, so a step aside plants its feet.
- **Tour timings** (`packages/content/src/tour.ts`): an ignored card goes after 60 seconds of play; 15 seconds alone after the last card; nothing is held past 3 minutes of play into a new life; scenes stop waiting for a first step after 3 minutes of any visit. All counted from when the room is seen. House events are delayed, never dropped: put to him at the latest as the next part of the day begins.
- **Near the lens:** clear whatever stands within about 1.5 m between the lens and him. No upward step of the lens: it breaks the horizon rule.
- **The driving slot.** After the rig places its own lens, a registered ride is told that lens, the window's shape, the drag (yaw, tilt, finger down, seconds since moved; read only) and the step, and gives back a lens or nothing. What it gives is shown as it is. The rig does not turn by the drag meanwhile, and the drag starts from none when the ride lets go. Not asked behind the loading door or while the game is paused; with the phone open it is still asked, because the car still rolls. The blend in and out is the ride's.
- The street's horizon rule, his feet at about 66 percent, and the drag always winning: `docs/DECISIONS.md`.

## Tests

By hash. "Upright" is 390x844.

| What                                                              | Where             | Tree                    | Result                                                                                                                                                                                                                |
| ----------------------------------------------------------------- | ----------------- | ----------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Whole suite, types, lint                                          |                   | `f77b7db7d`             | 7,672 passed, types and lint clean                                                                                                                                                                                    |
| Whole suite, types, lint, with the tour rule before `roomInSight` |                   | working tree            | 7,684 passed, types and lint clean                                                                                                                                                                                    |
| Heading outdoors, camera first and raccoon first                  | `arrival-heading` | before base `7b45b2f0a` | passed, upright; not run since                                                                                                                                                                                        |
| Heading indoors, camera first                                     | `arrival-heading` | `cc69a454a`             | passed, upright                                                                                                                                                                                                       |
| Turning the phone outdoors, during and after                      | `arrival-heading` | `a10019958`             | passed, upright and 844x390                                                                                                                                                                                           |
| Turning the phone in the first look indoors                       | `camera-arrival`  | `f77b7db7d` and tour    | passed, one hold of 1.7 s                                                                                                                                                                                             |
| First look waits for the room; walking ends it                    | `camera-arrival`  | `d707ff6b3`             | passed, upright; **not run since**                                                                                                                                                                                    |
| The thief's meal feeds him                                        | `scene-waits`     | `f77b7db7d` and tour    | passed, 38.8 to 68.8                                                                                                                                                                                                  |
| A scene waits for the job he chose                                | `scene-waits`     | `f77b7db7d` and tour    | **never finished**: seen at the washing with nothing cutting in; the scene coming after it was not reached before the hold ran out                                                                                    |
| The first minute of a new life                                    | `first-minute`    | `3079a630f`             | upright: nothing over him at 2, 10, 20 and 30 seconds of play, counted from when the room is seen. **The spec itself fails**: its hold ran out before 40 seconds. The rest of the minute is proven in unit tests only |
| The HUD's `open-cards`                                            |                   |                         | not run: it needs their files, not here                                                                                                                                                                               |

A slow machine plays about 0.4 seconds for each real one and a render hold is 175 seconds, so specs that wait for the flat's own clock do not all fit. Next step for `first-minute` and `scene-waits`: split them so each starts its clock later, or give them a longer hold. Pictures: `docs/screens/t22-controls/first-minute/` (seconds of play).

## Last run

On `3079a630f`: whole-repo types clean, lint clean on every file changed since `f77b7db7d`, and 7,691 of 7,692 tests passed. The one failure was a rounding slip in a new test of this lane (119.9999999999 against 120). The commit after it corrects that test; its two files were run again, 22 of 22, and the whole suite was not.

## Commits that are this lane's alone

Not on any other branch on 22 December, oldest first. `b0aeb6160` and `23b0705e5` are also in the HUD's branch under other hashes (`bcfd28e40`, `c567c61e1`).

- `cdead0714` Controls report: the lens and the seat, what the heights measure, recommendations brought up to date
- `3570373cd` Camera read-out: his outline on the glass from posed vertices, not a box round the body
- `c9b66aac1` Camera: only a piece that stands over his body goes see-through while he uses it
- `a2c588ff3` Camera: the first look on arrival is a quarter to his front, held two seconds, then eased away
- `e8983cae4` Shooter waits for his body to be drawn solid, never for a number of seconds
- `8fc5e9361` Controls rest spec answers the opening scene before it touches the stick
- `fe9ad8e20` Cleared furniture is hidden by its material, so the kept shadow map is not redrawn; frames, not milliseconds, in the rest spec
- `78f7d8cbb` Rest spec: five short tests, each inside one lock hold
- `7ef6a7493` Camera: framed to his drawn height, not the height a person is meant to be
- `0c4dd58a8` Shooter: a scripted route counts the steps where something stands in front of him; an arm override for before and after
- `4c43acbce` Walked sheet at 390x844 on 7ef6a7493: eight places, his outline 26.5 to 30.1 percent, whole in every frame
- `2d9cf7b07` Pads are asked for only while one is plugged in; the zoom memory applies to the play framing only
- `7ce4f7082` Camera: furniture goes by how much of him it hides on the glass; upright looks down 24 degrees at his chest
- `b44c1cf68` Shooter: a strip of stills along one leg of a walk
- `84378485a` Camera: a quarter of the screen at rest, a zoom from a third to a fifth, the room's own ceiling
- `0d5b181f3` Camera: his size is a share of the screen, chosen in one place; at rest a fifth, with a quarter kept as a named preset
- `e84728e43` A pair sheet for two framings of the same places; my rows in the asks ledger corrected
- `c820659fb` The first look is counted from when he can be seen, not from mount; the rooms on the sight line, for culling and the wall fade alike
- `454db804c` Rooms on sight: a wrong expectation in my own test corrected
- `c495404a4` Camera contract: shares, a ceiling per room, cover by outline, rooms on sight
- `b0aeb6160` The flat's curtain says when it is up: useWorldLoad().curtainUp
- `092915dc1` The arrival clock reads the curtain's own flag; the read of its element is gone
- `23b0705e5` The city film's sound blocks a scene that has no flat
- `0f73075c6` The first look's share is read out for the shooter: stills wait until it is over, and SHOOT_ARRIVE takes its three frames; the route can be walked in parts
- `20b7eee62` The first look waits for the loading card as well as the curtain, and a hitch does not spend it; ledger statuses and a spec call put right
- `f30c79f9b` The 20 against 25 percent pair, measured; the report says how his size is set now; the arrival take logs each change of cover
- `2b70cceb3` Camera: his size holds wherever he stops; furniture in the way goes whole, with what stands on it; the 20 against 25 pair of one held instant
- `1570a9d85` The counter in front of the cooker, before and after
- `35b4b267d` The first look holds for the two seconds he can be seen: the clock waits for the veil to lift, and being put down is not a step
- `d707ff6b3` The 20 beside 25 percent sheet on the merged tip, and the first look proven in a browser
- `151b89030` Arriving on a street, the view starts behind him: no bearing carries over from the last place
- `770cd1c36` Out of doors the view runs along the street, with a horizon, and he stands a fifth of the picture tall
- `e064a000c` The view opens on him before he is there: a place tells the camera where he stands and which way he faces, together
- `a10019958` The phone-turn test keeps time by the frame, so the phone is turned while the view is still on its way
- `eaf700fed` A scene waits for the job he chose, and leaves him a breath after it
- `f77b7db7d` The 3am thief is fed by what he took: the flat keeps the meal the larder wrote over it
- `74143eb2a` Nothing opens over a new player on the tour, and the tour never mutes the flat for long
- `3079a630f` A ride can take the lens: one slot after the rig has placed its own

Also inside, from others: `d21-bodies` up to `9fabbd588`, `d21-upright` up to `f1fad3206`. Both come with motion and the HUD.
