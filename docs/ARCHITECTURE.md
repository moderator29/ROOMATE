# How ROOMATE fits together (22 December 2026)

The one overview of the client, the rules, the wire, the server rooms, the purse and accounts: what runs where and who decides what. Written by lane `backend`; each part names the page that goes deeper. It describes the code on branch `t22-backend` on this date, and says plainly where the code is not yet what it should be.

## 1. The picture

```
 THE PLAYER'S DEVICE                                THE INTERNET                 OUR SERVERS
 ───────────────────                                ────────────                 ───────────

 ┌──────────────────────────────────┐
 │ apps/client  (Vite, React, R3F)  │   static files                ┌───────────────────────────┐
 │                                  │ ◄──────────────────────────── │ Vercel                    │
 │  screens, HUD, 3D scene          │                               │  the built client         │
 │  runs the flat's world itself:   │   HTTPS, same origin          │  api/auth      accounts   │
 │   needs, chores, the day,        │ ────────────────────────────► │  api/copilot   Nosy       │
 │   flatmates' minds (packages/sim)│                               │  api/waitlist  early list │
 │  predicts its own movement       │                               └────────────┬──────────────┘
 │                                  │                                            │ service key,
 │  localStorage: settings, and     │                                            │ server only
 │   (today) the whole save         │                                            ▼
 │                                  │   websocket (Colyseus)        ┌───────────────────────────┐
 │  net/connection.ts ─────────────────────────────────────────────►│ apps/server (Railway)     │
 │                                  │   intents up, state down      │  HouseRoom  a flat, 4     │
 │                                  │                               │  PlaceRoom  a street, 16  │
 │  purse mirror (commerce)         │   HTTPS  /purse  /spin        │  purse service + routes   │
 │   ───────────────────────────────────────────────────────────►   │   ledger, owned, worn,    │
 │                                  │                               │   spin, gifts             │
 └──────────────────────────────────┘                               └──────┬──────────┬─────────┘
                                                                           │          │ asks "whose
        packages/shared   the wire: zod schemas, message names             │          │ token is this"
        packages/sim      the rules: pure, deterministic                   ▼          ▼
        packages/content  the data: prices, wages, places, tuning   ┌────────────┐ ┌──────────────┐
        (all three are built into BOTH the client and the server)   │ purse store│ │ Supabase     │
                                                                    │ files, or  │ │  auth, the   │
                                                                    │ Postgres   │ │  database    │
                                                                    └────────────┘ └──────────────┘
```

## 2. The parts

| Part                                   | What it is                                                                                                                                               | Runs on          | Depends on                |
| -------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------- | ------------------------- |
| `packages/content`                     | Data and tuning: the flat, prices, wages, places, copy, limits                                                                                           | both             | nothing                   |
| `packages/shared`                      | The wire: every message's zod schema and name, refusal codes                                                                                             | both             | zod                       |
| `packages/sim`                         | The rules as pure functions: movement, needs, wallet, purchases, seats, the spin's draw. No clock, no random numbers of its own, no imports from `apps/` | both             | content, shared           |
| `packages/world`                       | World building data                                                                                                                                      | client           | content                   |
| `apps/client`                          | Everything a player sees and touches                                                                                                                     | the device       | all packages              |
| `apps/server`                          | Rooms, the purse, the spin                                                                                                                               | Railway (Node)   | content, shared, sim      |
| `packages/accounts`, `api/auth`        | Sign-up, sign-in, email codes                                                                                                                            | Vercel functions | Supabase, the mail sender |
| `packages/copilot`, `api/copilot.ts`   | Nosy, the in-game helper                                                                                                                                 | Vercel function  | a model provider          |
| `packages/waitlist`, `api/waitlist.ts` | The early-access list                                                                                                                                    | Vercel function  | Supabase, the mail sender |
| `supabase/migrations`                  | The database's tables, functions and row level security                                                                                                  | Supabase         |                           |

The rule that holds the three shared packages together: **the same function runs on both sides.** The client calls `priceOf` to draw a price and the server calls `priceOf` to charge it. The client predicts movement with `stepMovement` and the server checks it with the same step. Two copies of a rule are two rules.

## 3. Who decides what

