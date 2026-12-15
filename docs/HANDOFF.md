# ROOMATE — session handoff

> **Superseded in part, 15 December 2026 (the founder's chat).** Every
> instruction in this file that asks for a cartoon, chunky, toy, low-poly,
> flat-colour or box-shaped look, or for a cartoon interface, is void. The
> world and the interface are realistic, modern and clean; only the raccoon
> characters keep their style. Low-poly kits may be used only far off in haze,
> never close to the camera. The standard is `docs/REAL-CITY.md`.

**Last updated: 9 December 2026, late night.** Any session that stops mid-work
updates this file before it stops, so the next session can start without the
founder repeating himself.

- Repo: `moderator29/ROOMATE`. `main` now carries the 9 December game
  (`c2fdd38`, merged 10 December). The working branch is
  **`claude/audit-2026-12-09`**, cut from it. **Nothing goes to `main`**
  except through a pull request with screenshots that he merges himself —
  he confirmed this on 10 December, against his own earlier "push to main".
- To paste into a new session: `docs/NEXT_SESSION.md`.
- Live checklist: the top section of `docs/TODO.md`, "NOW".
- **The full backlog: `docs/BACKLOG.md`.** 222 open items, numbered A (frontend and design), B (backend and database), C (features from suggestions, 78 awaiting his yes) and D (waiting on the founder), each with priority and size. 34 are P0.
- The team for the next session: a lead frontend designer, a backend and database engineer, and a generalist. See `docs/NEXT_SESSION.md`.

---

## 1. Read these first, in this order

1. `CLAUDE.md`: the rules. It outranks everything here.
2. This file, all of it.
3. `docs/DIRECTIVE.md` and `docs/GRAPHICS.md`: the founder's quality bar.
4. **The visual target, as of 10 December: NOT `docs/refs/`.** He said
   plainly _"The refs I sent in this session are not newest refs"_ and chose
   the fifteen game screenshots he sent that day. `docs/refs/` — the 01-06
   boards, the characters, and `founder/2026-12-09-*` — is **secondary**.
   The fifteen are for **flows and interface density only, never the art**;
   CLAUDE.md §5 still binds. See `docs/QUEUE.md` "From the founder,
   10 December" for what they show and what each is wanted for. Open the
   repo's images for the rules they carry (no cross emblem, no baked words,
   no flags, no logos), not as a look to copy.
5. `docs/refs/sheets/00-SHEET-REVIEW.md` and `docs/refs/sheets/BUILD-STATUS.md`:
   every ChatGPT sheet he made, which area it belongs to, and which cells must
   change (no protected cross, no baked words, no flags, no logos).
6. `docs/QUEUE.md`, `docs/TODO.md` (top section "NOW"), `docs/DECISIONS.md`,
   `docs/DEPLOY.md`, `docs/IDEAS.md`.

---

## 2. The founder's rules, as he gave them (all still in force)

**Working rules**

- **Exactly three agent lanes at a time.** "Reduce it to 3 ... and be 3 going
  on all the things." Never more.
- **Queue rule:** anything he says in chat goes on `docs/QUEUE.md`. It never
  stops or replaces unfinished work.
- **Show him.** He has said he "can't even see what got done". Send
  screenshots in chat (`SendUserFile`) every time something lands, from a
  phone held sideways (844x390) first. Look at every shot yourself before you
  send it.
- **Think, research, suggest.** He wants a creative lead, not an order-taker.
  End every report with suggestions (also in `docs/IDEAS.md`).
- Talk to him in plain words. No code names or file paths unless he asks.

**His design rulings (9 Dec)**

- **Buttons are rounded squares, never capsules.** A shell-fit test enforces
  "no capsules".
- **No sound on button taps.** Sound is background game sound only: many
  kinds, layered by place and hour.
- **Nothing over the middle of the screen.** Controls stay in the corners.
  Panels close themselves after the player acts. One thing on screen at a time.
- **All raccoons move the same way**: every model carries the same 10 clips.
- **Faces front.** The create preview shows the raccoon facing the camera,
  head up, in a real standing pose.
- **The Boss wears no chain by default.** Chain, caps, glasses and headphones
  are accessories the player picks.
- **Use every sheet he generated**, each in its own area.
- **Global game:** no real country, currency, slang, flag or landmark. Money
  is the invented **Coin**.

**Hard rules (CLAUDE.md and incidents)**

- Never push to `main`. Never force-push, rebase or rewrite history.
- Never print a key (`MESHY_API_KEY` is set in the environment, not `.env`).
  Never send ZIPs of code. Never sign up for services on his behalf.
