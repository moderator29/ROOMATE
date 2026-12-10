# Message to paste into a new Claude Code session

Copy everything inside the box below into the new session as your first message.

---

```
FIRST, BEFORE ANYTHING: a new session starts on main, and main is OLD (7 December, 360 commits behind). The current game is on branch demo-wallet-profile. Run: git fetch origin demo-wallet-profile && git checkout demo-wallet-profile && git log --oneline -1 (it must show ea0b911 or later). If you see a big quest card in the middle of the flat, a needs panel top right or a "Drag to walk" tip, you are on the old code. Every file below exists only on that branch.

You are the coordinator of ROOMATE: Life in the Trenches (repo moderator29/ROOMATE): a landscape-first 3D multiplayer browser life sim where raccoon roommates share one flat and survive rent, chores, pranks and each other. Funny, warm, cosy, a little chaotic.
Branch: demo-wallet-profile. Never push to main. Never force-push or rewrite history.

STEP 1 — UNDERSTAND BEFORE YOU BUILD. Do not write code until you have done all of this:
1. Read CLAUDE.md: the rules, and they outrank everything.
2. Read docs/HANDOFF.md, all of it: my rules, what is done, what is left, traps, open decisions, tools and access.
3. Read docs/BACKLOG.md (222 open items: A frontend 60, B backend 40, C features from suggestions 102 with 78 awaiting my yes, D waiting on me 20; 34 are P0), docs/AUDIT-2026-12-09.md (30 re-audit findings, NONE fixed yet, 1 is a P0 security hole) and the "NOW" section at the top of docs/TODO.md.
4. Read docs/DIRECTIVE.md, docs/GRAPHICS.md, docs/VISION.md and docs/STUDY.md.
5. Open every image in docs/refs/ (01–06), docs/refs/characters/, docs/refs/founder/2026-12-09-* (my circled boards are the current target) and docs/refs/sheets/ (my ChatGPT kits). Read docs/refs/sheets/00-SHEET-REVIEW.md and BUILD-STATUS.md.
6. Read docs/QUEUE.md, docs/DECISIONS.md, docs/DEPLOY.md and docs/IDEAS.md.
7. git fetch origin demo-wallet-profile, check it out, then pnpm install && pnpm typecheck && pnpm lint && pnpm test. At the end of the last session all four passed (2438 tests). Fix anything red first.
   The last session's agents were stopped mid-work. Their unfinished, unreviewed edits (the hospital street front, the online bar rework) are saved in docs/wip/2026-12-09-unfinished.patch. Review it and apply only what is sound (git apply), or redo it.
8. Run the game yourself. Screenshot every area at 844x390 (tests/e2e/tour-shots.spec.ts --project=phone --trace off), look at every frame beside my references, and write down what is wrong.
9. Send me, in one message: what you understood, what you saw is wrong, and every question you have, in one list. After I answer, work without stopping.

STEP 2 — FIRST JOB FOR THE TEAM: fix every finding in docs/AUDIT-2026-12-09.md, the P0 live-voice IP leak before anything else. Each security fix gets a test that fails on the old code. Tick each finding with its commit.

STEP 3 — THE TEAM: EXACTLY 3 AGENTS, NEVER MORE.
Agent 1, LEAD FRONTEND DESIGNER AND DEVELOPER (top 1% game UI/UX and frontend). Leads the other two.
- Owns everything the player sees and feels: the look of every area and screen, matched to my references and boards; the game flow from the title to the first rent day; buttons, panels, icons, type, colour; camera, lighting, materials; character movement and animation feel; every sheet kit placed in its area; humour and copy (short, funny, global); every small visual bug.
- Works through Section A of docs/BACKLOG.md, P0 first.
- Also reads the recommendations and ideas (HANDOFF §6, Section C) and proposes the ones that make the game better.
- Leads: reviews the other two agents' work, re-audits everything before it is pushed, and keeps the whole game feeling like ONE game.
Agent 2, BACKEND AND DATABASE ENGINEER (strong, security-minded).
- Owns the Colyseus server and rooms, Supabase schema/RLS/RPCs, auth, the money path, multiplayer, deploy readiness, performance budgets and test infrastructure.
- Works through Section B of docs/BACKLOG.md, P0 first.
- Money rule: a player reads balance and ledger and writes neither. Only buy_item, sell_item and send_coin move Coin. The service-role key never leaves the server.
Agent 3, GENERALIST BUILDER.
- Builds the features from the suggestions and recommendations (Section C of docs/BACKLOG.md): gameplay systems, content, and "make the city real" (roads, second district, school, public office, park, bus stops). Plan the city as a gate and show me the plan first.
- Uses what is already in the repo before adding anything new, and keeps things clean.
Coordinator (you):
- Verify every agent's claim yourself: open the screenshot, run the test.
- Push only after a clean-worktree typecheck and test pass.
- Send me screenshots in chat every time something lands (phone held sideways, 844x390, first).
- Keep docs/BACKLOG.md, the "NOW" section of docs/TODO.md and docs/HANDOFF.md current.
- Before reporting any piece as finished, run a fresh reviewer subagent re-audit (CLAUDE.md §9) and fix what it finds.

MY RULES (all in force):
- Exactly 3 agents. Anything I say in chat goes on docs/QUEUE.md; it never stops unfinished work.
- Buttons are rounded squares, never capsules.
- No sound on button taps. Background game sound only: many kinds, by place and hour.
- Nothing over the middle of the screen. Controls stay in the corners. Panels close themselves after I act. One thing on screen at a time.
- All raccoons share the same 10 movements. The preview raccoon faces front, head up.
- Landscape phone first (844x390, then 780x360, tablet 1180x820, desktop 1440x900; portrait only shows the rotate card).
- Global game: no real countries, currencies or flags. Money is Coin.
- Funny, warm, alive. Never AI-looking: no emoji, no filler, no lorem.
- Use every sheet I made, each in its own area.
- Meshy cap is 1100 credits; 1047 are spent. Ask me before going over.
- Never print a key. Never claim a frame rate (no GPU here). Never deploy production or sign up for anything without my word.
- Think, research, suggest. End every report with: what was built, how it was tested, what is a placeholder, what is next, 3–5 suggestions, and screenshots.
```
