# Streets: neighbourhoods where people live, work, shop and travel

**Lane 7 design, 14 December 2026. Built by Lane 2 (districts, the house
kit, street dressing, street life), Lane 1 (traffic, parked and moving cars,
buses, taxis, delivery vans), Lane 3 (crowd spacing, people doing things on
the pavement), Lane 5 (the map, wet and snowy roads), Lane 8 (story scenes
on the street).**

> "I want all houses around road to not only be duplex for story building
> there should be areas that looks is very modern 3d clean bungalow with
> different designs some duplex, some with cool attractive real cars ...
> should be road sides stuffs to buy" (founder, 14 December)

> "Avoid repeating one house prefab with different paint colours. Use
> modular architectural systems with multiple real design variations." (the
> directive he sent, §3)

> "The player should be able to stand on a road and feel that people live,
> work, shop and travel there." (the directive, §4)

---

## 1. What it is, in one paragraph

Riverside grows from one street to five districts, each with its own
character: **Market Row** (busy, commercial, what exists today), **Larkhill**
(modern bungalows and duplexes on quiet curved streets), **the Old Lanes**
(older houses, a shared house, terraces, trees), **Hillcrest** (a gated
estate on the hill, pools and garages, The Crest at the top) and **Tower
Quay** (apartment blocks and the Tower Nine penthouse by the river). They are
joined by one main road with a roundabout, bus stops, a taxi rank and
crossings. Every house is assembled from a modular kit with real design
variants (roof shape, materials, openings, balcony, garage, gate, garden),
so no two neighbours match. The pavements are used: people walk dogs, wait
for buses, sell from kiosks, carry shopping, put the bins out, chat at gates.

---

## 2. What it changes in the repository

- **The generator already exists.** `docs/world/SCHEMA.md` §3 and §4 define
  `DistrictDef`, the seeded `generateDistrict`, the six archetypes and the
  ten-part kit; `packages/world/src/district` builds Market Row from
  `MARKET_ROW` in `packages/content/src/city/market-row.ts`. This design
  adds **residential archetypes** and **variant parts** to that kit and new
  `DistrictDef`s. Market Row is not rebuilt.
- **Residential lots are deeper.** Market Row's lots are 11 m deep because
  they are shopfronts. A house needs a front yard and a garden: residential
  lots are 18 to 26 m deep, with a setback from the pavement (section 5).
- **Street furniture keeps its measured sizes.** `city/street-furniture.ts`
  (lamps, traffic lights, bollards, drains, kerbs, postbox, hydrant, trees)
  is reused as it is. Its rule that generic signs carry no words stays.
  **Named landmarks are the exception the founder asked for**: the school
  gate (`SCHOOL.md`), the airport (`AIRPORT.md`), hotels and shop names carry
  their invented names in letters we own. Road signs, house numbers and bus
  stops use numerals and pictograms only (D-012: numerals are wayfinding).
- **Vehicles come from `transit/vehicles.ts`** (`VEHICLE_KINDS`,
  `TRAFFIC_MIX`, `PARKED_CAR_KEEP_OUT`) and from Lane 1's `VEHICLES.md` for the
  new models. Street width and lane maths stay as `MARKET_ROW.grid` documents
  (18 m, so a parked row and a moving lane never touch).
- **Homes on these streets are the homes of `HOMES.md`.** Every starting home
  of the eighteen characters has its lot named in section 4.

---

## 3. Why it matters

1. **The first look outside the door** decides whether the world is a set or
   a city. Variety on one street is the cheapest big win in the game.
2. **Where you live says who you are**, and the street is where other
   players see it.
3. **Things to do between places**: buy from a kiosk, catch a bus, chat with
   a neighbour, help with the bins.
4. **Different moods**: busy Row, quiet Larkhill, leafy Old Lanes, rich
   Hillcrest, tall Tower Quay. The map stops being one colour.

---

## 4. The five districts

