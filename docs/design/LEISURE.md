# Leisure: a city hotel, a lake resort and a clubhouse

**Lane 27 (Cloud C), 14 December 2026.** Resorts, hotels and leisure estates.
Hotels moved to this lane from Lane 1; `docs/design/HOTELS.md` stays the
ruled design for every hotel's flow, lift and data, and this file builds on
it rather than against it.

> "Pay particular attention to the quality of the details. I do not want
> generic buildings … flat environments or ordinary-looking interfaces …
> Most importantly, implement the improvements in the playable game."
> (founder, 14 December, architecture and interiors galleries)

References, studied for quality and arrangement only, never copied:

| Reference                                                                           | What we take                                                                                                       |
| ----------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| `benchmark/2026-12-14-architecture-interiors/ref-rooftop-pool-amphitheatre.jpg`     | A roof is a park: loungers in rows by the water, stepped timber seats facing it, planting on every edge, a pergola |
| `benchmark/2026-12-14-vehicles-residential/ref-tower-lobby-rooftop-pool.jpg`        | Marble lobby gallery, brass, a sculpture on a plinth; pale paving and lawn round a pool over the skyline           |
| `benchmark/2026-12-14-architecture-interiors/ref-lake-resort-pool.jpg`              | Resort as a destination: long glass pavilion, timber deck, cream parasols over grey-green loungers, pines, a lake  |
| `benchmark/2026-12-14-architecture-interiors/ref-community-clubhouse-pool-park.jpg` | Shared leisure in a neighbourhood: clubhouse, free-form pool, playground, pavilion, car court, paths and planting  |

---

## 1. The three places

| Place                | Where                                       | Kind                         | Built in this hand-back |
| -------------------- | ------------------------------------------- | ---------------------------- | ----------------------- |
| **The Overnight**    | Market Row, north street (Tower Quay later) | City hotel, rooftop pool     | **Yes, playable**       |
| **Stillwater Lodge** | Whitepine region, on a lake below the pines | Lake resort                  | Designed (§9)           |
| **The Commons**      | Larkhill estate, Kingswell-style clubhouse  | Community clubhouse and park | Designed (§10)          |

## 2. The brand ruling (14 December, late night)

Lane 11's brand bible names the game's hotel brand **The Overnight**
(`packages/content/src/brands/rivals.ts`, `docs/world/BRANDS.md`). The city
hotel built here is The Overnight's Market Row house, and its data comes
from the bible and is never typed twice: its name, its plum, brass and cream,
its mark (a bed seen from the foot with a brass headboard), its staff roles,
its night price (`the-overnight-night`, 150) and its menu (breakfast tray,
pot of tea). `packages/content/src/leisure/overnight.test.ts` fails the build
if the hotel drifts from the bible. The name "The Lantern" from HOTELS.md §4
retires for this building; HOTELS.md's other six hotels stay as designed
and take their own brands from the bible when they are built.

## 3. The Overnight, floor by floor

A twelve-storey tower in cream stone on a lot two shops wide, facing south
(the side the fixed south-east camera sees). Three floors are built in full
and the lift plate names all thirteen stops; the ones not built say why in
one line ("Guest floor. Your card only opens nine.").

| Floor        | Place id (`city/places.ts`) | What is there                                                                                                                                                                                                                                                                                           |
| ------------ | --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Street front | Market Row                  | Plum canopy to the kerb with a lit cream underside, brass-framed glass doors, stone planters, the brand blade at the kerb, a forecourt kept clear of street furniture                                                                                                                                   |
| Lobby (G)    | `…/the-overnight/f0`        | A 6.6 m reception desk with the bible's mark behind it, a key-card encoder, two receptionists, a queue belt, a concierge desk, the luggage room, a sculpture under a brass chandelier, a seating group under tall windows, a lounge, two lifts                                                          |
| Ninth floor  | `…/f9`                      | Two lifts, a long red runner, four guest doors each with a card reader, a do-not-disturb hanger, a housekeeping trolley and a housekeeper, a room-service tray, an ice machine, the fire stair                                                                                                          |
| Room 904     | `…/f9/room-904`             | Double bed against a headwall, bedside tables and lamps, a desk and chair, an armchair by a 2.2 m window over the city, a TV on a stand, a minibar with a kettle and a cup, a wardrobe, a luggage rack with the case, a mirror, a bathroom (shower, basin, toilet, towels, toiletries), a bin, slippers |
| Roof (R)     | `…/roof`                    | A park round a pool (§4)                                                                                                                                                                                                                                                                                |

