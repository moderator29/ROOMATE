# Acknowledgements of the founder's directives

Each lane records here that it has read the directive in full and what it
commits to. Newest first.

## Lane 4 — Phone, social and creator (14 December 2026, night)

Read in full: `docs/BUILD-FLOW.md`, the new end of `docs/LANES.md`,
`docs/QUALITY-BAR.md` (including "Added 19:00"),
`docs/refs/chat-prompts/2026-12-14-high-gen-architecture-brands-reorg.md` and the
interface sections of
`docs/refs/chat-prompts/2026-12-14-skyscrapers-plazas-master-directive.md` (§9
frontend, §13 complete frontend redesign, branding and colour), with the rest of it
read for context.

- **Ownership:** the phone (inbox, direct messages, groups and invites, contacts and
  presence), daily streaks and the notification system, the character studio, and
  the content of the main menu and the pause hub. Folders: `hud/phone/`, the
  creator and menu screens, `content/phone`, `content/social`, `sim/phone`, and the
  phone and group handlers on the server.
- **Deliverables:** a real inbox where every conversation shows who, last line,
  time, unread count and presence; direct messages and groups between players,
  moderated and validated on the server; streaks with milestone rewards granted
  once through the real wallet; a premium character studio (large lit preview,
  rotate, zoom, categories, saved looks, wearables on sockets) that is not an
  adjusted form; menu and pause content, compact.
- **Dependencies:** Lane 5's design system v2 (I build on its components as they
  land, and on its tokens where a component has not shipped, flagged in my
  hand-back); Lane 3 for the phone-in-hand animation (the hook
  `usePhoneInHand()` is ready) and for socket fitting; Lane 2's lighting for the
  studio stage; the coordinator before anything touches Supabase.
- **Testing duty:** typecheck, lint, format and tests green before every hand-back;
  sim and server tests for every rule; Playwright at the four sizes, including a
  two-player run against a real server for messages and groups.
- **Visual-quality duty:** the neutral base (near-black, charcoal, white), place
  colour only as accents, gold only for things earned; controls 36 to 40 px to
  the eye in 44 px touch areas, 18 px icons, text never under 14 px; every
  screen finished and consistent, looked at beside the reference before hand-back.
  The founder sees nothing until the sweep is done.
- **First task now:** finish the phone on the neutral, smaller base (inbox, DMs and
  groups), then the character studio.

## Lane 12 — Vehicles, traffic and parking (14 December 2026, late night)

Read in full on 14 December: `CLAUDE.md`, `docs/BUILD-FLOW.md`, Lane 12 in
`docs/LANES.md` (with the eighteen- and twenty-four-lane updates),
`docs/QUALITY-BAR.md`, `docs/design/VEHICLES.md`, `docs/VEHICLE-CONTRACT.md`,
the founder's high-gen reorganisation and frontend transformation prompts
(§5 the vehicle lifecycle, §9 vehicle presentation), the skyscrapers master
directive §6, and the references `ref-plaza-car.jpg`,
`ref-downtown-crossing.jpg`, `ref-residential-street.jpg`,
`ref-rainy-downtown-taxi-sportscar.jpg` and
`ref-airport-tower-terminal-rail-carpark.jpg`.

What Lane 12 commits to:

- **Cars on real roads, at the reference's level.** Glossy clearcoat paint,
  real glass, round wheels that turn and steer, lamps that light: head, tail,
  brake, indicators and the taxi sign, glowing at night. Every design is
  ours; no badge, no real car's likeness.
- **Traffic that obeys the street.** Lanes, junctions, traffic lights,
  stopping at the line for a red or a raccoon, parked cars in bays and at the
  kerb, buses on Lane 14's routes. Deterministic in `packages/sim`, tuned in
  `packages/content`, cheap at a distance, its cost measured and never a
  frame rate claimed.
- **The whole lifecycle.** Walk up, open, sit, drive, park, close, get out;
  bikes mounted and pedalled; a taxi requested, waited for and paid; owning,
  parking, fuelling and buying, with money only through the real wallet and
  announced only after it moved.
- **One data shape for every vehicle.** Lane 19 builds the makers and the
  heroes to it: `docs/design/VEHICLE-DATA-SHAPE.md`.

## Lane 21 — Roads and street construction (14 December 2026, late night, cloud A)

Read in full: `CLAUDE.md`, `docs/BUILD-FLOW.md`, `docs/LANES.md` (rules and every
section from the high-gen reorganisation on, Lane 21 whole), `docs/CLOUD-SESSIONS.md`,
`docs/QUALITY-BAR.md`, the 14 December sections of `docs/DECISIONS.md`, the road
parts of `2026-12-14-next-gen-research-links-more-agents.md` (§4, §5, street-level
quality, wet roads) line by line, the other 14 December prompts,
`docs/design/STREETS.md`, `DISTRICT-KITS.md`, `WEATHER.md`,
`docs/research/library/roads-junctions.md` and R-43 and R-46 in `docs/IDEAS.md`.
Looked at the downtown crossing, the street-level board, the plaza frames, the
duplex street, the rainy taxi frame, the night corner cafe, the skyline boulevard
and the new boulevard, curved-villa and stylised-street frames.

What we match, in two lines: the ground built like the crossing and plaza
frames (zebra bars along the road, granite kerb with a real step and bevel, buff
tactile pads at dropped kerbs, slabs with joints, worn paint, patched asphalt),
and the rainy frame's wet asphalt, where every lamp and signal lies on the road as
a long reflection.

- **Ownership:** `packages/content/src/road/`, `packages/sim/src/road/`,
  `apps/client/src/world/road/` (kit, harness), `docs/design/ROADS.md`; estate
  roads for the residential showcase.
- **Deliverables:** road classes and construction as data; junctions to the
  Global Street Design Guide's dimensions; kerbs, gutters, dropped kerbs,
  tactile, footways, verges, medians; markings; PBR materials with a wet response
  and light pools; drains, manholes, driveways, bays, loading zones; signals in
  sync with Lane 12, signs, lamps, shelters and the rest of the furniture;
  bridges and an elevated road on the shared deck generator (R-43, with Lane 14);
  an adapter for Lane 2's districts.
