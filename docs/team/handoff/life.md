# Handoff: city life (lane `life`, branch `t23-life`)

Wound down on 22 December. Eleven residents live on Market Row by a timetable: they notice the
player, say hello, remember, object and forgive. How it is built is in `docs/team/t23/life.md`.

## Done

| Hash                      | What                                                                                                      |
| ------------------------- | --------------------------------------------------------------------------------------------------------- |
| `887ec859c`, `5c93c6725`  | `footwayHeight` and `streetHeight`. On the base already.                                                  |
| `a32ee6578`               | Residents by their approved names, no flatmate as a stranger, a corner kept clear by rule                 |
| `133cc10ee`               | "Start again" clears what the residents remember                                                          |
| `1e00bc35a`               | The crowd drawn at the height of the ground; the sweeper's pile; the Banker points, the Cook has an onion |
| `0f63b87b0`               | `zebraRoutes` and `stationBustle` no longer fail on a busy machine. Stands alone.                         |
| the commit with this file | Lines by the clock, the long look, `population` back to 450                                               |

The coordinator gave the eight frames 7 out of 10: `docs/screens/t23-life/pile-eight-frames.jpg`,
taken before the last commit. They show the old wrong lines, and not the long look at the feet.

## Known faults

1. **One test fails, and it was left failing on purpose.** `packages/world/src/district/crowdSpacing.test.ts`,
   "feels like a busy city at 13:00": 2.02 people in a view, and the floor is 2.2 (8% short). It
   passed at 525 people. At 450, keeping people off the residents' corner costs that much. The
   ruling was not to raise the number and not to weaken the test. Session E's limits settle it.
2. **The season's lines are written and not switched on.** "The same snow" and "The same leaf" are
   said only when the street says whether there is snow. That is two lines: `snow: snowCrew` in
   `CityLife.tsx`'s call to `stepCrowd`, and `snow` on `CrowdStepInput`, passed to `stepReactions` in
   `crowd.ts`. Both files were closed to new work. Until then he says "Every day. The same pile."
3. **The player's slipper is under the pavement** in the last two frames. That is the ground height,
   not the walk: the player is drawn at 0 and the paving is at 0.14 m. He stands at x -6.5, the
   paving begins about x -6.8, and his back foot is over it. The walk lane's raise mends it.
4. Nobody has seen the long look, the Banker pointing or the onion in the running game.
5. The saved memory is per device. Nothing was run on a phone, and no motion was recorded.

On this commit: whole-repo typecheck clean, lint clean on the changed files, 508 of 509 tests in the
crowd and resident suites pass. The full suite, the production build and the browser specs were not run.

## Merging

Order: the new base, the bodies lane's crowd hash, this branch, then session E's limits
(`pavementRoom.ts`, one line each in `posts.ts`, `spacing.ts`, `crowd.ts` and `passers.ts`).

Test merges on 22 December, at `0f63b87b0`. Clean on the base `3b3db7284`. Clashes with the new
light and Market Row (`d21-frame` `711d5afb9`, `d22-districts`):

- `venue/stands.ts`: they add `spot:`, I add `kerb:`, which does the same. Keep theirs, drop mine,
  and say `spot:` in the shots.
- `world/life/passers.ts`: keep all of theirs (waiting places, `inViewM`, `roundPlayer`, `shown`,
  `look`). In the choice of a place to start, add `|| isQuiet(sample)` to their first `continue`.
  Add `yielded`, `quiet` and `townsfolk` to the step's input again.
- `world/life/passers.test.ts`: keep both sets of tests and both import lists.
- `world/life/CityLife.tsx`: imports, plus one block. They already make `roads` and `height`: use
  those and delete my `groundAt`. Keep `streetGround(...)` for the crowd's ground, since it carries
  the seats the residents sit on.
- `world/life/Crowd.tsx`: they take the height from `useGround()` for the shadows only; I take it as
  a prop for bodies, seats, props, bubbles and shadows. Keep one source: use their `useGround()`
  where my `groundAt` prop is, delete the prop, and keep `standing.ts`. Never add both.

With the bodies lane (`d21-bodies`, unfinished when read):

- `packages/sim/src/ai/crowd/crowd.ts`: keep both import blocks. Their call to step people aside
  takes `input.cast, blocks, ways`; give it `[...(input.cast ?? []), ...pilesOf(reacted.people)]`
  first, or people walk through the pile.
- `CityLife.tsx`: use their `givenRoom(...)` and `andTownsfolk(...)` for `cast`, add
  `pilesOf(residents)` to the passers' one, and keep my `player`, `yielded` and `quiet`.

**What of `RESIDENT_ROOM` goes.** Nothing because of `pavement.ts` or `givenRoom.ts`: they keep
people out of walls and off the player, which is another job. When E's limits are in:

- Drop `groupsEach`, `nearM` and `throughSize`, with `yielded` and `townsfolk` in `passers.ts`.
  Those are how many, and E counts residents first.
- Probably drop `cornerM`, `strollBy` and `slackMinutes` with `cornerKeeper`. Try
  `corner.test.ts` without them first.
