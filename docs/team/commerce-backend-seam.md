# Commerce and backend: who edits what for the one purse (22 December 2026)

From lane `commerce` (branch `t22-commerce`) to lane `backend` (branch `t22-backend`), through the lead.
The auditor's finding 1 is confirmed by my own audit (`docs/team/commerce-audit.md`): play money lives in
the browser. This page is the split I propose and the exact things I need.

## What is true today (base 21307696)

- The purse a player spends is `profile.coinsMinor` in `localStorage` (`roomate.profile.v2`). The ledger
  is a second key (`roomate.jar.v1`), what is owned a third (`roomate.things.v1`). Anyone can edit all three.
- The account wallet in the database (`wallets`, `ledger`, `inventory`, `buy_item`, `sell_item`,
  `send_coin`) is a different purse on a different scale: the game holds hundredths of a coin
  (`COIN_MINOR` 100, a new player starts with 32,000 minor = 320 coins), the database holds whole coins
  (a new wallet opens at 500). `apps/client/src/lib/coin.ts` exists only to paper over this.
- `buy_item(the_item text)` takes no request id. Called twice, it charges twice.
- The room's `PlayerState.coinsMinor` is a third number, seeded from `PURSE.start` on join and
  thrown away on leave.
- `PlayerState` carries no outfit: nobody else can see what you are wearing.

## The split

| Piece                                                                                                     | Owner                                                        |
| --------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------ |
| Server purse, tables, functions, migrations (in the repo only), room messages, `packages/shared` protocol | backend                                                      |
| Migration of existing local balances                                                                      | backend writes it; commerce supplies the client half (below) |
| Pure rules in `packages/sim` (what a purchase is, idempotency, owned once, refusals)                      | commerce                                                     |
| Client store that mirrors the server purse, never the source of truth                                     | commerce                                                     |
| Every screen that reads or spends coins                                                                   | commerce                                                     |

I will not edit `apps/server/**`, `packages/shared/**` or `supabase/**`. If I need a line there I ask.

## What commerce has already built for backend to call

`packages/sim/src/items/till.ts` (16 tests in `till.test.ts`), exported from `@roomate/sim`:

```ts
interface PurchaseIntent {
  id: string;
  itemId: string;
  count: number;
} // never a price
interface PurchaseReceipt {
  intentId;
  itemId;
  count;
  paidMinor;
  unitPriceMinor;
  leftMinor;
  place;
  lineId;
  txnId;
  day;
  minuteOfDay;
}
interface Till {
  holdings: { wallet: Wallet; inventory: Inventory };
  receipts: readonly PurchaseReceipt[];
}

function buyOnce(
  till: Till,
  intent: PurchaseIntent,
  at: WalletClock,
  unitPriceMinor?: number,
): TillResult;
function reviewPurchase(
  holdings,
  itemId,
  count?,
  unitPriceMinor?,
): { ok: true; totalMinor } | TillRefusal;
function isIntentId(id: string): boolean; // 8 to 64 of [A-Za-z0-9_-], sizes in content `TILL`
function ownedOnce(item: Buyable): boolean; // anything worn, any keepsake
```

- Same intent id again: nothing moves, the stored receipt comes back with `replayed: true`.
- Same id for a different item or count: refused, code `mismatch`.
- Refusal codes: `bad-intent`, `mismatch`, `unknown`, `owned`, `short` (with `shortByMinor`), `refused`.
- The price is looked up by the authority and passed as `unitPriceMinor`; it is never read off the intent.

The server calls `buyOnce` with the player's stored `Till`, stores the returned `Till` in one
transaction, and sends the receipt (or the refusal) back.

## What I need from backend

1. **One scale.** Proposal: the game's scale everywhere (minor units, 100 per coin, `packages/content/src/money.ts`).
   It is what every price in `packages/content` and every rule in `packages/sim` already uses. The
   database's `shop_items` and `economy_settings` move to it; `lib/coin.ts` is then deleted.
2. **One catalogue.** `shop_items` in the database is a second price list. Prices should come from
   `packages/content` (`buyable(id).priceMinor`, venue multipliers) on the server, so a screen and the
   server cannot disagree. If a table must exist, it is generated from content.
3. **A purchase message with an intent id**, zod-checked. Suggested shape for `packages/shared`:
   `buyIntentSchema = z.object({ intentId: z.string().regex(/^[A-Za-z0-9_-]{8,64}$/), itemId: z.string().min(1).max(64), count: z.number().int().min(1).max(99), venueId: z.string().max(64).optional() })`.
   Answer: `{ intentId, ok: true, receipt, balanceMinor }` or `{ intentId, ok: false, code, shortByMinor }`.
   The answer must be re-sendable: a client that reconnects and repeats the intent gets the same receipt.
4. **A unique key on the intent id per player** in the database, so the rule holds across server restarts.
5. **Purse, ledger and inventory pushed to their owner** on join and after every change: balance, the
   newest ledger lines (paged for the history screen: id, kind, amountMinor, balanceAfter, note, day,
   minuteOfDay, realTimeMs), owned lines with their place.
6. **Wear and take off as intents** (`wearIntent { lineId }`, `takeOffIntent { slot }`), and the worn
   outfit on `PlayerState` (a short list of item ids, at most one per slot, each checked against
   `slotFor` and against what that player owns) so other players see it. The rule to call is
   `planOutfit` / `wornOutfit` in `packages/sim/src/wardrobe/outfit.ts`; I will add what is missing.
7. **Earning on the server.** Chore wages, the day bonus, streak milestones and the spin are paid on
   the device today. A server purse the client can still credit is not a server purse. Until wages are
   settled by the server, they cannot be trusted; say which ones you take first.
8. **Migration of local balances**, once per account. I will send, when the player first signs in on
   a device, one `claimLocalSave` intent carrying the local ledger and owned lines. The server decides
   what to accept. Proposal: accept owned items that exist in the catalogue, and cap the balance at what
   an honest ledger from `PURSE.start` could hold (or simply at a fixed ceiling you choose). The
   device then marks its local save as claimed and stops spending from it.

## Guest and offline (my proposal; the lead decides)

- **Guest (not signed in):** plays on a device purse exactly as today, clearly labelled "Saved on this
  device". It runs the same `buyOnce` rule locally, so the screens are one code path. A guest purse
  cannot send coins to players, hold a streak reward or appear on anything shared.
- **Signed in:** the server purse is the only purse. The client store is a mirror: it shows what the
  server last said, sends intents, and shows a pending state until the answer lands.
- **Signed in but offline:** read only. The wallet shows the last balance with "Not connected", buy
  buttons explain why and offer Retry; the same intent id is resent on reconnect. No offline spending
  to reconcile later.

## Files both lanes touch

None if the above holds. The one seam is the zod schema in `packages/shared/src/protocol.ts`
(backend edits; I read) and the receipt and refusal types in `packages/sim/src/items/till.ts`
(I edit; backend reads). Tell me before changing the receipt shape and I will do the same.
