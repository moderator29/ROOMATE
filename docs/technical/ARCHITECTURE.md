# ARCHITECTURE

Written 2026-12-05 by reading the tree, not the spec. Everything in section 1
is what the repository actually contains today; everything after it is marked
`Gate 1`, `Gate 2` or `later`.

Binding: `CLAUDE.md` sections 7 (fixed stack) and 8 (code quality).
Companion documents: `DATABASE.md`, `MULTIPLAYER.md`, `AI_SIMULATION.md`,
`SAVE_SYSTEM.md`, `SECURITY.md`, `PERFORMANCE.md`.

---

## 1. The monorepo as it stands

pnpm workspaces, `apps/*` and `packages/*`, strict TypeScript project
references built with `tsc --build`. Node >= 22, pnpm 10.28.0.

| Workspace          | Files                       | What it really is today                                                                                                                                                                                                                                             |
| ------------------ | --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `packages/shared`  | 4                           | The wire contract. `protocol.ts` (zod schemas for join, move, interact, emote, ping; a `simEventSchema` discriminated union; a `NET` constants block) and `roomCode.ts` (four-letter consonant codes, deny-list, validation).                                       |
| `packages/content` | ~26                         | All tuning and all player-facing copy as frozen module-scope consts: characters, personalities, `apartment/flat-3b`, palette, clock, needs, interactions, economy, events, speech, quests, money, destinations, plus a `copy/` tree.                                |
| `packages/sim`     | 12 modules, 10 with tests   | The deterministic rules: mulberry32 RNG with a state-passing API, sim clock, needs, collision, obstacle building, movement, interaction resolver, household economy, event director, quests, speech. No `Math.random`, no `Date.now`, no timers — verified by grep. |
| `apps/server`      | 3                           | Express (`/health`, `POST /rooms`, `GET /rooms/:code`) plus one Colyseus 0.18 room, `house`, `filterBy(['code'])`, 4 clients, 10 Hz tick.                                                                                                                           |
| `apps/client`      | ~120                        | Vite + React + R3F. Thirteen shell screens, a ~30-component UI kit, the in-flat HUD, a prop registry scene, a net layer (snapshots, reconciliation, connection), zustand stores.                                                                                    |
| `tools/`           | assets, audio, brand, meshy | Node scripts run with `tsx`. The Meshy character pipeline with its spend ledger lives here.                                                                                                                                                                         |

Tests: 19 `*.test.ts` run by vitest; two Playwright specs (`character-shots`,
`shell-shots`). CI (`.github/workflows/ci.yml`) runs typecheck, lint, format
check, test and build on every push.

### The dependency graph that exists

```
packages/shared  ──────────────┐
      ▲                        │
packages/content ──► packages/sim ──► apps/server
      │                        │
      └────────────────────────┴────► apps/client
```

`packages/sim` imports from `packages/content` but never from `apps/`. That
rule holds. The client and the server both resolve the workspace packages to
**source**, not `dist`, through aliases in `vite.config.ts` and
`vitest.config.ts`, so the dev server and the tests cannot run against a stale
build.

### What is honestly missing today

| Gap                                                                                                                                                                                                                                                                                                                                                                                                                           | Where it bites                             |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------ |
| **Two simulations, one of them client-side.** `apps/client/src/game/localGame.ts` owns a full single-player loop: clock, needs, household, director, quests, bubbles. The server runs movement and a fridge flag only. The HUD numbers a player sees in a networked room are not server truth.                                                                                                                                | `MULTIPLAYER.md` §6, `AI_SIMULATION.md` §9 |
| **No persistence of any kind.** No database, no account, no `playerId` that survives a disconnect. `apps/client/src/state/profile.ts` and `audio/bus.ts` write `localStorage` (zod-validated on read); that is the whole save system.                                                                                                                                                                                         | `SAVE_SYSTEM.md`, `DATABASE.md`            |
| **No character AI.** Nothing in the tree schedules, decides, navigates or remembers. `localGame.ts` fabricates three roommates as static rows for the panel. Grep for `npc`, `behaviour`, `utility`, `schedule` returns nothing in `packages/sim`.                                                                                                                                                                            | `AI_SIMULATION.md`                         |
| **Tuning is baked into the import graph.** `HouseRoom.ts` does `import { FLAT_3B, MOVEMENT } from '@roomate/content'` at module scope; `packages/sim` imports `NEEDS`, `ECONOMY`, `CHORES`, `CLOCK`, `QUEST_COPY` the same way. `packages/content/src/tuning.ts` defines a `TuningProfile` type and a single `DEFAULT_TUNING`, but **nothing reads it**. A second world cannot have different numbers without a second build. | §4 below                                   |
| **Single process, in-memory everything.** Colyseus uses the default local presence and driver; the room ceiling (250) and the per-IP create budget are per-process maps. Two instances would not see each other's rooms.                                                                                                                                                                                                      | `MULTIPLAYER.md` §9                        |
| **No performance gate in CI.** No bundle-size check, no frame-rate assertion. The budgets in `BUILD_SPEC.md` are written down and not enforced.                                                                                                                                                                                                                                                                               | `PERFORMANCE.md` §5                        |
| **Working tree clutter.** `count.tmp.ts`, `probe.tmp.mjs`, `probe2.tmp.mjs`, `shoot-tmp.mjs`, `shots.tmp.mjs` and a committed `dist/` sit at the repo root. They are not part of the build; they should not reach the Gate 1 pull request.                                                                                                                                                                                    | `RELEASE_CHECKLIST.md`                     |

