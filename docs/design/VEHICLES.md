# Vehicles: cars worth wanting, and every step of using one

**Lane 7 design, 14 December 2026. Built by Lane 1 (models, sourcing,
traffic, driving, taxis, ownership, garages, fuel), Lane 3 (walk up, door,
sit, drive, exit animations; the driving camera), Lane 2 (garages,
driveways, car parks, the fuel station, the forecourt), Lane 4 (the Garage
and Cab screens, the key fob on the HUD), Lane 5 (wet and snowy roads).**

> "some with cool attractive real cars pull from Public sources and see if
> feel well" (founder, 14 December)

> "A car should not look like a collection of primitive cubes." (the
> directive he sent, §5)

> "Different vehicles must have different silhouettes and identities. Do
> not simply recolour one model to create a vehicle collection." (the
> directive, second part, §5, which also names two real sports-car makers
> as the level of excitement to reach; we take the excitement, never a
> shape, badge or name)

---

## 1. What it is, in one paragraph

The street fills with vehicles that each have their own silhouette: compact
city cars, family saloons, executive saloons, four-by-fours, a low sports
coupe, a wedge supercar, an electric hatch, a convertible, a classic,
motorcycles and scooters, vans and lorries, buses, taxis, police cars and
vans, ambulances, a fire engine, airport shuttles and a beach buggy. They
are real models from CC0 sources (Kenney, Quaternius, CC0 items on Poly
Pizza), checked one by one, re-painted in our palette, with no badge on any
of them, and a few hero cars we design ourselves. A bought car is the
player's: it lives in their garage, driveway or a car park, they walk up and
unlock it, open the door, sit, start it, drive with lights and indicators,
park and lock it. Taxis come when called, wait, take the player where they
choose and charge exactly what was quoted.

---

## 2. What exists, checked against Lane 1

Lane 1's branch `lane1-travel` and its worktree were checked on 14 December:
it is working on the Mend (hospital) and has **no vehicle work in progress**,
so this design changes nothing it is building. What is already on the main
line, and is kept:

- **Kinds and shapes**: `packages/content/src/transit/vehicles.ts`,
  `VEHICLE_KINDS` (14 kinds from bicycle to the Loop coach and the Flag car),
  each a box body plus cabin, with a measured silhouette (`cabinBackFrac`,
  `axleAlong`, `glassSpan`), a top speed, a traffic weight, a price in minor
  units on the founder's ladder (300 for a bicycle to 110,000 for the large
  four-by-four) and matte colours.
- **Driving**: `packages/sim/src/transit/driving.ts` (`stepDrive`,
  `doorSpot`, `seatSpot`, `parkedAt`) with `DRIVING` and `DRIVE_VIEW` tuning.
- **Owning**: `packages/sim/src/transit/owning.ts` (`buyVehicle`,
  `sellVehicle`, `Garage`, `OwnedVehicle`, `VehicleKeep = 'home-kerb'`,
  idempotent by request id) under `docs/VEHICLE-CONTRACT.md` (one dealer,
  The Short Lease; `GARAGE.keptLimit` 3; resale 55%).
- **Riding**: `packages/sim/src/transit/ride.ts` (waiting, boarding, riding,
  arrived; fare taken once on getting in), `fare.ts`, `timetable.ts`, and
  `HAIL_FARE` (the Flag) in `transit/fares.ts`.
- **Traffic**: `transit/traffic.ts`, `TRAFFIC_MIX`, `TRAFFIC_BY_HOUR`,
  `PARKED_CAR_KEEP_OUT`, and the lane maths in `MARKET_ROW.grid`.

What this adds: real models in place of boxes, more kinds, more places to
keep a car, the full enter-and-drive flow with lights, indicators and
locking, a fuel and charging loop, taxis you call by app, and the service
vehicles the public-services work needs.

---

## 3. Why

1. **Cars are the most visible sign of a life going well.** The Boss's
   garage and the Freeloader's bus pass tell two stories.
2. **Getting around**: the world now has five districts, an airport, a
   beach and a station. Walking is fine; driving is faster and fun.
3. **Something big to save for.** A supercar is the top of the money
   ladder.
4. **The street looks alive** when its traffic is varied and believable.

---

## 4. The fleet

### 4.1 Kinds

