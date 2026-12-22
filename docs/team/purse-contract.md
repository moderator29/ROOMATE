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
| `not-open`     | This server does not settle that: nothing was written            |

## 7. Price

One function computes the price: `priceOf(itemId, multiplier)` in `packages/sim/src/items/price.ts` (commerce). The screen and the server both call it. The client never sends a price; a body with one fails its schema.

Built: with `params.venueId`, the server looks the venue up in content (`venueById`), prices with that venue's `priceMultiplier`, and passes the result to `buyOnce` as `unitPriceMinor`. With no `venueId` it is the catalogue price. A `venueId` the server does not know answers `unknown`. Open: market stalls and mall brands keep their multipliers in other tables (`city/market.ts`, brand shelves); a purchase there needs its venue found the same way before it can be sold. Commerce to say which lookups the screens use.

## 8. One path for every Coin, in and out

**The principle** (the coordinator's ruling, 22 December): Coin follows what the server can count, never what a device claims. One message carries every movement, the `PurseIntent` of section 5. Its id is made once for the thing being settled (a run, a press, a ticket) and sent unchanged until it is answered.

**Who decides what**

| Question             | Decided by                                                                                                                                                                                                    |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| How much             | A `PurseRule` in `packages/sim/src/purse`, one per type. It reads content, what the purse owns, and what the purse has been paid for before (`PurseSight.earned`, `day`). It never reads a score or an amount |
| How often            | The same rule, by counting `earned`. A day is the purse's own sim day: 36 real minutes on the server's clock since the purse was opened. A device's clock, a slept night or a reload moves nothing            |
| Once                 | The id. The same id is answered as it was the first time; the same id for another thing is `mismatch`                                                                                                         |
| Whether it is served | `PURSE_SERVER_COINS`. Off: refused with `not-open`, nothing written, and the device settles it as it always did                                                                                               |

**Earning on the client** is `earnCoin` in `apps/client/src/state/earn.ts`, and nothing else. In a build that plays on the server's purse it asks, keeps the ask until it is answered, and says `paid`, `waiting` or `refused`. The device pays only when told `not-open`, or in a build with no server purse. The screen never says paid before it is.

**Spending will be the same path turned round** (`spendCoin`, not built): ask, wait, and hand the thing over on `ok: true` and never before. On `short` or any other no: nothing handed over, nothing half begun, one plain line. With no answer: nothing handed over, and the same id is asked again, so a charge whose answer was lost ends as one charge and the thing. What was bought (a vehicle, a ticket, a room) is recorded in the same write, in the purse's own record, so a sale later is of a thing the server knows is owned.

**The list, in the order it is built.** `COIN_PATHS` in `packages/shared/src/coinPaths.ts` is the living copy, held to the client's code by `tools/guards/coinPaths.test.ts`. A live server turns no money switch on while a path is open (`moneySwitches.ts`), whatever its environment says.

| #   | Path                                                                                                                                                                               | Types                                                                           | State  |
| --- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------- | ------ |
| 0   | Chore wages and the day bonus                                                                                                                                                      | paid by the room, or `chore`, `day-bonus`                                       | closed |
| 1   | Shifts, odd jobs, the Roster                                                                                                                                                       | `shift`, `odd-job`, `roster`                                                    | closed |
| 2   | Coin that is passed on: selling things and vehicles, from the server's own record of what is owned and what was paid; paying into the rent jar; Coin to a housemate the game plays | `sell`, `sell-vehicle`; the jar has `jarPay` on the server already; `housemate` | open   |
| 3   | Spending, by size: vehicles and garage; tickets, flights, city travel and kerb fares; hotel stays, bars, counters and meals; hospital and life bills                               | `item` (built), `vehicle`, `fare`, `counter`, `bill`                            | open   |
| 4   | Activity prizes and refunds, story, life events, first visits                                                                                                                      | `activity`, `story`, `event`, `visit`                                           | open   |

**Work.** A shift pays the wage on its card, raised by the rung the server has counted at that place (`STANDING`: 7 percent more after every five shifts, three times), in whole Coins; two a day. An odd job pays its card; four a day. A day on the Roster pays once a day and never for days gone by: in full when the server settled the expected shift that day, docked when it did not, and nothing after two docked days running until the shift is worked. Grades, lateness and any score are not read. A run id pays once. What the server cannot see, and does not pretend to: that the shift was really played, where he stood, the hour, his level or his papers. The two a day is what bounds that.

**What is left, asked before a shift starts** (the coordinator's ruling). `GET /purse/work-left` answers `{ settles, shifts, oddJobs, nextDayInMs }`, by the same count the rules refuse with. On the client: `askPayLeft()` on the work store asks, `useWorkPay('shift' | 'odd')` says `paid` or `practice`, and `payFor(kind, left)` is the plain function under it. Nothing left, or nobody to ask, is `practice`: offered as unpaid, for experience, and marked so before it is pressed. Whether a run is practice is fixed as it starts. The purse's day does not move on with settled work.

**Starting over is a new life** (22 December ruling). The device marks each life when the raccoon starts (`state/thisLife.ts`, sent as `params.life` on every earning), so a life can start with no line; the server gives the mark a number, its own, in the same write as the first thing that life is paid for (`PurseRecord.lives`). No mark is the purse's first life, whose keys are as they always were, so nothing paid before is paid again. A new life opens no more paid work: two shifts, four odd jobs, one Roster day and one day bonus in a day of the purse, however many lives are started in it. The mark goes with the save to another device.

**What a job earns, said before it starts**: `useWorkPay('shift' | 'odd')` answers `'paid'`, `'practice'` or `'score-only'`. Practice teaches half the experience (`WORK.practiceXpPct`), as many times a day as there is pay (`shiftsPerDay`, `oddJobsPerDay`); after that a job runs for the score alone, and the store keeps the best (`best`, by shift id). `useWorkLeft()` answers `{ paid: { shifts, oddJobs } | null, practice: { shifts, oddJobs } }`; `paid` is null while nobody has said. The day is the purse's.

**This does not make levels safe.** Experience, the practice count and the best score are kept on the device, and a changed browser can write any of them. Nothing worth Coin may depend on a level until experience is counted by the server, which comes after the switches.

**Starting over** keeps the purse (`state/startOver.ts`): the server is asked first, then the raccoon is deleted, then the new one is shown the server's balance and shop things. Vehicles, tickets and stays are still kept on the device and go; the words in `den.wipe.body.kept` say so and must change with the step that moves them.

**Which payments are live, and days played.** Both are fields of `PurseView`, so of `GET /purse` and of the room's `purse` message:

- `pays: string[]`: the names of what this server pays now, from `work`, `chores`, `day-bonus`, `days-played`, `gifts` (`selling` joins them with its step). A name that is not there is not paid. No field, no answer or an unknown name means no, and no card names Coin.
- `days?: { played: number; today: boolean }`: real days played in all, and whether today is in it. It never falls, and it is the only count a player sees where there is a server. Absent, never nought, while a signed-in player's old count has not been carried over: show what is shown today, and go on calling `keep_streak_day`. Once it is there the browser stops calling it, so the table's figure is final.
- In the client: `usePays('days-played')`, false until the server has said so, and `useDaysPlayed()`.
- With no server, `pays` is empty and the device counts its own days, as today.

**Who counts a day**: the game server, on its own clock, with the purse (`PurseRecord.played`, rules in `packages/sim/src/purse/played.ts`), guests included. A day is a date in UTC, so no time zone can be moved to make two. It is played when the server has settled a shift, an odd job or a chore the room saw, or when it has been told once a minute for ten minutes that the player is there (`POST /purse/minute`, which carries nothing), in a room or alone.

**Accepted, and known:** a changed browser can say it is there for ten minutes with nobody at it. It cannot hurry a day, and all six prizes together are 1,595 Coin over a hundred real days.

**The count a signed-in player has now** is carried over once, by the server, from his row in `streaks`: the larger of its two numbers. Nothing a device sends is ever used. The server's role cannot read that table, so it needs one read-only function, `days_before`, written in `supabase/pending` and applied by nobody. A day the server counted itself while waiting is added only if it is later than the row's last day. Until that has happened `days` is absent for a signed-in player, and the screen keeps the chip it has today: no lower number is ever shown. Guests start at nought when the server starts counting.

**Mileposts already behind a player when he is carried over** are paid or not by one setting, off until the coordinator says.

**A prize** is `played:<days>`, a once-key of the purse, for ever, under `PURSE_SERVER_COINS`. Rows in the old `streak_milestones` mean the old wallet was paid, and what they mean here waits for an answer on whether any exist.

**One balance on screen.** Every component reads `useBalance()`: the server's figure where a server keeps the purse, this device's where none does. It is brought by the first screen that asks, by every wage and purchase, and by the room's `purse` message; before the first answer it is what the server said last time. `tools/guards/oneBalance.test.ts` fails on a screen that reads the device's figure.

**A day on the Roster** teaches as often as it pays: once in a day of the purse (`WORK.rosterDaysPerDay`).

Keys made from a day's number, and what keeps each apart:

| Key                                                                                            | Whose day                              | After starting over                                                                           |
| ---------------------------------------------------------------------------------------------- | -------------------------------------- | --------------------------------------------------------------------------------------------- |
| `day-bonus:day-N`, asked by a device                                                           | the device's                           | carries the life: `day-bonus:life-2:day-1`                                                    |
| the Roster's run id                                                                            | the device's                           | carries the life's mark                                                                       |
| shift and odd job run ids                                                                      | none: random for each run              | never had the fault                                                                           |
| `chore:<id>:own-day-N`, `day-bonus:own-day-N`                                                  | the purse's own, on the server's clock | cannot come round again                                                                       |
| `rent:<home>:<due>:<today>`                                                                    | the home's, on the server's clock      | cannot come round again                                                                       |
| `ticket-`, `door-` and `buy-<day>-<minute>` ids (`NightSheet`, `DoorSheet`, `ForecourtScreen`) | the device's                           | can repeat at the same day and minute; to become random ids when spending moves to the server |

**Chores and the day bonus** keep their own switches and are paid by the room (`backend-contract.md`, sections 3 and 3b). An hourly ceiling (`PURSE_SERVER.earnPerHourMinor`) stands over everything.

## 9. Guests, visits and offline

- **Everyone has a server purse**, guests included, keyed to an identity the device keeps.
- **Signed in but offline** is read only. The same `intentId` is resent on reconnect.
- **A device purse** exists only in a build with no server address at all: labelled, never able to send coins, earn shared rewards or appear on anything shared.
- **A visit**: a client that joins a flat with neither a token nor a guest key gets 320 Coin of pocket money for that connection, as before. It is never stored, it can be given only to another visit, and `purseIntent` answers `null` for it. It exists so an old client still works; the mirror should always send a guest key.

## 10. The one-time claim of an old save

`purseClaimLocal` carries what the browser held: its balance and what it owned. Once per player.

- **Balance**: the lesser of what is stated and the cap replaces the starting balance. The cap is `PURSE_SERVER.claimCapMinor`, a number of its own (2,260.01 Coin): it was three days of honest earning on the tables of 22 December and does not follow a wage raise. `claimCap.test.ts` reports how far the tables have moved from it. The ledger line records the stated and the granted figure.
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

Both ways of moving Coin, `coinSend` and `gift`, are refused with `unavailable` unless the server has `PURSE_SEND_COIN=1`. Both carry a `requestId` made once per press (a `gift` with none is refused with `unavailable`: a retry of it would be a second gift). The same id again, in this room or a later one, is answered as it was the first time, to the presser alone, and moves nothing; for a different amount or gift it is `failed`. What must hold before the switch goes on is `apps/server/src/rooms/twoGuests.test.ts`.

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
