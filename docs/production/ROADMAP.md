# ROADMAP

Gate 1 first, approved, then expand incrementally — the founder's own rule
(`docs/VISION.md` §1, `docs/global/00-FOUNDER-BRIEF.md` requirement 11).
Nothing beyond Gate 1 is built without approval.

---

## The gates

| Gate   | Name                        | Scope in one line                                                                             | State                  |
| ------ | --------------------------- | --------------------------------------------------------------------------------------------- | ---------------------- |
| **1**  | **Clean Demo**              | One flat, four raccoons, a real shell around a real game, multiplayer that agrees with itself | in progress            |
| **2**  | Living flat                 | Server-authoritative simulation, persistence, identity, character AI, the `Ruleset` seam      | designed, not approved |
| **3**  | The building and the street | A second and third venue, travel between rooms, jobs loop v1                                  | outlined               |
| **4**  | One country pack            | The pack schema, the loader, the admin panel's authoring path, one country end to end         | outlined               |
| **5+** | The global world            | More destinations, travel journey, embassy simulation, rankings, seasons                      | brief only             |

Gates 3 and beyond are shaped by `docs/global/`; this roadmap does not
duplicate them.

---

## Gate 1 — Clean Demo

**The bar** (`docs/VISION.md` §5): a player goes Boot → Title → Home →
Create → Flat 3B → live with other people and never thinks "prototype".

### Done

- Monorepo, strict TypeScript, CI running typecheck, lint, format, test, build
- Three raccoon GLBs inside the model contract, with a contract test
- Flat 3B as data; the room built from it; props, lighting, camera rig
- Movement, collision, the sim clock, needs, interactions, economy, quests,
  the event director, speech — all pure, all tested
- The wire protocol with zod validation on every message
- `HouseRoom`: 10 Hz tick, server-authoritative movement, rate limits,
  cooldowns, reconnection, room codes
- Client prediction, reconciliation and remote interpolation, with tests
- Thirteen shell screens, the UI kit, the HUD matching the founder's board,
  audio with an iOS unlock

### Remaining, in priority order

| #   | Item                                                   | Why it is Gate 1                                                                                                                              | Owner doc              |
| --- | ------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------- |
| 1   | Move the simulation into `HouseRoom`                   | Four players currently see four different clocks and four different balances. A demo that disagrees with itself fails in front of the founder | `MULTIPLAYER.md` §3    |
| 2   | `trust proxy`, websocket origin check, join rate limit | The rate limits do not currently work behind Railway's proxy                                                                                  | `SECURITY.md` §4       |
| 3   | Save envelope with migrations                          | A refresh restarts the week; a future field wipes the profile                                                                                 | `SAVE_SYSTEM.md` §3    |
| 4   | Performance measurement and CI gate                    | Every budget is unenforced                                                                                                                    | `PERFORMANCE.md` §5    |
| 5   | Reconnection UI with the 60-second budget and a retry  | `CLAUDE.md` §6                                                                                                                                | `MULTIPLAYER.md` §5    |
| 6   | Determinism lint rule on `packages/sim`                | Cheap, permanent                                                                                                                              | `ARCHITECTURE.md` §7   |
| 7   | Screenshots at all five sizes, deploy, proof pack      | The founder's evidence                                                                                                                        | `RELEASE_CHECKLIST.md` |
| 8   | Repo hygiene: remove `*.tmp.*` and committed `dist/`   | Nothing half-finished in the pull request                                                                                                     | `RELEASE_CHECKLIST.md` |

**Exit criteria:** every item above closed, all five screenshot sizes
captured and compared against the references, budgets measured and recorded,
a two-browser session proven on the live link, and the founder's approval.

---

## Gate 2 — Living flat

Only after approval. Four strands, in dependency order:

1. **`Ruleset` threading** — `packages/sim` takes its tuning as an argument
   instead of importing it. Prerequisite for everything else.
   (`ARCHITECTURE.md` §4)
2. **Identity and persistence** — Supabase anonymous auth, the eight-table
   core schema, RLS, server-side saves. (`DATABASE.md` §4, `SAVE_SYSTEM.md` §4)
3. **Character AI** — stages A1 to A6 of `AI_SIMULATION.md` §12: agents,
   goals, schedules, speech, memory and relationships, navigation. This is
   the strand the founder cares most about.
4. **Infrastructure** — Redis presence so rooms and limits are cluster-wide;
   Sentry and PostHog; the performance gate extended to the server.

**Exit criteria:** a player can leave the flat, come back tomorrow and find
the household where they left it, with three roommates who have been living
there; two browsers agree on every number; the AI tick budget holds.

---

## Gate 3 — The building and the street

- A `VenueRoom` generalising `HouseRoom`, with `placeKey` addressing
- Two more venues (a corridor/stairwell and one street-level location)
- Travel between venues as a server-side hand-off with a signed token
- Jobs loop v1: find work, do a shift, get paid, spend
- The Map screen becomes real instead of a list of locked cards

---

## Gate 4 — One country pack, end to end

- `packages/packs`: the zod schema, versioning, provenance, the pure loader
- `packages/world`: place addressing and the travel state machine
- `apps/admin`: draft → review → approve → publish → rollback
- The proper-noun lint rule, enforcing "no country name in engine code"
- One country authored entirely through the panel, with sources and
  confidence levels on every country-specific decision

If a country pack cannot be authored, reviewed and published without a code
change, the architecture has failed and Gate 5 does not start.

---

## Sequencing rules

1. One gate at a time; approval between gates.
2. Within a gate, the stages in `IMPLEMENTATION_PLAN.md` run in order.
3. Every stage ends green: typecheck, lint, test, screenshots, budgets.
4. Nothing working is overwritten without a line in `docs/DECISIONS.md`.
5. New ideas go to `docs/IDEAS.md` and wait, unless they are small polish
   inside the current scope.
