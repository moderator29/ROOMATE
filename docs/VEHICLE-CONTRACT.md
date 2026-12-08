# BUYING A VEHICLE: the contract between lane W and lane F

> Proposed by lane F on 2026-12-08, after the founder asked to be able to
> **buy vehicles — cars and bikes, several kinds, small ones cheap and big
> ones dear, and affordable according to what you have.**
>
> Lane W owns the catalogue, the prices, the ownership rules and the dealer
> as a real place on Market Row. **Lane F owns the screen.** This says where
> the line between them is, in the same shape as
> `docs/INTERACTION-CONTRACT.md`, which worked.
>
> **Status: proposed, awaiting lane W.** Neither half gets built until it is
> agreed.

---

## 1. What is already there, and is not being replaced

A purchase path exists and works: `packages/sim/src/items/purchase.ts`
takes `buyItem(holdings, itemId, at, count, unitPriceMinor)`, debits first
and acquires second so a refusal cannot leave a line behind, and already
carries written refusals in `PURCHASE_REFUSAL` — *"Not enough coins in the
jar."*, *"Nobody sells that."*

Its own comment states the rule this contract inherits word for word:

> **It is worked out from venue data on the server and never read off a
> client message.** A client that can name the price it pays is a client
> that buys a sofa for one coin.

So a vehicle is **a thing you buy through the path that already exists**,
with ownership and a place to keep it added on lane W's side. The screen is
new; the economy is not.

## 2. The seam

```
  lane W                                    │  lane F
  ────────────────────────────────────────  │  ─────────────────────────
  the catalogue and what each one is        │  the forecourt screen
  the price, resolved from its own data     │  how a price is shown
  whether this player can afford it         │  how "cannot" is said
  whether they already own one              │  the inspect, the confirm
  where it is kept, and the dealer's hours  │  the wait, the receipt
  the debit, the ownership, the ledger      │  the owned list
                                            │
            useForecourt(dealerId) ────────►│
            ◄────────  buyVehicle(vehicleId)
```

One call out, one read in. **The intent carries an id and nothing else.**

## 3. The data the screen needs

```ts
/** One vehicle on the forecourt, as the screen reads it. */
export interface VehicleOffer {
  readonly id: string;
  readonly name: string;
  /** What it is. Drives the icon, the grouping and the sort. */
  readonly kind: 'bike' | 'car' | 'van';
  /** Small, middling or large — the founder's "small price, big price". */
  readonly size: 'small' | 'medium' | 'large';
  /** One short line in the game's voice. Twelve words or fewer. */
  readonly line: string;
  /** Minor units, resolved by lane W. Shown; never sent back. */
  readonly priceMinor: number;
  /**
   * Whether this player can buy it right now, decided on lane W's side.
   * The screen never compares a price with a balance.
   */
  readonly state: OfferState;
  /** Two or three facts worth comparing: seats, speed, upkeep a week. */
  readonly facts: readonly { readonly label: string; readonly value: string }[];
}

export type OfferState =
  | { readonly kind: 'ready' }
  /** Short, and by how much, written by lane W: "Short by 120 Coin." */
  | { readonly kind: 'short'; readonly line: string; readonly shortByMinor: number }
  /** Already in the player's name. The screen says so and offers nothing. */
  | { readonly kind: 'owned'; readonly line: string }
  /** The dealer is shut, or it is spoken for. Always with a line. */
  | { readonly kind: 'unavailable'; readonly line: string };
```

And the forecourt itself:

```ts
export interface Forecourt {
  readonly dealerName: string;
  /** Open now, with the hours written out when it is not. */
  readonly open: boolean;
  readonly closedLine: string | null;
  readonly offers: readonly VehicleOffer[];
  /** What this player already owns, so the screen can show it first. */
  readonly owned: readonly OwnedVehicle[];
}
```

## 4. The four rules that are not negotiable

1. **The price is resolved on lane W's side from the catalogue, and never
   travels on a client message.** `buyVehicle(vehicleId)` is the whole
   intent. If a price field ever seems necessary on the wire, the lookup is
   in the wrong place — `purchase.ts` says so already.
2. **A player who cannot afford something gets a reason, not a dead greyed
   button.** `short` carries a written line and the gap, so the screen can
   say *"Short by 120 Coin"* and offer the way to earn it — the Work app is
   one tap away on the phone. A disabled control with no explanation is the
   thing the founder has objected to twice.
3. **Nothing is owned because an animation finished.** The screen shows the
   wait, and the receipt is drawn from the result lane W returns.
   `docs/DIRECTIVE.md` §16: never rely on a frontend animation as proof
   that a transaction happened.
4. **Every price shown is the price the wallet loses.** `purchase.ts`
   already honours a venue's multiplier for this reason; the forecourt
   must send the price it will actually charge, not a list price.

## 5. The flow the screen draws

> browse → inspect → confirm → pay → receipt → it is yours → it is there

- **Browse.** Grouped by kind, sorted so what the player can afford comes
  first: the founder's "affordable according to how much money he has" is a
  sort and a state, not a filter that hides the rest. A player should see
  the big car they cannot buy yet — that is the point of wanting it.
- **Inspect.** Name, line, two or three facts, the price, and the state's
  line where there is one.
- **Confirm.** An irreversible spend gets a confirmation, as the brief
  requires: what it is, what it costs, what is left afterwards.
- **Pay.** A real wait with a real loading state, then the result.
- **Receipt.** What was bought, what it cost, what the balance is now, and
  where the vehicle has gone — which is lane W's answer, not the screen's
  guess.
- **Failure.** A friendly line and a retry. Never a silent nothing.

## 6. What lane F is asking lane W to confirm

1. The two shapes in §3, or a counter-proposal.
2. That `buyVehicle(vehicleId)` is the whole intent, and that affordability,
   ownership and the dealer's hours are decided on your side and arrive as
   `state` with a written line.
3. Whether a vehicle goes through `buyItem` as a `Buyable` with an
   ownership record beside it, or gets its own call — the screen does not
   care which, but the refusal vocabulary should stay the one
   `PURCHASE_REFUSAL` already uses, in the same voice.
4. Where a bought vehicle is kept, so the receipt can name it truthfully:
   the kerb outside Number 14, the dealer until collected, somewhere else.
5. Whether bikes and cars share one dealer on Market Row or two, because
   that decides whether the screen has one forecourt or a chooser above it.

## 7. What lane F will build once it is agreed

A forecourt screen on the existing `Screen` shell, reachable from the
dealer's counter in the world (lane W's door) **and** from the phone, where
it belongs in the Out group beside Shop — one tile, added only when the
screen behind it is real, per the founder's rule. Landscape first, 44px
targets, loading, empty, error and retry states, and a walk-through spec
that buys one bike and one car and proves the balance moved.
