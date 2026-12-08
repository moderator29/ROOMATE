# The prompts to paste into ChatGPT: reference sheets, fifteen to an image

> **Thirty sheets. Fifteen objects each. 450 things.**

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

## Before the first sheet: anchor it to OUR game, not to a style description

Words alone will not hold a look across thirty sheets. **Attach a screenshot of
the game itself to the first message of every new chat**, with this line above
the house style block:

> Here is a screenshot of the game these objects are for. Match its look: the
> flatness of the colours, the chunkiness of the forms, the softness of the
> light, the amount of detail. Ignore the interface overlay at the edges of the
> screenshot; only the room and its furniture matter. Everything you draw
> should look like it belongs in this room.

Use `docs/screens/sitting/chair-desktop.png`. It shows the flat, the furniture
and the palette in one frame.

**This is the single biggest thing that decides whether the sheets are usable.**
What we have already was built against the founder's green apartment references,
so it matches the game's camera, palette and scale. A sheet generated from a
text description alone will drift from that, and a drifting sheet is worse than
no sheet — it pulls every prop built from it out of the family. Anchor it.

---

## How to use this file

Send **one batch per message**. Every message is the house style block, then
one batch block, pasted one after the other. The house style never changes —
that is what makes thirty sheets look like one game instead of thirty.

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


## Batch 13 — mess, damage and things that need fixing

> A chore game needs the dirty version as much as the clean one. These are the
> states a prop is in before somebody deals with it.

=== COPY FROM HERE ===
1 sink piled with dirty dishes. 2 overflowing kitchen bin. 3 spilled drink in a
puddle with a fallen cup. 4 scattered rubbish on the floor. 5 pile of dirty
laundry. 6 dripping tap with a puddle under it. 7 cracked window pane. 8 burst
pipe spraying water. 9 damp patch on a wall. 10 broken chair with a snapped leg.
11 ripped sofa cushion with stuffing out. 12 blown light bulb hanging from a
flex. 13 unmade bed, duvet half off. 14 stack of unwashed pans. 15 muddy
footprints across a floor section.
=== COPY TO HERE ===

## Batch 14 — the civic front desk

> For the invented civic body. Plain, bureaucratic, faintly funny. No real
> force, no uniform, no crest, nothing anyone can place on a map.

=== COPY FROM HERE ===
1 tall front counter with a hatch. 2 hard waiting bench. 3 ticket-number
dispenser with a blank display. 4 filing cabinet, one drawer open. 5 tall stack
of paper files. 6 clipboard with a blank form. 7 rubber stamp and ink pad.
8 wire in-tray stacked with papers. 9 desk bell. 10 office swivel chair.
11 water cooler. 12 battered coffee machine. 13 noticeboard with blank notices.
14 blank sign hanging on chains from a ceiling. 15 rope barrier on two posts.
=== COPY TO HERE ===

## Batch 15 — the clinic

=== COPY FROM HERE ===
1 examination bed with a paper roll. 2 wheeled stool. 3 blood-pressure cuff on a
stand. 4 weighing scales. 5 height measure on a wall. 6 medicine cabinet with
glass doors. 7 tray of small bottles. 8 box of plasters with a blank lid.
9 roll of bandage. 10 thermometer. 11 crutches. 12 wheelchair. 13 drip stand on
wheels. 14 waiting-room chair row of three. 15 hand-gel dispenser on a wall
bracket.
=== COPY TO HERE ===

## Batch 16 — the school

=== COPY FROM HERE ===
1 school desk with a chair. 2 teacher's desk. 3 blank blackboard on a stand.
4 blank whiteboard on a wall. 5 globe on a stand. 6 pile of exercise books.
7 pencil case with pencils. 8 backpack, open. 9 wall of small lockers.
10 science bench with a sink. 11 microscope. 12 set of coloured beakers.
13 wall map of an invented coastline, no writing. 14 gym vaulting horse.
15 stack of gym mats.
=== COPY TO HERE ===

