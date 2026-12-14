# District kit cards

Lane 9, 14 December 2026, evening. Queue item R-09 in `docs/IDEAS.md`.

One card per district, so seven lanes build one city to the same sheet. The
directive asks that a district be "identifiable even before the player reads its
name" (master directive §3D, follow-up §6). A card says what makes that true: what
the ground is made of, what the buildings are clad in, what stands on the
pavement, what the signs look like, the colour of its light at night, what it
sounds like, who walks there and why a player goes.

**Owner:** Lane 2 builds to these cards and may change them. Changes go in this file
with a date, so other lanes see them. Lane 9 keeps the cards in step with the
founder's chat and the reference frames.

**Read with:** `docs/QUALITY-BAR.md` (the bar), `docs/design/STREETS.md` (the
streets design: roads, lots, vendors, sounds, the Ring Road), `docs/RESEARCH.md`
§F (the CC0 asset IDs) and §G (techniques and costs), `docs/DECISIONS.md` (the
14 December 19:40 render foundation).

---

## 0. A naming conflict to rule on first

The cards cover every district name that exists today, and two lists disagree:

- `packages/content/src/city/places.ts` lists **Lampside** ("Clubs, bars and late
  buses") and **The Green** ("Parks, water and benches") as Riverside districts.
  Players can already see both on the map, dimmed. **Saltmere** is the next city
  along the coast.
- `docs/design/STREETS.md` §4, ruled on 14 December, gives Riverside five
  districts: Market Row, Larkhill, the Old Lanes, Hillcrest and Tower Quay. It does
  not mention Lampside or The Green.
- The master directive names Market Row, Lampside, The Green and Saltmere as
  established and says not to rename them casually.

**Lane 9's recommendation:** Riverside has **seven** districts, the five in
STREETS.md plus Lampside (nightlife) and The Green (park and water). This keeps
every name players have seen and every name the founder listed. Nothing is renamed.
Lampside takes the club and late-night venues that STREETS.md had no home for.
The Green takes the large park, the lake and the recreation the directive asks for
(§11: courts, pitches, picnic areas). Market Row keeps The Long Night where it
stands today. **This needs the coordinator's ruling** and a line in
`DECISIONS.md`, and it is Lane 2's "world naming map before any rename" task.

---

## 1. Rules every district shares

Each card only lists what is **different**. These rules apply everywhere.

**Construction.**

- Metre-true. Storey 3.0 m for homes and 3.5 m for offices; ground-floor retail
  4.5 m; doors 2.1 m; counters 0.9 m. The raccoon's scale is read against these.
- Kerb 0.14 m high with a 0.3 m edge stone. Dropped kerb plus tactile paving at
  every crossing. A drain every 20 m along the gutter (`STREETS.md` §6), a manhole
  at every junction.
- Every building meets the ground with a plinth or a darker base band, and a
  contact shadow (R-03). Nothing floats.
- Road paint uses instanced decals with worn edges (R-02). Give-way lines,
  stop lines, zebra stripes, bay lines and arrows. Pictograms and numerals only on
  generic signs. Invented names only on named landmarks (`DECISIONS.md`, Streets
  ruling (a)).

**Texture budget.** One shared **city trim sheet** (sills, cornices, kerb faces,
window frames, fascia, railings) used by every district. On top of it, each
district has at most **three ground sets** and **three façade sets**, at 1K KTX2,
2K for one hero surface per district. Sets are shared between districts wherever a
card says "as Market Row".

**Light.** One sun and one HDRI per time of day for the whole city
(`RESEARCH.md` §F6). A district's look at night comes from its **own lamp colour
temperature, window-light density and signage**, not from a different sky.

**Weather.** Every ground material reads the one shared `wetness` value. Every
card notes what its people do in rain (R-11).

**Map accent.** Each district has one accent colour. It is used **only** for map
labels and boundaries, the district's place headers and its category chips. It
never becomes a surface colour, under the neutral-interface ruling of 14 December
19:00. The hex values below are proposals. Lane 5 turns them into tokens in
`styles/tokens.css` and checks contrast against the neutral base.

**Transitions.** Where two districts meet, the ground changes **at a kerb, a road
or a gateway**, never in the middle of a pavement. The Ring Road is the seam
between most of them.

---

## 2. The cards

### Market Row: the busy commercial street (built)

- **Reason to go:** shopping, the market hall, the Mend, Fairlight Square, The Long
  Night, work at the shops. It is the player's own street (Number 14, Flat 3B).
- **Reference frames:** `ref-downtown-crossing` (density, crossings, crowd);
  `ref-plaza-signage` for Fairlight Square's ground.
- **Silhouette:** three to five storeys, continuous frontage, shophouses with flats
  above, awnings at 3 m, one taller corner building per block.
- **Façades:** warm brick (ambientCG `Bricks097` family, Poly Haven `brick_wall_*`),
  painted render in muted warm colours, dark painted shopfront frames. Colour
  varies by a few percent per building through per-instance tint, as today.
- **Ground:** road in worn asphalt with patching (Poly Haven `worn_asphalt`,
  ambientCG `Asphalt031`). Pavement in 600 x 600 concrete slabs (Poly Haven
  `concrete_pavement_02`). Fairlight Square in large stone slabs with dark joints
  (ambientCG `PavingStones*`, large format). Market hall forecourt in brick pavers
  (`brick_pavement`).
- **Kerb and road:** 18 m street, parking one side, loading bay, two crossings, one
  signalled junction (R-05 starts here).
- **Street furniture:** cast-iron style lamp columns on a 25 m rhythm, bins at
  every crossing, benches facing the square, planters, a bus shelter, a phone-case
  table and a fruit stall (`STREETS.md` §7), bike hoops.
- **Signs:** each shop's own painted fascia with its invented name, projecting
  blade signs, chalkboards on the pavement. Warm colours, varied type.
- **Night:** warm 2700 K lamps; shop windows glow until closing, then shutters
  come down except The Late Shelf and The Long Night (`STREETS.md` §10); the most lit
  windows of any district.
- **Sound bed:** traffic, voices, shutters, the market (exists).
- **Crowd:** shoppers with bags, delivery workers, stall-holders, shop staff on
  breaks, families. Busiest late morning and early evening.
- **In rain:** shoppers walk under awnings, stalls cover up, the market hall fills.
- **Map accent:** terracotta, proposed `#C8643C`.

### Lampside: nightlife (listed, not built)

- **Reason to go:** clubs, bars, late food, live music, the night bus home. Night
  shifts for the Server and the Musician.
- **Reference frames:** `ref-night-corner-cafe` (wet corner, neon, lit awnings,
  trees with string lights); the night city frames in `1ce1749c-*`.
- **Silhouette:** older four- to six-storey corner buildings with deep cornices, a
  few converted warehouses with tall arched ground floors (club entrances), one
  small theatre-like music venue.
- **Façades:** darker stone and dark brick by day (Poly Haven `dark_brick_wall`,
  ambientCG `Concrete*` dark), black-painted shopfronts, metal roller doors.
- **Ground:** dark asphalt that shows wet reflections best (ambientCG `Asphalt033`).
  Granite-sett crossings (Poly Haven `cobblestone_floor_*`). Wide pavements of dark
  slabs where queues form.
- **Kerb and road:** narrower one-way streets, a taxi rank, a night-bus stop with a
  lit shelter.
- **Street furniture:** queue barriers outside clubs, bouncer podiums, standing
  tables outside bars, trees with string lights, a grill cart under its own lamp, recycling crates behind the bars.
- **Signs:** **vertical neon blade signs** (one per venue), lit lettering over doors,
  posters on boards. The only district allowed controlled neon colour.
- **Night:** the district's real look. Cooler 4000 K street lamps against magenta,
  cyan and warm neon; venue doors spill light; bloom on mid and high tiers (R-06).
  By day it is quiet: shutters down, a delivery van, one café open.
- **Sound bed:** muffled bass through walls (louder at each door), voices,
  taxis idling, a far siren. Daytime: pigeons and a street sweeper.
- **Crowd:** groups of friends in going-out clothes, queues, staff, security, a
  busker. Very few people before 18:00.
- **In rain:** queues huddle under canopies, umbrellas, taxis scarce and dearer
  (R-11), reflections at their strongest.
- **Map accent:** neon magenta, proposed `#D13C8F`.

### The Green: park and water (listed, not built)

- **Reason to go:** recreation (football pitch, basketball court, tennis court,
  outdoor gym), a lake with a boathouse, picnics, jogging, dog walking, community
  events. Free things to do when the jar is empty.
- **Reference frames:** the park beside the road in `ref-skyline-boulevard`.
- **Silhouette:** open sky, tree canopy, low pavilions, a café kiosk, a boathouse,
  the Tower Quay skyline on one edge.
- **Façades:** timber and glass pavilions (ambientCG `WoodSiding*`), stone walls
  at the gates.
- **Ground:** gravel paths (ambientCG `Gravel0*`), grass (`Grass00*`), resin-bound
  paths for the jogging loop, court surfaces in painted acrylic (a flat PBR
  material with line decals), timber boardwalk at the lake (`Planks*`).
- **Kerb and road:** no through roads, only a service track and gates from the
  Ring Road and Tower Quay.
- **Street furniture:** park benches, litter bins, drinking fountain, lamp posts
  with lower poles, signposts with pictograms, a playground, picnic tables, a
  bandstand, an ice-cream bike on hot days (`STREETS.md` §7).
- **Signs:** a small number of carved timber signs and pictogram posts, no
  commercial signage except the kiosk.
- **Night:** sparse, warm low lamps along the main paths only; the lake reflects
  the skyline; the courts have floodlights until 22:00. Mostly dark, on purpose.
- **Sound bed:** birds, wind in the trees, ball bounces near the courts, ducks,
  distant traffic from the Ring Road.
- **Crowd:** joggers, dog walkers (dogs on leads), families, players on the courts,
  picnickers on warm days, a park keeper.
- **In rain:** the park empties except dog walkers and one jogger; people shelter at
  the bandstand and the kiosk.
- **Map accent:** moss green, proposed `#4E8A4A`.

### Larkhill: quiet, modern homes (designed, `STREETS.md`)

- **Reason to go:** home for several characters (Glasshouse, the Crypto Degen's
  duplex), the café, the bakery kiosk, the playground, the weekend street party.
- **Reference frame:** `ref-residential-street`. This is the card that frame is
  for: cream render over dark brick, flat roofs with dark fascia, glass balcony
  rails, clipped hedges, a curved road, a granite kerb, a pale concrete driveway.
- **Silhouette:** two storeys, flat roofs, cubic volumes with cantilevered upper
  floors, garages, front gardens.
- **Façades:** cream or pale-grey render or cladding (Poly Haven
  `exterior_wall_cladding`), a dark brick plinth (ambientCG `Bricks1*` dark),
  black window frames, frameless glass balustrades.
- **Ground:** smooth, clean asphalt (Poly Haven `clean_asphalt`); pale concrete
  driveways (`grooved_concrete_driveway`); narrow concrete footpaths; grass verges
  and hedges.
- **Kerb and road:** 14 m curved streets, a cul-de-sac with a turning circle,
  speed bumps, parking both sides, granite kerbs with a visible edge line.
- **Street furniture:** low bollard lights at driveways, house numbers on posts,
  wheelie bins on bin day (`STREETS.md` §9), young street trees with stakes, a
  post box, a bus stop on the entry road.
- **Signs:** none except numbers and pictogram road signs. The café has a small
  timber sign.
- **Night:** soft 3000 K, low and sparse lamps; porch and path lights; windows lit
  by who is home; TV glow in living rooms.
- **Sound bed:** birds, a lawnmower, a distant car, kids in the cul-de-sac
  (`STREETS.md` §11).
- **Crowd:** residents walking to the bus, joggers, parents with buggies, children
  (young versions) in the cul-de-sac, a delivery rider.
- **In rain:** streets nearly empty; cars instead of walking; children inside.
- **Map accent:** sage, proposed `#7FA38A`.

### The Old Lanes: leafy, lived-in, a bit worn (designed)

- **Reason to go:** Number 9 (the shared house), the barber, the launderette, the
  corner shop, the community hall, the car-wash crew.
- **Reference frames:** none of the 14 December frames shows it directly. Use the
  residential frame's hedges and trees, aged.
- **Silhouette:** two- and three-storey terraces with pitched roofs and chimneys,
  bay windows, big mature trees meeting over the street.
- **Façades:** older red and brown brick (Poly Haven `brick_wall_0*`, `mossy_brick`
  for garden walls), painted window frames, a few rendered houses in faded colours.
- **Ground:** older asphalt with many patches and cracks (Poly Haven
  `road_damaged_clean`), cobbled gutters (`cobblestone_floor_*`), narrow
  pavements in worn slabs, moss in joints.
- **Kerb and road:** 10 m one-way side streets, parking one side, cars half on the
  pavement in one or two spots (the humour of it).
- **Street furniture:** older lamp posts, front-garden walls and gates, bins kept
  in front gardens, bike locked to railings, a little book-swap cabinet on a post.
- **Signs:** hand-painted shop signs, the launderette's lit window, a barber's
  pole-shaped light with invented colours.
- **Night:** warm 2700 K, lamps further apart than Market Row, so pools of light
  with darker gaps; kitchen windows lit.
- **Sound bed:** birds, a radio through a window, a bicycle bell, a dog
  (`STREETS.md` §11).
- **Crowd:** residents, students, a postal worker, neighbours chatting over
  walls, a cat on a wall.
- **In rain:** water runs in the cobbled gutters; people run between doors.
- **Map accent:** brick red, proposed `#9A4A3C`.

### Hillcrest: premium, gated (designed)

- **Reason to go:** The Crest (the Boss's home), the members' café, the tennis
  court, the jogging path, visiting someone rich.
- **Reference frames:** the residential frame, scaled up: larger plots, pools,
  stone.
- **Silhouette:** large single and two-storey villas behind walls and gates,
  landscaped verges, pools, the hill so the city is visible below.
- **Façades:** pale stone and white render, timber screens, large glass sliding
  walls, dark metal frames (ambientCG `Facade0*` glass, Poly Haven
  `concrete_tile_facade`).
- **Ground:** dark, clean asphalt loop road; stone-sett driveways
  (`herringbone_pavement_02`); lawns; gravel garden paths.
- **Kerb and road:** a 9 m gated loop road, a guardhouse with a barrier at the
  bottom, no through traffic, verge lights.
- **Street furniture:** guardhouse, barrier, intercom posts at gates, hedges, sculpted
  trees, a few lit bollards. Almost nothing else: emptiness is the luxury.
- **Signs:** only house names cut into stone at gates.
- **Night:** low, dim uplights in gardens and on trees; pool glow; sparse lamps;
  the city lights below.
- **Sound bed:** wind, sprinklers, a pool pump, a gate motor (`STREETS.md` §11).
- **Crowd:** very few: a guard, gardeners, a dog walker, a resident jogging.
- **In rain:** nobody outside; gate staff under the guardhouse roof.
- **Map accent:** stone gold, proposed `#B59A5A`. Gold is reserved for earned
  things in the interface, so Lane 5 should test this against that rule and
  darken it if they clash.

### Tower Quay: tall, glassy, river light (designed; Lane 2's current focus)

- **Reason to go:** work in offices, the supermarket, the electronics shop, the
  gym, homes in the towers (the Banker's penthouse in Tower Nine), the riverside
  walk, the plaza vendors (newspaper kiosk, shoe shiner).
- **Reference frames:** `ref-skyline-boulevard` (wide tree-lined boulevard, glass
  towers, a footbridge with stairs, park beside the road, sun haze); the
  `ref-plaza-*` frames (large slabs, bollards, planters, signage pillars,
  overhead walkways).
- **Silhouette:** towers from 12 to 40 storeys, a few distinctive tops, podiums of
  shops and lobbies at street level, a footbridge over the boulevard, the river on
  one side. The skyline is visible from every other district.
- **Façades:** glass curtain walls with mullions (ambientCG `Facade021A`–`025C`),
  pale and dark stone towers with deep window reveals, metal fins, lit lobbies.
  Building kit: the free part of the Quaternius Downtown City MegaKit (R-08,
  CC0-only packs per the 19:40 ruling).
- **Ground:** the founder's plaza focus. Large-format pale stone slabs with dark
  joints and inset linear drains (ambientCG `PavingStones*` large format, Poly Haven
  `concrete_pavers_02/03`). Granite kerbs. Boulevard asphalt clean and dark with
  crisp paint. Tactile paving at every crossing.
- **Kerb and road:** the boulevard with a central reservation of trees, a bus
  lane, signalled crossings, a drop-off lay-by at each tower lobby, an underground
  car-park ramp (`STREETS.md` §6).
- **Street furniture:** stainless bollards, long stone benches, big planters with
  trees, signage pillars (lit wayfinding with pictograms), bike racks, a bus shelter
  with a timetable screen, kiosks, a fountain, the footbridge with stairs and a lift.
- **Signs:** restrained. Tower names in metal letters at lobby level, lit
  wayfinding pillars, the shops' signs inside their glass podiums.
- **Night:** cool 4000 K lamps on tall columns; tower windows lit in office
  patterns that thin out after 20:00; lobby glow; the river reflects the towers.
- **Sound bed:** traffic, the river, a bus pulling away, lifts in the lobby
  (`STREETS.md` §11), footsteps on stone.
- **Crowd:** office workers at rush hour and lunch, security at lobbies, couriers,
  shoppers, tourists photographing the skyline, joggers on the river walk.
- **In rain:** everyone moves fast between lobbies, the footbridge is busy, the
  plaza empties, the stone looks wet and dark.
- **Map accent:** river blue-grey, proposed `#4F7A9A`.

### The Ring Road: the seam (designed)

- **What it is:** the main road joining the districts (`STREETS.md` §4): two lanes
  each way, central reservation with trees, the roundabout with the fountain, a
  taxi rank, bus stops in every district, the slip road to the airport.
- **Ground:** the city's main asphalt, the best-kept surface, crisp paint, a
  cycle lane in coloured asphalt with bike pictograms.
- **Furniture:** tall lamp columns, crash barriers where needed, gantry signs with
  pictograms and numerals, bus shelters.
- **Night:** a continuous line of lamps, the brightest road in the city; car
  head and tail light streams.
- **Why it matters:** every transition between districts happens across it, so the
  ground and façade change at its kerbs and the player always knows when they have
  crossed into somewhere else.

### Saltmere: the next city along the coast (listed)

- **Reason to go:** a trip. Docks, ferries, the beach, cheaper rent. The first
  flight or ferry destination.
- **Reference frames:** none yet; `docs/design/WEATHER.md` puts the warm coastal
  climate here. The beach design is Lane 2's (`BEACH.md`, to be written).
- **Silhouette:** low, sun-bleached two- to four-storey buildings, a harbour with
  cranes, a long promenade, a ferry terminal.
- **Façades:** white and pastel render, faded by sun; timber at the harbour;
  corrugated metal sheds (ambientCG `CorrugatedSteel009`).
- **Ground:** sun-bleached asphalt, sand drifts on the promenade (decals), concrete
  quay edges with bollards and rope, timber boardwalks, sand.
- **Furniture:** promenade railings, palm-type and pine trees (invented species
  silhouettes, no landmarks), beach showers, kiosks, boat moorings.
- **Night:** warm promenade lamps, harbour lights on the water, a lit ferry.
- **Sound bed:** waves, gulls, rigging clinking, a ferry horn.
- **Crowd:** holidaymakers, dock workers, fishermen, ferry passengers.
- **In rain or wind:** the beach clears, the sea gets rough, ferries may wait.
- **Map accent:** sea teal, proposed `#2F8F8A`. Shown only on the world map, since
  it is another city.

---

## 3. How a lane uses a card

1. Before building in a district, read its card and the reference frame it names.
2. Put the card's ground and façade sets in the district's material batch. Do not
   add a set the card does not list without updating the card.
3. Shoot the district at 844x390 from the player's camera, by day, at night and in
   rain, beside the named frame. If someone shown the shot without its name could
   not tell which district it is, the card has not been followed, or the card is
   wrong. Fix whichever it is.
4. Lane 5 reads the map accents. Lane 3 reads the crowd mixes. Lane 1 reads the
   road kinds and the taxi and bus points. Lane 7 reads the façades for interiors
   seen through windows.

## 4. Acceptance

- A test in `packages/world` asserts that each built district's material batches use
  only the sets its card lists (once the cards become content data: see below).
- A Playwright shot per district (day, night, rain) at 844x390 sits in
  `docs/screens/districts/` beside its reference frame.
- The map accent of each district passes a contrast check on the neutral base.

**Next step (Lane 2's call):** turn each card into a typed record in
`packages/content` (`districtKit`), so the generator reads the card rather than
a lane remembering it. The cards here are the brief for that table.
