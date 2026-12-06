# TESTING STRATEGY

`CLAUDE.md` §9: after every meaningful change, typecheck, lint and test must
be green; the feature is used in a browser; screenshots are taken at five
sizes and looked at; the console is clean; the budgets hold.

---

## 1. What exists

| Layer             | Tool                                                    | Reality                                                                                                                                                                                                                                                                           |
| ----------------- | ------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Types             | `tsc --build --force`                                   | Strict everywhere: `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`, `noUnusedLocals`, `verbatimModuleSyntax`. This is a genuinely strict configuration and it catches more than most test suites.                                                                        |
| Lint              | ESLint 9 + typescript-eslint 8, typed rules, prettier   | Runs in CI, plus a format check                                                                                                                                                                                                                                                   |
| Unit              | vitest, node environment                                | 19 `*.test.ts`. `packages/sim` has a test beside nearly every module; `packages/shared` covers the protocol and room codes; `packages/content` covers money and the flat data; the client covers reconciliation, snapshots and time-of-day; `tools/meshy` covers the GLB contract |
| End to end        | Playwright, five viewport projects, one shared Chromium | Two specs: `character-shots`, `shell-shots`. Both are screenshot specs                                                                                                                                                                                                            |
| Performance       | —                                                       | none                                                                                                                                                                                                                                                                              |
| Server            | —                                                       | none: no test joins a Colyseus room                                                                                                                                                                                                                                               |
| Visual regression | —                                                       | screenshots are saved and looked at by a person, never compared                                                                                                                                                                                                                   |
| Accessibility     | —                                                       | none                                                                                                                                                                                                                                                                              |

The strongest part is the sim's unit coverage and the GLB contract test; the
weakest is that **nothing tests the server or the network end to end**, which
is exactly where Gate 1's remaining risk lives.

---

## 2. The pyramid we want

```
        manual on a real phone   ──  at each gate, recorded
      end-to-end (Playwright)    ──  the journeys, the five sizes, two browsers
    integration (vitest + Colyseus test client)
  unit (vitest, pure functions)  ──  the bulk, and the fastest
       types + lint              ──  free, run on every save
```

### Unit — `packages/sim`, `packages/shared`, `packages/content`

Rules:

- Every module in `packages/sim` has a test beside it. No exceptions.
- **Determinism tests are first-class.** For any stateful system, assert that
  the same seed and the same inputs produce an identical state hash after
  10,000 steps. This single test catches an accidental `Date.now()`, a `Map`
  iteration dependency and a floating-point reordering better than any review.
- Test the boundaries the types cannot: clamping at 0 and 100, rent charged
  exactly once per due day, a quest paying out once, an event cooldown.
- No mocking inside `packages/sim`. If a function needs a mock, it is not pure
  and the test is telling you so.

### Integration — the server

New at G1-2, and overdue:

- A Colyseus test client joins `HouseRoom`, sends intents and asserts state
  patches and broadcasts.
- Validation: a malformed payload for every message type is ignored and the
  room survives.
- Rate limits: 100 messages in a second produces exactly one strike, five
  windows produces a kick with code 4290.
- Range: an interact from 3 m away is refused.
- Reconnection: a dropped client reclaims the same `PlayerState` inside 60
  seconds and loses it after.

### End to end — Playwright

Five viewport projects already configured (390×844, 360×780, 820×1180,
1180×820, 1440×900), phone first, with the mid-tier mobile profile standing in
for the reference Android.

| Spec              | Covers                                                                                 | State                                              |
| ----------------- | -------------------------------------------------------------------------------------- | -------------------------------------------------- |
| `character-shots` | the three raccoons, every clip, turntable stopped before capture                       | exists                                             |
| `shell-shots`     | every shell screen at five sizes                                                       | exists                                             |
| `journey`         | Boot → Title → Create → Flat → interact → quest card                                   | **to write**                                       |
| `two-browser`     | two contexts, one room: join, see each other move, both agree on the clock and balance | **to write**, and it is the Gate 1 acceptance test |
| `failure`         | server down: reconnecting, countdown, retry                                            | **to write**                                       |
| `perf`            | frame deltas, draw calls, triangles, bundle report                                     | **to write**                                       |

### Manual

Non-negotiable at each gate and not replaceable by emulation:

1. The reference Android, the real browser, the real network. Record device,
   browser version, date and the measured frame rate in `docs/perf/`.
2. An iPhone for the audio unlock on first tap, safe areas and the home bar.
3. An iPad in both orientations, because the layout changes shape there.

---

## 3. The rules

1. **Never claim something works without proving it** (`CLAUDE.md` §2). A
   report says what was run and links the evidence.
2. A bug fix lands with a test that fails before it and passes after.
3. A test that is skipped is deleted or fixed in the same pull request.
4. Flaky tests are bugs. The usual cause here is animation timing — the
   turntable incident in `DECISIONS.md` is the precedent: the fix was to stop
   the animation before capture, not to add a wait.
5. No test reaches the network outside localhost.
6. Screenshots are taken with a deterministic scene: fixed seed, fixed clock,
   animations settled.
7. The console must be clean. A warning we caused is a failure.

---

## 4. Coverage targets

Not a percentage across the repo — that rewards testing the UI kit and
ignoring the rules. Per package:

| Package            | Target                                                                                                             | Rationale                                                     |
| ------------------ | ------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------- |
| `packages/sim`     | every exported function, plus a determinism test per stateful system                                               | this is the game                                              |
| `packages/shared`  | every schema accepts a valid value and rejects at least three invalid shapes                                       | it is the trust boundary                                      |
| `packages/content` | data-shape tests and formatting (`money`, `flat-3b`)                                                               | catches a bad edit to tuning                                  |
| `apps/server`      | every message handler, every limit, join and leave                                                                 | untested today                                                |
| `apps/client`      | pure logic only (reconcile, snapshots, save, time of day). Components are covered by Playwright, not by unit tests | component unit tests on an R3F tree cost more than they catch |

---

## 5. CI

Today: typecheck, lint, format check, test, build on every push and pull
request, with concurrency cancellation. Node 22, pnpm 10.28.0, frozen
lockfile.

To add:

| Job                                                 | Gate | Notes                                              |
| --------------------------------------------------- | ---- | -------------------------------------------------- |
| Playwright end to end                               | 1    | the five projects; upload screenshots as artefacts |
| `pnpm perf` with thresholds                         | 1    | `PERFORMANCE.md` §5                                |
| Server integration tests                            | 1    | part of `pnpm test` once they exist                |
| Supabase migration + RLS tests on a branch database | 2    | `DATABASE.md` §7                                   |
| AI determinism hash + tick benchmark                | 2    | `AI_SIMULATION.md` §8                              |

---

## 6. The re-audit

`CLAUDE.md` §9 requires a fresh review subagent at the end of every prompt,
reading the diff, the screenshots and the rules, listing bugs, rule breaks,
security problems, visual mismatches and anything unfinished. That is part of
the testing strategy, not separate from it, and the record of what it found
and what was fixed belongs in the report and in `docs/AUDIT.md`.

The precedent for taking it seriously, and for not taking it on faith, is in
`DECISIONS.md`: a re-audit once reported the character models were mis-facing.
They were not; the screenshots were wrong. Both the audit finding and its
correction were verified with a measurement, and a test was added so the real
case would be caught. That is the standard.
