# Glasswharf: the plaza complex in Tower Quay

**Since 14 December late night, the mall interior is Lane 20's** (`docs/LANES.md`, "Three machines and twenty-four lanes"): the atrium, floors, escalators, lifts, the food court hall, the cinema lobby and the services. Lane 11 keeps the plaza outside and the brands in their units: each shop, counter and restaurant fitted into Lane 20's unit slots, the way R-31 has it for Lane 10's shopfronts. Where this plan has Lane 11 building part of the mall's inside, read Lane 20. The unit list, the brand flows and the plaza stay this plan's.

Lane 11, 14 December 2026, night. The plan written before building, as `docs/LANES.md` asks. The founder named a plaza complex and a fried-chicken counter as the kind of place he wants: "brand shops restaurants there should complex plaza … things loaded and characters as workers there … car park garage etc levels".

**Name.** The complex is **Glasswharf**. The open square in front of it is **Glasswharf Plaza**. Both names are invented and global, and both are checked against `docs/world/NAMING.md`. Tower Quay is on the river, and the podium is mostly glass.

**References.**

- `ref-skyline-boulevard.jpg`: the curved dark-glass podium on the left, with low glass pavilions and a car-park portal at street level, trees and planters on the pavement, and the boulevard beside it. This is the massing and the street edge.
- `ref-plaza-signage.jpg`, `ref-plaza-bollards.jpg`, `ref-plaza-car.jpg`: large pale stone slabs with dark joints, inset drains, bollards, planters with trees, signage pillars, shopfronts with their own signs, and a car at the kerb. This is the ground and the furniture. **The ground is the hero**, as the founder said.
- `ref-night-corner-cafe.jpg`: warm shopfront light, lit awnings, signs that glow, wet stone reflecting it. This is the night.
- `ref-six-category-board.jpg`, the "commercial district and public space" category: glass buildings, shops, planted areas, and roads and people sharing one space.

What we take from them: their quality, density and order. Not their look, names or assets. Our raccoons, our brands, our warm everyday city.

**Would anyone tell it is a life-sim?** The test for every frame. It fails if a shop is an empty box with a sign, the ground is a flat colour, the podium is shorter than its storeys, a counter has nobody behind it, or a food court has no trays.

---

## 1. Massing and levels

The site is a 140 x 90 m Tower Quay block on the boulevard's north side. The river walk is behind it. Storey heights are 5.5 m on every public level (the accepted mall storey, 14 December night); the car park follows `docs/BUILD-FLOW.md` ruling 2.

| Level                    | Height | What is there                                                                                                                                                                                                                                                                       |
| ------------------------ | ------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **B2**                   | 3.0 m  | Car park: about 160 bays, the up and down ramps, two lift and stair cores, a plant room                                                                                                                                                                                             |
| **B1**                   | 3.0 m  | Car park: about 150 bays, the pay stations, EV bays, motorbike bays, a bike room, a trolley bay at the lift lobby, service yard access                                                                                                                                              |
| **L0, street and plaza** | 5.5 m  | West: **Glasswharf Plaza**, open, on the car-park deck. East: the podium's ground floor, with the atrium, Aisle Nine, Fullbar, Laceway, the Copperhold branch and its all-hours cash-machine lobby, a Grindshift kiosk at the doors, the info desk, toilets and the security office |
| **L1**                   | 5.5 m  | Mirror Test, Velvet Hour, a Well Kept branch, a Short Back branch, seating islands round the atrium void, and baby change                                                                                                                                                           |
| **L2, the top floor**    | 5.5 m  | **Forkyard food court** and **Quiet Please cinema**. A roof terrace off the food court looks over the boulevard and the skyline                                                                                                                                                     |
| **Roof**                 |        | The cinema's screen boxes rise above the parapet as solid volumes, beside plant, cooling units, a lift overrun and solar panels (ruling 2: roofs carry things)                                                                                                                      |

The podium is a 90 x 60 m footprint, 16.5 m tall above the plaza (three 5.5 m storeys, the mall storey Lane 20 built to). It has a curved glass corner on the plaza side, the reference's silhouette. Its glass curtain wall has mullions, a stone base band and a deep canopy over the main doors. A full-height media wall on the boulevard corner plays our own brands' adverts. Its colours are taken from each brand palette.

