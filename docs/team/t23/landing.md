# Lane: landing (t23-landing)

Owns `apps/client/src/site/**`. Built on the base at 394e5da2. The media lane keeps `media/landingPictures.ts`, `landing/castPieces.ts`, `media/pictureRecord.json` and its test; this lane has not touched them.

## The page, scored on the brief's eight lines (22 December, 390x844 and 1440x900)

Lines: 1 first glance, 2 density, 3 materials, 4 alive, 5 motion, 6 interface, 7 only ROOMATE, 8 beside our best.
Scored by the lane from stills; motion is judged from the code and stepped frames, not from a phone. The lowest line is the score.

| Hour  | Section                   | 1   | 2   | 3   | 4   | 5   | 6   | 7   | 8   | Score | What holds it down                                                                         |
| ----- | ------------------------- | --- | --- | --- | --- | --- | --- | --- | --- | ----- | ------------------------------------------------------------------------------------------ |
| 07:00 | Hero, on today's still    | 8   | 7   | 8   | 5   | 8   | 8   | 8   | 8   | 5     | One still, and nothing in it moves; upright, a bare band of road until the new still lands |
| 07:30 | The flat                  | 8   | 7   | 7   | 7   | 8   | 8   | 8   | 7   | 7     | The room behind the glass is the old flat; the Bill-Payer's chair arm is flat grey         |
| 08:30 | The flatmates             | 8   | 6   | 7   | 6   | 8   | 7   | 7   | 7   | 6     | A cut-out on empty snow; on a phone the keys and the words drift apart                     |
| 10:00 | A day, in theory (before) | 5   | 3   | 3   | 4   | 7   | 7   | 5   | 4   | **3** | Said "the rota on the fridge" and showed a list: no fridge, no rota                        |
| 10:00 | A day, in theory (now)    | 8   | 8   | 7   | 8   | 8   | 8   | 9   | 7   | 7     | The arm is still a drawing; the real one is ordered                                        |
| 12:00 | The city                  | 8   | 8   | 7   | 6   | 7   | 6   | 8   | 7   | 6     | The second gold key is gone; the island is cut by the phone's edge                         |
| 15:00 | Things that happen        | 7   | 6   | 6   | 7   | 7   | 7   | 6   | 5   | 5     | Older, greyer clips; the phone crop loses the joke                                         |
| 18:00 | Rent day                  | 7   | 5   | 5   | 6   | 8   | 6   | 8   | 6   | 5     | Tiny cast on flat orange; "coins each" floats loose                                        |
| 20:00 | What is coming            | 8   | 7   | 8   | 6   | 7   | 8   | 8   | 7   | 6     | Ten equal windows; nobody moves in them until tapped                                       |
| 21:00 | Tomorrow                  | 8   | 7   | 7   | 7   | 9   | 8   | 9   | 8   | 7     | One of the strong ones                                                                     |
| 22:00 | News (before)             | 6   | 5   | 6   | 4   | 6   | 7   | 5   | 5   | 4     | A plain list beside a picture of phones on the re-shoot list                               |
| 22:00 | News (now)                | 8   | 8   | 8   | 8   | 8   | 8   | 8   | 8   | 8     | Weakest: first glance, the darkest part of the page; upright it is long                    |
| 23:30 | Early access              | 7   | 5   | 7   | 5   | 7   | 7   | 8   | 7   | 5     | Good idea, bare plate; four flat discs for bells                                           |
| 03:00 | Questions                 | 8   | 6   | 7   | 5   | 7   | 7   | 7   | 7   | 5     | One pose, much empty dark                                                                  |
| 07:00 | Move in                   | 9   | 7   | 8   | 6   | 8   | 8   | 9   | 8   | 6     | The same still as the top, so it waits for the same frame                                  |

## Plan

- [x] Audit, whole page, two sizes
- [x] 10:00 rebuilt: the fridge
- [x] Hero ready to hold the new still, swapped by time of day
- [x] 22:00 news: the stairwell
- [ ] Swap the drawn arm for the real one (`RaccoonArm.tsx` alone) and judge the pair
- [ ] The 5s: early access, questions, rent day, clips
- [ ] Then the 6s: flatmates, city (one gold key), what is coming

