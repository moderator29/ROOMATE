# Arrivals: how a place comes in

For every lane that builds somewhere to go: mall, station, new homes, districts.
Line 5 of the level sheet (no hitch, no pop, no blank) is scored at each arrival.

**The rule: the player waits at the place's own door, and the door opens onto a place that is already drawn.**
Never a black card, a spinner, a percentage or the word "loading".

## The four beats

1. **Before.** Within reach of a way in, start fetching the place behind it. Most of a wait can be spent walking up to the door.
2. **At the door.** `PlaceTransition` shows the threshold. The gold line along the sill is `worldLoad.fraction`: files here, shaders built. Never a timer.
3. **Open.** Only at stage `ready` (two real frames drawn). The leaves swing or part, and the view steps through. `--motion-reveal`, once.
4. **After.** Anything late fades in through `ArriveFade`. Nothing appears between two frames.

## What must be in before the door opens

| In before `ready`                                                  | May arrive after, through `ArriveFade`     |
| ------------------------------------------------------------------ | ------------------------------------------ |
| Ground, walls, ceiling or sky, the main light and its shadows      | People beyond 15 m                         |
| The player's raccoon, dressed                                      | Goods on shelves beyond the first two bays |
| Everything within 8 m of the landing point                         | Loose props, papers, plants in corners     |
| The one thing the place is for: the counter, the platform, the bed | Traffic and anything moving far off        |
| At least one thing already moving                                  | Sounds of the place, eased up              |

Two habits that keep the door honest:

- Load through `useGLTF`/`useTexture` inside the place's own `Suspense`, so the warm-up counts it. A bare `fetch` in an effect is invisible to the line and pops.
- Mount late things in small groups over several frames, never one large group.

## Giving your place its door

A place with no picture gets `PlainDoors`: two pale doors with its name on. That is the fallback, not the finish.

1. **One still, taken straight on**, so the opening is a true rectangle. 5:3, at least 2000 px wide. The place's real way in: its materials, its colours, its light.
2. **The middle 27% of the width** holds the whole opening and one joke. That strip is all a phone held upright sees. The sides are for wide screens.
3. **The foot of the opening is above 86% of the height.** Words sit under it.
4. **Light comes from the other side**, and one thing shows somebody has been here. 3B has everyone's shoes; the street door has two of them waiting on the step.
5. Save `public/thresholds/<id>-wide.webp` and `<id>-tall.webp` (the middle 45%), **each under 120 KB**, and log them in `ASSETS.csv`.
6. Add one entry to `packages/content/src/thresholds.ts`: the opening as shares of the picture, one leaf or two, the ground colour. Name the place in `thresholdOf`.

`apps/client/src/threshold/threshold.test.ts` fails if a picture is missing, too heavy, or its opening is off a small phone's screen.

| Place      | Its door                                             | The joke                              |
| ---------- | ---------------------------------------------------- | ------------------------------------- |
| Flat 3B    | Done: front door on the landing                      | Shoes; the mat says OH. YOU.          |
| Market Row | Done: Number 14's street door, from inside           | Two roommates pressed up to the glass |
| Mall       | Two sliding glass doors, the atrium bright behind    | A trolley stuck in them               |
| Station    | The ticket barrier, train lit beyond                 | One ticket chewed in the slot         |
| New home   | Its own front door, never 3B's again                 | A removal box marked "misc misc"      |
| A district | What you came through: an arch, a bridge, a bus door | The district's own                    |

The last four are proposals: the lane that builds the place decides.

## Checking it

Film the arrival on the software renderer and step through the frames. Look for: a frame with no ground, anything that appears whole, the line going backwards, the door opening on a scene that then changes. Three trips there and back must leave one live canvas (`pnpm perf:trips`).
A software renderer's times are not a phone's: compare before and after, quote no phone time.
