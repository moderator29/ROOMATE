# Breakfast: where it stands, 23 December, 06:30 UTC

Branch `t23-breakfast`. The code is 1b649f7e9; the commits after it hold pictures and pages only. The switch, `BREAKFAST_OPENS`, is **off**. How it holds together: `docs/team/t23/breakfast.md`. Pictures: `docs/screens/t23-breakfast/`.

## Green on 1b649f7e9

- Scene, question, errand, home: production build, 390x844. The shop: development server, because its test starts at the shop door.
- The opening at 360x740: production build.
- Types, lint and both builds. 13,897 unit tests passed, 1 failed: `clearView.test.ts` over its 5 s limit. d700994ef carries the 90 s limit for it.

## The start, first half

One run each, processor slowed four times, software drawing: nothing here is a frame rate on a phone, and the machine was shared. "Before" is the build of 22 December, 20:02.

|                           | Before: seconds, longest stall | Now: seconds, longest stall |
| ------------------------- | ------------------------------ | --------------------------- |
| Play to the door          | 3.5, 574 ms                    | 4.0, 1,009 ms               |
| Door to the first picture | 21.8, 1,480 ms                 | 24.8, 1,850 ms              |
| The scene                 | 17.7, 429 ms                   | 20.0, 480 ms                |
| The question comes up     | 4.4, 411 ms                    | 4.4, 581 ms                 |

- **It is not faster than before.** Every longest stall is longer, and the first two rows by more than a quarter. The cause is not known: the shared branch came in between the two builds, and one run cannot tell that from the machine.
- Files sent for during the scene: 4 now, 3 before. It was 268 for a few hours on the 23rd, until the home's dressing was kept out of scenes.
- The tool's KB column reads nought and is not to be quoted.

## Open, in this order

1. The start, second half (the answer to the first seconds of playing), before and after: `tools/perf/opening.ts --part end`. The before run was stopped half way.
2. Question, errand, shop and home at 360x740: `--project=phone-upright-small`.
3. Merge the shared branch at d700994ef or newer, then the suite and all five parts once on that merge.
   - `clearView.ts`, its test and `FIRST_LOOK` are the HUD lane's: take theirs.
   - Heads and near walls changed there. Look at the scene again afterwards, not only at the tests: `Blocking.eyes`, `CleanCut` and the reset of the wall fade in `ShowcaseStage` all lean on them.
4. The founder's yes. Then `BREAKFAST_OPENS` becomes true, and the newcomer's test in `hardening.spec.ts` must expect the breakfast.
5. The six specs on main (37a4bd301), none run yet on it: flow-sound, hardening, identity-flow, laneJ-flows, platform, motto-shots; and upright. The gallery last.

## Known and left

- The first picture fills about the middle third of the height, not two thirds: four across set the width.
- Never watched at speed or on a phone. The strip's "bought" picture is from a991234f0, and the forms on the fridge from 9b63abe9d.
- Morning light for every morning waits for a measurement on a phone profile.
- Market Row at night is unfinished on `t23-landing-night` (4c24f16e8).
