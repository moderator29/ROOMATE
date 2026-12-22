# Session C: rules every `t22-*` lane works by (22 December 2026)

Session C replaces session B, which a usage limit stopped. `docs/team/SESSION-B.md` still holds for the bar, the founder's rule on mistakes and the report format. Where the two differ, this page wins.

## Your checkout

- Worktree `/home/user/ROOMATE/.claude/worktrees/t22-<lane>`, on the existing branch `t22-<lane>`, dependencies installed. Edit nothing outside it. Continue the branch; never restart it.
- It is sparse: `docs/screens` and `docs/refs` are not on disk. They are in git. Read one with `git show HEAD:<path> > <scratch file>`, or bring a folder in with `git sparse-checkout add <folder>`. To commit a proof under `docs/screens/t22-<lane>/`, add that folder first.
- The clone is shallow, and the stash is shared by every worktree: do not stash, make a WIP commit.
- First: `git fetch origin claude/blissful-cray-scx7vo && git merge --no-edit FETCH_HEAD`. Keep both sides of a conflict in `docs/`.
- Session B's unpushed work is lost. What is on origin is all there is.
- Other lanes are read, not merged, unless your brief says so: `git fetch origin <branch>`, then `git show FETCH_HEAD:<path>`.

## Pushing

- Only `git push origin t22-<lane>`. Never `main` or another branch, never a force-push, rebase or rewrite. No pull request, no merge of one, no deploy, no preview.
- Before each push: re-read your whole diff, then eslint and tests for what you changed, `vitest run tools/guards`, and the **whole-repo** `pnpm typecheck`. Push only after you have seen each command's exit code and its summary line. Do not pipe a check into `tail` without `set -o pipefail`.
- Commits end with exactly:

  ```
  Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>
  Claude-Session: https://claude.ai/code/session_01M1K9uuiHm7Y7vn6rsbssVu
  ```

  No model name anywhere else in the repository.

## The machine: 4 cores, 15 GB, no GPU, seven lanes

- `heavy <cmd>` runs one heavy job at a time across all lanes: every typecheck, eslint, vitest, build, and any Playwright page with no 3D canvas. A whole-repo typecheck takes about 50 s alone. Vitest with `--maxWorkers=2`.
- `render <cmd>` holds the one render lock for any page that draws the 3D game, and kills the job at 175 s. Batch your stills in one browser and one hold.
- **The scratchpad is shared by every lane.** Write only in your own folder, `scratchpad/<lane>/`, never a file at its top level: on 22 December one lane's `check.sh` overwrote another's and locked the heavy slot for nine minutes. `heavy` and `render` may now be nested safely.
- Both lines are first come, first served. In `render` each lane has one place at a time, so batch your stills into one hold instead of queueing several jobs. It gives up after 40 minutes, so run it in the background.
- Both queue. If your shell call times out waiting, run the command in the background and work on something else. Never go round a lock.
- Dev servers: only your own ports, `--strictPort`, stopped by their own process id when idle. Stop only what you started.
- Wait for the world-load stage `ready` and a seated skinned mesh before a picture, never a number of seconds.
- Keep commands short. Scripts that check or measure finish in about a minute. Independent light checks go in one call, side by side.
- Playwright with `--trace off`. No frame dumps committed.

## Hard limits

- Never touch the hosted database (no Supabase tool at all) and never use a Vercel tool. Never spend money or credits, or sign up for anything. Never print a key.
- Never rename or rescale an approved raccoon. Never fake a money event. No retouched pictures. No frame rate without a device. No other game named outside `docs/refs`.

## Proof

- First view alone, scored honestly, target 8 to 9. Say what stops it being higher.
- A bug fix has a test that the old code fails; say that you ran it against the old code.
- "Done" is a picture you looked at or a spec run on the tip. A number comes with how it was measured.
- Your own mistake is reported at once.

## Scoring a view (from the coordinator, 22 December, 09:47 UTC)

The founder scores the game 3.5 out of 10 and wants at least 9 in looks, animation, flow and character making, at **uniform** quality. Score every view on eight lines. **The lowest line is the score.** Name it in every report. Below 8, fix that line and shoot again before anything is rolled out.

1. First glance: one subject, a light direction, real darks and brights.
2. Density in the foreground, the middle and the background.
3. Materials read as themselves: bevels, contact shadows, nothing floating or cutting through.
4. Three things alive.
5. Every change eased; actions have anticipation, contact and settle.
6. One type scale and spacing scale, `--rm-*` tokens, one gold action, all states, in thumb reach, nothing overlapping at 360x740.
7. Could only be ROOMATE: one detail to smile at.
8. Not cheaper than our best screen.

Each report also names three things that would lift the view further. Small ones in scope are simply done.

Session D runs map, navigation, city life, games, new areas and landing on `t23-*` branches. The map will link to commerce's place cards and world's home.

| Lane     | Client port | Server port |
| -------- | ----------- | ----------- |
| motion   | 5301        | 2601        |
| world    | 5302        | 2602        |
| design   | 5303        | 2603        |
| commerce | 5304        | 2604        |
| controls | 5305        | 2605        |
| backend  | 5306        | 2606        |
| garments | 5307        | 2607        |