**Lane 10 builds the shell** with the building kit (`content/building/kit.ts`, not merged yet): the podium, both car-park levels, the ramps, the cores, the atrium void and its escalator wells, and the roofline. **Lane 11 fills the units** (ruling R-31): the kit owns a shopfront slot, and Lane 11's shopfront and interior modules drop into it. Neither lane edits the other's files. Until the kit lands, Lane 11 builds the units against a slot interface of its own (width, depth, height, door side), named the same as the kit's will be, and notes the seam in each hand-back.

## 2. The units

Each unit names its brand from `packages/content/src/brands/`. The sizes come from the brand's `format`.

| Level | Unit      | Brand            | Size (m) | Notes                                                                                                                                                                               |
| ----- | --------- | ---------------- | -------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| L0    | East wing | Aisle Nine       | 36 x 24  | Trolley bay at the door, 8 aisles plus a produce island, a deli counter, 4 staffed tills and 2 self-checkouts, a stockroom behind the plastic strip curtain, a lift to the car park |
| L0    | A1        | Fullbar          | 12 x 16  | Demo tables with phones on tethers, a wall of screens all on, a repair bench behind glass                                                                                           |
| L0    | A2        | Laceway          | 12 x 16  | Lit shoe wall, fitting bench, a short running-track floor strip, a stockroom door with a size sticker chart                                                                         |
| L0    | A3        | Copperhold       | 9 x 12   | Two teller windows behind glass, an advisor desk, a queue barrier, and a lobby of 3 cash machines open all hours                                                                    |
| L0    | Atrium    | Grindshift kiosk | 6 x 6    | Island counter, grinder, cup stacks, a stand-up ledge                                                                                                                               |
| L1    | B1        | Mirror Test      | 18 x 16  | Rails, tables of folded knits, 4 fitting rooms with curtains and a mirror, mannequins in the window                                                                                 |
| L1    | B2        | Velvet Hour      | 10 x 14  | Tester bars, bulb-ringed mirrors, a makeover chair                                                                                                                                  |
| L1    | B3        | Well Kept        | 10 x 14  | Shelves, a counter, a consulting room door, a leaf sign (never a cross)                                                                                                             |
| L1    | B4        | Short Back       | 8 x 12   | Three chairs, mirrors, a waiting bench, a hot-towel cabinet                                                                                                                         |
| L2    | Hall      | Forkyard         | 40 x 28  | 8 counters, about 200 seats in mixed tables, a tray return, bins sorted three ways, hanging directory boards                                                                        |
| L2    | C1        | Quiet Please     | 30 x 28  | Lobby, box office, snack counter, usher podium, 3 screens (screen 1 playable first: 8 rows of 12 seats, a stepped floor, a real screen showing our own trailers)                    |

Forkyard's 8 counters, each 7 m wide and 5 m deep with a kitchen behind:
Crumbcoat, Bunline, Doughwheel, Long Pull, Pearlwell, Pulp Mill, Drip Theory and Grindshift. That is the `tenants` list in the data.

## 3. Glasswharf Plaza: the ground and everything on it

Lane 2 supplies the shared ground materials (stone slabs, asphalt, kerbs, drains, under the render pipeline). Lane 11 lays out the plaza and builds what stands on it.