| Thing                                                      | Decided by                                                                    | How the other side takes part                            |
| ---------------------------------------------------------- | ----------------------------------------------------------------------------- | -------------------------------------------------------- |
| Where my own raccoon is                                    | **The device** predicts; the server bounds it (speed, edges, walls in a flat) | Sends a pose 10 times a second                           |
| Where everybody else is                                    | The server                                                                    | Draws state, 150 ms in the past, interpolated            |
| Who holds a seat, bed or appliance                         | The server (`rooms/holds.ts`, the sim's reservation rule)                     | `claim`, `release`; draws `state.holds`                  |
| The purse: balance, ledger                                 | The server (`purse/ledger.ts`)                                                | Sends what it wants, never an amount; draws the answer   |
| What a thing costs                                         | `priceOf` in the sim, called by the server                                    | Calls the same function to show it                       |
| What is owned and worn                                     | The server, in the purse record                                               | Wear and take-off intents; others see `PlayerState.worn` |
| Which raccoon the spin dealt                               | The server (`purse/spin.ts`), commit then reveal                              | Sends a seed; checks the proof                           |
| Chat text                                                  | The server tidies and judges it; what goes out is its copy                    | Sends what was typed                                     |
| Gifts and Coin between players                             | The server, one write to the giver's purse                                    | Says who and which gift or how much                      |
| Who a signed-in player is                                  | Supabase, asked by the server with the player's token                         | Sends the token on join                                  |
| **Needs, chores, the day, rent, quests, flatmates' minds** | **The device, today**                                                         | This is the gap. See section 8                           |

## 4. A room

`HouseRoom` is one flat: up to 4 players, found by a four-letter code. `PlaceRoom` is one shared place (a street, a shop): up to 16, found by its place id, with a second copy opened when the first is full. A place is a flat with the money and the furniture taken out.

- **State** (`rooms/schema.ts`) is what every client in the room is sent, 10 times a second as changes: players (position, raccoon, balance, clothes, flags), holds, the fridge, the calendar.
- **Messages** go one way through one gate (`HouseRoom.#gate`): counted against the sender's allowance, parsed by the zod schema, and only then handed on. There are 43 names; `gate.test.ts` fails if one is wired any other way.
- **Leaving.** A deliberate leave removes the player at once. A dropped socket keeps their place for 60 seconds, and their seat for 15.
- **Nothing important lives in a room.** A room that dies loses positions and holds. Money, things, clothes and the spin are in the purse.

Deeper: `docs/team/backend-contract.md` (holds), `docs/team/backend-audit.md` (every message and what a hostile client can do with it).

## 5. The purse

One record per player, kept by the game server: the sim's `Wallet` with its ledger, its `Inventory`, the receipt book, and beside each ledger line the press it answered and when.

```
 a press ──► PurseIntent { intentId, kind, what }        (never an amount)
              │  by room message, or by HTTPS: same schema, same method
              ▼
           Purse.apply(playerId, decide)
              │  read the record ─► decide (pure: ledger.ts, calling buyOnce, credit, debit)
              │  write it only if nobody wrote since the read; else read again and decide again
              ▼
           the answer: the ledger line, the balance after it, the receipt
              │
              └─► every room that player is in redraws coinsMinor and worn, and sends the owner their purse
```

- **Idempotent.** The same `intentId` again returns the first answer and writes nothing, for every line a purse has ever had.
- **One write.** Paying and owning are one record. A gift is one write to the giver's record (coins out, and owed to the taker); the taker's line follows and is safe to repeat.
- **Behind one small interface** (`purse/store.ts`): read, and write-if-the-version-matches. Memory for tests, files for one process, Postgres for many (`purse/postgresStore.ts`, through two database functions).

Deeper: `docs/team/purse-contract.md`.

## 6. Identity

| Who        | Proved by                                                                                        | Their purse                                                                            |
| ---------- | ------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------- |
| An account | A Supabase access token. The server asks Supabase whose it is and never reads the token itself   | `u_<user id>`                                                                          |
| A guest    | A secret the server gave that browser once (`POST /purse/guest`); the server keeps only its hash | `g_<random>`                                                                           |
| Neither    | Nothing                                                                                          | Pocket money for this visit only; never stored, never able to reach a purse that lasts |

Accounts are made and signed in through `api/auth` on Vercel, which holds the Supabase service key. The game server does not hold it: it has the public key, to ask who a token belongs to, and (when Postgres is used) a database role that can run the two purse functions and nothing else.

## 7. Where things are kept

| Thing                                            | Where                                                                                    | Survives                                                                                             |
| ------------------------------------------------ | ---------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| Positions, holds, who is in the room             | Room state, in the server's memory                                                       | A dropped socket. Not a restart, by design                                                           |
| Purse, ledger, owned, worn, spin                 | The purse store                                                                          | A restart, when `PURSE_DIR` or `PURSE_DATABASE_URL` is set. **In memory, and lost, when neither is** |
| Accounts, email codes, the waitlist              | Supabase                                                                                 | Everything                                                                                           |
| Settings; and today the whole single-player save | The browser's localStorage, with an optional whole-save copy in Supabase (`save_states`) | That browser                                                                                         |
| Reports of other players                         | Room memory                                                                              | **Nothing. A fault: see the audit**                                                                  |

## 8. What is not yet as drawn

Stated so nobody builds on something that is not there.

1. **The world runs on the device.** Needs, chores, the day, rent, quests and flatmates are simulated in each browser. The server prices a chore and limits how fast earning is believable; it does not see the chore done. Two players in one flat each run their own flatmates. Moving the flat's simulation to the server is the largest piece of work left and is not scheduled.
2. **The client does not use the purse yet.** The balance a player sees is still `profile.coinsMinor` in localStorage. The mirror is commerce's work against `purse-contract.md`.
3. **The client does not send `claim` yet,** so two players can still sit in one chair on screen. The action system is motion's.
4. **The spin screen still deals on the device.** The server's spin is built and tested; the screen has to call it.
5. **The live build may have no game server address** (`apps/client/public/server.json` ships empty). With no address none of the server exists for a player.
6. **Every flat is Flat 3B to the server**, and a shared place has no walls or furniture on the server at all.
7. **One process.** Nothing above one server process is built. `docs/team/SCALE-PLAN.md` has what was measured and the path.

## 9. Staying on the web, with a desktop shell later

The founder's decision (22 December): the game stays on the web engine, and a desktop release is this same build inside a desktop shell. What that means here:

- **The server does not change.** A shell is a browser window around the same client, talking to the same rooms and the same purse over the same websocket and HTTPS. A player on a phone and a player in the desktop release share a flat.
- **Origin checks must learn the shell.** The server refuses a websocket or a write from a page it does not know (`origins.ts`, `ALLOWED_ORIGINS`). A shell's pages have an origin of their own (a custom scheme, or none). It has to be added deliberately; it must not be solved by allowing requests with no origin in production, which is what lets a script in.
- **Sign-in is the same account.** Email and code through `api/auth` works in a shell as it does in a browser. If the desktop store's own sign-in is wanted later, it is one more way to prove who an account is, linked to the same account and the same `u_` purse; it is not a second kind of player.
- **A guest's purse belongs to the browser profile that holds its secret.** A shell has its own storage, so the same person as a guest on the web and in the shell is two guests with two purses. The answer is the one already built for guests who sign up: sign in, and the purse is the account's everywhere. The shell should ask for sign-in sooner than the web does, and say why.
- **Nothing may be saved only on the device.** A shell makes the old habit tempting, because it has a file system. The rule stays: the purse, owned things and the spin are the server's; the device keeps settings and a cache.
- **A desktop store's purchases are not the purse.** Coin is play money, earned and never sold. If anything is ever sold through a store, it is a separate, audited system with its own rules, not a new way to credit a purse.
- **Offline.** A shell can start with no network. Then it is the "no server at all" case in the purse contract: browse, do not spend or earn, and never a device purse that later claims to be real.

## 10. Where to read next

| For                                                         | Read                                             |
| ----------------------------------------------------------- | ------------------------------------------------ |
| Money, things, clothes, the spin, between client and server | `docs/team/purse-contract.md`                    |
| Seats, beds and appliances                                  | `docs/team/backend-contract.md`                  |
| Every message and what a hostile client can do              | `docs/team/backend-audit.md`                     |
| How far one process goes, and the path past it              | `docs/team/SCALE-PLAN.md`                        |
| Putting the servers live, and the founder's steps           | `docs/DEPLOY.md`                                 |
| Where a seat or a door is and what blocks                   | `docs/team/bodies-contract.md` (on `d21-bodies`) |
| Why anything was decided                                    | `docs/DECISIONS.md`, newest at the bottom        |