## 4. The roof: a park round a pool

Following his note of 14 December ("build the rooftop pool as a park:
planting, decking and seating, not just a pool on a roof"):

- **The water.** A 10 x 4.6 m pool with a stone coping, a tiled band under
  the water line, a shallow step, a lane line, soft ripples and underwater
  lights that glow at night; a ladder; a rinse shower; two pictogram signs.
- **Around it.** Nine loungers with towels and cream parasols, east of the
  pool and in a row on the terrace facing it; a towel cart with a pool
  attendant.
- **The amphitheatre.** A three-tier timber deck facing the water, with
  warm light strips under every nose and a planter cut into the top tier.
  Guests sit on it, most at dusk.
- **The bar.** A pergola against a screen wall, a bottle shelf, a counter
  with a bartender, three stools, pendant lights, a menu board, two café
  tables with chairs. It pours the Overnight's menu.
- **The garden.** Planted beds along the north, south and east edges and
  round a lawn with a sculpture and a bench; potted trees; glass rails on
  the parapets; lamps; three bins.
- **Changing rooms.** Two cabins, each with lockers, a bench, a shower, a
  mirror, towels and a bin. A sign points to them.
- **The lift house** with both lifts and the alarmed fire stair.

## 5. The stay, through the real wallet

The flow is HOTELS.md §6. What runs today:

1. Walk in from the street; the desk offers itself (pill, bottom right).
2. The desk sheet: the receptionist's line, the purse, nights 1 to 3, each
   room type with every line priced (nights × night price, an early
   check-in fee before 15:00) and the total. The suite is shown and refused
   with its line (no suite is built yet).
3. **Check in.** `checkIn` in `packages/sim/src/stay/desk.ts` quotes, debits
   the wallet, and only then makes the stay and assigns room 904. A double
   tap is one check-in (request id). The purse moves, the encoder sounds,
   and a key chip appears along the top: "Room 904, floor 9".
4. **The lift** to nine (the shared lift timing; the moving car of HOTELS.md
   §7 is the shared building part and will carry these same portals).
5. **The door.** 904's door asks the key card (`keyOpens`): its own room,
   during the stay, nothing else. Without a card the handle rattles and the
   line says where reception is.
6. **The bed.** "Sleep" lays the raccoon on the bed through its rest anchor;
   every sim minute asleep puts energy and a little sanity back
   (`STAY.bedEnergyPerMinute`). "Get up" ends it; leaving the room does too.
7. **The roof bar.** Each order is priced from the bible, paid through the
   wallet (`pourAtHotelBar`), and its need effect applied only after.
   Shut 01:00 to 11:00.

The server answers the same intents from the wallet it holds:
`stayCheckIn` and `barOrder` in `packages/shared/src/protocol.ts`, validated
with zod, decided by `apps/server/src/rooms/hotelDesk.ts`, with no price or
room number on the wire.

Checkout, room service, the minibar and the itemised bill are HOTELS.md
§6 steps 25 to 31 and are next (§11).

## 6. Look

Cream stone, warm plaster, brass, bronze, and the brand's plum; teal
water; sun-bleached timber; grey-green cushions; white towels with a blue
stripe; a deep red corridor runner. Defined once in
`packages/content/src/leisure/colours.ts`. Walls: cream stone to a brass rail
inside; stone with a bronze cap on the roof.

## 7. People: staff lead, seats first, a cap per area

Who is where is decided in `packages/sim/src/stay/occupancy.ts` and drawn by
the shared `PlacePeople` (`apps/client/src/world/people/`), never by a crowd
of our own.

- **Staff lead.** A place's staff on duty are placed first, and no guest is
  put where nobody is on duty.
- **Seat first.** Guests take seats, loungers and steps before anyone stands.
- **Cap per area, by the hour.** Lobby 5 (peak 15:00), lounge 3, corridor
  1, pool 4 (peak 14:00), loungers 5, steps 5 (peak 20:00), bar 5 (peak
  21:00). Each area holds its cap at its peak and a quarter of it four hours
  away; none outside its hours.
- **Who.** Two receptionists, a concierge, a porter on a loop between his
  trolley and the lifts, a housekeeper (08:00 to 17:00), a bartender
  (11:00 to 01:00), a pool attendant (07:00 to 22:00); guests reading in the
  lobby, waiting at the desk, on loungers, on the steps, at the bar, in the
  water, and one in a towel walking from the cabins to the loungers.
- Room 904 holds nobody but the player.

## 8. Sounds (for Lane 29's catalogue)

| Sound                                         | Where, when                               |
| --------------------------------------------- | ----------------------------------------- |
| Lobby bed: soft piano, murmur, a desk bell    | Lobby, always                             |
| Encoder beep                                  | Desk, only after a check-in succeeded     |
| Card reader click, door closer                | Ninth floor, on a live card               |
| Handle rattle                                 | Ninth floor, a refused card               |
| Lift ding, doors, hum                         | Every lift ride                           |
| Ice machine clatter, trolley rattle           | Ninth floor, now and then                 |
| Room tone: AC hum, fridge, the city far below | Room 904                                  |
| Pool splashes, laughter, a ladder clank       | Roof, 07:00 to 22:00, louder at 14:00     |
| Lounge music, glasses, a shaker               | Roof bar, 11:00 to 01:00, louder at 21:00 |
| Wind over a parapet, distant traffic          | Roof, always                              |

Controls make no sound. The till only rings after the wallet moved.

## 9. Stillwater Lodge, the lake resort (designed)

A two-storey glass pavilion with a planted roof terrace, on a lake below
the pines of Whitepine (`ref-lake-resort-pool.jpg`). Reached by train and a
shuttle. Reception in a double-height timber lobby; a restaurant with a
terrace; an infinity pool on a timber deck towards the water with loungers,
parasols, a pool bar and a towel hut; a jetty with rowing boats; a sauna and
a hot tub; lakeside paths with benches and a fire pit; cabins in the trees.
Staff: reception, porter, pool attendant, bartender, boat keeper. Guests:
swimmers, readers on loungers, walkers on the paths, families at the fire
pit at dusk. Stays through the same desk and wallet. Brand from Lane 11.

## 10. The Commons, the community clubhouse (designed)

The shared heart of a family estate (`ref-community-clubhouse-pool-park.jpg`):
a timber-and-stone clubhouse with a gym and a hall for hire, a free-form
pool with a shallow beach entry and loungers, a pavilion with picnic tables,
a playground on a soft-fall surface, a splash pad, a car court with a
planted roundabout, paths and planting. Residents swipe in free; visitors pay
a day pass through the wallet. Staff: front desk, lifeguard, groundskeeper.
Built on Lane 31's W-12 estate gate and clubhouse module and W-06 pool kit
when they land, with Lane 28's planting.

## 11. Next, in order

1. Checkout, the minibar, room service and the itemised bill (HOTELS.md §6).
2. The moving lift car once the shared building part lands.
3. Swap the pool, loungers, parasols and roof park for Lane 31's W-06 and
   W-11 kits and Lane 33's approved assets as they land.
4. Stillwater Lodge, then The Commons.

## 12. Tests

- `packages/sim/src/stay/stay.test.ts`: the charge is exact and only after
  the stay exists; a short purse moves nothing; a double tap charges once;
  the early fee; nights out of range; a room another guest holds is never
  sold; the key card opens its own door during the stay and nothing else;
  the bar's price, hours and repeat; the cap per area at every hour; staff
  before guests; seats before standing; swimmers at 14:00; nobody in 904.
- `packages/content/src/leisure/overnight.test.ts`: the plate, the rides,
  every seat a guest uses exists, swimmers in the water, no two guests on one
  seat, no staff inside furniture, the roof holds what a pool needs, the
  twelve-word rule, whole minor units, and the bible's prices, menu, name
  and colours.
- `apps/server/src/rooms/hotelDesk.test.ts`: the server's desk and bar, the
  refusals, and the wire schemas carry no price or room number.
- `tests/e2e/overnight-shots.spec.ts`: the front, lobby, ninth floor, room
  and roof at the four sizes by day and night, with draw calls and
  triangles; check-in through the desk moves the purse by exactly the quote.
- `tests/e2e/no-void.spec.ts` covers every interior, the hotel's included.
