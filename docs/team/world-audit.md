# World audit (lane `world`, 22 December 2026)

What the world looks like in the running game today, set against the locked art direction and the home, city, mall and airport boards. Pictures are in `docs/screens/t22-world/audit/`, all at phone upright 390x844 unless named. Scores are out of 10, for what a player sees.

## The one finding that matters most

The best outdoor work in the repository is not in the game. `homes.html` draws Fern Close and Linden Rise with real materials, mature trees, kerbs, verges, drives and a believable row of homes (`h-street`, `h-glasshouse`, `h-number4`): about 6. The game itself has one walkable outdoor place, Market Row, and every home other than Flat 3B is a furnished interior reached by the Go sheet with a front door that answers "The garden is still being planted". So the player never sees a home from outside, never walks up a path, and never opens a real front door. Bringing the lane into the game beats building anything new.

## Place by place

| Place                                     | Picture                                 | Score | What is wrong                                                                                                                                                                                               |
| ----------------------------------------- | --------------------------------------- | ----- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Market Row, first frame                   | `street` (timed out), `home-kerb`       | 3     | Upright, the camera looks at kerb and tarmac. Shop fronts are boxes with coloured rectangles for stock, awnings are flat slabs, the wall lamp is a cube. Snow hides the road markings. Nobody is about.     |
| Fairlight Square                          | `square`                                | 3.5   | Benches and tables are plank boxes, parasols are four-sided pyramids, the venue is a flat red wall with no door in view, towers behind are a repeating window grid.                                         |
| The grocer, inside                        | `grocer`                                | 4     | Shelves of bowls read well; the counter and floor are plain; the upright camera shows mostly floor.                                                                                                         |
| Glasshouse (bungalow), inside             | `glasshouse-in`                         | 4     | Furnished and complete as data (six rooms). Arrival faces a black door slab at arm's length. No outside exists in the game.                                                                                 |
| Fern Close and Linden Rise (harness only) | `h-street`, `h-glasshouse`, `h-number4` | 6     | Good structure and planting. Homes are flat-roofed boxes of one family; the sky image is blurred; no bins, post, porch lights or lived-in details. Not reachable in play.                                   |
| Flat 3B, props seen close                 | `flat-props/before-*`                   | 3     | Coat stand, stools, basin, WC, desk and clutter were two or three recoloured primitives with ten-sided curves. The TV showed a vector drawing. See "Flat 3B" below.                                         |
| Flat 3B, out of the window                | `flat-props/before-window-living`       | 2.5   | A green slab at floor level, grey box houses and a painted skyline. The flat is on the third floor; the view does not say so.                                                                               |
| Airport, check-in                         | `airport-checkin`                       | 5     | Terrazzo floor, desks, belts and bags hold up. Queue posts are plain cylinders; nobody is in the hall; the upright camera shows floor. Security, gate and seats are photographed for the airport milestone. |
| Map screen                                | not shot in this pass                   | -     | `map/ui/CityMap.tsx`. Photographed for the map milestone.                                                                                                                                                   |

## What is a front with nothing behind it

- Every Market Row building except Number 14, the grocer, the Mend, the Long Night, the Deep End and the Overnight. Their doors are painted.
- Number 4 Fern Close and Glasshouse are the reverse: an inside with no outside in the game.
- Tern House has a lobby and one studio; its street door answers "The quay is still being paved".

## What is blocky or toy-like

- `scene/props/shapes.tsx` gave every round thing ten sides, every ball 8 by 6 and every cone five sides, from the old cartoon rule. Its header still said "chunky, flat colour". That one file set the finish of several hundred built props. Fixed at the root in this pass: turned, bent and eased shapes now exist, and the header states the locked look.
- Street furniture on Market Row: lamps, benches, bins and parasols are boxes and pyramids while the lane harness uses the modelled kit (`kit-street-*`, 20 approved models that the Row does not place).
- Doors everywhere: one flat slab with a black bar. Lane `bodies` is rewriting `AutoDoors.tsx` now, so the leaf, frame and lever wait for its merge.

## What does not match the art direction

- Consistency, the founder's first test: Meshy furniture (sofa, bed, fridge) beside faceted primitives in the same room; a modelled lane in a harness beside a box street in the game.
- Winter is on everywhere, so snow covers road paint, lawns and roofs in every outdoor picture. The reference boards are bright and leafy.
- Shop identities exist as data (`city/shopBrands.ts`) but the fronts show colour blocks, not signage a player can read at 390 wide.

## Flat 3B: what was rebuilt in this pass

Asked for by the lead after the independent audit (`docs/audit/SLOP-AUDIT.md` on `d21-slop`, items 1, 5, 9).

| Prop               | Before                                     | After                                                                                                                        |
| ------------------ | ------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------- |
| Hall coat stand    | pole, ten-sided foot, green box for a coat | weighted foot, turned post with collar and finial, four bent hooks, four pegs, a coat with sleeves, a tote on looped handles |
| Kitchen bar stools | octagonal red drum on four sticks          | upholstered pad with piping on an oak ring, splayed legs, chrome foot ring                                                   |
| Stool, pouf        | prism with stripes                         | dished turned seat, splayed legs and stretcher; a pouf that bulges, with piped seams and a button                            |
| WC                 | three rounded boxes                        | oval pedestal bowl, seat ring, lid up against a cistern with a chrome button, feed pipe                                      |
| Basin              | drum and a slab                            | hollow bowl on a turned pedestal, swan-neck tap and lever, water, soap                                                       |
| Desk               | slab on a box                              | eased oak top, drawer pedestal with three fronts and pulls, tapered legs, back rail                                          |
| Mug, bottle        | cylinders                                  | a mug with a wall, coffee and a handle; a bottle with shoulder, label and cap                                                |
| TV picture         | vector sitcom drawn in a shader            | four stills of the game itself, dissolving, with a lower-third bar                                                           |

Cost, measured by `apps/client/src/scene/props/builtCost.test.ts` (`BUILT_COST=1`): the flat's built props went from 14,800 to 24,826 triangles, all merged into the room's existing painted meshes, so no draw call was added. Merged material groups stay at the guard's 58. The TV adds one 42 KB picture fetched after the room is up, on the set's existing draw.

No seat height, depth or anchor moved: each piece fits its object's box and keeps its top where it was.

## Still open in the flat (next, in order)

1. The view from the windows, second half. Built: the horizon is now a baked still of our own lane from third-floor height for day, golden hour, dusk and night (`flat-props/window-view-baked-*.jpg`, `tools/world/bake-window-view.ts`), on the draw the painted horizon already used. Not built: the near layer under the window is still a green slab and box houses at floor level (`flat-props/window-living-cutaway-390x844.jpg`); it has to become the street three storeys down.
2. Clutter that reads as left on the floor. Checked: every laptop, mug and bowl in the data does rest on a surface. They look dropped because a built mug is drawn at once while the modelled table under it arrives seconds later. Fix: hold what rests on a modelled piece until that piece is drawn. Also three stand-ins by kind reuse to rebuild as themselves: the terrace candle and the bedside alarm clock are drawn as mugs, the dumbbell as a stack of books.
3. Slippers, baskets, laptop, books, bin bag, standing fan, air conditioners, curtains, pinboards: same treatment as the table above.
4. Doors, after `bodies` merges: panelled leaf, frame depth, lever handle.
5. Crumbs and dust as soft round sprites (with lane `frame`).
