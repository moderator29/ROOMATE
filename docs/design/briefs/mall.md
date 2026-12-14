# The mall: build brief

**Lane 33, Cloud D, 14 December 2026. For Lane 20.** No usable free model exists for these, and each carries the game's own words and marks. The main coordinator ruled on 14 December that these are built in-house; sourcing for them has stopped. This is a brief, not a design: the owning lane decides the look.

Dimensions are real-world metres. The raccoon is about 1.1 m tall; a townsfolk human is adult height. Where the two disagree the brief says so. Shared rules: `docs/design/briefs/README.md`.

### 1.1 Directory totem

The free-standing "you are here" sign at each mall entrance and atrium corner.

|                 |                                                                                                                                                                    |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Size            | 0.9 m wide, 2.1 m tall, 0.18 m deep, on a 1.1 m by 0.4 m base plate 0.04 m thick                                                                                   |
| Screen or panel | 0.75 m by 1.2 m, its centre 1.25 m above the floor for humans; add a second, lower strip at 0.6 to 0.9 m so a raccoon can read it                                  |
| Build           | A slim slab with a 20 mm chamfer, a dark frame, an emissive panel, a gold cap strip 0.06 m tall, and a recessed plinth so it appears to float 0.03 m off the floor |
| Content         | Drawn by the game: a floor plan with a "you are here" dot, a list of shops by floor, the mall's own mark. Both faces carry it                                      |
| Materials       | Brushed dark metal body (roughness about 0.4), glass front on the panel with a faint reflection, emissive at about 1.5 by day and 3 at night                       |
| Budget          | 400 triangles; the low LOD is a box of 12                                                                                                                          |
| Interaction     | A prompt at 1.2 m opens the mall map; this is the surface for W-13 (built, open, planned, locked) inside the mall                                                  |
| Reference       | Any modern mall or transport-hub totem: tall, thin, lit, readable from 10 m. Study the proportions on `docs/research/library/mall-interior.md`                     |

### 1.2 Hanging wayfinding signs

Ceiling-hung blades that point to lifts, toilets, the food court, the cinema and exits.

|           |                                                                                                                                               |
| --------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| Size      | Blade 1.8 m long, 0.3 m tall, 0.05 m thick; a short version at 1.2 m for corridors                                                            |
| Height    | Underside 2.6 m above the floor, never lower, so it clears the camera behind a walking player                                                 |
| Hangers   | Two 12 mm rods or wires from the ceiling, 0.25 m in from each end, with a small cylindrical boss where they meet the blade                    |
| Layout    | Up to four cells per face: an arrow, an icon, a two-word label. Cells 0.42 m wide with a thin divider. Both faces                             |
| Content   | Drawn by the game. Icons first, words second: a player should find the toilets without reading                                                |
| Materials | Dark matte blade, cream icons and text, a thin emissive edge strip so it reads against a bright ceiling; no full-face glow, which would bloom |
| Budget    | 120 triangles per sign with its hangers; instanced. Low LOD is one quad per face                                                              |
| Placement | At every junction, and every 20 to 25 m along a straight run, always at right angles to the walking line                                      |
| Reference | Airport and station overhead signs: dark field, pale symbols, strict grid                                                                     |

A wall-mounted variant (0.6 m by 0.6 m, one icon) covers doors: toilets, lifts, stairs.

### 1.3 Cinema box-office counter

The ticket desk at the cinema entrance. Sourcing found only free-standing ticket booths
on an account-gated site, which are the wrong object.

|             |                                                                                                                                                          |
| ----------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Size        | 3.6 m long for two serving positions (1.8 m each), 0.75 m deep                                                                                           |
| Heights     | Customer shelf at 1.05 m for humans with a lowered bay 0.9 m wide at 0.7 m, which is also the height a raccoon can reach; staff worktop at 0.75 m behind |
| Front       | A raked or fluted front panel with a toe recess 0.1 m tall, a 0.08 m gold trim line under the shelf, and a soft light strip washing down the front       |
| On top      | Per position: a till screen facing staff, a small customer display, a ticket slot. A low glass screen 0.35 m tall is optional                            |
| Behind      | A back wall 3.6 m wide and 2.8 m tall with the showtimes board (a 2.4 m by 0.9 m emissive panel drawn by the game) and the cinema's mark above it        |
| Above       | A canopy or light box 3.6 m by 0.5 m at 2.6 m with warm bulbs along the front edge: the one "cinema" signal that reads from across the atrium            |
| In front    | Queue posts (see 1.4) in a single switchback lane 1.0 m wide                                                                                             |
| Budget      | Counter 1,500 triangles, back wall and canopy 1,000; bulbs are instanced or one emissive texture                                                         |
| Interaction | A staff townsfolk at the till (Lane 22's people at work). The buy prompt opens the showtimes; money leaves only after the real transaction succeeds      |

### 1.4 Queue posts

Recorded on Sketchfab only (`sf-velvet-rope-poles`, `sf-stanchions`), behind a login,
at 6,900 to 25,800 triangles, which is far too many. They are trivial to build.

|        |                                                                                                                               |
| ------ | ----------------------------------------------------------------------------------------------------------------------------- |
| Post   | 0.95 m tall, 0.05 m diameter, on a 0.32 m diameter weighted base 0.03 m thick, with a 0.07 m head                             |
| Link   | Belt type: a flat strap 0.05 m tall between heads, up to 2.0 m. Rope type: a sagging rope with 0.15 m of drop, for the cinema |
| Budget | 80 triangles a post, 12 a belt. Instanced                                                                                     |
| Note   | A raccoon is 1.1 m tall, so the belt sits at its shoulder. That is funny and should be kept                                   |

### 1.5 Bench, bins and food-court set

A bench with a back and the bins are in `street-furniture.md` (sections 5 and 2); the mall uses the same pieces with a stone or terrazzo plinth.

**Food-court set.** Table 0.7 m square or 0.8 m round on a single pedestal with a 0.45 m weighted base, top at 0.74 m; add a low table at 0.5 m for raccoons. Chair: a one-piece moulded shell on four thin legs, seat at 0.45 m, 0.5 m wide. Fixed four-seat clusters (a table with four swing seats on one frame) suit the busiest rows. Budget: 250 triangles a table, 350 a chair. Slots: `top` (laminate or `acg-terrazzo018`), `shell` (one of four brand colours), `metal`. Best example seen: a mall dining set modelled from a real food court (`sf-mall-food-court-dining-set`, 26,204 triangles): note how plain it is; the life comes from trays, cups and people. The planting is
covered by Poly Haven and passed its decimation trial (`docs/screens/lane33-assets/decimation-trial.webp`).

---

## Material slots, all mall items

| Item               | Slots                                                                                                                                                                                      |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Directory totem    | `body` (dark brushed metal), `cap` (gold), `panel` (emissive, drawn by the game), `glass`                                                                                                  |
| Hanging signs      | `blade` (dark matte), `face` (drawn by the game), `edge` (emissive), `hanger`                                                                                                              |
| Box-office counter | `front` (fluted panel: timber or coloured laminate), `top` (stone or `acg-terrazzo013`), `trim` (gold), `glow` (emissive strip), `board` (emissive, drawn by the game), `bulbs` (emissive) |
| Queue posts        | `post` (polished or black metal), `belt` or `rope` (brand colour)                                                                                                                          |
