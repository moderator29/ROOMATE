# IMPLEMENTATION PLAN

Sequential stages. Each carries the eight things the founder's brief demands
(`docs/global/00-FOUNDER-BRIEF.md`, requirement 11): **scope, dependencies,
technical approach, files affected, acceptance criteria, testing, regression
checks, approval requirements.**

Stages run in order. A stage is finished when `pnpm typecheck`, `pnpm lint`,
`pnpm test` are green, its acceptance criteria are met and its regression
checks pass. Gate 2 stages do not begin until the founder approves Gate 1.

---

# GATE 1 — Clean Demo

## G1-1 — Repository hygiene and the determinism lint rule

|                         |                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Scope**               | Remove scratch files from the repo root; stop committing build output; add an ESLint rule forbidding non-deterministic APIs in `packages/sim`.                                                                                                                                                                                                                                                                                                                           |
| **Dependencies**        | None. Do this first; it is 30 minutes and it protects everything after.                                                                                                                                                                                                                                                                                                                                                                                                  |
| **Technical approach**  | Delete `count.tmp.ts`, `probe.tmp.mjs`, `probe2.tmp.mjs`, `shoot-tmp.mjs`, `shots.tmp.mjs`; add `dist/` and `*.tmp.*` to `.gitignore` and remove the tracked `dist/`. In `eslint.config.js` add an override for `packages/sim/**` with `no-restricted-globals` for `Math.random` usage via `no-restricted-syntax` (`CallExpression[callee.object.name='Math'][callee.property.name='random']`, the same for `Date.now`, `performance.now`, `setTimeout`, `setInterval`). |
| **Files affected**      | `.gitignore`, `eslint.config.js`, deletions at the repo root.                                                                                                                                                                                                                                                                                                                                                                                                            |
| **Acceptance criteria** | `git status` is clean after a build; `pnpm lint` fails if `Math.random()` is added to any file in `packages/sim`.                                                                                                                                                                                                                                                                                                                                                        |
| **Testing**             | Add the forbidden call to a scratch file, confirm lint fails, revert.                                                                                                                                                                                                                                                                                                                                                                                                    |
| **Regression checks**   | Full `pnpm typecheck && pnpm lint && pnpm test && pnpm build`.                                                                                                                                                                                                                                                                                                                                                                                                           |
| **Approval**            | None. Housekeeping.                                                                                                                                                                                                                                                                                                                                                                                                                                                      |

## G1-2 — Server-side simulation

|                         |                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| ----------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Scope**               | The clock, needs, household economy, cleanliness, rent, quests and the event director move from the browser into `HouseRoom`. The client stops computing them and starts rendering what it is told. `localGame.ts` survives as an offline adapter over the _same_ step function.                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| **Dependencies**        | G1-1.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| **Technical approach**  | Add `packages/sim/src/house/stepHouse.ts`: one pure function composing the existing `tickClock`, `stepNeeds`, `stepHousehold`, `stepQuests`, `rollEvent` and `grimySanityDrain` calls, taking and returning a `HouseSim` value and an `RngState`, and emitting `SimEvent[]`. Call it from `HouseRoom.#tick`. Extend `HouseState` with `day`, `minuteOfDay`, `phase`, `balanceMinor`, `cleanliness`, and add five `uint8` need fields to `PlayerState`. Emit the already-declared `need`, `clock` and `interaction` members of `simEventSchema`. Route interactions through `resolveInteraction` on the server rather than the fridge special case. Rewrite `localGame.ts` to call `stepHouse` with a local `RngState`, so there is one rule implementation. |
| **Files affected**      | New `packages/sim/src/house/stepHouse.ts` + test; `packages/sim/src/index.ts`; `apps/server/src/rooms/HouseRoom.ts`; `apps/server/src/rooms/schema.ts`; `apps/client/src/game/localGame.ts`; `apps/client/src/net/NetGame.tsx`, `NetHud.tsx`, `apps/client/src/game/store.ts`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| **Acceptance criteria** | Two browsers in one room show the same day, clock, balance, cleanliness and quest card within one tick. A need changed by an interaction in browser A is visible in browser B. Closing browser A does not change browser B's clock.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| **Testing**             | Unit: `stepHouse` determinism — same seed and inputs produce an identical state hash after 10,000 steps. Integration: a Colyseus test client joins, interacts, asserts broadcast events. End to end: a two-browser Playwright spec asserting agreement on clock, balance and the fridge.                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| **Regression checks**   | Movement prediction and reconciliation unchanged (`reconcile.test.ts`, `snapshots.test.ts` still pass); the offline Play path still works with no server; all 19 existing tests green; server tick p95 measured and under 10 ms.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| **Approval**            | Architectural, inside agreed scope — report, do not block. Flag to the founder only if the HUD's visible numbers change.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |

