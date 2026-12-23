# Order for media: the landing page's props, rendered

Asked for by the landing lane, 22 December 2026, on the coordinator's ruling: the page's drawn props become real renders of the game's own models, so nothing on it looks cheaper than the hero. It comes after take 3 of the hero. The layout is built and does not change; each drawn prop is a placeholder with the render's exact place and proportions.

## Rules for every piece

- **The game's own model, material and shader**, in the photographer (`apps/client/src/stills`). Where the table says there is no model, nothing is shot until one exists: tell the landing lane, and the drawing stays or the prop goes.
- **Cut out along the outline the game draws**, clear background. Nothing painted, reshaped or shaded by hand. Proportions as rendered.
- **Shadow:** none in the file. The page lays a plain soft one under each piece.
- **Camera:** 50 mm look, straight on, lens at 0.9 m, level, so every piece stands on one floor line. The foot of the prop touches the bottom edge of the file.
- **Light, News:** one warm lamp on the landing's ceiling (the page's lamp glass is `--site-pearl-light`), above and to the side named in the table, and a cool, low fill from the night. Right for all four floors, so the pieces belong to one building.
- **Files:** WebP with alpha, at twice the size it is drawn. One file serves phone and desk.
- **Names:** `apps/client/public/media/landing/props/<id>.webp`.
- **Weight:** News 200 KB in all, no piece over 45 KB. Every piece loads only when its section is near, so the first load does not grow.
- **Record line** for `pictureRecord.json`, state `graded`: "Rendered by the game from its own model and cut out along its outline, used as page art on the landing's stairwell. Not a scene from the game. Nothing painted on it; proportions kept." Add to it anything done on the set.

## News, 22:00 (the stairwell)

"Drawn at" is the size on a desk, in CSS pixels; the file is twice that. The lamp is above and to the left (L) or right (R) of the piece.

| Id            | What it is                                                                                              | Model in the repository                                                                                                                                                                  | Lamp | Drawn at  | KB  | On the page as                                                                                                  |
| ------------- | ------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---- | --------- | --- | --------------------------------------------------------------------------------------------------------------- |
| `door-3b`     | The flat's own front door, shut, with its frame. No light under it: the page draws that, and the shadow | `kind: 'door'`, id `door-front` in `content/src/apartment/flat-3b.ts`, drawn by `scene/props/kinds/walls.ts`. **Check that it carries a 3B plate; if not, the page keeps its own plate** | L    | 166 x 261 | 30  | Floor 3, wide only                                                                                              |
| `parcels`     | Four parcels in a leaning tower, for one flat                                                           | **None.** `mess.ts` has one small flattened box and `market.crateStack` is produce crates. Needs a plain parcel (three sizes, tape, a blank label)                                       | L    | 116 x 196 | 25  | Floor 3, wide only. The tower teeters, turning on its foot                                                      |
| `tuesday`     | The Freeloader's cat, sitting, three-quarter view, looking at the reader                                | `assets/pets/tuesday.glb` through `scene/CatRig.tsx`; a sitting clip from `content/src/pet/look.ts`                                                                                      | L    | 84 x 74   | 12  | Third step of the top flight, wide only. Two frames if cheap: eyes open, eyes shut                              |
| `phone`       | A phone, upright, the game on its screen                                                                | **Not found as a prop.** A phone is held in the `phone` travel clip: say if that shape stands up close, otherwise the drawing stays                                                      | L    | 62 x 118  | 10  | Floor 3, both. It turns on its side and back                                                                    |
| `suitcases`   | Two cases side by side, one large, one small                                                            | `kind: 'suitcase'`, `scene/props/kinds/leisure.ts`. It is plain up close: bevels and a handle worth seeing would help                                                                    | L    | 168 x 140 | 25  | Floor 2, wide only                                                                                              |
| `umbrella`    | One umbrella, furled, leaning seven degrees, wet                                                        | `umbrellaShaft` and `umbrellaCanopy` in `scene/WornItems.tsx`; `gallery/kit-hall-umbrella-stand` is a stand, if one is wanted                                                            | L    | 70 x 190  | 10  | Floor 2, wide only. The page keeps the puddle and the drip                                                      |
| `bikes`       | Two bicycles, a big one and one half its size, side on                                                  | `buildTwoWheeler`, frame `bicycle`, `world/vehicle/geometry/twoWheeler.ts`, near detail                                                                                                  | R    | 330 x 126 | 35  | Floor 1, wide only                                                                                              |
| `chairs`      | A tall chair and a raccoon-high one                                                                     | `kind: 'chair'`, `scene/props/kinds/living.ts`, at two sizes                                                                                                                             | R    | 96 x 112  | 15  | Floor 1, both                                                                                                   |
| `clipboard`   | The Boss Lady's clipboard and whistle, hung together                                                    | Both are drawn in `scene/Trimmings.tsx`                                                                                                                                                  | R    | 104 x 136 | 15  | Ground floor, both                                                                                              |
| `lift`        | The lift's front, doors shut, with a dark empty display. The page writes "Thinking" on it               | `building.lift` in `scene/props/kinds/building.ts`                                                                                                                                       | R    | 132 x 190 | 25  | Ground floor, both                                                                                              |
| `letterboxes` | A bank of six, one of them stuffed                                                                      | `building.postbox` in the same file. The page keeps the numbers and the "Not for you" label                                                                                              | R    | 210 x 137 | 20  | Ground floor, both                                                                                              |
| `sofa-walk`   | The flat's green sofa on its way out, side on. Under it, two bare feet and a ringed tail: nobody's face | `kind: 'sofa'`, id `sofa`, for the sofa. The carrier is any barefoot flatmate with a ringed tail, behind and under it                                                                    | R    | 205 x 128 | 45  | Ground floor, wide only. Four frames of the walk in one strip, 40 KB more at most; one frame is enough to start |

