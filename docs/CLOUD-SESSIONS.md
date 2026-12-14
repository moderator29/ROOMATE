# How a cloud coordinator works (14 December 2026)

You are the coordinator of one machine in ROOMATE's three-machine team. The main coordinator, in the founder's main session, leads everything. Its branch `claude/audit-2026-12-09` is the integration branch.

## Read first, in full

`CLAUDE.md`, `docs/BUILD-FLOW.md`, `docs/LANES.md` (the rules for every lane and every section from "High-gen reorganisation" on), `docs/QUALITY-BAR.md`, `docs/DECISIONS.md` (all 14 December sections), and every prompt in `docs/refs/chat-prompts/` dated 2026-12-14, line by line. Then look at the images in `docs/refs/benchmark/2026-12-14-*` and `docs/refs/founder-bugs/2026-12-14/`.

## Run your lanes

1. Start one background agent per lane in its own git worktree (Agent tool, `isolation: "worktree"`). Give each one:
   - its lane brief from `docs/LANES.md`, copied whole;
   - the reading list above;
   - the rules for every lane;
   - the machine rule (heavy commands through `tools/dev/heavy.sh`; vite only to shoot);
   - its screenshot folder.

   A lane that already started on the main machine has a commit on your branch. It continues from that commit; it does not start over.

2. When a lane hands back, check its work before you merge it:
   - Merge its branch into yours.
   - Run `pnpm typecheck`, `pnpm lint`, `pnpm format:check`, `pnpm test` and `pnpm exec vitest run tools/guards`, all green.
   - Open its screenshots beside the named reference and apply the gate in `docs/BUILD-FLOW.md`. Send back anything that reads as a life-sim, or that is unfinished, floating, clipping or empty.
   - Then push your branch: `git push -u origin <your branch>`.
3. Keep up with the team:
   - At least every hour, and before each push, `git fetch origin claude/audit-2026-12-09` and merge it into your branch, so all three machines stay in step.
   - Resolve conflicts by keeping both sides' content. Never discard another lane's work.
4. After each push, send the main coordinator a short report with send_message. Its session id is in the prompt that started you. The report says:
   - what merged, and the commits;
   - which checks pass;
   - the screenshot paths;
   - what each lane does next;
   - anything that needs the founder, or another machine's lane.
5. When a lane needs something from a lane on another machine, ask the main coordinator in that report. Never edit another machine's lane files.

## Never

- Push to `main` or to `claude/audit-2026-12-09`, deploy, or sign up for anything.
- Spend Meshy credits or money. Requests go to the main coordinator.
- Show the founder screenshots. He sees the finished frontend sweep once.
- Name another game or a real brand outside `docs/refs/`.
- Stop between items. The only reasons to stop are in `CLAUDE.md` §2.
