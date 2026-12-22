# The purse contract (22 December 2026)

The one page for money, owned things and clothes between `backend` (branch `t22-backend`) and `commerce` (branch `t22-commerce`). It replaces `commerce-backend-seam.md` and the purse half of `backend-contract.md`. The schemas in `packages/shared/src/purse.ts` are the truth; this is the readable version. Either lane asks the lead before changing it.

**Built** means in `t22-backend` with tests. **Open** means agreed and not built.

## 1. Who owns what

| Piece                                                          | Owner                                                  |
| -------------------------------------------------------------- | ------------------------------------------------------ |
| The rules: what a purchase is, owned once, refusals, the price | `commerce`, in `packages/sim/src/items` and `wardrobe` |
| Earning rules and the claim cap                                | `backend`, in `packages/sim/src/purse`                 |
| The ledger, the store, identity, the wire, the room            | `backend`, in `apps/server` and `packages/shared`      |
| The client mirror and every screen                             | `commerce`                                             |

The purse owns the ledger, not the rules. `buyOnce` and `reviewPurchase` in `packages/sim/src/items/till.ts` are the purchase rules; the server calls them and has none of its own (built). Backend does not edit `till.ts`; commerce does not edit `apps/server`, `packages/shared` or `supabase`.

## 2. What is stored for a player

One record per player (`PurseRecord` in `apps/server/src/purse/ledger.ts`):

- **`till`**: commerce's `Till`, stored whole. The simulation's `Wallet` with its ledger, its `Inventory` with places, and the receipt book.
- **`marks`**: one per ledger line, kept beside it: the intent id that line answered, what it was for, and the real time. The simulation's `Txn` has no place for these.
- **`flat`**: what was bought in a flat that is not a catalogue item (garage, tickets, counter receipts, door admissions, hotel stays).
- **`onceKeys`**, **`claimedLocal`**, and for a guest a hash of their secret.

Scale: the game's minor units, 100 to a Coin (`COIN_MINOR`). Nothing else.

## 3. Who the player is

| Player    | HTTP                                            | Joining a room                                    |
| --------- | ----------------------------------------------- | ------------------------------------------------- |
| Signed in | `Authorization: Bearer <Supabase access token>` | `accessToken` in the join options (as today)      |
| Guest     | `Authorization: Guest <playerId>.<secret>`      | `guest: { playerId, secret }` in the join options |
| Neither   | 401                                             | Pocket money for this visit only (section 9)      |

`POST /purse/guest` gives a browser `{ playerId, secret }` to keep. The server stores a hash. Whose purse a request moves always comes from the header or the connection, never from the body.

## 4. Transport: one handler, two ways in

In a room, send the room message. Outside a room (account screens, the site), use HTTP. Both parse with the same zod schema and call the same purse method, so the answers are identical.

| What              | Room message         | HTTP                        | Body                   | Answer                                                   |
| ----------------- | -------------------- | --------------------------- | ---------------------- | -------------------------------------------------------- |
| My purse          | `purseAsk` (no body) | `GET /purse?before=&limit=` |                        | `PurseView`; in a room it arrives as the message `purse` |
| Spend or earn     | `purseIntent`        | `POST /purse/intents`       | `PurseIntent`          | `PurseAnswer`                                            |
| Wear              | `purseWear`          | `POST /purse/wear`          | `{ intentId, itemId }` | `PurseWornAnswer`                                        |
| Take off          | `purseTakeOff`       | `POST /purse/take-off`      | `{ intentId, slot }`   | `PurseWornAnswer`                                        |
| Claim an old save | `purseClaimLocal`    | `POST /purse/claim-local`   | `PurseClaimLocal`      | `PurseAnswer`                                            |

Over a room the answer comes back as `purseAnswer` or `purseWornAnswer`: `{ intentId, answer }`. `answer: null` means the purse could not be written; nothing moved; send the same `intentId` again. Over HTTP that case is status 503. Other statuses: 200 for every decided answer including a refusal, 400 a body that fails its schema, 401 no identity, 429 too many requests.

**Pushed without asking.** In a room the owner is sent `purse` (their whole `PurseView`) after every write to their purse, whichever way the write came in. Everybody in the room sees `PlayerState.coinsMinor` and `PlayerState.worn` change. Nobody is sent another player's purse.

## 5. The shapes

```ts
PurseIntent = {
  intentId: string,                 // section 6
  kind: 'spend' | 'earn',
  what: { type: string, id: string, count?: number /* 1..99 */, params?: Record<string, string | number | boolean> },
}
// Buying from the catalogue: { intentId, kind: 'spend', what: { type: 'item', id: itemId, count, params: { venueId } } }

PurseAnswer =
  | { ok: true, replayed: boolean, entry: PurseEntry, balanceMinor, owned: Record<itemId, count>, receipt?: PurchaseReceipt }
  | { ok: false, code: PurseRefusal, balanceMinor, shortByMinor? }

PurseEntry = { intentId, kind: 'open' | 'spend' | 'earn' | 'claim-local' | 'transfer-in' | 'transfer-out',
               type, id, count, amountMinor /* signed */, balanceMinor /* after */, label, at /* ISO */ }

PurseView = { playerId, balanceMinor, owned, lines: OwnedItem[], worn: Record<slot, itemId>,
              entries: PurseEntry[] /* newest first, one page */, entriesTotal, claimedLocal }

PurseWornAnswer = { ok: true, worn } | { ok: false, code: 'unknown' | 'not-owned' | 'not-worn-there', worn }

PurseClaimLocal = { intentId, statedMinor, owned?: { itemId, count, worn? }[] /* up to 300 */ }
```

