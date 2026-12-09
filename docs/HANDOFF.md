# ROOMATE — session handoff

**Last updated: 9 December 2026, evening (twelve lanes).** Keep this file current. Any
session that stops mid-work updates it before it stops, so the next session
can start from here without asking the founder to repeat himself.

Branch: **`demo-wallet-profile`** (pushed to `origin`). Nothing goes to `main`
without the founder's word. Repo: `moderator29/ROOMATE`.

---

## 1. Read these first, in this order

1. `CLAUDE.md`: the rules. It outranks everything here.
2. This file.
3. `docs/DIRECTIVE.md` and `docs/GRAPHICS.md`: the founder's quality bar.
4. `docs/refs/founder/2026-12-09-*`: **his newest boards, circled by him.**
   These are the current target. Open every one with an image viewer.
5. `docs/QUEUE.md`: the work queue (his standing rule: anything he says goes
   on the queue; it never stops unfinished work).
6. `docs/DEPLOY.md`: how the client (Vercel) and server (Railway) meet.

---

## 2. What the founder asked for on 9 December, in his words, summarised

He is frustrated: the game is not at his level and he cannot see progress.
Every item below is his, and each one has an owner.

| # | His ask | Status |
|---|---|---|
| 1 | **Create Your Raccoon** exactly like the board's panel: one dense screen with Name + dice, Style row, Accessories row, Personality `< >` stepper and Start Game, with **many more options** | Lane running |
| 2 | Hero raccoon on the create preview must **face the camera, head visible, a real standing pose**. His word for the current pose: "gibberish" | Lane running (same) |
| 3 | **Remove the gold chain from The Boss.** Chain, cap, glasses and headphones become accessory *options* | Lane running (same) |
| 4 | **Buttons: rounded squares, not capsules.** "too dumb in those capsule shape" | Lane running (same; owns `ui/Button` etc.) |
| 5 | **Your Journey** card: Day N/30, Health/Hunger/Sanity %, Aspiration, Achievements | Lane running |
| 6 | **Landlord / roommate confrontations** with numbered choices ("You're late on rent again..." → Negotiate / Hide) that fire in normal play | Lane running (same) |
| 7 | **Chat**: one tap, message shows **above your raccoon's head** | Lane running |
| 8 | **Voice notes** that play from the sender's raccoon in the world | Lane running (same) |
| 9 | **Live proximity voice**: switch the mic on and talk to players in the same area | Lane running (same) |
| 10 | **Sound: background game sound, many kinds, layered by place and time. NO button-click sounds.** He reversed an earlier instruction; UI clicks are out | Lane running |
| 11 | **"All the characters are just stiff"** (he first typed "Steve"; he meant stiff). Motion is rigid, and the crowd is `BoxGeometry` blocks in `world/life/Crowd.tsx` while 9 raccoon GLBs sit unused in `public/assets/raccoon/` | Lane running: real raccoon townsfolk **and all character motion**, player included |
| 12 | **Hospital ready**, plus transactions, buying, tools, and use of the sheets he generated (`docs/refs/sheets/`, `docs/refs/characters/roster/`) | Lane running |
| 13 | **Send money to people** (the raccoon in front of you, not only flatmates) | Lane running (multiplayer) |
| 14 | **Multiplayer set up so he only connects Railway + Vercel** | Lane running |
| 15 | **"Make the city real"**: road, more districts | **Not started.** The world is one district (Market Row). There is no road network as a place and no other residential district. Needs a plan he approves |
| 16 | **"The game visuals are not to my taste at all"** | **Recommendations in §5 below, awaiting his yes** |
| 17 | This handoff, kept updated and sent to him | This file |
| 19 | **Menus oversized and clipped on a landscape phone.** Home cards overflow their panel, the bottom chip row is cut off at the right edge, capsules everywhere (his screenshot, 18:57) | Lane running (Shell fit): every shell screen fits 844×390 and 780×360, square tiles, plus a guard test that fails on overflow |
| 20 | **Every kit in its area** (night of 9 Dec): clinic, public office, mess and repairs, garden, electronics, bedroom, shop and market, roads, street furniture, kitchen, cleaning, school | Hospital lane: clinic. Sheets lane: bedroom, kitchen, cleaning, electronics, mess as live chore states. City lane: roads, street furniture, shops, garden, public office, school, second district |
| 21 | **Navigation**: buttons to go outside and to other areas from anywhere | Lane running (HUD + nav): a "Go" side sheet with exits and city destinations read live from the place graph |
| 22 | **Clean screen**: a tapped action closes its panel; slim square-tile HUD; whole-frontend upgrade of buttons, containers, icons | HUD + nav lane (in game), Shell fit (menus), Create (shared buttons). One icon family drawn from his sheets |
| 23 | **"More than 3 characters"** | Create lane makes all **9** on-disk models playable. **10 roster characters have 2D art only** (banker, crypto, gym, influencer, landlord, musician, night owl, nurse, student, tech). Meshy spend so far is 378 of the 600 budget; 10 more at 33–51 credits each exceeds it. **Approved 9 Dec** ("use more credits ... don't waste it ... all the characters have same movements"). Meshy lane: 10 new characters plus 6 met-tier models upgraded to the full 10-clip set, so all 19 move alike. Lifetime cap raised 1000→1100, pilot character first |
| 18 | **Use every sheet he generated in ChatGPT** (`docs/refs/sheets/`): furniture, venue, café, park, tools, clothes, icons, speech bubbles | Lane running (Sheets). Clothes go to Create, speech bubbles to Chat. Cell-by-cell status in `docs/refs/sheets/BUILD-STATUS.md` |

