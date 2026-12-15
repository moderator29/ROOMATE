# Market Row

38 items: 31 film, 7 later. Done 0, in progress 0, assigned 0, open 38, parked 0. How to read the columns, the statuses and the old ids: [the index](README.md).

## The hero corner, the city streets, the market and the square

| Id      | Item                                                       | Size | Impact | Lane | Round | Status | How to build                                                                                                                                                                                                                      | Replaces |
| ------- | ---------------------------------------------------------- | ---- | ------ | ---- | ----- | ------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- |
| MKT-001 | The market stall keepers are placeholder shapes.           | S    | H      | A    | film  | open   | The stall's keeper uses the crowd's raccoon models (shopkeeper.glb exists) with a stall apron (CHAR-021) and a work loop (SYS-002: weigh, bag, hand over, wave).                                                                  | R:CI-01  |
| MKT-002 | "Nobody about" on a market street at two in the afternoon. | M    | H      | A    | film  | open   | The street crowd starts at a density from the hour (a curve in `content/city`), seeded at spawn along the pavements so the first frame is already busy (do not walk them in from the edges).                                      | R:CI-02  |
| MKT-003 | Market stalls as real stalls.                              | M    | H      | A    | film  | open   | A stall kit: timber frame with turned posts, a striped canvas roof with a scalloped edge and sag (a cloth-like mesh, not a slab), crates of produce from the gallery's CC0 food models, price cards in our type, a hanging scale. | R:CI-03  |

## Market Row