## Batch 17 — the night out

=== COPY FROM HERE ===
1 bar counter. 2 row of three bar stools. 3 shelf of plain bottles behind a bar.
4 beer pump with blank handles. 5 round cafe table. 6 cocktail glass.
7 pint glass. 8 bowl of snacks. 9 DJ booth with a mixing desk. 10 pair of large
speakers on stands. 11 disco ball. 12 coloured stage light on a stand.
13 dance floor section with light panels. 14 cloakroom rail hung with coats.
15 rope barrier with a stanchion.
=== COPY TO HERE ===

## Batch 18 — the gym

=== COPY FROM HERE ===
1 treadmill. 2 exercise bike. 3 rowing machine. 4 weight bench. 5 rack of
dumbbells. 6 barbell on a rack. 7 kettlebell. 8 skipping rope. 9 yoga mat,
rolled. 10 punching bag on a stand. 11 medicine ball. 12 water bottle. 13 towel
on a rail. 14 full-length mirror on a wall. 15 locker bench.
=== COPY TO HERE ===

## Batch 19 — the cafe and the restaurant

=== COPY FROM HERE ===
1 espresso machine. 2 coffee grinder. 3 cake display case. 4 cafe counter with a
till. 5 small round table with two chairs. 6 outdoor cafe table with a parasol.
7 menu board, blank. 8 tray with cups. 9 teapot. 10 sugar bowl and milk jug.
11 restaurant table laid for two. 12 waiter's order pad. 13 pass-through hatch
to a kitchen. 14 commercial oven. 15 stack of serving trays.
=== COPY TO HERE ===

## Batch 20 — work and the building site

=== COPY FROM HERE ===
1 wheelbarrow. 2 cement mixer. 3 stack of bricks. 4 bag of cement. 5 scaffolding
section. 6 extending ladder. 7 hard hat. 8 work gloves. 9 pneumatic drill.
10 shovel. 11 pickaxe. 12 plank stack. 13 portable site cabin. 14 skip full of
rubble. 15 road-works light on a stand.
=== COPY TO HERE ===

## Batch 21 — the office and admin

=== COPY FROM HERE ===
1 office desk. 2 office chair. 3 desktop computer with two monitors.
4 printer. 5 shredder. 6 whiteboard on wheels, blank. 7 meeting table with four
chairs. 8 projector on a ceiling mount. 9 water dispenser. 10 stationery pot.
11 ring binder. 12 archive box. 13 wall of pigeonholes. 14 desk phone.
15 swipe-card reader on a wall, blank.
=== COPY TO HERE ===

## Batch 22 — the laundrette and the barber

=== COPY FROM HERE ===
1 row of three washing machines. 2 industrial tumble dryer. 3 folding table.
4 laundry trolley on wheels. 5 coin machine with a blank face. 6 plastic chair
row. 7 barber chair. 8 salon mirror station. 9 backwash basin. 10 trolley of
scissors and combs. 11 hairdryer on a hook. 12 shelf of plain bottles.
13 towel stack. 14 striped barber pole, no writing. 15 broom and swept hair.
=== COPY TO HERE ===

## Batch 23 — food, in detail

=== COPY FROM HERE ===
1 bunch of bananas. 2 apple. 3 orange. 4 bunch of carrots. 5 head of broccoli.
6 tomato. 7 potato. 8 whole fish on a board. 9 raw chicken on a tray. 10 wedge
of cheese. 11 carton of eggs. 12 bowl of rice. 13 bowl of noodles. 14 plate of
pasta. 15 slice of cake on a plate.
=== COPY TO HERE ===

## Batch 24 — takeaway and convenience

=== COPY FROM HERE ===
1 pizza box, closed. 2 pizza, whole, on a board. 3 burger in a wrapper.
4 paper chip cone. 5 noodle takeaway box. 6 paper coffee cup with a lid.
7 fizzy drink can, blank. 8 water bottle. 9 crisp packet, blank. 10 chocolate
bar, blank wrapper. 11 ice cream cone. 12 sandwich in a triangular pack.
13 insulated delivery bag. 14 paper bag with handles. 15 stack of napkins.
=== COPY TO HERE ===

