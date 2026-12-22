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
- Slots are `PURSE_WEAR_SLOTS`: `head`, `face`, `neck`, `body`, `outer`, `back`, `legs`, `hands`, `feet`. `outer` (a jacket over a top) is on the wire, claimed and saved now (`outerSlot.test.ts`); content's `WEAR_SLOTS` does not have it yet, so nothing can fill it until commerce adds the slot and moves a jacket into it.

## 6. One intent id, one set of refusal codes

**Intent id**: 8 to 64 of `[A-Za-z0-9_-]`, made once per press and reused on every retry of that press. Defined once as `purseIntentIdSchema` in `packages/shared`; `isIntentId` in `till.ts` reads the same sizes from `TILL` in content.

- The same id again: the first answer, `replayed: true`, nothing written. This holds for every entry a purse has ever had, across restarts: the id is looked up in the marks, which are never trimmed. (The receipt book keeps 120; an older replay still answers, without `receipt`.)
- The same id for a different thing or count: `mismatch`.

**Refusal codes on the wire** are `PURSE_REFUSALS` in `packages/shared`, and nothing else. `till.ts` imports the type from there, so a till's code is already a wire code and the server maps nothing.

| Code           | Meaning                                                          |
| -------------- | ---------------------------------------------------------------- |
| `unknown`      | Nobody sells that, no rule for that type, or a venue nobody runs |
| `invalid`      | The ask makes no sense                                           |
| `short`        | Not enough; `shortByMinor` says by how much                      |
| `owned`        | Owned once, and already owned                                    |
| `mismatch`     | That id was used for something else                              |
| `done-already` | A once-only earning already paid                                 |
| `limit`        | Earning faster than the game can pay                             |
| `claimed`      | The one-time claim was used                                      |
| `not-open`     | The claim is switched off on this server                         |

## 7. Price

One function computes the price: `priceOf(itemId, multiplier)` in `packages/sim/src/items/price.ts` (commerce). The screen and the server both call it. The client never sends a price; a body with one fails its schema.

Built: with `params.venueId`, the server looks the venue up in content (`venueById`), prices with that venue's `priceMultiplier`, and passes the result to `buyOnce` as `unitPriceMinor`. With no `venueId` it is the catalogue price. A `venueId` the server does not know answers `unknown`. Open: market stalls and mall brands keep their multipliers in other tables (`city/market.ts`, brand shelves); a purchase there needs its venue found the same way before it can be sold. Commerce to say which lookups the screens use.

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

- **Balance**: the lesser of what is stated and the cap replaces the starting balance. The cap is `honestClaimCapMinor()` in `packages/sim/src/purse/claimCap.ts`: the starting purse plus three sim days of a full house of chores, the day bonus, and the day's two proper shifts at the average shift's plain pay, worked out from the economy and work tables (2,260.01 Coin today). The ledger line records the stated and the granted figure.
- **Things**: every stated line the catalogue sells is carried over at no cost. A thing owned once is one. Other things are held to 99 a line. What was worn goes on, one to a slot. Unknown ids are dropped and counted in the line's label.
- **Switched off.** The server refuses with `not-open`, and does not use the claim up, unless `PURSE_CLAIM_OPEN=1`. It stays off until the client sends the whole save, so no wardrobe can vanish.

Commerce's half: build the `owned` list from `roomate.things.v1`, send the claim on first run after the update, and on `ok: true` mark the local save claimed and stop spending from it.

## 10a. The spin

Decided by the server, for accounts and guests alike (built: `apps/server/src/purse/spin.ts`, `packages/shared/src/spin.ts`).

| What          | Room message                | HTTP                | Answer                                                                                              |
| ------------- | --------------------------- | ------------------- | --------------------------------------------------------------------------------------------------- |
| Where I stand | `spinState`                 | `GET /spin`         | `SpinState { characterId, spins, pending, nextSpinAt, last }`                                       |
| Begin         | `spinBegin`                 | `POST /spin/begin`  | `{ ok: true, commit: { ordinal, commit, accountId } }` or `{ ok: false, code: 'wait', nextSpinAt }` |
| Reveal        | `spinReveal { clientSeed }` | `POST /spin/reveal` | `{ ok: true, proof }` or `{ ok: false, code: 'no-spin' }`                                           |

- The server fixes a secret and sends its sha256 (`commit`) before the device's seed is known. Beginning again before the reveal returns the same promise.
- `proof` is `{ ordinal, commit, accountId, characterId, secret, clientSeed, digest }`. The device checks `sha256(secret) === commit` and `drawFrom(SPIN_ENTRANTS, sha256(secret:clientSeed:accountId)) === characterId`, exactly as `verifySpin` does today.
- A re-spin waits `SPIN_RULES.respinWaitDays` after the last reveal.
- The dealt raccoon is the player's `characterId` in every room, whatever the join options say.
- Over a room the answers arrive as `spinStateAnswer`, `spinBeginAnswer`, `spinRevealAnswer`; `null` for a visit or a failed write.

**To delete on the client when the screen calls this** (the owner of `apps/client/src/screens/spin`, with commerce): `deviceSpin` and `devSpin` in `spinService.ts`, `state/deal.ts` as the source of the raccoon, and `lib/spin.ts` with its Supabase calls. The database's `character_spins` and its functions are then unused and go in the migration that retires the old wallet.

## 10b. Giving coins to another player

A gift is one write to the giver's purse: the coins leave and are recorded as owed to the taker in the same record. The server then writes them into the taker's purse, marked with the transfer's id so that a repeat does nothing, and clears the debt. A process that dies in between leaves the debt in the record; it is paid the next time that purse is read. There is no refund path, except that coins owed to a visit that has ended come back. The taker's line is `transfer-in`, the giver's `transfer-out`.

Both ways of moving Coin, `coinSend` and `gift`, are refused with `unavailable` unless the server has `PURSE_SEND_COIN=1`. Both carry a `requestId` made once per press (optional on `gift`, for older clients; without it a retry is a second gift). The same id again, in this room or a later one, is answered as it was the first time, to the presser alone, and moves nothing; for a different amount or gift it is `failed`. What must hold before the switch goes on is `apps/server/src/rooms/twoGuests.test.ts`.

## 11. Deleted with this, and still to delete

Deleted in `t22-backend`: the room-memory purse (`#wallets`, `#garages`, `#tickets`, `#receipts`, `#admissions`, `#stays`, `#barServed` in `HouseRoom`) and the starter `item` rule.

To delete when its replacement is live, by whoever owns the file: `apps/client/src/lib/coin.ts`, `lib/wallet.ts`, `lib/economy.ts` and the screens' reads of the database wallet (commerce); the database's `wallets`, `ledger`, `inventory`, `shop_items`, `buy_item`, `sell_item`, `send_coin` (backend, in the purse migration); `addCoins` as the way money moves (commerce).

## 12. Open, in order

1. Venue lookups for market stalls and mall brands (commerce says which; backend prices through them).
2. The client mirror and the claim's client half (commerce); then the claim switch goes on.
3. The door reads `worn` from the purse instead of the client's `wearing` (backend, once wardrobes are claimed).
4. Streak and spin on the server (backend).
5. Postgres store and migration (backend).
6. A ledger that grows for ever is kept whole in one record. Fine for files at today's size; the Postgres store keeps lines in a table.
