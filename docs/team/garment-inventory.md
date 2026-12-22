# Garment inventory: what is worn, what is real, what is needed (22 December 2026)

Lane `commerce`, the garments half of the raccoon inventory. Motion writes the models, rigs and clips half.
The table is generated: `pnpm tsx tools/dev/garment-inventory.ts`. Pictures: `docs/screens/t22-commerce/before/14-head-items-on-the-cast.jpg` (six head items on the cast) and design's `docs/screens/t22-design/kit/stage-day-390x844.jpg` (the flat cap on the stage).

## The answer in four lines

- The game lists **103 things that are worn**. **Not one has a real fitted model.**
- 30 are drawn as a few boxes, spheres and rings built in code and hung on a bone. 4 are cloth cut in code that has not passed on all rigs. 32 have a rigid shape that is never shown. 37 have nothing at all.
- As of today **none is sold**: the shop and every counter refuse a worn thing until `WORN_MODELS` (`packages/content/src/wornModels.ts`) holds its fitted model. What a player already owns stays owned and stays worn.
- A clothing shop needs clothes. That needs model files (below) or the founder's word to spend credits on them. No code can turn a dome into a cap.

## Why all 30 placeholders are withdrawn and none was "fitted"

The lead asked for the three or four closest to presentable to be made to fit. I looked at every head item on the whole cast and the cap on the stage, and judged none can be made right by moving it:

- A hat is a half sphere and a slab. On a raccoon the ears stand above the skull and the fur is wider than the head bone: the dome either swallows the ears or floats above them. A real cap has a crown cut round the ears. That is a different mesh, not a different offset.
- Glasses are a bar and two boxes with no arms; four of the nine raccoons already wear modelled shades, so they are hidden on those.
- The chain is a ring that sits inside the neck fur and cannot be seen from the front.
- Bags are a box with two straps that pass through the chest.

Selling any of these fails the rule "an item is not sold until its model is right". So the verdict column below has two values only.

| Verdict                  | Count | Meaning                                                                  |
| ------------------------ | ----- | ------------------------------------------------------------------------ |
| sellable                 | 0     | A fitted model, seen on all nine rigs                                    |
| withdrawn: fix the fit   | 66    | Something is drawn or shaped in code; it needs a real mesh to replace it |
| withdrawn: needs a model | 37    | Nothing exists                                                           |

## Against the nine reference sheets (`docs/refs/accessories`)

The sheets hold about 165 designs. They are art direction; nothing on them has been built as a model.

| Sheet                | Designs | In the catalogue today                                                                                                             | Real models |
| -------------------- | ------- | ---------------------------------------------------------------------------------------------------------------------------------- | ----------- |
| Hats and headwear    | 20      | 14 head items (two flat caps, cap, beanie, bucket, straw, wide brim, helmet, crown, visor, bandana, wrap, ear warmers, headphones) | 0           |
| Glasses and eyewear  | 15      | 7                                                                                                                                  | 0           |
| Headphones and ear   | 20      | 1 (headphones)                                                                                                                     | 0           |
| Scarves and neckwear | 15      | 9 neck items (2 scarves, 3 chains, beads, locket, tie, bow tie)                                                                    | 0           |
| Bags                 | 15      | 3                                                                                                                                  | 0           |
| Gloves and mittens   | 15      | 10 hand items (5 gloves, watch, band, bracelet, 2 umbrellas)                                                                       | 0           |
| Headbands and hair   | 20      | 0                                                                                                                                  | 0           |
| Masks and face       | 30      | 0 (half are marks on fur and need a face decal layer first)                                                                        | 0           |
| Costume and chains   | 15      | 1 (paper crown)                                                                                                                    | 0           |

Not on any sheet and also missing: every top, coat, suit, dress, trouser and shoe (34 body, 8 legs, 18 feet). The founder's brief names suits first.

## What the founder would need to send, exactly

One file per item, to fill one row of `WORN_MODELS`. For each:

- **Format:** `.glb`, one mesh, metres, Y up, facing +Z, under 3,000 triangles for an accessory and 6,000 for a garment, one 1024 texture set at most.
- **Fit:** modelled on the approved raccoon T-pose (`docs/refs/characters`), not on a human head. Hats cut round the ears. Tops, trousers, coats and shoes **skinned to the raccoon rig** (same bone names as the character files), so they bend with it.
- **Name:** the item id below, for example `flat-cap.glb`.

First set, 12 files, enough for one complete good outfit and a real clothing rail:

| #   | File                           | Slot | Why first                                            |
| --- | ------------------------------ | ---- | ---------------------------------------------------- |
| 1   | `full-suit.glb` (skinned)      | Body | The brief asks for suits by name                     |
| 2   | `smart-trousers.glb` (skinned) | Legs | Completes the suit                                   |
| 3   | `dress-shoes.glb` (skinned)    | Feet | Completes the suit                                   |
| 4   | `hooded-top.glb` (skinned)     | Body | The everyday look                                    |
| 5   | `jeans-blue.glb` (skinned)     | Legs | The everyday look                                    |
| 6   | `court-trainers.glb` (skinned) | Feet | The everyday look                                    |
| 7   | `baseball-cap.glb`             | Head | The most worn hat on the sheet                       |
| 8   | `wool-beanie.glb`              | Head | Covers the ears on purpose, so it fits every raccoon |
| 9   | `round-glasses.glb`            | Face | With arms that reach the ears                        |
| 10  | `gold-chain.glb`               | Neck | Sits over the fur, not in it                         |
| 11  | `backpack-day.glb`             | Back | Straps that follow the shoulders                     |
| 12  | `wool-scarf.glb`               | Neck | Reads from every angle                               |

If files cannot be sent, the same twelve can be generated and rigged with model credits; that is a spend and needs his word. Either way each one is checked on all nine rigs on the wear grid (`/?weargrid=<id>`), walking, sitting and sleeping, before its row is added and it goes on sale.

## What is already in place for the day a model arrives

- `WORN_MODELS` is the registry; adding a row puts the item on the shop shelf and every counter that stocks it, with no other change (`hasArt`, `forSale`).
- The till shows the item on the player's own raccoon on the shared stage before they pay.
- Wearing persists, shows in the game, and reaches other players through `PlayerState.worn` and `outfitOfWorn`.
- The wear grid and `wornModels.test.ts` check that everything sold has a mesh.

## Every worn thing in the game