- **Ground:** 1200 x 600 mm pale stone slabs, laid stretcher bond with dark 8 mm joints. A darker stone band marks the walking line. Linear slot drains run along each fall line. A granite kerb 0.14 m high meets the boulevard, with tactile paving at both crossings and a dropped kerb at the drop-off lay-by. There are a few stains, a patched slab and a manhole cover, because a built plaza has them.
- **Edge to the road:** stainless bollards at 1.5 m centres along the kerb, removable ones at the service gate, and a drop-off lay-by for taxis and cars (Lane 12).
- **Planters:** six large raised stone planters, each with a young tree, low grasses and an uplight. Each one has a long stone bench built into its side.
- **The water feature:** a flush grid of 5 x 4 jets set in the slabs, so it is walkable when off. It runs on a cycle: jets rise in waves and then go quiet. There is a stone rill along its edge, lit from below at night. Its sound is water on stone, louder close up. Young raccoons run through it on hot days.
- **Signage:** two lit wayfinding pillars with pictograms (car park, toilets, lifts, taxis) and the Glasswharf directory listing every brand by level. There is a Forkyard totem at the corner. Each podium shopfront facing the plaza carries its own sign, in the brand's own style.
- **Car-park entrances:** a glass pavilion with stairs and a lift down to B1 and B2, as in the reference. The vehicle ramp portal sits at the plaza's east edge, with a height bar, a barrier, a ticket machine and a "spaces free" sign showing a live count (Lane 12's car-park state).
- **Small things:** bike racks, three-way bins, a newspaper kiosk, a coffee cart on weekdays, lamp columns on a 20 m rhythm, a bus stop with a shelter and a timetable screen, and CCTV poles. A security guard walks a loop.
- **Night:** the podium glass glows warm from inside. Brand signs light by their own `light` field (halo, lightbox, neon). The planters are uplit, the water is lit from below, and the pillars are backlit. Wet slabs reflect all of it after rain.

## 4. The flows, step by step

**Drive in and park** (Lane 12 owns the car and the fee; Lane 11 owns the destination):

1. Ramp.
2. Barrier and ticket.
3. Find a bay. The level signs show the free count.
4. Park and get out. The lift lobby is lit and has a trolley bay.
5. Take the lift to L0.
6. On leaving, pay at the station. The fee is honest and shown before you pay.

**Eat at Forkyard:**