| District                | Mood                         | Roads                                                            | Homes                                                                | Shops and services                                                                                                                                                                 | Starting homes here                                                                                                                                 |
| ----------------------- | ---------------------------- | ---------------------------------------------------------------- | -------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Market Row** (exists) | Busy, commercial             | Two-lane street, crossings, a junction with lights               | Shophouses, tenements, Number 14                                     | The Late Shelf, Green Crate, Second Thread, Nail and Bucket, Long Room, Short Lease, the market hall, the Mend, Fairlight Square, the Long Night; Ringtail Academy at the park end | Flat 3B, the caretaker's flat, the Server's flat over the Long Night, the Musician's studio over a shop, the Shopkeeper's family home over the shop |
| **Larkhill**            | Quiet, modern, new           | Curved residential streets, a cul-de-sac, speed bumps, footpaths | Bungalows (three designs), duplexes, starter houses                  | A café, a bakery kiosk, a small park with a playground                                                                                                                             | Glasshouse (Tech Bro), the Crypto Degen's duplex, the Meter Man's starter house                                                                     |
| **The Old Lanes**       | Leafy, lived-in, a bit worn  | Narrow side streets, one-way, cobbled edges, big trees           | Older houses, terraces, the shared house Number 9, a family home     | A barber, a launderette, a corner shop, a church-shaped community hall with no symbol                                                                                              | Number 9 (Gym Bro, Rider, Freeloader), the Cook's older house, the Nurse's flat near the Mend                                                       |
| **Hillcrest**           | Premium, calm, behind a gate | One gated loop road up the hill, a guardhouse, landscaped verges | Gated `duplex-pool` villas (four designs), large bungalows           | A members' café, a tennis court, a jogging path                                                                                                                                    | The Crest (Boss)                                                                                                                                    |
| **Tower Quay**          | Tall, glassy, river light    | A boulevard with a central reservation, a bus lane               | Apartment blocks of four heights and three facade styles, Tower Nine | A supermarket, an electronics shop, a gym, offices                                                                                                                                 | Tower Nine penthouse (Banker), the Influencer's one-bed, the Night Owl's studio                                                                     |

**Joined by** the **Ring Road**: a main road with two lanes each way, a
roundabout with a fountain at the centre (Market Row, Larkhill and the Old
Lanes meet there), bus stops every district, a taxi rank at the roundabout,
and the slip road to the airport (`AIRPORT.md`).

**Streaming.** Each district is its own streamed area with the LOD tiers of
`SCHEMA.md` §5. The player's own district and the next one along are loaded;
the others are far silhouettes. Districts are about 180 m across so a walk
from one side to the other is about a minute.

---

## 5. The house kit: modular, with real variants

The founder's ask is "different designs", the directive's is "not one prefab
with different paint". So a house is chosen from **design families**, and
each family has its own parts.

### 5.1 Residential archetypes

Added to `BuildingArchetype` beside the six that exist:

| Archetype         | Floors      | Families (each a real design, not a colour)                                                                                                                                                                                |
| ----------------- | ----------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `bungalow`        | 1           | **Flatline** (flat roof, deep overhang, full-height glass, timber slats), **Gable** (one big pitched roof, white render, dark windows), **Courtyard** (L-shape round a patio, low hip roof, stone base)                    |
| `duplex`          | 2           | **Stack** (offset upper box, cantilever, balcony), **Twin** (mirrored pair with a shared wall), **Split** (two roof heights, a stair window)                                                                               |
| `villa`           | 2 to 3      | **Terrace villa** (stepped terraces, pool on the lower level), **Pavilion** (wide, flat roofs, columns, a glass hall), **Hill house** (built into the slope, garage below), **Classic** (symmetrical, pitched roof, porch) |
| `older-house`     | 2           | **Brick terrace** (a row of four, chimneys, bay windows), **Detached old** (render, porch, timber windows, a wonky gutter)                                                                                                 |
| `starter`         | 1 to 2      | **Box** (simple, a porch light, a small yard), **Cottage** (pitched roof, one dormer)                                                                                                                                      |
| `block`           | 3, 6, 9, 14 | **Brick block** (balconies in a grid), **Glass block** (curtain wall, banded floors), **Render block** (white, colourful balcony fronts)                                                                                   |
| `penthouse-tower` | 20          | One per city: Tower Nine, the tallest silhouette                                                                                                                                                                           |

