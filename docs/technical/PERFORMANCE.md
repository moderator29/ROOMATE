# PERFORMANCE

Budgets are pass or fail (`BUILD_SPEC.md` "Performance budgets",
`CLAUDE.md` §9). This document states each one, how it is measured, and how it
is enforced — because at present **none of them is enforced by anything**.

Reference devices (`DECISIONS.md`, 2026-12-05): a 2021 mid-range Android,
Galaxy A52 class, for the 30 fps floor; a recent iPhone for 60 fps. Both
approximated in Playwright with mid-tier mobile emulation, with a manual run
on real hardware at each gate.

---

## 1. The budgets

| #   | Budget                        | Limit                                               | Scope                                            |
| --- | ----------------------------- | --------------------------------------------------- | ------------------------------------------------ |
| B1  | Initial JavaScript, gzipped   | 450 KB                                              | the entry chunk plus anything it imports eagerly |
| B2  | Initial total download        | 8 MB                                                | everything fetched before the flat is playable   |
| B3  | Frame rate, reference Android | 30 fps minimum                                      | in the flat, four raccoons, moving               |
| B4  | Frame rate, recent iPhone     | 60 fps                                              | same                                             |
| B5  | Draw calls                    | 100                                                 | steady state in the flat                         |
| B6  | Triangles on screen           | 150,000                                             | steady state                                     |
| B7  | Per character                 | 12,000 triangles, one material, one 1024 px texture | each raccoon GLB                                 |
| B8  | Server tick                   | p95 under 10 ms at 10 Hz; AI share ≤ 4 ms           | per room                                         |
| B9  | Time to playable, 4G          | under 5 seconds                                     | cold load                                        |
| B10 | Memory                        | no growth over a 10-minute session                  | client heap                                      |

B1–B7 and B9 come from `BUILD_SPEC.md`. B8 and B10 are added here: B8 because
the AI layer needs a number to be held to (`AI_SIMULATION.md` §8), B10 because
a life sim is played in long sessions and a leak shows up as a phone getting
hot rather than as an error.

---

## 2. Where we stand

Honest answer: **partly measured, nowhere enforced.**

| Budget | Status                                                                                                                                                                                                                                              |
| ------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| B7     | Met and _proved_. `tools/meshy/glb-contract.test.ts` asserts the triangle count, material count, texture size and facing of each raccoon GLB. This is the model for how every other budget should be handled.                                       |
| B1, B2 | Unmeasured in CI. `vite.config.ts` splits `three` and `react` into their own chunks, which is the right first move, but nothing fails a build when the entry chunk grows. three.js alone is ~170 KB gzipped, so B1 has real headroom but not a lot. |
| B3, B4 | Sampled ad hoc. `apps/client/src/perf/stats.ts` and `AdaptiveQuality.tsx` exist and the debug overlay shows fps, but there is no automated assertion and no recorded run on the reference phone.                                                    |
| B5, B6 | Not measured. The prop registry draws many small meshes; with no instancing or merging this is the budget most likely to be quietly broken.                                                                                                         |
| B8     | Not measured. The server does almost nothing yet, so it passes by default — and will stop passing the moment the simulation moves server-side.                                                                                                      |
| B9     | Not measured.                                                                                                                                                                                                                                       |
| B10    | Not measured.                                                                                                                                                                                                                                       |

Also relevant: a committed `dist/` directory and five `*.tmp.*` scripts sit at
the repo root. They do not affect the shipped bundle but they confuse any
size measurement that globs the tree.

---

## 3. How each is measured

### B1, B2 — bundle and first load

Measure from `pnpm build` output, not from the dev server.

```
node tools/perf/bundle-report.ts
  → walks apps/client/dist, gzips each asset in memory,
    reports: entry JS (gzip), total JS (gzip), total bytes of
    everything reachable from index.html plus the raccoon GLBs,
    and the delta against docs/perf/baseline.json
```

"Initial total download" is defined as: `index.html`, the entry chunk and its
static imports, CSS, fonts actually used on the first screen, and the assets
the flat needs before it is playable (three raccoon GLBs, ~0.33 MB each). A
chunk only fetched when the player opens the Shop does not count — and must
therefore be genuinely lazy, which is worth asserting.

### B3, B4 — frame rate

Playwright with mid-tier mobile emulation and CPU throttling, driving the flat
for 20 seconds with scripted joystick input, sampling `requestAnimationFrame`
deltas. Report p50, p05 and the worst frame. **p05 is the number that matters**
— a mean of 45 with a stutter every second feels broken.

