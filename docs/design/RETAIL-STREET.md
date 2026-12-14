# Linden Walk: the pedestrian retail street

Lane 11, 14 December 2026, late night. The coordinator's update: a new district, **a pedestrian retail street**, which Lane 2 lays out and Lane 11 fills. The reference is `docs/refs/benchmark/2026-12-14-next-gen/ref-pedestrian-retail-street-dusk.jpg`. "Linden Walk" is a working name (the tree in the middle of the street is the idea). Lane 2 may rename it when it lays the district out, and the brand data changes with one word.

## What the reference teaches, in two lines

A long, straight street with no cars, closed at the far end by a lit glass building and towers rising behind. It reads as expensive because of three things repeated with discipline: **stone-faced shopfronts of two storeys with deep cornices**, **a rhythm of lit columns and hanging light boxes** down both sides, and **a central spine of planting** (a long raised bed and one bare tree strung with lights), with café terraces under square umbrellas between the spine and the shops.

What we take is the construction. What we leave is everything that belongs to somebody: no real brand on any front (the reference shows a real fashion house; ours are our own), and none of its exact facade.

## 1. Layout (Lane 2 sets the plot, these are the numbers Lane 11 needs)

| Part          | Size                              | Notes                                                                                                                                     |
| ------------- | --------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| The street    | 24 m wide, 140 m long             | Car-free. Bollards at both mouths, a service lane behind each side for deliveries                                                         |
| Shop frontage | 2 storeys, 9 to 12 m bays         | 12 units a side. Stone base band, a cornice at 4.5 m and at the roofline, glazing full height on the ground floor                         |
| The spine     | 5 m wide, down the middle         | Raised planters 0.6 m high with seating edges, broken every 30 m for crossing. One feature tree at the centre with lights in its branches |
| Terraces      | 4 m deep, between spine and shops | Tables of two and four under square umbrellas, each café's terrace in front of its own unit                                               |
| Walking lanes | 5 m each side                     | Between the terraces and the shopfronts, kept clear                                                                                       |

The paving is large stone setts in two tones, with a dark border band tracing the spine, and small flush ground lights round the planters (the reference's blue squares become warm white).

## 2. Who trades there

Every unit names a brand from `packages/content/src/brands/`.

| Side  | Bay     | Brand                                                                                                                   | Why it is here                                                                                            |
| ----- | ------- | ----------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| North | 1       | **Slow Pour** (first branch)                                                                                            | Café terrace at the street's mouth, the corner the reference opens on                                     |
| North | 2       | **Off The Rail** (first branch)                                                                                         | Cheap fashion, the busiest door                                                                           |
| North | 3       | **Toe Room** (first branch)                                                                                             | Shoe wall in a lit window                                                                                 |
| North | 4       | Laceway                                                                                                                 | Sportswear beside shoes                                                                                   |
| North | 5       | Velvet Hour                                                                                                             | Beauty                                                                                                    |
| North | 6       | Pearlwell                                                                                                               | A queue on the street at four o'clock                                                                     |
| North | 7       | Dog-Ear Books                                                                                                           | A quieter door halfway down                                                                               |
| North | 8 to 12 | Fullbar, Well Kept, Late Bloom, Drip Theory, Proof Hour                                                                 | The everyday stops                                                                                        |
| South | 1       | Mirror Test                                                                                                             | The dear end, facing the cheap end across the street                                                      |
| South | 2       | Grindshift                                                                                                              | The rival to Slow Pour, opposite it, cheaper and faster                                                   |
| South | 3       | Hotplate                                                                                                                | The burger counter the street eats at                                                                     |
| South | 4       | Copperhold                                                                                                              | Cash machines in the wall                                                                                 |
| South | 5 to 12 | Nestwell (a small home store), Short Back, Pulp Mill, Still Open, Doughwheel, one unit to let, Long Pull, The Lint Trap | Fills the run, with one unit honestly empty and dressed as "to let" so the street does not look generated |

Kiosks on the spine: **Pocket Stop** (two of them, one at each end), a Late Bloom flower cart and a Pulp Mill juice cart, each one stand-alone with its own hatch and lit awning.

## 3. On the street

- **Lit columns.** Square light columns of about 3 m, in pairs between bays, their faces printed with the brand of the unit behind (from the sign atlas). The reference's hanging light boxes become blade signs, one per unit.
- **Lamps.** Twin-headed lamp posts down the spine every 15 m.
- **Planters.** Timber planters with flowers along the terrace edges, low hedges at the corners.
- **Furniture.** Benches on the spine edges, bins in pairs (general and recycling), cycle racks at both mouths, a directory board at each end.
- **Fruit and goods outside.** The Pulp Mill and Proof Hour fronts put out crates and boards, as the reference's fruit stand does.

## 4. People and night

- **Staff** come from each brand's `staff` list, through Lane 1's people-in-a-place system. **Crowds** on the street are Lane 17's, with the street's two busy peaks (12:00 to 14:00, 17:00 to 20:00).
- **At night** (R-32: every outdoor shot by day and by night), the columns, the tree's lights, the fronts and the blades carry the street. Each sign lights by its `signage.light`. The shops close by their own `hours` and their fronts dim one by one; the cafés stay lit last.

## 5. Data

`packages/content/src/commerce/linden-walk.ts`, built after Glasswharf's `ComplexDef` and in the same shape: units (side, bay, brand id, width), spine furniture in local metres, kiosks, terraces. Tests: every brand exists, no unit's brand is closed all day, no two adjacent units sell the same category, terraces sit in front of a food or café brand, the walking lanes stay clear.

## 6. Acceptance

The four playing sizes, by day and by night, looked at beside the reference, and the question asked of each frame: would anyone tell this is a life-sim from this frame?

## 7. The 14 December architecture references

Three more frames from the founder (`docs/refs/benchmark/2026-12-14-architecture-interiors/`): `ref-retail-street-towers-dusk.jpg`, `ref-tower-podium-skybridge.jpg` and `ref-mall-atrium-skylight.jpg`. His words: premium, original, "no ordinary-looking interfaces". What I am matching, in two lines: shopfronts that are lit boxes of stock at dusk under warm timber soffits with a row of downlights, and signs in layers. Retail as a podium at street level with towers rising out of it, and people out on the paving.

What changes on Linden Walk and on every brand front because of them:

- **Every front has a frame of its own** (`signage.finish`: timber, brass, black steel, white or dark stone, brick, tile, glass or painted). The atrium reference reads as expensive because each unit is framed full height in its own material. A test keeps at least eight finishes in use and no finish on more than a quarter of the brands, so a row of glass never reads as one shop repeated.
- **Signs in three layers:** the fascia letters on the band, a lit blade at eye height down the street (`signage.secondary`), and the window's own graphics. The dusk street shows all three at once; one flat board is the old look.
- **A soffit with downlights over every door.** Warm points of light under the canopy, from the brand's `signage.light`, carry the street at dusk before the signs do.
- **Stock in the glass.** The windows are full height, so the shelves, rails and counters behind them must be dressed and lit to the glass line. A front with an empty or dark window fails review.
- **Upper floors live.** On the podium reference the first floor is retail too, and the towers above have lit windows and planted balconies. Linden Walk's second storey carries a fascia of its own and a lit window, never a blank band. The towers behind are Lane 10's.
- **People out.** Shoppers with bags, café tables taken, a queue at Pearlwell. Lane 17's crowds, with the street's two peaks.