The 14 existing kinds stay with their ids and prices. New kinds join the
same table with the same fields plus a `model` path.

| Kind id                   | Label                        | Class         | Silhouette that sets it apart                                             | Price (Coins)                                   | Source             |
| ------------------------- | ---------------------------- | ------------- | ------------------------------------------------------------------------- | ----------------------------------------------- | ------------------ |
| `bicycle` ... `large-suv` | (existing 12 saleable kinds) | as today      | as today                                                                  | 300 to 110,000                                  | CC0 model per kind |
| `exec-sedan`              | Executive saloon             | luxury        | Long bonnet, low roof, a long rear door                                   | 64,000                                          | CC0 base, reworked |
| `electric`                | Electric hatch               | city          | Short nose, no grille, a light bar across the front and back              | 21,000                                          | CC0 base           |
| `convertible`             | Convertible                  | luxury        | Two seats, the roof folds into the boot (animated)                        | 72,000                                          | Ours               |
| `classic`                 | Classic                      | luxury        | Round lamps, chrome-coloured bumpers (paint, not chrome), tall thin tyres | 38,000                                          | CC0 base           |
| `sports-suv`              | Sports four-by-four          | luxury        | High but low-roofed, big wheels, a sloping tail                           | 140,000                                         | Ours               |
| `coupe`                   | Sports coupe                 | luxury        | Low, long bonnet, short tail, wide arches                                 | 180,000                                         | Ours, hero         |
| `supercar`                | Supercar                     | luxury        | Wedge nose, cabin far forward, engine behind the seats, scissor doors     | 420,000                                         | Ours, hero         |
| `moving-truck`            | Moving lorry                 | utility       | Box body, a tail lift                                                     | not for sale; hired for moving day (`HOMES.md`) | CC0                |
| `city-bus`                | City bus                     | service       | Long, low floor, two doors                                                | 0                                               | CC0                |
| `shuttle`                 | Airport shuttle              | service       | Minibus with a luggage rack                                               | 0                                               | CC0                |
| `police-car`              | Patrol car                   | service       | A saloon in the city's service colours with a light bar                   | 0                                               | CC0 base           |
| `police-van`              | Patrol van                   | service       | A van, same colours                                                       | 0                                               | CC0 base           |
| `ambulance`               | Ambulance                    | service       | A tall van, our invented care mark (never a cross)                        | 0                                               | CC0 base           |
| `fire-engine`             | Fire engine                  | service       | Long, a ladder on top, lockers down the side                              | 0                                               | CC0                |
| `bin-lorry`               | Bin lorry                    | service       | Compactor body (`STREETS.md` §9)                                          | 0                                               | CC0                |
| `buggy`                   | Beach buggy                  | service, hire | Open frame, roll bar, fat tyres                                           | hire 20 an hour (`BEACH.md`)                    | CC0                |
| `golf-cart`               | Resort cart                  | service       | Small, open, a canopy                                                     | 0 (hotels, `HOTELS.md`)                         | CC0                |

**Price ladder.** A shift pays 160 to 260 and rent is 1200 a week, so a
compact (9,000) is about two months of saving, a coupe is a long-term goal,
and a supercar is the top of the game. None is reachable early, which is
the founder's own ladder (`priceMinor` comment in `vehicles.ts`).

### 4.2 Service colours and marks

Public-service vehicles use the city's own invented marks: a **care mark**
(a rounded plus inside a ring, in green, never a red cross: the red cross is
protected, `ASSETS.csv` already records why it was held), a **civic mark**
for police (a shield shape with a key, no real force's colours: deep blue
and pale grey with a check band) and a **fire mark** (a flame in a circle,
red and white). Taxis are the Flag's gold with a roof lamp. No vehicle
anywhere carries a word other than a fleet number.

### 4.3 What a good model must have

The directive's list, as an acceptance checklist for every model:

- Rounded wheels and tyres, a rim with spokes or a disc, wheel arches that
  frame the wheel, real ground clearance.
- Body proportions measured against the raccoon (doors reach the hip, the
  roof is about head height for a city car), as `street-furniture.ts`
  measures furniture against a townsperson.
- Glass that reads as glass (tinted, a little reflective), not a painted
  panel.
- Headlights and tail lights as separate meshes that light up (emissive) at
  night and when braking; indicators that blink.
