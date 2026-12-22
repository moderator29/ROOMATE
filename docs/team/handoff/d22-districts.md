# Handoff: districts lane (`d22-districts`), 22 December 2026, 10:25 UTC

## Where it stands, 22 December, evening (read this first)

One agent works for the whole session now, one item at a time. The queue, in the coordinator's order: goods' final round when the base hash comes (`docs/team/handoff/d22-goods.md` on `origin/d22-goods`); the crowd wall with its clear lane, after bodies and life have landed; Market Row to 8; driving; far figures; the mall's floors; the station with people and a train; the coast; Tower Quay.

**In progress:** the triangles of cars, towers, shops, furniture and goods at the crowded corner (`at=spot:-45:18:105&hour=12&arrive=0`). 518,676 triangles and 155 calls against 350,000 and 150. One commit a kind, the same view before and after, compared enlarged. Done, tests of each passing, not pictured yet: wheels (`05715a0f4`), towers (`028213cca`), rebuilt shops (`d04a7abd4`). Next: street furniture, then the shop goods. By kind, triangles in the frame: people near 71,407; cars and bikes 67,342; people far 61,958; towers and signs 54,572; rebuilt shops and rooms 53,822; street furniture and lamps 43,115; shop goods on the pavement 30,132; road and snow 24,191; the staged four 19,415; other box buildings 17,810; hero corner 16,644; the player 12,888; signals 10,944; festoons and banners 9,664.

**Checked in full** (types, lint, 7,941 tests; one that timed out passes alone): `ac60da7fd`. Its order and what each commit is are in the log.

**Local work since, checked only by its own tests and by the type check up to `dd015384a`:** Gull Point's boats in one yard (`0ada50153`, `dd015384a`: not measured in the scene); walkers round the camera (`8c7660107`, then `572909d95`); drift, swept path and sledge track (`82605d336`: not pictured); the clear lane as data and a check (`3ebaf3f54`).

**WIP, not type checked:** Tower Quay's buildings in one call a material (`world/kit/plotBatches.ts`, which Market Row's rebuilt shops also use), its cars from the city fleet, its slabs from the plan. Its street view's panel read 475 calls once and one settled frame counted 93: the panel adds up every pass between two frames, so read it after the scene has settled.

**The clear lane.** `packages/content/src/city/pavementRoom.ts`: `RACCOON_WIDTH_M`, `PAVEMENT_ROOM.laneM` (1.48 m), and `PAVEMENT_PEOPLE` still to come. 23 metres of the Row are too narrow with nobody out, most of them at the market hall's stalls (x 30 to 47, z 19). The check does not count shop counters, pots or terrace chairs yet, nor calls and triangles along the street. Placement goes in after bodies and life: hooks in `posts.ts`, `spacing.ts`, `crowd.ts` and `passers.ts`, the rules in a file of their own.

**The residents' spots are this lane's too**, settled together with the clear lane: the Caretaker with the snow pile, the Banker, the Shopkeeper, the Server and the Student (`packages/content/src/life/residentSpots.ts` on `t23-life`, their numbers in `docs/team/handoff/life.md` there; see first whether the Caretaker was already moved 10 cm). Alone, each leaves on a 2.30 m pavement: Shopkeeper 1.25 m, Student 1.25, Server 0.45, Banker blocked by the counter, Caretaker 1.25. Two things survive the move: the player still walks into the Caretaker's pile naturally, because that is the joke, so the pile lies at the lane's edge on the likely path and never closes it; and the Shopkeeper, the Server and the Student are still seen talking together. **Order, decided:** bodies' crowd fix lands first, then this lane (limits, lane, hatches), and `t23-life` merges into it later. `residentSpots.ts` is not on the base then: these five spots are settled at that later merge. Hooks go into the crowd's files as bodies leaves them. Until `af777da0b` (far figures) has landed, `crowdBake.ts` and the crowd's files are left alone.

**The five pavement counters** (The Late Shelf, Second Thread, Nail and Bucket, The Long Room, The Short Lease) leave about 0.48 m beside a customer. **Approved:** a hatch flush in the shopfront, the customer on the pavement 0.45 m from the glass (0.40 at The Short Lease), and `stands.ts` is this lane's to edit. At the two narrow shops (Nail and Bucket, The Short Lease) what stands outside is moved or thinned; the lane is never narrowed. Not built; columns and doors not checked. The market hall's stalls still need a proposal of their own: turned to face the hall, or set back under its roof, and still a busy market.

**Not known yet:** what the brown box at the bottom left of that corner's picture is. Whether furniture between the lens and the player fades on the street (`foregroundFade.ts` is on the controls branch, not here).

The lane keeps **Market Row, Fern Close and Tower Quay**. The Waterfront is this lane's too, after the cost work (22 December); Lampside and Airport Edge are with places. t23-map draws from this lane's data and t23-areas builds with this kit (`docs/world/DISTRICTS-PLAN.md`, section 9).

**First pair taken 22 December, 10:39 UTC: day 5, night 4.** `docs/screens/d22-districts/row-day-390x844-v1.jpg` and `row-night-390x844-v1.jpg`. Nothing rolls out before the pair is 8.

Measured with `perf:frame` on the same stand, middle of the spread, mid tier, before the bench was recut: day 141 calls and 657,480 triangles; night 152 calls and 609,901. The limits are 150 calls and about 350,000 triangles. The largest owners by day are the street furniture (146,000), kit buildings (79,000), kerb snow (75,000) and frontage (66,000). Every eased box in the street furniture is 108 triangles.

## Done, and what proves it