- **Dependencies:** Lane 2 (material sets, layout, weather's `wetness`), Lane 12
  (traffic reads `signalAt`, driving side), Lane 14 (deck generator), Lane 28
  (planting in the kit's slots), Lane 23 (budget harness, KTX2), Lane 33/34 and
  the main coordinator (any third-party asset).
- **Testing duty:** layout, textures and signals have vitests (dropped kerbs at
  both ends of every crossing, kerb radii, mouths meeting, seeded wear, signal
  safety); every view is shot by day, night and wet at the four sizes.
- **Visual-quality duty:** the road is a hero asset. Nothing flat, nothing
  floating, nothing worn evenly; shot beside the named references every time.
- **First task now:** ROADS.md, then surfaces, markings, kerbs and pavements at a
  signalled junction and a curved residential street.

## Lane 19 — Vehicle design and the vehicle collection (14 December 2026, late night)

- **Ownership:** the fictional makers (names, marks, design language, paints, price
  tiers), every designed and sourced vehicle (cars, motorbikes, scooters, bicycles) with
  its interior, LODs and anchors, the shared data contract
  (`docs/design/VEHICLE-CONTRACT.md`), the sourced shortlist, the vehicle asset pipeline
  runs, and the showroom harness `apps/client/vehicles.html`. Folders:
  `packages/content/src/vehicle/`, `apps/client/src/world/vehicle/design/`,
  `docs/world/VEHICLE-MAKERS.md`.
- **Deliverables, in order:** the contract; the audit; the shortlist (nothing bought);
  one car, one superbike and one scooter in the running game; the pipeline; the
  collection category by category.
- **Dependencies:** Lane 12 (driving, parking, ownership, traffic), Lane 3 (seated and
  riding poses), Lane 25 (showroom and cards), Lane 23 (budgets and intake), Lane 11
  (brand bible and dealerships).
- **Testing duty:** vitest on every spec (proportions, anchors, names) and every build
  (budgets per LOD, tyres on the road, outward faces, lamps present); showroom shots by
  day, night and wet at the four sizes.
- **Visual-quality duty:** each model beside `ref-rainy-downtown-taxi-sportscar.jpg`,
  `ref-plaza-car.jpg` and the `2026-12-14-vehicles-residential/` vehicle images; no
  boxes, no square or floating wheels, no real badge or grille.
- **First task now:** the data contract, then the audit and shortlist.

## Lane 22 — People at work and costumes (14 December 2026, late night)

Read in full on 14 December: `CLAUDE.md`, `docs/BUILD-FLOW.md`, `docs/LANES.md`
(the rules, every section from "High-gen reorganisation", the earlier Lane 7
"People at work" section and Lane 22), `docs/QUALITY-BAR.md`, `docs/DECISIONS.md`
(every 14 December section), the founder's prompts of 14 December (line 7 of the
frontend prompt is the people-at-work ask, word for word), `CAST-COSTUMES.md`, and
the founder's photo `boss-standing-on-ward-bed.jpg`.

- **Ownership:** people at work and costumes: workplaces and rotas for every
  character with their side jobs, work costumes on sockets (never touching the
  approved T-poses), keepers and staff in every venue, Plot Seven's crew and the
  player's site job, the courtroom inside and small claims. Folders
  `content/atwork/`, `sim/atwork/`, the costumes in `content/work/kit.ts`.
- **Deliverables:** `CAST-AT-WORK.md`; the rota data and pure rules; costumes drawn
  on the cast; staff routines at the Mend, then every venue as it lands; the site
  crew and job; the courtroom and the small-claims flow with a zod-checked store
  and wallet-safe money.
- **Dependencies:** Lane 3 (work clips, sit and lie anchors), Lane 7 (staff spots
  and break rooms in interiors), Lane 10 (Plot Seven and the Hearing House
  shells), Lane 11 and Lane 13 (venue staff roles and hours), Lane 17 (commuters
  on the pavement), Lane 16 (site and court sound).
- **Testing duty:** every rule pure and tested in vitest; a week-long audit of
  the shipped rota (cover, overlaps, capacity, lookalikes, hours); an anchor test
  that nobody at work stands on furniture; every heavy command through
  `tools/dev/heavy.sh`.
- **Visual-quality duty:** costumes screenshotted on the cast beside the
  approved T-poses at 844x390, 780x360, 1180x820 and 1440x900; staff at their
  anchors, never on a bed or a table, checked by eye and by test.
- **First task now:** `CAST-AT-WORK.md` and the rota data and rules (item 1).

## Lane 23 — Performance and the asset pipeline (14 December 2026, late night)

Read in full: `CLAUDE.md`, `docs/BUILD-FLOW.md`, `docs/LANES.md` (the rules and
every section from the high-gen reorganisation on), `docs/QUALITY-BAR.md`, the
14 December sections of `docs/DECISIONS.md` (R-27, R-28, the 19:40 render
foundation), and in
`docs/refs/chat-prompts/2026-12-14-next-gen-research-links-more-agents.md` §16
"Performance and technical quality" and "15. Performance must not be sacrificed
for appearance" line by line, with the rest skimmed. Also `docs/RESEARCH.md`
"Budgets to keep" and "Device quality tiers", `docs/BUILD_SPEC.md` "Performance
budgets" and `docs/FEEL.md` §6.

- **Ownership:** `tools/perf/`, `apps/client/src/perf/`,
  `packages/content/src/perf/`, `docs/perf/`; the first-load budget (R-27), the
  asset intake script (R-28), district streaming, LODs and stand-ins, device tiers.
- **Deliverables:** the budget harness every lane's gate reads; the first-load
  test; the intake script; the LOD and stand-in system with a measured tier switch;
  district streaming behind the travel transition.
- **Dependencies:** Lane 1 for the travel transition streaming hides behind; Lanes
  2, 10, 11, 12, 17, 19 and 21 as the importers and the owners of what the harness
  finds over budget; Lane 16 for the licence-log conventions of the sound intake.
- **Testing duty:** every check the harness makes has a unit test; real numbers are
  recorded, never estimated by hand; typecheck, lint, format, tests and guards
  through `tools/dev/heavy.sh` before every hand-back.
- **Visual-quality duty:** LODs and stand-ins are shot near and far, by day and
  night, at the four sizes, beside the references; a cheaper far object that reads
  as a box at its distance is sent back. Performance never by making the near view
  worse.
- **First task now:** the budget harness and the first-load test, then the intake
  script, the LOD system and streaming. No frame rate is ever claimed: this machine
  has no GPU.

## Lane 3 — Characters, movement and camera (14 December 2026, night)

Read in full on 14 December: `docs/BUILD-FLOW.md`, `docs/QUALITY-BAR.md`, the
high-gen reorganisation prompt (all 17 points, and the photo
`boss-standing-on-ward-bed.jpg`), the master directive (§7, §10, §12 camera,
§14 animation) and the first section of the frontend-transformation prompt
(camera, movement, interaction).

What Lane 3 commits to, in this order:

1. **Nobody stands or kneels on a bed.** Every bed, the player's and every
   NPC's, in Flat 3B, the Mend ward and anywhere else, uses one lie-down: walk
   to the bedside, sit on the edge, swing round, lie flat on the back with the
   head on the pillow, and get up the same way in reverse. A character placed
   on a bed starts lying, never standing. An end-to-end test measures the body
   flat and fails on the old code.
2. **Close characters never break into dots.** Only something that actually
   stands between the camera and the player fades, and it fades as a smooth
   short alpha; a character merely near the camera stays solid.
3. **One scale table,** `packages/content/src/world/scale.ts`, agreed with
   Lane 10: doors 2.2 m, ceilings, counters, seats, steps, storeys of 3.0, 3.5
   and 4.5 m, and the raccoon heights. The approved models are never squashed;
   characters read smaller through true world scale and the camera.
4. **The new framing:** the default follow camera holds the player at about a
   fifth of the screen height on a phone in landscape, low and behind, looking
   down the street with the buildings above. The old 28% floor is retired.
5. **Then movement with six speeds, the camera modes (first person, third
   person with collision and fade, overhead, orbit, comfort settings),
   physical interactions (approach, align, animate, then change state, with
   the slippers first), and animation coverage for every lane.** Meshy is
   spent only by Lane 3, with every spend logged before it is made.

Every hand-back carries frame sequences at 844x390 beside the named reference.

## Lane 11 — Commerce and brands (14 December 2026, late night)

Read in full on 14 December: CLAUDE.md, BUILD-FLOW.md with the late-night additions, LANES.md, QUALITY-BAR.md, NAMING.md, DISTRICT-KITS.md, DECISIONS.md (to R-34 and the eighteen-lane rulings), IDEAS.md, `research/commercial-district.md` and `research/nightlife.md`, both founder prompts of the 14th (high-gen brands, and the next-gen research links), and the reference boards, including `ref-pedestrian-retail-street-dusk.jpg`.

What I own: the brand bible (`content/brands/`) and its mark pipeline (R-33); every shop, restaurant and café as a working place (shopfront filling Lane 10's slot under R-31, an interior on Lane 7's kit, a counter, a kitchen or stockroom, staff, customers, a till that charges the real wallet and speaks only after the money moves); Glasswharf's plaza outside and its brands in their units (the mall interior is Lane 20's since late night); Linden Walk, the pedestrian retail street, once Lane 2 lays it out; and moving the Row's old shops onto the new standard. Clubs and bars are Lane 13's now; I supply their names and marks, and its three own venues are entered in the bible.

What I depend on: Lane 10's shopfront slot and podium shell, Lane 7's interior styles, Lane 1's people-in-a-place, Lane 12's car park, fuel and dealer flows, Lane 5's till screen, Lane 15's destination registry, Lane 17's crowds.

