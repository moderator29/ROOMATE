# Handoff: districts lane (`d22-districts`), 22 December 2026, 10:25 UTC

The lane keeps **Market Row, Fern Close and Tower Quay**. Waterfront is with t23-areas; Lampside and Airport Edge are with places. t23-map draws from this lane's data and t23-areas builds with this kit (`docs/world/DISTRICTS-PLAN.md`, section 9).

**There is no score yet.** No picture of the running game shows the work below. The gate still stands: Market Row's first 30 m, day and night at 390x844, at 8 or better by the eight lines at the end, before anything rolls out.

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

- **Nothing here has been seen in the game**: glass, room light, night lamps, asphalt lift, sign text, keepers, people on the pavement, parked cars.
- **Typecheck of the last commits: not run to an end.** It was clean on the tree of `ac463917`. After the snow change it was killed twice for memory. Run it first.
- `perf:frame` not run. The aim is 150 calls and 350,000 triangles a view; the figure before this work was 149 calls and 363,000 by day. Seven buildings in full detail add to that.
- `towerQuay` far-level budget test timed out earlier under load and was not run again. Full suite, end-to-end and console check: not run.
- Awning lines are written to the sign sheet; nobody has read one on screen.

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
- `STREET_KIT.bench.seatY` is still 0.45. The raccoon's seat is about 0.30. Find who sits on it before changing it.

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
