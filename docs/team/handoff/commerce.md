# Commerce lane hand-off (t22-commerce, 22 December 2026)

The lane was wound down part way through its list. Nothing here is lost: what is finished is on the branch, what is not is described below, and two pieces wait as patches in `docs/team/patches/`.

Merged in, at this point: the integration branch at `ff6dd6d0f`.

## Done

- **Hidden sending.** `VITE_SEND_COIN` off hides every way to move Coin to somebody, the four gifts with it. One function answers: `canSendCoin` in `state/sendCoin.ts`. A test walks the client and fails on any way round it. The server's own switch is `PURSE_SEND_COIN`.
- **Thin shelves fold** (`SHELF_FOLDS_UNDER`, 4).
- **He is fed when he pays at a counter.** One path, and only one: `feed()` in `state/feed.ts`, registered once by `game/localGame.ts` (`eatsInFlat`) and called from `state/counterOrder.ts` and the night bar.
- **Tills and lost answers.** `net/tills.ts` sends an order to the room only where the room has a purse. An order or a gift whose answer was lost is asked again under its own id, so it is charged once. `state/giftPress.ts` holds one `requestId` a press.
- **The shop.** A counter, a keeper, real shelves, a belly bar. Pictures at six sizes and a strip of a tap, a sale and a no: `docs/screens/t22-commerce/after/shop-*.jpg`.
- **`world/mall/ShopSheet.tsx`** is a set piece only (a film set and the mall harness use it). Its live till could not be reached and was removed.
- **Browser specs on the new counter:** `owning`, `first-journey` (three errands), `laneJ-flows`, and a fourth nobody had listed, `laneb-shots`.

## Does the shop work today

Yes, end to end, for one player on his own device. He opens it, taps a thing on to the counter, buys it, is charged once, sees the purse count down and finds the thing in his bag or places it in the flat. Two taps at once charge once; a refusal moves nothing and says why; a sale back returns Coin. Every one of those was driven in a browser on this branch except the double tap and the reload, last driven before the latest merges. There is one feeding path. Nothing is sold without a picture (`hasArt`). Known and not a broken sale: `laneb-shots` ran out of its two minutes and has not been run since its old ids were corrected, and buying against a real server has never been run.

## The pill patch

`docs/team/patches/commerce-order-pill.patch`, one commit, cut on `3b3db7284`, applies clean on `40b6a2d44` (`git am`). It is NOT on this branch's own code.

- One element placed itself and took a control's `position: relative`; the later sheet won. `world/venue/PromptPill.tsx` is a wrapper that places and a control inside, used by all nine such pills.
- A second fault found by its test: outside the flat, `data-stick` was never set, so nothing mirrored for a stick on the right. `StickFlag` now goes with the joystick in `FlatGame.tsx`.
- The same clash is in `ui/RadialMenu.module.css` and the pause key in `screens/FlatScreen.module.css`; `d21-upright` mends both. Also in the dev-only `dev/assets/gallery.module.css`.

| Browser check (`tests/e2e/order-pill.spec.ts`)                                 | Result                               |
| ------------------------------------------------------------------------------ | ------------------------------------ |
| 390x844, 360x740, 844x390, stick on the left, as loaded and after a late sheet | passed                               |
| The same, stick on the right                                                   | passed                               |
| Walks up to the counter, taps, orders, pays, is fed                            | passed, before `StickFlag` was added |
| The same test against the old code, to see it fail                             | not run                              |

## A correction

An earlier report said the food court had been tested live. It had not: the tests drove the store, not a room. Online at the food court the shared-place room ignored the order and the till waited for ever. `net/tills.ts` fixed that. It has still not been run against a real server.

## The shop's score: 8 by this lane's own eye, not yet the coordinator's

Lowest line: motion. The goods lift, land and fly, and the purse counts, but he only turns and uses his idle and `stand-use` clips. He has no reaching or ringing-up clip.

Small faults left: a two-line name ("Suspicious cheese") is tight in its ticket at 1440; `laundry-basket` and `house-plant` are the old faceted models until the 308 goods come.

## Not done, in order

