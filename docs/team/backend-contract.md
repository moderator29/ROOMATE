# Backend contract: holds and the purse

From lane `backend` (branch `t22-backend`), 22 December 2026. For `motion` (holds), `commerce` (purse) and anyone who draws another player. The schemas are the truth: `packages/shared/src/holds.ts` and `packages/shared/src/purse.ts`. This page is the readable version. Ask the lead before changing either file.

Status words used below. **Built**: in the branch with tests. **Shape fixed**: the wire shape will not change, the server side is being built now. **Next**: agreed, not started.

---

## 1. Holding a shared thing (built)

A seat, a bed, a cooker or a till is held by one player at a time. The client asks; the server decides; everybody reads the answer from the room state.

### What the client sends

| Message   | Payload                                | When                                                                                  |
| --------- | -------------------------------------- | ------------------------------------------------------------------------------------- |
| `claim`   | `{ requestId, objectId, verb, seat? }` | The player picks the action. Again on arrival. Again every 15 s while still using it. |
| `release` | `{ objectId? }`                        | The action ends or is interrupted. With no `objectId`, everything this player holds.  |

- `verb` is any interaction verb (`sit`, `nap`, `sleep`, `cook`, `use` and the rest of `INTERACT_VERBS`).
- `seat` is read only in a shared place (street, shop), where the server does not hold the furniture's data. In a flat the server picks the seat.
- Never send `by`, a position or a capacity. Unknown fields make the whole message invalid.

### What comes back

To the asker only, `claimResult`:

```ts
{ ok: true,  requestId, objectId, seat, phase: 'approach' | 'settled' }
{ ok: false, requestId, objectId, code: 'unknown' | 'not-that' | 'taken' | 'too-far' | 'too-soon', by? }
```

To everybody, in room state, `state.holds` (a map keyed by slot: `chair-1`, or `sofa#0` and `sofa#1` for a shared thing):

```ts
{
  (objectId, seat, by /* session id */, verb, phase);
}
```

To the holder only, when the server lets go for them, `holdEnded`: `{ objectId, seat, why: 'walked-away' | 'not-renewed' | 'never-arrived' | 'dropped' }`.

### The life of a hold

1. **Pick.** Send `claim`. Standing at the thing: `settled` at once. Further off (up to 14 m): `approach`, and the thing is yours for 10 s while you walk. Asking again does not extend those 10 s.
2. **Arrive.** Send `claim` again for the same object. Within 1.9 m of its standing point or its centre it becomes `settled`.
3. **Keep.** Send `claim` again every 15 s (`HOLDS.renewSeconds`). A settled hold lasts 45 s without one. This is how a client that crashed out of its action lets go.
4. **Leave.** Send `release`.

The server also lets go when the holder leaves the room, when they walk more than 3.2 m from the thing, and 15 s after their connection drops. A player who reconnects inside those 15 s still has the seat. All numbers are `HOLDS` in `packages/content/src/net/multiplayer.ts`.

### Rules the action system can rely on

- One hold per player. A granted claim for a second thing releases the first; a refused one keeps it.
- Which seat is free is `reservations.ts` in `packages/sim`, the same rule the flatmates use. A sofa takes two sitters or one sleeper. Nobody sits on a sleeper and nobody naps on a sitter. The sitter may lie down on their own sofa.
- Draw another player's sit or lie from `state.holds`: `by` is the session, `objectId` and `seat` go into `restFrameFor(object, verb's anim, seat)` from `bodies`. `approach` means they are walking to it: do not seat them yet.
- A refused claim must not start the action. `taken` carries `by` so the prompt can say who.
- A hold does not cost the purse and does not prove the action happened. It only says who has the thing.

### Not yet

- The client side: nothing in `apps/client` sends `claim` yet. `motion` owns that call; say if the shape is wrong for the action system before building on it.
- Shared places check one holder per named seat but cannot check distance or seat count, because the server does not hold a place's furniture. Needs a per-place object list from `world`.
- Doors are not held. `bodies` ties a leaf to where bodies are, and positions are already shared, so two clients agree without a message.

---

## 2. The purse (shape fixed, server being built)

One purse per player, owned by the server, in the game's own scale: minor units, 100 to a Coin (`COIN_MINOR`). Every change is a ledger entry the server decided. The client never sends an amount.

### Who the player is

| Player    | Header on every purse request                                                             |
| --------- | ----------------------------------------------------------------------------------------- |
| Signed in | `Authorization: Bearer <Supabase access token>`                                           |
| Guest     | `Authorization: Guest <playerId>.<secret>` from `POST /purse/guest`, kept in this browser |

A guest's purse belongs to that browser. Signing up later moves it into the account once (`POST /purse/link`, next).

### Routes (on the game server, same origin rules as `/rooms`)

| Route                     | Body                        | Answer                                            |
| ------------------------- | --------------------------- | ------------------------------------------------- |
| `POST /purse/guest`       | none                        | `{ playerId, secret }`. Rate limited per address. |
| `GET /purse`              | none                        | `PurseView`                                       |
| `POST /purse/intents`     | `PurseIntent`               | `PurseAnswer`                                     |
| `POST /purse/claim-local` | `{ intentId, statedMinor }` | `PurseAnswer`. Once per player, see below.        |

```ts
// What the client sends. No amount, ever.
PurseIntent = {
  intentId: string,             // one per press; a repeat returns the first answer
  kind: 'spend' | 'earn',
  what: {
    type: string,               // 'item', 'vehicle', 'chore', 'day-bonus', ... one per rule
    id: string,                 // the thing: an item id, a chore id, 'day-12'
    count?: number,             // 1 to 99, default 1
    params?: Record<string, string | number | boolean>,  // what the rule needs: a venue, a route
  },
}