That is 267 KB if every piece takes its whole allowance, so **not all can**: the first to go is `sofa-walk`'s strip, then `phone` and `umbrella`. 200 KB is the limit.

**One more living thing,** for the landings that are empty in the middle: a neighbour asleep on the top step of the lowest flight, chin on a shopping bag. Any resident not in the hero, in a seated clip with the eyes shut, lamp R, 150 x 150, 25 KB. If it does not fit the 200, it replaces `suitcases`.

## The fridge, 10:00

- **The Freeloader's real arm**, as already ordered on the lane page (GRIP first).
- **Its shelves are drawn flat**: jars, milk, a cake box, leftovers, the pot. Wanted as one render of the game's own fridge, open, stocked, straight on: 760 x 900 drawn, 120 KB, record line as above with "fridge" for "stairwell". The model is `kind: 'fridge'` (`kitchen.ts`); **what is inside it up close was not checked by this lane**, so look before promising it. The pot must be a piece of its own, because it is taken out.

## The flat, 07:30 (a new photograph, before the other props)

With the clips off the page, the window into the flat is where the page shows the real game. Today's picture cannot be brought to 8 by crop or one even grade: the Bill-Payer's shirt and brow are burnt out, the light is evening brown on a morning page, the Gym Bro has his back to us, flat grey patches lie on the floor, and upright the lower half is empty floorboards.

- **What it is:** the kitchen of Flat 3B on the same morning as the hero. Breakfast has gone, and three flatmates look at whoever is at the window, each with something to hide. A whole frame, staged like the hero, never pieced together.
- **Upright 1:2, 1200x2400, composed for it, not cropped. Wide 16:9, 2880x1620.** Sizes as the hero's (640, 828, 1200; 1280, 1920, 2880), names `landing/flat-tall-<w>.webp`, `landing/flat-wide-<w>.webp`. 110 KB and 200 KB at most for the largest.
- **Camera:** at the raccoons' eye height, outside the window looking in, 35 to 40 mm. No looking down on them.
- **Light:** the hero's low sun, coming in through the window from the left and lying across the table and the floor, warm; the fridge's cold light as the second colour. Nothing lighter than 240 on a white shirt or white fur, and nothing brown over the whole room.
- **Upright, per cent of the picture:** faces and hands x 8 to 92, y 30 to 58; nobody's back to us; the table's edge below them, y 58 to 78, with the empty cereal box and one bowl; floor or table only below y 78. The fridge at about x 50, y 20 to 45, and the cooker in view, because the page puts a key on each (`FLAT_SPOTS`); tell the landing lane where the fridge, the cooker and the table land.
- **At the window first:** before anybody scrolls, only the middle of the room shows behind the glass, about x 25 to 60, y 38 to 56 upright. The Freeloader's face belongs there.
- **Steam from the kettle and dust in the sunbeam** are welcome if the game draws them.
- Record: as the hero's, in media's words, with the same fields.