| Id      | Item                                                         | Size | Impact | Lane | Round | Status | How to build                                                                              | Replaces |
| ------- | ------------------------------------------------------------ | ---- | ------ | ---- | ----- | ------ | ----------------------------------------------------------------------------------------- | -------- |
| MKT-004 | Striped canvas stall roofs with a scalloped edge and a sag.  | S    | M      | A    | film  | open   | Built by us in the scene.                                                                 | SD:8.1   |
| MKT-005 | Strings of bulbs across each stall, lit after 16:00.         | S    | M      | A    | film  | open   | Built by us in the scene.                                                                 | SD:8.2   |
| MKT-006 | Wooden crates of apples, oranges, leeks and pumpkins.        | S    | M      | A    | film  | open   | Dress from the Lane G kit as `kit/market/crates-produce`, sourced from Poly Haven.        | SD:8.3   |
| MKT-007 | Hand-chalked price cards on sticks in the produce.           | S    | M      | A    | film  | open   | Built by us in the scene.                                                                 | SD:8.4   |
| MKT-008 | A hanging scale with a dish swinging.                        | S    | M      | A    | film  | open   | Dress from the Lane G kit as `kit/market/scale-hanging`, sourced from Sketchfab CC0.      | SD:8.5   |
| MKT-009 | A stack of brown paper bags and a roll of them.              | S    | M      | A    | film  | open   | Built by us in the scene.                                                                 | SD:8.6   |
| MKT-010 | Flower buckets of tulips and greenery, water on the ground.  | S    | M      | A    | film  | open   | Dress from the Lane G kit as `kit/market/flower-buckets`, sourced from Poly Haven.        | SD:8.7   |
| MKT-011 | Loaves in baskets, a bread knife, flour dust.                | S    | M      | A    | film  | open   | Dress from the Lane G kit as `kit/market/bread-stall`, sourced from Poly Haven.           | SD:8.8   |
| MKT-012 | A cash tin and a card reader on a lanyard.                   | S    | M      | A    | film  | open   | Dress from the Lane G kit as `kit/market/cash-tin`, sourced from Sketchfab CC0.           | SD:8.12  |
| MKT-013 | Keepers in aprons and fingerless gloves (Lane C).            | S    | M      | A    | film  | open   | Built by us in the scene.                                                                 | SD:8.13  |
| MKT-014 | A thermos and a mug steaming on a crate.                     | S    | M      | A    | film  | open   | Dress from the Lane G kit as `kit/market/keeper-thermos`, sourced from Poly Haven.        | SD:8.14  |
| MKT-015 | A patio heater by the hot-drinks stall.                      | S    | M      | A    | film  | open   | Dress from the Lane G kit as `kit/market/patio-heater-stall`, sourced from Sketchfab CC0. | SD:8.15  |
| MKT-016 | A hot-drink stall with steam and a queue.                    | S    | M      | A    | film  | open   | Built by us in the scene.                                                                 | SD:8.16  |
| MKT-017 | A roast-nut cart with smoke and a warm glow.                 | S    | M      | A    | film  | open   | Built by us in the scene.                                                                 | SD:8.17  |
| MKT-018 | Shoppers with tote bags, leeks sticking out.                 | S    | M      | A    | film  | open   | Built by us in the scene.                                                                 | SD:8.18  |
| MKT-019 | An apple rolled into the gutter.                             | S    | M      | A    | film  | open   | Dress from the Lane G kit as `kit/market/dropped-apple`, sourced from Poly Haven.         | SD:8.20  |
| MKT-020 | Flattened cardboard stacked at the end of the row.           | S    | M      | A    | film  | open   | Built by us in the scene.                                                                 | SD:8.21  |
| MKT-021 | Puddles with reflections of the stall lights.                | S    | M      | A    | film  | open   | Built by us in the scene.                                                                 | SD:8.22  |
| MKT-022 | A small van with its back doors open, being unloaded.        | S    | M      | A    | film  | open   | Built by us in the scene.                                                                 | SD:8.24  |
| MKT-023 | A street bin overflowing with cardboard.                     | S    | M      | A    | film  | open   | Dress from the Lane G kit as `kit/market/bin-overflow`, sourced from Sketchfab CC0.       | SD:8.25  |
| MKT-024 | Pigeons pecking crumbs under the bread stall.                | S    | M      | A    | film  | open   | Built by us in the scene.                                                                 | SD:8.26  |
| MKT-025 | A busker at the end of the row with an open case.            | S    | M      | A    | film  | open   | Built by us in the scene.                                                                 | SD:8.27  |
| MKT-026 | Hanging blade signs over the shops (invented names).         | S    | M      | A    | film  | open   | Built by us in the scene.                                                                 | SD:8.28  |
| MKT-027 | Every shop window lit warm with staff inside.                | S    | M      | A    | film  | open   | Built by us in the scene.                                                                 | SD:8.29  |
| MKT-028 | A-boards outside the shops.                                  | S    | M      | A    | film  | open   | Built by us in the scene.                                                                 | SD:8.30  |
| MKT-029 | The Late Shelf's lit sign with a flicker in one letter.      | S    | M      | A    | film  | open   | Built by us in the scene.                                                                 | SD:8.31  |
| MKT-030 | A cargo bike parked with a delivery box.                     | S    | M      | A    | film  | open   | Dress from the Lane G kit as `kit/market/bike-courier`, sourced from Sketchfab CC0.       | SD:8.34  |
| MKT-031 | Snow on the stall roofs, swept off the produce.              | S    | M      | A    | film  | open   | Built by us in the scene.                                                                 | SD:8.35  |
| MKT-032 | Cheese wheels and a wire cutter on a board.                  | S    | L      | A    | later | open   | Dress from the Lane G kit as `kit/market/cheese-wheels`, sourced from Poly Haven.         | SD:8.9   |
| MKT-033 | A junk stall: old radios, lamps, a teapot, a box of records. | S    | L      | A    | later | open   | Dress from the Lane G kit as `kit/market/junk-stall`, sourced from Poly Haven.            | SD:8.10  |
| MKT-034 | A tarp hanging at the back of each stall, tied with rope.    | S    | L      | A    | later | open   | Built by us in the scene.                                                                 | SD:8.11  |
| MKT-035 | A tartan shopping trolley pulled by an elder.                | S    | L      | A    | later | open   | Dress from the Lane G kit as `kit/market/trolley-shopping`, sourced from Sketchfab CC0.   | SD:8.19  |
| MKT-036 | A stack of pallets behind the stalls.                        | S    | L      | A    | later | open   | Dress from the Lane G kit as `kit/market/pallet-stack`, sourced from Poly Haven.          | SD:8.23  |
| MKT-037 | Milk-style crates on a shop doorstep.                        | S    | L      | A    | later | open   | Dress from the Lane G kit as `kit/market/doorstep-crates`, sourced from Sketchfab CC0.    | SD:8.32  |
| MKT-038 | A small camera dome on a corner (no logo).                   | S    | L      | A    | later | open   | Dress from the Lane G kit as `kit/market/cctv-dome`, sourced from Sketchfab CC0.          | SD:8.33  |