### 5.2 Variant parts

Each family draws from these; the seeded generator picks per lot.

| Part                | Variants                                                                                                                                                         |
| ------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Roof                | Flat with parapet, flat with overhang, gable, hip, mono-pitch, butterfly; materials: tile, metal, slate, green roof                                              |
| Walls               | Render (four tints), brick (two), timber cladding, stone base, concrete, glass                                                                                   |
| Windows             | Grid, full-height, ribbon, bay, arched (older only), shutters (older only)                                                                                       |
| Front door          | Plain, glazed, double, pivot (villas), with a canopy                                                                                                             |
| Balcony and terrace | None, rail, glass, a deep terrace with seating                                                                                                                   |
| Porch               | None, open, enclosed                                                                                                                                             |
| Garage              | None, single, double, carport                                                                                                                                    |
| Gate and boundary   | None, low wall, hedge, railings, sliding gate, high wall with gate (Hillcrest)                                                                                   |
| Garden              | Lawn, gravel and pots, a tree, raised beds, a pool (villas)                                                                                                      |
| Extras              | Solar panels, a water tank, an AC unit on a bracket, a satellite dish, a chimney, a washing line, a bike, a trampoline, a gnome, a basketball hoop on the garage |

**The neighbour rule.** Two lots side by side never share the same family
and roof; three in a row never share the same wall material. A test holds it
(section 15).

**The wear rule.** Each lot rolls a wear level: new, lived-in, worn. Worn
adds a stain under a gutter, a faded door, a weed in the path. The Old Lanes
skew worn, Hillcrest new. Worn is never ugly: it is character.

### 5.3 Lots

| District   | Lot width             | Depth | Setback             | Driveway                      |
| ---------- | --------------------- | ----- | ------------------- | ----------------------------- |
| Larkhill   | 14 to 20 m            | 22 m  | 5 m front yard      | Yes                           |
| Old Lanes  | 6 m (terrace) to 14 m | 18 m  | 2 m with a low wall | Some, kerb parking otherwise  |
| Hillcrest  | 24 to 32 m            | 34 m  | 8 m, behind a gate  | Double, with a turning circle |
| Tower Quay | Whole blocks          | —     | A plaza             | Underground car park entrance |

---

## 6. Roads and what is on them

| Road kind                      | Width                      | What it has                                                                                                      |
| ------------------------------ | -------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| Main road (Ring Road)          | 24 m                       | Two lanes each way, a central reservation with trees, lights at junctions, bus stops with shelters, a cycle lane |
| Commercial street (Market Row) | 18 m (exists)              | Parking one side, crossings, shop awnings, kiosks, loading bay                                                   |
| Residential street             | 14 m                       | Parking both sides, driveways, speed bumps, trees in the verge, house numbers on posts                           |
| Side street                    | 10 m, one-way              | Parking one side, narrow pavements, big trees                                                                    |
| Cul-de-sac                     | 12 m with a turning circle | Kids playing (young versions), a basketball hoop                                                                 |
| Gated loop                     | 9 m                        | No through traffic, a guardhouse and a barrier, verges with lights                                               |

**Every road** has kerbs (`KERB_EDGE`), drains every 20 m (`ROAD_DRAIN`),
lamps (`STREET_LAMP`), markings (centre line, give-way lines, parking bays,
zebra stripes), signs with pictograms only.

**Junctions**: a T-junction with give-way lines, a crossroads with traffic
lights (`TRAFFIC_LIGHT`) and a pedestrian phase with a green walking figure,
and the roundabout. Cars obey them (Lane 1).

