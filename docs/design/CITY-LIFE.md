# City life (Lane 17)

Who is on the street, where they are going, what they do there, and what it costs.
Owner: Lane 17. Folders: `packages/sim/src/ai/crowd/`, `packages/content/src/city/crowd.ts`
and `crowdMotion.ts` (crowd tuning), `packages/content/src/life/` for new life tables,
`apps/client/src/world/life/`.

## What we are matching

- **`docs/refs/benchmark/2026-12-14-next-gen/ref-pedestrian-retail-street-dusk.jpg`.**
  Dozens of people in view and no knot anywhere: walkers 1.5 to 4 m apart, couples
  side by side, people seated at the terrace tables under the umbrellas, one person
  looking in a window. Lively and calm at once.
- **`2026-12-14-vehicles-residential/ref-stylised-city-street-car.jpg`** and
  **`ref-glass-towers-street-dusk.jpg`** (the founder's density acceptance frames).
  A crossing full of people, all moving, each with their own line. Pavements carry a
  few people each, spread out, never a solid row along the kerb.
- **`2026-12-14-quality-bar/ref-downtown-crossing.jpg`**, **`high-gen/ref-board-street-level.jpg`**,
  **`ref-board-commercial-plaza.jpg`**: waiting at the light, delivery and repair work at
  the kerb, a plaza with people sitting on its edges.

The founder's test for this lane: the street reads as a real city street, not a
life-sim crowd. Busy without a jam; alive without chaos; cheap far away.

## What already exists (built on, not replaced)

`packages/sim/src/ai/crowd/` is a three-tier crowd, pure and seeded:

- **far**: a count per pavement ring, nothing drawn;
- **middle**: the citizen's routine, evaluated as a pure function of the clock
  (`routine.ts`, `errands.ts`: walks cut into legs with pace changes and pauses with a
  reason: window, crossing, checking, waiting);
- **near**: up to `CROWD.tiers.nearBudget` (24) minds with needs, queues at counters,
  benches, chats.

Citizens (`citizens.ts`) have roles, workplaces and a day plan; keepers stand behind
their counters for the venue's hours; weather sets density and pace.
`spacing.ts` is the last word on where anybody is drawn; `posts.ts` (new) is where
people stand once they arrive.

## 1. Who is on the street, by district and hour

The hour curve is `CROWD_DENSITY_BY_HOUR` (share of citizens out at each hour, times the
weather's density). What each district adds on top is a **mix**: the share of each kind
of person among those out. Data shape, in `packages/content/src/life/streetMix.ts`:

```ts
interface StreetMix {
  readonly district: DistrictId;
  /** 24 rows, one per hour; shares sum to 1. */
  readonly hours: readonly Record<StreetRole, number>[];
}
type StreetRole =
  | 'commuter'
  | 'shopper'
  | 'stroller'
  | 'family'
  | 'friends'
  | 'courier'
  | 'maintenance'
  | 'vendor'
  | 'security'
  | 'tourist'
  | 'night-out';
```

| District (kind)             | 07–09                                   | 11–14                         | 17–19                      | 21–02                                    |
| --------------------------- | --------------------------------------- | ----------------------------- | -------------------------- | ---------------------------------------- |
| Market Row (market)         | traders setting up, couriers, commuters | shoppers, families, vendors   | commuters home, shoppers   | almost empty; a guard, a late courier    |
| Tower Quay (offices, plaza) | commuters in waves at the doors         | office lunch out on the plaza | commuters to the stops     | security, cleaners, a few night-out      |
| Lampside / nightlife        | empty, deliveries to bars               | strollers, tourists           | after-work drinks          | night-out groups, door staff, taxi waits |
| The Green (park, homes)     | dog walkers, joggers                    | families, benches full        | dog walkers, families home | empty, lamps only                        |
| Saltmere (beach)            | joggers                                 | families, tourists, vendors   | strollers at sunset        | a few couples                            |

Counts are not guessed: each district keeps `CROWD.population` citizens and the
measured visible count (Section 9) is the number we tune against.

## 2. Schedules and destinations

Every citizen already has a day plan of stops (`home`, `work`, `market`, `green`,
`errand`) with leave and arrive minutes. Extend, do not replace:

- **Destination kinds** gain `cafe` (sits, Section 4), `transport` (waits at a stop,
  Section 6), `photo` (stops facing a landmark, phone up), `browse` (window-shopping a
  frontage, no counter). New `StopKind` values in `content/city/crowd.ts`; each maps to
  a station kind built from the district (`packages/world/src/district/crowdGround.ts`
  owns that mapping; Lane 2 territory, requested through the coordinator).
- **Entering and leaving shops is visible.** A stay at a shop door is split: walk to
  the door, a short "go in" (the figure turns to the door and fades through the
  doorway over 0.4 s in the renderer), the stay indoors (counted, not drawn), "come
  out" the same way with a carried bag if the stop was a purchase (`carry: 'bag'` on
  the person; Lane 3 has the carry pose).
- **Shopping bags and carried things.** `CrowdPerson.carry: 'bag' | 'box' | 'coffee' |
'umbrella' | null`, set by the last stop (market → bag, cafe → coffee, rain →
  umbrella). One instanced mesh per carried kind.

## 3. Groups and families

A **group** is two to four citizens sharing one plan: the leader's plan, and each
follower at a fixed slot beside or behind (side by side for two, a loose triangle
for three, a parent with a child's hand for a family).

```ts
interface CrowdGroup {
  readonly id: string;
  readonly leader: string; // citizen id
  readonly members: readonly string[];
  readonly kind: 'couple' | 'friends' | 'family' | 'colleagues';
  /** Slot offsets in the leader's frame, metres. */
  readonly slots: readonly { side: number; back: number }[];
}
```

- Built once at `createCrowd` from the seed: 30% of citizens in a group at the market
  at noon, 45% in the night-out district at 22:00 (tuning in content).
- **Inside a group the passing gap does not apply**: members keep 0.6 m shoulder to
  shoulder, which is what the retail reference shows. `spacing.ts` reads a group id on
  the person and uses `CROWD.spacing.groupGapMetres` for a pair in the same group.
- Children: the young body from Lane 3's size table (0.72), always in a family group,
  never alone on the street.
- Groups talk (heads turn to each other on the move), stop together, and take one post
  between them at a station (the post office counts a group as one arrival).

## 4. Seated: terraces, benches, plazas

Seat first, stand second, never a clump: the same rule as Lane 1's people-in-a-place
(`docs/design/CITY-LIFE.md` Section 12, the seam). Pavement terraces (Lane 11's cafe
fronts), benches and plaza edges are seat anchors on the crowd ground
(`CrowdStation.seats: RestAnchor[]`). A middle-tier citizen whose stop is a cafe takes a
free seat; full, they stand at a post or go inside. Sitting is drawn by the middle tier
too (today only a mind sits).

## 5. Workers on the street

| Role         | Where                                 | What they do (loops, minutes)                               | Looks                    |
| ------------ | ------------------------------------- | ----------------------------------------------------------- | ------------------------ |
| Courier      | loading bays, shop doors              | park van (Lane 12), walk box to door, hand over, back; 6–9  | hi-vis tabard, box carry |
| Maintenance  | a street light, a drain, a shopfront  | cones out, kneel/reach at the fault, cones in; 30–90        | hi-vis, helmet           |
| Street sweep | pavement rings                        | slow walk with a broom along a ring                         | workwear                 |
| Vendor       | stall or cart (Lane 2's market)       | stands behind, serves the queue (keeper rule)               | apron                    |
| Security     | mall doors, bank, club door (Lane 13) | stands at a post, turns slowly, walks a short beat every 15 | dark uniform             |
| Construction | Lane 10's site                        | Lane 22 owns them; Lane 17 only routes them on the street   | hard hat, hi-vis         |

Each is a **job** in `content/life/streetJobs.ts`: a station kind, a loop of steps
(walk, stand, kneel, carry), a shift and a garment from `WORKWEAR`. The step runner is
one small machine in `sim/ai/crowd/jobs.ts`; positions only come from stations and
rings, never from scene code.

## 6. Waiting for transport

Bus stops and the rail station (Lane 14) publish stops with a shelter anchor. A
`transport` stop means: walk to the stop, take a post on its line (the post office
already builds lines), face the road, check the phone now and then; when Lane 14's bus
arrives at that stop, the people whose route it is board (walk to the door, gone),
others keep waiting. Arrivals get off and join the pavement as walkers.

## 7. Reactions to events

Every reaction is a short override on the routine, never a new plan:

| Event (source)                | Reaction                                                                     |
| ----------------------------- | ---------------------------------------------------------------------------- |
| Rain starts (weather)         | pace up 15%, umbrellas open (carry), terraces empty to doorways and shelters |
| Siren passes (Lane 12/19)     | heads turn to it within 25 m, walkers pause 1–2 s at the kerb                |
| Player runs through           | the nearest give way (already: hold rules), a glance back                    |
| Player in a car close by      | pedestrians at the kerb wait, those on the crossing hurry                    |
| Street performer, an incident | a loose ring forms at posts round it (the post office, with a cap)           |
| Night                         | mix shifts (Section 1); groups more common; nobody lingers in dark parks     |

`CrowdEvent` goes in through `CrowdStepInput.events` (pure data, from the server in
multiplayer), so a replay sees the same reactions.

## 8. Birds and animals

- **Pigeons** on plazas and market floors: flocks of 4–12, peck-walk, scatter (fly up
  and land 10–20 m away) when anybody walks within 2 m. Vertex-animated, one instanced
  mesh. Pure boid-lite in `sim/ai/crowd/birds.ts` (seeded, grid-based like the crowd).
- **Gulls** at Saltmere, gliding loops overhead.
- **Dogs on leads** with a walker (a group of one person and one dog; Lane 3's dog
  model and gaits).
- **Cats** on walls and doorsteps at dusk; asleep in the sun at noon.
- **Never** a crowd of animals; at most one flock per plaza.

## 9. Detail by distance and budgets

Adopts R-37 (`docs/IDEAS.md`), with Lane 23's harness:

| Band   | Range   | Sim                          | Drawn as                                        | Cap                        |
| ------ | ------- | ---------------------------- | ----------------------------------------------- | -------------------------- |
| near   | 0–34 m  | a mind (needs, queues, talk) | skinned or full instanced figure, blended clips | 24 minds, about 12 skinned |
| middle | 34–88 m | routine pose, posts, spacing | instanced, vertex-animated walk/idle/sit        | all visible                |
| far    | 88 m+   | a count per ring             | impostor cards or nothing                       | flows                      |

Budgets (CPU measured here, frame rate never claimed):

- Crowd step on the busiest district: **under 1.5 ms on an idle machine, under 5 ms on
  this loaded 4-CPU box** (`crowdSpacing.test.ts` holds a 12 ms ceiling so a loaded CI
  machine does not flake; the old code fails it).
- Draw calls: the whole crowd stays a handful of instanced meshes (13 today,
  `body.test.ts`).
- Triangles: under 120k for the crowd in view at the busiest hour.

## 10. Spacing and the cost: fixed (Item 2, 14 December)

**The complaint.** Market Row (seed `market-row-01`, 600 citizens, viewer at the
district centre): two people standing still half a metre apart, piles of up to 19 at one
stall, and a tick 15 to 25 times the documented 0.78 ms.

**The causes, measured.**

1. Every routine ends at the station's own point ±1.3 m, so a busy stall got every
   shopper on one disc; spacing could only press the pile into a hex of bodies. That is
   the jam, and no gap setting could fix it.
2. `spaceOut` and `keepApart` checked every pair, 12 rounds each, and every person
   against all 90 blocks each round: about half a million pair checks a tick at 18:00.
3. The kept floor was only a body (0.52 m); the 1.5 m gap was an eased preference that
   walkers outran.

**The fix.**

- `grid.ts`: a uniform grid; "who is near" is nine cells. `outOfBlocks` buckets the
  blocks by a 6 m grid (cached per ground). Later rounds only revisit people who moved
  in the round before; rounds stop the moment nobody is too close.
- **Two gaps** (`CROWD.spacing`): `minGapMetres` 1.5 between two people standing still;
  `passingGapMetres` 0.8 when either is walking, queuing, seated or a keeper. Both are
  kept, not only preferred; the final rounds share a push evenly so a walker pinned
  between a stall and a stander can still get out.
- **Posts** (`posts.ts`, `CROWD.posts`): somebody who arrives stands at a post along
  the frontage either side of the door, 2.8 m apart, a cap per station kind (market 4,
  green 4, errand 3). A post must also clear every other station's posts, so stalls side
  by side share the pavement's room. Past the cap, they are inside. Somebody paused on
  the way joins a short line back along the way they came (1.6 m steps, six deep); a
  window-shopper or an early arrival with no room steps inside, a kerb waiter stays.
  A post, once held, is kept; the move onto it is eased at walking pace, never jumped.

**Before and after** (same seed, same viewer, 450 ticks at 1/30 s, sampled every 15;
measured back to back on this machine at load 7 to 9 on 4 CPUs):

| Hour  | Closest pair under its gap | Standing knots (still, ≥4 still within 3 m) | Clumps (any, ≥4 within 3 m) | Drawn     | ms / tick  |
| ----- | -------------------------- | ------------------------------------------- | --------------------------- | --------- | ---------- |
| 08:00 | 0.98 m short → 0           | 111 → 0                                     | 127 → 17                    | 199 → 119 | 16.4 → 2.2 |
| 13:00 | 0.98 m short → 0           | 26 → 6                                      | 82 → 61                     | 276 → 270 | 23.0 → 4.2 |
| 18:00 | 0.98 m short → 0           | 31 → 1                                      | 75 → 55                     | 302 → 288 | 26.2 → 4.5 |

The documented 0.78 ms was taken on an idle machine with the viewer at the busiest
stall; the 6 to 7 times speed-up here is measured old against new in the same minute.
At 08:00 fewer are drawn because the stall piles went inside the shops. The clumps that
remain at 13:00 and 18:00 are walkers passing each other on busy pavements and short
kerb lines; the 6 at 13:00 is one stretch of the market frontage where stall posts and
two kerb lines meet (next step below).

Tests: `packages/world/src/district/crowdSpacing.test.ts` (fails the old code at every
hour on gap, knots and cost; clumps at every hour), `packages/sim/src/ai/crowd/posts.test.ts`,
`spacing.test.ts` (two gaps).

**The neat street (the founder, same night: "don't make it crowded in street no much
characters and stuffs… make it organized neat street").** `CROWD.population` 600 → 210,
post caps market 4 → 2, green 4 → 2, errand 3 → 1, kerb lines 6 → 3 deep, queues 5 → 3.
All tunables in `packages/content/src/city/crowd.ts`. "A street view" is everybody
within 12 m of a door or stall (what the street camera frames), averaged over every door.
Same seed, viewer and run as above:

| Hour  | Gap shortfall | Standing knots | Clumps | In view, mean | In view, busiest spot | Drawn |
| ----- | ------------- | -------------- | ------ | ------------- | --------------------- | ----- |
| 08:00 | 0             | 0              | 1      | 0.9           | 11                    | 56    |
| 13:00 | 0             | 0              | 14     | 1.4           | 13                    | 101   |
| 18:00 | 0             | 0              | 5      | 1.7           | 14                    | 109   |

(With only the spacing fix and the full 600: in view 1.8/4.1/4.5 on average, 17/30/30 at
the busiest spot.) Shots, 844x390 first, beside `ref-pedestrian-retail-street-dusk.jpg`:
`docs/screens/city-life/before-busiest-844x390.jpg` (a solid row of about 25 along the
stalls) against `after-busiest-844x390.jpg` (eight people, spaced, one on a bench);
`before-day` / `after-day` and `before-night` / `after-night` at 844x390, and every
`after-*` at 780x360, 1180x820 and 1440x900.

**Still to do on spacing.** A kerb waiter should stop at the back of their line rather
than walk to the kerb and step back; posts for groups (one arrival); the 13:00 frontage
stretch to zero knots.

## 11. Which lane builds what

| Piece                                               | Lane                             |
| --------------------------------------------------- | -------------------------------- |
| Crowd sim, posts, groups, jobs, reactions, birds    | 17                               |
| Station kinds read off districts (`crowdGround.ts`) | 2 (requested by 17)              |
| Baked walk/idle/sit/carry clips, dog and cat        | 3                                |
| Vertex-animation textures, impostors, harness       | 23 (with 17)                     |
| Bus stops and boarding                              | 14                               |
| Vans that park for couriers, sirens                 | 12, 19                           |
| Venue terraces and seats                            | 11                               |
| Keepers and workplace staff indoors                 | 22                               |
| Lifts, escalators (Lane 10's kit, `liftCar.ts`)     | 10; 17 routes citizens onto them |
| People inside venues (`PlacePeople`)                | 1                                |

## 12. The seam with Lane 1: one rule for seats and density

Lane 1's people-in-a-place (`content/city/people.ts`, client `world/people/crowdPlan.ts`,
rendered by `PlacePeople.tsx`) and this lane's posts solve the same problem twice with
different numbers: Lane 1 keeps standers `CROWD_SPACING.minGap` 0.62 m apart with
`maxNear` 2 inside 1.2 m; the street keeps 1.5 m and a post cap. A pavement terrace is
both a street and a place, and today it would get two answers.

**Proposal.**

1. Move the two rules into `packages/sim/src/ai/place/placement.ts`, pure and seeded:
   `seatFirst(visitors, seats)` (a seat with a free neighbour first, then any free
   seat) and `standAt(spot, taken, rule)` (a post along a line or round a point, with a
   clear distance and a cap; past the cap, "elsewhere").
2. One tuning table, `packages/content/src/life/placement.ts`: `standingGap`,
   `passingGap`, `postSpacing`, caps by place kind. Indoors may use a tighter gap
   (a waiting room is not a pavement), but it is one table with named rows, not two
   files.
3. `crowdPlan.ts` becomes a thin client adapter over `placement.ts`;
   `PlacePeople` stays the one renderer for people in a place, as the main coordinator
   ruled. The street crowd's `posts.ts` calls the same `standAt`.
4. Tests move with the rules; both lanes' tests must stay green.

**Built, 14 December** (approved by the main coordinator): `PEOPLE_PLACEMENT` and `seatFirst` / `standAt` / `hasRoom` as above; `crowdPlan.ts` is the adapter, `PlacePeople` the only renderer, and `CROWD_SPACING` is retired.

## 13. Acceptance

- Market Row at 08:00, 13:00, 18:00: every pair keeps its gap; standing knots at most 6,
  clumps at most 65 (to fall as groups and kerb lines land); tick under the ceiling.
- Screenshots at 844x390, 780x360, 1180x820, 1440x900, day and night, beside the
  retail street and the two density frames: a stranger would call it a city street.
- Recorded walk-through: no band change visible, nobody pops, nobody skates.
- Cost harness: draw calls and triangles with 200 in view inside Section 9's budget.
