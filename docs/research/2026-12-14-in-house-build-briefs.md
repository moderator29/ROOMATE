# In-house build briefs: what no free source covers

**Lane 33, Cloud D, 14 December 2026.** The sourcing search
(`docs/research/2026-12-14-asset-sourcing.md`) found no usable free model, downloadable
without an account, for the items below. Each one also carries the game's own words,
marks or colours, so building it is the right answer anyway. These are briefs for the
lane that owns the place; they are not designs, and the owning lane decides the look.

Dimensions are real-world metres. The raccoon stands about 1.1 m tall
(`tools/assets/README.md`), so anything a raccoon uses is sized for that, and anything
a townsfolk human uses is sized for an adult. Where the two disagree, the brief says so.

Shared rules, from `CLAUDE.md` and `docs/LANES.md`:

- No real brand, flag, country or currency. No words baked into a texture: text is
  drawn by the game from `packages/content`, so it can be translated and changed.
- Icons from the one set (Lucide) or the game's own art. Touch nothing with a logo.
- Deep purple, gold and cream from the identity boards for anything that is ROOMATE's
  own signage.
- A triangle budget per item is given. Each needs one low LOD.

---

## Part 1. The mall, for Lane 20

### 1.1 Directory totem

The free-standing "you are here" sign at each mall entrance and atrium corner.

| | |
| --- | --- |
| Size | 0.9 m wide, 2.1 m tall, 0.18 m deep, on a 1.1 m by 0.4 m base plate 0.04 m thick |
| Screen or panel | 0.75 m by 1.2 m, its centre 1.25 m above the floor for humans; add a second, lower strip at 0.6 to 0.9 m so a raccoon can read it |
| Build | A slim slab with a 20 mm chamfer, a dark frame, an emissive panel, a gold cap strip 0.06 m tall, and a recessed plinth so it appears to float 0.03 m off the floor |
| Content | Drawn by the game: a floor plan with a "you are here" dot, a list of shops by floor, the mall's own mark. Both faces carry it |
| Materials | Brushed dark metal body (roughness about 0.4), glass front on the panel with a faint reflection, emissive at about 1.5 by day and 3 at night |
| Budget | 400 triangles; the low LOD is a box of 12 |
| Interaction | A prompt at 1.2 m opens the mall map; this is the surface for W-13 (built, open, planned, locked) inside the mall |
| Reference | Any modern mall or transport-hub totem: tall, thin, lit, readable from 10 m. Study the proportions on `docs/research/library/mall-interior.md` |

### 1.2 Hanging wayfinding signs

Ceiling-hung blades that point to lifts, toilets, the food court, the cinema and exits.

| | |
| --- | --- |
| Size | Blade 1.8 m long, 0.3 m tall, 0.05 m thick; a short version at 1.2 m for corridors |
| Height | Underside 2.6 m above the floor, never lower, so it clears the camera behind a walking player |
| Hangers | Two 12 mm rods or wires from the ceiling, 0.25 m in from each end, with a small cylindrical boss where they meet the blade |
| Layout | Up to four cells per face: an arrow, an icon, a two-word label. Cells 0.42 m wide with a thin divider. Both faces |
| Content | Drawn by the game. Icons first, words second: a player should find the toilets without reading |
| Materials | Dark matte blade, cream icons and text, a thin emissive edge strip so it reads against a bright ceiling; no full-face glow, which would bloom |
| Budget | 120 triangles per sign with its hangers; instanced. Low LOD is one quad per face |
| Placement | At every junction, and every 20 to 25 m along a straight run, always at right angles to the walking line |
| Reference | Airport and station overhead signs: dark field, pale symbols, strict grid |

A wall-mounted variant (0.6 m by 0.6 m, one icon) covers doors: toilets, lifts, stairs.

### 1.3 Cinema box-office counter

The ticket desk at the cinema entrance. Sourcing found only free-standing ticket booths
on an account-gated site, which are the wrong object.

