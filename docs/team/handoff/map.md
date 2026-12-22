# Handoff: the map, navigation and the flatmates

The long page is `docs/team/t23/map.md` (how the map is built, and the test only a phone can do). `t23-map` at `dff6e5704` passed its whole gate; what came after it is only pages.

## The lag list

**Measured** means a number in `docs/team/t23/overlays.md`. **Guess** means nobody has checked it.

1. **Coming back from any full screen builds the whole 3D world again.** Measured: 42 s back from the map, 32 s back from the wallet. Cause, read in the code: `app/Router.tsx:229` (`HEAVY`) keeps one page mounted, so leaving `play` unmounts `FlatScreen` with its canvas, and `app/GameReveal.tsx:39` starts the loading again. Everything on the phone's home but Mates does this. Worst by far. Cure, not tried: keep `play` mounted and at rest under screens with no canvas of their own (`perf/worldCovered.ts` and `RestWhenCovered` already do the resting). Take care: the flat's own clock must stop while the map lives the minutes (`state/oneClock.ts`, `flatRunning`), and screens with their own canvas (`RaccoonStage`, the kerb) would make a second context.
2. **The phone's first opening stalls 3.2 s**, then 0.5 s. Measured. Guess: the first tap wakes the sound (`platform/unlockAudioOnFirstTap.ts`), which I measured at 0.13 to 0.25 s on the map, and the sheet's first paint; the rest is unexplained.
3. **The world is drawn at full rate behind the phone** (350 draws a second). Measured. On a phone it covers half the screen or more. Guess: drawing it less often there would give the scroll its time.
4. **The first map takes 18 s from the phone.** Measured. Guess: it includes taking the world down, the menus' one chunk (335 KB, `screens/menus.ts`), and the city worked out at once in `map/draw/city.ts` (`cityDrawing`).
5. **The map's canvas is painted in one block of about 0.2 s** at each new picture (`map/ui/mapEngine.ts:566`, `show`). Measured, in software. Tried and did not help: painting in slices with the browser made to paint after each one (more long blocks, up to 0.33 s), and two canvases on the page in turn. Our own script is sliced and small. The next idea is tiles. Try a real phone first: it may be nothing there.
6. **Shadows of the whole city are one path** (`map/draw/paintSolids.ts:169`): 22 to 33 ms in one stroke, unslowed. Measured. It cannot be cut in the middle without doubling where shadows cross.
7. **The guide's first use costs 0.39 s** unslowed (`nav/areas.ts:170`, `walkGuide`). Measured. Guess: more than a second on a phone. It could be worked out in an idle moment or kept as data.
8. Already cured: the idle map drew all of itself every game minute.

## The flatmates (`t23-mates`, `80175faa2`, UNFINISHED)

- **Works, by its own tests:** the timetable (`packages/sim/src/outings`, words in `packages/content/src/outings`), getting up, saying where he is off to, leaving by the flat's door, coming back with what he brought, a save that remembers who stayed in, the same place on street and map. On the map I have seen his face beside the player's, and the Landlord's.
- **Nobody has seen** him on the street or in the shop on a screen, his card on the map, or anything in his paws. No full gate has run. It may add a shader for the thing he carries; Market Row is over its limit.
- **Not built:** talking to him on the street, the flatmates looking at a player who owes the milk and thanking him, the lamp and the hooks standing in the flat until morning.
- **First thing to do:** the strip of eight for the Bill-Payer on Tuesday to The Green Crate (17:50 to 19:05, day 5), map and street side by side. It was promised before the rest of the week goes in.
- **The nine walks** are data. When the street or the home's building changes, `matePath.test.ts` fails. Make them anew: `OUTING_PATHS=write npx vitest run apps/client/src/world/mates/matePath.test.ts`, build the packages, run the outings tests, and put the times right with `stay`.
- **The clash** with the base in `localGame.ts` and `flatSave.ts` is resolved against `a887756ab`. In any later merge keep the base's save whole and add `stayedIn`; `oneClock.ts` must go on spreading what is already saved.

## Navigation, still open

Film the last 12 m on foot; no picture yet of "Here" or the door light in the real game (I walked it: the guide ends by itself at the counter). The wide light on the road is taken back, unfinished (`3053130e1`). The box mirrored sideways, tablet and desktop. Ferries onto `RIVER_LINE`, time left on long trips, Gull Point's ground, rain. The rest is in `nav.md`.

## How to film and measure here

- There is no graphics chip. The street takes up to a minute and a half to come in, and a raccoon walks about a metre a minute. Wait for the loading door to go; do not count seconds.
- To stand anywhere at any hour on a dev server: open `#map`, import `game/store.ts` and `world/place/placeStore.ts` **by the address the page itself loaded**, patch the clock and the place, then set the hash to `#play`.
- The street camera always looks north-west, so stand south-east of what you film.
- Two unit tests (`riverside-layout`, `reviewCamera`) fail in a sparse checkout for want of pictures. Lay `docs/refs` and `docs/screens` down from the commit and they pass.
