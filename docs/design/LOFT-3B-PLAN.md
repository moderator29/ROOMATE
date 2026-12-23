# Loft 3B: the home, rebuilt (plan, 22 December 2026)

Lane `world`. Answers ledger rows **A-188, A-189** (the rooms at 1.2 of 10), **A-045, A-124** (not a box, a real home), **A-178** (he looks big: measured below) and takes upgrades **U-039, U-040, U-041, U-044, U-045, U-047, U-048, U-050, U-082** (room side). Nothing here is built yet. The old flat stays on `flat-3b` until the lead passes the word.

## 1. What he rejected, and the root of each

| He saw                              | Root in the code                                                                            | The fix (built once, used by every home)                                                                                                                                                               |
| ----------------------------------- | ------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Blank cream walls filling the frame | One plaster colour per interior (`interior/styles.ts`: `wall #ece6dc`), one feature texture | **Wall treatments per room and per wall**: paint colours, brick, timber panelling to a rail, wallpaper, tile, shelving wall. A new optional field on a room and on a wall; the style stays the default |
| Small boxy rooms                    | 162 m², ceiling 2.8 m (`INTERIOR_KIT.ceiling`, one number for the world)                    | 468 m², **ceiling height per interior** (3.2 m here), beams and a coved edge                                                                                                                           |
| Sparse generic furniture            | 9 to 27 m² rooms cannot hold more with doors and paths                                      | Rooms about three times the area, furnished in groups (a place to sit, a place to do, a place to dump)                                                                                                 |
| Flat lighting                       | One ambient look; lamps do not pool                                                         | Daylight shafts from the north windows, a pool under every lamp, under-cabinet strip, a night look per room (U-047)                                                                                    |
| No identity between rooms           | One floor, one wall, one palette                                                            | A mood line, a wall treatment, a floor and a rug per room (below)                                                                                                                                      |
| Furniture cut for people            | Seats 0.43 high: no raccoon's feet reach the floor (bodies' measure)                        | **Everything a body touches is cut for a 1.31 m raccoon** (section 4)                                                                                                                                  |

## 2. The plan: 26 m by 18 m, id `loft-3b`, a converted warehouse floor

North is up; the north and west walls are the tall ones the lens looks at, so the big windows, the brick and the shelving are there.

```
 x 0        10                 19     22.5   26
 z0 +---W----W----+---W----W----+--W---+------+
    | LIVING      | KITCHEN     |STUDY | TER- |
    | 10 x 9      | + DINING    |3.5x4.2 RACE |
    |             | 9 x 9       +------+ 3.5  |
    | (open, a beam and two     |UTILITY x 9  |
    |  posts mark the line)     |3.5x4.8      |
 z9 +---  ----+---+------  -----+--  --+--  --+
    | HALL    |  GALLERY  22 x 1.8 (wide for two)
    D 4 x 4.5 +--  --+--  --+--  --+--  --+--  -+ z10.8
z13.5+--------+ BOSS | BILL- | BATH |FREE- |BOSS |
    | STORE   | 5.5  | PAYER | 4    |LOADER|LADY |
    | 4 x 4.5 | x7.2 | 4.5   | x7.2 | 3.5  | 4.5 |
 z18+---------+------+-------+------+------+-----+
   D = front door, west wall.  W = tall steel window, 2.4 m wide, sill 0.3 m, head 2.9 m.
```