Emulation is a regression signal, not a verdict. The verdict is a manual run
on the reference Android at each gate, with the result and the date written
into `docs/perf/`.

### B5, B6 — draw calls and triangles

`renderer.info.render.calls` and `.triangles`, sampled in the same Playwright
run and asserted. These are free to collect and they catch the most common
regression in an R3F scene: someone adds twenty props and the draw call count
doubles.

### B7 — the character contract

Already done, in `tools/meshy/glb-contract.test.ts`. Runs in `pnpm test`.

### B8 — server tick

`process.hrtime.bigint()` around the simulation interval, a rolling p95
exposed on `/health`, plus a vitest benchmark that steps a four-agent house
10,000 times under a wall-clock ceiling.

### B9 — time to playable

Playwright with a throttled network profile, measuring from navigation start
to the first frame after the flat is interactive (a `performance.mark` the
client sets when the scene is ready and input is accepted).

### B10 — memory

`performance.memory` where available plus a CDP heap snapshot at minute 0 and
minute 10 of a scripted session. Assert the retained size has not grown by
more than a threshold. Catches leaked event listeners and un-disposed three.js
geometries, which is the usual cause.

---

## 4. How each is held

Techniques, in the order they pay off:

| Technique                                                                                         | Budget  | Status                                                                                            |
| ------------------------------------------------------------------------------------------------- | ------- | ------------------------------------------------------------------------------------------------- |
| Manual chunking of `three` and `react`                                                            | B1      | done                                                                                              |
| Route-level code splitting for shell screens (Shop, Leaderboard, Events are never needed at boot) | B1, B9  | **not done** — thirteen screens are in the main graph                                             |
| Lazy-load the 3D scene behind the Play button                                                     | B1, B9  | partly: the game is a separate route, but verify the R3F graph is not pulled into the entry chunk |
| Instanced or merged meshes for repeated props (mugs, books, chairs)                               | B5, B6  | not done                                                                                          |
| One material per prop family, shared geometry from the registry                                   | B5      | registry exists; sharing not verified                                                             |
| `devicePixelRatio` capped at 2, lowered when fps drops                                            | B3      | `AdaptiveQuality.tsx` exists; assert it actually reduces                                          |
| Pause rendering when the tab is hidden                                                            | B3, B10 | required by `CLAUDE.md` §3; verify                                                                |
| KTX2/WebP textures, meshopt compression                                                           | B2, B7  | done for characters (WebP at 1024, meshopt; see `DECISIONS.md`)                                   |
| No shadow maps on low quality; baked contact shadows instead                                      | B3, B5  | decide at the quality-tier pass                                                                   |
| Coarse AI ticking when no player is present                                                       | B8      | designed, `AI_SIMULATION.md` §8                                                                   |

---

## 5. Enforcement: the missing piece

Budgets written in a document are advice. These become requirements:

1. **`pnpm perf` script** running `tools/perf/bundle-report.ts` and the
   Playwright performance spec, writing `docs/perf/<date>.json`.
2. **A committed baseline**, `docs/perf/baseline.json`, with the current
   measured values.
3. **A CI job** that runs `pnpm perf` on pull requests and fails when:
   - B1 exceeds 450 KB, or grows more than 5% against the baseline
   - B2 exceeds 8 MB
   - B5 exceeds 100 or B6 exceeds 150,000 in the scripted scene
   - p05 frame time in the throttled profile regresses more than 15%
4. **The baseline is only updated in a commit that says why**, the same
   discipline `DECISIONS.md` uses. A budget that quietly ratchets upwards is
   not a budget.
5. **A gate check**, manual, on the real Android, recorded in `docs/perf/`
   with the device, the browser version and the date.

`Gate 1` for items 1–3 and 5. Item 4 is a review convention and costs nothing.

---

## 6. The three most likely ways we miss a budget

1. **Draw calls, from props.** The flat is deliberately full of small objects
   — the art direction calls for "ten small objects beat one more big object".
   Each one is a draw call unless they are instanced. This is the budget I
   would bet on breaking first, and nothing measures it today.
2. **The entry chunk, from the shell.** Thirteen screens, a thirty-component
   UI kit, Lucide icons and zustand stores all reachable from boot. Lucide in
   particular must be imported per-icon, never as a namespace, or the whole
   set lands in the bundle.
3. **The server tick, from AI.** Four agents is nothing; four agents with A*
   recomputing every tick because the cache key is wrong is not. The
   benchmark in §3 is the guard.
