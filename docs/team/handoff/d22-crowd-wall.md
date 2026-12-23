# Market Row: the crowd wall, and what is left of it (22 December)

Branch `d22-crowd-wall` holds everything below. Small whole pieces leave it for `d22-clear-lens` and the like.

## Order

1. Nobody stands in the lens: `d22-clear-lens`, 8fd585924.
2. The clear lane, with the hatches and carts it needs (below: it cannot stand without them).
3. Triangles at the corner under 300,000 by day upright, looking down the street and at the shops.
4. A walk of the whole Row, the worst stalls first (`pnpm perf:row-walk`).
5. The shops wearing the new goods, The Green Crate first: its shelves hold a laundry basket with washing in it.
   Then the places, one whole place a hash: the mall, the station, Gull Point, Stillwater, Tower Quay.

## Built, with tests

- **The clear lane.** 1.48 m on every pavement at every hour. The check accepts 1.42 m, because it measures in 5 cm steps (`life/pavementLane.test.ts`). Whoever stops goes to the wall (`life/clearLane.ts`), what shops put out stands against it (`frontage/plan.ts`), and a wall opposite a zebra's waiting place stays bare.
- **Hatches and carts.** `STREET_COUNTER` in `packages/world/src/district/crowdGround.ts` is the one table. The Late Shelf and Second Thread serve through their doorway; Nail and Bucket, The Long Room and The Short Lease off a cart along the wall; the hall's four stalls are carts against the hall. The old counters filled the lane, so the lane and these go in together.
- **Nobody in the lens**, at every 20 m of both pavements (`life/lensWalk.test.ts`).
- "Feels like a busy city at 13:00" reads 2.53 people in a view, 2.53 before; 180 drawn, 182 before; at 18:00 3.13 and 206, 3.12 and 206 before.

## Not proven

- No picture yet of a hatch, a cart or a stall, and no purchase played at one.
- Triangles after all this are not measured.

## For life's merge (`t23-life`)

- **The five residents' spots** (Caretaker, Banker, Shopkeeper, Server, Student) are to be settled then, against the lane. The Caretaker was not moved. Their measurements are in `docs/team/handoff/life.md` on that branch, 41db59b13. He must still walk naturally into the Caretaker's pile, and the Shopkeeper, Server and Student are still seen talking together.
- **The busy city test** reads 2.02 there against its floor of 2.2. Do not lower the floor. First see whether spreading people along the whole street reaches it.
- **Ground height.** The light's branch and `t23-life` both raise people onto the pavement in `Crowd.tsx`. Only one may stay.
- Measure the corner again at that merge with the crowd held.

## Traps

- A corner number means nothing without the camera's heading: the camera now turns to the shops on arrival, so `spot:-45:18:105` reads 279,178 where the old one, down the street, read 364,360.
- Hold the crowd (`hold=1` in a build made by `tools/perf/tripBuild.ts`) or two readings are of two streets. Readings from before 22 December, 15:00, were not held.
- A stall measured while a test suite runs is the suite. Run the walk alone.

## The walk tool, handed over

`docs/team/handoff/row-walk.patch` applies on 8662778b1 (checked). It is not in any hash of this lane.

```bash
git apply docs/team/handoff/row-walk.patch
/home/user/lanes/heavy.sh pnpm perf:row-walk --build --dist /tmp/walk   # once a version
flock -w 7000 /tmp/roomate-render.lock pnpm perf:row-walk --dist /tmp/walk --out /tmp/walk-out --pass stalls
```

Run it with nothing else going. Only `stalls` has been run; `stand` and `views` never.

## The Row's evening (23 December)

- `STREET_GLOW` (`packages/content/src/render/citySky.ts`): the sky light's warm underside from dusk to first light. Only `StreetScene` asks for it.
- Open for spring: a street without snow gives six tenths of it, and at 21:30 his fur is then 11 of 255, against 20 in the snow. Enough while the city lies in snow.
