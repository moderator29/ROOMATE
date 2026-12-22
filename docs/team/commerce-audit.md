# Commerce audit: the money path as it runs (22 December 2026)

Lane `commerce`, branch `t22-commerce`, base 21307696. Walked as a player at 390x844 and read in code.
Pictures before: `docs/screens/t22-commerce/before/`. After milestone 1: `docs/screens/t22-commerce/after/`.
Score of what I found: **2.5 / 10**. The rules underneath are careful; the purse is not trustworthy and the screens are a grey dashboard.

## The one finding that outranks the rest

**Play money lives in the browser.** I confirm the auditor's finding 1.

- The purse is `profile.coinsMinor` in `localStorage` (`roomate.profile.v2`). The ledger is `roomate.jar.v1`. What is owned is `roomate.things.v1`. A player can type a new balance in the browser tools.
- The "authority" for a purchase is `buyItem` in `packages/sim`, called by the client store (`apps/client/src/state/things.ts`). The rule is sound; the side running it is the player's own device.
- The database wallet (`wallets`, `ledger`, `inventory`, `buy_item`) is a second purse on a second scale (whole coins; the game uses hundredths), read only on account screens. `buy_item(the_item)` has no request id: called twice it charges twice.
- The multiplayer room holds a third number, `PlayerState.coinsMinor`, seeded on join and thrown away on leave.
- The agreed contract is backend's `docs/team/purse-contract.md`.

## The five questions in the brief

| Question                                          | Before                                                                                                                                                                                                                                                                                       | After milestone 1                                                                                                                                                                                                                   |
| ------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Where is the wallet checked?                      | `canAfford` inside `buyItem` (sim), run on the device. The shop button also disables itself.                                                                                                                                                                                                 | Same rule, now behind `buyOnce`/`reviewPurchase` (sim). Still on the device until backend's server purse lands.                                                                                                                     |
| Can a double tap double charge?                   | Not at the corner shop, by luck: the first tap swaps the button for the receipt's. No intent id anywhere, so a retry or replay had nothing to key on. The second tap of a double tap lands on the receipt's "Put it on" and leaves the receipt. The database `buy_item` would double charge. | One intent id per open till; `buyOnce` settles it once and replays the stored receipt. Proven in vitest (10 replays across reloads, one charge) and in the browser (two clicks in one instant, one ledger line).                    |
| Does ownership survive a reload?                  | Yes on the same device (three `localStorage` keys). Not across devices unless cloud save is on. A refused write (`localStorage` full or blocked) was swallowed: the purchase showed a receipt and vanished on reload.                                                                        | The line and its receipt are one write, made before anything on screen changes; a refused write refuses the purchase, charges nothing, and offers Try again. Playwright reloads and checks owned, worn, purse and ledger.           |
| Does a worn item show on the raccoon in the game? | Yes for the local player: `FlatGame` dresses the rig from lines marked `worn`. The receipt's "Put it on" did not put it on; it opened the bag.                                                                                                                                               | "Put it on" puts that line on and opens the wardrobe. The scene's `data-worn` is asserted and photographed (`after/m1-05-in-game-390x844.jpg`). The cap model itself is a crude dome and peak: a placeholder, not a fitted garment. |
| Does it show for other players?                   | **No.** `PlayerState` has no outfit field; `RemoteRaccoons` draws every other player bare.                                                                                                                                                                                                   | Not fixed: it is a schema change in backend's files. Agreed with backend: wear is an intent and the outfit goes on `PlayerState`.                                                                                                                                             |

## Every button, and what it really does

### Shop (`#shop`, `ShopScreen.tsx`; `LiveShop.tsx` is unreachable without `VITE_PURSE=account`)

| Control                             | Does                                                                                                                                   |
| ----------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| Back                                | Router back. Works.                                                                                                                    |
| Purse figure (top right)            | Not a button. Showed "1.3K" for 1,250: rounded. Now exact.                                                                             |
| Category chips                      | Filter the list. Work.                                                                                                                 |
| Buy (tile)                          | Opens the till. Disabled and reads "Not enough coins" when short.                                                                      |
| Till: Not now                       | Closes.                                                                                                                                |
| Till: Buy it                        | Was `buy`; now `buyOnce` under the till's intent id. On failure the till stays open and says why (how many coins short, or Try again). |
| Receipt: Keep shopping              | Closes.                                                                                                                                |
| Receipt: Put it on                  | Was a lie (opened the bag). Now wears the line and opens the wardrobe.                                                                 |
| Receipt: Place it / See your things | Open the place screen / bag. Work.                                                                                                     |
| Bottom tabs                         | Navigate. Work.                                                                                                                        |