PurseView = {
  playerId: string,
  balanceMinor: number,
  owned: Record<string, number>,   // item id to how many
  entries: PurseEntry[],           // newest first, up to 50
  claimedLocal: boolean,           // whether the one-time claim has been used
}

PurseEntry = {
  intentId: string,
  kind: 'open' | 'spend' | 'earn' | 'claim-local' | 'transfer-in' | 'transfer-out',
  type: string, id: string, count: number,
  amountMinor: number,             // signed: negative is money out
  balanceMinor: number,            // after this entry
  label: string,                   // the rule's own words for the Trail
  at: string,                      // ISO time
}

PurseAnswer =
  | { ok: true,  replayed: boolean, entry: PurseEntry, balanceMinor: number, owned: Record<string, number> }
  | { ok: false, code: PurseRefusal, balanceMinor: number, shortByMinor?: number }

PurseRefusal = 'unknown' | 'invalid' | 'short' | 'owned' | 'done-already' | 'limit' | 'claimed' | 'mismatch'
```

HTTP status: 200 for every decided answer, including a refusal. 401 with no valid identity. 429 too many requests. 503 the store did not answer; nothing was written, retry with the same `intentId`.

### Rules for the client mirror (commerce)

- **Show success only on `ok: true`.** Draw the balance from `balanceMinor` in the answer. Do not add or subtract locally.
- **One `intentId` per press**, made before the request and reused on every retry of that press. A double tap, a timeout and a retry all end as one entry. `replayed: true` means the server had already done it.
- **Offline: browse, do not spend or earn.** If the request cannot be sent, the button shows the failure and a retry. No queue of offline spends.
- `profile.coinsMinor` becomes a cache of the last `balanceMinor`. `addCoins` stops being the way money moves.

### Where the amount comes from (the split with commerce)

The server looks the amount up through a rule for `what.type`. A rule is a pure function in `packages/sim/src/purse/` that commerce owns:

```ts
type PurseRule = (ask: PurseAsk, view: PurseSight) => PurseQuote;

PurseAsk   = { type, id, count, params, dayKey /* the server's date, YYYY-MM-DD */ }
PurseSight = { balanceMinor, owned }
PurseQuote =
  | { ok: true, amountMinor /* positive */, label, grants?: Record<string, number>, onceKey?: string }
  | { ok: false, code: 'unknown' | 'invalid' | 'owned' }
