# Acknowledgements of the founder's directives

Each lane records here that it has read the directive in full and what it
commits to. Newest first.

## Lane 5: design system v2 and the reorganisation (14 December 2026, night)

Read line by line: `docs/BUILD-FLOW.md` (the master plan, which wins over
older plans), the "Additions to every lane" and Lane 5 sections of
`docs/LANES.md`, `docs/refs/chat-prompts/2026-12-14-high-gen-architecture-brands-reorg.md`,
and his photo `docs/refs/founder-bugs/2026-12-14/boss-standing-on-ward-bed.jpg`
(the HUD too big, "Playing offline" taking a whole row).

- **Ownership now:** design system v2 (tokens, the kit in `ui/`, `styles/`),
  the HUD, the opening, and every other screen first page to last. The map
  and the destination registry move to Lane 15, which builds on the v2 kit;
  Lane 5 had no map work in progress to hand over.
- **The ruling, applied:** keys 40 px to the eye (36 on a phone held
  sideways) inside a 44 px touch area drawn as an invisible `reach` margin;
  icons 18 px with one stroke; chips 28 px; text never under 14 px; the
  neutral base with place colour as the accent; the HUD under 10% of
  780x360, held by `tests/e2e/hud-layout.spec.ts`.
- **Deliverables, in order:** (1) foundation: v2 tokens and kit, and the HUD
  under 10%, published early for Lanes 4, 12 and 15; (2) the sweep, every
  screen first page to last: opening, menu, creator, pause, settings, phone,
  wallet, inventory, jobs, housing, travel, help, loading, empty and error
  states, and the dealership screens for Lane 12.
- **Testing and visual duty:** gates through `tools/dev/heavy.sh`; shots at
  the four sizes for Lane 5 and the coordinator only; the founder sees the
  finished sweep once.
- **Doing now:** the foundation hand-back.

## Lane 5: frontend transformation (14 December 2026, evening)

Read: QUALITY-BAR.md including "Added 19:00", and both documents of the
master directive, with the second document's §2 (visual direction), §7 (the
world map), §8 (travel as one system), §9 (frontend product-wide) and §13
(research library) read closely, and the first document's §9 (map and
destination navigation) and §13 (complete frontend redesign).

- **Ownership:** the design system (tokens, the container kit, the context
  theme layer, icon and state rules), the in-play HUD, the opening and first
  seconds, the map as a navigation product (its interface; Lane 1 owns the
  journeys themselves), and every other screen including the vehicle
  dealership and character creation.
- **Deliverables, in order:** (1) the neutral design system, applied through
  the tokens so every lane follows (done tonight, see below); (2) the compact
  contextual HUD under 15% of 780x360, contextual actions only, hide toggle,
  customisable layout with reset, opacity and size; (3) the first seconds:
  live world camera, animated identity, returning and first-time flows,
  skip; (4) the map per the directive's flow: opens on the player, search,
  categories, zoom levels with clustering, district/landmark/business panels
  with distance and time, Go here, a confirmation step, transport options
  with fare and transfers for multi-stage routes, route line, arrival
  reflected in world and map; (5) every other screen: character studio,
  phone, wallet, messages, inventory, shopping, settings, notifications,
  dealership with a rotating 3D preview, compare and specs.
- **Dependencies:** Lane 1 for journeys, fares and the route graph the map
  plans over; the world lanes for district and place ids (the theme layer
  reads them); Lane 2 for weather and the hour the HUD shows.
- **Testing duty:** `pnpm typecheck`, `lint`, `format:check`, `test` green
  before each hand-back; `tests/e2e/hud-layout.spec.ts` holds the HUD's
  coverage, overlap and touch-size rules at the four playing sizes; guards
  for colour literals and hand-drawn containers.
- **Visual-quality duty:** screenshots at 844x390, 780x360, 1180x820 and
  1440x900 for every change, in `docs/screens/<area>/`, looked at beside the
  reference frames before reporting.
- **Doing now:** the neutral base. The surface tokens are charcoal and
  near-black, type off-white and grey; the one important key is off-white on
  charcoal instead of yellow; gold is `--c-earned` and used only for coins,
  grades, milestones and the jar; purple is `--c-identity-*` and used only
  by the wordmark and the boot screen; the context theme layer now tints the
  accent only (choice marks and edge rules, place headers, markers). Then the
  compact HUD hand-back, then the map flow as the directive describes it.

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