- **Money:** a signed-in player reads their balance and ledger and writes
  neither. Only the service role and the audited RPCs (`buy_item`,
  `sell_item`, `send_coin`) move Coin. The service-role key never reaches the
  client or Railway. Humour never touches money.
- **Meshy cap: 1100 credits lifetime** (approved by him on 9 Dec: "Use more
  credits to do this that you think is okay okay ?! Don't waste it"). **1047
  spent.** Anything beyond 1100 needs his new written yes.
- **No GPU in this container.** Never claim a frame rate. Report draw calls,
  triangles and bytes.
- Never write a reference game's name outside `docs/refs/`
  (`tools/guards/naming.test.ts`). No raw hex outside the tokens
  (`tools/guards/palette.test.ts`). Country neutrality:
  `packages/world/src/neutrality.test.ts`.

---

## 3. What he asked for on 9 December, and where each stands

| #     | His ask                                                                              | Status                                                                                                                                                                                                                                                                                                                                                                                                                    |
| ----- | ------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1     | Create Your Raccoon like the board: one dense panel, many options                    | **Done.** Name + dice, Raccoon row (18 raccoons), Accessories (two rows), Personality and Build steppers, Start game. Fits 780x360. Style and Bottoms rows were **removed**: clothes are baked into every model, so a picked top could not show. Outfit = which raccoon.                                                                                                                                                  |
| 2     | Preview faces front, head visible, real pose                                         | **Done** for all 18. The remade Boss's neck and head are held steady and his glances damped (`c4da7de`); `docs/screens/cast/lineup.jpg`.                                                                                                                                                                                                                                                                                  |
| 3     | No chain on the Boss; accessories as options                                         | **Done.** The Boss was remade chain-free (Meshy). The accessory picks fit each model's own head (`?weargrid=` grid). Models with baked eyewear hide eye-slot items in the creator, never draw them in game, and the shop marks them "Won't show on your raccoon" (`c4da7de`, `55f559d`).                                                                                                                                  |
| 4     | Rounded-square buttons                                                               | **Done** across menus, HUD and creator.                                                                                                                                                                                                                                                                                                                                                                                   |
| 5     | Your Journey card                                                                    | **Done** (Day N/30, Health/Hunger/Sanity %, Aspiration, Achievements N/10).                                                                                                                                                                                                                                                                                                                                               |
| 6     | Landlord and roommate confrontations in normal play                                  | **Done.** Pizza confrontation and eviction notice with numbered choices; specs prove they fire in play.                                                                                                                                                                                                                                                                                                                   |
| 7–9   | Chat over the head, voice notes, live proximity voice                                | **Done**, proven with two browsers on production builds. Mic off by default; mute/report one tap.                                                                                                                                                                                                                                                                                                                         |
| 10    | Background sound, many kinds, no clicks                                              | **Done.** 121 licensed sounds, beds by place and hour, music slider. No hospital-specific bed yet.                                                                                                                                                                                                                                                                                                                        |
| 11    | "Characters are stiff"; crowd were boxes                                             | **Done.** Townsfolk are the cast's real raccoons with LOD; breathing idle, glances, walk with head level; crowd spaced, mixed, in groups; walking toward the camera fixed in all 8 directions.                                                                                                                                                                                                                            |
| 12    | Hospital ready                                                                       | **Mostly done.** The Mend: content, sim rules (treatment, pharmacy, wake-up bill), clinic props, nurse keeper, on the map and reachable; `venues.spec` green. **In flight:** street front (canopy, roundel, kerb sign), then screenshots.                                                                                                                                                                                 |
| 13    | Send money to people                                                                 | **Wired, not proven end to end.** Needs `SUPABASE_URL` and `SUPABASE_ANON_KEY` on Railway plus two signed-in accounts.                                                                                                                                                                                                                                                                                                    |
| 14    | Multiplayer: he only connects Railway + Vercel                                       | **Ready.** `docs/DEPLOY.md` §0, 8 click-only steps. Nobody has deployed. Multiplayer is the shipped game with the same HUD as solo play (corners, action bar, Go; chat, mic, invite and coin keys under the top-left column). Chat and multiplayer proofs drive the shipped game at 4 sizes on production builds. `/net.html` is a developer harness with its own old layout; `build:web` leaves it out of the live site. |
| 15    | "Make the city real": roads, second district, school, public office, park, bus stops | **NOT STARTED.** One district only (Market Row). The client is hard-wired to `MARKET_ROW_LAYOUT` in `StreetScene.tsx`, `FlatGame.tsx`, `usePortals.ts`, `arrive.ts`, `useCounter.ts`, `map/travelWorld.ts`, so add a district-by-place lookup first. Roads kit is mostly in `packages/world/src/district/street.ts`. The public office's first job: issue a paper (document data exists; nothing issues one).             |
| 16    | "Visuals not to my taste"                                                            | Recommendations in §6, awaiting his yes.                                                                                                                                                                                                                                                                                                                                                                                  |
| 18/20 | Every sheet kit in its area                                                          | **Partly.** Clinic kit placed. Bedroom, kitchen, cleaning, electronics, mess-as-live-chores, venue, café, park/garden, tools, shop/market dressing: **not yet**. Status table: `docs/refs/sheets/BUILD-STATUS.md`.                                                                                                                                                                                                        |
| 19    | Menus fit a phone held sideways                                                      | **Done.** 25 routes, `shell-fit.spec.ts` (caught 72 faults on the old code).                                                                                                                                                                                                                                                                                                                                              |
| 21    | Go navigation                                                                        | **Done.** "Go" key opens a side sheet with ways out and every open place in town; one tap travels.                                                                                                                                                                                                                                                                                                                        |
| 22    | Clean screen                                                                         | **Done**, except HUD covers 16–19% on phones vs his ~15%; removing one control is his call (§7).                                                                                                                                                                                                                                                                                                                          |
| 23    | More than 3 characters, same movements                                               | **Done.** 18 playable + the landlord (story only), all on 10 clips.                                                                                                                                                                                                                                                                                                                                                       |

---

## 4. Lanes at the end of the 9 December session

**All agents are stopped.** The founder wants the next session to start the new team (see `docs/NEXT_SESSION.md`).

- Look & screens and People & play finished their queues, then were stopped while starting re-audit fixes.
- World & characters was stopped mid-way through the Mend's street front.
- Their unfinished, unreviewed edits are saved in `docs/wip/2026-12-09-unfinished.patch`. The working tree was reset to the branch.
- **The re-audit is done** (`docs/AUDIT-2026-12-09.md`, 30 findings, one P0). **None are fixed yet.** That is the new team's first job.
- At the stop, a clean checkout passed `pnpm typecheck`, `pnpm lint`, `pnpm test` (2438 tests) and `pnpm build`.

**If you are a new session and these lanes are gone:** run `git log --oneline -30`
for what landed, and `git status` for half-finished files. A lane that died
mid-work leaves modified files in its owned paths: read them, then finish or
discard them. Never commit them unread. Screenshots that tests re-shot
(`docs/screens/**`) are safe to commit after you look at them.

Owned paths, for when you restart lanes:

- **Look:** `screens/**` (not journey/confrontation/account), `ui/**` (not SpeechBubble), `hud/**` (not chat), `styles/**`, `packages/content/src/character/**`, `characters.ts`.
- **People:** `apps/server/**`, `packages/shared/**`, `net/**`, `hud/chat/**`, `SpeechLayer`/`SpeechBubble`, `screens/journey|confrontation/**`, `audio/**`, `platform/**`, `docs/DEPLOY.md`, `.env.example`, `ASSETS.csv`, `CREDITS.md`.
- **World:** `world/**`, `scene/**`, `map/**`, `perf/**`, `packages/world/**`, `packages/content/src/{city,building,apartment,life}/**`, hospital sim, `tools/meshy/**`, `tools/roster/**`, `public/assets/raccoon/**`.

---

## 5. Traps that bit us. Do not relearn them

**A tick is worth what the test under it is worth (10 December).** Three
findings on `claude/audit-2026-12-09` were ticked on the strength of tests
that could not fail, could not pass, or measured an element that is in the
page whether or not the thing being measured is. The suite was green through
all of it. When a lane reports a finding closed, read the assertion, not the
run: ask what single change to the product would turn that test red, and if
there is no answer, the finding is not closed. The same goes for a
screenshot — `street/the-mend-front-844x390.png` was committed alongside a
commit message saying the Mend now stands on its own pavement, and the shot
does not show a hospital.

- **Verify every agent's claim yourself** (open the screenshot, run the test)
  before telling the founder. A lane once claimed a hoodie "covers the torso";
  the grid showed a green patch behind the back.
- **Commit path by path:** `git commit -F - -- <paths>`. An untracked file
  needs `git add -- <path>` first. Never `git add -A`, never a bare
  `git commit` with other lanes' work staged. When one shared file holds two
  lanes' edits, commit only your hunk: write the HEAD version plus your change
  to a temp file, `git hash-object -w`, `git update-index --cacheinfo`, then
  a plain `git commit` (index only).
- **Check HEAD in a clean worktree** before pushing:
  `git worktree add --detach <scratch>/wt HEAD`, then `pnpm install --offline`,
  `pnpm typecheck` and `pnpm test` there. The shared tree lies, because of
  uncommitted files.
- **A piped command's exit code is the pipe's.** Read the reporter output.
- **`pnpm typecheck` = `tsc --build --force`.**
- **Vite full reloads** ("Execution context was destroyed") happen when
  anything edits or rebuilds `packages/content` during an e2e run. Run e2e
  on a quiet tree.
- **e2e walk specs:** read positions from the running game
  (`?debug=1` → `__roomatePerf.counters`, `.portals`), never hard-coded
  coordinates; the street re-lay moved counters 3 m once.
- **Interrupting the coordinator kills every background lane.** After any
  interrupt, run `ListAgents`; restart lanes from `git status` if they are gone.
- **Stop hooks** ask you to commit everything dirty. Commit only your own
  files; leave running lanes' files alone and say so.
- Playwright: always `--trace off`. Never `pkill -f playwright` (other lanes
  run it).

---

## 6. Visual recommendations awaiting his yes

1. **Fur vs world.** The models have noisy, shaggy fur textures; the props are
   clean, flat-shaded low-poly. His cabin reference shows a clean, stylised
   raccoon. Recommend a toon/flat material pass on the raccoons. Small to
   medium.
2. **The street has no light.** Shadows are off and the ground is flat grey.
   Recommend a warm sun, cheap contact shadows, paving and kerb texture, and a
   stronger time-of-day grade. Medium.
3. **Camera on the street** is low and close. Recommend lifting it to the
   three-quarter view of refs 03–06.
4. **In-game panels are dark navy.** Keep purple for menus; use a lighter,
   smaller treatment in play.

---

## 7. Open decisions only the founder can make

1. **HUD under 15% on phones:** remove one control (Play together, emote or
   quest card), or accept 16–19%.
2. **Clothing as a real choice again:** Meshy outfit variants (about 51
   credits each, ~1000–1500 for the roster, over the 1100 cap) vs keep
   outfit = character.
3. **Email confirmation on sign-up has no mail provider.** Connect SMTP (his
   account) or turn confirmation off.
4. **Coin scale:** the local purse is ×100 (`COIN_MINOR`), the database counts
   whole Coin (`lib/coin.ts` bridges them). Pick one.
5. **TURN server** for live voice on strict networks (his account).
6. **Deploy:** he follows `docs/DEPLOY.md` §0. That needs his Supabase URL and
   anon key on Railway.
7. The visual recommendations in §6.
8. Merge `demo-wallet-profile` into `main`? Only on his word, after a PR with
   screenshots (CLAUDE.md §10).

---

## 8. Access and tools this project uses

- **GitHub:** `gh api` (REST only) on `moderator29/ROOMATE`. Push only to the
  session's branch.
- **Supabase MCP** (`mcp__Supabase__*`): project tables, migrations, advisors,
  publishable keys. Money RPCs are `buy_item`, `sell_item`, `send_coin`.
- **Vercel MCP** (`mcp__Vercel__*`): project `roomate`, deployments, env.
  Do not deploy production without his word.
- **Meshy:** `MESHY_API_KEY` in the environment. `tools/meshy/make-characters.ts`
  with spend guard `tools/meshy/runs.json` (append-only `spendLog`). Prices:
  mesh 15, rig 5, rig check 1, 3 per animation, max 10 per request. Never
  retry a credit-spending POST; poll.
- **Playwright:** preinstalled Chromium. Projects: `phone` 844x390,
  `phone-small` 780x360, `tablet` 1180x820, `desktop` 1440x900,
  `phone-upright` 390x844 (rotate prompt only).
- **Commit trailer:** end commit messages with the attribution lines the
  session's system reminder gives.

---

## 9. How to continue

1. `git fetch origin demo-wallet-profile && git checkout demo-wallet-profile`.
2. `pnpm install`, then `pnpm typecheck && pnpm lint && pnpm test`. Fix
   anything red first.
3. Read §3 and §4, and check `git status` for half-finished lane files.
4. Run the **CLAUDE.md §9 re-audit** (it is owed): a fresh reviewer subagent
   reads the diff since `760193f`, the screenshots and CLAUDE.md, and lists
   bugs, rule breaks, security problems, visual mismatches and anything
   unfinished. Fix what it finds.
5. Start at most three lanes on what is left, in this order:
   1. Finish the in-flight items in §4.
   2. Every sheet kit in its area (§3 row 18/20).
   3. The city, real (§3 row 15). Plan it as a gate and show him the plan.
6. Send him screenshots in chat as each piece lands. Update §3 and §4 of this
   file and the "NOW" section of `docs/TODO.md` before you stop.