| Room               | Metres    | Area (today) | Mood line                                         | Walls / floor / ceiling                                                                                                                                                             |
| ------------------ | --------- | ------------ | ------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Living             | 10 x 9    | 90 (27.5)    | The big warm room everyone ends up in             | West: old brick with the media wall and a fire. North: four tall windows, a window seat, a low library run between them. Oak boards laid long, a 4 x 3 m rug. Timber beams at 2.9 m |
| Kitchen and dining | 9 x 9     | 81 (20)      | Where the arguments start: bright, busy, labelled | North: green tile to 1.5 m behind the run, open shelves above. Terrazzo under the kitchen, boards under the table. Pendant row over the island, a cluster over the table            |
| Hall               | 4 x 4.5   | 18 (12.5)    | Who is home, at a glance                          | Deep green panelling to a rail, hooks and a mirror; black and white tile; a lantern                                                                                                 |
| Gallery            | 22 x 1.8  | 39.6 (13.5)  | The flat's noticeboard and racetrack              | A picture wall on the north side, the rota and the meter cupboard (U-050), a runner rug                                                                                             |
| Study nook         | 3.5 x 4.2 | 14.7 (15)    | Bill-Payer's paperwork fortress                   | Navy wall, pegboard, a wall of box files; walnut                                                                                                                                    |
| Utility            | 3.5 x 4.8 | 16.8 (1.5)   | Laundry mountain and the smell of damp            | White tile, a pipe run, a drying rack; vinyl                                                                                                                                        |
| Terrace            | 3.5 x 9   | 31.5 (19.5)  | The best seat in the house, fought over           | Low brick parapet, deck boards, string lights, the city (U-048)                                                                                                                     |
| Store              | 4 x 4.5   | 18 (0)       | Where chaos accumulates                           | Bare plaster, metal shelving, boxes, the broken things                                                                                                                              |
| The Boss's room    | 5.5 x 7.2 | 39.6 (13.5)  | A throne room on a budget                         | Charcoal wall behind a made bed, gold frames, a trophy shelf; walnut. Duvet deep red                                                                                                |
| Bill-Payer's room  | 4.5 x 7.2 | 32.4 (9)     | Everything filed, nothing fun                     | Pale blue, a planner wall, a tidy desk; oak. Duvet grey check                                                                                                                       |
| Bathroom           | 4 x 7.2   | 28.8 (9)     | One bathroom, four raccoons                       | Sage tile to 2 m, a bath under the wall, a walk-in shower, twin basins; porcelain                                                                                                   |
| Freeloader's room  | 3.5 x 7.2 | 25.2 (9)     | A mattress, a console and everyone's things       | Unpainted plaster, posters, fairy lights, a traffic cone; boards with a stain. Duvet faded yellow, never made                                                                       |
| Boss Lady's room   | 4.5 x 7.2 | 32.4 (12)    | A boutique she lives in                           | Dusty pink panelling, a clothes rail, a dressing island, a tall mirror; oak. Duvet plum                                                                                             |

Doorways: 1.4 m clear between day rooms, 1.1 m leaves to private rooms, 1.2 m between any two pieces on a path: two raccoons (0.3 m round each) pass.

**Is he too big? (A-178, from content numbers, not a picture.)** He is 1.31 m in rooms 2.8 m high and 9 to 27 m² with furniture cut for a body 1.33 times his. Here the ceiling is 2.44 bodies high, the living room 3.3 times the floor, and a sofa seat comes to his knee, not his hip. He stays the size he is; the world is cut to him.

### Revised the same day (what `packages/content/src/homes/loft-3b.ts` holds)

This wins over the drawing and the table above.

- **The player's own room is in:** five bedrooms and the bathroom along the south, 6.4 m deep. West to east from x = 4: the Boss 4.2 m wide, Bill-Payer 3.6, bathroom 3.4, **yours 4.0**, Freeloader 3.2, Boss Lady 3.6.
- **The gallery is 2.6 m wide** (z 9 to 11.6), not 1.8.
- **The living room's brick and fire are on the north wall, the library on the west.** The resting indoor camera has one bearing (45 degrees, from the south-east), and an upright phone shows about 36 degrees of the room: the north-west corner. So the corner holds the books, one tall window and the fire, with the sofa floating in front of the books.
- Heights and depths follow lane bodies' table (`REST.cutFor`: worktop and island 0.60, tables 0.56), which replaces section 4 where they differ. Lengths are never scaled.

- **The living room is two storeys high (5.2 m), after the coordinator's review.** He asked for very huge rooms, and a 3.2 m corner did not show it. The rest of the home keeps 3.2 m. A room says its own height (`InteriorRoomDef.ceiling`, the name lane `controls` already reads as `RoomSpan.ceiling`).
- **A gallery runs over the library** on the west wall: an oak deck at 2.74 m, an iron rail, books above and below. It is seen and **not walked yet**: the plan has one floor, and a stair needs a second one in the sim. That is a piece of work to agree, not a detail.
- **Three places to sit:** the sofa facing south with the fire behind it, a reading chair under the gallery, the club chair by the door with supper beside it. The rug keeps clear of all four walls.
- **The windows look onto our street** (`scene/home/StreetOutlook.tsx`): the terrace opposite in the Row's own paints, the next street's roofs, the towers in the air behind.
- **He is met here at (6.3, 5.7).** The resting lens is then at (9.75, 2.19, 8.73), inside the room, at 20 percent, with nothing shortened. Sideways it stands outside the south-east corner, which lane `controls` allows: the near walls fade.

