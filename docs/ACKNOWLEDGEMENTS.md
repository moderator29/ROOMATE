# Acknowledgements of the founder's directives

Each lane records here that it has read the directive in full and what it
commits to. Newest first.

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