| Slot  | Item              | Id                  | Drawn today                               | Verdict                  |
| ----- | ----------------- | ------------------- | ----------------------------------------- | ------------------------ |
| Back  | Backpack          | `backpack-day`      | placeholder: "backpack" shape in code     | withdrawn: fix the fit   |
| Back  | Shoulder bag      | `shoulder-bag`      | placeholder: "crossbody" shape in code    | withdrawn: fix the fit   |
| Back  | Tote bag          | `tote-bag`          | placeholder: "tote" shape in code         | withdrawn: fix the fit   |
| Body  | Boiler suit       | `boiler-suit`       | rigid shape in code, never shown          | withdrawn: fix the fit   |
| Body  | Bomber jacket     | `bomber-jacket`     | rigid shape in code, never shown          | withdrawn: fix the fit   |
| Body  | Day dress         | `day-dress`         | nothing                                   | withdrawn: needs a model |
| Body  | Denim jacket      | `denim-jacket`      | rigid shape in code, never shown          | withdrawn: fix the fit   |
| Body  | Denim shirt       | `denim-shirt`       | rigid shape in code, never shown          | withdrawn: fix the fit   |
| Body  | Dressing gown     | `dressing-gown`     | rigid shape in code, never shown          | withdrawn: fix the fit   |
| Body  | Dungarees         | `dungarees`         | rigid shape in code, never shown          | withdrawn: fix the fit   |
| Body  | Evening dress     | `evening-dress`     | nothing                                   | withdrawn: needs a model |
| Body  | Faded tee         | `faded-tee`         | rigid shape in code, never shown          | withdrawn: fix the fit   |
| Body  | Fleece            | `fleece-top`        | cloth cut in code, not passed on all rigs | withdrawn: fix the fit   |
| Body  | Suit              | `full-suit`         | rigid shape in code, never shown          | withdrawn: fix the fit   |
| Body  | Gym vest          | `gym-vest`          | rigid shape in code, never shown          | withdrawn: fix the fit   |
| Body  | Hi-vis vest       | `hi-vis-vest`       | rigid shape in code, never shown          | withdrawn: fix the fit   |
| Body  | Hooded top        | `hooded-top`        | rigid shape in code, never shown          | withdrawn: fix the fit   |
| Body  | Cardigan          | `knit-cardigan`     | cloth cut in code, not passed on all rigs | withdrawn: fix the fit   |
| Body  | Leather jacket    | `leather-jacket`    | rigid shape in code, never shown          | withdrawn: fix the fit   |
| Body  | Linen shirt       | `linen-shirt`       | rigid shape in code, never shown          | withdrawn: fix the fit   |
| Body  | Party shirt       | `party-shirt`       | nothing                                   | withdrawn: needs a model |
| Body  | Plain tee         | `plain-tee`         | rigid shape in code, never shown          | withdrawn: fix the fit   |
| Body  | Poncho            | `poncho-wrap`       | rigid shape in code, never shown          | withdrawn: fix the fit   |
| Body  | Printed shirt     | `print-shirt`       | nothing                                   | withdrawn: needs a model |
| Body  | Puffer coat       | `puffer-coat`       | rigid shape in code, never shown          | withdrawn: fix the fit   |
| Body  | Pyjamas           | `pyjama-set`        | cloth cut in code, not passed on all rigs | withdrawn: fix the fit   |
| Body  | Rain coat         | `rain-coat`         | rigid shape in code, never shown          | withdrawn: fix the fit   |
| Body  | Apron             | `rubber-apron`      | rigid shape in code, never shown          | withdrawn: fix the fit   |
| Body  | Blazer            | `smart-blazer`      | rigid shape in code, never shown          | withdrawn: fix the fit   |
| Body  | Striped tee       | `striped-tee`       | rigid shape in code, never shown          | withdrawn: fix the fit   |
| Body  | Track top         | `track-top`         | rigid shape in code, never shown          | withdrawn: fix the fit   |
| Body  | Waistcoat         | `waistcoat`         | rigid shape in code, never shown          | withdrawn: fix the fit   |
| Body  | Wool jumper       | `wool-jumper`       | cloth cut in code, not passed on all rigs | withdrawn: fix the fit   |
| Body  | Overcoat          | `wool-overcoat`     | rigid shape in code, never shown          | withdrawn: fix the fit   |
| Body  | Work shirt        | `work-shirt`        | rigid shape in code, never shown          | withdrawn: fix the fit   |
| Body  | Wrap dress        | `wrap-dress`        | nothing                                   | withdrawn: needs a model |
| Body  | Zip hoodie        | `zip-hoodie`        | rigid shape in code, never shown          | withdrawn: fix the fit   |
| Face  | Dark shades       | `dark-shades`       | placeholder: boxes and spheres in code    | withdrawn: fix the fit   |
| Face  | Dark shades       | `dark-sunglasses`   | placeholder: "shades" shape in code       | withdrawn: fix the fit   |
| Face  | Mirrored shades   | `mirror-shades`     | placeholder: "shades" shape in code       | withdrawn: fix the fit   |
| Face  | Reading glasses   | `reading-glasses`   | placeholder: "glasses" shape in code      | withdrawn: fix the fit   |
| Face  | Round glasses     | `round-glasses`     | placeholder: "glasses" shape in code      | withdrawn: fix the fit   |
| Face  | Goggles           | `sport-goggles`     | placeholder: "goggles" shape in code      | withdrawn: fix the fit   |
| Face  | Square glasses    | `square-glasses`    | placeholder: "glasses" shape in code      | withdrawn: fix the fit   |
| Feet  | Flats             | `ballet-flats`      | nothing                                   | withdrawn: needs a model |
| Feet  | Canvas shoes      | `canvas-shoes`      | nothing                                   | withdrawn: needs a model |
| Feet  | Chelsea boots     | `chelsea-boots`     | nothing                                   | withdrawn: needs a model |
| Feet  | Chunky trainers   | `chunky-trainers`   | nothing                                   | withdrawn: needs a model |
| Feet  | Court trainers    | `court-trainers`    | nothing                                   | withdrawn: needs a model |
| Feet  | Dress shoes       | `dress-shoes`       | nothing                                   | withdrawn: needs a model |
| Feet  | Flip-flops        | `flip-flops`        | nothing                                   | withdrawn: needs a model |
| Feet  | Fluffy slippers   | `fur-slippers`      | nothing                                   | withdrawn: needs a model |
| Feet  | Heels             | `heeled-shoes`      | nothing                                   | withdrawn: needs a model |
| Feet  | Hiking boots      | `hiking-boots`      | nothing                                   | withdrawn: needs a model |
| Feet  | House slippers    | `house-slippers`    | placeholder: boxes and spheres in code    | withdrawn: fix the fit   |
| Feet  | Loafers           | `leather-loafers`   | nothing                                   | withdrawn: needs a model |
| Feet  | Sandals           | `rubber-sandals`    | nothing                                   | withdrawn: needs a model |
| Feet  | Running trainers  | `running-trainers`  | nothing                                   | withdrawn: needs a model |
| Feet  | Sports socks      | `sport-socks`       | nothing                                   | withdrawn: needs a model |
| Feet  | Thick socks       | `thick-socks`       | nothing                                   | withdrawn: needs a model |
| Feet  | Wellingtons       | `wellington-boots`  | nothing                                   | withdrawn: needs a model |
| Feet  | Work boots        | `work-boots`        | nothing                                   | withdrawn: needs a model |
| Hands | Bracelet          | `beaded-bracelet`   | nothing                                   | withdrawn: needs a model |
| Hands | Leather gloves    | `leather-gloves`    | nothing                                   | withdrawn: needs a model |
| Hands | Umbrella          | `rain-umbrella`     | placeholder: boxes and spheres in code    | withdrawn: fix the fit   |
| Hands | Rubber gloves     | `rubber-glove-pair` | nothing                                   | withdrawn: needs a model |
| Hands | Rubber gloves     | `rubber-gloves`     | placeholder: boxes and spheres in code    | withdrawn: fix the fit   |
| Hands | Fitness band      | `smart-band`        | nothing                                   | withdrawn: needs a model |
| Hands | Umbrella          | `umbrella-folding`  | nothing                                   | withdrawn: needs a model |
| Hands | Wool gloves       | `wool-gloves`       | nothing                                   | withdrawn: needs a model |
| Hands | Work gloves       | `work-gloves`       | nothing                                   | withdrawn: needs a model |
| Hands | Watch             | `wrist-watch`       | nothing                                   | withdrawn: needs a model |
| Head  | Bandana           | `bandana-tie`       | placeholder: "softHat" shape in code      | withdrawn: fix the fit   |
| Head  | Cap               | `baseball-cap`      | placeholder: "peakedCap" shape in code    | withdrawn: fix the fit   |
| Head  | Bucket hat        | `bucket-hat`        | placeholder: "brimHat" shape in code      | withdrawn: fix the fit   |
| Head  | Helmet            | `cycle-helmet`      | placeholder: "helmet" shape in code       | withdrawn: fix the fit   |
| Head  | Ear warmers       | `ear-warmers`       | placeholder: "bobbleHat" shape in code    | withdrawn: fix the fit   |
| Head  | Flat cap          | `flat-cap`          | placeholder: boxes and spheres in code    | withdrawn: fix the fit   |
| Head  | Flat cap          | `flat-cap-hat`      | placeholder: "peakedCap" shape in code    | withdrawn: fix the fit   |
| Head  | Big headphones    | `good-headphones`   | placeholder: boxes and spheres in code    | withdrawn: fix the fit   |
| Head  | Head wrap         | `head-wrap`         | placeholder: "softHat" shape in code      | withdrawn: fix the fit   |
| Head  | Paper crown       | `party-crown`       | placeholder: "crown" shape in code        | withdrawn: fix the fit   |
| Head  | Straw hat         | `straw-hat`         | placeholder: "brimHat" shape in code      | withdrawn: fix the fit   |
| Head  | Visor             | `visor-cap`         | placeholder: "visor" shape in code        | withdrawn: fix the fit   |
| Head  | Wide-brim hat     | `wide-brim-hat`     | placeholder: "brimHat" shape in code      | withdrawn: fix the fit   |
| Head  | Beanie            | `wool-beanie`       | placeholder: "bobbleHat" shape in code    | withdrawn: fix the fit   |
| Legs  | Cargo trousers    | `cargo-trousers`    | rigid shape in code, never shown          | withdrawn: fix the fit   |
| Legs  | Shorts            | `cotton-shorts`     | rigid shape in code, never shown          | withdrawn: fix the fit   |
| Legs  | Black jeans       | `jeans-black`       | rigid shape in code, never shown          | withdrawn: fix the fit   |
| Legs  | Blue jeans        | `jeans-blue`        | rigid shape in code, never shown          | withdrawn: fix the fit   |
| Legs  | Skirt             | `pleated-skirt`     | nothing                                   | withdrawn: needs a model |
| Legs  | Smart trousers    | `smart-trousers`    | rigid shape in code, never shown          | withdrawn: fix the fit   |
| Legs  | Swim shorts       | `swim-shorts`       | rigid shape in code, never shown          | withdrawn: fix the fit   |
| Legs  | Tracksuit bottoms | `tracksuit-bottoms` | rigid shape in code, never shown          | withdrawn: fix the fit   |
| Neck  | Beads             | `bead-necklace`     | nothing                                   | withdrawn: needs a model |
| Neck  | Bow tie           | `bow-tie`           | nothing                                   | withdrawn: needs a model |
| Neck  | Gold chain        | `gold-chain`        | placeholder: boxes and spheres in code    | withdrawn: fix the fit   |
| Neck  | Gold chain        | `gold-neck-chain`   | nothing                                   | withdrawn: needs a model |
| Neck  | Tie               | `neck-tie`          | nothing                                   | withdrawn: needs a model |
| Neck  | Locket            | `pendant-locket`    | nothing                                   | withdrawn: needs a model |
| Neck  | Silk scarf        | `silk-scarf`        | placeholder: "scarf" shape in code        | withdrawn: fix the fit   |
| Neck  | Silver chain      | `silver-chain`      | nothing                                   | withdrawn: needs a model |
| Neck  | Scarf             | `wool-scarf`        | placeholder: "scarf" shape in code        | withdrawn: fix the fit   |