How I prove it: data tests for every rule a brand keeps; the brand board at the four playing sizes; every in-world place shot at 844x390, 780x360, 1180x820 and 1440x900, outdoors by day and by night (R-32), beside its reference, and asked whether anyone could tell it is a life-sim. Heavy commands run through `tools/dev/heavy.sh`, and vite runs only to shoot.

First now: the brand bible and the pipeline are done; next is Glasswharf's plaza and unit data, then the Forkyard counters working end to end inside Lane 20's hall.

## Lane 6 — Bugs, help and admin (14 December 2026, night)

Read in full: `CLAUDE.md`, `docs/BUILD-FLOW.md`, `docs/QUALITY-BAR.md`, `docs/LANES.md`
(the master directive, the re-split and the twelve-lane section), and line by line
`docs/refs/chat-prompts/2026-12-14-skyscrapers-plazas-master-directive.md` (§19 admin
and support as mine; §20, the copilot, moved to Lane 24) and
`docs/refs/chat-prompts/2026-12-14-high-gen-architecture-brands-reorg.md`. Looked at
`docs/refs/founder-bugs/2026-12-14/` and the reference frames named in BUILD-FLOW.

- **Ownership:** the founder's bugs (collision, the slippers option, the portrait
  card, the two purses, the sim clock), help and support, the admin panel and its
  database rules, and the repo-wide audit of old-look and
  life-sim leftovers. I fix anywhere for a bug; I list, and do not fix, other lanes'
  old-look leftovers.
- **Deliverables:** each bug as cause, fix, test and commit; the support tables, five
  staff roles (super administrator, administrator, moderator, support, community
  manager), server-side checks and the audit log; Help and Report and the player's
  ticket list; the admin screens on real data only; `docs/design/ADMIN.md` and
  `docs/design/COPILOT.md`; the audit kept in `docs/TODO.md` with owners.
- **Dependencies:** Lane 5's design system v2 for the help and admin screens; Lane 3
  for the physical slippers swap and the speckle; Lane 7 for full-height walls; the
  founder for applying the migration to the hosted database, the first super
  administrator.
- **Testing duty:** every fix has a test that fails on the old code; database rules are
  tested against a real Postgres playing every role (`tools/db/test.sh`, CI job
  "Database rules"); typecheck, lint, format and the whole suite green before each
  hand-back; e2e for anything a player sees.
- **Visual-quality duty:** every screen I touch is shot at 844x390, 780x360, 1180x820 and
  1440x900 and looked at beside the reference before I call it done; no control above
  the tokens, nothing over the middle of the screen, no fake success anywhere.
- **First task now:** done in this hand-back — collision, the wardrobe, the slippers
  option, the portrait card, the purses and the clock. Next: the old-look audit (listed
  in `docs/TODO.md`), then Help and Report and the admin screens.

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

## Lane 15 — Map and navigation (14 December 2026, late night)

Read in full: `CLAUDE.md`, `docs/BUILD-FLOW.md`, `docs/LANES.md` (rules and every
section from the high-gen reorganisation on), `docs/CLOUD-SESSIONS.md`,
`docs/QUALITY-BAR.md`, the 14 December sections of `docs/DECISIONS.md`, the map
parts of `2026-12-14-next-gen-research-links-more-agents.md` (§9 A to G, §18) and of
`2026-12-14-frontend-transformation-camera-world-map.md` (§8, line by line),
`docs/design/TRAIN.md` §4 and §11, and the Lane 15 survey in `docs/TODO.md`.
Looked at the city-scale board, the six-category board and the villa estate aerial.

- **Ownership:** `apps/client/src/map/`, the map screens, `packages/content/src/destinations.ts`,
  `packages/sim/src/navigation/`, `packages/world/src/navigation.ts`, `docs/design/MAP.md`.
- **Deliverables:** the one destination registry; the four-level map with search,
  filters, nearby first, saved places and the place panel; the journey flow with
  real transport options, confirm, a sim wallet debit, the route line and arrival;
  friends from presence and closures with hours.
