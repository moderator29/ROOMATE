# Motion audit (lane `motion`, 22 December 2026)

What every action looks like in the running game today, with pictures, and what is wrong. Sleep is done first and has its after pictures; the rest is as found and is next, in the order below. Sheets are made with `?motion=` (`apps/client/src/dev/MotionStage.tsx`) and `tools/dev/shoot-sequence.ts`: one raccoon, one object, the page's own clock, tiled stills.

## How motion is made today

- **Clips.** Each model file carries ten generated clips (idle, walk, run, sit, lie and five more). Everything else is authored in code as key poses on named body parts (`packages/content/src/clips/`, about 90 clips) and built onto each skeleton the first time it is played (`scene/clips/authorClips.ts`).
- **Player.** `CharacterRig.tsx` picks one clip from speed and action and crossfades in 150 ms. Over it: a standing stance, breath and weight (`motionLife.ts`), look-at, gestures, a seated-leg bend and paw placement from the bodies lane.
- **Getting on things.** The sim walks him to `interactSpot`, then the rig eases his origin onto the seat or bed.

## Sleep: before

Pictures: `docs/screens/t22-motion/audit/sleep-before-quarter-390x844.jpg`, `sleep-before-side.jpg`, `sleep-before-top.jpg`.

1. He slides from where he stopped to the middle of the bed's side and hangs a quarter of a metre over the mattress, upright.
2. He tips backwards as one rigid body about his feet: a statue falling over.
3. Asleep he is the standing idle laid flat: arms by his sides, legs straight, toes up.
4. A second, cream cover appears over the made bed as a slab with a vertical wall at his chin, and hides all of him but the top of his head.
5. Getting up he is stood upright on the mattress, then slides off it to the floor.

## Sleep: after

Pictures: `docs/screens/t22-motion/sleep/` (`sleep-after-quarter-390x844.jpg` at the before framing; `sleep-after-close-<who>-390x844.jpg` closer, for the Boss, the Student and, from the far side of the bed, the Bill Payer; `sleep-after-flat-<who>-390x844.jpg` in Flat 3B).

Turn his back to the bed, crouch, up onto the edge with his legs over the side, a stretch, a paw planted towards the pillow, over onto his side as the legs come up, curl, his paw brings the bedding from his hips to his chest, head into the pillow. Asleep: on his side facing the room, knees up, paws by his face, breathing, a shift every twelve seconds. Waking is the same path back: he sits on the edge, stretches, drops to the floor and stands beside the bed. A change of mind half way runs back from where he is.

Still wrong: listed in the report of the day; the short version is the bed prop's own duvet staying made under the drawn one, the play camera's framing of a bed at 390x844 (lane `controls`), and no walking steps in the last half metre to the bedside.

## The rest, as found (not yet fixed)

| Action                                                   | What is wrong                                                                                                                                                                        | Picture                                                                    |
| -------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------- |
| Sit, every seat                                          | A doll on the front edge: legs straight out, back off the backrest, no settle, the same on a sofa, a chair, a stool and a bench                                                      | `docs/screens/d21-bodies/sit-boss-before-after.jpg` on `origin/d21-bodies` |
| Stand up                                                 | The settle run backwards: he floats off the seat to his feet                                                                                                                         | same                                                                       |
| Walk, run                                                | Three clips and a 150 ms crossfade; one playback rate for every speed, so feet slide at any speed but the clip's own; acceleration reaches walking pace in about a tenth of a second | sheets owed                                                                |
| Start, stop, turn                                        | No start or stop step, no turn in place: he swivels at 720 degrees a second on the spot                                                                                              | sheets owed                                                                |
| Personality                                              | One gait and one idle for all nineteen                                                                                                                                               | sheets owed                                                                |
| Cook, wash up, clean, eat, work, phone, TV, carry, greet | Authored clips exist for most; each is started by its own caller with its own placing, and none shares approach, align, enter, act, exit or cancel                                   | sheets owed                                                                |

The sheets marked owed were held back on the lead's word until sleep is accepted.
