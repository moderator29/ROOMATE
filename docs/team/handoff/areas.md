# Handoff: new areas (`t23-areas`)

22 December 2026. The Green and The Damp Biscuit are built and in the game. **The branch must not go to the base whole until Market Row's cost, below, is settled.** The lane page is `docs/team/t23/areas.md`.

## 1. Why this branch makes Market Row heavier

**Not the park.** The Green, its people and its cafe are not mounted on Market Row at all: the list of drawn components there has none of them. The weight is session E's Market Row rebuild from `d22-districts`, which this branch has carried since its first day, when it merged `f0ecdac2`. The base does not have that rebuild.

Base is `3b3db7284`, branch is `7416fcd1f` (`73cd48052` plus the tub lane, which the Row does not use). Winter, medium tier, 13:00, triangles a frame. The same view varies by about 20,000 between runs, because the crowd and the traffic move.

| Spot        | Size    | Base    | This branch | More     |
| ----------- | ------- | ------- | ----------- | -------- |
| corner-shop | 390x844 | 325,406 | 476,899     | +151,000 |
| corner-shop | 844x390 | 537,252 | 705,877     | +169,000 |
| square      | 390x844 | 224,650 | 293,418     | +69,000  |
| square      | 844x390 | 342,862 | 429,043     | +86,000  |

By part, at corner-shop 390x844, measured by hiding one component at a time:

| Part                                           | Base   | This branch | More    | From                     |
| ---------------------------------------------- | ------ | ----------- | ------- | ------------------------ |
| `StreetFurniture`: lamps, benches, bins, heads | 14,000 | 151,000     | 137,000 | `f0ecdac20`              |
| `KitStreet`: rebuilt shops and their rooms     | absent | 71,000      | 71,000  | `1e2a05b48`, `f0ecdac20` |
| `TrafficSignals`                               | 11,000 | 31,000      | 20,000  | `f0ecdac20`              |

The parts add up to more than the difference, because the kit replaces older buildings and because each figure moves with the crowd.

At the corner by Second Thread (`-45, 18`, facing 105, 12:00):

| Size    | Base    | This branch | More     | `StreetFurniture`, base to branch | `KitStreet` |
| ------- | ------- | ----------- | -------- | --------------------------------- | ----------- |
| 390x844 | 323,074 | 486,676     | +164,000 | 37,000 to 120,000                 | 50,000      |
| 844x390 | 476,972 | 684,172     | +207,000 | 6,000 to 166,000                  | 56,000      |

Session E's 518,676 for this corner is not the base's figure, which is 323,074 here; it was probably taken on a branch that has the rebuild. I did not check.

The cause inside `StreetFurniture.tsx`: every bench slat, bin rib and signal hood is merged into the street at full detail, near and far alike. There is no plainer shape for distance.

**No fix is made and no test is written.** The files are session E's. Two ways out, for the lead to choose:

1. `d22-districts` goes to the base first, with a plain far shape for its furniture; then this branch adds almost nothing. Its tip `3aedaee13` has changed the same files since, and I did not measure it.
2. Only The Green's own commits go to the base, by cherry-pick, the way the planting ones did. They are listed in section 2.

Do **not** put Market Row back with a revert on this branch: a later merge of `d22-districts` would then silently leave its rebuild out.

To measure again: stand at the spot with `placeAt` from `world/place/placeStore.ts`, call `window.__roomateBudget.sample(3)`, and hide a component's objects to see its share. `?debug=1` also gives `window.__roomateStreetCost()`.

## 2. Done

Session E's commits end at `f0ecdac20`; everything after it that is not a merge from the base is this lane's:

- The Green, summer and winter: `e3ff237a0`, `3668f0409`, `714b27525`, `6b1604ce6`, `e4cc8f319`, `993020cb7`, `281b0719e`, `ea119d784`, `35292767f`
- Planting lit from both sides: `8f651cb1a`, `98d97e40e` (already on the base)
- The Damp Biscuit: `994700369`, `8c0318c15`, `94ceb7b93`, `efe9d8be1`, `73cd48052`. Ordering "Tea, hot" for 6 was bought in the running game.
- The tub's skating lane: `7416fcd1f`

## 3. Does it report ready?

Run in the game on 22 December, 390x844, software rendering:

| Arrival                              | Result                     |
| ------------------------------------ | -------------------------- |
| The Green, first time                | opens, 10.1 s              |
| Back on the street, then back again  | opens, 7.6 s               |
| After "Try again"                    | opens, 8.4 s, with the fix |
| Put down on the deck, same place     | stays open                 |
| Walking on the deck, up to the doors | stays open the whole time  |

- `WorldWarmUp` is mounted in `world/theGreen/GreenPlay.tsx`; it calls `worldReady` (`perf/WorldWarmUp.tsx`, `finish`).
- The cafe is part of The Green, so there is no second door to open. My test walk stopped beside the doors, so the step through them is proved by the path test, not by a walk in the game.
- **A fault, found by reading and fixed:** "Try again" sets the world back to its start (`retry` in `placeStore.ts`), but The Green was not built again, so its door would have stayed shut. The street has `key={tries}` on its `Suspense` in `game/FlatGame.tsx`; The Green had none and now has it. I did not run the old code to see it fail, and **there is no test for it yet**. Tower Quay and the coast should be checked for the same line.