## G1-3 — Network hardening

|                         |                                                                                                                                                                                                                                                                                          |
| ----------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Scope**               | Make the existing rate limits actually work, and close the websocket origin hole.                                                                                                                                                                                                        |
| **Dependencies**        | None; can run in parallel with G1-2.                                                                                                                                                                                                                                                     |
| **Technical approach**  | `app.set('trust proxy', 1)` in `apps/server/src/index.ts`. Add an origin check at room join against the same allow-list the CORS middleware uses, rejecting with a named close code. Add a per-IP join-attempt budget alongside the create budget. Set `NODE_ENV=production` on Railway. |
| **Files affected**      | `apps/server/src/index.ts`, `apps/server/src/rooms/HouseRoom.ts`, Railway environment.                                                                                                                                                                                                   |
| **Acceptance criteria** | With `X-Forwarded-For` set, two different addresses get two different create budgets. A socket opened from an unlisted origin is refused with a readable reason.                                                                                                                         |
| **Testing**             | Supertest-style unit tests on the HTTP routes with forged headers; a manual socket attempt from an unlisted origin.                                                                                                                                                                      |
| **Regression checks**   | Normal join from the deployed client still works, including from a Vercel preview URL.                                                                                                                                                                                                   |
| **Approval**            | None.                                                                                                                                                                                                                                                                                    |

## G1-4 — Save envelope and migration

|                         |                                                                                                                                                                                                                                                                        |
| ----------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Scope**               | One versioned save envelope, field-level recovery, a migration from `roomate.profile.v2`, and household autosave.                                                                                                                                                      |
| **Dependencies**        | G1-2 (the household state must be authoritative before it is worth saving).                                                                                                                                                                                            |
| **Technical approach**  | As set out in `SAVE_SYSTEM.md` §3: `roomate.save` holding `{ schema, savedAt, personal, household }`; per-section zod parsing with per-section defaults; a `MIGRATIONS` ladder with `fromV2`; writes on a 10-second interval, on `visibilitychange` and on `pagehide`. |
| **Files affected**      | New `apps/client/src/state/save.ts` + test; `apps/client/src/state/profile.ts`; `apps/client/src/audio/bus.ts` (fold its settings into the envelope).                                                                                                                  |
| **Acceptance criteria** | A player who reloads mid-session keeps their name, character, coins, settings and the household's day and balance. A hand-corrupted `household` section loses only the household.                                                                                      |
| **Testing**             | Fixture test of a real v2 payload migrating to v3; corruption tests per section; a Playwright reload test.                                                                                                                                                             |
| **Regression checks**   | First run with empty storage still boots to Title; storage refused (private browsing) still plays.                                                                                                                                                                     |
| **Approval**            | None.                                                                                                                                                                                                                                                                  |

## G1-5 — Reconnection and failure states

|                         |                                                                                                                                                                                                                                                             |
| ----------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Scope**               | Every network failure has a friendly message, a visible state and a retry (`CLAUDE.md` §6).                                                                                                                                                                 |
| **Dependencies**        | G1-3.                                                                                                                                                                                                                                                       |
| **Technical approach**  | Extend `ConnectionOverlay.tsx` with the four states — connecting, reconnecting (with the 60-second budget counting down), failed (with retry), kicked (with the reason, including close code 4290) — using copy from `packages/content/src/copy/errors.ts`. |
| **Files affected**      | `apps/client/src/net/ConnectionOverlay.tsx`, `connection.ts`, `packages/content/src/copy/errors.ts`.                                                                                                                                                        |
| **Acceptance criteria** | Killing the server mid-session shows "reconnecting" with a countdown, then a friendly failure with a working retry. No raw error text, no code, no blank screen.                                                                                            |
| **Testing**             | Playwright with the server stopped and restarted mid-test; screenshots of each state at 390×844.                                                                                                                                                            |
| **Regression checks**   | A normal join shows no overlay for longer than the connect itself.                                                                                                                                                                                          |
| **Approval**            | Copy is player-visible: include the lines in the report.                                                                                                                                                                                                    |

