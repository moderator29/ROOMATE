# Restaurants and fast food

**Where it applies:**

- every food business in the brand bible (Lane 11): fried chicken, burgers, pizza,
  coffee, bakery, noodles, grill house, ice cream, juice bar;
- the food court;
- late-night food (Lane 13).

**The flow the directive asks for** (second directive, §5): discover, enter, view the
menu, order, pay, wait, collect or be served, sit and eat, interact, then leave with
the money and inventory correct.

## 1. What to match

**Our images:** `docs/refs/benchmark/2026-12-14-quality-bar/ref-night-corner-cafe.jpg`
(the restaurant at night, from the street). See `docs/research/nightlife.md`.

**Pages found today (Dezeen links from search; Dezeen refuses automated fetches)**

- "Ten texture-heavy restaurant interiors filled with natural materials" (Dezeen
  lookbook, includes a fast-food spot):
  <https://www.dezeen.com/2021/11/27/restaurant-interiors-natural-materials-lookbooks/>
- Dezeen fast-food and chain-restaurant tags (from search):
  - <https://www.dezeen.com/tag/fast-food/page/2/>
  - <https://www.dezeen.com/tag/chain-restaurants/>
  - <https://www.dezeen.com/tag/restaurants-and-bars/>
- ArchDaily, checked today:
  - <https://www.archdaily.com/category/restaurant>
  - <https://www.archdaily.com/category/cafe>
  - <https://www.archdaily.com/category/bar>
  - <https://www.archdaily.com/tag/fast-food>
- Searches to open:
  - designboom: `https://www.designboom.com/?s=restaurant%20interior`
  - ArtStation: `https://www.artstation.com/search?query=fast%20food%20restaurant%20interior`

Fast-food interiors in these pages are by named chains. They are studied for layout
and material only, and their identities are never used.

## 2. Construction principles

1. **Front of house, then back of house, in sight of each other.** This is what makes
   a food place read as working. The counter faces the door. The kitchen line (fryers,
   grill, pass, drinks station) is visible behind the counter, with staff moving.
2. **Type sets the layout.**

   | Type          | Layout                                                                                                                                             |
   | ------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
   | Fast food     | Queue rail, counter with tills, menu screens overhead, pickup point, condiments, mixed seating (booths, two-tops, high bar), bins with tray stacks |
   | Café          | Counter with a pastry case, an espresso machine, soft seating, a window bar                                                                        |
   | Casual dining | Host stand, waited tables, a bar                                                                                                                   |
   | Fine dining   | Low light, linen, an open pass                                                                                                                     |

3. **Dimensions.**
   - Counter 1.05 to 1.1 m high.
   - Tables 0.75 m high; bar ledges 1.05 m.
   - Booth seat 0.45 m with a back of 1.1 m.
   - Aisles at least 1.2 m.
   - **The raccoon's scale is set by Lane 3's scale table, never by bending the
     furniture.**
4. **Brand carries the room.** One colour system, one material palette and one sign
   form per brand (Lane 11's bible), applied everywhere: the shopfront, menu boards,
   uniforms, packaging, cups, bags and the map icon. A player should know the brand
   from the inside of the room alone.
5. **Menus are content, not textures.**
   - Menu screens render from `content/brands/` data: item, price and photo card.
   - The order panel uses the same data, so what is on the wall is what can be
     bought.
   - Prices are paid through the real wallet (BUILD-FLOW, Lane 11).
6. **Food is an object.** A tray or a bag is handed over. The food is on the table
   while the character eats, and it is cleared afterwards. People-in-a-place (R-22)
   handles queuing, seating and clearing.
7. **The street side.** A shopfront with the brand's fascia, a delivery bike parked
   outside, a drive-through lane on the roadside branches only, and a terrace for
   cafés.

**Costs**

- An interior is about 15 to 30 draw calls when batched: shell, furniture,
  equipment, food.
- Menu screens are a canvas texture updated only when the menu changes, never every
  frame.

## 3. CC0 assets

| What              | Source and ID                                                                                                                                             | Licence | Notes                                         |
| ----------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- | ------- | --------------------------------------------- |
| Food, cups, trays | Kenney Food Kit (200); Quaternius Ultimate Food, Junk Food                                                                                                | CC0     | Recolour to brand palettes                    |
| A restaurant set  | Quaternius Sushi Restaurant Kit (May 2023)                                                                                                                | CC0     | Counters and stools in it fit other types too |
| Furniture         | Kenney Furniture Kit (140); Poly Haven `bar_chair_round_01` (14,373), `round_wooden_table_01`, `_02`, `dining_chair_02` (22,013), `metal_stool_01`–`03`   | CC0     | Decimate the Poly Haven ones                  |
| Kitchen and till  | Poly Haven `CashRegister_01` (9,927), `CoffeeCart_01` (27,659), `hanging_industrial_lamp` (9,530)                                                         | CC0     | Decimate                                      |
| Floors, walls     | ambientCG `Tiles107`, `Terrazzo0xx`, `WoodFloor051`, `WoodFloor064`; Poly Haven `checkered_pavement_tiles`, `terracotta_floor_tiles`, `herringbone_brick` | CC0     |                                               |
| Upholstery        | ambientCG `Leather0xx`, `Fabric0xx`                                                                                                                       | CC0     |                                               |
| Lighting HDRIs    | Poly Haven `warm_restaurant`, `warm_restaurant_night`, `bush_restaurant`, `warm_bar`                                                                      | CC0     |                                               |

## 4. Who uses it

- **Lane 11:** brands, menus, stock and prices.
- **Lane 7:** the interiors, the kitchen line, staff at work, uniforms.
- **Lane 1:** queue, seat and clear (R-22).
- **Lane 3:** the sit, eat and carry animations.
- **Lane 17:** customers and delivery riders.
- **Lane 16:** fryer hiss, the till, chatter.
- **Lane 15:** opening hours and the place panel.
- **Lane 4:** the receipt in Papers (R-24).

## 5. Never do

- A food place with no kitchen in view, or a kitchen with nobody in it.
- A menu on the wall that differs from what can be ordered.
- Instant food: no wait, no hand-over, no tray.
- A real chain's name, colour pairing, mascot, packaging or shopfront. Being a
  fried-chicken shop is a category; looking like a particular chain is a copy.
- Every brand on the same counter and the same chairs in a new colour.
