# Arrivals: how a place comes in

For every lane that builds somewhere to go: mall, station, new homes, districts.
Line 5 of the level sheet (no hitch, no pop, no blank) is scored at each arrival.

**The rule: the player waits at the place's own door, and the door opens onto a place that is already drawn.**
Never a black card, a spinner, a percentage or the word "loading".

## The five beats

1. **Before.** Within reach of a way in, start fetching the place behind it. Most of a wait can be spent walking up to the door.
2. **At the door.** `PlaceTransition` shows the threshold. The gold line along the sill is `worldLoad.fraction`: files here, shaders built. Never a timer.
3. **Slow is not stuck.** After 15 s the door says it is slow. It offers Try again and Back only when nothing at all has arrived for 90 s, or 15 s after a file really failed: trying again throws away what is there.
4. **Open.** Only at stage `ready` (two real frames drawn). The leaves swing or part, and the view steps through. `--motion-reveal`, once.
5. **After.** Anything late fades in through `ArriveFade`. Nothing appears between two frames.

## What must be in before the door opens

| In before `ready`                                                  | May arrive after, through `ArriveFade`     |
| ------------------------------------------------------------------ | ------------------------------------------ |
| Ground, walls, ceiling or sky, the main light and its shadows      | People, but the two nearest within 7 m     |
| The player's raccoon, dressed                                      | Goods on shelves beyond the first two bays |
| Everything within 8 m of the landing point                         | Loose props, papers, plants in corners     |
| The one thing the place is for: the counter, the platform, the bed | Traffic and anything moving far off        |
| At least one thing already moving                                  | Sounds of the place, eased up              |

How the door is kept short (23 December, his word: under two seconds):

- **Ahead of him.** Picking a place, or standing at its door, fetches its code and the files in `arrivalFiles.ts` (`game/aheadOfHim.ts`).
- **The first set.** Name in `FIRST_SET` (`arrivalFiles.ts`) the few files without which the place is not itself, 50 KB at the most, and give `<WorldWarmUp place={...}>` its address. They come first and alone and the door opens on them. For surfaces: `openingPicture` with a small copy (`tools/textures/bake-first.ts`) and one `<Sharpen />` in the scene. Everybody and everything else goes in `<AfterDoor>`.
- **After the door.** `<AfterDoor turn={n}>` (`perf/AfterDoor.tsx`) asks for its children only once the door has opened, one after another. `PlacePeople` uses it for everybody but the two beside him; the airport for all that is outside its hall.
- **The first view only.** Shaders and pictures are got ready for what is in the picture or within 9 m of the lens (`perf/firstView.ts`); the rest is built a little a frame, and left undrawn until its shader is done (`perf/restOfPlace.ts`).
- **Batches nobody sees.** Each shader's first use is one thing drawn into a picture 8 pixels across (`perf/firstUse.ts`, `perf/smallPicture.ts`). Then two whole frames, waited for, and the door opens.
- **Kept shaders.** A canvas holds on to what it has built (`perf/keepShaders.ts`), so a second visit builds almost none.

Two habits that keep the door honest:

- Load through `useGLTF`/`useTexture` inside the place's own `Suspense`, so the warm-up counts it. A bare `fetch` in an effect is invisible to the line and pops.
- Mount late things in small groups over several frames, never one large group.

## Giving your place its door

A place with no picture gets the hall doors: red, with a wet floor and its name on the label. That is the fallback, not the finish.

1. **One still, taken straight on**, so the opening is a true rectangle. 5:3, at least 2000 px wide. The place's real way in: its materials, its colours, its light.
2. **The middle 27% of the width** holds the whole opening and one joke. That strip is all a phone held upright sees. The sides are for wide screens.
3. **The foot of the opening is above 86% of the height.** Words sit under it.
4. **Nothing stands in front of the leaves**: it would be cut and swing away with them. Things on the floor stay below the foot of the opening.
5. **Light comes from the other side**, and one thing shows somebody has been here. 3B has everyone's shoes; the street door has two of them waiting on the step.
6. Save `public/thresholds/<id>-wide.webp` and `<id>-tall.webp` (the middle 45%), **each under 120 KB**, and log them in `ASSETS.csv`.
7. Add one entry to `packages/content/src/thresholds.ts`: the opening as shares of the picture, one leaf or two, whether they swing or slide, the ground colour. Name the place in `THRESHOLD_OF_PLACE`, by the last part of its address.
8. **A surprise for other days** (optional): the patch of floor at `THRESHOLD_VISITOR`, rendered again with something else on it, saved as `<id>-visitor-<name>.webp` under 20 KB and named in `visitors`. The calendar chooses, so a day costs one small picture. `tools/render/thresholds/README.md` makes all of these.

`apps/client/src/threshold/threshold.test.ts` fails if a picture is missing, too heavy, or its opening is off a small phone's screen.

| Place         | Its door                                     | The joke                                 | Another day               |
| ------------- | -------------------------------------------- | ---------------------------------------- | ------------------------- |
| Flat 3B       | Front door on the landing                    | Everyone's shoes; the mat says OH. YOU.  | Tuesday; one slice left   |
| Market Row    | Number 14's street door, from inside         | Two roommates at the glass               | A duck in a puddle        |
| The Galleria  | Bronze glass doors that slide                | A doughnut, and a notice that it is lost | Somebody found it         |
| Station       | Glass doors, the platform beyond             | Two ticket machines: ASK THE OTHER ONE   | A return ticket, to never |
| Airport       | Steel glass doors                            | A taped suitcase: NOT MINE               | A second one: STILL       |
| Tower Quay    | An iron gate in a brick wall                 | A briefcase holding one sandwich         | The duck, at work         |
| Gull Point    | Beach hut doors, shut for winter: GULLS ONLY | A snowman with a surfboard               | A snow castle             |
| Anywhere else | Red hall doors                               | WET, sorry: the sign fell over           |                           |

Gull Point's summer door is kept in the tool: `THRESHOLD_SEASON=summer`.

## Checking it

Film the arrival on the software renderer and step through the frames. Look for: a frame with no ground, anything that appears whole, the line going backwards, the door opening on a scene that then changes. Three trips there and back must leave one live canvas (`pnpm perf:trips`).
A software renderer's times are not a phone's: compare before and after, quote no phone time.