- Mirrors, door lines and handles, bumpers, a number plate **shape** with a
  fleet number only.
- An interior seen through the glass: seats, a dashboard, a steering wheel.
- Separate wheel meshes that turn with speed and steer at the front.
- No badge, no grille shape that copies a real maker, no real model name.

### 4.4 Sourcing, one model at a time

1. Search Kenney's car kit, Quaternius's vehicle packs and Poly Pizza
   filtered to CC0. Record each candidate's page, author and licence.
2. Open the licence on the **exact download page**; no licence, no
   download (`CLAUDE.md` §12).
3. Import, strip any logo or text, split wheels and lights into their own
   meshes, re-paint in the palette, set the pivot at the rear axle.
4. Budget: a near model under 6,000 triangles for a car, 10,000 for a bus
   or fire engine; a far model under 800; textures in KTX2 at 512 px or
   palette vertex colours; compressed with glTF-Transform (meshopt).
5. Log in `ASSETS.csv` (file, source URL, licence, author, date) and
   `CREDITS.md` if anything is CC-BY.
6. The four hero cars (convertible, sports four-by-four, coupe, supercar)
   are designed in house in Blender to a brief that names the feeling, not
   a car: "low, wide, a wedge nose, cabin forward, a sharp crease from the
   front arch to the rear lamp". Meshy may be used for a hero body if Lane
   3's budget allows, logged before the spend.

**Colours.** Every saleable kind offers six paints from the palette, plus
two "premium" paints (a deep purple and a gold, the brand colours) on luxury
kinds for a little more.

---

## 5. Where cars live

`VehicleKeep` grows from `'home-kerb'` to:

| Keep        | Where                                                        | Who has one                                                   |
| ----------- | ------------------------------------------------------------ | ------------------------------------------------------------- |
| `home-kerb` | The kerb outside the home (exists)                           | Every home on a street                                        |
| `driveway`  | The home's driveway                                          | `starter` and up (`HOMES.md` §6)                              |
| `garage`    | Inside the home's garage, door shut                          | `duplex`, `duplex-pool`, some `family`, Tower Nine's car park |
| `car-park`  | A rented bay in a district car park (Tower Quay, Market Row) | Anyone, 60 a week                                             |

`GARAGE.keptLimit` (3) becomes the home's capacity: kerb 1, driveway 2,
garage 2, car-park bays as many as rented. The Crest holds four
(garage two, driveway two).

---

## 6. The driving flow, step by step

The directive's twelve steps, each something the player sees.

### Buying (exists, extended)

1. **The Short Lease** forecourt (one dealer, `VEHICLE-CONTRACT.md` §8):
   cars stand on the forecourt in rows, by category. Walk among them; tap one
   to see the price, top speed, seats, boot and running cost. A **test
   drive** round the block is free, with the dealer in the passenger seat.
2. **Choose a colour.** The car on the forecourt re-paints live.
3. **Buy.** `buyVehicle(vehicleId)` as the contract says: one intent, the
   price from the server, idempotent by request id, a refusal in plain
   words. Or a **car loan** from the bank (`banking.ts`): a fifth down, the
   rest over twelve weeks, the total cost shown before signing.
4. **Where to keep it.** The player picks from the keeps their home has.
   The receipt names it.
5. **Delivery.** The dealer drives it there; it is waiting when the player
   arrives, with a bow on the bonnet the first time (humour).

### Using it

6. **Find it.** The Garage screen (Lane 4) lists owned vehicles with where
   each is. "Show me" puts a marker on the map and a small pin over the car.
7. **Walk up.** Within `DRIVING.enterReachM` (2.6 m) a "Get in" chip
   appears on the right edge.
8. **Unlock.** The raccoon raises a paw with the key fob: the indicators
   flash twice, a chirp. (A garage door opens first if the car is inside:
   the remote, the motor, the light.)
9. **Open the door.** The raccoon walks to `doorSpot`, the door swings open
   on its hinge (scissor doors lift on the supercar; a bike has none).
10. **Sit.** The raccoon steps in and sits to `seatSpot` in
    `DRIVING.seatSeconds`; the door closes with a thunk. A belt click.
11. **Start.** The dash lights up, the engine starts with its own sound
    (an electric whine for the electric hatch, a growl for the coupe). The
    camera eases to the driving view (`DRIVE_VIEW`).