## 4. The black specks on the runner

Not a drawing fault. They are the wet footprints I put there: small dark soft squares, one a step, from the doors to the stove (`C.trail`, drawn by `floor` in `world/theGreen/cafe.ts` with `contact`). They have no shape, so they read as dirt. The snow outside already has real prints: `world/theGreen/tracks.ts`, `trackAt(..., 'duck')`. Draw those, dark and glossy, leading to the duck at the stove.

## 5. The tub's skating lane

`GREEN_RINK`, `packages/content/src/districts/kit/greenRink.ts`. The games lane has these numbers.

- `lane`: 128 points `{ x, z, width }`, closed, in skating order, 148 m round, 5 m wide and 5.6 m by the hole. It starts 5 m off the jetty's end. The tightest turn is about 3.4 m radius, by the hole. The left bank and the bridge are the long straight, about 35 m.
- `hole`: radius 2 m; the lane's middle passes 4.2 m from its rim.
- `islet`, `boxes` (deck, jetty), `boarding` (four places), `ice` (-0.32).
- The bridge has no posts in the water. By arithmetic, not by driving, a tub and its rider pass under it, and a sail does not.
- Still to do: draw tubs and up to ten extra ducks from lists the game writes, and tie up the four tubs that skate now while a game runs. Agreed with games: tubs `{ x, z, facing, lean, speed, riders, ducks }`, ducks `{ x, z, facing, doing }`.

## 6. What the cafe needs for 8

The coordinator and the lead scored it 7. In their order:

1. Lower left of the upright frame: bring the near table and stool in, or let something live there. Not clutter.
2. The stove wholly in frame, its fire lit and warming the wall. The fire is `kit.glow` in `cafeStove.ts`; its light is in `CafeLight.tsx`.
3. Lighter, less streaked boards: `honey` in `greenMaterials.ts`.
4. Real prints in place of the specks.
5. Sideways under 300,000 triangles; it is 304,392. Upright is 256,235.

His dull back is **not** the cafe's to fix; it is with the bodies work. What I found, by reading: the player's fur takes the flat's green-walled reflections in every place (`createRoomEnvironment`, set in `scene/CharacterRig.tsx`), at 0.45 out of doors, while the crowd takes the place's own sky. The Boss is also darkened to 0.42 (`CHARACTER_LIGHT.grade.exposure`, `packages/content/src/stage.ts`), which the crowd's copy of him is not.

## 7. Not done

- **The page on the duck queue, the jog and the picnic does not exist.** What is agreed: joining the ducks' queue and being let in; jog and picnic are something small to do, no timer, no grade. The queue's places are `queueAt` in `greenPlan.ts`, 24 ducks, from the data.
- The Green's arrival again under the new light, once it is on the base: in `GreenScene.tsx`, `hours` becomes `lightHour(minuteOfDay / 60)`. Until then the lead's 8 is for everything but the light.
- Night with pools of light; The Green's own door picture (`docs/design/ARRIVALS.md`); the islet and bridge walkable; a sledge track; a shower cap for the bather; tub hire.
- Nobody has looked at Market Row, the coast and Fern Close after the planting change.

## 8. Lampside, the next place

Nothing is built. The plan: one street corner first, at night, judged at 390x844 before anything else.

- **Look:** `docs/design/NIGHTLIFE.md`: Lantern Parade meets Late Lane at Small Hours' corner; a lit ground floor under a dark mass, wet asphalt, one colour per building.
- **Already built, on a page of its own (`nightlife.html`):** `apps/client/src/world/nightlife` (street, fronts, signs, the Deep End's front and hall) and `world/duskCorner`.
- **Venues and hours:** `docs/world/BRANDS.md`: The Deep End, Half Measures, Tilt Hall, Thin Air, Loud Neighbours, Small Hours, Ember Wing.
- **How to make it a place:** copy `GreenPlay.tsx`: its own canvas, `WorldWarmUp`, `key={tries}` in `FlatGame.tsx`, `DRAWABLE` in `map/travelWorld.ts`, the plot open in `riverside-layout.ts`. Then check it reports ready, as in section 3.
- **Ask first:** games2, whose queue, door and bar must be this same street; games, for Tilt Hall.

## 9. How to run it

- `pnpm dev`, then in the browser `?at=corner-shop&hour=15&season=winter&debug=1#play` and take the map to The Green, or call `usePlace.getState().placeAt(THE_GREEN, GREEN_PLAN.arrival)`.
- The cafe's judged view: `greenHouse().world(...GREEN_CAFE.entry.at)`, facing `greenHouse().turn + GREEN_CAFE.entry.look`.
- Tests: `npx vitest run apps/client/src/world/theGreen`, 24 of them.
- Proofs: `docs/screens/t23-areas/`.

## 10. Who waits for what

- **games:** the tub and duck lists drawn (section 5).
- **life:** will add four weekend regulars. Seats are `cafeSeat` and `GREEN_CAFE_STANDS` in `greenCafe.ts`; the place is `mainland/riverside/the-green`. The keeper's hours, 8:00 to 18:00 every day, are agreed and life's to add. Townsfolk hold the seats until then, and give each one up when its resident comes.
- **session C:** the "Order here" pill, off the screen at the bottom left in every place that has a counter.
- **sound, later:** stove, urn and cups in the cafe; blades and an impatient queue on the lake.
