# Shop and inventory screens: best-in-class mobile patterns

Lane 9, 14 December 2026, late night. This is techniques only: no game, layout or art is
copied or named.

**Sources:**

- Patterns common to top-grossing mobile games and to commerce apps, held sideways.
- The platform human-interface guidelines for touch targets and sheets.
- Our own rules:
  - CLAUDE.md §3 and §6;
  - `docs/design/DESIGN-SYSTEM.md`;
  - the rulings tonight: side sheets over the live world (A-1), and the crown coin in the
    gold disc as the only coin (A-4).

The proposals are for Lane 36 (Shop, Bag, forecourt), Lane 35 (shell) and Lane 4 (the
"your things" collection in the phone).

---

## 1. The ten techniques

1. **The object is the hero.**
   - Each item card is about 70% picture: a rendered three-quarter view of the real game
     object on a soft studio set, with a contact shadow.
   - Name and price sit under it. The description is one line, or only in the detail
     view.
   - Line icons are for controls, never for products.
2. **Grid to browse, detail to decide.**
   - The grid shows picture, name, price and one state badge (owned, new, short of
     coins).
   - Tapping opens a detail pane holding the bigger picture (turnable for vehicles,
     furniture and wearables), three facts, the price and the one off-white key.
   - At 844x390, the detail is a right side sheet over the grid.
   - From 1180 px wide, the detail is a fixed right pane, and the grid stays live.
3. **Try before you buy.**
   - Wearables show on your own raccoon in the detail pane.
   - Furniture opens "see it in the flat": the ghost of the item in the real room, as in
     the "Put it down" send-back.
   - Vehicles open the showroom.
   - Players buy what they have seen on themselves.
4. **One buy path with three honest states.**
   - Enough coins: the key reads "Buy · 120".
   - Not enough: the key is disabled, with "Short by 40", and a secondary "Earn it" that
     links to Work.
   - Owned: the key becomes "Use", "Wear" or "Place".
   - Never a key that fails after the tap.
5. **The confirm is proportional.**
   - Under a set share of the balance (a tuning number in content): buy on one tap, then
     a toast with an undo for 5 s.
   - Above it: a small confirm in the same sheet, never a modal over the world.
   - The server settles the purchase. The client shows "Buying…" on the key, then the
     result.
6. **The wallet is fixed.**
   - The balance sits in the header's right slot on every shop and bag screen, in the one
     coin.
   - After a purchase, the number counts down over 400 ms, and the coin pulses once
     (earned gold only when coins come in).
7. **Filters are one scrolling row.**
   - Category chips are one horizontal row under the header, with an edge fade.
   - The selected chip carries the place's theme accent.
   - Sort (price, new, owned) is one icon key at the row's end, never a second row.
   - On a 390 px-tall screen, filters never wrap.
8. **The bag is grouped by where things are, not what they are.**
   - On your raccoon, In the flat, In your bag, Put away. The grouping we already use is
     the right one.
   - Each group shows counts as "4 things", one way everywhere.
   - Stacks show ×3 on the picture's corner.
   - The empty group says what to do and links to it.
9. **Quick actions on long-press, never on hover.**
   - Long-press, or a "⋯" key, opens Use, Wear, Place, Put away, Give.
   - Swipe gestures are avoided, because they fight the camera drag.
   - Everything a long-press does is also in the detail pane.
10. **New is marked once.**
    - A new item carries a small dot until it has been seen in the detail pane, then the
      dot clears.
    - A filter shows a count of new items only while any exist.
    - No permanent red badges in a shop.

---

## 2. Layout at the four playing sizes

| Size               | Shop                                                                                                                   | Bag                                                        |
| ------------------ | ---------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------- |
| 780x360, 844x390   | A right side sheet at 62% width over the dimmed world. A 2-column grid. The detail replaces the grid, with a back key. | The same sheet. Groups as collapsible sections, 2 columns. |
| 1180x820           | A sheet at 70%. A 3-column grid plus a fixed detail pane.                                                              | A 3-column grid plus a fixed detail pane.                  |
| 1440x900           | A sheet at 60%. A 4-column grid plus a detail pane, with the world visible on the left.                                | As in the shop.                                            |
| 390x844 (portrait) | The rotate card only.                                                                                                  | The rotate card only.                                      |

**Card at 844x390:**

- about 150 x 150 px;
- picture 150 x 100;
- name 14 px;
- price 14 px with an 18 px coin;
- a 44 px touch area covering the whole card.

---

## 3. Motion and feedback

- **The sheet:** slides in from the right over 240 ms, ease-out. The world dims to 55%
  under it.
- **Card press:** scale to 0.97, the shadow tightens.
- **Bought:**
  - the picture lifts and flies to the bag key in the header (300 ms);
  - the key counts up;
  - a soft till sound (Lane 16);
  - the toast says "In your bag. Wear it?" with the action.
- **Short of coins:** the price shakes once (120 ms) and the "Earn it" key brightens.
  No sound loop.
- **Reduced motion:** every move becomes a 150 ms fade.

---

## 4. States to prove in shots

For Lane 36's spec, add one shot per state:

- loading;
- empty (a category with nothing);
- owned;
- short of coins;
- buying;
- bought;
- failure with retry;
- the detail with "try it on".

This matches the founder's "every … toast, loading state, empty state, error state and
transition".

---

## 5. Pitfalls seen elsewhere, to avoid

- **Pressure:** timers, "last chance" banners and fake discounts. They fight the game's
  tone, and CLAUDE.md never allows faking a money event.
- **Many currencies:** one coin only (A-4).
- **Prices hidden behind a tap.** Every card shows its price.
- **A full-screen store that hides the world.** That is the opposite of A-1.
- **Bundles and boxes with unknown contents.** Not in scope, and they need the founder's
  word.

---

## 6. Proposed queue items

| Item                                                           | Owner             | Size   |
| -------------------------------------------------------------- | ----------------- | ------ |
| Item thumbnails rendered from game assets (W-26)               | L31 with L34, L36 | Medium |
| A shop detail pane with try-on for wearables                   | L36 with L3       | Medium |
| "See it in the flat" ghost preview from the shop               | L36 with L7       | Medium |
| A buy flow with three honest states and a proportional confirm | L36, server L6    | Small  |
| Filters as one scrolling row with the accent                   | L36               | Small  |
| A bought animation to the bag key, plus the sound              | L36, L25, L16     | Small  |
