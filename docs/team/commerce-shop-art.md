# What the shop sells, and what waits on a model (22 December 2026)

The rule: a thing is on a shelf only when the game has a real model of it and the picture rendered
from that model is good enough to charge for. The gate is `onSale` in `packages/content/src/art.ts`;
the purchase rule asks it first, so a withdrawn thing cannot be bought by naming its id either.
Nothing here is deleted: a withdrawn thing stays in the data, stays owned and stays where it stands.

Pictures: `docs/screens/t22-commerce/after/shop-390x844.jpg` (Food), `shop-furniture-390x844.jpg`,
`shop-home-390x844.jpg`.

## On sale

| Shelf     | Things                                                                                                                                                                                                                                                                                    | Picture from                             |
| --------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------- |
| Food      | Every food and drink with a row in `FOOD_PROPS` (about thirty, cereal included)                                                                                                                                                                                                           | Media's baked pictures in `/media/food/` |
| Food      | Food with no row yet                                                                                                                                                                                                                                                                      | Name and price only, by the food ruling  |
| Furniture | `laundry-basket`, `footstool`, `side-table`, `dining-chair`, `bar-stool`, `folding-table`, `coffee-table`, `tv-stand-low`, `desk-small`, `chest-drawers`, `armchair-soft`, `single-bed`, `dining-table`, `wardrobe-tall`, `two-seat-sofa`, `double-bed`, `three-seat-sofa`, `corner-sofa` | The flat's own object, in a room corner  |
| Home      | `house-plant`, `fast-kettle`                                                                                                                                                                                                                                                              | The flat's own object, in a room corner  |
| Plants    | `leafy-houseplant`                                                                                                                                                                                                                                                                        | The flat's own object, in a room corner  |

These pass as honest pictures of what stands in the flat. They are still low on detail beside the
food: the stools and tables have faceted round tops and the laundry basket is a stack of rings. That is
the furniture models' own level, the same in the room as in the picture, and raising it is world's work.

## Withdrawn: the right thing, drawn too plainly (`rough` in `placeables.ts`)

| Thing            | What is wrong with the model                                   |
| ---------------- | -------------------------------------------------------------- |
| `desk-lamp`      | A faceted cone on a lumpy base; no arm, no bulb, no flex       |
| `desk-lamp-warm` | The same object as `desk-lamp`                                 |
| `bedside-lamp`   | The same object as `desk-lamp`; the three cannot be told apart |
| `hall-rug`       | A flat slab of one colour; no weave, edge or pattern           |
| `hall-rug-small` | The same slab                                                  |
| `big-rug`        | The same slab, larger                                          |
| `door-mat`       | A flat quad                                                    |

World: each of these needs a model of its own. When one is right, remove `'rough'` from its row and
it is back on the shelf with no other change.

## Withdrawn: drawn as something else (`stand-in` in `placeables.ts`)

`floor-cushion`, `bean-bag`, `floor-cushion-big` (drawn as a stool); `desk-chair` (a dining chair);
`bookshelf-tall` (a wardrobe); `shelf-unit`, `storage-trunk` (a sideboard); `floor-lamp` (the desk lamp);
`small-succulent`, `desk-cactus`, `tall-palm`, `flowering-plant`, `bonsai-tree`, `herb-pots` (one plant).

World: each needs its own model; remove `'stand-in'` from the row when it has one.

## Withdrawn: everything that is worn

`WORN_MODELS` is empty, so no hat, top, suit or shoe is sold. Garments lifts fitted cloth and adds rows;
a row is sold once its `released` is true, to the characters it lists. See `docs/team/garment-inventory.md`.
