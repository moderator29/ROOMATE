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

Second cut, after the lead's review: stool rings became slim dark rails between the legs; the coat hangs in pleats with a collar, sleeves and a scarf; the TV has a thin bezel and stands on the kit's plain oak unit in place of the slatted cabinet that shimmered; framed pictures hold photographs of the game's own places (`scene/WallArt.tsx`, one sheet, one draw for the whole home) in place of colour bands and eight print models.

Cost, measured by `apps/client/src/scene/props/builtCost.test.ts` (`BUILT_COST=1`): the flat's built props went from 14,800 triangles to 20,558 (24,826 at the first cut, before segment counts and unseen undersides were trimmed), all merged into the room's existing painted meshes. Against lane `frame`'s figure for the flat (136,000 triangles, 147 draw calls at 390x844) that is about 141,800, under the 150,000 ceiling. Draw calls go down: eight print models are no longer drawn and one mesh of photographs is. Downloads after the room is up: 42 KB for the TV, 56 KB for the wall art, 80 to 94 KB for the one window still of the hour.

No seat height, depth or anchor moved: each piece fits its object's box and keeps its top where it was. The bed and sofa are untouched.

Third cut: the glass is clear; where a view has a baked still no houses are built beyond the road, the ground stops at the far pavement and no neighbour block stands against a side with a window; the horizon was 110 m out, beyond the indoor camera's 100 m far plane, so it had never been drawn from inside a room, and is now at 84 m. Dev-camera pictures (`flat-props/sheet-dev-camera.jpg`, a fixed eye at head height through `?room&eye=&look=`): the living room window by day and at night with our lane in it, the wall art and the TV, and bedroom A with its window, its picture and the bed.

The bed is built from parts in place of the one-mesh models, so the made duvet is a node: `duvet` on a single, `duvet-left` and `duvet-right` on a double, inside the group named for the bed's object id. Mattress top is the rest anchor's `surfaceY` (0.56 in the flat, as before); each pillow is centred on a rest anchor and its top is 0.108 above the mattress.

Fourth cut, after review:

- The bed is the old model again (the coordinator's ruling: it is the better bed), cut by `tools/world/split-bed.ts` into three named nodes, `frame`, `duvet` and `pillow-1`, with one sheet laid where the duvet was. Nothing is redrawn and no number moved. The built bed is removed.
- The shared glass is back at its old values. A home's window pane is a surface of its own (`pane`), so no other glass in the game changed.
- The window still is shot down the lane: a near house with detail, the lane's trees and lamps, the far tree line; lit lamps at night. Its middle now faces each wall (the seams between its mirrored copies used to), and its horizon lies on the eye line.
- The lane harness draws the game's own sky colours (`audit/harness-game-sky-day.jpg`); the bakes are packed as shot.
- The TV's lead is a slack cable, not two rods. The TV's glow on the wall is not built: a flat disc behind the set had a hard edge and was taken out again. It needs a soft-edged decal.

Draw calls, measured (`pnpm perf:frame --scenes flat --seconds 6`, 390x844, mid tier; both JSON files are in `docs/perf/t22-world/`). I measured the base `c46ab728` myself with the same command in a throwaway checkout, then this branch after the bed split, the gloss removal and the merges of `t22-controls` and `d21-bodies`:

| Owner (picture + shadow draws)            |     Base | This branch | Whose, and why                                                                                                                                                                                                                                                                                 |
| ----------------------------------------- | -------: | ----------: | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| The built room (`Apartment > Scenery`)    |   10 + 3 |      13 + 3 | Mine: +1, the window pane's own surface. A polished surface for porcelain and chrome cost +1 and +1 and is removed. The other +2 arrived with the controls merge and are not separated here.                                                                                                   |
| Named node groups (`NodeMeshes`)          | 2.6 + 13 |      3 + 13 | Level. The built bed's three duvets were +0.4 and +3; they went with it.                                                                                                                                                                                                                       |
| Outside the window (`Surround > Scenery`) |    5 + 2 |       2 + 1 | Mine: -4. No box houses beyond the road, no neighbour against a window.                                                                                                                                                                                                                        |
| Wall art                                  |        0 |           1 | Mine: +1, and eight print models are no longer drawn.                                                                                                                                                                                                                                          |
| Horizon                                   |        1 |           1 | Level.                                                                                                                                                                                                                                                                                         |
| Furniture models                          |      6.6 |          14 | Not a count of mine: this branch draws eleven fewer model files in the flat. The sample is the first seconds after the card, and more models had arrived in this run (13 frames) than in the base run (19). The cut bed is three nodes where it was one: +2 draws a pass for each bed in view. |
| The cat                                   |        0 |           2 | Not mine: it had appeared in this run.                                                                                                                                                                                                                                                         |
| Everything else                           |     45.4 |        45.9 | Level.                                                                                                                                                                                                                                                                                         |
| **Whole frame**                           | **88.6** |    **98.9** | Triangles 125,443 and 123,987.                                                                                                                                                                                                                                                                 |

So what this lane adds in the room is +2 (pane, wall art) and what it takes away is 4, before models; the rest of the difference is which models had loaded and the cat. A steady-state figure needs a longer sample than a render-lock turn allows; lane `frame` should confirm it. Built props by `builtCost.test.ts`: 20,634 triangles.

Fern Close in the harness, measured with `tools/world/measure-lane.ts` (390x844, mid tier, people and cars on):

| Framing           | Draw calls | Triangles |
| ----------------- | ---------: | --------: |
| From the pavement |         80 |   263,979 |
| At the Glasshouse |         73 |   206,175 |
| From above        |        117 |   314,982 |

Against the outdoor place allowance in `docs/perf/RULES.md` (150 calls and 300,000 triangles, less 40 and 70,000 kept for people: 110 and 230,000), the pavement view is 34,000 triangles over and the view from above is 7 calls and 85,000 triangles over.

What is not proved: the same views from the play camera. Upright, the game camera in the flat frames floor (living room at x 3.6, z 2.0 and x 5.2, z 3.2; kitchen 10.2, 2.2; bathroom 10.5, 7.8; bedroom A 2.4, 7.8; hall 1.3, 2.6; bedroom C 13.4, 7.8). Lane `controls` has those positions.

## Still open in the flat (next, in order)

1. The view from the windows. Built: the horizon is a baked still of our own lane from third-floor height for day, golden hour, dusk and night (`flat-props/window-view-baked-four-lights.jpg`, `tools/world/bake-window-view.ts`; the harness's photographed sky is painted out, so nothing but our lane is in it). Not built: the glazing is too opaque to see through, and the near layer across the road is still box houses (`scene/outside/windowView.ts`). The honest fix for the near layer is the lane's real kit homes across the road, which costs about ten draws; the wall art change freed about that many.
2. Clutter that reads as left on the floor. Checked: every laptop, mug and bowl in the data does rest on a surface. They look dropped because a built mug is drawn at once while the modelled table under it arrives seconds later. Fix: hold what rests on a modelled piece until that piece is drawn. Also three stand-ins by kind reuse to rebuild as themselves: the terrace candle and the bedside alarm clock are drawn as mugs, the dumbbell as a stack of books.
3. Slippers, baskets, laptop, books, bin bag, standing fan, air conditioners, curtains, pinboards: same treatment as the table above.
4. Doors, after `bodies` merges: panelled leaf, frame depth, lever handle.
5. Crumbs and dust as soft round sprites (with lane `frame`).