### Kitchen rule (the coordinator, 22 December): the cooker is seen, with no counter in between

From the default camera the cooker must be in plain sight when he stands at it, and nothing counter-high may stand between the lens and it. The camera stands to the south-east of him, about 3.2 m east and 3.2 m south, and 2.2 m up. So the ground from the cooker's front out to the south-east is kept clear.

An island in the middle of the room, south of the hob, broke this. The kitchen is now planned as:

| Piece                | Where (metres in the home)                                             | Why                                                                    |
| -------------------- | ---------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| Run along the north  | x 10.8 to 16.9, z 0 to 0.6                                             | The two windows are at x 12.4 and 16.4                                 |
| Cooker, hood over it | x 14.4, on the brick between the windows                               | Its own pier of wall, and the frame's middle                           |
| Sink                 | x 12.4, under the west window                                          | Washing up looks out of the window                                     |
| Fridge, larder       | x 17.6 to 18.8, against the north wall                                 | East of the clear ground, tall pieces against a wall                   |
| Island, three stools | x 10.9 to 13.1, z 2.3 to 3.3                                           | **West** of the line from the lens to the cooker, never across it      |
| Table for six        | x 11 to 13.4, z 5.6 to 7.4                                             | South-west, on the boards                                              |
| Kept clear           | from the cooker's front to (17.9, 4.3), 1.2 m either side of that line | The lens looks along it. Stools and a rug at most, nothing over 0.30 m |

**What he uses is where he can reach it** (the coordinator, 22 December; built only when the kitchen is):

- **Worktop, sink and cooker tops at 0.60 m**, not the 0.92 to 0.94 of today's homes. This replaces the 0.66 in section 4.
- **Anything a paw must touch stands within 0.08 m of the front edge**, on every counter, homes and shops alike. This replaces 0.15 everywhere. Things only looked at may stand further back.
- **A place for the step stool.** A short raccoon hooks it out, hops up and works from there. The everyday lane builds the stool, the hop and the one shared model, so none is modelled here. It gets a place tucked under the island or beside the cooker, out of the walkway, with clear floor in front of both the cooker and the sink to pull it out onto.
- **Food at the island:** stools at the height that lets him rest his elbows on the 0.60 top.

**Built so far, 22 December (`packages/content/src/homes/loftKitchen.ts`):** the run with the range, hood, sink and the stool's bay; the island at x 11.5 to 13.9, z 2.2 to 3.1, a little east of the plan so that an upright phone sees it, and still 1.2 m off the line to the cooker; stools at 0.45 with a ring for the feet at 0.28. Still to come: the larder, the table for six, the south and east sides.

Tests hold it (`loftKitchen.test.ts`): no `counter`, `sink`, `table`, `sideboard` or `fridge` box crosses the line from the resting lens to the cooker.

## 3. Flows per room (his "many more flows")

Works today and is kept: sit, sleep, cook, wash up, shower, toilet, television, fridge, laundry, fan and air conditioner. New here, mine to place and make usable; hand actions marked (E) are listed for `d22-everyday`:

- **Living:** light the fire; window seat (read, watch the street); games corner with a console and two beanbags (E: controller); record player and speaker (U-067); a bookshelf you take a book from (E); a plant to water (E); the blind cord.
- **Kitchen and dining:** island stools; table for six (a flat meeting sits everyone); kettle and cup (E); fridge door notes (U-040); bin that fills; pranks drawer (U-082); coffee machine (E); the rota on the wall.
- **Hall:** coat on, coat off (a hook per roommate shows who is in, U-041); keys in the bowl; post on the mat; mirror check; doorbell.
- **Gallery:** meter cupboard and the fuse (U-050); straighten a picture; the rota.
- **Study nook:** pay a bill at the desk; printer jam; shred.
- **Utility:** load, hang, iron, fold (E); mop bucket; boiler reset.
- **Terrace:** two loungers, a table for cards, washing line, water the herbs (E), lean on the rail.
- **Store:** hunt for a thing in the boxes; the ladder; hide a prank.
- **Bedrooms:** bed, wardrobe, desk or dresser, one thing only that roommate has (the Boss's trophy shelf, Bill-Payer's safe, the Freeloader's console, Boss Lady's mirror).
- **Bathroom:** bath (new), shower, twin basins (two at once), toilet, towel from rail to floor (U-045), scale.

