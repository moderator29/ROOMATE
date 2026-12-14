# Acknowledgements of the master directive

Each lane records here that it has read `docs/QUALITY-BAR.md` in full and
`docs/refs/chat-prompts/2026-12-14-skyscrapers-plazas-master-directive.md`
line by line (`docs/LANES.md`, "every lane reads").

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