## Decisions

- **The section is the fridge.** The copy already said the rota was on one. Page art only, so the picture rules cannot be broken; no food cut-outs from the shop are placed on the drawn shelves, because that would be compositing.
- **Notes instead of "In practice".** Each flatmate the game houses in 3B signs their own; a test holds the four names to `FLATMATES`.
- **The bottom door opens** because the game's does: "Open the fridge. Stare. Close it." is a real action, and a test holds the page to it.
- **The hero's snow is gone,** and with it the drawn flakes, the finger trail, the hop-in and the landlord on rent day: each was drawn or placed on the photograph. The rent line stays, under it.
- **News has no pictures.** Three of its four were on the re-shoot list. Each story has a drawn thing on its landing instead.
- **"Go there" became "Find it in the game"**: the key opens the game, not the place.
- **No gold in the fridge section** but the crown: the figures are ink, ringed in orange.
- **Not the chaos curve.** `motion.test.ts` keeps it to named comedy files, so the overshoot is written in the keyframes instead.
- "Earn something." became "Earn money." so it can be crossed out in one stroke at 360 px.

- **What moves by itself at 10:00:** every note stirs in the draught, one weak magnet slips and springs back, and light flickers behind a door nobody shut. All off with reduced motion.

## The new hero still: the crop (measured on the built hero, 22 December)

One whole frame per light, nothing drawn on it: only the headline in the sky and the button on the road. Camera, cast and box locked across the four lights. Per cent of the picture, from its top left.

|                                                  | Upright 1:2, 1200x2400          | Wide 16:9, 2880x1620   |
| ------------------------------------------------ | ------------------------------- | ---------------------- |
| Always in view                                   | x 5 to 95, y 23 to 94           | x 10 to 90, y 11 to 92 |
| Calm sky for the headline                        | x 6 to 94, y 10 to 38           | x 26 to 76, y 9 to 36  |
| Ear tops no higher than                          | y 40                            | y 39                   |
| Faces, hands, the finger and the box, all inside | x 7 to 93, y 40 to 68           | x 31 to 89, y 39 to 78 |
| Really covered: the button                       | y 82 to 92, nearly full width   | x 4 to 30, y 78 to 97  |
| Really covered: the dock                         | y 90 to 98.5, nearly full width | x 52 to 98, y 81 to 99 |

- The layout never assumes spilled cereal, a bowl or footprints in the still.
- `landing/heroLights.ts` holds the lights. When media adds `HERO_LIGHTS`, that file reads it, `--fx` in `hero.module.css` goes to 0.5 at every shape, and the preload in `index.html` must ask for the visitor's own light.
- An hour with no frame shows the morning and is greeted as morning, so the words never name a light the picture has not got.

## Picture requests

**The Freeloader's real arm (option A, ruled 22 December).** Page art on the drawn fridge; never captioned as a game scene. 1200x700 canvas, pot lid at x 150 to 450 and y 290, foot at y 515; the arm enters from the right. GRIP first. Wording for `pictureRecord.json`: "The Freeloader's arm, rendered by the game's own model and cut out along its outline, used as page art on the drawn fridge. Not a scene from the game. Nothing painted on it; proportions kept."

No longer used by the page: `landing/hero-*-empty`, `landing/hero-*-cast`, `landing/news-bosslady`, `landing/news-upright`, `landing/news-upright-tall`, and the fields `HERO_SCENE`, `HERO_CAST` and `CAST_PIECES`. They are media's to remove.

## Honest state

- Not felt on a phone; no frame rate claimed.
- The Play test in `landing.spec.ts` opens the live game and was not run by this lane.
- The change from one light to the next was proved with a stand-in second frame in a private run, because there is only one real frame today. That stand-in is not in the branch.
- `heroPreload.test.ts` was changed to match the one picture the hero now asks for.
- The page is taller than on the base: upright by about 3,400 px at 390 wide, most of it the news and the fridge.
