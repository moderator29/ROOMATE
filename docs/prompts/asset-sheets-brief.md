# The prompts to paste into ChatGPT: reference sheets, fifteen to an image

> Written 8 December, after the founder asked for prompts that generate the
> game's things in batches — tools, items, vehicles, street furniture — fifteen
> per image, on a grid, so each one can be cropped out and built.

## Read this first, because it changes what the sheets are for

ROOMATE's props are **not images and not downloaded models**. They are built in
code out of boxes, rounded boxes and cylinders. The sofa in the flat is seven
primitives in `apps/client/src/scene/props/kinds/living.ts`. That is why the
whole flat loads in a couple of hundred kilobytes and runs on a phone.

So a PNG of a toolbox does not become a toolbox in the game by itself. What
these sheets actually buy us, and it is a lot:

1. **Art direction, settled before the work.** Fifteen designed objects that
   already agree with each other on palette, chunkiness, scale and camera. I
   build the geometry from the picture instead of inventing the shape, and
   everything I build lands in the same family. This is the real win and it is
   free.
2. **A decision made once.** A sheet is something to approve or reject in one
   look, before any code exists, rather than a prop at a time after.
3. **Meshy, for the few that earn it.** A single cropped object on white can go
   through Image-to-3D at 15 credits. 222 credits remain and 198 are earmarked
   for the six civic characters, so that is **one** hero object, not a hundred.
   Treat 3D generation as something to top up for later, not the plan.

Everything below is reference. That is the honest pipeline and it still makes
the work much faster.

---

## How to use this file

Send **one batch per message**. Every message is the house style block, then
one batch block, pasted one after the other. The house style never changes —
that is what makes fifteen sheets look like one game instead of fifteen.

---

## The house style block — goes at the top of EVERY sheet request

=== COPY FROM HERE ===

You are an art director producing a reference sheet for a cosy stylised 3D
life-simulation game set in a flat and the city around it. The game's look is
chunky low-poly cartoon: simple rounded forms, flat matte colours, almost no
texture detail, soft even daylight, gentle contact shadows, nothing gritty and
nothing photoreal. Warm, friendly, a little toy-like. Think of well-made
wooden toys rather than realistic objects.

Produce ONE image containing EXACTLY FIFTEEN separate objects arranged on a
clean grid, five across and three down.

Grid and framing rules, all of which matter because each object will be cut out
of this image on its own:

- Pure plain white background, the same white behind every object.
- Even, generous gaps between objects. Nothing overlaps, nothing touches, and
  no object crosses into another cell.
- Each object fully inside its own cell, whole, nothing cropped at an edge.
- Every object drawn from the SAME three-quarter view, slightly above, same
  angle for all fifteen, so they read as one set.
- Consistent relative scale: a mug is small next to a chair, as it would be.
- Soft even studio lighting, no harsh shadows, no dramatic rim light.
- Absolutely NO text anywhere in the image. No labels, no captions, no numbers,
  no lettering on any object, no signage, no writing of any kind.
- No logos, no brands, no trademarks, no real products.
- Nothing that identifies a real country: no flags, no national colours used as
  a flag, no real road signs, no real currency symbols, no real place names.
- No people, no animals, no hands. Objects only.
- No drop shadow boxes, no cell borders, no grid lines, no watermark.

The objects for this sheet are listed below. Draw all fifteen, in this order,
reading left to right, top to bottom.

=== COPY TO HERE ===

---

## Batch 1 — hand tools and repair

=== COPY FROM HERE ===
1 claw hammer with a wooden handle. 2 flat screwdriver. 3 cross-head
screwdriver. 4 adjustable spanner. 5 pair of pliers. 6 hand saw. 7 tape measure
in a round case. 8 spirit level. 9 cordless drill. 10 open toolbox with a
handle. 11 paint roller on a handle. 12 paint tin, lid beside it. 13 paintbrush.
14 small step ladder, folded. 15 coil of thick cable.
=== COPY TO HERE ===

## Batch 2 — cleaning and chores

=== COPY FROM HERE ===
1 broom. 2 mop in a bucket. 3 dustpan and brush. 4 spray bottle of cleaner.
5 folded cloth. 6 washing-up sponge. 7 stack of three folded towels. 8 laundry
basket with clothes in it. 9 clothes-drying rack, open. 10 ironing board, open.
11 iron. 12 vacuum cleaner, upright. 13 tied rubbish bag. 14 kitchen bin with a
swing lid. 15 box of washing powder with no writing on it.
=== COPY TO HERE ===

## Batch 3 — kitchen and food

=== COPY FROM HERE ===
1 kettle. 2 toaster. 3 microwave. 4 frying pan. 5 saucepan with a lid. 6 chopping
board with a knife. 7 stack of three plates. 8 two mugs. 9 drinking glass.
10 cutlery: fork, knife, spoon together. 11 cafetiere. 12 mixing bowl with a
whisk. 13 plain paper grocery bag, full. 14 carton of milk with no writing on it.
15 loaf of bread on a board.
=== COPY TO HERE ===

## Batch 4 — street furniture

=== COPY FROM HERE ===
1 street lamp. 2 public bench. 3 street bin. 4 postbox, invented shape, no
markings. 5 fire hydrant, invented shape. 6 bus-stop shelter with a bench.
7 bicycle rack. 8 bollard. 9 traffic cone. 10 planter box with a small tree.
11 drain cover. 12 utility cabinet. 13 pedestrian crossing beacon on a pole,
plain lamp, no writing. 14 parking meter with a blank face. 15 low railing
section.
=== COPY TO HERE ===

