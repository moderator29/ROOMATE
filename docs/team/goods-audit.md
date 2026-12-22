# Goods audit: the 354 things a shop sells that are not food and not worn

Lane `d22-goods`, 22 December 2026. Counted by script from `CATALOGUE`, `SHOP_ITEMS` and `buyable()`: every thing that is not consumable and has no wear slot. A thing is **made** when `hasGoodsModel(id)` is true (a measured model in `packages/content/src/props/goods.ts`); **placed** when `isPlaceable(id)` is true (it already stands in a room as furniture).

Route **A** is a CC0 model from `docs/SOURCES.md`, compressed and restyled. Route **B** is a model built in code from the goods kit (`apps/client/src/scene/props/goods/form.ts`). Route B is the default for anything that fits on a shelf: it costs no download, takes colourways for free and shares the game's materials.

## By category, in the order they will be made

| Order | Category   |  Things |   Made | Placed already | Route                                                  | Note                                                                                                                     |
| ----: | ---------- | ------: | -----: | -------------: | ------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------ |
|     1 | homeware   |      33 |     10 |              6 | B                                                      | Vases, frames, candles, clocks, baskets: lathe and bevelled-board work with the label sheet.                             |
|     1 | shop:home  |       6 |      0 |              4 | B                                                      | Four are placed furniture already (kept as they are); the rest are small homeware.                                       |
|     2 | kitchen    |      36 |     10 |              0 | B                                                      | Pots, crockery, small appliances: the lathe does almost all of it.                                                       |
|     2 | shop:kit   |       5 |      1 |              0 | B                                                      | Kitchen kit sold at the corner shop.                                                                                     |
|     3 | plants     |      14 |      5 |              7 | B                                                      | Pots from the lathe, leaves from the leaf sheet. Seven are placed with stand-in art: world decides when to swap.         |
|     4 | bedding    |      12 |      0 |              0 | B                                                      | Folded and stuffed goods: the pillow and fold forms.                                                                     |
|     5 | shop:tech  |       3 |      2 |              1 | B                                                      | As tech.                                                                                                                 |
|     5 | tech       |      40 |      2 |              0 | B                                                      | Bevelled blocks, screens as a print. No real maker's marks.                                                              |
|     6 | cleaning   |      19 |      5 |              0 | B                                                      | Bottles and cartons: the lathe with a squared section, labels from the sheet.                                            |
|     7 | stationery |      18 |      0 |              0 | B                                                      | Books, pads, pens: boards and covers from the sheet.                                                                     |
|     7 | tools      |      32 |      0 |              0 | B                                                      | Handles and heads: rods, cut plates, lathe.                                                                              |
|     8 | beauty     |      24 |      0 |              0 | B                                                      | Small bottles, tubes and jars: the lathe, labels from the sheet.                                                         |
|     8 | hobby      |      32 |      0 |              0 | B, A for instruments if a clean CC0 model exists       | Mixed; the big ones (guitar, easel) are worth looking for under route A.                                                 |
|     9 | oddment    |      22 |      0 |              0 | B                                                      | One-offs, made last.                                                                                                     |
|     9 | shop:odd   |       6 |      0 |              0 | B                                                      | One-offs, made last.                                                                                                     |
|     9 | travel     |      22 |      0 |              0 | B                                                      | Cases and bags: bevelled blocks, rods for handles.                                                                       |
|    10 | furniture  |      30 |      0 |             24 | A (CC0 scans the game already uses), B where none fits | 24 of 30 are placed already; the six left are furniture-sized and belong to the world lane's furniture set, not a shelf. |
|       | **All**    | **354** | **35** |         **42** |                                                        |                                                                                                                          |

## Every thing, by category

**Bold** is made. A trailing `*` is placed already.

### homeware (33)

desk-lamp-warm*, floor-lamp*, paper-lantern, string-lights, warm-bulb-pack, **bedside-lamp***, hall-rug-small*, big-rug*, door-mat*, wall-poster-art, **framed-print**, **wall-clock-round**, **photo-frames**, throw-blanket, **cushion-pair**, curtains-pair, blackout-blind, **candle-set**, **reed-diffuser**, **vase-tall**, fruit-bowl, coat-hooks, wastepaper-bin, **storage-boxes**, bathroom-set, shower-curtain, bath-mat, **towel-set**, ironing-board, drying-rack, fan-standing, heater-small, door-stop

### shop:home (6)

desk-lamp*, house-plant*, hall-rug*, floor-cushion*, wall-poster, warm-bulb

### kitchen (36)

**cook-pot-big**, **sauce-pan**, **frying-pan**, non-stick-pan, baking-tray, mixing-bowl, chopping-board, kitchen-knife, knife-block, wooden-spoons, spatula-set, can-opener, peeler-tool, grater-box, sieve-mesh, colander-plastic, measuring-jug, kitchen-scales, **plate-set**, **bowl-set**, **mug-set**, **glass-set**, cutlery-set, **kettle-fast**, **toaster-two**, microwave-small, blender-jug, rice-cooker, air-fryer, coffee-maker, food-containers, **lunch-flask**, water-filter-jug, bin-liners, foil-roll, tea-towels

### shop:kit (5)

