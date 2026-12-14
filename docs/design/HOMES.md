# Homes: every character lives somewhere that fits them

**Lane 7 design, 14 December 2026. Built by Lane 2 (homes, interiors,
appliances, content, sim, server), Lane 4 (the Homes app, moving and
furnishing screens), Lane 3 (the home animations, the cutaway camera), Lane 5
(outside temperature and weather at the window, the floor chip), Lane 1 (the
moving van, delivery vans, cars in garages), Lane 8 (story scenes at home).**

> "like a very well furnished room depending on the character that you were
> picked for, stop using the idea or roommate to make the fronted look that
> way ... I want some roomates to have big duplex swimming pull small rooms
> like 3-4 rooms some more rooms ... laptops in room tvs in other rooms some
> kind of tv they hang in wall some houses it sittings some rooms with
> different designs more modern and furnitures" (founder, 14 December)

> "there should be fan and all this should functions should act well with
> the game" (founder, 14 December)

> "A character who has a high income should not automatically receive the
> same house as a character starting with limited funds." (the directive he
> sent, §3)

---

# Part A. Homes by price tier (Lane 26, Cloud C, 14 December late night)

**Owner: Lane 26.** Lane 7 keeps the interior kit and Flat 3B. Lane 10 builds
the shells and estates, Lane 28 the planting, Lane 21 the estate roads.
Part B below is Lane 7's ruled home system and stays in force: homes follow
the character, roommates still share, Number 9 is the shared house, and rent
and the start jar are per home. Part A adds the price ladder, the five
showcase homes, and the standard each interior is built to.

References for every home: `docs/refs/benchmark/2026-12-14-architecture-interiors/`
(`ref-interior-studio-balcony`, `ref-interior-kitchen-dining-oak`,
`ref-interior-living-garden-windows`, `ref-penthouse-cutaway-pool`,
`ref-modern-villa-evening`) and `2026-12-14-vehicles-residential/`
(`ref-interior-apartment-four-rooms`, `ref-tower-lobby-rooftop-pool`,
`ref-villa-pergola-terrace-pool`, `ref-curved-villas-street-dusk`). The
architecture of every home outside is `high-gen/ref-modern-duplex-street.jpg`.
We learn the quality from them. We never copy the design.

## A1. The ladder

The data is in `packages/content/src/homes/tiers.ts` (`HOME_TIERS`), in minor
units through `coins()`. A tier is made of the ruled classes of §4, so the
two tables describe the same homes. Flat 3B's 1,200 a week is the shared
flat, so the economy that runs today sits in the middle of the ladder.

| Tier         | Classes (§4)                             | Size       | Bedrooms | Tenure | Weekly       | To buy  |
| ------------ | ---------------------------------------- | ---------- | -------- | ------ | ------------ | ------- |
| Studio       | `room`, `studio`, `flat-1`               | 18–42 m²   | 0–1      | Rent   | 600          | —       |
| Shared flat  | `flat-2`, `shared-house`                 | 60–110 m²  | 2–4      | Rent   | 1,200        | —       |
| Family house | `starter`, `family`, `older`, `bungalow` | 90–160 m²  | 2–4      | Rent   | 1,400        | 180,000 |
| Duplex       | `duplex`                                 | 150–210 m² | 3        | Own    | 750 upkeep   | 320,000 |
| Luxury villa | `duplex-pool`, `gated`                   | 280–420 m² | 4–5      | Own    | 1,100 upkeep | 750,000 |
| Penthouse    | `penthouse`                              | 220–300 m² | 3        | Rent   | 3,000        | —       |

## A2. Each tier: rooms, furniture, materials, lighting, view

Every tier differs in plan, materials, light and what a raccoon does there,
so no two read as one house restyled.

**Studio.** One main room with a sleeping nook, a kitchen run, a shower
room, and a balcony on the tower ones. _Furniture:_ a deep two-seat sofa, a
low table with a laptop, a book and a mug, a standing TV on a low unit, a
double bed with one bedside lamp, a narrow wardrobe, a kitchen run (fridge,
sink, two rings, kettle, fruit bowl, herbs), a table for two, a console with
a key bowl, a coat stand, slippers, a shoe basket, a balcony chair and table.
_Materials:_ pale oak boards, warm white plaster, linen, stone pots, oak
joinery. _Lighting:_ daylight through one full-height glazed wall by day;
three warm lamp pools at night (sofa, bed, kitchen). _View:_ the city from
the twelfth floor over the parapet. _Doing:_ coffee on the balcony, the sofa,
cooking for one, sleeping.

**Shared flat.** A hall, a shared living room and kitchen, two to four
bedrooms off a corridor, one or two bathrooms, a laundry corner. _Furniture:_
a big sofa and a mismatched armchair, a long table with odd chairs, a rota
on the fridge, five mugs on the drainer, a bed, desk and wardrobe per
bedroom. _Materials:_ worn boards, painted walls, tile in the wet rooms.
_Lighting:_ ceiling pendants, a desk lamp per room, fairy lights in one.
_View:_ the street and the block opposite. _Doing:_ queueing for the
bathroom, arguing over the washing up, the sofa together.

**Family house.** Hall, living, kitchen-diner, three bedrooms (one with
bunk beds), two bathrooms, a utility room, a garden. _Furniture:_ a corner
sofa, a big dining table for six, children's drawings on the fridge, a toy
basket, a standing TV, a washing line outside. _Materials:_ oak floors,
cream walls, painted joinery, patterned rugs. _Lighting:_ a pendant over the
table, lamps in the living room, a porch light. _View:_ the garden through
a wide window, the street at the front. _Doing:_ dinner round one table,
the garden, homework.

**Duplex.** Two floors joined by a stair: open living, kitchen with an
island, a study, three bedrooms, a balcony and a garage. _Furniture:_ an
L-sofa, an island with three stools, a wall TV over a floating unit, a desk
with two screens in the study, a bike on the wall. _Materials:_ light timber
cladding and charcoal brick outside (the ROOMATE architecture), oak and
black metal inside, glass balustrade on the stair. _Lighting:_ recessed
downlights, an island pendant run, LED under the wall units. _View:_ the
estate's green from the upstairs balcony. _Doing:_ working from home, the
island breakfast, the garage.