- **Dependencies:** Lane 14 (`planJourneys`, `TAILWAY_STOPS`), Lane 12 (taxi and own
  vehicle quotes), Lane 1 (flights, airport place), Lane 2 (district layout and new
  districts' places), Lane 5 (design system v2 components), Lanes 13, 11, 18, 20
  (register their places through `docs/design/MAP.md`).
- **Testing duty:** every rule of the registry is a failing test when broken;
  distances and times are tested against hand-worked routes; the map is driven in
  the browser and shot at 844x390, 780x360, 1180x820 and 1440x900.
- **Visual-quality duty:** a premium navigation product, not a game menu: neutral
  base, place colour as the accent only, side sheets, back on every screen, no
  dead ends. Apple Maps is inspiration for clarity only, never copied.
- **First task:** the destination registry (done, item 1); next the four-level map.

## Lane 16 — Sound and atmosphere (14 December 2026, late night)

Read in full: `CLAUDE.md`, `docs/BUILD-FLOW.md`, `docs/LANES.md` (the rules
and the last three sections), and
`docs/refs/chat-prompts/2026-12-14-next-gen-research-links-more-agents.md`,
both pasted directives, wherever sound appears: §15 "Sound and atmosphere",
vehicle sounds, club music and lighting, arrival announcements, music
venues, environmental sounds in the district identity, weather, §16
performance, and nightlife's "original fictional music and properly licensed
audio". Also read: `docs/design/STORY-SOUND.md`, the 10 December story-sound
prompt, `docs/SOURCES.md`, `CREDITS.md`, `ASSETS.csv`, and the sound
sections of DISTRICT-KITS, STREETS, WEATHER, AIRPORT, HOMES, HOTELS, SCHOOL
and VEHICLES.

- **Ownership:** `apps/client/src/audio/`, `packages/content/src/audio*`,
  `apps/client/public/assets/audio/`, `tools/audio/`, and the sound rows of
  `ASSETS.csv` and `CREDITS.md`.
- **Deliverables:**
  - the soundscape map (`docs/design/SOUND.md`);
  - a zone, bus and emitter engine that other lanes call;
  - the first street, Flat 3B and the Mend filled at the new level, then
    every district and venue as it lands;
  - one intake script that checks licences.
- **Dependencies:**
  - Lane 2 for `WeatherNow`, district outlines and cover;
  - Lane 3 for footwear and the head and camera pose;
  - Lane 7 for device states;
  - Lanes 11, 12, 13, 14 and 17 for venues, cars, clubs, trains and crowds;
  - Lane 15 for the destination registry;
  - Lane 5 for the two new sliders on the Settings screen.
- **Testing duty:**
  - pure modules (zone resolving, bed weights, the voice allocator,
    occlusion, the thunder delay) unit tested;
  - a budget test on the first-street pack;
  - a test that the `ui` bus stays empty;
  - the probe read in an end-to-end walk from the flat to the street;
  - everything through `tools/dev/heavy.sh`.
- **Quality duty:**
  - the place is heard before it is named;
  - no click, gap or cut;
  - controls stay silent;
  - nothing in the background speaks words;
  - nothing ships without a licence read on its own page.
  - Sound has no screenshot, so each hand-back carries the probe's numbers
    and a recorded listen.
- **First task now:** the map is done. Next is the engine (queue item 2).

## Lane 13 — Nightlife and entertainment (14 December 2026, late night)

Read in full on 14 December: `CLAUDE.md`, `docs/BUILD-FLOW.md` (team tables, new
districts, machine rule), `docs/LANES.md` (rules and the last three sections),
`docs/QUALITY-BAR.md`, `docs/research/nightlife.md`, `docs/design/DISTRICT-KITS.md`
(Lampside), and the founder's prompt
`docs/refs/chat-prompts/2026-12-14-next-gen-research-links-more-agents.md`, its §6
and §8 line by line. Frames studied: `ref-nightlife-boulevard-neon-facades.jpg`,
`ref-nightclub-district-signage.jpg`, `ref-board-nightlife.jpg`,
`ref-night-corner-cafe.jpg`.

- **Ownership:** the nightlife quarter in Lampside (Lantern Parade and Late Lane), its
  venues, clubs and bars (moved from Lane 11), the events system. Folders
  `world/nightlife/`, `content/nightlife/`, `sim/events/`.
- **Deliverables:** `docs/design/NIGHTLIFE.md`; the events system (programme, tickets
  through the real wallet, capacity, entry rules) with a zod-validated intent; the
  quarter exterior by night and by day; The Deep End's full interior; the other four
  venues.
- **Dependencies:** Lane 2 (placement and the render pipeline), Lane 10 (building kit
  swap-in), Lane 11 (brand bible), Lane 3 (dance clips), Lane 16 (music), Lane 17
  (night crowds), Lane 4 (phone card), Lane 15 (map pins and journeys), Lanes 12 and
  14 (taxis, night bus).
- **Testing duty:** pure rules tested in vitest (programme determinism, exact debits,
  refusals, idempotent request ids, entry rules); server handler tested; every heavy
  command through `tools/dev/heavy.sh`.
- **Visual-quality duty:** every frame shot at 844x390, 780x360, 1180x820 and 1440x900,
  by night and by day, beside its reference, asking whether anyone could tell it is a
  life-sim; night is a lighting model of its own, never a dark overlay; one accent per
  venue; no real brand, venue, artist or game.
- **First task now:** the design brief, then the events system, because the poster
  wall, the door and the phone all read it.
- **Cloud A, 14 December, late night (branch `cloud-a/lane13-nightlife`):** brief
  re-read with the common Cloud A brief, the four reference frames looked at again.
  Matching: the boulevard frame's one-colour-per-building rhythm, lit trees and kerb of
  cars for Lantern Parade, the signage frame's layered density for Late Lane; the
  corner frame's lit base under a dark mass, wet road doubling every light and
  string-lit trees for every venue front. First task now: the content export and the
  pure night-events sim (programme, tickets, door, queue, occupancy, bar).

## Lane 7 — The high-gen reorganisation (14 December 2026, night)

Read in full, line by line: `docs/BUILD-FLOW.md`, the night section of `docs/LANES.md`,
and `docs/refs/chat-prompts/2026-12-14-high-gen-architecture-brands-reorg.md`. I looked at
`boss-standing-on-ward-bed.jpg` and `ref-modern-duplex-street.jpg` beside our Mend and
Flat 3B. The ward reads as a life-sim. It has low dividers at player height, flat
colours, striped curtain boxes and one material per colour. The architecture
reference is the opposite: cream and charcoal, big black-framed glass, clean lines.

- **Ownership:** the interior kit and every interior built on it. Fans, AC and the
  comfort logic move here from Lane 2. Also people at work, costumes, the
  construction-site workers and the courtroom inside. The courthouse building and the
  site structure are Lane 10's; shop and restaurant interiors are Lane 11's, on my kit.
- **Foundation hand-back:** the interior kit.
  - Full-height walls between rooms, with doors.
  - Big black-framed windows with glass and a view out (never a void).
  - Ceilings with light fittings.
  - Generated PBR floors.
  - Modern furniture, rugs, lamps and plants.
  - TVs that show a picture when on; fans and AC with a pure comfort rule.
  - Colliders on everything.
  - Flat 3B and the Mend ward rebuilt with it, first.
- **Dependencies:** Lane 3's scale table (`content/world/scale.ts`). Until it lands
  the kit uses a 2.8 m ceiling and a 2.2 m door, in one place so the switch is one
  line. Lane 3 owns the lie pose: I leave bed anchors as they are. Lane 2's render
  pipeline: the kit's floors and walls adopt it when it lands.
- **Publishing the kit early:** Lane 11 builds on it. Its data shape
  (`InteriorDef.style`, wall kind `partition`, the style table) lands in the first
  commit, before the furniture.
- **The test I hold myself to:** would anyone tell this frame is a life-sim? Every
  interior is shot at the four playing sizes, beside `ref-modern-duplex-street.jpg`
  for homes and the quality-bar frames for venues, and reviewed before each hand-back.
- **First task now:** the kit's data and wall system, then Flat 3B.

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

## Lane 8 — Story, the high-gen reorganisation (14 December 2026, night)

Read in full: `docs/BUILD-FLOW.md`, the "High-gen reorganisation" section of
`docs/LANES.md`, and `docs/refs/chat-prompts/2026-12-14-high-gen-architecture-brands-reorg.md`
line by line, with its three images.

- **Ownership:** the mission system (`packages/sim/src/story`), the writing
  (`packages/content/src/story`), the story save, and the story screens and
  runner (`apps/client/src/story`).
- **Deliverables:** chapter one playable end to end (built, tested); then
  chapters two to six and the side stories, each mission set in a real place
  as it lands — Lane 11's brands, restaurants and plaza complex, Lane 10's
  duplexes, towers and car parks, Lane 12's taxis and cars, Lane 1's Mend and
  stations, Lane 7's construction site and courtroom; then the cinematic
  travel shots.
- **Dependencies:** Lane 2's render pipeline and Lane 3's scale and framing
  for the cinematic shots; Lane 5's design system v2 for the story screens
  (applied by hand to ruling 4's sizes until it exists); the places above.
- **Testing duty:** sim rules unit-tested; every mission played through the
  real controls in `tests/e2e/lane8-story.spec.ts`, including a closed tab
  mid-mission; typecheck, lint, format and tests green before each hand-back.
- **Visual-quality duty:** no story screen or shot in the old cosy look.
  Cinematic shots in the modern city with a low camera down the street, at
  the new scale, never the clear colour; checked at 844x390 beside
  `ref-downtown-crossing.jpg` and `ref-modern-duplex-street.jpg` before they
  are called done.
- **First task now:** chapter one's e2e green at every size, then the
  cinematic travel shots on the new pipeline as it lands.

## Lane 8 — Story mode, 14 December 2026

Read, line by line: `docs/refs/chat-prompts/2026-12-14-skyscrapers-plazas-master-directive.md`
(story §21), `docs/QUALITY-BAR.md`, `docs/refs/chat-prompts/2026-12-14-frontend-transformation-camera-world-map.md`
(story §16) and `docs/LANES.md` "Re-split".

What it changes for story mode:

- **The story is the real game, never a menu.** Missions are reported by the
  world itself: a roommate spoken to in the flat, a purchase at a real
  counter, a place reached through a door, on foot or by a journey. Rewards
  go through the real Jar, choices cost real coins, and consequences move
  the roommates' real trust. Built and tested for chapter one.
- **New places become missions as they land.** The Mend, the construction
  site and the courthouse (Lanes 1 and 7) are written into chapters two to
  six as they are built, not before.
- **Cutscenes are framed like the reference frames.** The cinematic travel
  shots use a low camera behind the raccoon looking down a real street, in
  the city's own light, and never show the clear colour. They use Lane 2's
  lighting and materials pipeline as it lands, and are not called done
  until a shot at 844x390 sits beside a reference frame and reads as the
  same class of game.
- **Neutral interface.** The story pill, stage and choices follow the 19:00
  ruling: near-black and cream surfaces, gold only for the reward that was
  earned. They move onto Lane 5's theme layer when it exists.
- **Persistent and honest.** Story progress saves after every objective and
  decision, validated on load, and resumes after a closed tab; nothing is
  announced that did not happen.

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

## Lane 10 — Architecture (14 December 2026)

Read in full: `CLAUDE.md`, `docs/BUILD-FLOW.md`, the founder's high-gen
architecture prompt, `docs/LANES.md`, `docs/QUALITY-BAR.md`, the district,
homes and streets kit cards, the latest `docs/DECISIONS.md`,
`docs/research/residential.md` and `city-scale.md`, Lane 7's `surround.ts`,
and the reference frames (`ref-modern-duplex-street.jpg` is the ROOMATE
architecture; the skyline and quality-bar frames; the next-gen villa
estate, airport and nightlife frames).

- **Ownership:** the building kit. Data in `packages/content/src/building/kit.ts`
  and `designs/`; the pure assembler in `packages/world/src/building/`; the
  client drawing in `apps/client/src/world/building/kit/`; the harness at
  `/architecture.html`. I do not edit Lane 11's shop interiors, Lane 2's
  placement, streets and trees, or Lane 7's interiors.
- **Deliverables:** kit v1 (three duplexes, a six-storey block over shops, a
  thirty-storey glass tower, a multi-level car park); every old-look building
  replaced district by district; homes by character; towers and the skyline
  band; the construction site; civic buildings; the gated villa estate; the
  airport terminal, tower and car parks; nightlife facades for Lane 13.
- **Dependencies:** `scale.ts` from Lane 3 (door 2.2 m and ceiling 2.8 m until
  then); Lane 2's HDRI and KTX2 pipeline, placement and trees; Lane 11 fills
  the shopfront slots (R-31); Lane 7's floor shells fit `surround.ts`.
- **Testing duty:** typecheck, lint, format and tests green through
  `tools/dev/heavy.sh` before every hand-back; unit tests on the assembler
  (heights, doors at every tier, slots, colliders, budgets); vite started
  only to shoot and stopped afterwards.
- **Visual-quality duty:** every building shot by day and by night at
  844x390, 780x360, 1180x820 and 1440x900, put beside the reference, and
  asked "would anyone tell this is a life-sim?" until the answer is no.
  Draw calls, triangles and texture memory reported with every hand-back.
  No frame rate claimed.
- **First task:** kit v1 and its hand-back, with the shopfront slot's shape
  published for Lane 11.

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

## Lane 14 — Rail and transit network (14 December 2026, late night)

Read in full: `CLAUDE.md`, `docs/BUILD-FLOW.md`, `docs/LANES.md` (all sections,
the last three closely), `docs/QUALITY-BAR.md`, the founder's
`2026-12-14-next-gen-research-links-more-agents.md` line by line (§9 the map and
§10 the transport network), the train, station, bus and ferry passages of
`2026-12-14-frontend-transformation-camera-world-map.md`, `docs/design/VEHICLES.md`,
`docs/design/AIRPORT.md`, and the two images
`ref-airport-terminal-monorail-viaduct.jpg` and
`ref-airport-tower-terminal-rail-carpark.jpg`.

- **Ownership.** Trains, the metro and the Glide on its viaduct, stations
  (architecture, entrances, ticket machines, boards, gates, platforms, waiting
  areas), boarding and journeys, the bus network (routes, stops, shelters, the
  bus station) and the ferries. Folders: `world/rail/`, `content/rail/`,
  `sim/transit/network/`.
- **Deliverables.** `docs/design/TRAIN.md`; the network data and a pure sim
  (timetables on the sim clock, vehicles as functions of sim time, boards, fares
  with a day cap, tickets through the Jar, `planJourneys` for Lane 15); Riverside
  Central at the new level with a train that arrives, opens, boards and leaves;
  the Glide to the airport; bus stops, the bus station, the pier and ferries.
- **Dependencies.** Lane 15 reads the planner and the stops; Lane 1 names the
  airport's rail door and lends the people-in-a-place system; Lane 12 owns bus
  models and buses in traffic; Lane 2 places the stations; Lane 16 makes the
  sounds; Lane 5's design system for screens.
- **Testing duty.** Every rule in the sim has a unit test (timetable, headway
  against the show cycle, boards, fares and cap, tickets only after a debit,
  gates, the planner's refusals); typecheck, lint, format and tests through
  `tools/dev/heavy.sh` before every hand-back.
- **Visual-quality duty.** Every station is shot at 844x390, 780x360, 1180x820
  and 1440x900, by day and night, into `docs/screens/rail/`, beside the two
  references, and asked "would anyone tell this is a life-sim from this frame?"
  until the answer is no. Real glass, real ground, people in the place.
- **First task now.** TRAIN.md, then the network data and sim.

## Lane 18 — Recreation and activities (14 December 2026, late night, cloud B)

Read in full: `CLAUDE.md`, `docs/BUILD-FLOW.md`, the rules and every section from
"High-gen reorganisation" to the end of `docs/LANES.md`, `docs/QUALITY-BAR.md`, every
14 December section of `docs/DECISIONS.md`, and §11 and §12 of
`2026-12-14-next-gen-research-links-more-agents.md` line by line.

- **Ownership.** Sports centre, football, basketball and tennis, gym workouts, pools,
  beach and water activities, bowling, the arcade, cinema showings, park activities,
  rooftop events, and parachuting as a full experience. Folders: `world/activity/`,
  `sim/activity/`, `content/activity/`.
- **Deliverables.** `docs/design/ACTIVITIES.md`; the framework (content, pure sim,
  client store, GameApi hooks, then the server roster); every activity built in the
  ranked order, with people using each place.
- **Dependencies.** Lane 10 (sports centre shell, roof terraces), Lane 7 (interior
  kit), Lane 2 (placement on The Green and Saltmere, water, weather), Lane 22 (staff),
  Lanes 17 and 1 (citizens), Lane 19 and Lane 1 (jump plane, airfield), Lane 20 and
  Lane 11 (mall cinema and bowling unit, cinema brand), Lane 16 (sounds), Lane 15
  (map entries), Lane 3 (animations, listed in ACTIVITIES.md §8), Lane 5 (design
  system v2).
- **Testing duty.** Every rule in `sim/activity` has a unit test; the money rules
  (pay before the session, refusal on a short purse, one charge per press, prize and
  refund credited before announced) are tested in the client store. Checks through
  `tools/dev/heavy.sh` before every hand-back.
- **Visual-quality duty.** Every activity is shot at 844x390, 780x360, 1180x820 and
  1440x900, by day and night when outdoors, into `docs/screens/activities/`, beside
  the references in ACTIVITIES.md §0, and sent back to myself until nobody could tell
  it is a life-sim from the frame.
- **First task now.** ACTIVITIES.md and the framework (done), then the sports centre.

### Lane 14 on Cloud A (14 December 2026, late night)

Continued on `cloud-a/lane14-rail` from `claude/cloud-a-city`, after reading the
common brief, `CLOUD-SESSIONS.md`, `QUALITY-BAR.md`, every 14 December section of
`DECISIONS.md`, the transport passages of the 14 December prompts, and the benchmark
images. **What I am matching:** the white-and-blue automated train on a pale concrete
beam beside a wave-roofed glass terminal (`ref-airport-terminal-monorail-viaduct.jpg`),
and the long platform with a yellow edge line, a light canopy, lamp columns and a
barrier wall beside the car park (`ref-airport-tower-terminal-rail-carpark.jpg`), at the
street-level density and wet light of `ref-board-street-level.jpg`. **First task now:**
item 2, the network data and the pure sim; then Riverside Central (item 3).

## Lane 24 — The AI copilot (14 December 2026, late night, cloud B)

Read in full: `CLAUDE.md`, `docs/BUILD-FLOW.md`, `docs/LANES.md` (rules, and every
section from the high-gen reorganisation to Lane 24), `docs/QUALITY-BAR.md`, the 14
December sections of `docs/DECISIONS.md`, §20 of
`2026-12-14-next-gen-research-links-more-agents.md` and §12 and Phase 5 of
`2026-12-14-world-expansion-camera-admin-copilot.md`, line by line.

- **Ownership.** The copilot (Nosy): its design, the knowledge layer, its interface,
  the confirm flow, the provider interface and its server route. Folders:
  `packages/sim/src/copilot/`, `packages/content/src/copilot/`, and the client and
  server copilot folders when items 3 and 4 add them.
- **Deliverables.** `docs/design/COPILOT.md`; a pure knowledge layer that reads only
  real game data; the side-sheet interface and confirm card; the provider interface
  with a knowledge-only default and an empty key line in `.env.example`.
- **Dependencies.** Lane 15's destination registry (read through `PlaceSource`);
  Lane 5's design system v2, HUD status cluster and Den settings rows; Lane 4's phone
  for the Nosy app; Lane 8's spoiler levels before story hints; the founder's key,
  pasted by him.
- **Testing duty.** Every promise in the design has a test: real citations only,
  never a place outside the registry, never an action without a confirm. Typecheck,
  lint, format and tests through `tools/dev/heavy.sh` before each hand-back.
- **Visual-quality duty.** The sheet is shot at 844x390, 780x360, 1180x820 and
  1440x900 into `docs/screens/copilot/`, beside the founder's interface references,
  and must never cover the character or the controls.
- **First task.** The design, then the knowledge layer. Both done in this hand-back.

## Lane 5 — Lane 24's three asks (14 December, after the 1ffcd86 merge)

- **Nosy key slot.** `apps/client/src/hud/hudSlots.ts` and `HudSlot.tsx`: a named slot
  in the top-right cluster, left of the hide key and pause, one `--key` in size with
  its own 44 px reach. Hidden while the HUD is put away and while somebody is at the
  door. Lane 24 fills it with `registerHudSlot('nosy', NosyKey)`. Driving, cutscene
  and confrontation hiding is Lane 24's key's own job until those states have one
  store the HUD can read.
- **Den privacy rows.** A `nosy` section in `packages/content/src/profile/den.ts`,
  six settings in the profile with COPILOT.md §8 defaults. The section is drawn only
  while the slot is filled; Smarter answers and Clear history wait in `NOT_YET`.
- **One bindings table.** `packages/content/src/controls/bindings.ts`. The hide key
  reads it now; the other controls move onto it with their owners.

## Lane 17 — City life (14 December 2026, late night, cloud B)

- **Ownership.** Pedestrians with schedules and destinations, groups and families, delivery and maintenance workers, vendors, security, transport waiters, reactions to events, birds and animals, crowd detail by distance. Crowds and animals moved here from Lane 3. Folders: `packages/sim/src/ai/crowd/`, the crowd tuning in `packages/content/src/city/crowd.ts` and `crowdMotion.ts`, `packages/content/src/life/` for new life tables, `apps/client/src/world/life/`.
- **Deliverables.** `docs/design/CITY-LIFE.md`; the spacing and cost fix; then schedules, groups, workers, transport waiters, reactions, animals, R-37's distance bands, and people on lifts, escalators and crossings.
- **Dependencies.** Lane 1 (`PlacePeople`, the seam in CITY-LIFE §12), Lane 2 (station kinds off the district), Lane 3 (clips, dog and cat, scale), Lane 10 (lift kit), Lane 12/19 (vans, sirens), Lane 14 (stops), Lane 22 (costumes), Lane 23 (harness, LODs).
- **Testing duty.** Every fix with a test that fails on the old code; Market Row measured at 08:00, 13:00 and 18:00 on every spacing change; heavy commands through `tools/dev/heavy.sh`.
- **Visual-quality duty.** Day and night shots at the four sizes into `docs/screens/city-life/`, beside the retail street dusk frame and the founder's two density frames; a crowd that reads as a city street, not a life-sim crowd.
- **First task.** The design and the spacing fix. Both done in this hand-back.

## Lane 30 — The vehicle collection programme (Cloud D, 14 December 2026, late night)

Read: `CLAUDE.md`, `docs/LANES.md` (the rules, the vehicle programme, Cloud D, the deep-queue ruling), the founder's vehicle directive word for word, the free-asset and Asset Gallery documents, the benchmark images in `docs/refs/benchmark/2026-12-14-vehicles-residential/`, Lane 19's contract draft, Lane 11's makers, Lane 23's vehicle budgets.

- **Ownership.** The founder's eight steps for vehicles, end to end: the audit, the sourced shortlist, the contract (continuing Lane 19's draft), the swap-in seam, the first proof, the pipeline, the collection by category. Folders: `packages/content/src/vehicle/collection.ts`, `apps/client/src/world/vehicles/`, `apps/client/collection.html`, `assets/gallery/inbox/lane30-*`, `assets/gallery/candidates/veh-*`.
- **Deliverables.** `docs/design/VEHICLE-AUDIT.md`, `docs/design/VEHICLE-CONTRACT-LANE30.md`, shortlist batches in Lane 34's shape, one runtime shape for every hero vehicle whoever modelled it, and one car, one superbike and one scooter bought, ridden and parked in the running game.
- **Dependencies.** The main coordinator's approvals and the founder's account for any Sketchfab download; Lane 12 for `modelId` on the garage record and a paint choice; Lane 3 for riding and seated poses; Lane 25 and Lane 5 for the showroom a player uses; Lane 23 for budgets; Lane 34 for the register and the intake; Lane 11 for makers and badges.
- **Testing duty.** Unit tests for budgets, node names, wheel roll and steer, lean, the seat and adopting a sourced mesh; an end-to-end spec that buys each proof vehicle through the real wallet and rides it. Never a frame rate; triangles, draw calls and materials instead.
- **Visual-quality duty.** Every model shot in the studio harness from every side and close up, and in the game at 844x390, 780x360, 1180x820 and 1440x900, into `docs/screens/lane30-vehicles/`, and looked at beside the references. Our own stand-in models are stated as stand-ins: by the main coordinator's ruling sourced and approved meshes replace them.
- **First task.** The audit, the contract and shortlist batch 01 (done), then the seam and the first proof on stand-ins.

## Lane 27 — Resorts, hotels and leisure estates (Cloud C), 14 December

Read in full: `CLAUDE.md`, `docs/BUILD-FLOW.md`, `docs/QUALITY-BAR.md`, `docs/LANES.md` (rules, the reorganisations, Cloud C and Cloud D), the 14 December sections of `docs/DECISIONS.md`, `docs/design/HOTELS.md`, the architecture-interiors and main-session-reset prompts word for word, and the three references plus `ref-tower-lobby-rooftop-pool.jpg`.

- **Ownership.** Hotels (from Lane 1), resorts and leisure estates: `packages/content/src/leisure/`, `packages/sim/src/stay/`, `apps/client/src/world/leisure/`, `apps/client/src/state/stay.ts`, `apps/server/src/rooms/hotelDesk.ts`, `docs/design/LEISURE.md`.
- **Deliverables.** LEISURE.md; The Overnight playable (front, lobby, desk, lifts, corridor, room, roof pool and bar); check-in, key card and bar through the real wallet; then the lake resort and the clubhouse.
- **Dependencies.** Lane 11's brand bible (The Overnight), Lane 1's `PlacePeople`, Lane 31's pool kit and roof parks, Lane 33's approved assets, Lane 28's planting, Lane 22's uniforms, Lane 10/2's moving lift car, Lane 29's sounds.
- **Testing duty.** Every money path tested in the sim and on the server; layout, people and words tested in content; e2e shots and the check-in flow; all checks through `tools/dev/heavy.sh`.
- **Visual-quality duty.** Every place shot at the four sizes by day and night into `docs/screens/lane27/`, beside the references, asking whether it reads as a life-sim.
- **First task.** LEISURE.md and The Overnight. Done in this hand-back.

## Lane 28 — Landscape and planting (14 December 2026, late night, Cloud C)

Read in full: `CLAUDE.md`, `docs/BUILD-FLOW.md`, `docs/QUALITY-BAR.md`, `docs/LANES.md`
(rules, every section from the high-gen reorganisation, Cloud C, the vehicle programme and
the residential showcase), the 14 December sections of `docs/DECISIONS.md`, the
14 December chat prompts (the landscaping, forest and weather sections line by line), and
the villa, estate, pavilion, resort and duplex-street references.

- **Ownership.** The planting library and its placement rules (moved from Lane 2 with R-29):
  `packages/content/src/landscape/`, `packages/world/src/landscape/`,
  `apps/client/src/world/landscape/`, `/landscape.html`, and the tree and planter-shrub
  cases of the district kit.
- **Deliverables.** `docs/design/LANDSCAPE.md`; species by band and setting; placement rules
  and `plantSlot` for Lanes 2, 10, 26, 27 and 31; procedural trees, palms, conifers, hedges,
  shrubs, grasses with LODs, impostors and wind; the planting of the five showcase homes.
- **Dependencies.** Lane 2 (layout dressing points, weather wind export, the render
  pipeline), Lane 10 and Lane 26 (estate and home footprints, doors and drives as keepouts),
  Lane 23 (intake and budget harness, for EZ-Tree later), Lane 33 (sourced plant assets,
  only with the main coordinator's approval).
- **Testing duty.** Placement rules tested against roads, doors, drives and footprints;
  shapes tested for budget, ground contact and wind; typecheck, lint, format and tests
  through `tools/dev/heavy.sh` before each hand-back.
- **Visual-quality duty.** Shots at the four sizes, by day and night, in
  `docs/screens/lane28/`, beside `ref-modern-duplex-street.jpg`,
  `ref-curved-villas-street-dusk.jpg` and `ref-villa-pergola-terrace-pool.jpg`.
- **First task.** The design and the library with a street tree, a hedge, a palm and a
  pine in the running game. Done in this hand-back.

## Lane 25 — Identity, iconography and motion (14 December 2026, late night, cloud C)

Read in full: `CLAUDE.md`, `docs/BUILD-FLOW.md`, `docs/QUALITY-BAR.md`, `docs/LANES.md` (rules, every section from the high-gen reorganisation on, Cloud C, the vehicle programme, the residential showcase, Cloud D and its rulings), the 14 December sections of `docs/DECISIONS.md`, and `2026-12-14-architecture-interiors-galleries.md` line by line; studied the benchmark interface frames in `docs/refs/benchmark/2026-12-14/`.

- **Ownership.** The ROOMATE identity system: the icon family (`ui/icons/`), the control family (`ui/family.module.css`, and the shared `Button`, `IconButton`, `Chip`), the identity and motion tokens (`styles/identity.css`, `ui/motion.ts`), the flow transitions (`app/Router`, `app/GameReveal`, `app/FlowMark`, `app/SceneLoading`), the night interface tokens, the streak display spec, the story skip control; later the vehicle showroom and premium purchase card with Lane 5.
- **Deliverables.** `docs/design/IDENTITY.md`; the family built and adopted by every shared control and every icon in the client; flow transitions that ease (first page to game, game to phone, game to any screen and back); guards and an end-to-end test.
- **Dependencies.** Lane 5 (design system v2, every screen's layout and restyle); Lane 4 (phone, streaks); Lane 8 (story card, sheet, stage); Lane 2 (night scene light); Lane 30 (vehicle models and `VEHICLE-CONTRACT.md`); Lane 12 (wallet purchase flow).
- **Testing duty.** `tools/guards/identity.test.ts` and `tests/e2e/identity-flow.spec.ts` green at every playing size; typecheck, lint, format and tests through `tools/dev/heavy.sh` before each hand-back.
- **Visual-quality duty.** Every family change shot at 844x390, 780x360, 1180x820 and 1440x900 into `docs/screens/lane25/`, beside the benchmark interface frames, and looked at.
- **First task.** IDENTITY.md, the icon and control families adopted across the client, and the first two flows easing in the running game. Done in this hand-back.

## Lane 29 — Sound library and placement (cloud C, 14 December 2026, late night)

Read in full: `CLAUDE.md`, the Lane 29 brief and the "Rules for every lane" in
`docs/LANES.md`, `docs/design/SOUND.md` (all of it, D-S1 to D-S5) and
`docs/design/STORY-SOUND.md`'s layers, the founder's message of 14 December
(`2026-12-14-architecture-interiors-galleries.md`) and the coordinator's
night-bed ruling.

- **Ownership.** The catalogue and the sourced files: `docs/design/SOUND-CATALOGUE.md`,
  `packages/content/src/sound/`, `tools/audio/import-library.ts`, the Lane 29 files in
  `apps/client/public/assets/audio/`, and the thin hooks that place them
  (`crossingCues`, `useOutdoorTone`, `SquareTone`, `ApplianceTone`, `placeTone`, `bedDriver`).
- **Deliverables.** Every sound with when, where, how loud, how often and its licence;
  CC0 or credited CC-BY files logged in `ASSETS.csv`; wired at the places events happen.
- **Dependencies.** Lane 16's engine (zones, emitters, intake); Lane 7 and 26 objects
  (fans, AC); Lane 3 / 6 footwear state; Lane 12 / 19 vehicles; Lane 13 clubs; Lane 17 crowds.
- **Testing duty.** Catalogue against files and `ASSETS.csv`; no control makes a sound;
  rewards only on guarded success paths; curves for wind, night and distance.
- **Visual-quality duty.** Sound has no picture; screenshots only where a visible change
  exists. None in this hand-back.
- **First task.** The catalogue and a first sourced set playing in the game. Done.

## Lane 35 — Shell and settings (14 December 2026, night, Cloud E)

Read in full: `CLAUDE.md`, `docs/BUILD-FLOW.md`, `docs/LANES.md` (rules, and the Cloud E
section and "Deep queues"), `docs/QUALITY-BAR.md`, the 14 December sections of
`docs/DECISIONS.md`, `docs/design/DESIGN-SYSTEM.md`, `docs/design/FRONTEND-INVENTORY.md`,
Lane 25's `docs/design/IDENTITY.md` (read only, not merged), and the 14 December chat
prompts (the frontend-transformation prompt's sections 1–3 line by line; the rest for
the interface rulings).

- **Ownership.** Inventory §1 (opening and shell), §2 (character screens) and §5
  (pause, settings, help look, recaps), on Lane 5's kit. Not the kit itself (§9), the
  HUD (§3), the phone (§4), story (§8) or Lane 36's §6–§7.
- **The reorganisation, acknowledged.** The interface base is neutral charcoal and
  off-white; the world supplies the colour. Gold is `--c-earned` only for things
  earned; purple is `--c-identity-*` only in the wordmark, the boot card and the
  loading identity; the identity boards are superseded for UI surfaces. Nothing is
  built in the old look.
- **Dependencies.** Lane 5's kit (Button, Panel, Sheet, Slider, SegmentedControl,
  TabBar, HotKey, MenuRow); Lane 25's icon, control and motion families when they
  land. Seams left for them: every new control is a kit `Button` or a raw button that
  composes `surface.module.css` in its own sheet (so swapping to
  `family.module.css` is one `composes` line); every motion reads `--dur-*`,
  `--ease` and `--stagger`, never a raw value, so the `--motion-*` tokens drop in;
  side sheets enter from their edge at 18% with a 0.98 scale, as IDENTITY.md §4 asks.
- **Proof duty.** `tests/e2e/lane35-shots.spec.ts` shoots every row at the four playing
  sizes (and the rotate card upright) into `docs/screens/lane35/after/`, with the old
  look kept in `docs/screens/lane35/before/`.

## Lane 10, the shared vertical kit (14 December 2026, late night)

What changed: one lift machine in `packages/sim/src/lift`; lift banks, stairs, escalators and lobbies in the building kit (`packages/content/src/building/vertical.ts`, `packages/world/src/building/vertical.ts`); `LiftShafts` running cars on the client; `liftRows` and `LiftPanel` taking any building's plate; Tern House on Tower Quay; lifts and stairs added to the glass tower, apartment tower, block, car park and terminal; night rooms fixed (the interior material was stuck at noon).
Who it serves: Lane 20 (mall lifts and escalators), Lanes 26 and 27 (towers, Studio 12A on floor 12), Lane 1 (terminal), Lane 17 (people riding them, through `callLift`), Lane 2 (placing Tern House).

Review fixes, same night: the harness sky is a gradient dome with an afterglow at dusk; the villa shot sees its garden and pool over a knee-high wall; the shadow box fits each framing, so no acne stripes; the harness street stands on the road kit's paving, asphalt and kerbs; shots are JPEG, 1280 wide. Cloud B's sound is wired: lobbies set the ear's zone, escalators hum as area emitters, lift dings and doors play at the landing (`BuildingSounds`, `playAt`).

## Lane 24b — Nosy's engine on the Anthropic API (cloud B), 14 December, late night

Read in full: `CLAUDE.md`, the cloud B common brief, `docs/design/COPILOT.md`, the
knowledge layer (`packages/sim/src/copilot/`, `packages/content/src/copilot/`), Lane
24 in `docs/LANES.md`, the navigation registry (`packages/sim/src/navigation/`),
`docs/DEPLOY.md`, `docs/design/ADMIN.md` §4 from the integration branch and its
staff migration, and Lane 24's in-progress sheet on `lane24-copilot` (to match its
seams, not to edit it).

- **Ownership.** `packages/copilot` (server only), `api/copilot.ts`, the wire
  contract `packages/shared/src/copilot.ts`, the engine numbers
  `packages/content/src/copilot/engine.ts`, the client seam
  `apps/client/src/copilot/api.ts`, migration `20261214190000_roomate_copilot_controls.sql`.
- **Deliverables.** `CopilotProvider` with knowledge-only and Anthropic providers;
  read-only tools over real data; checked replies; the streamed, zod-validated,
  rate-limited route on Vercel; kill switch and usage view for the admin panel; the
  guard that keeps the key out of the client.
- **Dependencies.** The founder's `ANTHROPIC_API_KEY` in Vercel (he pastes it); Lane
  24 wires the sheet to `askNosy`; Lane 6 builds the admin screen on the two staff
  functions; the brand bible when it merges.
- **Testing duty.** Every promise has a test with the model mocked; no test calls the
  API. SQL checks run against a real Postgres.
- **Visual-quality duty.** No screen of its own. Every line it can show is content or a
  checked model line in Nosy's voice; the sheet's look stays Lane 24's.
- **First task.** The engine end to end with a mocked provider. Done in this hand-back.

## Lane 20 — The mall (14 December 2026, late night, cloud A)

Read: `CLAUDE.md`, `docs/BUILD-FLOW.md`, `docs/LANES.md` (rules and every section
from the reorganisation on), `docs/QUALITY-BAR.md`, the 14 December decisions, the
mall passages of every 14 December prompt, `2026-12-14-architecture-interiors-galleries.md`,
`docs/design/DISTRICT-KITS.md` (Tower Quay), `docs/design/MAP.md`,
`docs/research/commercial-district.md` and `docs/research/library/mall-interior.md`.

- **Ownership.** The mall interior inside Lane 11's plaza complex: entrances,
  atrium, floors, galleries, bridges, escalators, lifts, food court, cinema lobby,
  services, mall staff and the car-park link. Folders: `world/mall/`,
  `content/mall/`, `sim/mall/`.
- **Deliverables.** `docs/design/MALL.md`; the shell with moving escalators and
  working lifts; shop units for Lane 11's brands; food court and cinema lobby;
  services down to bins and wet-floor signs; people; buying through the wallet.
- **Dependencies.** Lane 11 (brands, plaza), Lane 10 (shell outside, car park),
  Lane 7 (interior kit), Lane 1 (people in a place), Lane 15 (registry), Lane 25
  (interface parts), Lane 28 (planting), Lane 16 (sound), Lane 23 (budgets).
- **Testing duty.** Every rule unit-tested (layout, escalator path, lift machine,
  plan edges); all checks green through `tools/dev/heavy.sh` before each hand-back.
- **Visual-quality duty.** Every view at the four sizes, by day and night, beside
  `ref-mall-atrium-skylight.jpg` and `ref-mall-gallery-boutiques.jpg`.
- **First task now.** The shell, then shop units.

## Lane 26 — Homes by price tier (Cloud C, 14 December 2026, late night)

- **Ownership:** every home interior except Flat 3B: the price ladder, the five showcase homes' interiors, their furnishing and set dressing, their tests. `packages/content/src/homes/`, `docs/design/HOMES.md` Part A, `docs/screens/lane26/`.
- **Deliverables:** the tier document; the five showcase homes (high-rise studio first, then the penthouse, the Larkhill bungalow and duplex, The Crest), each furnished down to the small things, with colliders and no void.
- **Dependencies:** Lane 7 (kit: materials per home, floor finishes, new kinds), Lane 10 (shells), Lane 28 (planting), Lane 21 (estate roads), Lane 3 and Lane 32 (sit, sleep, cook in any interior, W-07), Lane 31 (W-03, W-06, W-11, W-12), Lane 33 (approved assets).
- **Testing duty:** vitest for furnishing, colliders and reach; Playwright no-void probe and shots at the four sizes by day and night for every home.
- **Visual-quality duty:** every home shot beside its named reference and sent back by me if it reads as a toy box.
- **First task:** Studio 12A, Tern House (done, materials blocked on the kit), then the Tower Nine penthouse.

## Lane 36 — Life screens and places (14 December 2026, night, Cloud E)

- **Read:** CLAUDE.md, BUILD-FLOW.md, LANES.md (rules, the reorganisation onward, "Every building
  works", "Deep queues"), QUALITY-BAR.md, DECISIONS.md 14 December, FRONTEND-INVENTORY.md,
  DESIGN-SYSTEM.md (v2), Lane 25's IDENTITY.md (read only, not merged), the 14 December chat prompts.
- **Owns:** inventory §6 and §7 plus the prompts in 3.22 and the Mend visit (3.23): how they look and
  flow, never their data or journey logic.
- **Builds on:** Lane 5's design system v2 (neutral base, `--key`, `--chip`, `--icon`; `--c-earned`
  for coins only). Lane 25's families go on at one seam: every icon in the area comes through
  `screens/lifekit/icons.ts`, every control is a kit `Button`, `Chip` or `IconButton`, no new
  hand-styled buttons.
- **Queue:** kept under "Lane 36" in `docs/TODO.md`, at least eight items, each with its proof.

## Lane 2 — World look and city layout (14 December 2026, night)

Read in full: `docs/BUILD-FLOW.md`, the "High-gen reorganisation" section of
`docs/LANES.md`, `docs/refs/chat-prompts/2026-12-14-high-gen-architecture-brands-reorg.md`
line by line, `docs/QUALITY-BAR.md` (17:00 and "Added 19:00"),
`docs/refs/chat-prompts/2026-12-14-skyscrapers-plazas-master-directive.md`, and the
reference frames in `docs/refs/benchmark/2026-12-14-quality-bar/` and
`docs/refs/benchmark/2026-12-14-high-gen/` (`ref-modern-duplex-street.jpg`,
`ref-six-category-board.jpg`).

What Lane 2 owns from tonight: the render pipeline (ground, sky, HDRI, light, PBR
materials, post by tier, night lighting), the city layout and its seven districts
plus the Ring Road, roads, pavements, crossings and street furniture, landscaping,
parks, forest and weather. Lane 2 places Lane 10's buildings. Building outsides go
to Lane 10, every shop and restaurant to Lane 11, fans, AC and comfort to Lane 7.

What Lane 2 commits to:

- **Nothing reads as a life-sim.** Every frame is judged beside its reference with
  one question: would anyone tell this is a sim from this frame?
- **The ground is the hero.** Asphalt with grain, patches and wet; paving with
  joints and edge stones; kerbs with height; drains, manholes, tactile paving and
  worn paint. No flat untextured surface anywhere I own.
- **The image-2 street is the residential standard for the ground and the
  planting:** a curved grey road, a stone kerb with a dropped edge, concrete
  driveways, trimmed hedges, lawns and young trees, laid out so Lane 10's
  duplexes drop onto plots with real setbacks.
- **No void.** Every edge ends in buildings, skyline, planting or terrain.
- **Real light, honestly measured.** Soft sun shadows, CC0 sky light, height fog,
  a post stack by tier, wet roads and lit signs at night. Every tier's cost is
  measured by the harness, never assumed; no frame rate is claimed without a device.
- **Stays ours:** three.js, CC0 or credited assets, no real brands, no copied
  layouts, the approved raccoons untouched.