## Rent day, 18:00 (the layout is settled: shoot it)

The kitchen table at six in the evening. The four stand behind it, the bill and an empty jar on it. Ask one for the money: he shrugs and ducks behind the table, down to his eyes, and the bill goes up. When all four are down, the Landlord stands up. One low sun from the left, about 30 degrees above the table, warm; every shadow goes right and down.

| Id                             | What it is                                                                                                   | Model                                                                          | Shape                           | KB      |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------ | ------------------------------- | ------- |
| `rent-jar`                     | The rent jar, empty but for one button; label facing out, blank or saying RENT. See-through, with its shadow | The flat's own jar                                                             | 480 x 640, cut out              | 30      |
| `rent-table`                   | The front half of the kitchen table, seen from just above, bare, with the window's light across it           | The flat's own table                                                           | 1920 x 520; 860 x 560 upright   | 60, 40  |
| `rent-wall`                    | The wall behind it with the window's light on it, nobody there. The upper left stays quiet, for the words    | The flat, `stills/FlatSet.tsx`                                                 | 1920 x 1200; 860 x 1240 upright | 80, 50  |
| Four flatmates, two poses each | As today's `bosslady`, `freeloader`, `boss`, `nightowl` and their `-poked` files, same canvas and same feet  | Same poses, lit by this sun. The Boss Lady's second pose should be a shrug too | 768 x 1114, cut out             | 40 each |
| `landlord`                     | One hand out for the money                                                                                   | Same pose, lit by this sun                                                     | 768 wide, cut out               | 40      |

Kept drawn by the page: the bill (its number counts), the moth and the speech bubble.

## Clips of the game moving (today's are a 5; these replace them)

"Things that happen", at 15:00, scored 5 and its phone crop lost the joke. It came off the page and went back on the same day, 22 December: the founder asks for more scenes from inside the game, and these show the real one moving until better ones are filmed. Wanted, to replace it:

- **Two or three clips of the real game, filmed upright for 390x844.** Composed for that shape, not cropped from a wider one.
- **The joke is readable inside the first second,** with the sound off, and the last frame meets the first so it can loop.
- **One subject each,** faces to the camera, nothing important in the bottom 90 px (the clock bar lies there) or the top 60.
- 4 to 6 seconds, no interface, no sound track; H.264 MP4, 780x1688, 900 KB each at most, with its own first frame as a WebP poster of 60 KB at most.
- Record line: what was staged for the clip, in media's words. It is never called gameplay footage (`copy/pictureWords.test.ts`).

## Early access and Questions, one night scene (not started)

One dark kitchen lit by the open fridge, and the door of the building with its bells. Order to follow once the layout stands. Nothing to shoot yet.

## What is still drawn flat, or a stand-in, on the page today

| Hour  | Section          | Still drawn or standing in                                                                        |
| ----- | ---------------- | ------------------------------------------------------------------------------------------------- |
| 07:00 | Hero             | A staged photograph, one render. A few flakes over it are drawn by the page, off with less motion |
| 10:00 | A day, in theory | The whole kitchen: fridge, shelves, food, the pot, notes, magnets, and the arm                    |
| 18:00 | Rent day         | The wall, the table, the jar, the bill and the moth. The cast are renders, warmed by a filter     |
| 20:00 | What is coming   | The blinds and the lights. The wall and window frames are pictures, retouched before the rule     |
| 22:00 | News             | Everything in the table above, the stairs and the lamps                                           |
| 23:30 | Early access     | The bell panel and the lamp. The wall is a picture, retouched before the rule                     |
| 03:00 | Questions        | The dark and the light from the fridge. The cast and the bowl are renders                         |
| 07:00 | Move in          | The front doors. The street behind them is the hero's photograph                                  |

Retouched pictures still on the page, waiting to be shot again: see `AWAITING_A_RESHOOT` in `apps/client/src/site/media/pictureRecord.test.ts`. `landing/news-bosslady`, `landing/news-upright` and `landing/news-upright-tall` are used by nothing now and can be deleted.