**Luxury villa.** Double-height living, a kitchen with a pantry, four or five
bedroom suites with dressing rooms, a study, a gym corner, a garage for two,
a pool terrace with loungers, a pergola, an outdoor shower. _Furniture:_ a
long low sofa facing the pool, a dining table for ten, a bar cart, a
chandelier, freestanding bath, loungers and a parasol. _Materials:_ stone
floor, travertine, walnut, brass, timber louvres, glass from floor to
ceiling. _Lighting:_ evening glow from inside (`ref-modern-villa-evening`),
pool lights, path lights, uplit trees. _View:_ the pool and the hill.
_Doing:_ swimming, the terrace at dusk, hosting.

**Penthouse.** One floor at the top of Tower Nine, a lift that opens into the
hall, a double-height living room under a gallery, a kitchen with a stone
island, three suites, a study, and a terrace with a plunge pool
(`ref-penthouse-cutaway-pool`, `ref-tower-lobby-rooftop-pool`). _Furniture:_
a modular sofa, an open stair of floating oak treads, a dining table for
eight, a wine wall, a bed on a plinth, loungers by the pool. _Materials:_
pale stone, white plaster, fluted oak, bronze screens, glass rails.
_Lighting:_ daylight from two sides; at night, cove light, the pool's own
glow, the skyline. _View:_ the whole city. _Doing:_ the pool, the gallery,
watching the skyline.

## A3. The residential showcase (built first)

Five homes, proved before the world grows (`docs/LANES.md`). Lane 26 builds
the interiors and the homes inside Lane 10's shells. Where a shell is not
built yet, the interior stands in the kit's surround (a building of the
right height on a real street), and that stand-in is listed in each
hand-back.

| Showcase                        | District   | Tier         | Home                    | Interior                           | State               |
| ------------------------------- | ---------- | ------------ | ----------------------- | ---------------------------------- | ------------------- |
| High-rise apartment development | Tower Quay | Studio       | Studio 12A, Tern House  | `tern-house-12a`                   | **Built, playable** |
| Luxury penthouse                | Tower Quay | Penthouse    | Tower Nine penthouse    | —                                  | Next                |
| Modern bungalow neighbourhood   | Larkhill   | Family house | Glasshouse (bungalow B) | —                                  | Queued              |
| Family duplex estate            | Larkhill   | Duplex       | Number 4, Fern Close    | `larkhill-duplex-ground`, `-upper` | **Built, playable** |
| Premium luxury compound         | Hillcrest  | Luxury villa | The Crest               | —                                  | Queued              |

## A4. Studio 12A, Tern House: what is built

`packages/content/src/homes/tern-house-12a.ts`, matched to
`ref-interior-studio-balcony.jpg`. 7.8 by 6.4 metres on the twelfth floor:
balcony, shower room, kitchen, living, sleeping nook, entrance. 70 objects.

- **Walls:** full height on the facade and every partition; the glazed wall
  to the balcony is a real hole with a pane (`windowHoles`), so the balcony
  and the city show through it. The balcony has a solid parapet to the hip.
- **Colliders:** every floor-standing piece blocks walking
  (`homes.test.ts`), and `packages/sim/src/world/homes.test.ts` floods the
  plan from the door: every room and every place to stand at an object is
  reachable, nobody leaves the plan, and walking at the bed, sofa, wardrobe
  or fridge stops short of it.
- **No void:** `tests/e2e/lane26-homes.spec.ts` probes for the clear colour
  at all four sizes, by day and night.