## Batch 5 — the road itself

=== COPY FROM HERE ===
1 straight road section with a dashed centre line. 2 road corner section.
3 T-junction section. 4 crossroads section. 5 zebra crossing section. 6 kerb
section. 7 pavement slab section. 8 manhole in a road section. 9 speed bump.
10 road works barrier, striped, no writing. 11 traffic light on a pole.
12 blank round sign on a pole, no symbol. 13 blank triangular sign on a pole,
no symbol. 14 painted parking bay. 15 puddle on tarmac.
=== COPY TO HERE ===

## Batch 6 — vehicles

=== COPY FROM HERE ===
1 bicycle. 2 kick scooter. 3 small motorcycle. 4 tiny two-door city car.
5 hatchback. 6 saloon car. 7 estate car. 8 small SUV. 9 large SUV. 10 pickup
truck. 11 panel van. 12 box delivery truck. 13 city bus. 14 black taxi-style
car with a roof light, no writing. 15 moving trolley with boxes on it.
All vehicles plain single colours, no number plates, no writing, no badges, no
brand shapes.
=== COPY TO HERE ===

## Batch 7 — shop and market

=== COPY FROM HERE ===
1 shop counter. 2 till. 3 shelving unit with plain boxes. 4 wire shopping
basket. 5 shopping trolley. 6 market stall with a striped awning. 7 crate of
apples. 8 crate of vegetables. 9 hanging scales. 10 stack of cardboard boxes.
11 sack trolley. 12 chest freezer with a glass lid. 13 drinks fridge with a
glass door, plain bottles inside. 14 blank price sign on a small stand.
15 rolled-up awning.
=== COPY TO HERE ===

## Batch 8 — bedroom and personal clutter

=== COPY FROM HERE ===
1 single bed with a duvet. 2 bedside table. 3 table lamp. 4 alarm clock with a
blank face. 5 open wardrobe with hanging clothes. 6 chest of drawers. 7 full
laundry pile. 8 pair of slippers. 9 backpack. 10 holdall bag. 11 stack of books.
12 framed picture, abstract shapes only. 13 potted plant. 14 wall mirror.
15 beanbag.
=== COPY TO HERE ===

## Batch 9 — electronics and entertainment

=== COPY FROM HERE ===
1 flat television on a stand. 2 games console with a controller. 3 laptop, open.
4 desktop computer with a monitor. 5 mobile phone. 6 headphones. 7 small
bluetooth speaker. 8 tall speaker. 9 radio. 10 record player. 11 stack of
records. 12 electric fan. 13 desk lamp. 14 extension lead with a trailing cable.
15 wall clock with a blank face.
=== COPY TO HERE ===

## Batch 10 — outdoors, balcony and park

=== COPY FROM HERE ===
1 folding garden chair. 2 small round garden table. 3 parasol, open. 4 window
box with flowers. 5 watering can. 6 bag of soil. 7 garden hose on a reel.
8 barbecue. 9 picnic blanket, folded. 10 park tree. 11 park bush. 12 small
fountain. 13 swing set. 14 slide. 15 low park fence section.
=== COPY TO HERE ===

## Batch 11 — things a raccoon wears

=== COPY FROM HERE ===
Fifteen garments laid out flat and empty, nobody wearing them, same three-
quarter view throughout. 1 plain t-shirt. 2 hooded top. 3 knitted jumper.
4 denim jacket. 5 raincoat. 6 puffer coat. 7 work overalls. 8 apron.
9 high-visibility vest, plain, no writing. 10 shorts. 11 jeans. 12 tracksuit
bottoms. 13 baseball cap. 14 woolly hat. 15 scarf.
No writing, no logos, no graphics printed on any garment.
=== COPY TO HERE ===

## Batch 12 — the flat's small clutter

=== COPY FROM HERE ===
1 fruit bowl with fruit. 2 cereal box with no writing. 3 tin can with a blank
label. 4 glass jar with a lid. 5 roll of kitchen paper. 6 bar of soap in a dish.
7 toothbrush in a cup. 8 toilet roll. 9 pinboard with blank notes pinned to it.
10 key hook with keys. 11 wallet. 12 small cactus in a pot. 13 candle.
14 board game box with a blank lid. 15 pile of unopened post, blank envelopes.
=== COPY TO HERE ===

---

## A note on characters, which do NOT go on a grid

Do not put raccoon characters on a fifteen-up sheet. A character has to go
through Meshy as a single full-body front-facing T-pose on white, and that pose
is the whole reason a model comes back rigged and able to walk. A character in
a grid cell is 33 credits wasted.

The character prompts live in `docs/prompts/civic-cast-brief.md` and are already
written. Use that file for anyone who walks and talks; use this file for
everything that sits still.

## When the sheets come back

1. Send them over. I check each sheet for text, logos and anything that places
   it in a real country **before** anything is built — those are the three
   things that fail our own guards.
2. Crop each object out on white, name it after the thing it is, and it goes in
   `docs/refs/props/` beside the batch it came from.
3. I build the geometry in code from the picture, in the same chunky primitive
   style as the flat, and the sheet becomes the thing I check the result
   against.
4. Anything that genuinely needs to be a model rather than primitives gets
   flagged to you with its credit cost, one at a time. Nothing goes through
   Meshy without you saying yes.