```

- `grants` is what a spend buys: item id to count. The server adds it to `owned` in the same write as the ledger entry, so paying and owning cannot come apart.
- `onceKey` makes an earn payable once: `day-bonus:day-12`, `streak:2026-12-22`. A second ask with the same key answers `done-already`.
- The server adds what a rule cannot: the balance check (`short`), idempotency, the once-key, and an hourly ceiling on total earnings per player (`limit`).
- A type with no rule answers `unknown`. Backend ships starter rules for `item` (the `buyables` catalogue), `chore` and `day-bonus` so the path works end to end; commerce replaces and extends them.

**What the server cannot know.** The world runs on the player's device, so the server cannot see that a chore was really done. It decides how much a chore pays and how often earning is believable; it does not witness the chore. That is stated in `docs/team/backend-audit.md` and closes only when chores run on the server.

### The one-time claim of a local balance

Existing players have a balance in this browser. `POST /purse/claim-local` with what the browser holds (`statedMinor`) replaces the purse's starting balance with `min(statedMinor, cap)`, once per player, as a `claim-local` entry that records both the stated and the granted figure. Anything already earned or spent on the server is kept. Call it before the first spend, on the first run after the update. The cap and the reason are in `docs/DECISIONS.md` (22 December, "One purse"). A second claim answers `claimed`. After it, the browser's number is a cache and nothing more.

### Commerce's eight asks (`docs/team/commerce-backend-seam.md`): what is taken, in order

| #   | Ask                                                   | Answer                                                                                                                                                                                                                                                                                              |
| --- | ----------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | One scale                                             | **Built.** The purse is in the game's minor units. `apps/client/src/lib/coin.ts` can go once no screen reads the database wallet; that deletion is commerce's.                                                                                                                                      |
| 2   | One catalogue                                         | **Built.** Prices come from `packages/content` through a rule on the server. No price table in the database.                                                                                                                                                                                        |
| 3   | A buy intent with a re-sendable answer                | **Built**, as the general `PurseIntent` above. Your `buyIntent { intentId, itemId, count, venueId }` is `{ intentId, kind: 'spend', what: { type: 'item', id: itemId, count, params: { venueId } } }`. Same id again: the first entry, `replayed: true`. Same id for a different thing: `mismatch`. |
| 4   | A unique key on the intent id per player              | **Built** for the file store (the id is looked up in the kept entries, 500 deep). The Postgres store adds a unique index, which holds for ever. Next.                                                                                                                                               |
| 8   | One-time capped claim of a local save                 | **Built** for the balance (`POST /purse/claim-local`, cap 5,000 Coin). Owned items in the claim: next, with ask 5, once the server stores your `Till`.                                                                                                                                              |
| 5   | Purse, ledger and inventory pushed to their owner     | **Second.** `GET /purse` is there now (balance, owned counts, newest 50 entries). Next: paging for the history screen, owned lines with their place, and the balance mirrored in room state so a change shows without a request.                                                                    |
| 6   | Wear and take off as intents, outfit on `PlayerState` | **Third.** Shape fixed here so you can build: `POST /purse/wear { intentId, itemId }` and `POST /purse/take-off { intentId, slot }`, answer `{ ok, worn: Record<slot, itemId> }` or `{ ok: false, code: 'not-owned'                                                                                 | 'not-worn-there' | 'unknown' }`; `PlayerState.worn` is a list of at most one item id per slot, written only by the server. |
| 7   | Earning settled on the server                         | **Chore wage and day bonus are built** as starter rules (`chore`, `day-bonus`) with a once-key and an hourly ceiling. Streak milestones and the spin: fourth, with the spin moving to the server whole.                                                                                             |

**Calling `buyOnce`.** The `item` rule today reads the catalogue price directly. When `t22-commerce` is merged into the base, the server calls `reviewPurchase` and `buyOnce` for `item` and stores your `Till` (wallet lines, inventory with places, receipts) as the player's holdings, so the receipt you designed is what comes back in `entry`. Until then the answer carries `PurseEntry`. Tell backend before the receipt shape changes; backend will not edit `till.ts`.

**Guest and offline, as the lead decided (22 December).** Everyone, guests included, has a server purse keyed to an identity the device keeps. Signed in but offline is read only; the same `intentId` is resent on reconnect. A device purse exists only in a build with no server address at all: labelled, never able to send coins, earn shared rewards or appear on anything shared.

**One fact that decides whether that works.** `apps/client/public/server.json` ships with an empty `url`, so the client finds the game server only if `VITE_SERVER_URL` is set in the build. Nothing in the repository says it is, and this lane may not look at the deploy. If the live build has no server address, every player is in the "no server at all" case and the device purse is the only purse. Somebody with the dashboard must confirm the address before the client mirror ships.

### Not yet

- The flat's pocket money in the room (`PlayerState.coinsMinor`, gifts, tickets, counters) still lives in room memory. It moves onto the purse next, and then `coinsMinor` in room state is the purse balance.
- `POST /purse/link` (guest into account), the Postgres store and its migration.
- The Supabase `wallets` table, `buy_item` and `send_coin` use a different scale (whole Coin). They are retired by the purse migration; until then nothing new should call them.