- **In the game:** it is a home on the Go sheet ("Studio 12A, Tern House").
  Travel there and the player arrives inside, at the door. The front door's
  portal says plainly that the lift lobby is not built (Lane 10's shell).

## A4b. Glasshouse, Fern Close, Larkhill: what is built

`packages/content/src/homes/glasshouse.ts`, matched to
`ref-interior-living-garden-windows.jpg` and, for the kitchen,
`ref-interior-kitchen-dining-oak.jpg`. A bungalow of 14 by 10 metres on the
ground: a long living room with three floor-to-ceiling panes, a fireplace
with a big artwork over it, an L of two sofas round a timber table, two
woven chairs, a low open shelf with pots, glass pendants; an open kitchen
with a run, an island with three stools, a table for four under its own
pendant; a hall with the front door on the west, a console, a mirror, a coat
stand; a bathroom; a main bedroom with two lamps and a wardrobe; a study
bedroom with the Tech Bro's desk, a second screen and a single bed. 95
objects.

How it differs from Studio 12A: on the ground, not in a tower; six rooms
behind full-height walls rather than one room with a nook; the fire, the
island and the long table are the activities; its materials (`styles.ts`)
are polished pale concrete, ash, matt black and grey wool against the
studio's pale oak and boucle.

Stand-ins: the kit's surround puts it among the Row's terraces until Lane
10's bungalow shell and Lane 28's garden land; the front door says the
garden is still being planted, and Go takes the player out.

## A4c. Number 4, Fern Close, Larkhill: what is built

`packages/content/src/homes/larkhill-duplex.ts`, matched to
`ref-interior-kitchen-dining-oak.jpg` downstairs and
`ref-interior-apartment-four-rooms.jpg` upstairs. Two floors of 12 by 9
metres joined by a stair (a portal each way, like Number 14's landings).

- **Ground:** hall with the stair, a shoe bench and a mirror; a cloakroom; a
  living room with glass either side of the TV, a sofa, an armchair, a
  bookcase; dining for six under a pendant with a sideboard; an oak kitchen
  with open shelves, a run, an island with three stools; a utility with a
  washer, a rack, a basket and the recycling.
- **Upstairs:** a landing with a linen cupboard; a bathroom; a main bedroom
  with two lamps and a wardrobe; a children's room with a single bed, a desk,
  a beanbag and a toy basket; an upstairs hall with a console; a snug with a
  sofa, beanbag, bookcase and TV; a study with two screens.
- **Different from the others:** the only home on two floors; the stair is
  its spine; the long table and the children's room make it the family home.

## A4d. Gardens and frontages (Lane 28's planting)

`packages/content/src/homes/frontage.ts` gives each house its footprint,
doorsteps, path, drive, lawn and planting slots in its own plan metres, in
the shapes Lane 28's `plantSlot` and `Keepouts` take. Every house on Fern
Close has the same rhythm, for the neat-street ruling: a straight path to the
door, a bed either side, a pot by the door, a lawn behind and one tree.
`packages/world/src/homeGardens.test.ts` grows them and checks nothing stands
on the path, the drive or in the house. Lane 10's shells read the same data.

## A4e. On Lane 7's kit, and Tern House walked

- **On the kit (15 December).** Every home has `style: 'modern-home'`, a
  `partition` between every pair of rooms, `glazing` that cuts real holes, a
  `ceiling-light` per room (`homes/fittings.ts`), curtains, a throw, a
  charger, a towel and a cable, and its own floor surfaces (studio oak and
  porcelain, Glasshouse concrete and terrazzo, Number 4 oak). Its materials
  come through Lane 7's seam: `ownSwap` in `scene/props/swap.ts` returns
  `materialSwap(interiorId)`.
- **Sleep.** `tests/e2e/lane26-sleep.spec.ts` puts a raccoon to bed in all
  five beds through Lane 3's rest frame and reads the body back: flat, hips
  on the quilt.
- **Tern House, walked** (`homes/tern-house-tower.ts`). The lobby: street
  doors, two trees, a desk with a concierge and a screen, a directory, three
  security gates, a lift hall with two cars and a bench, a stair core, a post
  room, a waiting corner by the glass. The twelfth floor: a lift lobby with
  the stair door and a fire sign, a corridor with 12A, 12B and 12C, a runner,
  art, a bench. The lift rides the shared panel (`TERN_LIFT_STOPS` in
  `LIFT_PLATES`): G and 12 open; every other floor says it is residents'
  only. 12A's front door opens onto the corridor.
  `tests/e2e/lane26-lift.spec.ts` rides it in the running game: Go to Tern
  House, through the gates, lift to twelve, in at 12A.

## A5. What the kit does not do yet (asked of other lanes)

- **Materials per home (Lane 7): landed 15 December, plugged in.** Previously: The kit paints every prop from one shared
  palette, so every home has Flat 3B's red sofa and blue duvet. The data is
  ready: `homes/styles.ts` (`HOME_STYLES`, `materialSwap(id)`) maps kit
  colours to the home's own. The kit needs to apply it where it paints an
  interior (`Scenery` and the floor and wall parts).
- **Floor finishes (Lane 7):** stone, walnut, concrete and herringbone beside
  `board` and `tile`; black and bronze window frames; curtains per style.
- **Kinds (Lane 7):** cable, charger, chopping board, towel, throw, cushion
  set, floor lamp, wall TV bracket, stair, pool edge, glass balustrade.
- **Using a home (Lane 3, Lane 32):** sitting, sleeping and cooking run
  through the flat's game (`localGame.ts` reads `FLAT_3B`). The studio's
  seats, bed and cooker carry rest anchors and standing spots in the kit's
  shape, ready for W-07 to drive in any interior.
- **Shells (Lane 10):** Tern House, its lift lobby and its facade; Tower
  Nine; the Larkhill and Hillcrest houses.

---

# Part B. The home system (Lane 7, ruled 14 December)

---

## 1. What it is, in one paragraph

Every playable raccoon starts in a home that says who they are. The Boss
wakes in a two-storey house with a pool and a garage; The Freeloader wakes in
a box room where the bed touches three walls. Between them are studios,
one-bed flats, a shared house, a family home, an older house with creaky
stairs, a glass bungalow and a penthouse. Each home is furnished in one of
ten interior styles, and everything in it that should work does: fans turn
and blow, the AC hums and cools the room and puts a number on the electricity
bill, the wall TV and the standing TV switch on, the laptop opens, lamps and
curtains change the light. Roommates still share: a home has a number of
bedrooms, and friends who join a player's game move into the spare ones. A
home can be furnished, rearranged, upgraded, left for a better one or bought.
Moving is a real day with boxes and a van.

---

## 2. What it changes in the repository

- **Flat 3B stays exactly as it is.** `docs/CURRENT-DIRECTION.md` says the
  flat keeps its look until the founder rules on interiors. Flat 3B becomes
  one home among many (the two-bedroom flat, section 5) and its file
  `packages/content/src/apartment/flat-3b.ts` is untouched. The new homes are
  new interiors, matched to the founder's 14 December benchmark
  (`docs/refs/benchmark/2026-12-14/` 02, 03 and 05: furnished modern rooms,
  working objects, landscaped homes, the cutaway) for the technique, never
  for its art.
- **`InteriorDef` is already general.** `apartment/types.ts` keys a room by a
  plain string for anything that is not the flat. Every home below is an
  `InteriorDef` with its own rooms, walls, objects, rest anchors and tag
  anchors. No new interior format.
- **`ObjectKind` grows** by the appliance and furniture kinds in section 8
  (`ceiling-fan`, `standing-fan`, `ac-split`, `ac-outdoor`, `tv-wall`,
  `ring-light`, `pool`, `lounger`, and so on). Each new kind is a box-built
  prop first, the way every prop is today.
- **The catalogue already sells most of it.** `catalogue/home.ts` has sofas,
  beds, lamps, rugs, a standing fan (380), a microwave; `placeables.ts` and
  `packages/sim/src/items/placement.ts` place bought things on a quarter-metre
  grid. Section 10 adds the missing items (ceiling fan, AC, wall TV, laptop,
  curtains) to the same list.
- **Rent stops being one number.** `ECONOMY.rentAmount` (1200 every 7 days)
  is Flat 3B's rent. It moves to the home's own row (`HOMES`), and
  `packages/sim/src/economy/household.ts` reads the household's home instead
  of the constant. The rule "charged exactly once per due day" is kept.

---

## 3. Why it matters to the player

1. **Who you are shows the moment you load in.** The first frame of the game
   is now different for every character, which makes the picker a real
   choice.
2. **Money has a shape.** The rich start with more, and with bigger bills.
   Everyone is squeezed; at a different scale.
3. **Somewhere to aim.** Every home can be upgraded; every player can move
   up. A better home is the most visible thing money buys.
4. **The roommate comedy keeps working.** A pool is funnier when three
   raccoons argue over who cleans it.

---

## 4. The home ladder

Thirteen home classes. Each has its own exterior (from `STREETS.md`), its
own rooms and its own price. Prices are tuning in `packages/content`.

| Class id       | Home                                  | Rooms                                                                                                                                | Bedrooms | Tenure      | Weekly (Coins) | Notes                            |
| -------------- | ------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ | -------- | ----------- | -------------- | -------------------------------- |
| `room`         | A room in a shared house              | Bedroom, shared kitchen, shared bathroom                                                                                             | 1        | Rent        | 350            | The bed touches three walls      |
| `studio`       | Compact studio                        | One room with kitchen corner, shower room                                                                                            | 1        | Rent        | 600            | A sofa bed or a bed, never both  |
| `flat-1`       | One-bed flat                          | Living-kitchen, bedroom, bathroom, balcony                                                                                           | 1        | Rent        | 800            |                                  |
| `flat-2`       | Two-bed flat (Flat 3B is one)         | Hall, living, kitchen, two bedrooms, bathroom, laundry, balcony                                                                      | 2        | Rent        | 1200           | Existing                         |
| `shared-house` | Three-storey shared house             | Kitchen-diner, lounge, four bedrooms, two bathrooms, yard                                                                            | 4        | Rent        | 1600           | Rota on the fridge               |
| `starter`      | Small starter house                   | Living, kitchen, two bedrooms, bathroom, front yard                                                                                  | 2        | Rent or buy | 1000           | Upgradable in place (section 11) |
| `family`       | Family home                           | Living, dining, kitchen, three or four bedrooms, two bathrooms, garden                                                               | 3 to 4   | Rent        | 1400           |                                  |
| `older`        | Older house with character            | As family, plus a cellar and an attic                                                                                                | 3        | Rent        | 1100           | Creaky stairs, a draughty window |
| `bungalow`     | Contemporary bungalow (three designs) | Open living, kitchen island, two or three bedrooms, two bathrooms, terrace                                                           | 2 to 3   | Own         | Upkeep 600     | Glass, flat roof, solar panels   |
| `duplex`       | Stylish duplex                        | Two floors, living, kitchen, three bedrooms, study, balcony                                                                          | 3        | Own         | Upkeep 750     | Internal stair                   |
| `duplex-pool`  | Premium duplex with pool              | Two floors, double-height living, kitchen and pantry, four bedrooms, study, gym corner, garage for two, garden, pool, outdoor shower | 4        | Own         | Upkeep 1100    | Benchmark 02 and 03              |
| `penthouse`    | Penthouse                             | One floor at the top of a tower, terrace with plunge pool, three bedrooms, a lift that opens into the hall                           | 3        | Rent        | 3000           |                                  |
| `gated`        | A house in a gated development        | As `bungalow` or `duplex`, behind a gate with a guard                                                                                | as type  | Own         | as type + 150  | The guard knows your car         |

**Tenure.** Rent is paid each week through the household jar, as today. An
owned home has no rent but has **upkeep**: electricity, water, the pool, the
garden, insurance, all in one weekly bill, itemised. Upkeep rises with what
the household runs: an AC left on all week costs real Coins (section 9).

---

## 5. Who starts where

Eighteen playable characters, from `packages/content/src/characters.ts`. Each
row is the character's starting home, its style (section 7) and the
household's start balance. The start balance replaces `ECONOMY.startBalance`
per home and is always a little short of the first week's bill, which is the
whole game (the comment on `startBalance` says so).

| Character          | Tagline                                      | Starts in                                                                       | Style                                         | Start jar                      | Shares with                                                 |
| ------------------ | -------------------------------------------- | ------------------------------------------------------------------------------- | --------------------------------------------- | ------------------------------ | ----------------------------------------------------------- |
| The Boss           | Runs the flat. Pays for none of it.          | **The Crest**, `duplex-pool`, gated hillside                                    | Luxury modern                                 | 900                            | Up to three roommates who pay him rent (his joke made real) |
| The Banker         | Counts your coins. Lends you none.           | **Tower Nine penthouse**                                                        | High-end minimalist                           | 2600                           | One lodger at most                                          |
| The Tech Bro       | Has an app for the bins. It does not work.   | **Glasshouse**, `bungalow` design B                                             | Minimal modern, smart everything, half broken | 500                            | Two                                                         |
| The Crypto Degen   | Up all night. Down every morning.            | **A duplex** bought at the top: half furnished, boxes everywhere, three screens | Young professional, unfinished                | 120                            | Two                                                         |
| The Influencer     | Films the flat. Cleans none of it.           | `flat-1` with a ring light, a pink wall and a backdrop                          | Colourful, personality-driven                 | 300                            | One                                                         |
| The Musician       | Practises at midnight. Apologises at noon.   | `studio` over a shop, foam on the walls                                         | Creative and artistic                         | 220                            | Nobody (the sofa bed for one guest)                         |
| The Night Owl      | Awake at four. Useless at ten.               | `studio` with blackout curtains                                                 | Minimal modern, dark                          | 260                            | Nobody                                                      |
| The Night Nurse    | Off a double shift. Still kinder than you.   | `flat-1` near the Mend                                                          | Warm contemporary                             | 380                            | One                                                         |
| The Cook           | Feeds the street. Tastes everything first.   | `older` house with the biggest kitchen in the game                              | Traditional and homely                        | 340                            | Two                                                         |
| The Shopkeeper     | Knows your order. Knows your tab.            | `family` home above the shop                                                    | Cosy family home                              | 450                            | Three                                                       |
| The Caretaker      | Fixes the lift. Eventually.                  | The caretaker's flat, ground floor of Number 14 (`flat-1`)                      | Traditional, tools everywhere                 | 240                            | One                                                         |
| The Meter Man      | Comes for the numbers. Stays for the gossip. | `starter` house with a neat front yard                                          | Cosy family home                              | 280                            | One                                                         |
| The Bill-Payer     | Keeps the lights on. Keeps the receipts.     | **Flat 3B** (`flat-2`), bedroom A                                               | As it is today                                | 250                            | The Student, and players                                    |
| The Student        | Owes three essays and half the rent.         | **Flat 3B**, bedroom B                                                          | As it is today                                | 250 (same jar)                 | The Bill-Payer                                              |
| The Gym Bro        | Lifts the sofa. Never the dishes.            | `shared-house` **Number 9**, front bedroom, weights in the garage               | Student and shared                            | 200                            | The Rider, the Freeloader, one more                         |
| The Delivery Rider | Always two minutes away. Always.             | Number 9, the room by the door, scooter in the hall                             | Student and shared                            | 200 (same jar)                 |                                                             |
| The Freeloader     | Eats your food. Calls it sharing.            | Number 9, **the box room** under the stairs (`room` inside the house)           | Whatever was left                             | 200 (same jar), pays the least |                                                             |
| The Server         | Remembers every face. Forgets no bill.       | `flat-1` above the Long Night                                                   | Warm contemporary                             | 320                            | One                                                         |

Why this list: every class appears at least once; the four that share the
founder's original flat comedy (Bill-Payer, Student, Gym Bro, Freeloader)
still share; the three rich characters (Boss, Banker, Tech Bro) are the three
with the largest homes and the largest weekly bills; nobody poor is given an
ugly home (directive: "Do not make every affordable property ugly"). The
Freeloader's box room is small, clean and has fairy lights.

**Multiplayer.** A game room belongs to the host's household. A friend who
joins moves into the next free bedroom and their character's own home is
untouched (they can host it themselves). When every bedroom is taken the
house is full: the joiner sees "Full house. Ask them to move somewhere
bigger." Rent splits by bedroom size with `splitByWeight` in
`packages/sim/src/economy/split.ts` (weights: box 1, single 2, double 3,
main 4), which already keeps every share whole and adding up. The box room pays the least.

---

## 6. What a home looks like, outside

Every home sits on a lot from `STREETS.md`. What each class must have
outside (the directive's list, assigned):

| Detail                                                       | Which classes                                                              |
| ------------------------------------------------------------ | -------------------------------------------------------------------------- |
| Front door with a number and a mailbox                       | All                                                                        |
| Doorbell or intercom with a camera                           | All (intercom: flats, penthouse, gated)                                    |
| Gate and fence or hedge                                      | `starter`, `family`, `older`, `bungalow`, `duplex`, `duplex-pool`, `gated` |
| Driveway or parking bay                                      | `starter` up                                                               |
| Garage door that opens (remote in the car)                   | `duplex`, `duplex-pool`, some `family`                                     |
| Outdoor AC unit on a bracket, fan spinning when the AC is on | Any home with an AC                                                        |
| Bins: general and recycling, a bin day                       | All, by the gate or the building's bin store                               |
| Washing line or laundry yard                                 | `shared-house`, `family`, `older`, `starter`                               |
| Solar panels and a water tank                                | `bungalow`, one `family` design                                            |
| Balcony or terrace with seating                              | `flat-1`, `flat-2`, `duplex`, `penthouse`                                  |
| Porch with a light                                           | `older`, `family`, `starter`                                               |
| Garden, trees, potted plants, path lights                    | `family` up                                                                |
| Pool, loungers, umbrella, outdoor shower, pool pump hum      | `duplex-pool`, penthouse plunge pool                                       |
| Guardhouse with a guard and a barrier                        | `gated`                                                                    |
| Doormat with a different word each house                     | All ("Hello", "Go away", "Shoes off", "Wipe")                              |

The outside of a home tells the street who lives there: a bike locked to the
railings, a bag of recycling that is all pizza boxes, a gnome, a delivery box
on the step.

---

## 7. The ten interior styles

A style is data: a palette, a set of materials and a prop list. The same
room plan furnished in two styles must look like two homes.

| Style id            | Palette and materials              | Signature props                                                               |
| ------------------- | ---------------------------------- | ----------------------------------------------------------------------------- |
| `minimal-modern`    | White walls, pale oak, black metal | A low sofa, a wall TV over a floating unit, one big plant                     |
| `warm-contemporary` | Sand walls, walnut, linen          | A deep sofa with throws, a standing lamp, a rug that is soft to look at       |
| `luxury-modern`     | Stone floor, glass, brass          | Double-height curtains, a chandelier, a wall TV, a bar cart                   |
| `family-cosy`       | Cream walls, painted wood          | A big table, children's drawings on the fridge, a toy basket, a standing TV   |
| `young-pro`         | Grey and one bright colour         | A desk with two monitors, a bike on the wall, a smart speaker                 |
| `creative`          | Coloured walls, plywood, plants    | Easel, record player, instruments, prints pinned up                           |
| `shared`            | Mismatched everything              | A rota on the fridge, five mugs on the drainer, a sofa from the street        |
| `homely`            | Patterned rugs, dark wood          | A display cabinet, framed photos, a standing TV on a cabinet with doors       |
| `high-minimal`      | Concrete, white, one artwork       | Almost nothing, every piece expensive, hidden storage                         |
| `colourful`         | Pink, teal, yellow                 | A ring light on a tripod, a neon sign with a word, a backdrop, a fluffy chair |

**TVs.** The founder asked for both. `minimal-modern`, `luxury-modern`,
`young-pro`, `high-minimal` hang theirs on the wall. `family-cosy`, `homely`,
`shared` stand theirs on furniture. `creative` has a projector and a pull-down
screen. Every TV works.

---

## 8. Every room, every prop

What each room type holds. A home is not finished until all of its rooms
have their list. Items marked * work (section 9).

| Room                | Props                                                                                                                                                                                                                                                                                                                              |
| ------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Hall                | Door mat, shoe rack with shoes, coat hooks with coats, a key bowl, a mirror, ceiling light*, light switch*, a post pile, an umbrella stand (used when it rains, `WEATHER.md`)                                                                                                                                                      |
| Living room         | Sofa, an armchair, coffee table with a remote and a mug, TV* (wall or stand), TV unit with a games console and a soundbar*, rug, floor lamp*, side table, bookshelf with books, plants, wall art, curtains or blinds*, ceiling fan* or standing fan*, AC split unit*, a charging cable over the arm of the sofa, cushions, a throw |
| Kitchen             | Fridge* (with the larder's real food inside), cooker* and hood, microwave*, kettle*, toaster, sink* with a drainer and dishes, cupboards* with doors, counter with a chopping board, a knife block, a fruit bowl, spice rack, bin and recycling, a tea towel, a calendar, magnets                                                  |
| Dining              | Table, chairs, a pendant light*, a placemat set, a vase                                                                                                                                                                                                                                                                            |
| Bedroom             | Bed with pillows and duvet (rest anchor, lie), bedside tables, bedside lamps*, wardrobe* that opens onto the wardrobe screen, chest of drawers, a mirror, a laundry basket with clothes, slippers, curtains*, fan* or AC*, a phone charger, wall art; young-pro and student rooms add a desk with a laptop* and a desk lamp*       |
| Study               | Desk, office chair, a laptop* or a desktop computer*, a printer, a shelf of files, a desk lamp*, a whiteboard                                                                                                                                                                                                                      |
| Bathroom            | Toilet* (flush), basin* with tap, mirror with a light*, shower* or bath*, towels on a rail, a bath mat, a toothbrush cup, a laundry hamper, an extractor fan*                                                                                                                                                                      |
| Laundry             | Washing machine* (cycle), drying rack, an iron and board, detergent, a basket                                                                                                                                                                                                                                                      |
| Balcony and terrace | Two chairs, a small table, plants, a string of lights*, a drying rack, the outdoor AC unit                                                                                                                                                                                                                                         |
| Garage              | The car (Lane 1, `VEHICLES.md`), garage door* with a remote, tools on a pegboard, a bike, boxes, a freezer, the gym bro's weights                                                                                                                                                                                                  |
| Garden and pool     | Pool* (swim), loungers (rest anchor, lie), umbrella, a table and chairs, potted trees, path lights*, an outdoor shower*, pool pump, a skimmer net, a hose                                                                                                                                                                          |
| Box room            | Bed, one shelf, a hook, fairy lights*, a suitcase under the bed                                                                                                                                                                                                                                                                    |

**Clutter.** Every home gets ten to twenty clutter pieces from the existing
clutter kinds (`mug`, `books`, `bowl`, `bottle`, `laptop`, `slippers`,
`basket`, `bin-bag`) plus new ones: a shoe pair, a bag on a chair, a cable,
a parcel, a takeaway box. Clutter grows as cleanliness falls, as
`apartment/mess.ts` already does in Flat 3B.

**Benchmark 05** (the modern interior with a ring light and a fan): the
Influencer's flat is built to that standard of furnishing (glass, wall
slats, a working ceiling fan, a ring light on a tripod) in our own art.

---

## 9. Things that work

Every device is an object with a state, set by an intent, kept on the
server, shown in the world and heard in the room.

| Device                      | States                                 | What it does                                                                                                                                                                                                            | Sound                                                                                              |
| --------------------------- | -------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| Ceiling fan                 | Off, 1, 2, 3                           | Blades turn at three speeds, the curtains stir at 3. Cools the room a little; costs almost nothing                                                                                                                      | A soft whirr rising with speed, a tick at 3                                                        |
| Standing fan                | Off, 1, 2, 3, oscillate                | The head sweeps when oscillating. Same comfort as a ceiling fan, for one corner                                                                                                                                         | Whirr and a motor click at each sweep end                                                          |
| AC split unit               | Off, on; 16 to 30 degrees; cool or fan | A green light and a small display on the unit; the flap opens; the room's temperature eases towards the setting over a sim hour; the outdoor unit's fan spins; a drip outside                                           | A rising hum on, a beep per setting (a world sound, from the unit), the outdoor compressor outside |
| Wall TV, standing TV        | Off, on; four channels                 | Lights the room with its colour; the raccoon sits and watches (Lane 3); sanity rises; each channel is a looping picture made in house (a cooking show, a nature film of a raccoon, the news with a weather map, a quiz) | Each channel's own bed, quieter from the next room                                                 |
| Soundbar or speaker         | Off, on                                | Plays the household's music; neighbours knock if it is late                                                                                                                                                             | Music, the knock                                                                                   |
| Laptop and desktop          | Closed, open                           | Sit at the desk; type; open the phone apps on a bigger screen; remote gig work for Digital Skills holders (`SCHOOL.md` §9)                                                                                              | Keys                                                                                               |
| Lamps and ceiling lights    | Off, on                                | Light pools at night; the room is dark without them                                                                                                                                                                     | A switch click from the switch, which is a world object                                            |
| Curtains and blinds         | Open, closed                           | Daylight in or out; the Night Owl sleeps better with them shut; neighbours see in when open at night                                                                                                                    | Curtain rings                                                                                      |
| Fridge                      | Closed, open                           | Opens the larder screen; light inside; left open, it beeps                                                                                                                                                              | Hum, door seal, beep                                                                               |
| Cooker, microwave, kettle   | Off, on                                | Cooking (existing), the microwave counts down, the kettle boils                                                                                                                                                         | Each its own                                                                                       |
| Washing machine             | Idle, washing, done                    | A cycle of one sim hour; clothes come out clean; it walks across the floor at spin                                                                                                                                      | Water, spin, a done chime                                                                          |
| Shower, bath, basin, toilet | Off, on                                | Hygiene (existing); steam on the mirror                                                                                                                                                                                 | Water, flush                                                                                       |
| Garage door                 | Shut, opening, open                    | Rolls up from the remote or the wall button                                                                                                                                                                             | Motor                                                                                              |
| Pool                        | Always                                 | Swim (Lane 3); cools on a hot day; needs cleaning weekly or it turns green                                                                                                                                              | Water lapping, pump hum                                                                            |
| Doorbell and intercom       | Idle, ringing                          | A visitor, a delivery, a friend; the intercom screen shows who                                                                                                                                                          | Bell, buzz                                                                                         |
| Fairy lights, string lights | Off, on                                | Warm dots                                                                                                                                                                                                               | None                                                                                               |

**Room comfort.** Each room has a temperature. The outside temperature comes
from the region's weather (`WEATHER.md`, Lane 5). Inside, a room drifts
towards outside through its walls (better insulated homes drift slower), and
devices push it: a fan makes a hot room feel two degrees cooler, an AC moves
it to its setting, an open window lets outside in, a full room warms up.
Comfort is a band: cold, cool, just right, warm, hot. It is shown as one small
word on the room tag, and it matters:

- Sleep in a hot or cold room restores energy more slowly (a third less).
- A hot room drains sanity slowly; a just-right room gives a small bonus to
  everything done in it.
- NPC roommates turn on the fan by themselves when it is hot, and argue about
  the AC (humour, section 13).

**The bill.** Each device has a power draw in content. Energy used is
summed by the sim per sim hour and charged once a week with rent or upkeep,
itemised: "AC, bedroom: 14 hours". The AC is the dearest thing in the house;
a fan is almost free. That is the choice the founder's "fan and AC" makes
interesting.

---

## 10. Furnishing, rearranging and delivery

The directive's shopping example (§7) applied to the home:

1. Walk into the Long Room (the showroom) or open the Shop app.
2. See the piece in the world (the showroom has it standing).
3. Inspect it: price, size, which styles it suits.
4. Buy it through the real wallet; the receipt lands in the phone.
5. **Delivery**: small things go in the bag; big things are booked for a
   delivery slot (the next sim hour or a chosen time, 40 Coins, free above
   2000). A delivery van (Lane 1) parks outside, two movers carry it in
   through the door, the doorbell rings, the piece stands in the hall.
6. **Place it**: the existing placement mode (`placement.ts`, quarter-metre
   grid, doorways kept clear) moves it to where the player wants it.
7. It is now a working object, saved with the home.

**Rearrange.** Any object the household owns can be moved in placement mode.
Built-in pieces (kitchen run, bathroom fittings) cannot.

**Sell or bin.** An owned piece can be sold back to the Long Room for a
third of its price, or put out on the kerb on bin day, where an NPC takes it
(humour: it appears in someone else's front room a day later).

**Items the catalogue gains** (`catalogue/home.ts`, priced like its
neighbours): ceiling fan 640, AC split unit 2400 (fitting included), wall TV
1800, standing TV 1300, TV wall bracket 120, laptop 1600, desktop computer
2100, soundbar 520, blackout curtains 260, blinds 210, ring light 340, string
lights 90, outdoor chairs 380, parasol 260, lounger 520.

---

## 11. Moving up

### 11.1 The Homes app (Lane 4)

A phone app, side sheet in landscape. Tabs: **For rent**, **For sale**, **My
home**. Each listing card: a picture of the outside, class, bedrooms, the
weekly rent or the price and the weekly upkeep, the district, and "View".
Nothing hidden: the upkeep is on the card.

### 11.2 A viewing, step by step

1. **Book a viewing** in the app: today or tomorrow, a sim hour.
2. **Go there.** Walk, cab or drive. The agent, **Sable**, waits at the gate
   with a folder.
3. **The tour.** Sable opens the door and walks a few steps ahead through
   each room, saying one line per room ("Kitchen. The oven works. Mostly.").
   The player can walk freely; switches, taps and the fan work during a
   viewing.
4. **The cutaway** (benchmark 03): on houses of two or more floors, the
   overhead camera with the roof off and a floor chip ("Floor 1 of 2") so the
   player sees the whole plan.
5. **Decide.** At the door Sable asks: "Well?" Three answers: **Take it**,
   **Think about it** (the listing holds a sim day), **No**.

### 11.3 Renting

Deposit (two weeks' rent) and the first week, through the wallet, shown
first, taken once. The deposit comes back on leaving if cleanliness is above
the line, minus any damage (a broken lamp is the lamp's price). The tenancy
starts on a moving day the player picks.

### 11.4 Buying

The price in full from the household jar, or a **home loan** from the bank
(`packages/sim/src/economy/banking.ts`): a tenth down, the rest paid weekly
over twelve weeks, with the interest shown as one figure before signing. A
missed payment is a letter and a fee, never a repossession in the first
version.

### 11.5 Moving day

1. The day before, boxes appear in the old home (stackable, carryable).
2. The player packs: pick up an owned item and put it in a box, or tap "Pack
   for me". Built-in furniture stays.
3. The van (Lane 1) arrives at the agreed hour. Two movers and the player
   carry boxes out (Lane 3, carry).
4. A short drive (or "let them go", Lane 8).
5. At the new home the boxes are stacked in the living room. Each one opened
   puts its things back in the same kind of place they were (books on a
   shelf, mugs in a cupboard).
6. The keys: Sable hands them over; the front door is the household's.
7. The first night: one line from the character, a toast with the roommates.

### 11.6 Upgrading in place

`starter` homes and any owned home can be upgraded at a hardware counter
(Nail and Bucket) or in the Homes app: a third bedroom built into the attic,
a garage, a pool (in a garden big enough), solar panels (cuts the bill),
better windows (slower drift), a fresh coat of paint in another style. Each
upgrade is a price, a building day with builders in the yard and noise, then
the new room or thing.

---

## 12. Sounds

World sounds only. A new `AmbientScene` value `home` takes a per-class bed:

| Class                        | Bed                                                                   |
| ---------------------------- | --------------------------------------------------------------------- |
| `room`, `shared-house`       | Other people: a door, a toilet flush upstairs, music through the wall |
| `studio`, `flat-1`, `flat-2` | The building: the lift, a neighbour's footsteps, the street below     |
| `family`, `older`, `starter` | A clock, the fridge, birds in the garden, a creak                     |
| `bungalow`, `duplex`         | Quiet, the AC, the garden                                             |
| `duplex-pool`, `penthouse`   | The pool pump, wind on the terrace, the city far below                |

Plus the devices of section 9, each placed at its object and falling off
with distance and walls.

---

## 13. Humour lines

Twelve words or fewer. New occasions in `humour.ts`: `home-hot`, `home-ac`,
`home-bill`, `home-move`, `home-guest`.

| Occasion   | Who          | Line                                                |
| ---------- | ------------ | --------------------------------------------------- |
| home-hot   | anyone       | It is hot. The fan is just moving the hot around.   |
| home-hot   | Freeloader   | Whose fan is this? Mine now.                        |
| home-ac    | Bill-Payer   | Who left the AC on? The meter heard it.             |
| home-ac    | Boss         | Eighteen degrees. I like to wear a jumper indoors.  |
| home-ac    | anyone       | Twenty-four. Twenty-two. Twenty-four. Twenty-two.   |
| home-bill  | Bill-Payer   | The bill has a line just for the AC.                |
| home-bill  | Tech Bro     | The smart thermostat bought itself a subscription.  |
| home-move  | anyone       | Every box says kitchen. Nothing in them is kitchen. |
| home-move  | Crypto Degen | Bought at the top. Moving in at the bottom.         |
| home-move  | Sable        | Cosy means small. Characterful means old.           |
| home-guest | Boss         | Shoes off. Pool rules on the fridge.                |
| home-guest | Freeloader   | Make yourself at home. It is not mine either.       |
| home-guest | Musician     | Mind the drum kit. And the other drum kit.          |

---

## 14. Data shapes

Content (`packages/content/src/homes/`):

```ts
export type HomeClassId =
  | 'room'
  | 'studio'
  | 'flat-1'
  | 'flat-2'
  | 'shared-house'
  | 'starter'
  | 'family'
  | 'older'
  | 'bungalow'
  | 'duplex'
  | 'duplex-pool'
  | 'penthouse'
  | 'gated';

export type InteriorStyleId =
  | 'minimal-modern'
  | 'warm-contemporary'
  | 'luxury-modern'
  | 'family-cosy'
  | 'young-pro'
  | 'creative'
  | 'shared'
  | 'homely'
  | 'high-minimal'
  | 'colourful';

export type Tenure = 'rent' | 'own';

export interface HomeDef {
  readonly id: string; // 'the-crest', 'number-9', 'flat-3b'
  readonly name: string;
  readonly classId: HomeClassId;
  readonly placeId: string; // the unit or building in the place tree
  readonly lotId: string; // the street lot from STREETS.md
  readonly interior: InteriorDef; // existing type, one per floor
  readonly floors: number;
  readonly bedrooms: readonly {
    readonly roomId: string;
    readonly size: 'box' | 'single' | 'double' | 'main';
  }[];
  readonly styleId: InteriorStyleId;
  readonly tenure: Tenure;
  readonly weeklyMinor: number; // rent, or upkeep before devices
  readonly priceMinor: number | null; // for sale, or null
  readonly insulation: number; // 0..1, how slowly a room drifts to outside
  readonly features: readonly HomeFeature[]; // 'garage' | 'pool' | 'garden' | 'balcony' | 'solar' | 'gate' | 'lift'
}

export interface StartingHome {
  readonly characterId: CharacterId;
  readonly homeId: string;
  readonly bedroomId: string;
  readonly startJarMinor: number;
}

export type DeviceKind =
  | 'ceiling-fan'
  | 'standing-fan'
  | 'ac-split'
  | 'tv'
  | 'speaker'
  | 'laptop'
  | 'light'
  | 'curtain'
  | 'fridge'
  | 'washer'
  | 'garage-door'
  | 'shower'
  | 'pool';

export interface DeviceDef {
  readonly kind: DeviceKind;
  readonly settings: readonly string[]; // 'off' | '1' | '2' | '3' ..., first is off
  readonly wattsBySetting: readonly number[]; // tuning, for the bill
  readonly comfortDeltaC: readonly number[]; // felt degrees per setting
}

export const HOME_COMFORT = {
  driftPerSimHour: 0.25, // share of the gap to outside closed per hour, times (1 - insulation)
  acApproachPerSimHour: 1, // the AC reaches its setting within an hour
  occupantWarmthC: 0.4, // per raccoon in the room
  bands: { cold: 14, cool: 19, justRight: 25, warm: 29 }, // upper bounds, C
  hotSleepEnergyPct: 67,
  coinsPerKwhMinor: coins(1), // the bill rate
  depositWeeks: 2,
  deliveryMinor: coins(40),
  deliveryFreeAboveMinor: coins(2000),
  sellBackPct: 33,
  loanDownPct: 10,
  loanWeeks: 12,
} as const;
```

Sim (`packages/sim/src/homes/`, pure):

```ts
export interface DeviceState {
  readonly objectId: string;
  readonly setting: number; // index into DeviceDef.settings
  readonly targetC?: number; // AC only
  readonly onSinceSimMinute: number | null;
}

export interface RoomClimate {
  readonly roomId: string;
  readonly tempC: number;
}

export interface HomeState {
  readonly homeId: string;
  readonly devices: readonly DeviceState[];
  readonly climate: readonly RoomClimate[];
  readonly energyWh: number; // since the last bill
  readonly placed: readonly PlacedItem[]; // existing placement type
}
```

Functions: `setDevice(home, objectId, setting, targetC?)`,
`stepClimate(home, outsideC, occupantsByRoom, simMinutes)`,
`comfortBand(tempC, feltDeltaC)`, `weeklyHomeBill(home, def)`,
`quoteMove(...)`, `rent(...)` and `buy(...)` returning the charge (state
changes only after the purse succeeds), `packBox`, `unpackBox`.

Protocol (`packages/shared`), each zod-validated:

| Intent                      | Payload                     | Server decides                                                      |
| --------------------------- | --------------------------- | ------------------------------------------------------------------- |
| `home.device`               | objectId, setting, targetC? | The player must be in the room within reach; the setting must exist |
| `home.place` / `home.move`  | itemId, x, z, facing        | Existing placement rules                                            |
| `home.viewing`              | listingId, simHour          | Whether the slot is free                                            |
| `home.rent` / `home.buy`    | listingId, moveDay, loan?   | Price, deposit, affordability, the loan terms                       |
| `home.pack` / `home.unpack` | itemId, boxId               | Ownership                                                           |
| `home.upgrade`              | upgradeId                   | Price, whether the home allows it                                   |

---

## 15. Who builds what

| Lane  | Work                                                                                                                                                                                                                                                               |
| ----- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **2** | Every home class's interior and exterior, the ten styles, every prop and device in sections 8 and 9, the comfort sim, the bill, the eighteen starting homes, Number 9 and The Crest first; content and sim under `homes/`; server intents; the catalogue additions |
| **4** | The Homes app, listings, viewing booking, rent and buy screens, the loan screen, the moving-day checklist, device controls (a small radial on the object's tag: off, 1, 2, 3; the AC's up and down)                                                                |
| **3** | Switch a light, turn a fan dial, press the AC remote, sit and watch TV, type at a laptop, open curtains, swim, lie on a lounger, carry a box; the overhead cutaway with the floor chip                                                                             |
| **5** | Outside temperature per region and hour for the comfort sim; the comfort word on the room tag                                                                                                                                                                      |
| **1** | The delivery van and movers, the moving van, the car in the garage and the garage door remote                                                                                                                                                                      |
| **8** | Story scenes set in the starting homes (the Boss's pool, Number 9's kitchen)                                                                                                                                                                                       |
| **6** | Tests below; that no device intent works from outside the room                                                                                                                                                                                                     |

**Order inside Lane 2:** devices in Flat 3B first (a fan and an AC added to
the existing flat without restyling it), then Number 9 (the shared house),
then The Crest (the pool and the garage), then the rest by how many
characters live in them.

---

## 16. Acceptance tests

Screenshots at 844x390, 780x360, 1180x820, 1440x900 into
`docs/screens/homes/`, one set per starting home.

**Vitest:**

1. Every playable character has exactly one starting home and a bedroom that
   exists in it; no bedroom is given twice.
2. Every home class appears in at least one `HomeDef`; every home has every
   room listed for its class.
3. A fan at 3 in a 31 degree room puts it in the `warm` band, not `hot`.
4. An AC set to 22 brings a 31 degree room to 22 within one sim hour and
   holds it.
5. With no devices, a room drifts towards outside, slower when insulation is
   higher.
6. A week with the bedroom AC on 14 hours bills exactly 14 hours of its power
   at the content rate, itemised; the bill is charged once.
7. Renting with too little in the jar changes nothing; with enough, the
   deposit and first week are taken once and the tenancy starts on the
   chosen day.
8. A full house refuses a joiner with the friendly line; the box room's share
   of rent is the smallest.
9. Delivery puts the bought item in the home's hall, owned, and placeable.
10. Naming guard green.

**Playwright:**

11. Pick The Boss: the game opens in The Crest; the pool, garage and wall TV
    are visible.
12. Pick The Freeloader: the game opens in Number 9's box room.
13. Turn a ceiling fan to 3: the blades turn faster; the comfort word changes.
14. Turn the AC on and to 20: the unit's light shows, the outdoor unit spins,
    the room becomes just right within a sim hour.
15. Switch on the wall TV and sit: the raccoon sits on the sofa facing it,
    not floating, and sanity rises.
16. Buy a standing fan at the Long Room: the wallet falls by exactly its
    price; it is delivered; place it; it works.
17. Book a viewing of a bungalow, walk the tour, take it, move: boxes, van,
    unpack; the new home is saved after a reload.
18. Console clean; CPU frame time measured in The Crest (the largest home)
    and written beside the shots.