---

## 3. Lanes in flight (background agents in one shared working tree)

Lanes commit their own files path by path. Only the coordinator pushes.

| Lane | Work | Owns |
|---|---|---|
| Create | Create Your Raccoon redesign, preview pose, chain → accessory, square buttons | `screens/CreateCharacterScreen.*`, `createDraft.*`, `ui/Button|IconButton|OptionTile|SegmentedControl|ChoiceButton.*`, `packages/content/src/character/` |
| Sound | Layered ambience per place and time, CC0, no UI clicks | `apps/client/src/audio/**`, `public/assets/audio/**`, `ASSETS.csv`, `CREDITS.md`, `docs/SOURCES.md` |
| Journey | Your Journey card + confrontation flow, real sim data | `screens/journey/`, `screens/confrontation/`, `packages/content/src/journey/`, sim additions |
| Chat | Text chat, voice notes, live proximity voice (WebRTC, Colyseus signalling), safety floor | chat/voice parts of `packages/shared/src/protocol.ts`, chat handlers in `apps/server`, `hud/chat/**`, `SpeechLayer`/`SpeechBubble` |
| Townsfolk + motion | Box crowd → real raccoon models with LOD; **all character motion** (idle, walk, run, blends, tail), player included | `world/life/**`, `city/crowd.ts`, `scene/CharacterRig.tsx`, `scene/studio/idlePose.ts` |
| Shell fit | All shell screens fit a landscape phone, no overflow, square tiles, overflow guard test | shell `screens/*` (not Create/account/journey/confrontation), `ui/TabBar|Chip|MenuRow|Screen|Panel|TopBar|CoinChip|Sheet` |
| City | Roads with traffic, street furniture, dressed shops, a second district with school, public office, park and bus stops | new `world/district|school|office/**`, `city/roads|school|office|<district>.ts`, additive lines in `places.ts`, `travel.ts` |
| Meshy | 10 new raccoons from the roster art + 6 upgraded to full clips; pilot first; cap 1100 lifetime | `tools/meshy/**`, `tools/roster/**`, new GLBs, a new character content file |
| HUD + nav | Decluttered square-tile HUD, Go sheet with exits and destinations, self-dismissing overlays, icon family | `hud/**` (not `hud/chat`), `hud/nav/**`, in-game overlays in `game/**` |
| Sheets | Every founder sheet built and placed: venue, games room, café, park, tools, marks. Status table first | `scene/props/kinds/**`, place layouts, `floorMarks.ts`, `docs/refs/sheets/BUILD-STATUS.md` |
| Hospital | Hospital building, interior, nurse, treatment/pharmacy/wake-up rules, bills | `packages/content/src/city/hospital.ts`, `world/hospital/`, small registration lines |
| Multiplayer | Shared rooms per area in the production client, invite, offline, reconnect, send-money intent, deploy checklist | room lifecycle in `apps/server`, `docs/DEPLOY.md` §0, `.env.example` |

**If you are a new session and these lanes are gone:** check `git log` on the
branch for what each lane landed, then check `git status` for half-finished
files. A lane that died mid-work leaves untracked or modified files in its
owned paths. Finish them or remove them; never commit them unread.

---

## 4. Rules that bit us. Do not relearn them

- **Verify every agent claim in the code before relaying it.** Revert the fix
  and watch the test fail; that is the only proof a test bites.
- **`git commit -F - -- <paths>`**: everything after `--` is a pathspec. An
  untracked file needs `git add -- <path>` first. Never `git add -A`. A lane
  once committed files that imported an un-added module (`lib/coin.ts`); the
  branch would not have built from a clean clone.
