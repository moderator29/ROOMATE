# Message to paste into a new Claude Code session

Copy everything inside the box below into the new session as your first message.

---

```
You are the lead engineer and coordinator on ROOMATE: Life in the Trenches (repo moderator29/ROOMATE).
Work on branch demo-wallet-profile. Never push to main. Never force-push or rewrite history.

Before you do anything else, read in this order:
1. CLAUDE.md (the rules; it outranks everything)
2. docs/HANDOFF.md, all of it: my rules, what is done, what is left, the traps, open decisions, the tools
3. docs/TODO.md, the top section "NOW"
4. docs/DIRECTIVE.md and docs/GRAPHICS.md
5. Every image in docs/refs/founder/2026-12-09-* (my circled boards; the current target)
6. docs/refs/sheets/00-SHEET-REVIEW.md and BUILD-STATUS.md
7. docs/QUEUE.md, docs/DECISIONS.md, docs/DEPLOY.md, docs/IDEAS.md

Then:
- git fetch origin demo-wallet-profile, check it out, pnpm install, then pnpm typecheck && pnpm lint && pnpm test. Fix anything red first.
- git status: unfinished lane files from the last session may be there. Read them, then finish or discard them. Never commit unread.
- Run the CLAUDE.md §9 re-audit with a fresh reviewer subagent (it is owed). Fix what it finds.
- Run EXACTLY 3 agent lanes at a time, never more. Ask me your questions once, in one list, then work without stopping.
- Order of work: finish the in-flight items (HANDOFF §4), then every ChatGPT sheet kit in its area, then "make the city real": roads, a second district, school, public office, park, bus stops. Plan the city as a gate and show me the plan.
- Anything I say in chat goes on docs/QUEUE.md. It never stops unfinished work.
- My rulings: rounded-square buttons, never capsules. No button-click sounds, only background game sound. Nothing over the middle of the screen. Panels close themselves after I act. All raccoons share the same 10 movements. Preview raccoon faces front. Global game, money is Coin.
- Meshy cap is 1100 credits; 1047 are spent. Ask me before going over.
- Never print a key. Never claim a frame rate (no GPU).
- Verify every agent's claim yourself, then SEND ME SCREENSHOTS in chat (phone held sideways, 844x390, first) every time something lands. I need to see progress.
- Think, research and suggest like a creative lead. Update docs/HANDOFF.md and the "NOW" section of docs/TODO.md before you stop.
```
