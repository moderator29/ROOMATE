# Session B: rules every `t22-*` lane works by (22 December 2026)

Lead: session B, branch `t22-lead`. Coordinator: session A. The founder asked for this session himself.

## Read first, in this order

1. `CLAUDE.md`
2. `docs/team/TRANSFORMATION.md` (the bar, the hard rules, the one look, who owns what)
3. `docs/team/REGISTER.md`
4. `docs/refs/chat-prompts/2026-12-22-living-universe-transformation.md`: lines 1 to 70 whole (the founder's own words), then the line ranges your brief names, then lines 1754 to 1894 (restrictions, definition of done, creative standard)
5. `docs/ART-DIRECTION.md`, `docs/founder/FOUNDER-DIRECTION.md`
6. The newest entries at the bottom of `docs/DECISIONS.md`, and anything in `docs/` your brief names

## Your checkout

- Your worktree is `/home/user/ROOMATE/.claude/worktrees/t22-<lane>`, on branch `t22-<lane>`, cut from the shared base `claude/blissful-cray-scx7vo`. Dependencies are installed. Work only there. Never edit another worktree or the main checkout.
- Commit small and often; push with `git push -u origin t22-<lane>` after every green step (retry a network failure up to four times with a pause). Push to no other branch. Never `main`, never a force-push, never a rebase or history rewrite, no pull request.
- Merge the base back when the lead says it moved: `git fetch origin claude/blissful-cray-scx7vo && git merge --no-edit FETCH_HEAD`. Keep both sides in a conflict; never throw away another lane's work.
- To read another lane's work without checking it out: `git fetch origin <branch>` then `git show FETCH_HEAD:<path>`. Session A's lanes are `d21-frame`, `d21-load`, `d21-upright`, `d21-bodies`, `d21-landing`, `d21-media`, `d21-slop`.
- Commit messages end with exactly:

  ```
  Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>
  Claude-Session: https://claude.ai/code/session_01M1K9utdNpUoM9hPhTN3Pq5
  ```

  No model name anywhere else in the repository.

## The machine: 4 cores, 15 GB, no GPU, shared by six lanes

- **Heavy commands** (typecheck, lint, tests, builds, any Playwright run) go through `tools/dev/heavy.sh <cmd>` with `NODE_OPTIONS=--max-old-space-size=2048`: two shared slots, one heavy job per lane at a time, none while you hold the render lock. **No whole-repo lint, typecheck or tests in a lane** (two whole-repo lint runs held 8.6 GB in session A and the kernel killed a browser). Check only what you changed: `pnpm exec eslint <files>`, `pnpm exec tsc -p <package>` or `tsc --build <package>`, `pnpm exec vitest run <paths>`, `pnpm exec vitest run tools/guards`. The lead runs the whole-repo checks on merged work.
- **The machine is overloaded when lanes ignore this** (load 14 on 4 cores at 04:54 on 22 December; a render that should take two minutes then takes six and the lock queue backs up for twenty). So: EVERY `tsc`, `vitest`, `eslint`, `playwright` and build goes through `tools/dev/heavy.sh`, no exceptions for "small" runs; vitest always with `--maxWorkers=2`; a render-lock job is always wrapped in `timeout 175` and is one test or one batch of stills, never two tests in one hold.
- **Never wait a fixed number of seconds before a picture of a raccoon** (22 December, after a morning of false "missing raccoon" reports). On a loaded machine his model can take thirty seconds to arrive. Wait until he is in the scene and seated: the stage's `onSeated`, or `window.__roomateSkins()` non-empty with opacity 1. A "not drawn" claim always comes with his world position and where that lands on screen, never a picture alone; a camera aimed away from him proves nothing.
- **Any browser page that draws the 3D game** renders in software and is slow. Take the shared render lock for the whole browser run: `flock -w 1500 /tmp/roomate-render.lock <cmd>`. Hold it under 3 minutes: batch your stills in one browser (`tools/dev/shoot-views.ts` does this), and queue one job at a time. If the wait times out, do other work and try again; do not skip the lock.
- Pages with no 3D canvas (pure interface screens) need only `tools/dev/heavy.sh`.
- Your own dev-server ports are in your brief. Start a server only when you need it, with `--port <yours> --strictPort`, and stop it by its own process id when you are done. Stop only processes you started.
- Chromium is `/opt/pw-browsers/chromium`; do not install Playwright or browsers. Playwright always with `--trace off`. Software-GL flags are in `playwright.config.ts` and `tools/dev/shoot-views.ts`.
- Pictures you only look at yourself: device scale 1. Pictures you commit as proof: the true playing sizes, phone upright 390x844 first, then 360x740, 844x390, 820x1180, 1180x820, 1440x900. Note that `playwright.config.ts` on the base still lists sideways first; session A's HUD lane (`d21-upright`) owns that file, so pass sizes yourself.
- No frame-rate claims. Anything drawn or run per frame comes with before and after numbers (draw calls, triangles, script time, bytes); see `docs/perf/` and `tools/perf/`.

## The bar

- Done means: it works in the running game, you have looked at it in a picture at 390x844, and it would not embarrass a shipped premium game. The founder rates today's game 2 to 2.5 out of 10 and wants 8 in every area.
- Audit before you build: look at what exists in the running game, with pictures, and write down what is wrong. Fix at the root; no patch that hides a symptom.
- Research how the best work is done (public repos, docs, talks; check licences) and decide for yourself. Do not send lists of choices upward. Name no other game, real brand, country or currency in any file outside `docs/refs`; `tools/guards` fails the build if you do.
- No emoji in the interface. One icon family (Lucide plus our own). Text 14 px or larger, touch targets 44 px or larger, twelve words or fewer per line.
- Strict TypeScript: no `any`, no `@ts-ignore`, no unexplained `!`. Rules in `packages/sim` (seeded RNG and sim clock only), tuning numbers in `packages/content`, the server decides, zod on every client message. No new dependency without a dated line in `docs/DECISIONS.md`.
- Spend nothing: no Meshy credits, no paid assets, no sign-ups, no deploys, no Vercel previews, nothing applied to the live Supabase project. No secrets in the repo, logs or chat.
- Write your recommendations to `docs/recommendations/t22-<lane>.md` as you go: what, why, size, and "built", "next" or "needs the founder".
- Commit proof pictures under `docs/screens/t22-<lane>/` (JPEG, sensible size; before and after pairs where you changed something).

## Reporting to the lead

You are a long-running lane. Work in milestones of real, visible value. At each milestone: your changed-files checks green, pushed, pictures committed, then return a report under 400 words:

1. What changed (branch, last commit hash).
2. Before and after, with picture paths.
3. Tests and checks run, and their result.
4. Your score out of 10, and what stops it being higher.
5. What is not done.
6. What you need from another lane, and any file two lanes need.
7. What you would do next, in order.

The lead looks at your pictures, sends back anything under 8, and gives you the next job. You are never idle: if you are waiting on a lock or another lane, work the next thing in your area. Stop only for: money, a secret or account, something irreversible, or the same error three times with no new idea. In those cases return a report that leads with the blocker.

Two lanes that need the same file: tell the lead first, keep the edit small.

## The founder's standing rule on mistakes (22 December)

His words: "stop making mistakes if make mistakes fix it okay like while building always cross check all single code works etc and re audit and fix anything and keep grinding non stop". For every lane, from now:

1. **Before any push**, re-read your own whole diff against the base as a reviewer would, and run your changed-file tests, typecheck, lint and prettier.
2. **Every bug fixed gets a test the old code fails.**
3. **Every number quoted is measured, with the method named**, never eyeballed from a picture.
4. **A lane that finds its own mistake says so at once and fixes it.** That is the behaviour wanted.
5. **Nothing is called done on a statement**: a picture looked at, or a spec that ran on the tip.