1. Escalator to L2. The directory boards show every counter's menu and price.
2. Choose a counter and join its queue. Customers queue in a line on floor marks (Lane 1's people-in-a-place).
3. Order at the till screen, which is tinted the brand's colour on the neutral base (Lane 5). The price comes from the brand menu through `buyAtVenue`. **The purchase is announced only after the wallet transaction succeeds.**
4. Get a receipt with a number, and wait. The wait depends on what was ordered (a drink is quick, a box meal takes a little longer). The number is called on the screen above the counter.
5. Collect a tray with the food, a cup, napkins and a straw.
6. Find a seat (seat first, density cap).
7. Eat. A menu line is a food. Its needs effect comes from the larder's ready-made and drink defaults, extended to brand lines.
8. Clear the tray at the tray return, sorting into three bins. A small humour line if you leave it on the table.

**See a film at Quiet Please:**

1. Box office.
2. Buy a ticket or a recliner seat (a service line).
3. Snack counter.
4. The usher tears the ticket.
5. Screen 1. Sit in your seat. The lights dim and our own trailer plays.
6. The film runs as a short cinematic, and the sim clock moves by the film's minutes, the way sleep is skipped.
7. Leave by the exit corridor, back into the lobby.

**Shop at Aisle Nine:**

1. Trolley or basket.
2. Browse the aisles.
3. Pick from the shelf through the counter screen.
4. Queue at a till, or use self-checkout.
5. Pay through the real wallet.
6. Receipt.
7. The bag goes into the arms (`carryLimit`) or the trolley, then to the car.

**Use the bank:**

1. The cash-machine lobby is open all hours and shows the Jar balance.
2. The Stash desk opens in bank hours.
3. A replacement card has an honest fee.

## 5. People

Every brand's `staff` list is the job list for Lane 1's system and Lane 7's cast at work. Glasswharf adds its own staff: 2 security, 2 cleaners with a cart, an info desk host and a car-park attendant. Customers come with purpose: shoppers with bags, families, office workers at lunch, teenagers at the cinema in the evening, a couple at the water jets. Busiest from 12:00 to 14:00 and from 18:00 to 21:00, quiet after the cinema's last showing.

## 6. Sound

A soft atrium murmur, escalators, a ping at the lifts, the food court's trays and fryers, number calls, cinema lobby music, the fountain on the plaza, and an echo in the car park. Controls make no sound (CLAUDE.md §0). These are world sounds only.

## 7. Data shapes (`packages/content/src/commerce/`)

- `glasswharf.ts`: `ComplexDef`, which holds:
  - `levels`: id, name, floor height and storey height;
  - `units`: id, level, brand id, the slot's origin and size, door side and format;
  - `plaza`: a furniture list in local metres, with kinds such as bollard, planter, bench, pillar, jet, kiosk, rack, bin, lamp, shelter, portal and pavilion;
  - `carPark`: levels, bay count, ramps and cores, shared with Lane 12.
- `unit-fit.ts`: the interior module for each format (counter, aisles, chair service, food-court counter, cinema screen). Built on Lane 7's interior kit (`content/interior/`): each unit is an `InteriorDef` with a named `style` chosen from the brand's `interior` line, and the food court's counters and the cinema lobby are divided with the kit's `partition` walls. A style the kit lacks is asked of Lane 7 through the coordinator, never drawn here.
- Signs: each district's sign atlas comes from `signAtlas` (R-33). Glasswharf has its own, holding its 20 brands, with one layout by day and by night.
- Tests:
  - every unit's brand exists;
  - every unit is at least its format's minimum size;
  - units do not overlap and sit inside the podium;
  - every level has two exits, a lift and toilets;
  - Forkyard's counters are exactly its `tenants`;
  - every till sells only its brand's lines;
  - the plaza's bollards keep a 1.5 m gap;
  - nothing stands in the water jets' walkway when they are on.

## 8. Who builds what

| Lane | Part                                                                                                                                                   |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 10   | Podium shell, car-park structure (B1, B2, ramps, cores), roof items, curtain wall                                                                      |
| 2    | Ground materials, the boulevard, the crossings, placing Glasswharf in Tower Quay                                                                       |
| 11   | The brands in their units (shopfronts, unit interiors, counters, signage, tills through the wallet), the plaza layout and furniture, the water feature |
| 20   | The mall interior: atrium, floors, escalators, lifts, the food court hall, the cinema lobby, services                                                  |
| 18   | Cinema showings as an activity (seat, film, intermission). Lane 11 keeps the box office, the snack counter and the brand                               |
| 12   | Cars in the car park, barrier, bays in use, parking fee, drop-off lay-by, taxis                                                                        |
| 1    | People: staff on routines, queues, seats, the density cap                                                                                              |
| 7    | The interior kit pieces, uniforms on sockets                                                                                                           |
| 5    | Till and directory screens on design system v2, the map's place panel                                                                                  |

## 9. Build order

1. The brand bible. **Done** (`docs/world/BRANDS.md`).
2. The `ComplexDef` data and its tests. The plaza ground and furniture at full fidelity, and the podium as a placeholder shell until Lane 10's lands.
3. Forkyard: counters, kitchens behind, trays and seats. The purchase flow is wired through `buyAtVenue` with brand menus.
4. Aisle Nine, then the L0 shops, then L1.
5. Quiet Please, with screen 1 playable.
6. Night identity, sound, and people once Lane 1's system lands.
7. Car-park flow with Lane 12.

## 10. Acceptance

- Screenshots at 844 x 390, 780 x 360, 1180 x 820 and 1440 x 900 in `docs/screens/commerce/`, **every outdoor shot taken twice, by day and by night** (R-32). Each one is looked at beside `ref-skyline-boulevard`, `ref-plaza-*` and `ref-night-corner-cafe`, and asked: would anyone tell this is a life-sim from this frame?
- A full food-court order: queue, pay, wait, tray, seat, eat, clear. The wallet falls by exactly the board price, and the receipt matches.
- No counter without staff in open hours. No unit without its fittings. No flat ground.
- The CPU cost is measured with the plaza full, because there is no GPU here to measure frame rate. The mall interior loads as its own place, so the street pays only for the podium's outside.

## 11. The unit fronts, after `ref-mall-gallery-boutiques.jpg` (14 December, late night)

What I am matching, in two lines: each boutique is a tall portal between fluted pilasters, with a dark fascia band carrying light, spaced letters, and full-height glass behind which the shop is lit warm and dressed to the glass line (mannequins on plinths, lit shelves). The concourse between is Lane 20's (marble, planted balconies, lounge islands); the fronts are Lane 11's.

- Each unit front is framed in its brand's `signage.finish` and carries the fascia from `signSvg`, so the gallery is a row of different materials and marks, never one front repeated.
- The window is a display, not a wall: two to four mannequins or product plinths at the glass, lit from above, in every fashion, shoe and beauty unit; counters and menu boards facing out in every food unit.
- Units on the upper levels get the same front as the ground floor, seen across the void and over the glass balustrade.
