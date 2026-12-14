<!-- Verbatim from the chat, 2026-12-10T00:08:50.256Z. Images: 0 -->

Stop what you are doing. You were reading OLD code. When you started, main was from 7 December. It has now been updated with all of the 9 December work (merge commit c2fdd38).

1. Throw away every conclusion, screenshot and finding from the old code.
2. Run: git fetch origin && git checkout main && git pull origin main && pnpm install
3. Check that git log --oneline -1 shows c2fdd38 or later. If the flat shows a big quest card in the middle, a needs panel top right or a "Drag to walk" tip, you are still on old code.
4. Then follow docs/NEXT_SESSION.md from the top: read CLAUDE.md, docs/HANDOFF.md, docs/BACKLOG.md, docs/AUDIT-2026-12-09.md, the "NOW" section of docs/TODO.md, and every reference image. Run typecheck, lint and test, then take fresh screenshots of every area at 844x390 and compare them with my references.
5. Then send me, in one message: what you understood, what you see is wrong, and every question you have, in one list.

After I answer:
- The first job is the 30 findings in docs/AUDIT-2026-12-09.md, the live-voice IP leak (P0) first.
- Then the 3-agent team from docs/NEXT_SESSION.md works through docs/BACKLOG.md: a lead frontend designer, a backend and database engineer, and a generalist. Never more than 3.
- docs/wip/2026-12-09-unfinished.patch holds unreviewed half-done work (the hospital front and the online bar). Review it before applying any of it.
- Push to main only after a clean-checkout typecheck, lint and test pass. Send me screenshots every time something lands.
