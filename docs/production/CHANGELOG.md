# CHANGELOG

Started 2026-12-05 from the real git history (`git log --oneline`, 21
commits, all dated 2026-12-05 — the project is one day old). Entries below
describe what the commits actually contain, not what was planned.

Format: reverse chronological, grouped by the prompt that produced the work.
Unreleased means merged to the working branch `claude/great-fermi-wobbgh`;
nothing has shipped to a player yet.

---

## Unreleased — Gate 1, in progress

### Documentation (a390613)

- Recorded the founder's missing-systems brief and the `docs/` structure it
  asks for: `gameplay/`, `world/`, `player-guide/`, `ui-ux/`, `admin/`,
  `technical/`, `production/`.
- Added `docs/technical/` (`ARCHITECTURE`, `DATABASE`, `MULTIPLAYER`,
  `AI_SIMULATION`, `SAVE_SYSTEM`, `SECURITY`, `PERFORMANCE`) and
  `docs/production/` (`ROADMAP`, `IMPLEMENTATION_PLAN`, `TESTING_STRATEGY`,
  `RELEASE_CHECKLIST`, this file), written against the real tree.

### The shell, the HUD and the net layer (462421c, 3df89c0, 79d8c58)

- Thirteen screens: boot, title, home, create character, settings, shop,
  inventory, map, friends, leaderboard, events, stats, profile.
- A UI kit of roughly thirty components on dark-chrome tokens with a gold
  brand, plus the profile store persisted to `localStorage` and validated
  with zod on read.
- The in-flat HUD from the founder's board: needs meters, clock pill, room
  title, quest card, alert card, radial action wheel, action tags, speech
  bubbles, player list.
- Audio with an iOS unlock on the Play button, footsteps and a sound bus.
- The network layer: connection, join gate, nameplates, remote raccoons,
  snapshot interpolation at a 150 ms delay and client-side reconciliation,
  both pure and both tested.

### The world and the rules (bc00dac, b22605a, 9ef5d7f, e7ff57e)

- Flat 3B built entirely from data (`packages/content/src/apartment/`):
  rooms, walls with openings, objects with footprints, verbs, interaction
  points and tag anchors.
- A raccoon in the room, moving: `stepMovement` with acceleration,
  deceleration, limited turn rate and axis-separated slide collision, shared
  by the client's prediction and the server's authority.
- The simulation package: seeded mulberry32 RNG with a state-passing API, the
  sim clock, five needs, the interaction resolver, household economy with
  rent and cleanliness, the event director, quests and speech. Every module
  with a test; no `Math.random`, no `Date.now`.
- The currency settled: one invented Coin, code `RMC`, stored as an integer
  in minor units, never written with a real symbol.

### Multiplayer (3df89c0, 462421c)

- `packages/shared/src/protocol.ts`: zod schemas for join, move, interact,
  emote and ping; a `SimEvent` discriminated union; the `NET` constants.
- Four-letter room codes from a curated 19-consonant alphabet with a
  deny-list, minted server-side with `crypto.randomInt`.
- `HouseRoom`: 10 Hz tick, server-authoritative movement, per-client message
  budgets with flood strikes, per-action cooldowns, a 250-room ceiling, a
  60-second reconnection window and a crown that passes.

### Characters (5066541, e8770bb, 5a93d46)

- The monorepo scaffold: pnpm workspaces, strict TypeScript project
  references, ESLint with typed rules, prettier, vitest, Playwright with five
  viewport projects, and CI running typecheck, lint, format, test and build.
- All three demo raccoons generated through the Meshy API for 90 of a 600
  credit budget, merged into one GLB each with clips named `idle`, `walk` and
  `run`, compressed with meshopt and WebP textures at 1024 px.
- A GLB contract test asserting triangle count, material count, texture size
  and facing, plus a load-time normaliser that seats each rig at 1.1 m with
  its feet on the floor — because the delivered meshes measure 1.44 m, 1.34 m
  and 1.38 m and the requested height is advisory.
- A spend guard counting credits from an append-only ledger, written before
  each paid call and never cleared, after an earlier version let `--force`
  grant itself a fresh allowance.

### Briefs and direction (4ce681b, 7f68bac, 9a7904a, 3ab8e3f, 8f5215f, 53a2867, 31efa34, 5dda09e, b3a672b)

- The starter kit: rules, build spec, references, demo characters, prompts.
- Mobile-first rules, the network access list, the ideas log.
- The kickoff plan, the environment check and the decisions log.
- The brand direction settled on the founder's app board: dark night chrome,
  gold brand, flat category colours, cream reserved for in-world dialogue.
- The global expansion brief, the in-game HUD spec, and the travel, embassy,
  admin and rankings references.

---

## Known not done

Recorded here so the changelog is not a highlight reel:

- The simulation runs in the browser, not on the server. Four players in one
  room do not share a clock, a balance or a quest state.
- No database, no account, no save of anything inside the flat.
- No character AI of any kind; the three roommates in the panel are static
  rows.
- No performance budget is enforced by anything; only the character contract
  is tested.
- `trust proxy` is unset, so the per-IP rate limit may not work behind
  Railway's proxy.
- The Railway deploy is blocked on a `RAILWAY_TOKEN`.
