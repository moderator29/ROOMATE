# RELEASE CHECKLIST

Run top to bottom. Nothing is ticked from memory; every box has evidence.
Deploy: Vercel for the client, Railway for the server, both from GitHub on
push to main (`CLAUDE.md` §7).

---

## 1. Code

- [ ] `pnpm typecheck` green
- [ ] `pnpm lint` green
- [ ] `pnpm format:check` green
- [ ] `pnpm test` green, no skipped tests
- [ ] `pnpm test:e2e` green at all five sizes
- [ ] `pnpm build` green
- [ ] No `any`, no `@ts-ignore`, no unexplained non-null `!`
- [ ] No `console.log`, no commented-out blocks, no dead exports
- [ ] No scratch files at the repo root (`*.tmp.*`), no committed `dist/`
- [ ] `git status` clean after a build
- [ ] Every new dependency has a dated line in `docs/DECISIONS.md`

## 2. Determinism and rules

- [ ] No `Math.random`, `Date.now`, `performance.now` or timer in `packages/sim` (lint rule enforces it)
- [ ] No tuning number inside system code; it lives in `packages/content`
- [ ] `packages/sim` imports nothing from `apps/`
- [ ] Every client message is validated with zod on the server
- [ ] The determinism hash test passes over 10,000 steps

## 3. Performance (`PERFORMANCE.md`)

- [ ] Initial JS ≤ 450 KB gzipped — measured, number recorded
- [ ] First load ≤ 8 MB — measured
- [ ] Draw calls ≤ 100, triangles ≤ 150,000 in the flat — measured
- [ ] Each raccoon ≤ 12,000 triangles, one material, one 1024 px texture — contract test green
- [ ] ≥ 30 fps on the reference Android — **manual run**, device and date recorded
- [ ] ≥ 60 fps on a recent iPhone — manual run
- [ ] Time to playable under 5 s on a throttled profile
- [ ] No heap growth over a 10-minute session
- [ ] `docs/perf/baseline.json` updated only with a stated reason

## 4. Mobile (`CLAUDE.md` §3)

- [ ] Screenshots at 390×844, 360×780, 820×1180, 1180×820, 1440×900 in `docs/screens/`, each beside the reference it matches, and looked at
- [ ] Touch targets ≥ 44 px, text ≥ 14 px
- [ ] Nothing depends on hover
- [ ] Safe areas respected (notch, home bar, rounded corners)
- [ ] The game screen does not scroll, bounce, pinch-zoom, select text or double-tap-zoom
- [ ] Audio unlocks on the first tap of Play, on a real iPhone
- [ ] Web app manifest and icons present; adds to the home screen and opens full screen
- [ ] Rendering pauses when the tab is hidden
- [ ] `prefers-reduced-motion` honoured

## 5. Finish (`CLAUDE.md` §6)

- [ ] No lorem, no "coming soon", no test strings, no debug text on any player screen
- [ ] No emoji anywhere in the interface; Lucide icons only
- [ ] One type scale, one spacing scale, one palette, used as tokens
- [ ] Every button has hover, pressed, disabled and focus-visible states
- [ ] Every wait has a loading state; every failure has a friendly message and a retry
- [ ] Nothing pops without a transition
- [ ] Copy is short, plain, twelve words or fewer per line in game

## 6. Security (`SECURITY.md`)

- [ ] `NODE_ENV=production` on the server; no stack trace in any response
- [ ] `trust proxy` set; per-IP create and join budgets verified behind the proxy
- [ ] Websocket origin checked against the allow-list
- [ ] No secret in the repo, in a `VITE_` variable, in a log, in a screenshot or in a commit
- [ ] The built client bundle grepped for the service-role key prefix — zero hits
- [ ] `.env.example` current, with empty values
- [ ] Rate limits and cooldowns exercised by a test
- [ ] A name deny-list applied at join

## 7. Data (Gate 2 onwards)

- [ ] Every new table has RLS enabled and explicit policies
- [ ] Every policy on a world-scoped table includes `location_id`
- [ ] Money columns are `bigint` minor units
- [ ] Migrations applied to a branch database in CI, forward-only
- [ ] A save-format change ships with a migration and a fixture test

## 8. Assets and licences (`CLAUDE.md` §12)

- [ ] Every third-party asset logged in `ASSETS.csv`: file, source URL, licence, author, date
- [ ] CC-BY credits present in `CREDITS.md`
- [ ] Nothing ripped from another game, film or brand; no logos

## 9. Deploy

- [ ] Client deployed to Vercel from main; preview checked first
- [ ] Server deployed to Railway from main; `/health` returns `ok`
- [ ] `VITE_SERVER_URL` set for the production client
- [ ] CORS allows the production origin; a preview origin still works
- [ ] Two phones join the same flat from the live link and see each other move
- [ ] Graceful shutdown flushes saves (Gate 2)

## 10. Evidence and handover

- [ ] `docs/screens/` updated
- [ ] `docs/PROOF.md`: live link, how to join from two phones in three lines, screenshots, measurements, an honest real-versus-placeholder list
- [ ] `docs/TODO.md` current: done, in progress, next
- [ ] `docs/DECISIONS.md` has a dated line for every decision made
- [ ] `docs/IDEAS.md` has 3–5 new suggestions
- [ ] `docs/production/CHANGELOG.md` updated
- [ ] Re-audit run by a fresh subagent; findings and fixes listed
- [ ] Pull request opened with screenshots in the description
- [ ] Report: what was built, how it was tested, what is a placeholder, what is next