12. **Drive.** Throttle, brake, reverse, steer (`stepDrive`). Headlights on
    a button (automatic at dusk if set), indicators left and right (they
    tick and blink and cancel after a turn), the horn. Wheels turn and
    steer. Brake lights glow.
13. **Road rules.** Traffic lights, give-way lines and the roundabout apply
    to the player as to traffic (Lane 1's traffic yields to the player
    correctly). The game does not punish: running a red light gets a horn
    and a humour line, never a fine in this version (directive §6: "avoid
    building unnecessary violent or punitive systems").
14. **Bumps.** Touching a parked car, a wall or a bollard stops the car
    with a thud, a small shake and no damage that costs money. A car wash
    (`STREETS.md` §7) cleans mud after rain.
15. **Park.** Pull into a bay, a driveway or the garage; at low speed a
    "Park" chip appears; the car settles, handbrake sound.
16. **Get out.** The door opens, the raccoon steps out, the door shuts.
17. **Lock.** Fob, flash, chirp. If the player walks away without locking,
    the car locks itself after a few seconds (nobody is punished for
    forgetting).
18. **The record.** The car's `keptAt` updates to where it was left (a new
    keep kind, `street`, with a position, for a car left anywhere else).
    It is there after a reload.

### Fuel and charging

- Each car has a tank (or a battery) with a range in kilometres of world
  driving, generous enough that a week of normal driving needs one fill.
- **The fuel station** on the Ring Road (benchmark 01 shows one; ours is our
  own): pumps under a canopy, a kiosk shop (snacks, a car air freshener as a
  cosmetic), an air and water point, a car wash. Pull up, the raccoon gets
  out, lifts the nozzle, the counter runs, the price is the litres times the
  posted price, paid at the kiosk or the pump through the Jar.
- **Electric** cars charge at home from a wall box (bought, 900), adding to
  the home's bill (`HOMES.md` §9), or at the fuel station's chargers.
- Running out: the car rolls to a stop; the player can call a recovery van
  (a fee) or walk to the station for a can.

### Selling

`sellVehicle` at the Short Lease at 55% (`GARAGE.resaleShare`), or to
another player through a trade, with the Jar moving both ways at once.

---

## 7. Taxis

The ride already exists (`ride.ts`, the Flag, `HAIL_FARE`). The founder's
"cab it would enter and take" adds:

1. **Call** from the **Cab** card on the phone (or raise a paw at the kerb
   as today). Choose a destination on the map or from Places; the quote
   shows the fare and the wait, from the same `fare.ts`.
2. **See it come.** The taxi is a real car driving through traffic, shown on
   the map; its plate number is on the card.
3. **It arrives.** It pulls in at the kerb, the roof lamp goes off.
4. **Get in** the back (the same door-and-seat flow, rear door), the driver
   NPC says one line. Luggage goes in the boot first (`AIRPORT.md` step 12).
5. **The ride.** Play it (camera in the back seat or following outside) or
   "let them go" (Lane 8, quick shots). The fare is taken once, on getting
   in, as `ride.ts` already does.
