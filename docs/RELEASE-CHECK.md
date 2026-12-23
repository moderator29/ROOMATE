# Ready for main: the check list

Written 22 December 2026. Nobody pushes to `main` until the founder says "push to main" in the main session's chat. This page is what must be true on that day, so the push is one step.

## What the push does

- `main` holds nothing the shared branch lacks (checked 22 December with `git log round-5..origin/main`), so it is a fast-forward: no merge, no conflict.
- Vercel builds the client from `main` once. That costs one build.
- The game server is separate (`docs/DEPLOY.md`). Without it the game plays alone and says "Playing offline".
- The purse on the server stays off (`VITE_PURSE` unset) until its migration is applied on the founder's word. Without it, coins are kept on the player's device, as today.

## Must be green on the exact commit

- [ ] `pnpm exec tsc --build`, `pnpm lint`, the whole of `pnpm test`
- [ ] `pnpm build:vercel` from a clean checkout, first load under 8 MB
- [ ] In a real browser, phone upright: `first-journey`, `leaving-screen`, `never-scrolls`, `order-pill`, `kitchen-cooker`, `t22-commerce-shop`, `porter`, `coast-trip`, the landing's own specs
- [ ] `pnpm perf:shaders` within its limit, with a fresh record
- [ ] A slow load: the player is seen in the flat and the shop
- [ ] The words: no "free" and no "browser" in the hero, the share picture or the meta tags

## Must be looked at, by eye, on that commit

- [ ] The landing page top to bottom at 390x844, 844x390 and 1440x900
- [ ] The first ten minutes of a new save, upright
- [ ] The Row at 12:00, 18:00 and 23:00
- [ ] The map by day and by night
- [ ] Every place the map calls open can be entered and left

## Two fresh audits

- [ ] Two reviewers who have not seen the work read the change and the pictures; what they find is fixed or listed here.

## Known and still open

- No real phone has played it yet. No frame rate is claimed.
- The Loft and Tower Quay are shut on purpose until they are finished.
- The legal pages need a lawyer's eye.
