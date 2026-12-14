# Acknowledgements of the founder's directives

Each lane records here that it has read the directive in full and what it
commits to. Newest first.

## Lane 6 — Bugs, help and admin (14 December 2026, night)

Read in full: `CLAUDE.md`, `docs/BUILD-FLOW.md`, `docs/QUALITY-BAR.md`, `docs/LANES.md`
(the master directive, the re-split and the twelve-lane section), and line by line
`docs/refs/chat-prompts/2026-12-14-skyscrapers-plazas-master-directive.md` (§19 admin
and support, §20 the copilot as mine) and
`docs/refs/chat-prompts/2026-12-14-high-gen-architecture-brands-reorg.md`. Looked at
`docs/refs/founder-bugs/2026-12-14/` and the reference frames named in BUILD-FLOW.

- **Ownership:** the founder's bugs (collision, the slippers option, the portrait
  card, the two purses, the sim clock), help and support, the admin panel and its
  database rules, the copilot design, and the repo-wide audit of old-look and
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
  administrator, and a model provider key for the copilot.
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