## Batch 25 — hobbies and personality

=== COPY FROM HERE ===
1 acoustic guitar. 2 electric guitar with a small amp. 3 keyboard on a stand.
4 drum kit. 5 easel with a blank canvas. 6 paint palette and brushes.
7 sewing machine. 8 basket of wool with knitting needles. 9 chess set mid-game.
10 pack of cards fanned out. 11 skateboard. 12 football. 13 basketball.
14 fishing rod and tackle box. 15 camera on a tripod.
=== COPY TO HERE ===

## Batch 26 — the bathroom

=== COPY FROM HERE ===
1 bathtub. 2 shower cubicle. 3 toilet. 4 pedestal basin. 5 bathroom cabinet with
a mirror. 6 towel rail with towels. 7 shower curtain on a rail. 8 bath mat.
9 toilet brush in a holder. 10 bin with a pedal. 11 shelf of plain bottles.
12 rubber duck. 13 weighing scales. 14 laundry hamper. 15 extractor fan on a
wall.
=== COPY TO HERE ===

## Batch 27 — moving in and flat-pack

=== COPY FROM HERE ===
1 flat-pack box, unopened. 2 flat-pack panels laid out with screws. 3 allen key.
4 half-built shelf unit. 5 stack of moving boxes, taped. 6 open moving box with
things in it. 7 bubble wrap roll. 8 packing tape gun. 9 sack trolley with boxes.
10 rolled carpet. 11 mattress leaning against a wall. 12 dust sheet over
furniture. 13 removal van, rear doors open. 14 pile of old newspapers.
15 stack of empty picture frames.
=== COPY TO HERE ===

## Batch 28 — the weather and the time of day

=== COPY FROM HERE ===
1 umbrella, open. 2 umbrella, closed. 3 wellington boots. 4 puddle with ripples.
5 drift of fallen leaves. 6 patch of snow. 7 snowman. 8 icicles on a ledge.
9 electric heater. 10 hot water bottle. 11 desk fan. 12 sun lounger. 13 string
of outdoor festoon lights. 14 lit candle in a holder. 15 torch, switched on.
=== COPY TO HERE ===

## Batch 29 — the party and the occasion

=== COPY FROM HERE ===
1 birthday cake with candles. 2 bunch of balloons. 3 string of bunting, plain
colours. 4 wrapped present with a bow. 5 party hat. 6 bowl of punch with a ladle.
7 paper plates and cups stacked. 8 streamers hanging. 9 piñata. 10 folding
trestle table. 11 cool box with ice. 12 portable speaker on a chair.
13 confetti scattered on a floor section. 14 stack of pizza boxes. 15 morning
after: tipped-over cups and a sagging balloon.
=== COPY TO HERE ===

## Batch 30 — pets and small life

=== COPY FROM HERE ===
1 cat. 2 dog. 3 pet bed. 4 food and water bowls. 5 scratching post. 6 bird in a
cage. 7 fish tank with fish. 8 hamster in a wheel. 9 litter tray. 10 lead and
collar hanging on a hook. 11 bag of pet food, blank. 12 chew toy. 13 pigeon.
14 sparrow. 15 houseplant with a cat sitting beside it.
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

## A mistake worth not repeating

The first nine sheets came back in one message and **four of them were saved one filename out of step** — the tools image landed as `sheet-04-street-furniture.png`, the street furniture as `sheet-03-kitchen.png`, and so on down the line. Nobody noticed for an hour. A lane was briefed to rebuild the kitchen against a sheet of lamp posts and bollards, and a long argument about a postbox and a hydrant was held against a file that did not draw either.

**So: when a batch of sheets arrives, open every single one and name it from what is actually in it.** Never from the order they arrived in. It costs a minute and it cost an hour.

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