6. **Arrive.** Out at the kerb; a rating of one tap (it changes nothing but
   the driver's line next time).

**Taxi rank** at the roundabout and the airport: a queue of taxis; walk up
to the first, no wait.

**Buses** (`city-bus`): the routes, stops, shelters, the bus station, the
timetable and the fares moved to **Lane 14** on 14 December and are designed in
`TRAIN.md` (the Tailway: routes 1, 4, 7, N and the Loop, every 15 to 30 sim
minutes, fares with a day cap through the Jar). Lane 12 keeps the bus as a
vehicle: its model, doors, the kneel, and driving it between stops in traffic
to the times `tailwayVehiclesOn` gives. Boarding: wait, the bus pulls in and
kneels, the doors open, tap Papers by the driver (the fare is debited then),
find a seat or stand and hold a rail, press the stop button, get off.

---

## 8. Traffic on the bigger map

- **Mix by district**: Hillcrest has more luxury kinds and fewer vans; Old
  Lanes more compacts, bikes and older models; Market Row more deliveries;
  Tower Quay more taxis and buses. `TRAFFIC_MIX` becomes a per-district
  weight table.
- **Parked cars** match the street: a classic under a cover in the Old
  Lanes, two four-by-fours on a Hillcrest drive, a scooter by Number 9's
  railings.
- **Service vehicles on duty**: an ambulance at the Mend's ambulance bay, a patrol car parked outside the police station, a
  fire engine in the fire station's bay, the bin lorry on bin day. Once in
  a while a service vehicle passes with lights (no siren loop longer than a
  few seconds, and quieter with distance).
- **Weather** (`WEATHER.md`): wet roads lengthen braking and add tyre spray;
  in Whitepine's snow everyone drives slower and wipers move.

---

## 9. Sounds

| Sound                                                                                        | Notes                                   |
| -------------------------------------------------------------------------------------------- | --------------------------------------- |
| Engine idle, rev, by kind (small, family, big, sporty, electric hum, motorcycle, bus, lorry) | Pitched by speed                        |
| Door open and close, boot, scissor door                                                      | `car-door.mp3` exists (CC-BY, credited) |
| Fob chirp, lock clunk                                                                        |                                         |
| Indicator tick                                                                               | Only for the player's own car, inside   |
| Horn by kind                                                                                 |                                         |
| Tyres on wet road, brakes, handbrake                                                         |                                         |
| Garage door motor                                                                            |                                         |
| Fuel pump click and run                                                                      |                                         |
| Bus kneel hiss, bus door, stop bell                                                          |                                         |
| Car pass-by                                                                                  | `car-pass.mp3` exists                   |

Controls stay silent: the sounds are the car's, in the world.

---

## 10. Humour lines

Twelve words or fewer. New occasions: `car`, `taxi`, `fuel`.

| Occasion | Who          | Line                                              |
| -------- | ------------ | ------------------------------------------------- |
| car      | Boss         | Four cars. Two seats each. One raccoon.           |
| car      | Freeloader   | Can I borrow it? I mean the car. And the fuel.    |
| car      | anyone       | Parked. Mostly in the bay.                        |
| car      | Gym Bro      | I could carry this car. I choose to drive it.     |
| car      | Tech Bro     | It updates itself. Right now. While I drive.      |
| taxi     | driver       | Short cut. It is longer. It is my short cut.      |
| taxi     | driver       | You are going where? Fine. Hold on.               |
| taxi     | anyone       | The taxi is two minutes away. It always says two. |
| fuel     | anyone       | Filled up. My wallet felt it.                     |
| fuel     | Crypto Degen | Fuel prices: finally something that goes up.      |

---

## 11. Data shapes

Content (`packages/content/src/transit/vehicles.ts`, extended):

```ts
export type VehicleKindId =
  | /* existing 14 */ 'bicycle'
  | 'scooter'
  | 'motorcycle'
  | 'compact'
  | 'hatchback'
  | 'sedan'
  | 'family'
  | 'suv'
  | 'large-suv'
  | 'pickup'
  | 'van'
  | 'delivery'
  | 'coach'
  | 'flagcar'
  | 'exec-sedan'
  | 'electric'
  | 'convertible'
  | 'classic'
  | 'sports-suv'
  | 'coupe'
  | 'supercar'
  | 'moving-truck'
  | 'city-bus'
  | 'shuttle'
  | 'police-car'
  | 'police-van'
  | 'ambulance'
  | 'fire-engine'
  | 'bin-lorry'
  | 'buggy'
  | 'golf-cart';

// Added to VehicleKind:
//   model: { near: string; far: string } | null   // GLB paths; null keeps the box body
//   doors: 'swing' | 'scissor' | 'none'
//   seats: number
//   energy: 'fuel' | 'electric' | 'none'
//   rangeKm: number
//   premiumColours: readonly string[]
//   serviceMark: 'care' | 'civic' | 'fire' | 'flag' | null

export type VehicleKeep = 'home-kerb' | 'driveway' | 'garage' | 'car-park' | 'street';

export const FUEL = {
  pricePerLitreMinor: coins(2),
  chargeAtHomeKwhPerSimHour: 7,
  wallBoxMinor: coins(900),
  recoveryMinor: coins(80),
  carParkWeeklyMinor: coins(60),
  autoLockSeconds: 6,
} as const;
```

Sim (`packages/sim/src/transit/`):

- `owning.ts`: `OwnedVehicle` gains `keptAt: VehicleKeep`, `spot` (for
  `street`), `energyPct`, `mud`; `moveKeep(garage, id, keep, spot)`.
- `driving.ts`: `stepDrive` gains `lights`, `indicator`, wet and snow grip
  from `WeatherNow`; energy use per metre.
- `fuel.ts` (new): `quoteFill(vehicle, kind, litres)`, `fill(...)` returning
  the charge.
- `ride.ts`: unchanged; a requested taxi is a `RideState` whose `waiting`
  phase is the taxi's real drive to the kerb.

Protocol, each zod-validated:

| Intent                                 | Payload                                   | Server decides                                         |
| -------------------------------------- | ----------------------------------------- | ------------------------------------------------------ |
| `vehicle.buy` (exists as `buyVehicle`) | vehicleId, colour, keep, loan?            | Price, affordability, keep capacity                    |
| `vehicle.enter` / `vehicle.exit`       | ownedId                                   | Must be within reach, unlocked, the player's           |
| `vehicle.drive`                        | throttle, steer, brake, lights, indicator | Inputs only; positions predicted locally and corrected |
| `vehicle.park`                         | —                                         | Speed low, the spot valid; records the keep            |
| `vehicle.lock`                         | ownedId                                   |                                                        |
| `vehicle.fill`                         | ownedId, litres                           | Price, at a pump                                       |
| `taxi.request`                         | destinationId                             | Quote, the taxi, its route                             |

---

## 12. Who builds what

| Lane  | Work                                                                                                                                                                                                                                                                                                                                            |
| ----- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **1** | Sourcing and importing every model with the checklist in §4.3; the four hero cars; kinds and prices; driving with lights, indicators, grip and energy; keeps; fuel station loop; taxis by app; buses driven between Lane 14's stops (routes, stops and timetable are Lane 14's, `TRAIN.md`); service vehicles on duty; per-district traffic mix |
| **3** | Fob, open door, step in and sit, belt, hands on the wheel, get out; rear-door taxi entry; bus boarding and holding a rail; the in-car camera that never clips the roof                                                                                                                                                                          |
| **2** | Garages with doors, driveways, car parks with bays and a barrier, the fuel station, the forecourt layout at the Short Lease                                                                                                                                                                                                                     |
| **4** | The Garage screen, the Cab card, the fuel receipt, the loan screen, the "Get in", "Park" and fob chips on the right edge                                                                                                                                                                                                                        |
| **5** | Wet and snowy roads, headlights at dusk on the light rig                                                                                                                                                                                                                                                                                        |
| **6** | Tests below; that no vehicle intent can move a car the player does not own                                                                                                                                                                                                                                                                      |