- `receipt` is commerce's `PurchaseReceipt` field for field, present only for a catalogue purchase.
- `lines` are the simulation's `OwnedItem`s: `{ id, itemId, count, place, acquiredDay, paidMinor, stacks }`.
- `entries` pages back with `before` (skip that many of the newest) and `limit` (up to 50).
- `PlayerState.worn` is a list of item ids, at most one to a slot, written only from the player's own record.

## 6. One intent id, one set of refusal codes

**Intent id**: 8 to 64 of `[A-Za-z0-9_-]`, made once per press and reused on every retry of that press. Defined once as `purseIntentIdSchema` in `packages/shared`; `isIntentId` in `till.ts` reads the same sizes from `TILL` in content.

- The same id again: the first answer, `replayed: true`, nothing written. This holds for every entry a purse has ever had, across restarts: the id is looked up in the marks, which are never trimmed. (The receipt book keeps 120; an older replay still answers, without `receipt`.)
- The same id for a different thing or count: `mismatch`.

**Refusal codes on the wire** are `PURSE_REFUSALS` in `packages/shared`, and nothing else:

| Code           | Meaning                                     | From the till's code    |
| -------------- | ------------------------------------------- | ----------------------- |
| `unknown`      | Nobody sells that, or no rule for that type | `unknown`               |
| `invalid`      | The ask makes no sense                      | `bad-intent`, `refused` |
| `short`        | Not enough; `shortByMinor` says by how much | `short`                 |
| `owned`        | Owned once, and already owned               | `owned`                 |
| `mismatch`     | That id was used for something else         | `mismatch`              |
| `done-already` | A once-only earning already paid            |                         |
| `limit`        | Earning faster than the game can pay        |                         |
| `claimed`      | The one-time claim was used                 |                         |
| `not-open`     | The claim is switched off on this server    |                         |

**Difference to settle.** `till.ts` has two codes the wire does not (`bad-intent`, `refused`); the server maps both to `invalid`. One set would be cleaner: commerce renames them to `invalid` in `till.ts`, or says why the screen needs them apart and they join `PURSE_REFUSALS`. Lead to rule.

## 7. Price

One function in `packages/sim`, written by commerce, computes the price: catalogue price times the venue's multiplier. The screen and the server both call it. The client never sends a price; a body with one fails its schema.

**Open.** That function does not exist yet. Today the server calls `buyOnce(till, intent, at)` with no unit price, which is the catalogue price, and ignores `params.venueId`. When commerce names the function, the server passes its result as `unitPriceMinor`. Until then a venue with a multiplier would show one price and charge another: do not ship a multiplier before the function.

## 8. Earning

The server prices an earning with a rule in `packages/sim/src/purse` (`PurseRule`: given the ask and what the player has, an amount, a label and an optional once-key). Built: `chore` (the chore wage) and `day-bonus` (once per sim day id). The server adds an hourly ceiling per player and the once-key check.

Open: streak milestones and the spin, which move to the server whole. **What no rule can fix:** the world runs on the device, so the server cannot see a chore done. It decides how much and how often; it does not witness the work.

## 9. Guests, visits and offline

- **Everyone has a server purse**, guests included, keyed to an identity the device keeps.
- **Signed in but offline** is read only. The same `intentId` is resent on reconnect.
- **A device purse** exists only in a build with no server address at all: labelled, never able to send coins, earn shared rewards or appear on anything shared.
- **A visit**: a client that joins a flat with neither a token nor a guest key gets 320 Coin of pocket money for that connection, as before. It is never stored, it can be given only to another visit, and `purseIntent` answers `null` for it. It exists so an old client still works; the mirror should always send a guest key.

## 10. The one-time claim of an old save

`purseClaimLocal` carries what the browser held: its balance and what it owned. Once per player.

- **Balance**: the lesser of what is stated and the cap replaces the starting balance. The cap is `honestClaimCapMinor()` in `packages/sim/src/purse/claimCap.ts`: the starting purse plus seven days of a full house of chores and the day bonus, worked out from the economy tables (2,000 Coin today). The ledger line records the stated and the granted figure.
- **Things**: every stated line the catalogue sells is carried over at no cost. A thing owned once is one. Other things are held to 99 a line. What was worn goes on, one to a slot. Unknown ids are dropped and counted in the line's label.
- **Switched off.** The server refuses with `not-open`, and does not use the claim up, unless `PURSE_CLAIM_OPEN=1`. It stays off until the client sends the whole save, so no wardrobe can vanish.

Commerce's half: build the `owned` list from `roomate.things.v1`, send the claim on first run after the update, and on `ok: true` mark the local save claimed and stop spending from it.

## 11. Deleted with this, and still to delete

Deleted in `t22-backend`: the room-memory purse (`#wallets`, `#garages`, `#tickets`, `#receipts`, `#admissions`, `#stays`, `#barServed` in `HouseRoom`) and the starter `item` rule.

To delete when its replacement is live, by whoever owns the file: `apps/client/src/lib/coin.ts`, `lib/wallet.ts`, `lib/economy.ts` and the screens' reads of the database wallet (commerce); the database's `wallets`, `ledger`, `inventory`, `shop_items`, `buy_item`, `sell_item`, `send_coin` (backend, in the purse migration); `addCoins` as the way money moves (commerce).

## 12. Open, in order

1. The price function (commerce), then the server passes it.
2. The client mirror and the claim's client half (commerce); then the claim switch goes on.
3. The door reads `worn` from the purse instead of the client's `wearing` (backend, once wardrobes are claimed).
4. Streak and spin on the server (backend).
5. Postgres store and migration (backend).
6. A ledger that grows for ever is kept whole in one record. Fine for files at today's size; the Postgres store keeps lines in a table.