Wrong on this screen: the "try on" preview is a flat 2D paper doll of a different-looking raccoon and never shows the item (it says so in words instead); its text overlaps the doll at 390 wide (`after/m1-01-till`). Food pictures are one bowl for everything (`thumbs/standIns.ts`), so a biscuit tin is a bowl of noodles. Most wearables have no picture, only a line icon. Thirty-five items; the catalogue's garments (37) are not sold here at all, only at street counters.

### Wardrobe (`#wardrobe`)

| Control                             | Does                                                   |
| ----------------------------------- | ------------------------------------------------------ |
| Rotate the raccoon                  | Works (real 3D here).                                  |
| Take it off (slot row, piece)       | Works, persists.                                       |
| Slot chips, Outfits chip            | Switch drawer. Work.                                   |
| Put it on (piece)                   | Works, persists, shows on the preview and in the game. |
| Outfits: keep, wear, rename, forget | Work against `state/outfits.ts` (local).               |
| Empty state: Go to the shop         | Works.                                                 |

Wrong: seven stacked "Nothing on your ..." rows push the clothes below the fold on a phone; light paper theme while every other money screen is dark; no price or "new" marker; one raccoon here, a different drawing in the shop.

### Bag (`#inventory`)

Open sheet, wear, place, lift, use (jumps to the game), put away, sell (with confirm, pays resale through the wallet): all work. "Used in the flat" under food looks like a button and is a label. "Worth" is the sum paid, not what it sells for. Vocabulary drifts: bag, pockets, inventory, things.

### Wallet: the Jar (`#jar`), the Trail (`#trail`), the Stash (`#stash`), phone wallet

- Send, Ask, Stash, Trail, Papers, Open a goal: navigate, work.
- The Trail **is** the real ledger (`roomate.jar.v1`), with search and in/out tabs. Good bones.
- Fake or misleading numbers: balances and sums were rounded ("In 1.3K, Out 155, Net 1.1K" does not add up on screen). Now exact on Jar, Trail, Stash, Send and the shop purse. Every line says "00:00" when bought from a menu, because the sim clock only runs in the flat. "Lasts about 49 days at this rate" is computed from two purchases made a minute ago: a real formula on no data. "Opening balance" is labelled Earned.
- Anything that moves the purse without the Jar (`addCoins` in the kerb fare, the life screen, the day recap) is written later as one lump "Spent in the flat": the history loses what it was.
- Stats says "Coins earned 0" beside a ledger that shows earnings; the profile says Level 2 for a save at level 3.

### Streak and progression

- The streak chip on the HUD is a `div`, not a button: **it opens nothing.** It only appears for signed-in players who have kept a day. There is no streak screen.
- Streak milestone rewards are paid by the database into the account wallet, which play cannot spend. The card says coins arrived; the purse the player sees does not move. That is a reward that is real in the database and fake in the game.
- Progress is spread over Stats, Badges (the profile route), Mileposts, the Den and a "Leaderboard" with nobody else on it. Level is drawn three ways.
- Spin (`#spin`) deals on the device while `lib/spin.ts` (server) is only imported by its test.

## What I changed for milestone 1

- `packages/sim/src/items/till.ts` + 16 tests: `buyOnce`, `reviewPurchase`, `ownedOnce`, `isIntentId`. Numbers in `packages/content` (`TILL`).
- `state/things.ts`: `buyOnce` action, receipt book stored with the lines, write-before-show, refusal on a refused save. `state/intent.ts`: the intent id.
- `ShopScreen.tsx`: intent per till, in-place failure with retry, real "Put it on". Exact amounts on the money screens.
- `FlatGame.tsx`: one attribute, `data-worn`, for the spec.
- `tests/e2e/t22-commerce-purchase.spec.ts`: buy with two simultaneous taps, wear, reload, shop refuses a second, Trail has one line, the game scene wears it; and the cannot-afford case.

## Not fixed yet

- The server purse (with backend). Worn items for other players (backend schema).
- `buy`, `buyAt` (street counters, larder) still take no intent id; they move to `buyOnce` with the venue price next.
- All screens are still the old look; rebuild waits on design's components and on the purse decision.
- Real item pictures, the 3D try-on with the item on, a streak screen, one progression screen.
