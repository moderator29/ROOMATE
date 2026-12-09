# The returned sheets, cell by cell — 9 December

Ten unique sheets came back (two arrived twice). Every cell was checked
against the slot list that asked for it. This file records what passed,
what did not, and why — so a lane building from a sheet knows which
cells it may trust.

**Five sheets pass and are ready to build from. Two need a re-run. Three
cells across the set break the no-logo / no-country rule and must not be
reproduced in geometry whatever the sheet shows.**

---

## Pass — build from these

### `batch-B-speech-containers.png` — 15 of 15
Every container is empty, as asked. Tails, cloud, spiky shout, dashed
whisper, scalloped, hexagonal, notched, banner and circle all present and
distinct. No text anywhere, interiors clear enough to set two short lines
of Baloo 2 in at runtime. Nothing to fix.

### `batch-C-floor-marks.png` — 15 of 15
All fifteen read top-down and all but three are radially symmetric, which
is what the fixed 45-degree yaw needs. Correct order, including #15
`sulking`.

*One qualification for whoever builds these.* The slot list asked that
the very centre of each mark be left clear or faint, because a raccoon
stands there. Three marks fill their centre: #4 the cleaning spiral, #5
the mess blotch, and #11 the game lattice. Build those three with the
centre opened out, or they will read as a puddle under the character
rather than a mark around them.

Colours on the sheet are more saturated than `PALETTE`. That is fine —
the sheet is a drawing guide. `packages/content/src/floorMarks.ts`
already fixes the nine real colours, every one of them already in
`PALETTE` or `PROPS`, so the set still costs nine instanced draw calls
once and every copy after the first is free.

### `batch-2B-townsfolk.png` — 20 of 20. The strongest sheet of the set.
No raccoons, which was the rule that mattered most here. Build, height,
age and bearing genuinely vary, so a crowd assembled from these will not
read as cloned — which is the whole point, given `CrowdHeadShape` has
three kinds and `CROWD_KINDS` four with no reference art until now.

Two deliberate departures from the brief, both improvements: several
figures are mid-action rather than in the one neutral pose, which reads
better as crowd reference; and the dog has a collar but no lead, which
matters not at all.

### `batch-2D-park-and-square.png` — 20 of 20
All twenty jobs answered. **The noticeboard at #12 came back genuinely
blank** — no writing, no letter-like marks — which is the cell most
likely to have failed. `recreation` is a `DistrictKind` with no instance;
this is the sheet that unblocks it.

### `batch-2E-clothes-worn.png` — 20 of 20
The mannequin is identical and featureless in all twenty cells, no face,
no species, so cut, drape and length read cleanly. No writing on any
garment. This is the first time the five workwear ids in data have been
drawn on a body at all.

---

## Re-run these two

### `batch-A-reaction-marks-REDO.png`
Three faults, one of them serious.

**Cells 3 and 4 came back as literal typographic characters** — an "!"
and a "?" set in a typeface, not drawn shapes. The slot list asked
specifically for "a tapered bar above a dot — a shape, not a typographic
character" and "a curved hook above a dot — again a drawn shape, not a
letter". This is not pedantry: a glyph is a language and a language is a
country, which is the rule `CLAUDE.md` §5 exists to hold, and it is the
same question still open on the lift buttons and door numbers.

Cell 14 is wrong: a rising signal arc, where the brief asked for three
stacked curved lines like a closed eye turned up at the ends, meaning
laughter. Cell 10 has five stars where the brief said four.

### `batch-D-chip-icons-REDO.png`
**The hands are human** — five fingers, human skin tone, in a game whose
entire cast is raccoons. The brief allowed "simple mitten-shaped hand
silhouettes" and got anatomical hands at cells 1, 6, 7 and 9.

Cell 11, apologise, came back as an upward signal arc; the brief asked
for a soft downward-curving crescent above a dot, which is a lowered brow
and reads as contrition rather than connectivity. Cells 4 and 14 are also
near-identical to each other.

---

## Three cells that must not be reproduced, whatever the sheet shows

1. **`batch-2A` cell 20** — the waste bin carries a **recycling symbol**.
   That is a real standardised mark. Build the bin without it.
2. **`bonus-games-room-and-living`** — the dartboard carries a standard
   board face. Invent a target, or leave the cell unbuilt.
3. **`batch-2A` cell 2** — the drinks machine closely resembles a real
   espresso machine type, where the brief asked for an invented one.
   Loosen it when it becomes geometry.

---

## A style note that applies to 2A, 2D and both bonus sheets

These four came back as glossy, soft-shadowed three-dimensional renders
— specular highlights, ambient occlusion, the mobile-game-icon look —
where the brief asked for flat matte colour with no gloss and no
gradients. `docs/GRAPHICS.md` §0 governs and forbids that look.

For a **reference sheet** this is tolerable, because every one of these
becomes code-built geometry from `shapes.tsx` and we choose the materials
ourselves. It is recorded here so that no lane mistakes these sheets for
a colour or material target. Take the silhouette, the proportion and the
kit list. Leave the rendering.

---

## The two bonus sheets

`bonus-games-room-and-living.png` and `bonus-venue-entertainment.png`
were not asked for by any slot list — the image model produced them on
its own. They are genuinely useful: pool, darts, foosball, a jukebox, a
popcorn machine, stage lighting, a rope barrier, a fireplace, a folding
screen, beanbags and a clothes rail all serve directive 2 §12's indoor
entertainment, which currently has a `DistrictKind` and no instance.

