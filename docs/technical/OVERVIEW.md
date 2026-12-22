# How ROOMATE fits together, on one page

Ledger lane, 22 December 2026. A short map for someone opening the code for the first time. Every file named here was opened on the base branch.

The full account is `docs/ARCHITECTURE.md` (the backend lane's, ten sections, with what is not yet as drawn). This page is the way in; where the two differ, that one wins. `docs/technical/ARCHITECTURE.md` in this folder is the older plan from 7 December and is background only.

## The five parts

| Part    | Folder             | What it holds                                                                             | Runs on               |
| ------- | ------------------ | ----------------------------------------------------------------------------------------- | --------------------- |
| Content | `packages/content` | Data and tuning: prices, rent, the clock, the cast, copy. No logic                        | the device and server |
| Shared  | `packages/shared`  | The wire: every message's name and zod schema (`packages/shared/src/protocol.ts`)         | the device and server |
| Sim     | `packages/sim`     | The rules as pure functions. No clock of its own, no random numbers, nothing from `apps/` | the device and server |
| Client  | `apps/client`      | Everything a player sees and touches: screens, HUD, the 3D scene, the public site         | the device            |
| Server  | `apps/server`      | Rooms (`HouseRoom`, `PlaceRoom`), the purse, the spin                                     | one Node process      |

Beside them: `packages/world` (world building data for the client), `packages/accounts` with `api/auth` (sign-up and sign-in), `packages/copilot` with `api/copilot.ts` (the in-game helper), `packages/waitlist` with `api/waitlist.ts`, and `supabase/migrations` (the database).

The rule that holds it together: the same function runs on both sides. The device calls a sim function to show a price; the server calls the same function to charge it.

## The picture

```mermaid
flowchart LR
  subgraph Device["The player's device"]
    UI["apps/client<br/>screens, HUD, 3D scene"]
    LS[("Browser storage<br/>settings, and today the whole save")]
    UI --- LS
  end

  subgraph Both["Built into both sides"]
    SH["packages/shared<br/>message names, zod schemas"]
    SIM["packages/sim<br/>pure rules"]
    CON["packages/content<br/>data and tuning"]
    SIM --> CON
  end

  subgraph Edge["Site host"]
    ST["the built client"]
    API["api/auth, api/copilot, api/waitlist"]
  end

  subgraph Game["apps/server"]
    ROOM["HouseRoom: a flat, up to 4<br/>PlaceRoom: a place, up to 16"]
    PURSE["Purse: balance, ledger,<br/>owned, worn, spin"]
    ROOM --> PURSE
  end

  DB[("Supabase<br/>accounts, waitlist, save copies")]
  PS[("Purse store<br/>memory, files or Postgres")]

  ST -- static files --> UI
  UI -- "HTTPS, same origin" --> API
  UI -- "websocket: intents up, state down" --> ROOM
  UI -- "HTTPS: purse and spin" --> PURSE
  API --> DB
  ROOM -- "whose token is this" --> DB
  PURSE --> PS
  UI -. uses .-> SIM
  ROOM -. uses .-> SIM
  UI -. speaks .-> SH
  ROOM -. speaks .-> SH
```

## How a tap becomes a server decision

One real example: an order at a brand's counter, sent by a player whose flat is online. (The room answers it only for a flat; a shared place has no money of its own.)

```mermaid
sequenceDiagram
  participant P as Player
  participant C as Client
  participant G as Room gate
  participant S as Sim rule
  participant U as Purse
  participant R as Room state

  P->>C: taps Buy in the shop sheet
  C->>G: orderAtCounter { brandId, lineId, count, requestId }
  Note over C,G: no price, no balance: an intent
  G->>G: count it against the sender's allowance
  G->>G: parse with the zod schema; drop it if it fails
  G->>S: serveOrder: read the menu price, is the brand open, can the wallet pay
  S-->>G: yes with the new wallet and a receipt, or a refusal with a reason
  G->>U: write the purse record, only on yes and only if nobody wrote since the read
  U-->>R: the room redraws that player's balance
  R-->>C: state change to everyone in the room, 10 times a second
  G-->>C: served, or refused with the reason
  C-->>P: the coin chip moves, or a friendly line says why not
```

Where each step lives:

1. The tap: `apps/client/src/world/mall/ShopSheet.tsx`, through `apps/client/src/state/counterOrder.ts`.
2. The send: `apps/client/src/net/connection.ts`. It sends names and a request id, never a price.
3. The schema: `orderAtCounterIntentSchema` in `packages/shared/src/protocol.ts`.
4. The gate: `#gate` in `apps/server/src/rooms/HouseRoom.ts`. Every message goes through it: counted, parsed, then handled. `apps/server/src/rooms/gate.test.ts` fails if one is wired any other way.
5. The decision: `apps/server/src/rooms/counterOrders.ts`, which calls the sim's `orderAtCounter` (`packages/sim/src/commerce/counterOrder.ts`). It is pure: it is handed the wallet from the player's purse record and returns the new one, and the room writes that through the purse.
6. The answer: room state (`apps/server/src/rooms/schema.ts`) for everyone, and a served or refused message for the buyer.

The same request id sent twice returns the first receipt and charges nothing, so a double tap cannot charge twice.

The one thing the device decides for itself is where its own raccoon is. It predicts the move with the sim's step and the server bounds it with the same step.

## Where state is kept

| Thing                                         | Where                                                      | Survives                                                                 |
| --------------------------------------------- | ---------------------------------------------------------- | ------------------------------------------------------------------------ |
| Positions, who holds which seat, who is here  | Room state, in the server's memory                         | A dropped socket (60 seconds). Not a restart                             |
| Coin, the ledger, owned and worn things, spin | The purse store (`apps/server/src/purse/store.ts`)         | A restart, if a folder or a database is set. In memory, and lost, if not |
| Accounts, email codes, the waitlist           | Supabase                                                   | Everything                                                               |
| Settings, and today the whole solo save       | The browser's storage (`apps/client/src/state/profile.ts`) | That browser only                                                        |
| An optional copy of the save                  | Supabase, through `apps/client/src/lib/cloudSave.ts`       | A new phone, if the player turned it on                                  |

## What is not yet as drawn

Short version of section 8 of `docs/ARCHITECTURE.md`. Read that before building on any of these.

1. Needs, chores, the day, rent, quests and flatmates run on each device, not the server.
2. The balance a solo player sees is still the device's. The client mirror of the purse is commerce's next job.
3. The client does not send `claim` for seats yet.
4. The spin screen still deals on the device.
5. `apps/client/public/server.json` ships with an empty address, so a build with no address has no game server.
6. One server process. The path past it is `docs/team/SCALE-PLAN.md`.

## Read next

| For                                      | Read                            |
| ---------------------------------------- | ------------------------------- |
| The full overview                        | `docs/ARCHITECTURE.md`          |
| Money, things, clothes, the spin         | `docs/team/purse-contract.md`   |
| Seats, beds, appliances                  | `docs/team/backend-contract.md` |
| Every message and what a cheat can try   | `docs/team/backend-audit.md`    |
| Putting it live, and the founder's steps | `docs/DEPLOY.md`                |
| The player's path through all of it      | `docs/design/PLAYER-JOURNEY.md` |