## G1-6 — Performance measurement and the CI gate

|                         |                                                                                                                                                                                                                                                                                                                            |
| ----------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Scope**               | Measure B1, B2, B3, B5, B6, B9; commit a baseline; fail CI on regression.                                                                                                                                                                                                                                                  |
| **Dependencies**        | G1-2 (measuring before the architecture settles wastes the baseline).                                                                                                                                                                                                                                                      |
| **Technical approach**  | `tools/perf/bundle-report.ts` as described in `PERFORMANCE.md` §3; a Playwright performance spec sampling frame deltas and `renderer.info`; `pnpm perf`; a CI job with the thresholds in `PERFORMANCE.md` §5. Route-split the shell screens that are not needed at boot and verify the 3D graph is not in the entry chunk. |
| **Files affected**      | New `tools/perf/`, `tests/e2e/perf.spec.ts`, `docs/perf/baseline.json`, `package.json`, `.github/workflows/ci.yml`, `apps/client/src/app/Router.tsx` (lazy routes).                                                                                                                                                        |
| **Acceptance criteria** | `pnpm perf` prints every budget with pass or fail. CI fails on a deliberate 500 KB import added to the entry chunk.                                                                                                                                                                                                        |
| **Testing**             | The deliberate-regression test above, reverted.                                                                                                                                                                                                                                                                            |
| **Regression checks**   | Lazy routes still render; no loading state regressions; screenshots unchanged.                                                                                                                                                                                                                                             |
| **Approval**            | None, unless a budget cannot be met — then it is a founder decision.                                                                                                                                                                                                                                                       |

## G1-7 — Visual and finish pass

|                         |                                                                                                                                                                                       |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Scope**               | Screenshots at all five sizes for every screen and the flat; each placed beside the reference it matches; fix what does not match.                                                    |
| **Dependencies**        | G1-2 to G1-6.                                                                                                                                                                         |
| **Technical approach**  | Extend the existing `shell-shots.spec.ts` to cover the flat and every HUD state. Compare against `docs/refs/04` (world), `docs/refs/brand/10` (shell) and `docs/refs/brand/11` (HUD). |
| **Files affected**      | `tests/e2e/shell-shots.spec.ts`, `docs/screens/**`, whatever the comparison shows is wrong.                                                                                           |
| **Acceptance criteria** | Five sizes per screen in `docs/screens/`; no emoji, no filler, no debug text; every button has hover, pressed, disabled and focus states; safe areas respected.                       |
| **Testing**             | `pnpm test:e2e`; manual inspection of every shot.                                                                                                                                     |
| **Regression checks**   | Zero console errors or warnings we caused.                                                                                                                                            |
| **Approval**            | The founder sees these. Report with paths.                                                                                                                                            |

## G1-8 — Deploy and proof pack

|                         |                                                                                                                                                                     |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Scope**               | Client on Vercel, server on Railway, both from GitHub on push to main; `docs/PROOF.md` with the live link, measurements and an honest real-versus-placeholder list. |
| **Dependencies**        | All of G1.                                                                                                                                                          |
| **Technical approach**  | Per `docs/TODO.md` 02.9. One environment variable, `VITE_SERVER_URL`. Two-browser test against the live link.                                                       |
| **Files affected**      | Deployment configuration, `docs/PROOF.md`, `docs/TODO.md`.                                                                                                          |
| **Acceptance criteria** | Two phones join the same flat from the link and see each other move. Measurements recorded.                                                                         |
| **Testing**             | Playwright against `E2E_BASE_URL` pointed at production.                                                                                                            |
| **Regression checks**   | `/health` reachable; CORS correct from the production origin.                                                                                                       |
| **Approval**            | **Gate 1 approval. Stop here and wait.** `RAILWAY_TOKEN` is still outstanding (`docs/TODO.md`).                                                                     |

---

# GATE 2 — Living flat _(not started; requires Gate 1 approval)_

## G2-1 — `Ruleset` threading