Treat them as a found resource, subject to the same three rules above.

---

## Four more sheets — 9 December, evening

- `2026-12-09-clothes-items.png`: fifteen garments as loose items (tee,
  hoodie, knit jumper, denim jacket, raincoat, puffer, dungarees, apron,
  hi-vis vest, shorts, jeans, track pants, cap, beanie, scarf). No
  writing. **Build from:** Create Your Raccoon's Style and Accessories
  rows, the wardrobe, and the clothing stall's stock.
- `2026-12-09-tools-kit.png`: fifteen tools (hammer, two screwdrivers,
  adjustable spanner, pliers, saw, tape measure, spirit level, drill,
  toolbox, roller, paint tin, brush, step ladder, hose). No writing.
  **Build from:** the hardware stall's stock, and tools the player
  carries and uses on fix-it chores.
- `2026-12-09-school-kit.png`: **reference only, with care.** It carries
  baked words ("SCHOOL", "SCHOOL BUS", "ERASER", "TEST", "ABC") and a
  globe showing real continents. None of that may be reproduced in
  geometry or texture. Cut and colour are usable for a future school
  place; the text is not.
- `2026-12-09-glossy-icons-render-2.png`: a second render of the glossy
  3D icon set (`batch-A-rerun-glyphs-STILL-TYPED.png`). The same twenty
  symbols. The question mark, exclamation mark and X are typographic
  glyphs; see the earlier note on that sheet.

**Every sheet in this folder now has an owner building from it.** See
`docs/HANDOFF.md` section 3.

---

## Eleven more sheets — 9 December, night

The founder's instruction with them: use every one, each in its own area.

| Sheet | Area it builds | Cells to change before building |
|---|---|---|
| `2026-12-09-clinic-kit.png` | The hospital: building, reception, exam bed, curtains, monitor, wheelchair, drip stand, medicine cabinet, first-aid case, trolley, pills, thermometer, syringe, stethoscope, sanitiser, ward bed, scales, bin, waiting seats | **The red/blue cross is a protected emblem and may not be reproduced.** Use our own heart or rounded-square plus. **"CLINIC" is baked text**, so the sign stays blank or uses runtime signage. The biohazard symbol on the bin goes. "36.6°C" on the thermometer goes. |
| `2026-12-09-public-office-kit.png` | A civic/services office (bank-like counter, queue barrier, ticket kiosk, water cooler, noticeboard, filing, printer, desks, binders, a service window, extinguisher) | "CUSTOMER SERVICE" and "PUBLIC SERVICES" are baked text, so the signs stay blank. The pillared-building emblem goes. |
| `2026-12-09-mess-and-repairs-kit.png` | The flat's chores and breakdowns: dirty dishes, overflowing bin, spill, rubbish pile, laundry, dripping tap, cracked window, burst pipe, damp stain, broken chair, torn sofa, blown bulb, unmade bed, dirty pans, muddy footprints | None. Every cell is a game state, a thing to clean or fix. |
| `2026-12-09-garden-kit.png` | The square, the park, a balcony or yard: folding chair, table, parasol, planter, watering can, soil bag, hose reel, barbecue, picnic blanket, tree, bush, fountain, swing, slide, fence | None. |
| `2026-12-09-electronics-kit.png` | The flat and the venue: TV, console, controller, headphones, speakers, laptop, tablet, phone, camera, boombox, mic, projector, remote, arcade cabinet, photo frame | The console's silhouette is close to a real branded product; make it generic. No logos. |
| `2026-12-09-bedroom-kit.png` | Each flatmate's room: bed, bedside table, lamp, alarm clock, wardrobe, chest of drawers, laundry basket, slippers, backpack, duffel, books, picture, plant, mirror, beanbag | None. |
| `2026-12-09-shop-and-market-kit.png` | Grocer, corner shop, market stalls: checkout, till, shelving, basket, trolley, fruit stall, crates, scales, boxes, sack truck, chest freezer, drinks fridge, A-board (blank), awning roll | None. |
| `2026-12-09-roads-kit.png` | **Roads**: straight, curve, T, crossroads, zebra crossing, kerb, paving, manhole, speed bump, barrier, traffic lights, blank round sign, blank triangle sign, parking bay, puddle | Signs are blank, so keep them blank. |
| `2026-12-09-street-furniture-kit.png` | Every street: lamp post, bench, bin, post box, hydrant, bus shelter, bike rack, bollard, cone, tree planter, drain, utility box, beacon, parking meter, railing | The post box shape must not read as one country's; keep it generic. |
| `2026-12-09-kitchen-kit.png` | The flat's kitchen and the larder: kettle, toaster, microwave, frying pan, saucepan, board and knife, plates, mugs, glass, cutlery, cafetière, mixing bowl, grocery bag, milk carton, bread | None. |
| `2026-12-09-cleaning-kit.png` | Chores: broom, mop and bucket, dustpan, spray, cloth, sponge, towels, laundry basket, drying rack, ironing board, iron, vacuum, bin bag, pedal bin, storage box | None. |

The school kit (above) is now in scope too: the founder asked for a school.
The same rule stands: none of its baked words and no real-continent globe.
