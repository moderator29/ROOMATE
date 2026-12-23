# Breakfast: a new raccoon's first morning

Where it lives, how to try it, and what must not be broken. The switch is `BREAKFAST_OPENS` in `packages/content/src/comedy/breakfast.ts`, off until the lead says so. On a development server a page that has `roomate.try.breakfast` = `on` in its storage plays it; a build made with `VITE_BREAKFAST=on` plays it for everybody.

| Part                              | File                                                                    |
| --------------------------------- | ----------------------------------------------------------------------- |
| Words, marks, camera, props       | `packages/content/src/comedy/breakfast.ts`                              |
| Who sees it                       | `apps/client/src/state/firstMorning.ts`                                 |
| Playing it, the cut, the question | `apps/client/src/comedy/showcase/`                                      |
| Staging it, sending him out, home | `apps/client/src/game/localGame.ts` (`startBreakfast`, `breakfastHome`) |
| The errand                        | mission `c1-breakfast` in `packages/content/src/story/chapterOne.ts`    |
| The five parts, end to end        | `tests/e2e/breakfast.spec.ts`                                           |
| The start, timed                  | `tools/perf/opening.ts`                                                 |

- **The door waits for the scene, so the scene must not wait for the door.** The flat's clock stands still behind the loading card; `opensOnBreakfast` sets the scene there without a step of it.
- **Every beat says where a face is** (`Blocking.eyes`). Without it the head is the clip's, and a clip looks where it likes.
- **Each stands where the lens needs him** (`standsAt`), and is moved on the cut. A new shot is a new entry in `cuts`.
- **At a cut the last picture stays up for three frames** (`CleanCut`): the walls are worked out just after the lens has moved.
- **Nothing of the home's dressing is sent for while a scene plays** (`perf/arriveLate.ts`).
- The box shows its front to whichever side it is seen from (`SceneProp.moves`).
- The question has no clock on it. The table goes round every `BREAKFAST_HOLD_S` while he thinks.

Pictures: `docs/screens/t23-breakfast/`.