**bluetooth-speaker**, tool-box, hand-torch, fridge-lock, mop-bucket

### plants (14)

**small-succulent***, **desk-cactus***, leafy-houseplant*, tall-palm*, hanging-plant, **herb-pots***, flowering-plant*, bonsai-tree*, **plant-pot-clay**, plant-pot-set, **watering-can**, potting-soil, plant-food, window-box

### bedding (12)

single-duvet, double-duvet, duvet-cover, fitted-sheet, pillow-pair, pillow-good, pillow-cases, wool-blanket, mattress-topper, spare-bedding, sleep-mask, hot-bottle

### shop:tech (3)

**desk-radio**, **fast-kettle***, old-camera

### tech (40)

charging-cable, wall-charger, power-bank, extension-lead, spare-batteries-pack, hand-torch-led, desk-fan-usb, **bluetooth-speaker-small**, big-speaker, wired-headphones, wireless-earbuds, over-ear-cans, **desk-radio-fm**, old-camera-film, digital-camera, tripod-stand, flat-television, streaming-stick, games-controller, laptop-basic, tablet-screen, phone-handset, phone-case, screen-protector, keyboard-small, computer-mouse, monitor-screen, desk-microphone, ring-light, smart-plug, wifi-router, memory-card, usb-drive, hard-drive-ext, electric-shaver, hair-clippers, iron-steam, vacuum-small, sewing-machine, electric-fan-tower

### cleaning (19)

mop-and-bucket, broom-stiff, dustpan-brush, **washing-up-liquid**, **dish-sponges**, scouring-pads, **surface-spray**, **bleach-bottle**, floor-cleaner, glass-cleaner, **laundry-powder**, fabric-softener, stain-remover, clothes-pegs, rubbish-bags, cleaning-cloths, toilet-cleaner, drain-unblocker, air-freshener

### stationery (18)

biro-pack, good-pen, marker-set, highlighter-set, paper-ream, ring-binder, document-wallet, sticky-notes, desk-calendar, wall-planner, stapler-desk, scissors-pair, sticky-tape, envelope-pack, stamp-book, rubber-stamp, desk-organiser, whiteboard-small

### tools (32)

tool-box-basic, screwdriver-set, claw-hammer, adjustable-spanner, pliers-pair, tape-measure, spirit-level, utility-knife, hand-saw, power-drill, drill-bits, wall-plugs, screws-box, nails-box, duct-tape, super-glue, sandpaper-pack, paint-tin, paint-brushes, paint-roller, dust-sheet, step-ladder, work-light, tool-belt, bike-pump, puncture-kit, padlock-steel, door-chain, smoke-alarm, fire-blanket, first-aid-kit, torch-head

### beauty (24)

good-soap-bar, shower-gel, shampoo-bottle, conditioner-bottle, hair-oil, body-lotion, face-wash, moisturiser-pot, sun-cream, lip-balm, toothbrush-set, toothpaste-tube, deodorant-stick, hair-brush, hair-comb, nail-clippers, razor-pack, shaving-cream, perfume-bottle, make-up-kit, hand-mirror, hair-ties, cotton-pads, face-towel

### hobby (32)

acoustic-guitar, keyboard-music, hand-drum, paint-set, sketch-pad, pencil-set, chess-set, playing-cards, board-game, dice-set, jigsaw-puzzle, paperback-novel, cookery-book, notebook-good, yoga-mat, dumbbell-pair, skipping-rope, resistance-bands, football-ball, basketball, tennis-racket, swim-goggles, bicycle-basic, bike-lock, bike-lights, skateboard, fishing-rod, binoculars, telescope-small, camping-tent, sleeping-bag, picnic-blanket

### oddment (22)

traffic-cone-orange, lucky-key-old, stopped-clock-old, bottle-cap-jar, old-ticket-stub, snow-globe, rubber-duck, garden-gnome, lava-lamp, disco-ball, neon-sign, fake-plant, novelty-mug, fridge-magnets, wind-chime, piggy-bank, vinyl-record, cassette-tape, old-map-print, spare-doorbell, welcome-sign, coin-tray

### shop:odd (6)

traffic-cone, lucky-key, old-ticket, stopped-clock, pair-of-dice, bottle-cap

### travel (22)

cabin-case, large-suitcase, duffel-bag, rucksack-big, luggage-tag, luggage-strap, packing-cubes, travel-pillow, eye-mask-travel, travel-bottles, wash-bag, money-belt, travel-adapter, neck-wallet, folding-bag, water-flask-travel, sun-hat-travel, beach-towel, snorkel-set, guide-book, postcard-pack, camera-strap

### furniture (30)

two-seat-sofa*, three-seat-sofa*, corner-sofa*, armchair-soft*, bean-bag*, floor-cushion-big*, footstool*, coffee-table*, side-table*, dining-table*, folding-table*, dining-chair*, bar-stool*, desk-small*, desk-chair*, single-bed*, double-bed*, bunk-bed, sofa-bed, wardrobe-tall*, chest-drawers*, bookshelf-tall*, shelf-unit*, shoe-rack, coat-stand, tv-stand-low*, storage-trunk*, room-divider, mirror-full, laundry-basket*
