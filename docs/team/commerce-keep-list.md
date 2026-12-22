# Commerce keep-list (22 December 2026)

From lane `commerce`, for the auditor's batch removal of exports with no user outside tests
(`tools/guards/exports.allow.json` on `d21-slop`). A name is kept only where I name the screen or rule
that will call it inside this transformation. Everything else in my area can go.

## Keep: a consumer is named

| Export                                            | File                                  | Consumer, and when                                                                         |
| ------------------------------------------------- | ------------------------------------- | ------------------------------------------------------------------------------------------ |
| `historyOfKind`, `historyWith`                    | `packages/sim/src/economy/wallet.ts`  | The Trail on the kit: its In, Out and per-person views (step 6)                            |
| `spendByKind`                                     | `packages/sim/src/economy/history.ts` | The wallet screen's "where it went" line (step 6)                                          |
| `totalThings`, `spentOnOwned`, `newestOwnedFirst` | `packages/sim/src/items/owned.ts`     | The bag on the kit: count, what was paid, newest first (step 6)                            |
| `netWorth`                                        | `packages/sim/src/economy/banking.ts` | The progress screen (step 8)                                                               |
| `keepDay`                                         | `packages/sim/src/streak/daily.ts`    | The streak rule the server runs; the streak screen reads its answer (step 8, with backend) |
| `oddsOf`                                          | `packages/sim/src/spin/draw.ts`       | "The odds" on the spin screen, shown from the same table the server deals from (step 3)    |

## Remove: nothing in this transformation will call it

| Export                                                  | File                                      | Why it can go                                                                           |
| ------------------------------------------------------- | ----------------------------------------- | --------------------------------------------------------------------------------------- |
| `isWorn`                                                | `packages/content/src/buyables.ts`        | `slotFor(id) !== undefined` is used everywhere instead                                  |
| `isWearable`, `slotSummary`                             | `packages/content/src/wearables.ts`       | The shop's seven wearables are read through `buyable`; the wardrobe prints its own line |
| `WORN_CATEGORIES`, `bandOf`                             | `packages/content/src/catalogue/types.ts` | Shelves are `shopShelves()`; nothing sorts by price band                                |
| `GROCERY`, `WARDROBE` as exports                        | `packages/content/src/catalogue/`         | Only `CATALOGUE` is read; keep the arrays, drop the exports                             |
| `venueStocks`                                           | `packages/content/src/city/venues.ts`     | `venueStock` and `hasStock` cover it; move the tests onto those                         |
| `MARKET_REFUSAL`                                        | `packages/content/src/city/market.ts`     | Refusals are the till's (`TILL_REFUSAL`) and the venue's (`VENUE_REFUSAL`)              |
| `WEEK_MONEY`                                            | `packages/content/src/economy.ts`         | No screen or rule reads it                                                              |
| `expireRequest`, `openSavings`, `ordersDue`, `payOrder` | `packages/sim/src/economy/banking.ts`     | Standing orders and expiring requests have no screen planned                            |
| `shareOf`, `sharesAddUp`, `splitByWeight`, `splitEven`  | `packages/sim/src/economy/split.ts`       | Bill splitting has no screen planned; the whole file can go with its test               |
| `newStreak`                                             | `packages/sim/src/profile/progress.ts`    | The one streak is `daily.ts`                                                            |

## Not mine to rule on

`legalSpots` (placement, the place screen), `buyCatSupplies` (pets; it should move onto the purse if kept),
`buyTailwayTicket` (transit), the brand and mall layout tables (world), `outfitAtMinute` (work rota).

## Mine, added this transformation, all used

`buyOnce`, `reviewPurchase`, `ownedOnce`, `isIntentId` (till); `priceOf`, `scaledPriceMinor`, `priceAt`,
`sellerMultiplier`, `hasStock` (price); `outfitOfWorn` (wardrobe); `hasArt`, `onSale`,
`sellableWithoutArt`, `WORN_MODELS`, `FOOD_MODELS`, `shopShelves`, `hasOwnObject`, `quoteAtVenue`, `TILL`.
`sellerMultiplier` is called only by `priceAt` today; unexport it if nothing else needs it by the merge.
