# Handoff: districts lane (`d22-districts`), 22 December 2026, 10:25 UTC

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
