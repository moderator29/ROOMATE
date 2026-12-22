# Backend contract: holds and the purse

From lane `backend` (branch `t22-backend`), 22 December 2026. For `motion` (holds), `commerce` (purse) and anyone who draws another player. The schemas are the truth: `packages/shared/src/holds.ts` and `packages/shared/src/purse.ts`. This page is the readable version. Ask the lead before changing either file.

Status words used below. **Built**: in the branch with tests. **Shape fixed**: the wire shape will not change, the server side is being built now. **Next**: agreed, not started.

---

## 1. Holding a shared thing (built)

A seat, a bed, a cooker or a till is held by one player at a time. The client asks; the server decides; everybody reads the answer from the room state.

### What the client sends

| Message | Payload | When |
|---|---|---|
| `claim` | `{ requestId, objectId, verb, seat? }` | The player picks the action. Again on arrival. Again every 15 s while still using it. |
| `release` | `{ objectId? }` | The action ends or is interrupted. With no `objectId`, everything this player holds. |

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
{ objectId, seat, by /* session id */, verb, phase }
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

| Player | Header on every purse request |
|---|---|
| Signed in | `Authorization: Bearer <Supabase access token>` |
| Guest | `Authorization: Guest <playerId>.<secret>` from `POST /purse/guest`, kept in this browser |

A guest's purse belongs to that browser. Signing up later moves it into the account once (`POST /purse/link`, next).

### Routes (on the game server, same origin rules as `/rooms`)

| Route | Body | Answer |
|---|---|---|
| `POST /purse/guest` | none | `{ playerId, secret }`. Rate limited per address. |
| `GET /purse` | none | `PurseView` |
| `POST /purse/intents` | `PurseIntent` | `PurseAnswer` |
| `POST /purse/claim-local` | `{ intentId, statedMinor }` | `PurseAnswer`. Once per player, see below. |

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

PurseRefusal = 'unknown' | 'invalid' | 'short' | 'owned' | 'done-already' | 'limit' | 'claimed'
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

Existing players have a balance in this browser. `POST /purse/claim-local` with what the browser holds (`statedMinor`) sets the server purse to `min(statedMinor, cap)`, once per player, as a `claim-local` entry that records both the stated and the granted figure. The cap and the reason are in `docs/DECISIONS.md` (22 December, "One purse"). A second claim answers `claimed`. After it, the browser's number is a cache and nothing more.

### Not yet

- The flat's pocket money in the room (`PlayerState.coinsMinor`, gifts, tickets, counters) still lives in room memory. It moves onto the purse next, and then `coinsMinor` in room state is the purse balance.
- `POST /purse/link` (guest into account), the Postgres store and its migration.
- The Supabase `wallets` table, `buy_item` and `send_coin` use a different scale (whole Coin). They are retired by the purse migration; until then nothing new should call them.