1. **The pill patch** (above) goes to the base.
2. **The Jar.** Not started; `screens/JarScreen.tsx` is still the dark one. Wanted: daylight ground, kit `Coin` and `Price`, a real jar filling with Coin that he can tap, days of rent left as the headline, no empty half screen, the last few movements, the goal with real progress. Notes: rent for a day is `dailyRentShareMinor(ECONOMY.rentAmount, ECONOMY.rentEveryDays)` (used in `packages/sim/src/life/burden.ts`); the headline should be a pure function in `packages/sim/src/economy`. The oak, the lamp and the paint to build it with are in `scene/shop/shopSet.ts`. A sheet opened over play takes `ground="clock"`; the full screen is daylight.
3. **Old coins.** Not mine to change: `public/brand/coin.svg` and `hud/CoinPill.tsx`. Lucide coins stand in for the coin in Notices, PlayNetBar, StoryStage, navigation, `PauseCards`/`wayIcons`/`PauseSheet`, LeaderboardScreen, StatsScreen, LightsOut, DayRecap, WeekRecap and InventoryScreen. After `d21-upright` lands: `LiveShop.tsx` and `WalletPanels.tsx`.
4. **Night drinks.** Ten drinks do nothing. The effects are written and wait in `docs/team/patches/commerce-night-drinks.patch`: **the coordinator reads the list before it goes in.** It has no test yet.

   | Drink             | Energy | Sanity | What it says                            |
   | ----------------- | ------ | ------ | --------------------------------------- |
   | Neon cooler       | -2     | +3     | He glows a bit too. It wears off.       |
   | House pour        | -3     | +2     | He nods at the DJ. The DJ does not nod. |
   | Bottle of water   | +6     | +1     | Smug for an hour. Earned.               |
   | Sunset spritz     | -2     | +3     | He says the word view four times.       |
   | Rooftop lemonade  | +5     | +2     | So fresh he forgives a neighbour.       |
   | Can of pale       | -3     | +2     | He claps on one and three.              |
   | Cola              | +6     | 0      | He now knows every word. Wrongly.       |
   | Half house pour   | -2     | +2     | Quick, for once. He looks at his watch. |
   | Full house pour   | -5     | +2     | No happier than the half. Much slower.  |
   | Herb cordial      | +2     | +4     | Feels like somebody with a garden.      |
   | Hot tea (has one) | +6     | 0      | Too hot. He holds it like a pet.        |

5. **308 goods from session E** (`origin/d22-goods`, its `docs/team/handoff/d22-goods.md`, "For commerce"). Do not merge that branch; build when a finished hash is on the base. The plan:
   - **One price.** `priceAt(itemId, seller)` in `packages/sim/src/items/price.ts` already gives a shop's own price through `priceOf`. Pass the `Seller` into `ShopScreen` and into the bay's ticket. Test ticket, till and receipt together for every seller, and fail on any client file that multiplies a price (`world/preview/DistrictPreview.tsx` does today).
   - **Each shop its own aisles.** The keeper's shop stays small: food, and what a corner shop has. Bath goes to the chemist, tech to the phone shop, and so on, as the bay table in that hand-off says.
   - **What is drawn.** One live scene, the counter, whatever the stock. Shelf goods are pictures, taken one at a time as a board comes within 320 px (`Shelves.tsx`). At 300 goods let go of pictures more than three screens away; today they are kept for the session.
   - **Scrolling.** A tab an aisle, never more than five boards open in one; the first shelf stays "what does him good now".
   - `hasArt`, the thumbnails (`import()` only) and the label typeface are in that hand-off, points 1 to 3.
6. **Night bar, repeated order.** The room keeps its answers for one session, so asking a NEW room again would charge twice. The client does not repeat there. It needs a receipt in the player's record: a job for the backend lane.
7. `screens/larder/feltInFlat.ts` should use `state/feed.ts`.
8. The shop's stage has its own canvas and is never drawn on the street. `pnpm perf:shaders` was not run and its own shaders were not counted.

## Rulings to keep

- **0.08 m reach.** What a paw must touch on any counter stands within 0.08 m of the customer's edge (the shop uses 0.05). This replaced 0.15.
- **Counters are 0.60 m high**, never 0.84.
- Coin is play money, the server decides every amount, and no money event is ever faked. Nothing at a bar rewards being drunk with Coin.
- Nothing worn is sold until garments are released.
- Card ids in `site/collections/collect.ts` do not change.
- Tray: build no pose. The two-paw hold is the everyday lane's; wait for the word.
- `d21-upright` brings five places on the phone. `first-journey` walks today's apps or the five places, whichever it finds. Its forecourt leg skips on the five places, which have no door to it. The five-places road has not been run.

## Tests

On `25cfc67ba` (all of the shop, the base at `ff6dd6d0f`): whole-repo typecheck 0, lint 0, full unit run 756 files, 7,869 passed, 4 skipped. After it only `tests/e2e/laneb-shots.spec.ts` and these documents changed; typecheck 0 again.

| Browser spec, at 390x844 unless said                  | Result                                                    |
| ----------------------------------------------------- | --------------------------------------------------------- |
| `t22-commerce-shop`: six sizes, refusal, less motion  | passed                                                    |
| `first-journey`: find work; find the shop and buy     | passed                                                    |
| `first-journey`: the forecourt                        | not run                                                   |
| `laneJ-flows`: buying something                       | passed                                                    |
| `owning`: a basket bought and put down; sold back     | passed                                                    |
| `owning`: the lamp, the cap, the food, the draw calls | not run                                                   |
| `laneb-shots`: buying lands in the inventory          | FAILED at two minutes; ids since corrected, not run again |
| `t22-commerce-purchase`, `escape-back`                | passed before the last merges, not run since              |

Not run at all: a full build, a real server, two real players.

## Files half changed

None. The two patches in `docs/team/patches/` are whole and are not applied here.