---

## 2. The target: four layers, one engine

The founder's diagram (`docs/refs/global/40-core-engine-architecture.png`) is
an instruction, not a sketch: **one ROOMATE engine with configurable worlds,
never a hundred separate games.**

```
┌──────────────────────────────────────────────────────────┐
│ CORE ENGINE        characters · multiplayer · economy    │  packages/sim
│                    inventory · progression · AI          │  packages/shared
├──────────────────────────────────────────────────────────┤
│ GLOBAL WORLD       country data · cities · travel        │  packages/world
│ SYSTEM             localisation · events                 │  packages/packs
├──────────────────────────────────────────────────────────┤
│ COUNTRY PACKS      data + assets, versioned, fetched     │  content, not code
├──────────────────────────────────────────────────────────┤
│ ADMIN PANEL        author · review · approve · publish   │  apps/admin
└──────────────────────────────────────────────────────────┘
```

Read downwards, each layer may depend only on the one above it. A country pack
is **data**; it never ships code. The admin panel writes packs; it is not in
the game's runtime path.

### The invariant, stated so it can be tested

> No file under `packages/sim`, `packages/shared`, `apps/server` or
> `apps/client` may contain the name of a country, a city, a currency, a
> language, a dish, a holiday or a landmark.

This is already nearly true, and it is why the Coin exists
(`packages/content/src/money.ts`, decision of 2026-12-05). An ESLint rule
checking source text against the pack registry's proper-noun list makes it a
build failure rather than a review note. `Gate 2`.

Corollary: anything a pack may vary must have a **global default**. A pack that
omits a section inherits the default and is flagged incomplete in the admin
tool. Nothing crashes, nothing needs a code change.

---

## 3. Package boundaries, and the rules that keep them

| Package                          | May import                                                 | May never                                                                         | Purity                                |
| -------------------------------- | ---------------------------------------------------------- | --------------------------------------------------------------------------------- | ------------------------------------- |
| `packages/shared`                | zod                                                        | anything else in the repo except itself                                           | pure                                  |
| `packages/content`               | `shared`                                                   | `sim`, `apps`                                                                     | pure data, no logic beyond formatting |
| `packages/sim`                   | `shared`, `content` (today), a `Ruleset` argument (target) | `apps/*`, three.js, React, Colyseus, DOM, `Math.random`, `Date.now`, `setTimeout` | pure, deterministic, seeded           |
| `packages/world` _(new, Gate 2)_ | `shared`                                                   | I/O, `apps/*`                                                                     | pure types + state machines           |
| `packages/packs` _(new, Gate 2)_ | `shared`, zod                                              | I/O, `apps/*`                                                                     | pure schema, loader, merger           |
| `apps/server`                    | all packages, Colyseus, express, zod                       | client code                                                                       | authority                             |
| `apps/client`                    | all packages, three, R3F, zustand, howler                  | server internals                                                                  | presentation + prediction             |
| `apps/admin` _(new, later)_      | `packs`, `world`                                           | `sim`, `apps/*`                                                                   | tooling                               |

**The rule on `packages/sim` is the one that matters most.** It is the reason
the global expansion is feasible at all, it is why the client can predict, and
it is why a replay or a save can be trusted. Specifically:

1. Every function takes its time step as an argument and reads no clock.
2. Randomness is a value (`RngState`) threaded through calls, never a global.
3. State is returned, never mutated in place.
4. No import reaches outside `shared` and `content`.
5. Every module has a `.test.ts` beside it.

All five hold today. Nothing added for AI, travel or packs may break them.

---

## 4. The one structural change Gate 1 should make: `Ruleset`

Today `packages/sim` reaches up and takes its numbers:

