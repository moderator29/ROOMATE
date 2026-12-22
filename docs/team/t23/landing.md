# Lane: landing (t23-landing)

Owns `apps/client/src/site/**`. Built on the base at 6e21bb95. The media lane keeps `media/landingPictures.ts`, `landing/castPieces.ts`, `media/pictureRecord.json` and its test; this lane has not touched them.

## The page, scored on the brief's eight lines (22 December, 390x844 and 1440x900)

Lines: 1 first glance, 2 density, 3 materials, 4 alive, 5 motion, 6 interface, 7 only ROOMATE, 8 beside our best.
Scored by the lane from stills; motion is judged from the code and stepped frames, not from a phone. The lowest line is the score.

| Hour  | Section                   | 1   | 2   | 3   | 4   | 5   | 6   | 7   | 8   | Score | What holds it down                                                                 |
| ----- | ------------------------- | --- | --- | --- | --- | --- | --- | --- | --- | ----- | ---------------------------------------------------------------------------------- |
| 07:00 | Hero                      | 9   | 8   | 8   | 8   | 8   | 8   | 9   | 9   | 8     | Left alone                                                                         |
| 07:30 | The flat                  | 8   | 7   | 7   | 7   | 8   | 8   | 8   | 7   | 7     | The room behind the glass is the old flat; the Bill-Payer's chair arm is flat grey |
| 08:30 | The flatmates             | 8   | 6   | 7   | 6   | 8   | 7   | 7   | 7   | 6     | A cut-out on empty snow; on a phone the keys and the words drift apart             |
| 10:00 | A day, in theory (before) | 5   | 3   | 3   | 4   | 7   | 7   | 5   | 4   | **3** | Said "the rota on the fridge" and showed a list: no fridge, no rota                |
| 10:00 | A day, in theory (now)    | 8   | 8   | 8   | 8   | 8   | 8   | 9   | 8   | 8     | See below                                                                          |
| 12:00 | The city                  | 8   | 8   | 7   | 6   | 7   | 6   | 8   | 7   | 6     | A second gold key ("Go there"); the island is cut by the phone's edge              |
| 15:00 | Things that happen        | 7   | 6   | 6   | 7   | 7   | 7   | 6   | 5   | 5     | Older, greyer clips; the phone crop loses the joke                                 |
| 18:00 | Rent day                  | 7   | 5   | 5   | 6   | 8   | 6   | 8   | 6   | 5     | Tiny cast on flat orange; "coins each" floats loose                                |
| 20:00 | What is coming            | 8   | 7   | 8   | 6   | 7   | 8   | 8   | 7   | 6     | Ten equal windows; nobody moves in them until tapped                               |
| 21:00 | Tomorrow                  | 8   | 7   | 7   | 7   | 9   | 8   | 9   | 8   | 7     | One of the strong ones                                                             |
| 22:00 | News                      | 6   | 5   | 6   | 4   | 6   | 7   | 5   | 5   | 4     | A plain list beside a picture of phones on the re-shoot list. **Next.**            |
| 23:30 | Early access              | 7   | 5   | 7   | 5   | 7   | 7   | 8   | 7   | 5     | Good idea, bare plate; four flat discs for bells                                   |
| 03:00 | Questions                 | 8   | 6   | 7   | 5   | 7   | 7   | 7   | 7   | 5     | One pose, much empty dark                                                          |
| 07:00 | Move in                   | 9   | 8   | 8   | 7   | 8   | 7   | 9   | 8   | 7     | The dock's Play sits under the section's own Play                                  |

## Plan

- [x] Audit, whole page, two sizes
- [x] 10:00 rebuilt: the fridge
- [ ] Hero ready to hold the new still, swapped by time of day
- [ ] 22:00 news, 5s next: early access, questions, rent day, clips
- [ ] Then the 6s: flatmates, city (one gold key), what is coming

## Decisions

- **The section is the fridge.** The copy already said the rota was on one. Page art only, so the picture rules cannot be broken; no food cut-outs from the shop are placed on the drawn shelves, because that would be compositing.
- **Notes instead of "In practice".** Each flatmate the game houses in 3B signs their own; a test holds the four names to `FLATMATES`.
- **The bottom door opens** because the game's does: "Open the fridge. Stare. Close it." is a real action, and a test holds the page to it.
- **No gold in the section** but the crown: the figures are ink, ringed in orange.
- **Not the chaos curve.** `motion.test.ts` keeps it to named comedy files, so the overshoot is written in the keyframes instead.
- "Earn something." became "Earn money." so it can be crossed out in one stroke at 360 px.

- **What moves by itself at 10:00:** every note stirs in the draught, one weak magnet slips and springs back, and light flickers behind a door nobody shut. All off with reduced motion.

## The new hero still: the crop (for media, before they shoot)

One clean frame per light, no cut-out and no empty frame: the headline stands in the sky and the words on the drawn snow, so nothing goes behind or over the four. **Lock the camera, the four and the box across all four lights**, so one light can fade into the next. All numbers are per cent of the picture, from its top left.

|                                                           | Upright                          | Wide                                             |
| --------------------------------------------------------- | -------------------------------- | ------------------------------------------------ |
| Shape                                                     | 1:2                              | 16:9                                             |
| Deliver at least                                          | 1200x2400                        | 2880x1620                                        |
| Used at                                                   | 390x844, 360x740, 820x1180       | 844x390, 1180x820, 1440x900 and up               |
| Calm sky for the headline                                 | x 6 to 94, y 8 to 34             | x 26 to 76, y 7 to 34                            |
| Ear tops no higher than                                   | y 38                             | y 42                                             |
| Faces, hands, the pointing finger and the box, all inside | x 5 to 95, y 38 to 60            | x 34 to 94, y 42 to 78                           |
| Feet                                                      | y 62 to 65, on level ground      | y 88 to 94, may go under the dock                |
| Covered by drawn snow, keep it plain                      | below y 66                       | x 0 to 33, below y 45                            |
| May be cropped away                                       | y 0 to 15 and 88 to 100 (tablet) | x 0 to 17 and 97 to 100, y 0 to 14 and 95 to 100 |

- The calm sky has no lamp post, banner, wire or roof edge crossing it, and is one tone: ink type on it in the morning and afternoon, snow type at dusk and night, 4.5 to 1 or better.
- Left to right: the Boss Lady pointing right, the Freeloader with the box, the Gym Bro laughing, the Bill-Payer. The point leads to the box, which is the subject: at least 9 wide upright, 6 wide on the wide frame, its front to the camera, no real brand.
- No raccoon's face behind another's hand; a little air between heads, so each can be tapped.
- Weight: about 180 KB upright and 260 KB wide as webp. Only the visitor's own light is fetched first.
- Fields asked for in `landingPictures.ts`: `HERO_LIGHTS: Partial<Record<'morning' | 'afternoon' | 'evening' | 'night', TwoWays>>`, with a new `HERO_SPOTS` for the new staging. A light with no frame yet falls back to the current hero.

## Picture requests

None for the 10:00 section. Requests come with the sections that need them.

## Honest state

- Not felt on a phone; no frame rate claimed.
- `ledger.test.ts` fails in this worktree only because `docs/screens/t22-design/kit/` is outside the sparse checkout; the folder is in the commit.
- The Play test in `landing.spec.ts` opens the live game and was not run here.