- **A piped command's exit code is the pipe's** (`... | tail` exits 0 when the
  test failed). Read the reporter output.
- **`pnpm typecheck` runs `tsc --build --force`**. An incremental build once hid
  a real error.
- **No GPU in this container.** Never claim a frame rate. Report draw calls,
  triangles, texture memory and bytes.
- **Never write a reference game's name outside `docs/refs/`**.
  `tools/guards/naming.test.ts` fails the build. The same goes for real
  countries, cities and currencies (`packages/world/src/neutrality.test.ts`)
  and for raw hex colours outside the tokens (`tools/guards/palette.test.ts`).
- **Money:** a signed-in player reads their balance and ledger and writes
  neither. Only the service role and the three audited RPCs (`buy_item`,
  `sell_item`, `send_coin`) move Coin. The service-role key never reaches the
  client. **Coin scale is split:** the local purse uses `COIN_MINOR = 100`, the
  database counts whole Coin. `lib/coin.ts` is the one place that knows. This
  is an open decision (§6).
- **Never print a key.** Keys live in `.env` or the environment's secrets.
- **Stop hooks** ask you to commit everything dirty. Check whose files they
  are (mtime and owned paths) and commit only your own.

---

## 5. Visual recommendations, awaiting the founder's yes

Put our frames beside his references (`docs/screens/tour/27-flat`, `28-square`
vs `docs/refs/founder/2026-12-09-ref-*-hotbar.png` and refs 03–06). Five
things separate them, biggest first.

1. **The HUD buries the game.** In the flat, the top bar, quest card, hint
   pill, place card and capsule buttons cover close to half a 390px-tall
   screen. His references give the room about 90% of the screen: one slim
   bottom hotbar of square tiles, a small timer bottom right, a small exit
   icon bottom left. **Recommend:** a HUD pass to his references. Needs bars
   shrink to compact icons top left. Day and time become a small chip top
   right. Quest and place cards collapse to a single line that fades. Actions
   become a square-tile hotbar. Nothing heavy over the middle. *Size: one lane,
   about a day.*
2. **The raccoon's fur clashes with the world.** The player model has a noisy
   shaggy-fur texture; every prop is clean flat-shaded low-poly. His cabin
   reference shows a smooth, clean, stylised raccoon. **Recommend:** a clean
   toon/flat material on the raccoon (solid colour regions, soft rim light,
   no fur noise), so character and world read as one game. *Size: small to
   medium; it may need the models re-textured.*
3. **The street has no light.** It renders with shadows off, a flat grey
   ground and no sun direction, so it reads as untextured. His references are
   sunlit with soft contact shadows. **Recommend:** baked or cheap shadows on
   the street, warm sun, paving and kerb texture, and a stronger time-of-day
   grade. *Size: medium; draw-call budget permitting.*
4. **The shell is dark navy everywhere.** The board's *menus* are purple, but
   its *in-game* HUD is light and small. **Recommend:** keep the purple for
   menus and title, and use a lighter, smaller treatment in play.
5. **The camera is low and close on the street** (see `28-square`), so you see
   pavement and a bench, not a city. **Recommend:** pull it up and back to the
   three-quarter view of refs 03–06.

Also proposed, needing his yes because it changes scope: **"the city, real"**,
meaning a road network with traffic as a place you walk along, a second
residential district, and the hospital district connected by a bus or taxi
stop. *Size: large; plan it as its own gate.*

---

## 6. Open decisions only the founder can make

1. **Email confirmation on sign-up has no mail provider.** Real players are
   told to confirm an address that never arrives. Either connect an SMTP
   provider (an account; his) or turn confirmation off.
2. **Coin scale.** Local purse ×100 vs database whole Coin. Pick one.
4. **TURN server for live voice.** Players behind strict networks need one
   (an account and secret; his). Public STUN only until then.
5. **The visual recommendations in §5.** The HUD declutter and the city expansion are now approved by his messages and in progress.

---

## 7. How to continue

1. `git fetch origin demo-wallet-profile && git checkout demo-wallet-profile`.
2. `pnpm install`, then `pnpm typecheck && pnpm lint && pnpm test`. All must
   pass before you build anything.
3. Read §2 and §3. For each lane, check `git log --oneline` for its commits
   and `docs/screens/<area>/` for its frames.
4. Run `npx playwright test tests/e2e/tour-shots.spec.ts --project=phone
   --trace off` to re-shoot every area at 844×390. **Send the frames to the
   founder in chat.** He has said he cannot see what got done.
5. Update this file's §2 and §3 tables before you stop.