**Things that are going on.** Each district has one at a time, rotating by
sim week:

- A **construction site**: hoarding, a crane, a cement mixer, builders in
  hard hats, a portable toilet, a skip, the noise.
- **Road repairs**: cones, a barrier, a lane closed, a worker with a
  stop-go sign, a small digger.
- A **moving day**: a van outside a house, boxes on the pavement (and when it
  is the player's own move, `HOMES.md` §11.5).
- A **delivery round**: a van stopping house to house, a courier at doors.
- A **street party** at the weekend in Larkhill's cul-de-sac: bunting, a
  table, music.

---

## 7. Roadside life: things to buy

The founder: "should be road sides stuffs to buy". Each is a real vendor
with stock, prices in Coins and a till (pattern: `city/grocer.ts`).

| Vendor                    | Where                                                         | Sells                                                   |
| ------------------------- | ------------------------------------------------------------- | ------------------------------------------------------- |
| Fruit stall               | Market Row, Old Lanes corner                                  | Fruit by the piece and the bag                          |
| Grill cart                | The roundabout, evenings                                      | Skewers, corn, a hot drink                              |
| Newspaper and snack kiosk | Tower Quay, bus stops                                         | Snacks, drinks, a phone charger, the invented paper     |
| Ice cream bike            | Parks, Larkhill on hot days (only when `WEATHER.md` says hot) | Three flavours                                          |
| Flower seller             | Hillcrest gate, Market Row                                    | Bunches (a gift item for the social system)             |
| Phone accessories table   | Market Row                                                    | Cases, cables, a screen protector (cosmetic phone skin) |
| Car wash crew             | Old Lanes, a corner lot                                       | Wash a parked car the player owns                       |
| Shoe shiner               | Tower Quay plaza                                              | Polishes shoes (barefoot raccoons get a joke)           |

Every vendor packs up at a set hour and leaves (a cart pushed away, a
shutter down), and is absent in heavy rain.

---

## 8. People on the street

Street life is the crowd system (`city/crowd.ts`, `crowdMotion.ts`) given
jobs to do on the pavement. Each district has a mix:

| Activity                                    | Where                            | Count at a busy hour                         |
| ------------------------------------------- | -------------------------------- | -------------------------------------------- |
| Walking somewhere, with a bag               | Everywhere                       | Most of the crowd                            |
| Waiting at a bus stop, sitting on the bench | Bus stops                        | 2 to 5 per stop, boarding when the bus comes |
| Waiting for a taxi                          | The rank                         | 1 to 3                                       |
| Buying at a kiosk or stall                  | Vendors                          | A queue of up to 3                           |
| Chatting at a gate                          | Residential streets              | A pair                                       |
| Walking a dog (once dogs exist, Lane 3)     | Parks, residential               | 1 to 2 per street                            |
| Jogging                                     | Larkhill, Hillcrest path         | 1 to 2                                       |
| Kids playing                                | Cul-de-sac, park                 | 2 to 4 young versions                        |
| Washing a car, mowing a lawn, watering pots | Driveways, gardens               | 1 per street                                 |
| Putting the bins out, taking them in        | Bin day evening and morning      | One per house that has bins                  |
| Builders, road workers                      | The construction site or repairs | 3 to 5                                       |
| Delivery courier                            | Doors                            | 1                                            |
| Guard                                       | Hillcrest gate                   | 1, always                                    |

**Spacing.** Lane 3's personal-space rule and per-spot caps apply: nobody in
a doorway, no clumps, a proper queue shape.

**Hours.** Morning rush (07:00 to 09:00): people to work and school, buses
full. Midday: shoppers, vendors. Evening rush (17:00 to 19:00). Night:
fewer, lit windows, a dog walker, the grill cart. `TRAFFIC_BY_HOUR` in
`transit/traffic.ts` already shapes traffic; the crowd gets the same curve.

**Weather** (`WEATHER.md`): rain empties the pavement except people with
umbrellas and people running; vendors cover up; puddles form at the drains.
Heat: people in the shade, the ice cream bike out. Snow does not fall in
Riverside (it is temperate); it falls in Whitepine.

---

## 9. Bin day

A small thing that makes the street feel lived in. Each district has a bin
day. The evening before, NPCs wheel bins to the kerb; the player's household
has the existing `bins` chore (`CHORES` in `economy.ts`, interaction
`bins-out`), now tied to the day. In the morning a bin lorry (a `service`
vehicle) comes down the street with two workers who empty each bin and put
it back, with the right sounds. Forgetting: the bins overflow, the
household's cleanliness falls, a neighbour leaves a note. A bin left out
after the lorry gets a humour line.

---

## 10. Night

Street lamps come on at dusk (`STREET_LAMP`); windows light up in a pattern
by who is home (more at evening, fewer after midnight); porch and path lights
on; shop shutters down except the Late Shelf and the Long Night; the grill
cart's smoke under its lamp; a cat on a wall (Lane 3).

---

## 11. Sounds

`AmbientScene` gains `residential` (beside `street`, which is the Row).

| District          | Bed                                                        |
| ----------------- | ---------------------------------------------------------- |
| Market Row        | Traffic, voices, shutters, the market (exists)             |
| Larkhill          | Birds, a lawnmower, a distant car, kids in the cul-de-sac  |
| The Old Lanes     | Birds, a radio through a window, a bicycle bell, a dog     |
| Hillcrest         | Wind, sprinklers, a pool pump, a gate motor                |
| Tower Quay        | Traffic, the river, a bus pulling away, lifts in the lobby |
| Night, everywhere | Crickets in gardens, a far siren, fewer cars               |

Point sounds: the bin lorry, the grill hiss, the ice cream bike's chime, a
crossing's beeping, a garage door, a car alarm (rarely), builders' hammering.

---

## 12. Humour lines

Twelve words or fewer. New occasions: `street`, `bin-day`, `neighbour`.

| Occasion  | Who        | Line                                            |
| --------- | ---------- | ----------------------------------------------- |
| street    | anyone     | Every house here has a nicer bin than our flat. |
| street    | Freeloader | That house has a pool. I have a bucket.         |
| street    | Boss       | The guard waves at me. I tip him in nods.       |
| street    | anyone     | The bus came. The bus left. I watched it.       |
| bin-day   | Bill-Payer | Bins out. Again. Me. Again.                     |
| bin-day   | neighbour  | Your bin is still out. It is Thursday.          |
| neighbour | neighbour  | Lovely day. Is that your music?                 |
| neighbour | neighbour  | We have a rota for the hedge. You are on it.    |
| street    | anyone     | Road works. Three people watching, one digging. |

---

## 13. Data shapes

Content (`packages/content/src/city/`):

```ts
export type ResidentialArchetype =
  'bungalow' | 'duplex' | 'villa' | 'older-house' | 'starter' | 'block' | 'penthouse-tower';

export type DesignFamilyId =
  | 'flatline'
  | 'gable'
  | 'courtyard'
  | 'stack'
  | 'twin'
  | 'split'
  | 'terrace-villa'
  | 'pavilion'
  | 'hill-house'
  | 'classic'
  | 'brick-terrace'
  | 'detached-old'
  | 'box'
  | 'cottage'
  | 'brick-block'
  | 'glass-block'
  | 'render-block'
  | 'tower-nine';

export interface DesignFamilyDef {
  readonly id: DesignFamilyId;
  readonly archetype: ResidentialArchetype;
  readonly floors: readonly number[];
  readonly roofs: readonly RoofKind[];
  readonly walls: readonly WallMaterial[];
  readonly windows: readonly WindowKind[];
  readonly allows: readonly HouseExtra[]; // 'garage' | 'pool' | 'solar' | 'balcony' ...
}

export type RoadKind = 'main' | 'commercial' | 'residential' | 'side' | 'cul-de-sac' | 'gated';

export interface ResidentialDistrictDef extends DistrictDef {
  readonly roads: readonly {
    readonly kind: RoadKind;
    readonly path: readonly [number, number][];
  }[];
  readonly lots: {
    readonly minWidth: number;
    readonly maxWidth: number;
    readonly depth: number;
    readonly setback: number;
  };
  readonly families: readonly { readonly family: DesignFamilyId; readonly weight: number }[];
  readonly wear: { readonly new: number; readonly lived: number; readonly worn: number };
  readonly binDay: number; // 0..6 of the world calendar
  readonly gated: boolean;
}

export interface StreetVendorDef {
  readonly id: string;
  readonly districtId: string;
  readonly spot: { readonly x: number; readonly z: number; readonly facing: number };
  readonly hours: readonly [number, number]; // sim hours
  readonly stock: readonly string[]; // catalogue ids
  readonly weather: readonly ('any' | 'dry' | 'hot')[];
}

export interface StreetHappeningDef {
  readonly id: 'construction' | 'road-repairs' | 'moving-day' | 'delivery-round' | 'street-party';
  readonly districtIds: readonly string[];
  readonly weeks: number; // how long it stays
}
```

Generation stays in `packages/world/src/district`, pure and seeded; a lot's
design is `(seed, lotIndex) → { family, roof, walls, windows, extras, wear }`
with the neighbour rule applied as it goes. Starting homes are landmarks
(they claim their lot, as Number 14 does).

---

## 14. Who builds what

| Lane  | Work                                                                                                                                                                                                                                                                                          |
| ----- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **2** | The residential archetypes and design families, variant parts, the neighbour and wear rules, the four new district defs, the Ring Road and roundabout, vendors, happenings, bin day, night windows; the starting homes' lots                                                                  |
| **1** | Traffic on the new road kinds, the roundabout, buses in traffic (Lane 12; routes, stops, shelters and the bus station are Lane 14's, `TRAIN.md`), the taxi rank, parked cars by district (Hillcrest: premium; Old Lanes: older and smaller), the bin lorry, delivery vans, builders' vehicles |
| **3** | The pavement activities as animations (wait, chat, wheel a bin, wash a car, water pots, jog, play), crowd caps                                                                                                                                                                                |
| **5** | The map with five districts and their pins, the district name on entry, wet and hot streets                                                                                                                                                                                                   |
| **8** | Story scenes on these streets                                                                                                                                                                                                                                                                 |
| **6** | The tests below                                                                                                                                                                                                                                                                               |

**Order inside Lane 2:** the Old Lanes first (Number 9, most characters,
most variety per metre), then Larkhill, then Hillcrest, then Tower Quay, the
Ring Road joining them as each comes.

---

## 15. Acceptance tests

Screenshots at the four sizes into `docs/screens/streets/`, one standing
shot per district plus the overhead.

**Vitest:**

1. Same seed, same district, every time.
2. No two neighbouring lots share family and roof; no three in a row share a
   wall material (run over every district).
3. Every district has at least four design families in use.
4. Every starting home from `HOMES.md` stands on a lot in the right district.
5. Vendors open and close at their hours and are absent in rain.
6. Bin day: bins out the evening before, emptied once, back in.
7. A parked car never stands within `PARKED_CAR_KEEP_OUT` of a driveway,
   crossing or hydrant.
8. Naming guard and neutrality test green: no real place, brand or flag.

**Playwright:**

9. Step out of Number 9: the street in front shows at least three different
   house families, trees, parked cars and people on the pavement.
10. Walk from the Old Lanes to the roundabout and Market Row: the districts
    change mood (houses, sounds) without a load screen in the middle of a
    road.
11. At 08:00 sim a bus stop has people waiting who board the bus.
12. Buy from the grill cart: the Jar falls by exactly the price.
13. At night windows are lit unevenly and the lamps are on.
14. Overhead camera over Larkhill: no two neighbours look alike.
15. Console clean; CPU frame time measured standing at the roundabout.
