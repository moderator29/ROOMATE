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

Three planted steps round to turn his back to the bed while the duvet is turned back to the foot; crouch; up onto the very edge with his legs over the side; a stretch; a paw planted towards the pillow; legs up; down onto an elbow; head to the pillow, on his side with his face a little up; his paw brings the duvet from his hips to his chest. Asleep: knees up, paws by his face, breathing, a shift every twelve seconds. Waking is the same path back: the duvet goes back, he sits on the edge, stretches, drops to the floor, steps round and stands beside a made bed. A change of mind half way runs back from where he is.

Still wrong: listed in the report of the day.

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

## Sitting on a sofa: the gap behind him, before and after (22 December)

Centimetres of air between his back and the drawn sofa of the glass house (cushion 0.30 m), sliced through the triangles of the shipped models at three heights over the cushion: 10 cm (hips), 16 cm (waist), 22 cm (the top of the backrest). Below nought he presses in, where the cushion gives. "Before" is `f30dac904`; "hole" is a height where the slice met no fur. Held by `apps/client/src/scene/clips/sofaSit.test.ts`.

| Who         | Hips before | Waist before | Top before | Hips | Waist | Top  |
| ----------- | ----------- | ------------ | ---------- | ---- | ----- | ---- |
| boss        | 4.7         | 6.8          | 7.9        | -3.4 | -3.7  | 1.0  |
| billpayer   | 8.9         | 4.4          | 3.7        | -1.6 | -3.4  | -1.5 |
| freeloader  | 9.3         | 3.2          | 4.0        | -0.3 | -4.4  | -1.5 |
| bosslady    | 10.5        | 6.7          | 5.5        | -1.9 | -4.5  | -1.5 |
| landlord    | 9.7         | hole         | 7.8        | -1.1 | -2.8  | 0.3  |
| cryptodegen | 5.3         | 5.7          | 7.3        | -2.4 | -3.7  | -5.7 |
| nightowl    | 9.1         | 10.5         | 13.7       | -3.4 | -3.9  | -0.4 |
| gymbro      | 14.9        | 14.5         | 13.4       | 3.3  | -3.1  | -0.9 |
| rider       | 8.0         | 3.1          | 3.6        | -2.1 | -4.5  | -2.2 |
| shopkeeper  | 8.7         | 1.2          | 3.0        | -3.3 | -4.7  | -2.0 |
| cook        | 9.7         | 3.5          | 5.8        | -2.4 | -3.1  | 0.2  |
| server      | 10.7        | 1.0          | 4.2        | -1.6 | -4.2  | -0.2 |
| caretaker   | 9.3         | 2.3          | 5.9        | -2.4 | -3.0  | 0.8  |
| meterreader | 7.8         | 3.4          | 3.0        | -2.5 | -5.3  | -2.5 |
| nurse       | 7.6         | 5.8          | 5.5        | -1.3 | -3.6  | -1.3 |
| student     | 10.5        | 6.6          | 5.5        | -2.0 | -4.6  | -1.6 |
| influencer  | 8.5         | 12.7         | 15.8       | 1.5  | -0.8  | -0.2 |
| musician    | 10.0        | hole         | 4.5        | -0.6 | -3.6  | 0.0  |
| techbro     | 10.5        | 5.4          | 3.5        | -0.9 | -4.6  | -2.0 |
| banker      | 7.1         | 5.1          | 3.6        | 0.0  | -4.3  | -2.9 |