## 4. Cut for raccoons: every piece a body touches (metres)

Standard from the ruling: seat top 0.30, seat depth 0.35, hip sinks 0.09. Body-touched models are scaled 0.70 in content (one number per piece, so bodies' `seatMeasure` is one edit); windows, doors and ceilings are not.

| Piece                       | Today (top or seat) | Loft 3B    | Depth / other                                                                 |
| --------------------------- | ------------------- | ---------- | ----------------------------------------------------------------------------- |
| Sofa, armchair, window seat | 0.43                | 0.30       | depth 0.35 to the back cushion; armrest 0.44; back top 0.62; soft, dents 0.09 |
| Beanbag                     | none                | 0.24       | depth 0.40; very soft, dents 0.12                                             |
| Dining chair, desk chair    | 0.45                | 0.31       | depth 0.33; no arm; firm, dents 0.03                                          |
| Island stool                | 0.68                | 0.45       | depth 0.28; footrest at 0.17; firm                                            |
| Pouf                        | 0.42                | 0.28       | depth 0.40 all round                                                          |
| Lounger (terrace)           | none                | 0.26       | depth 0.36, legs up                                                           |
| Bed (mattress top)          | 0.50                | 0.34       | pillow 0.10 over it; double 1.3 x 1.6, single 0.85 x 1.6                      |
| Toilet                      | 0.42                | 0.28       | depth 0.34                                                                    |
| Bath rim                    | none                | 0.38       | inside floor 0.08                                                             |
| Dining table, desk          | 0.75                | 0.52       | knee room 0.36                                                                |
| Coffee table                | 0.40                | 0.28       |                                                                               |
| Worktop, island, basin rim  | 0.92 to 0.95        | 0.66       | hob and sink at the same height                                               |
| Bedside, sideboard top      | 0.50, 0.75          | 0.36, 0.52 |                                                                               |
| Shelf he takes from         | to 1.68             | to 1.20    | higher shelves are for looking                                                |
| Door handle, light switch   | 1.00, 1.20          | 0.62, 0.80 | door leaf stays 2.1 m                                                         |

## 5. How it is built, and the budget

1. **Kit first (used by every home after):** wall treatments per room and wall, ceiling height per interior with beams, lamp pools, raccoon scale per piece. Each with a test.
2. **Density from what we own:** 227 gallery models (37 living, 24 kitchen, 17 bedroom, 15 bath, 35 luxe, 8 hall) and the shape kit with bevels; new built pieces only where no model exists (beanbag, bath, fire surround, window seat, record player, meter cupboard). No paid generation.
3. **Budget:** frame's flat budget, about 100 draw calls and 160,000 triangles in view on mid. Today's flat read 106 to 111 calls and 134,000 to 148,000 triangles standing in the living room (`__roomatePerf` through `tools/world/shoot-play.ts`, six loads, software renderer), and it draws every room at once. A home three times the size needs **rooms drawn only when in view through a door**; a search of `apps/client/src` for room culling found none, so I expect to build it with the kit, measured with `perf:frame` before any furniture goes in.
4. **It still works:** seats and beds on bodies' contract, `bedSweep`, collision, spawn, camera clamp, the comedy scenes' positions re-pointed by room name (list with the living room), the stills tools. 88 files name `FLAT_3B`; the switch is one alias once the loft passes.
5. **Order:** kit, then the LIVING ROOM ALONE with proof (the eight walked spots at 390x844 before beside after, 844x390 and 1440x900, composed wide for the new camera with him at a fifth of the height), then kitchen and dining, hall and gallery, bathroom, the four bedrooms, terrace, utility, study, store. Then the switch and the list of site pictures that die.

## 6. Needs from other lanes

- **controls:** the wide default camera in this home (clamp for 26 x 18 m, ceiling 3.2 m); room culling must agree with the wall fade.
- **bodies:** `seatMeasure` and the guard; a door leaf, frame and lever (A-041) at raccoon handle height.
- **motion:** the sit per seat kind against section 4. A bed's duvet colour will be the optional field **`duvet`** (a hex colour) on the bed's `InteriorObjectDef`; left out, today's `PROPS.linenBlue`.
- **frame:** confirm the budget per view when rooms are culled through doors.
- **comedy / film:** which scenes pin positions in `flat-3b`, so they move by room name.