| | |
| --- | --- |
| Size | 3.6 m long for two serving positions (1.8 m each), 0.75 m deep |
| Heights | Customer shelf at 1.05 m for humans with a lowered bay 0.9 m wide at 0.7 m, which is also the height a raccoon can reach; staff worktop at 0.75 m behind |
| Front | A raked or fluted front panel with a toe recess 0.1 m tall, a 0.08 m gold trim line under the shelf, and a soft light strip washing down the front |
| On top | Per position: a till screen facing staff, a small customer display, a ticket slot. A low glass screen 0.35 m tall is optional |
| Behind | A back wall 3.6 m wide and 2.8 m tall with the showtimes board (a 2.4 m by 0.9 m emissive panel drawn by the game) and the cinema's mark above it |
| Above | A canopy or light box 3.6 m by 0.5 m at 2.6 m with warm bulbs along the front edge: the one "cinema" signal that reads from across the atrium |
| In front | Queue posts (see 1.4) in a single switchback lane 1.0 m wide |
| Budget | Counter 1,500 triangles, back wall and canopy 1,000; bulbs are instanced or one emissive texture |
| Interaction | A staff townsfolk at the till (Lane 22's people at work). The buy prompt opens the showtimes; money leaves only after the real transaction succeeds |

### 1.4 Queue posts

Recorded on Sketchfab only (`sf-velvet-rope-poles`, `sf-stanchions`), behind a login,
at 6,900 to 25,800 triangles, which is far too many. They are trivial to build.

| | |
| --- | --- |
| Post | 0.95 m tall, 0.05 m diameter, on a 0.32 m diameter weighted base 0.03 m thick, with a 0.07 m head |
| Link | Belt type: a flat strap 0.05 m tall between heads, up to 2.0 m. Rope type: a sagging rope with 0.15 m of drop, for the cinema |
| Budget | 80 triangles a post, 12 a belt. Instanced |
| Note | A raccoon is 1.1 m tall, so the belt sits at its shoulder. That is funny and should be kept |

### 1.5 Still to source for the mall

A bench with a back, waste and recycling bins and a food-court table set have
candidates only behind a login (batch 5). If the founder does not want to use his
account, they are small builds: see Part 2 for the bench and the bins. The planting is
covered by Poly Haven and passed its decimation trial (`docs/screens/lane33-assets/decimation-trial.webp`).

---

## Part 2. Street furniture, for Lanes 21 and 28

The free sources that download without an account have a Victorian gas lamp
(Poly Haven), a toy lamp of 176 triangles (KayKit) and rusted dustbins. None is the
modern street in `docs/refs/benchmark/2026-12-14-high-gen/ref-modern-duplex-street.jpg`.

### 2.1 Modern street lamp

| | |
| --- | --- |
| Size | Residential: 6 m column, 1.2 m arm. Main road: 9 m column, 2 m arm. Pedestrian: 4 m post-top |
| Column | Tapered, 0.16 m at the base to 0.08 m at the top, with a 0.3 m tall access door and a 0.25 m base flange |
| Head | A flat LED head 0.6 m by 0.25 m by 0.06 m, tilted 5 degrees, with an emissive underside |
| Light | One spot light per lamp only on high tiers; on low tiers an emissive head and a baked pool on the road. Warm white on residential streets, neutral on main roads |
| Spacing | About 25 to 30 m on one side of a residential street; both sides, staggered, on a main road |
| Budget | 300 triangles, low LOD 40 |

### 2.2 Litter and recycling bins

| | |
| --- | --- |
| Litter bin | 0.45 m diameter or square, 0.95 m tall, with a hooded top and a 0.2 m opening, on a short plinth |
| Recycling set | Three joined bodies, 1.35 m wide in all, 0.45 m deep, 1.0 m tall. Told apart by an icon and a colour band on each, never by words |
| Materials | Dark powder-coated steel with a timber-slat or perforated wrap to match the bench |
| Budget | 200 triangles a body |
| Life | A bin is a place rubbish goes: give it an interaction point so NPCs and players can use it |

### 2.3 Bollards

| | |
| --- | --- |
| Fixed | 0.14 m diameter, 0.9 m tall, flat cap with a 0.02 m reflective band 0.1 m from the top |
| Lit | 0.16 m diameter, 1.0 m tall, with a 0.12 m emissive ring under the cap, for paths and plazas |
| Spacing | 1.5 m centre to centre where they stop cars; a raccoon must pass between |
| Budget | 48 triangles. Instanced |

### 2.4 Bus shelter

| | |
| --- | --- |
| Size | 4.0 m long, 1.5 m deep, 2.5 m to the roof underside |
| Build | Four slim posts, a flat cantilevered roof 0.1 m thick with a 0.3 m front overhang, glass back and one glass end panel with a dot frit at 1.0 m and 1.5 m, and a second frit at 0.5 m for raccoons |
| Inside | A perch bench 2.0 m long at 0.45 m, and a second at 0.3 m; a route panel 0.6 m by 0.9 m drawn by the game; a lit advert panel 1.2 m by 1.8 m at the closed end, fed by Lane 11's brand pipeline |
| Flag | A stop pole 2.8 m tall with a round sign 0.45 m across showing the bus icon |
| Budget | 600 triangles |
| Life | People wait here: it is a people-in-a-place spot and the surface for the bus timetable |

### 2.5 Bench with a back

`ph-modular-street-seating` (CC0, shortlisted) is the base: modern timber slats on
steel. It has arm rests and no back. Either add a slatted back 0.4 m tall, raked 10
degrees, to that kit at intake, or build the bench to match: seat 1.8 m long, 0.45 m
deep, 0.45 m high; back top at 0.85 m. Budget 300 triangles.

---

## Part 3. Homes, for Lane 26: what cannot be sourced free without an account

Poly Haven's modern pieces cover armchairs, coffee and side tables, a sideboard,
shelving, lamps, a ceiling fan, a cooker and plants (batches 2 and 7). Everything
below has no CC0 candidate that downloads without an account. The only free source is
one author's room series on Sketchfab (CC BY, batch 4), which needs the founder's
login. Until he answers, these are builds for Lane 7's interior kit.

| Item | Key dimensions | Note |
| --- | --- | --- |
| Sofa, three-seat | 2.2 m long, 0.95 m deep, seat at 0.42 m, back at 0.8 m | Two looks: a low modular block sofa and a slim-armed one on legs |
| Bed with headboard | Double 1.6 m by 2.0 m, mattress top at 0.5 m, headboard to 1.1 m | A padded headboard panel wider than the bed is the cheap luxury signal |
| Bedside table | 0.45 m by 0.4 m, 0.5 m tall | `ph-side-table-01` (shortlisted) can serve |
| Wardrobe | 1.8 m wide, 0.6 m deep, 2.2 m tall, sliding doors | A fitted wall of flat doors with a shadow gap reads more expensive than a free-standing one |
| Kitchen units | 0.6 m modules, worktop at 0.9 m, wall units from 1.45 m to 2.15 m | Handleless fronts with a 20 mm recess |
| Kitchen island | 2.4 m by 1.0 m, 0.9 m tall, 0.3 m overhang for stools | Waterfall worktop ends |
| Fridge | 0.7 m wide, 0.7 m deep, 1.9 m tall | Integrated behind a door panel in upper tiers |
| Sink and tap | 0.8 m by 0.45 m under-mounted bowl; tap 0.35 m tall | |
| Wall TV | 1.45 m by 0.82 m, 0.03 m thick, centre at 1.2 m | An emissive panel the game can draw to |
| Rugs | 2.0 m by 3.0 m and 1.6 m by 2.3 m, 0.015 m thick | Pattern from a texture, never a flat colour |
| Curtains | Full height, 2.6 m drop, in 0.6 m panels | Soft vertical folds in the mesh, not a flat plane |
| Bathroom | Basin unit 0.8 m wide at 0.85 m; walk-in shower 0.9 m by 1.4 m with one glass screen; bath 1.7 m by 0.75 m; wall-hung toilet | Nothing free was found for bathrooms at all |
| Lounger | 2.0 m by 0.7 m, 0.35 m high, back raised 30 degrees | Needs Lane 3's lying pose (W-08) |
| Parasol | 2.7 m canopy at 2.3 m, on a 0.5 m base | |
| Balcony chair | 0.6 m wide, seat at 0.42 m | `ph-outdoor-table-chair-set-01` (shortlisted) covers a bistro set |
| Potted fig and olive | 1.6 to 2.0 m tall in a 0.45 m pot | Build with EZ-Tree (R-29) and leaf cards; the Poly Haven plants passed decimation and can fill in |