| Work                                                                                                                  | Proof                                                                                                                                                    |
| --------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Dark shard in the snow bank: the row stride was one short, so every row was laced a point round                       | `kerbSnow.test.ts` 8/8; its two shape tests failed on the old code                                                                                       |
| Snow bank crumbled, lower, with thrown clods                                                                          | same 8/8, after the last tuning; shape seen in the CPU preview only                                                                                      |
| Seven Market Row buildings on the kit, both sides of the road; two to four storeys over the shops (Number 14 has six) | `kitBuilding.test.ts` 6/6: footprints, and under 14,000 triangles a building in full. About 75,000 for all seven, counted in node before two small trims |
| Furnished rooms behind the glass, 3 m deep                                                                            | `kitRoom.test.ts`; seen in the CPU preview                                                                                                               |
| Lamp pools do not overlap; signal heads are not slabs                                                                 | `streetLight.test.ts`                                                                                                                                    |
| Counters laid out by trade, slatted crates, tufted planters, awning lines                                             | kit, frontage, city and FacadeLife tests: 70 of 71                                                                                                       |

The one that failed, "halves the relief, and leaves every painted wall standing", hit its 5 s limit at 6.2 s on a loaded machine. It was not run again.

## Not proven

- Full suite, end-to-end and console check: not run. Typecheck of the merged tree is clean, and the two tests that had timed out pass (the Tower Quay one in 4.6 s of its 5).
- Motion on the Row: only stills have been looked at.
- The recut bench has not been seen in the game.

## Commands

```bash
pnpm install && ROOMATE_HEAVY_SLOTS=1 tools/dev/heavy.sh pnpm exec tsc --build
pnpm --dir apps/client exec vite --port 5271 --strictPort --host 127.0.0.1 &

# The owed pair, then the pavement. Each quoted group is one hold of the lock.
bash docs/team/handoff/d22-districts/shoot.sh /tmp/d22/v1 390x844 \
  'day|/|at=corner-shop&hour=11;night|/|at=corner-shop&hour=22' \
  'pave-day|/|at=spot:-46:18.6:90&hour=11;pave-night|/|at=spot:-46:18.6:90&hour=21'

# Shapes in five seconds, without a browser
bash docs/team/handoff/d22-districts/preview.sh /tmp/d22/shape \
  "-46.5 2.1 18.5 -30 1.5 17.2 55" day "-30 2.1 31 -44 2 18 60" night

flock -w 1500 /tmp/roomate-render.lock pnpm perf:frame --base-url http://127.0.0.1:5271 --scenes street-day,street-night --check
```

Put the pair beside `docs/screens/d21-frame/street-day-390x844-after.jpg` and `street-night-390x844-after.jpg`: same stand, same hours. `at=spot:<x>:<z>:<degrees>` stands the player anywhere.

## Traps

- `tsx` reads `packages/content` from `dist`; vitest reads `src`. After changing content, build it or the preview shows old numbers.
- `page.goto: Page crashed` has been memory each time. Check `free -g` for 4 GB, then retry.
- Do not edit client code while a shot is loading: the hot reload spoils it.
- `kerbSnow.test.ts` limits how steep an end may be (`steepest: 1.15`). More crumb or lump breaks it; lower those numbers, not the limit.
- `MARKET_ROW_REBUILT` drives the street wall, the signs and the box dressing. A building added there loses its wall, fascia and roof plant together. Its wall boxes also leave the camera blockers; the layout's own blocker for it stays.
- Nobody sits on the street furniture's benches: `MARKET_ROW_LAYOUT` leaves the generator's benches out, so the crowd's ground has no bench seats. Seat people at `STREET_KIT.bench.seatY` (0.30, `streetBench.test.ts`).
- `shoot-street.ts` once saved the loading card as a finished picture. It now waits for the card to go and fails if it does not. Still open every picture.

## Next three steps

1. Typecheck, take the pair, look, score by the lines below, send both pictures with the lowest line named. Fix that line and shoot again until it is 8.
2. `perf:frame` on the same stand; if it is over, cut the far side of the road to the far level first. Then roll the kit along the rest of Market Row and Fern Close.
3. Tower Quay: walking crowd and traffic, a door out of Tern House, sound bed, winter dressing, then pictures at the playing sizes.

## The eight lines (the lowest is the score)

1. First glance: one clear subject, strong light direction, real darks and brights.
2. Density: foreground, middle and background chosen on purpose; no bare stretch a third of the screen wide.
3. Material: each reads as itself; bevels, contact shadows; nothing floats or cuts through.
4. Life: at least three things move by themselves.
5. Motion: every arrival, change and leave is eased.
6. Interface: one type scale, one spacing scale, one gold action; nothing overlaps at 360x740.
7. Identity and humour: one detail makes you smile.
8. Uniform: not cheaper than the best screen we have.

## Only in /tmp until now

The two scripts beside this file. Nothing else in the scratch folder is needed.

## 22 December, 14:30: Market Row goes in alone

- Market Row's cut is on the base in its own commits: `bfa027e34` (the row), `97b8064d0` (nothing hangs over the road), `da5bb982d` (Tower Quay as data), `dc059a26e` (joined with the base). This branch now holds the same tree.
- **Tower Quay is `listed` again.** Its scene is still here (`apps/client/src/world/towerQuay/`, seen with `districts.html?district=quay`), and nothing opens it. The lines that opened it (FlatGame, travelWorld, PlacePanel, destinations, places) are in `80d5f43c1`; bring them back when its counts and its winter are done.
- **The day Tower Quay opens** (only when it scores 8 and is inside both limits): on the city map it is one word, its status in `city/riverside-layout.ts`, and the two tests that say it is still listed change the same day. Session D tried it on the map's branch and nothing else failed over it.