```ts
// packages/sim/src/needs/needs.ts — as it is now
import { NEEDS } from '@roomate/content';
```

`packages/content/src/tuning.ts` already declares the shape of the fix —
`TuningProfile { clock, needs, economy, interact }` with one
`DEFAULT_TUNING` — but no caller passes it. The change is mechanical and
should land while the surface is small:

```ts
// target
export function stepNeeds(
  rules: Ruleset,
  needs: Needs,
  dtHours: number,
  mods?: NeedModifiers,
): Needs;
```

with `Ruleset = TuningProfile & { apartment: ApartmentDef }`, constructed once
per room on the server and once per session on the client. Cost: a parameter on
roughly twenty functions and their tests. Benefit: a second world, a difficulty
mode, an admin-tuned value and a regression fixture all become data.

Do this at the **start of Gate 2**, not mid-Gate-1 — it touches every sim test
and Gate 1 is about finishing the demo. It is on the critical path for
everything else, so it is stage one of `IMPLEMENTATION_PLAN.md`.

---

## 5. Where each concern lives

| Concern                                | Owner                                                             | Notes                                                                                |
| -------------------------------------- | ----------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| Movement rules                         | `packages/sim/src/core/movement.ts`                               | Run identically on client (predict) and server (decide).                             |
| Collision                              | `packages/sim/src/world/`                                         | Obstacles built once per room from `ApartmentDef`.                                   |
| Needs, economy, quests, events, speech | `packages/sim`                                                    | Pure; today driven by the client, must move to the server.                           |
| Character AI                           | `packages/sim/src/ai/` **(new, Gate 2)**                          | Deterministic utility scoring, server-ticked. See `AI_SIMULATION.md`.                |
| Tuning numbers                         | `packages/content`                                                | Never inside system code (`CLAUDE.md` §8).                                           |
| Player-visible copy                    | `packages/content/src/copy/`                                      | Already keyed, which makes localisation additive.                                    |
| Wire contract                          | `packages/shared/src/protocol.ts`                                 | Every client message validated with zod on the server.                               |
| Authority                              | `apps/server/src/rooms/`                                          | Everything except the local player's predicted movement.                             |
| Rendering, input, HUD                  | `apps/client/src`                                                 | No rules. `localGame.ts` is the seam that must be replaced by a networked `GameApi`. |
| Persistence                            | Supabase **(Gate 2)**                                             | See `DATABASE.md`. `localStorage` is the Gate 1 answer and it is honest about it.    |
| Asset bundles                          | `apps/client/public/assets` (Gate 1) → per-pack CDN URLs (Gate 2) | Packs are never bundled into the client build.                                       |

---

## 6. Runtime shape

### Gate 1 (today, plus the Gate 1 work)

```
Browser ──HTTPS──► Vercel (static client)
   │
   └──WSS────────► Railway (one Node process: express + Colyseus 'house')
                      in-memory rooms, no database
```

### Gate 2

```
Browser ──► Vercel (client)                 Admin ──► Vercel (apps/admin)
   │  ├─ pack JSON + assets from CDN                    │
   │  └─ Supabase anon auth, PostgREST (RLS)            └─► Supabase (packs, review)
   └──WSS──► Railway (N Colyseus processes)
                 ├─ Redis presence + driver (shared room registry)
                 └─ Supabase service role (save, ledger, rankings)
```

The client never writes game state to Supabase directly. It reads its own
profile through RLS; everything that affects money, progression or rankings is
written by the server with the service-role key. `SECURITY.md` §4 covers why.

---

## 7. What would go wrong, and the guard for each

| Risk                                                            | Guard                                                                                                                                                                             |
| --------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| The sim stops being deterministic because somebody adds a timer | ESLint `no-restricted-globals`/`no-restricted-syntax` on `packages/sim` for `Math.random`, `Date.now`, `performance.now`, `setTimeout`, `setInterval`. A one-file rule. `Gate 1`. |
| Rules leak into `apps/client` because the HUD needs one number  | Code review plus a lint rule: `apps/client` may not export anything whose name matches `step*`, `resolve*`, `roll*`. Softer, but it catches drift. `Gate 2`.                      |
| A country name lands in engine code                             | The proper-noun lint rule, §2. `Gate 2`.                                                                                                                                          |
| Two simulations diverge                                         | Delete the second one: `localGame.ts` becomes a thin offline adapter around the same server-side step function. `Gate 1`, stage 3 of the implementation plan.                     |
| The pack loader becomes a plugin system                         | Packs are JSON validated by zod and never evaluated. No `eval`, no dynamic `import()` of pack content, no code in a pack, ever.                                                   |