- Keep `quietM` (nobody stops or starts beside a resident), `ownFaceM` (nobody else wears a
  resident's face near them) and `changeSideMps`.

## Spots

He has not been moved: the Caretaker is at (-8.2, 7.2) facing +z, his pile at (-8.2, 8.35), 0.46 m in
radius. That is already 0.3 m nearer the wall than in the frames.

"Spots against the 1.48 m clear lane, measured by session E, each alone. The pavement there is 2.30 m deep. The limits are in packages/content/src/city/pavementRoom.ts at 3ebaf3f54 on origin/d22-districts (unfinished; read the file, do not merge the branch).

- Caretaker at (-8.2, 7.2): 1.25 m left. He needs about 25 cm towards the wall, and his snow pile must be out of the lane too; it was not counted.
- Shopkeeper 1.25 m left. Student 1.25 m. Server 0.45 m. Banker 1.45 m, without counting the counter.
- At the Server's spot street furniture leaves only 1.50 m with nobody there.
  Session E moves them. What must survive the move: the player walks into the pile naturally, and the three on the terrace can be seen talking together."

The spots are in `packages/content/src/life/residentSpots.ts`. `residents.test.ts` says if one lands in
a wall, on the road or away from its seat.

## Cost

Phone tier, 390x844, software rendering, one page load each. Base `3b3db7284`; this branch with
`population` at 450. Triangles and calls count; the script times are from a busy machine and only
say that neither is plainly slower. They are not a frame rate.

| View                               |             | Draw calls | Triangles           | Script a frame |
| ---------------------------------- | ----------- | ---------- | ------------------- | -------------- |
| Crossing by The Green Crate, 13:00 | base        | 122, 123   | 315,000             | 24, 27 ms      |
|                                    | this branch | 119, 120   | 289,000 to 290,000  | 28, 23 ms      |
| Pavement by Second Thread, 12:00   | base        | 120, 123   | 308,000 and 339,000 | 32, 29 ms      |
|                                    | this branch | 119        | 293,000             | 37 ms          |
| Crossing, 844x390                  | base        | 132        | 519,000             | 21, 25 ms      |

- This branch was no heavier than the base in both upright views. It draws fewer people there, since
  a resident keeps some of the passers-by in. The cost of one person was not measured on its own.
- **This is not session E's worst corner.** I stood at their spot, (-45, 18), but my shots leave the
  camera at 45 degrees and theirs (`spot:-45:18:105`, 518,676 triangles) is turned to 105. Measure
  that view on both before the merge.
- Not measured: this branch sideways, and a third busy spot. The second reading by Second Thread on
  this branch was thrown away, because the page had reloaded.
- Before the new walk was merged, at `bb4f351fa`: 112 to 114 calls, 309,000 to 334,000 triangles, from
  another spot.

## Not started, and who waits

- **Snow banks.** Can a resident or a passer-by stand in one? Not checked. Read `bankStretches`,
  `bankProfile` and `kerbGaps` in `apps/client/src/world/winter` at `dc059a26e`. The bank lies on the
  road side of the kerb and reaches `KERB_SNOW.bank.overKerbM` over it, so the people at risk are
  those pushed to the kerb's edge, by the pile for one.
- **The Damp Biscuit** (areas waits): its place is `mainland/riverside/the-green`, on `t23-areas` at
  `73cd48052`. A keeper on the rota, 8:00 to 18:00 every day, and four regulars on Saturday and Sunday:
  - The Student, 9:30 to 11:45, `stove-seat`, asleep on a book
  - The Meter Man, 12:50 to 16:30, table `stove`, left, watching the stove
  - The Tech Bro, 14:00 to 16:45, table `park`, right
  - The Banker, 15:00 to 17:15, first at `served`, then table `stove`, right, with The Meter Man

  Seats come from `greenCafe.ts` (`GREEN_CAFE_STANDS`, `cafeSeat`). A resident's ride there needs a
  spot marked `away`, and the crowd draws residents on Market Row only.

- **The street moment for two:** The Shopkeeper's bag splits while The Server reads out the list.
- Seen and not mine: the HUD says "Nobody about" beside a busy street, because it counts players.
  Keepers and staff in `WORKERS` are approved models with personal names. The Caretaker's rota at
  Number 14 there disagrees with his week here.

## Next step

Merge in the order above, switch the two season lines on, then take two frames of the pile in the
new light and look at the long look.

## To run and film it

```
npx --prefix apps/client vite apps/client --port 20138 --strictPort
LIFE_SWIPES="60:0" LIFE_STORY="until=caretaker:sweep|goto=-6.4:9.6|goto=-8.2:8.4;until=caretaker:sweep:stare|ms=2500|until=caretaker:sweep:object;ms=1200|until=caretaker:sweep:sigh;ms=1200|goto=-6.3:10.0" \
  flock -w 1500 /tmp/roomate-render.lock timeout 170 \
  npx tsx tools/dev/life-shots.ts 20138 <outDir> pile "at=kerb:-4.7:11.4:206&hour=12.8&weekday=0" 390x844 6 500
```

The head of `tools/dev/life-shots.ts` explains the parts of a story. A turn takes 110 to 170 seconds,
most of it loading. In play: the side street by The Green Crate, between 12:24 and 14:24.