**Order inside Lane 1:** swap the 12 existing kinds to real models first
(the biggest visible win, nothing else changes), then lights and indicators,
then keeps and garages, then the taxi app, then fuel, then the hero cars and
service vehicles.

---

## 13. Acceptance tests

Screenshots at the four sizes into `docs/screens/vehicles/`: the forecourt,
a street with traffic, The Crest's garage, the driving view, a taxi arriving.

**Vitest:**

1. Every kind has a model (or `null` with a reason), a far model, seats, an
   energy type, and is under the triangle budget (read from the GLB).
2. No two kinds share a model file (no recolour-as-a-new-car).
3. `buyVehicle` twice with one request id charges once; with too little
   charges nothing; the keep must have room.
4. Parking records the keep; it survives a save and load.
5. Fuel: filling charges exactly litres times price; an empty car stops.
6. A taxi's fare is taken once on getting in, and equals the quote.
7. Wet roads lengthen the stopping distance by the tuned share.
8. Naming guard green: no real car maker, model or badge anywhere.

**Playwright:**

9. At the Short Lease, test drive and buy a compact; the Jar falls by the
   price once even with a double tap; it is waiting at the driveway.
10. Walk up, unlock (indicators flash), open the door, sit, start, drive
    round the block with indicators and lights, park, get out, lock.
11. The Crest's garage door opens and a car drives out.
12. Request a taxi on the phone: it drives through traffic to the kerb;
    get in; arrive; the Jar fell by exactly the quote.
13. A street at 17:00 shows at least six different kinds of vehicle and a
    bus.
14. Console clean; CPU frame time measured driving through Market Row at
    the evening rush.
