# Motion: where it stands, 22 December

Branch `t22-motion`. `d1a462085` is the last commit that changes the game: whole suite green (926 files, 9,359 tests passed, 10 skipped), typecheck and lint clean. What comes after it is a measuring script, patches and this page.

## In and proven

- Sitting, sleep, the walk joined in, the Shopkeeper's ruff (`freeRuff`) and the Nurse's tail (`tailPieces`), both in `scene/tailWeights.ts` with a test over all twenty.
- A test that walks him from the door to every seat and bed (`game/walkToSeat.test.ts`).
- In the real page on `a887756ab`, the Boss and the Freeloader both reached a sofa and a chair and sat.

## Patches, in `docs/team/patches/`. None is live

| Patch                                            | State                                                                                                                                                               |
| ------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `motion-duvet-flap-made-lazily.patch`            | Takes one shader off the street (135 to 132). The suite ran with it in, one server test failed on timing and passed alone. Waits for `CharacterRig.tsx` to be free. |
| `crowd-near-material-before-first-draw.patch`    | One word, `useLayoutEffect`. Written, never run. Count shaders before and after. Offered to bodies.                                                                 |
| `motion-idles-draft-scored-7-do-not-merge.patch` | Three idles. The last arm changes were not looked at in the game.                                                                                                   |

## Frozen

`scene/firstPlaced.ts` and `scene/CharacterRig.tsx`: bodies holds them until the fix that always measures a body in the idle's first frame is in the base. Before it he could be measured up to 15 cm sideways and 24 cm front to back out, differently on each load.

**Judge again on that base, before tuning any number:** every seat, bed and sleep picture, the ones already accepted too (Freeloader's sofa 8, Boss 7, Gym Bro 7), the dining chair and `REST.seat.table.armsOn`.

## The idles

- An act must read from his **outline alone**: on a phone he is a fifth of the screen high. The Freeloader's stretch is the measure (8). Small work with the paws in front of the chest does not read.
- Boss: one arm shows the flat round from side to side, chest and head following, then a bounce on his heels. Bill-Payer: a paw held up clear of his face, counts, stares at it, then all of him drops. Freeloader: scratch, stretch, a low slump that lasts.
- His four fingers share one joint, so "one finger, two, three" cannot be drawn. The draft counts in beats of the whole paw.
- Uneven gaps are in the clip. "Never two in one room at once" needs a line in `CharacterRig.tsx`, where a stand clip's start is set.
- Next: the three again as a strip, and one frame each in an upright phone picture of the living room. At 8, the rest, five at a time.
- **Found on the way, in the game now:** arms at rest hang inside the body. The worse of forearm and paw, share inside, by body: Boss left 51%, Bill-Payer left 38, Server right 36, Meter Reader left 33, Night Owl right 31, Musician right 28, Caretaker left 27, Boss Lady left 24. Turning the upper arm out to 44 to 56 degrees below level, not 73 to 80, clears nearly all of them. The draft does it for its three.

## Never done

- **Browser runs** of `sofa-sit`, `laneW-sitting` and `approach` with the 150 s wait. The earlier ones failed or were cut at the old 30 s wait. `laneP-rest`, `lie-down`, `walk-directions` and `lane26-sleep` were not run on the merged tree either.
- Those sitting specs wait for `action-button`. While a roommate he has not met is in shot, that key is `greet-button` ("Say Hello"). Do not let the step take either: walk to a spot where the sit key shows, or meet the roommate first.
- `REST.cutFor.worktopReachM` is 0.15 and the ruling is 0.08. Nothing reads it today.
- The gesture sweep's ceiling (`CEILING_SET` in `armsClear.test.ts`) is off, and `armsKnown.json` was measured before the walk and armpits came in.
- Then: dining chair, island sit (0.60 top, 0.45 seat, 0.28 footrest), sleep v8, sofa idles, the remaining gestures, seats with nowhere to rest (`everySeat.test.ts`).

## Lag

`tools/perf/feel.ts` is a draft; its header says which of its numbers to trust. `pnpm perf:input` and `pnpm perf:frame` are the ones to compare with.
