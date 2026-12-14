# Acknowledgements of the founder's directives

Each lane records here that it has read the directive in full and what it
commits to. Newest first.

## Lane 7 — People at work, interiors and costumes (14 December 2026, evening)

Read in full on 14 December: QUALITY-BAR.md with the 19:00 addition, the master directive
(both documents in the prompt, all 24 + 7 sections), and the reference frames `ref-*.jpg`,
`room-in-void.png` and `inside-wardrobe.png`.

What I own under it: every interior. Lane 2 owns the exteriors; we meet at the
building's walls, and my interiors use Lane 2's lighting and materials pipeline as soon
as it lands.

What changes in my work, in this order:

1. **No void, first.** Every interior stands inside its building, on its street, with
   the city around it: the storeys below, pavement, road, the terrace next door, the
   block behind, sky and haze. Windows are cut through the walls with frames and glass,
   so the outside view is the real one. The ceiling shows in section on the walls the
   camera looks at. A test fails if the camera sees void.
2. **Colliders on every furniture piece**, with Lane 6, which owns the collision bug. A
   content rule says which kinds are solid, and a test walks every interior's furniture.
3. **The interior upgrade**, to `ref-residential-street`'s modern, clean style for homes:
   cream render and dark brick, dark fascia lines, glass rails, clean edges; full-height
   walls with doors between rooms; per-style colour and material sets; modern
   furniture, plants, rugs, lamps and working TVs (the Mend's too). Flat 3B keeps its look
   unless the founder rules.
4. **Full interiors for malls, restaurants and clubs** (directive §8 and §6): atrium,
   escalators, lifts, shopfronts, food court, toilets, information desk, seating; a
   restaurant's counter, menu, kitchen, tables and the order-pay-wait-eat flow; a club's
   door, reception, bar, dance floor, lights and seating. Each place looks like itself.
5. Then the work I had in hand: work kit on sockets (parked, half done), CAST-AT-WORK,
   the construction site and the courthouse.

How I prove it: screenshots at 844x390, 780x360, 1180x820 and 1440x900 from the playing
camera, set beside the reference frames, reviewed by me before every hand-back, with the
statuses kept in `docs/TODO.md`.

## Lane 9 — Research and recommendations, high-gen reorganisation (14 December 2026, night)

Read in full: `docs/BUILD-FLOW.md`, the "High-gen reorganisation" section of
`docs/LANES.md`, and
`docs/refs/chat-prompts/2026-12-14-high-gen-architecture-brands-reorg.md` line by
line. Looked at `ref-six-category-board.jpg` and `ref-modern-duplex-street.jpg` in
`docs/refs/benchmark/2026-12-14-high-gen/`, and at the matching frames in
`docs/refs/benchmark/2026-12-14-quality-bar/`.

- **Ownership:** `docs/research/` (one reference study per category of the board),
  `docs/RESEARCH.md`, `docs/IDEAS.md` and `docs/ideas/`. Docs only, never game code.
- **Deliverables:** six reference studies (city scale, street level, commercial
  district, neighbourhood streets, nightlife, residential), each with what makes the
  reference read as high end, the three.js techniques per device tier with their
  costs, the CC0 sources with each ID checked on the source, the lanes that use it
  and a never-do list. Also a review of BUILD-FLOW for gaps, ranked as R-26 to R-34,
  then a critique of each merged screenshot round, and the Phase 4 critique.
- **Dependencies:** the coordinator, for the neighbourhood crop the board holds and
  for rulings; the lanes' merged screenshots; Lane 3's scale table and camera spec,
  which every framing critique is measured against.
- **Testing duty:** `pnpm format` and the guards green before every commit; every
  claim about the code checked in the code; every asset ID and licence checked on
  the source, not remembered; no frame rate claimed without a device.
- **Visual-quality duty:** judge every frame beside the named reference at 844x390
  first. Ask the gate's question: would anyone tell this is a life-sim?
- **First task now:** the six studies and the BUILD-FLOW review are done. Next: the
  critique of each screenshot round as the lanes merge their Phase 1 foundations.

## Lane 9 — Recommendations and research (14 December 2026, evening)

Read in full: `CLAUDE.md`, `docs/QUALITY-BAR.md`, `docs/LANES.md` ("Master
directive" and "Re-split"), and
`docs/refs/chat-prompts/2026-12-14-skyscrapers-plazas-master-directive.md` line by
line, with the follow-up directive's §1 (the recommendations reset), §13 (the
research library) and §14 (research and asset rules) as Lane 9's own sections.
Looked at the frames in `docs/refs/benchmark/2026-12-14-quality-bar/` (the
residential street, the night corner café, the plaza frames and the recordings) and
at the newest merged street shots beside them.

- **Ownership:** `docs/IDEAS.md` (the live, ranked queue), `docs/RESEARCH.md` (the
  research library) and `docs/ideas/` (the archive). Docs only, never game code.
- **Deliverables:** the archive of every pre-reset idea, kept word for word
  (`docs/ideas/ARCHIVE-2026-12-14.md`); the research library with licences as read on
  each source's own page and three.js costs measured against today's renderer; a
  ranked queue in which every item states impact, system, owning lane, dependencies,
  effort and player benefit; then, each round, a review of the merged game's
  screenshots against the reference frames with fixes proposed into the queue.
- **Dependencies:** the lanes' merged screenshots in `docs/screens/`; the coordinator
  for rulings; the founder only for money (a paid kit tier, a Meshy spend) and
  accounts (Adobe for Mixamo).
- **Testing duty:** `pnpm format` and the guards (`tools/guards`) green before every
  commit; every claim that something is or is not built is checked in the code
  first, and every licence read on the source's own page, not remembered.
- **Visual-quality duty:** recommend nothing that only looks good in one frame;
  every item is tied to what a player does, and judged against the reference frames
  at the 844x390 player-height view, not against our older screens.
- **First task now:** the reset is done (archive, research library, ranked queue
  R-01 to R-17 and carried-forward C-1 to C-7). Next: write the district kit cards
  (R-09), which Lane 2 needs before the ground and Tower Quay work spreads.

## Lane 1 — Travel and vehicles (14 December 2026, evening)

Read in full: `docs/QUALITY-BAR.md`, the frames in
`docs/refs/benchmark/2026-12-14-quality-bar/`, and
`docs/refs/chat-prompts/2026-12-14-skyscrapers-plazas-master-directive.md`
(§4 roads, §5 materials and light, §6 vehicles, §8 and §10 transport).

What Lane 1 commits to:

- **Vehicles are cars, not toys.** Glossy paint, real round wheels with tyres
  and rims, glass, mirrors, door gaps, interiors; headlights, brake lights and
  indicators that work; every model original, no badge or logo, proportions
  studied from real classes and never copied. Wheels touch the road: no
  floating, no clipping a kerb, parked cars in bays and kerbside, not scattered.
- **A vehicle the player can drive is never a static prop.** Enter, door,
  seat, steer, wheels turn, accelerate, brake, reverse, lights, sounds,
  collisions, park, exit, ownership, all through the real wallet.
- **Journeys show the price before they start.** A multi-stage journey shows
  fare, duration and transfers for each leg before the player confirms; money
  moves only after the confirmation and only through the wallet.
- **Every transport mode has a purpose and a place.** Airport (complete flow,
  check-in to reclaim), train stations with platforms, boards, tickets,
  interiors and arrivals, buses and terminals, taxis, ferries, bicycles,
  motorcycles.
- **The police station has a job.** It is a place the game sends you to for a
  reason (reporting, collecting, custody and release), never decoration.
- **Places at the quality bar.** The Mend and the airport get real materials,
  light and density, never flat colour or grey void, using Lane 2's lighting
  and materials pipeline as it lands. Every hand-back carries an 844x390 shot
  beside a reference frame, including the plaza car frame.

Known gap at the time of writing: the Mend and its props are still built from
flat-colour parts; they are re-dressed when Lane 2's material set arrives.

## Lane 1 — Travel and people in places: the high-gen reorganisation (14 December 2026, night)

Read in full: `docs/BUILD-FLOW.md`, the reorganisation section of
`docs/LANES.md`, and `docs/refs/chat-prompts/2026-12-14-high-gen-architecture-brands-reorg.md`.

- **Vehicles leave Lane 1** for Lane 12, with the lifecycle, parking and
  garages. Lane 1 had no vehicle code in progress; the vehicle items in
  `docs/TODO.md` move to Lane 12.
- **The people-in-a-place system is foundation work** and comes first: seat
  before standing, a density cap, staff who lead the player, and customers
  who queue and keep moving. Lane 11 (commerce) and Lane 7 (people at work)
  build on it, so its API is documented where it lives
  (`packages/content/src/city/people.ts`, `apps/client/src/world/people/`).
- **Nobody stands on a bed.** The founder's photograph of the Boss upright on
  a ward bed is checked on Lane 1's side: the Mend gives every bed visitor the
  bed's own `lie` anchor and the `lie` clip, never a standing clip; the
  upright body is the rig's lie pose, which is Lane 3's fix.
- **The airport, stations, hotels and ferry follow at the new level:** modern
  architecture and tall glass halls, at the scale in `content/world/scale.ts`,
  under Lane 2's pipeline, matched against the references in `BUILD-FLOW.md`.
- **The founder sees no screenshots** until the frontend sweep is done. Lane 1
  still shoots and reviews every change at the four sizes for the coordinator.

## Lane 1 — eighteen lanes (14 December 2026, late night)

Read: `docs/BUILD-FLOW.md` (eighteen lanes, machine rule) and
`docs/refs/chat-prompts/2026-12-14-next-gen-research-links-more-agents.md`
(the opening, the airport and flights section, the travel flow and the
crowd performance notes).

- Trains, the bus network and the ferry move to Lane 14. Lane 1 keeps, in
  order: people in places, the airport and flights, hotels.
- The airport is rebuilt to the next-gen references: a curved roof over a tall
  glass hall, a control tower, an apron with aircraft, car parks and a
  monorail on a viaduct. The rail link and its station are Lane 14's; the seam
  at the landside kerb is agreed in hand-backs.
- Every typecheck, lint, test, e2e and build runs through `tools/dev/heavy.sh`;
  vite runs only to shoot and is stopped afterwards.
- Hotels move to Lane 27. Lane 1 had no hotel work in progress. Lane 27 uses
  the people-in-a-place system for guests and staff; its API stays documented
  in `packages/content/src/city/people.ts`.