**Scope** `packages/sim` takes tuning as an argument instead of importing it.
**Dependencies** Gate 1 approved.
**Technical approach** `ARCHITECTURE.md` §4. `Ruleset = TuningProfile & { apartment }`, built once per room and once per client session; `DEFAULT_TUNING` already exists and is currently unread.
**Files affected** Every module in `packages/sim` and its test; `HouseRoom.ts`; `localGame.ts`.
**Acceptance criteria** No `import { NEEDS | ECONOMY | CLOCK | MOVEMENT | INTERACT } from '@roomate/content'` remains in `packages/sim`; a test constructs a second ruleset with doubled rent and observes doubled rent.
**Testing** Every existing sim test re-run with the default ruleset, unchanged results; one new test with an alternate ruleset.
**Regression checks** Byte-identical sim behaviour under `DEFAULT_TUNING` — assert via the state-hash test from G1-2.
**Approval** Report only; no player-visible change.

## G2-2 — Identity and persistence

**Scope** Supabase project, anonymous auth, the eight-table core schema, RLS, server-side save.
**Dependencies** G2-1.
**Technical approach** `DATABASE.md` §4 and §6; `SAVE_SYSTEM.md` §4. Server writes with the service role; client reads its own rows only.
**Files affected** New `supabase/migrations/`, `apps/server/src/persistence/`, `apps/client/src/state/save.ts`, `.env.example`.
**Acceptance criteria** A household survives a server restart; a player keeps progression across devices; an RLS test proves player A cannot read player B.
**Testing** RLS integration tests; a restart test; a migration applied to a branch database in CI.
**Regression checks** The game still plays with Supabase unreachable, degrading to local save.
**Approval** Founder: this is the first time player data is stored. Confirm anonymous-only and retention (`DATABASE.md` §8).

## G2-3 — Agents in the room (AI stage A1–A2)

**Scope** Three AI roommates as real agents: present in state, walking, using objects, chosen by utility scoring with personality weights.
**Dependencies** G2-1.
**Technical approach** `AI_SIMULATION.md` §3–§6 and §12 stages A1–A2. Waypoint navigation first (§11 cut 1), agents join `HouseState.players` with `isAgent: true`.
**Files affected** New `packages/sim/src/ai/**`; `HouseRoom.ts`; `schema.ts`; `apps/client/src/net/RemoteRaccoons.tsx`.
**Acceptance criteria** Three roommates move, use objects and are visible in the Roommates panel; the AI share of the tick stays under 4 ms; the same seed replays the same day.
**Testing** Determinism hash test over 10,000 ticks; a tick-budget benchmark; a scripted scenario test (dishes left → a roommate reacts).
**Regression checks** Player movement, prediction and interpolation unaffected; frame rate within the B3 budget with four skinned characters.
**Approval** Founder: the first time the flat is populated by non-players. Show it.

## G2-4 — Schedules, speech, mood (A3–A4)

**Scope** Per-personality daily routines; reaction bubbles; a mood bucket on the face.
**Dependencies** G2-3.
**Acceptance criteria** A night owl and a hustler have visibly different days; every reaction is legible on a 390 px screen within two seconds.
**Testing** A scripted 24-sim-hour run asserting each personality's goal histogram.
**Regression checks** Tick budget; no new client-side logic.
**Approval** Copy is player-visible; report the lines.

## G2-5 — Memory and relationships (A5)

**Scope** Bounded memory, trust and warmth, the dishes chain end to end including escalation to an argument event.
**Dependencies** G2-3, G2-4, G2-2 (memory persists).
**Acceptance criteria** The worked example in `AI_SIMULATION.md` §6 reproduces in all three branches on demand with fixed seeds.
**Testing** Three scenario tests, one per branch; a memory-bound test proving the cap holds.
**Regression checks** Save size per household stays under a stated ceiling.
**Approval** Founder: behaviour change players will notice.

## G2-6 — Infrastructure

**Scope** Redis presence and driver; Sentry; PostHog; the performance gate extended to the server tick.
**Dependencies** G2-2.
**Acceptance criteria** Two server instances share one room registry; errors arrive in Sentry with release tags; `/health` reports tick p95.
**Testing** Two-instance local run joining by code across instances.
**Regression checks** Single-instance behaviour unchanged; no analytics before consent where required.
**Approval** Founder: new third-party services and accounts (`CLAUDE.md` §11 — accounts belong to ROOMATE).
