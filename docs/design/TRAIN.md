# Trains, buses and the ferry: the Tailway

Owner: **Lane 14, rail and transit** (from 14 December late night; trains, buses as a
network and the ferry moved here from Lanes 1 and 12). Contracts with **Lane 15**
(the map reads this network), **Lane 1** (the airport and flights), **Lane 12** (bus
vehicles in traffic), **Lane 17** (people waiting for transport), **Lane 16** (station
sound), **Lane 2** (where stations stand in the layout), **Lane 10** (the station
building shells), **Lane 5** (screens on design system v2).

The founder's words: `docs/refs/chat-prompts/2026-12-14-next-gen-research-links-more-agents.md`
§9 and §10, and `2026-12-14-frontend-transformation-camera-world-map.md` §7 ("Train
stations") and §9 ("Transport network and connections"). His two images:
`docs/refs/benchmark/2026-12-14-next-gen/ref-airport-terminal-monorail-viaduct.jpg`
and `ref-airport-tower-terminal-rail-carpark.jpg`.

> "A train station should contain more than a building and a destination button."
> "Do not offer a train when the destination has no suitable rail connection."
> "Do not display fake travel prices or pretend that a journey happened."

---

## 1. What it is, in one paragraph

Riverside gets one connected public network, **the Tailway**: two metro lines, an
elevated automated train on a viaduct to the airport (**the Glide**), an intercity
train to Saltmere (**the Saltmere Express**), five bus routes from a **bus station**
beside the main rail station, and two ferries from a pier on the waterfront. Every
line has stations that stand in a district, a timetable on the sim clock and fares
paid from the Jar. A journey is walked: in at the entrance, a ticket from a machine,
through the gates, down to the platform, onto a train whose doors open, a seat, the
ride with the city in the window, the announcement, the doors, the platform and the
street at the other end. The map (Lane 15) plans journeys from the same data, so it
never offers a train where no rail runs.

## 2. What exists, and what this replaces

| Existing                                                                          | Status                                                                                                                               |
| --------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| `content/transit/routes.ts`, `sim/transit/timetable.ts`: **the Loop**, Market Row | Kept as the Row's own bus. It stays a ring of seven kerbs; the network treats it as bus route `L` and plans across it.               |
| `content/transit/fares.ts`, `sim/transit/fare.ts`: the Flag (taxi) and the Loop   | Kept. Taxis stay Lane 12's. The Tailway's fares are a separate table (`content/rail/fares.ts`).                                      |
| `content/city/travel.ts`, `packages/world/src/travel.ts`: `train` and `bus` kinds | Generic modes priced by distance. **Superseded for rail, bus and ferry** by the network planner; Lane 15 swaps the call (§11).       |
| `sim/travel/journey.ts`: a journey priced and timed before a coin moves           | Kept. A Tailway journey is a `JourneyPlan` whose `minutes` and `coins` come from the planner.                                        |
| `docs/design/VEHICLES.md` §7 buses; `AIRPORT.md` "shuttle" and "train"            | Buses as a network and the airport rail link move here. Bus vehicles, their models and their driving in traffic stay Lane 12's.      |
| Lane 1's people-in-a-place (`content/city/people.ts`, `world/people/`)            | Used for every station's waiting people, queues at the machines and staff, once merged. Until then the station seats its own people. |

## 3. Why go

- **The airport**: the Glide is the cheap, reliable way to a flight (12 coins, against a
  cab of 40 or more), and the airport is where the founder's viaduct image lives.
- **Work and night out**: the Copper Line reaches Lampside's clubs and Hillcrest's big
  houses, the Moss Line the river, the Green and the harbour; the night bus brings
  everybody home.
- **A trip**: the Saltmere Express is the alternative to flying to the coast city
  (slower, cheaper, a window seat), and the Saltmere ferry is slower and cheaper again.
- **A place to be**: a station is a place with people in it. Waiting is a scene: the
  board, the seats, a coffee kiosk, a busker at the gate line, the wind of a train
  arriving.

## 4. The network

Coordinates are **city metres** with Market Row's origin at (0, 0), x east, z south,
the same frame as `content/city/places.ts`. Lampside (380, -260), The Green
(-420, 300) and Saltmere (5200, -1800) are already placed there. **The other
districts' positions below are Lane 14's proposal; Lane 2 owns the layout.** When Lane
2 moves a district, the station's coordinates move with it in one table
(`content/rail/network.ts`, `TAILWAY_STOPS`), and a test checks every station sits
inside its district.

### 4.1 Stations and stops

| Id                 | Name                | District (proposed centre)         | Served by                                   | Kind                                      |
| ------------------ | ------------------- | ---------------------------------- | ------------------------------------------- | ----------------------------------------- |
| `central`          | Riverside Central   | Ring Road seam, (180, 0)           | Copper, Moss, Glide, Express, buses 1 4 7 N | Hub: glass hall, 6 platforms, bus station |
| `tower-quay`       | Tower Quay          | Tower Quay (440, 40)               | Moss, Glide, bus 1 7, river ferry steps     | Elevated, two levels                      |
| `lampside`         | Lampside            | Lampside (380, -260)               | Copper, bus 1 N                             | Cut-and-cover, street hall                |
| `hillcrest`        | Hillcrest           | Hillcrest (60, -440)               | Copper, bus 1 4                             | Surface, stone and glass                  |
| `larkhill`         | Larkhill            | Larkhill (-360, -160)              | Copper (terminus), bus 1 N                  | Surface, timber canopy                    |
| `old-lanes`        | Old Lanes           | Old Lanes (-60, 330)               | Moss, bus 1, river ferry landing            | Older brick hall, kept at full detail     |
| `the-green`        | The Green           | The Green (-420, 300)              | Moss (terminus), bus 1, river ferry         | Park station, timber and glass            |
| `harbour`          | Harbour             | Waterfront (380, 420)              | Moss (terminus), Express, bus 1, ferries    | Waterfront interchange with the pier      |
| `airport-parkway`  | Airport Parkway     | Airport district, car parks        | Glide, bus 7                                | Elevated, beside the multi-storey         |
| `airport-terminal` | Airport Terminal    | Airport district, terminal kerb    | Glide (terminus), bus 7                     | Elevated, bridge into departures          |
| `saltmere`         | Saltmere Central    | Saltmere (5200, -1800), listed     | Express (terminus)                          | The other city's station, listed          |
| `villa-gate`       | Villa Gate          | Villa estate gate, bus only        | bus 4 (terminus)                            | Bus stop with shelter                     |
| `central-bus`      | Central Bus Station | Beside Riverside Central (200, 60) | buses 1 4 7 N                               | Bus terminal: 8 bays, a hall              |

Plus the seven kerbs of the Loop in Market Row (`content/transit/routes.ts`).

### 4.2 Lines

| Id            | Name             | Kind                                 | Stations, in order                                                                                  | Service             | Headway (sim min) | Speed                |
| ------------- | ---------------- | ------------------------------------ | --------------------------------------------------------------------------------------------------- | ------------------- | ----------------- | -------------------- |
| `copper`      | Copper Line      | Metro, 4 cars, surface and cut       | Larkhill, Hillcrest, Lampside, Riverside Central                                                    | 05:30 to 00:30      | 20                | 55 kph               |
| `moss`        | Moss Line        | Metro, 4 cars, surface and viaduct   | The Green, Old Lanes, Riverside Central, Tower Quay, Harbour                                        | 05:30 to 00:30      | 20                | 55 kph               |
| `glide`       | the Glide        | Automated, 3 cars, beam on a viaduct | Riverside Central, Tower Quay, Airport Parkway, Airport Terminal                                    | 04:30 to 01:00      | 20                | 70 kph               |
| `express`     | Saltmere Express | Intercity, 6 cars, two classes       | Riverside Central, Harbour, Saltmere Central                                                        | 06:00 to 22:00      | 120               | 140 kph on the coast |
| `bus-1`       | 1 Ring Road      | Bus, orbital                         | Central Bus Station, Tower Quay, Lampside, Hillcrest, Larkhill, The Green, Old Lanes, Harbour, back | 05:00 to 00:00      | 15                | 26 kph               |
| `bus-4`       | 4 The Hills      | Bus                                  | Central Bus Station, Hillcrest, Villa Gate                                                          | 06:00 to 23:00      | 20                | 28 kph               |
| `bus-7`       | 7 Airport        | Bus, luggage racks                   | Central Bus Station, Tower Quay, Airport Parkway, Airport Terminal                                  | 04:00 to 01:00      | 30                | 40 kph               |
| `bus-n`       | N Night bus      | Bus, night only                      | Lampside, Central Bus Station, Block Gate (Market Row), Larkhill                                    | 23:00 to 05:00      | 30                | 30 kph               |
| `ferry-river` | River Ferry      | River boat, 60 seats                 | Harbour Pier, Tower Quay Steps, Old Lanes Landing, The Green Landing                                | 07:00 to 22:00      | 30                | 18 kph               |
| `ferry-coast` | Saltmere Ferry   | Coastal ferry, decks and a café      | Harbour Pier, Saltmere Pier                                                                         | 08:00, 13:00, 18:00 | fixed             | 150 min crossing     |

Every line runs **both ways** (the ring bus and the Loop run one way, as rings do). A
line's first and last times are departures from its first stop; the reverse direction
starts its own day at the other end at the same times.

**Why headways are 15 to 30 sim minutes, not 3.** The sim clock runs 40 times real time
(`CLOCK.secondsPerSimHour` 90: a sim minute is 1.5 real seconds). A train every 20 sim
minutes is a train every **30 real seconds** to the player on the platform: frequent.
A train every 3 sim minutes would be one every 4.5 real seconds, and the platform could
never show one arriving, opening its doors and leaving before the next. The rule is a
test (§6.3): on every platform, the headway in real seconds is at least the platform's
show cycle.

### 4.3 Geometry

Each line has a **track**: a polyline in city metres from the first stop to the last,
passing through every stop, with bend points where the line curves (`TailwayLine.path`).
A stop's position on the track is its distance along it. A vehicle's position is a
distance along the track, which the client turns into a point and a heading. The Glide's
and the viaducts' heights are part of the track (`y`), so the beam and piers follow the
same data the train runs on.

## 5. Station architecture

The first station, **Riverside Central**, is the standard every other station is built
to. The founder's references: the wave roof and glass of the terminal image, the white
and slate monorail on a concrete beam, the yellow platform edges and the long canopy of
the airport-rail image. Our own architecture (BUILD-FLOW ruling 1): flat or gently
curved roofs with thin dark edges, timber-look soffits, charcoal stone base, black
mullions, real glass with a visible inside.

### 5.1 Riverside Central (built first)

- **Hall**: a tall glass hall 64 m long, 26 m deep, 14 m to the crown, under a curved
  metal roof that oversails the glass as a **canopy** on the street side, with
  timber-look slats under it and white steel columns. Glass curtain walls with black
  mullions at 3 m bays and a transom at 4.5 m. Charcoal stone plinth. **Name in metal
  letters** on the canopy fascia: RIVERSIDE CENTRAL.
- **Forecourt**: large stone slabs with joints, a dropped kerb and tactile paving at the
  crossing, bollards, planters with young trees, benches, bins in threes, a cycle rack,
  lamp columns, a signage pillar (lit, pictograms and numerals), a taxi rank on the
  kerb, the bus station canopy to one side.
- **Entrances**: three pairs of glass sliding doors under the canopy, each with a mat,
  a step-free threshold and a lit sign over it (pictogram of a train, "Entrance").
- **Concourse**: pale stone floor, the **ticket machines** (a row of four: screen, card
  pad, ticket slot, a light that shows which is free), the **ticket office** (two
  windows with staff), the **main departure board** (black, white and amber dot-matrix:
  time, destination, platform, status, calling points scrolling) and a second arrivals
  board, a **clock** on a column, **seating** (rows of metal benches with arm rests),
  a coffee kiosk with a queue, bins, a help point, signage hanging from the roof with
  pictograms and platform numbers, CCTV domes, a lost-property door.
- **Gate line**: eight ticket barriers (paddles that open on a valid ticket, a wide
  gate for luggage and wheelchairs, a staff member by it).
- **Platforms**: platforms 1 and 2 (Copper), 3 and 4 (Moss) at street level, under a
  long canopy; platforms 5 and 6 (the Glide) on the upper deck; platforms 7 and 8
  (Express) beside them. Each platform: concrete surface with a **yellow tactile edge
  strip** and a **white safety line** 0.8 m in, the platform number on signs at both
  ends and hanging midway, a platform departure screen, benches and a shelter,
  lamp columns, bins, a help point, a mirror at the end for the driver, the stop
  marker where the cab stops.
- **Track**: two rails on sleepers on ballast, with a drain channel, buffer stops at the
  terminus faces; the Glide runs on a single concrete beam with a power rail.
- **People** (Lane 1's system, Lane 17 for the street): passengers sitting on the
  benches (seats first), some standing on phones by the board, a queue at the machines
  and at the kiosk, staff at the gate line and the office window, a cleaner on a loop,
  passengers walking from the gates to the platforms when a train is due, getting off
  and walking out when one arrives. Density capped by Lane 1's spacing.

### 5.2 Every other station (one kit, four sizes)

| Size          | Example                                             | Hall                                                               | Platforms                  |
| ------------- | --------------------------------------------------- | ------------------------------------------------------------------ | -------------------------- |
| Hub           | Riverside Central                                   | Tall glass hall and canopy, two levels                             | 8                          |
| Interchange   | Tower Quay, Harbour                                 | Elevated glass box over the street, lifts and stairs               | 2 to 4 (+ pier at Harbour) |
| Local         | Hillcrest, Larkhill, Old Lanes, The Green, Lampside | A street hall the size of a shop, a canopy                         | 2, side platforms          |
| Elevated halt | Airport Parkway, Airport Terminal                   | Glass box on the viaduct, a bridge to the car park or the terminal | 2 on the beam              |

Bus stops: a **shelter** (glass, a bench, a lit timetable panel showing the real next
buses, the route numbers, a bin), the kerb marked with a bus bay and the word BUS. The
**bus station**: a canopy over eight bays with numbers, a small hall with a board,
seats and a ticket machine. The **pier**: a covered waiting area, a ticket booth, a
gangway that lowers to the boat, bollards and ropes, lifebuoys, a timetable board.

## 6. Timetable on the sim clock

### 6.1 How times are made

- A line's trips leave its first stop every `headway` sim minutes from `first` to
  `last`, each direction separately. Trips are numbered from the first of the day.
- Running time between two stops is the track length between them at the line's
  speed with an acceleration allowance (`accelMinutes`), rounded up to a tenth of a
  minute; a segment can override it (`runMinutes`) where the city map is compressed
  (the Express to Saltmere, the ferry to Saltmere).
- Dwell at an intermediate stop is the line's `dwellMinutes` (1 for metro, 2 for the
  Express, 0.5 for buses, 3 for the ferry).
- Everything is a pure function of the line data and a sim minute. No randomness is
  needed for a timetable; **delays**, when they come, are seeded from the sim day and
  the trip number with `packages/sim/src/core/rng.ts`, never from the wall clock.

### 6.2 Where every vehicle is

`tailwayVehiclesOn(line, minute)` returns every trip in service at that minute: its direction,
the distance along the track, whether it is standing at a stop (and which), and whether
its doors are open. Motion between stops eases in and out (accelerate, cruise, brake),
so the same function drives a train seen from a bridge and a dot on Lane 15's map.

### 6.3 What the platform shows

A platform the player is standing on is shown in **real seconds**, because that is what
the player watches: the train comes in (`approach`), stops at the marker, the doors open,
people get off and on (`board`), a warning tone, the doors close, it leaves (`depart`).
That is the **show cycle**. It is anchored to the timetable: the doors close exactly at
the scheduled departure minute, and everything else is counted back and forward from it
in real seconds turned into sim minutes (`RAIL_REAL_SECONDS_PER_SIM_MINUTE`, 1.5). At the
end of a line the anchor is the arrival plus the time to get everyone off.

The cycle is tuned **per mode** in `content/rail/show.ts` `PLATFORM_SHOW` (ruled 14
December, `DECISIONS.md`): the first draft's 32 seconds did not fit a 20-minute headway
(30 real seconds).

| Mode      | Approach | Doors open | Board | Doors close | Depart | Cycle  | Held doors, at most |
| --------- | -------- | ---------- | ----- | ----------- | ------ | ------ | ------------------- |
| Metro     | 6        | 1.5        | 10    | 2           | 6      | 25.5 s | 3 s                 |
| The Glide | 6        | 1.5        | 10    | 2           | 6      | 25.5 s | 3 s                 |
| Express   | 8        | 2          | 12    | 2.4         | 8      | 32.4 s | 6 s                 |
| Bus       | 5        | 1          | 8     | 1.5         | 4      | 19.5 s | 2 s                 |
| Ferry     | 12       | 3          | 15    | 3           | 9      | 42 s   | 3 s                 |

**On every platform the cycle plus the held doors is at most the headway** in real
seconds, so a train is never shown while the one before it is still there. A test reads
every line.

The board and the train agree because they read the same function: the row the board
marks **Boarding** is the trip whose doors are open on that platform.

A player in the doorway holds the doors on their own screen (up to the mode's held-doors
time), as real doors do; the train then leaves and the timetable is unchanged.

### 6.4 The boards

`tailwayDeparturesAt(stop, minute, count)` gives the next departures from a stop, both
directions and every line, in time order: time, line, destination (the terminus),
platform, minutes to go, calling points, and a status — **On time**, **Boarding**,
**Departed** (shown for one more minute), **Last train** on the final departure, and
nothing at all after the last one (the board then says when the first one is).

## 7. Tickets and fares, through the Jar

All money is whole coins in minor units, and a fare is quoted, shown, agreed and only
then taken: the Jar's `debit`, a line in the Trail, the ticket in Papers. Nothing is
announced until the debit has succeeded.

### 7.1 Fares

| Ticket                            | Price (coins) | Valid for                                                                                                                                      |
| --------------------------------- | ------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| Metro single, one zone            | 5             | Copper and Moss inside zone 1, 120 sim minutes                                                                                                 |
| Metro single, two zones           | 7             | Copper and Moss across zones 1 and 2, 120 sim minutes                                                                                          |
| The Glide, to or from the airport | 12            | The Glide plus one metro connection, 150 sim minutes                                                                                           |
| Bus, any route                    | 4             | Any number of buses for 60 sim minutes (one tap)                                                                                               |
| Night bus                         | 6             | As a bus ticket, 23:00 to 05:00                                                                                                                |
| The Loop (Market Row)             | 6 (unchanged) | One ride, as today                                                                                                                             |
| River Ferry                       | 5             | One crossing to any landing                                                                                                                    |
| Saltmere Express, Standard        | 48            | One journey, seat reserved                                                                                                                     |
| Saltmere Express, First           | 85            | One journey, a wider seat and a hot drink                                                                                                      |
| Saltmere Ferry                    | 30            | One crossing                                                                                                                                   |
| **Day cap**                       | 16            | Once metro, Glide, bus and River Ferry fares in one sim day reach 16, the rest of that day is free. Shown on the receipt as "Day cap reached". |

Zones: **zone 1** is Riverside Central, Tower Quay, Lampside, Old Lanes and Harbour;
**zone 2** is Larkhill, Hillcrest and The Green; the airport stations are the Glide's
own fare. The Express and the Saltmere Ferry are outside the cap.

### 7.2 Buying

- **At a machine** (rail, ferry): choose a destination from the list (nearest first,
  the same order as Lane 15's discovery), see the price, the route, the platform and the
  next departure, **Buy**; the Jar is debited; the ticket prints (a real animation,
  a sound) and appears in Papers with its code, its from and to, and its expiry.
- **At the office window**: the same, with a person; the only place to buy First on
  the Express and to ask for a refund.
- **On the bus**: tap Papers on the reader by the driver; the bus fare is debited at
  that moment. A rider without enough in the Jar is told so and stays at the stop.
- **In the map** (Lane 15): a planned journey can be bought before leaving home; the
  ticket is the same object, and the gates accept it.

### 7.3 Checks

- The gates open for a valid ticket for this station (from or to it, unexpired) and
  close behind; a refusal says why in one line ("This ticket is for Lampside.").
- There is **no fare evasion mechanic** and no fine: the gates simply do not open.
- A refund before the first gate is full, at the office only; after, none.

## 8. The journey, with nothing skipped

The rail journey from the flat to the airport, as the player plays it. Every step is a
scene, not a card; the steps a player has done before can be watched at a quicker pace
(Lane 8's cinematic travel) but are never replaced by a teleport.

1. **Choose.** In the map (Lane 15), the airport is selected, "Go here", confirm. The
   options come from `planJourneys` (§11): Walk (too far, offered with its honest time),
   Taxi (Lane 12), **Train** (walk 4 min, Glide 6 min from Central, 12 coins), Bus 7.
   The train is recommended.
2. **Walk to the station.** The route line leads out of Number 14, along the Row, over
   the Ring Road crossing to the forecourt.
3. **Enter.** Through the sliding doors; the hall's sound comes up (Lane 16); the board
   is in view.
4. **Ticket.** At a free machine: the destination is pre-filled if planned, the price is
   shown, **Buy** debits the Jar; the ticket prints; Papers shows it. (Or the planned
   ticket is already in Papers, and this step is skipped by the player's own choice.)
5. **Board.** The main board shows the train to Airport Terminal, its platform and its
   time; the platform number is on the HUD chip.
6. **Gates.** Tap Papers on the reader; the paddles open; through.
7. **Platform.** Up the stairs or the lift to the upper deck; people waiting on the
   benches and by the edge (behind the white line).
8. **The train arrives.** It runs in along the platform and stops at the marker; the
   doors open with their sound and light; people get off and walk to the stairs.
9. **Get on.** Walk in. Inside: seats in bays and along the sides, grab poles, lit
   ceiling, a line diagram over the doors with the next stop lit, a screen. Sit down
   (the seat's rest anchor and Lane 3's sit) or stand and hold a pole.
10. **Doors close.** The warning tone, the doors close, the train leaves.
11. **The ride.** The camera inside the car; the city passes in the windows (the
    viaduct, Tower Quay's towers, the river); the line diagram moves on; at Tower Quay
    and Airport Parkway the doors open and people get on and off. The sim clock spends
    exactly the timetable's minutes (this is how the existing ride works:
    `content/transit/fares.ts` `RIDE_PLAYBACK`).
12. **Arrival announcement.** "Airport Terminal. This train ends here. Departures on
    the upper level." as a subtitle chip (Lane 5) and a voice-free chime (Lane 16).
13. **Get off.** Doors open, stand, walk out onto the platform.
14. **Out.** Gates (the ticket opens them; it is kept in Papers as used), the bridge into
    the terminal's departures level, and Lane 1's flight flow starts at check-in.

A bus journey: walk to the stop; the shelter's panel shows the real next buses; the
bus pulls in and kneels (Lane 12's vehicle), doors open; tap Papers by the driver (the
fare is debited); sit or stand; the stop bell; the next-stop screen; get off at the
stop. A ferry journey: the pier booth sells the ticket; wait under the cover; the boat
comes alongside, ropes on, the gangway lowers; board; sit inside or stand on the deck;
the horn; the crossing; the gangway at the other end.

### 8.1 Missed, late and closed

- Missed a train: the next one is on the board; the ticket is still valid.
- After the last train: the board says when the first one is, the planner stops
  offering the line, and the night bus is offered where it runs.
- The Glide is closed 01:00 to 04:30; the airport bus covers 04:00 to 01:00; a taxi
  always runs (Lane 12).

## 9. Sounds (Lane 16 makes them)

Hall: a high, soft reverb of footsteps and voices, rolling cases, the kiosk's machine.
Board: a soft flap of rows changing. Machine: button presses (silent: controls make no
sound), the ticket printing (a world event, so it may sound). Gates: the paddles. Train:
wheels on rail, the approach whine, brakes, the door chime and slide, the warning tone,
the motor as it leaves. Inside: the hum, the rail joints, the next-stop chime. The
Glide: an electric whirr and no wheel noise. Bus: the kneel hiss, the doors, the stop
bell. Ferry: the engine, water, the horn, gulls, ropes.

## 10. Humour lines (twelve words or fewer)

- Board: "Copper Line: on time. We were surprised too."
- Machine idle: "Touch the screen. It is clean. Probably."
- Gate refusal: "This ticket is for Lampside. You are, sadly, here."
- Announcement: "Please mind the gap. It has been minding you."
- Night bus: "N to Larkhill. Shoes optional. Dignity also."
- Express First: "First class. The seat is wider. So is the bill."
- Ferry: "The Saltmere Ferry. Lifejackets under the seats. Snacks above them."

Never a joke about a fare amount: the amount is always plain.

## 11. Data shapes and contracts

### 11.1 Content (`packages/content/src/rail/`)

```ts
export type TailwayMode = 'metro' | 'glide' | 'intercity' | 'bus' | 'ferry';
export type TailwayStopKind = 'station' | 'bus-stop' | 'bus-station' | 'pier';
export interface CityPoint {
  readonly x: number;
  readonly z: number;
}

export interface TailwayStop {
  readonly id: string;
  readonly name: string; // on the signs and the board
  readonly kind: TailwayStopKind;
  readonly district: string; // district id, for Lane 15's grouping
  readonly at: CityPoint; // the entrance, in city metres
  readonly zone: 1 | 2 | 'airport' | 'coast';
  readonly status: 'open' | 'listed'; // listed: drawn dimmed, never planned through
  readonly line: string; // twelve words or fewer
}

export interface TailwayLine {
  readonly id: string;
  readonly name: string;
  readonly mode: TailwayMode;
  readonly colour: string; // signage and map stripe, never a UI surface
  readonly stops: readonly string[]; // in order
  readonly path: readonly { readonly x: number; readonly z: number; readonly y?: number }[];
  readonly ring: boolean;
  readonly service: { readonly first: number; readonly last: number }; // sim minute of day
  readonly headwayMinutes: number;
  readonly speedKph: number;
  readonly accelMinutes: number;
  readonly dwellMinutes: number;
  readonly runMinutes?: Readonly<Record<string, number>>; // 'from>to' overrides
  readonly platforms: Readonly<Record<string, readonly [string, string]>>; // stop -> [outbound, inbound]
  readonly fare: TailwayFareId;
  readonly cars: number;
}
```

Fares (`TAILWAY_FARES`), the show cycle (`PLATFORM_SHOW`), the planner tuning
(`JOURNEY_TUNING`: walking speed from `content/city/travel.ts`, the most a player is
asked to walk to a stop, the transfer allowance, the margin by which a ride must beat
walking to be offered) and the copy (`RAIL_COPY`) are all in the same folder.

### 11.2 Sim (`packages/sim/src/transit/network/`, pure)

Built 14 December (item 2). Exports are prefixed `tailway…` (and the board row is
`RailDeparture`) because `sim/transit` already exports `Departure`, `departuresFrom`,
`clockAt` and `minuteOfDay` for the Loop's own screen. Every **minute** below is an
**absolute sim minute**, `day × 1440 + minute of day`, so a trip after midnight is found
from the service day it started on. Every timetable minute is whole.

| Function                                                     | Returns                                                                                       |
| ------------------------------------------------------------ | --------------------------------------------------------------------------------------------- |
| `tailwayTrack(line)`, `tailwayPoseAlong(track, d, reversed)` | The track's points and lengths, where each stop is on it; the point and heading at a distance |
| `tailwayTripsOf(line, direction, serviceDay)`                | Every trip of a service day: its number, the minute it leaves its first stop, `last`          |
| `tailwayCalls(line, direction)`                              | Whole-minute arrive and depart offsets at every stop (the same for every trip)                |
| `tailwayVehiclesOn(line, minute)`                            | Every vehicle in service: distance, point, heading, the stop it stands at, next stop, doors   |
| `tailwayPlatformShow(line, stop, direction, minute)`         | The platform's phase, the trip, the train's offset from its stop mark, doors 0 to 1           |
| `tailwayDeparturesAt(stop, minute, count)`                   | The board: rows (`RailDeparture`) and, for a line that has finished, when it resumes          |
| `tailwayFareForRides(rides, { cls, spentTodayMinor })`       | The tickets a journey needs, gross, cap relief, the fare, whether the cap was reached         |
| `quoteTailwayTicket(fromStop, toStop, minute, options)`      | A ticket quote in minor units, or the refusal                                                 |
| `buyTailwayTicket(wallet, quote, rng, clock)`                | The debited wallet, the ticket and the Jar's line, or the refusal; uses the Jar's `debit`     |
| `tailwayGateCheck(ticket, stop, minute)`                     | Open, or why not                                                                              |
| `planJourneys(from, to, minute, { spentTodayMinor, cls })`   | **Lane 15's call**: the journey options (below)                                               |

The Loop's own screen (`sim/transit/timetable.ts`) now reads the same whole-minute rule
(`tailwaySchedule`), and a test holds that its departures equal line `loop` on the boards.

```ts
export type JourneyLeg =
  | {
      readonly kind: 'walk';
      readonly from: CityPoint;
      readonly to: CityPoint;
      readonly metres: number;
      readonly minutes: number;
    }
  | {
      readonly kind: 'ride';
      readonly lineId: string;
      readonly mode: TailwayMode;
      readonly fromStop: string;
      readonly toStop: string;
      readonly departs: number;
      readonly arrives: number;
      readonly stops: number;
      readonly platform: string | null;
      readonly direction: 0 | 1;
    };

export interface JourneyOption {
  readonly mode: 'walk' | 'metro' | 'glide' | 'intercity' | 'bus' | 'ferry'; // the main mode
  readonly legs: readonly JourneyLeg[];
  readonly departs: number; // sim minute the player sets off
  readonly arrives: number;
  readonly minutes: number;
  readonly fareMinor: number; // what the Jar will lose, cap applied
  readonly transfers: number;
  readonly recommended: boolean;
}
```

### 11.3 Contract with Lane 15 (the map)

- **Lane 15 never offers a public-transport option the planner did not return.** It
  calls `planJourneys(playerPoint, destinationPoint, absoluteSimMinute, { spentTodayMinor })`
  with city metres (`import { planJourneys } from '@roomate/sim'`), and shows what comes
  back. The list always holds a walk; the recommended option comes first (walking when
  the walk is 12 minutes or less, otherwise the earliest arrival), then the rest by
  arrival. Each option's `departs` is when to set off so the first ride is caught, never
  before the minute asked; `minutes` is `arrives − departs`; `fareMinor` is what the Jar
  will lose with today's spend and the day cap applied. A ride option is returned only
  if it arrives at least `JOURNEY_TUNING.beatWalkByMinutes` before walking would, from
  stops within `maxAccessMetres` of each end, waiting at most `maxWaitMinutes`, with at
  most `maxRides` rides; listed stations (Saltmere) are never planned. It shows: each option's time, fare, transfers,
  first departure and legs. A rail option exists only when the destination is within
  the walking reach of a station on a line that connects, and the ride beats walking by
  the tuned margin. A flight comes from Lane 1, a taxi and the player's own vehicle from
  Lane 12; walking is always returned here too.
- Stations, stops and piers are destinations in Lane 15's registry
  (`content/destinations.ts`, Lane 15's): Lane 14 supplies them from `TAILWAY_STOPS`
  (id, name, district, point, kind, lines) and Lane 15 lists them; the map draws the
  lines from `TAILWAY_LINES[].path` and colour.
- The JourneyOption becomes `sim/travel/journey.ts`'s `JourneyPlan` with `minutes` and
  `coins` from the option, so the clock and the purse cannot disagree with the map.
- "Near a station, surface useful connections": `tailwayDeparturesAt(nearestStop, minute)` (nearest from `tailwayStopsNear(point)`).

### 11.4 Contract with Lane 1 (airport and flights)

- The Glide's terminus `airport-terminal` stands at the departures level of
  Riverside International; its bridge lands inside Lane 1's terminal at a door Lane 1
  names (`AIRPORT_RAIL_DOOR`, to be added in `content/flight/terminal.ts`). Arriving
  passengers reach the Glide from arrivals by the lifts.
- Bus 7 stops at the terminal forecourt's shuttle bay Lane 1 already planned
  (`AIRPORT.md` §8 "a shuttle bus bay and timetable"): the panel there reads
  `tailwayDeparturesAt('airport-terminal', …)` filtered to `bus-7`.
- A flight booking leaves a reminder that reads the planner: "Leave by 07:40 for the
  Glide."
- Saltmere and Whitepine are flight destinations; Saltmere is also the Express's. The
  planner offers the Express to Saltmere only from a station; Lane 1 offers the flight.

### 11.5 Contract with Lane 12 (vehicles)

Lane 12 owns the **bus model**, its doors, the kneel, and buses driving in traffic. Lane
14 owns **where and when** a bus is: route, stop order, timetable, and the stop it is at.
The hand-off is `tailwayVehiclesOn(bus1Line, minute)`: Lane 12 drives the bus between stops on
its road lanes and stands it at the stop when the timetable says. Until Lane 12's bus
model lands, the Tailway draws a placeholder bus of the right size at stops only.

### 11.5b Contract with Lane 17 (people waiting for transport)

`TAILWAY_STOP_WAITS` (`content/rail/waits.ts`, pure data): for every bus stop placed in
the world, the `stopId`, a waiting point `x`, `z` on the pavement a metre back from the
kerb (district metres; Market Row's are city metres), the `facing` towards the road
(radians, 0 faces +z) and a `capacity` (`STOP_WAIT_TUNING`). Lane 17 queues people
from that point along the kerb, a pace apart, and may time arrivals with
`tailwayDeparturesAt(stopId, minute)`. Today it lists the Loop's seven kerbs; the other
bus stops join as Lane 2 places them.

### 11.5c Contract with Lane 37 (the seafront station and its level crossing, Cloud D)

Lane 37 builds the seafront station and a level crossing as a new place on this
network. It does not edit Lane 14's files; it sends adoption patches that Lane 14
applies. The pure exports it builds on, all in `@roomate/sim` and `@roomate/content`,
minutes absolute (day × 1440 + minute of day):

| Need                     | Export                                                 | Returns                                                                                                                            |
| ------------------------ | ------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------- |
| Timetable at the station | `tailwayCallsAt(stopId, from, to)`                     | Every call in the window: line, direction, day, trip, `arrives`, `departs`, `origin`, `terminus`, in time order                    |
| Its board                | `tailwayDeparturesAt(stopId, minute, count)`           | The departure board's rows and the "resumes at" list (§6.4)                                                                        |
| Its platforms            | `tailwayPlatformShow(line, stopId, direction, minute)` | Arrive, doors, board, close at the departure minute, leave (§6.3)                                                                  |
| Trains passing           | `tailwayVehiclesOn(line, minute)`                      | Every vehicle: distance, point, heading, doors (§6.2)                                                                              |
| The crossing's place     | `tailwayTrackDistanceAt(line, point)`                  | Distance along the track, and how far off it the point is                                                                          |
| Barrier timing           | `tailwayCrossingWindows(line, distance, from, to)`     | Merged down/up windows: down `CROSSING_TUNING.warnMinutes` before a train's front arrives, up `clearMinutes` after its tail clears |
| Barrier now              | `tailwayCrossingAt(line, distance, minute)`            | `down`, and the minute it next changes                                                                                             |
| Registration check       | `tailwayNetworkProblems(stops, lines, districts)`      | Every problem as a sentence; empty when the patch is right                                                                         |

**How a new station joins (the adoption patch):**

1. Add a `TailwayStop` to `TAILWAY_STOPS` (`content/rail/network.ts`): id, name, kind
   `station`, district, the entrance in city metres, zone, status and its line.
2. If its district is new, add a `TAILWAY_DISTRICTS` row (centre and radius from Lane 2's
   layout, and `place` once the district is a place in `SEED_PLACES`).
3. Put its id in the serving line's `stops`, in order, and a `via(id)` point in that
   line's `path` (with `y` for a viaduct), and give it `platforms`.
4. Run `tailwayNetworkProblems`: it must return nothing. The boards, fares, planner and
   the map registry (`tailwayNavStops`) then pick the station up with no other change;
   it is drawn dimmed (listed) on the map until its district has a place.

### 11.6 Server (Lane 14 with the server lane)

Intents, each zod-validated, decided on the server from the player's position and the
sim clock, never from a price or a time sent by the client:

| Intent        | Payload               | Server decides                                                |
| ------------- | --------------------- | ------------------------------------------------------------- |
| `rail.quote`  | from, to, class?      | Price from the fare table and today's spend                   |
| `rail.buy`    | from, to, class?      | Must be at a machine, office or in the map; debit; the ticket |
| `rail.gate`   | ticket code, stop     | Must be at the gate line of that stop; open or refuse         |
| `rail.board`  | line, stop, direction | Must be on that platform with the doors open                  |
| `rail.alight` | —                     | Only at a stop the train is standing at                       |
| `bus.tap`     | route, stop           | Bus at the stop, doors open; debit the bus fare               |

## 12. Who builds what

| Lane   | Work                                                                                                                                                                                                                                                                                                                               |
| ------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **14** | The network data and sim; Riverside Central complete (hall, canopy, forecourt, concourse, machines, boards, gates, platforms, track, trains with interiors, people); the Glide's viaduct to the airport; every other station on the kit; bus stops, shelters, the bus station; the pier and the two ferries; the ride; the intents |
| **15** | The map: stations and lines drawn, the planner's options shown, the route line, buying from the map                                                                                                                                                                                                                                |
| **1**  | The airport's rail door and bus bay; the people-in-a-place system Lane 14 uses at stations                                                                                                                                                                                                                                         |
| **12** | Bus models and buses in traffic, using Lane 14's timetable                                                                                                                                                                                                                                                                         |
| **2**  | Placing the stations in the city layout; roads and crossings to their entrances                                                                                                                                                                                                                                                    |
| **10** | Station shells that match the building kit where a station shares a block                                                                                                                                                                                                                                                          |
| **3**  | Sit in a train seat, hold a pole standing, tap a card, step over the gap; the camera inside a narrow car                                                                                                                                                                                                                           |
| **5**  | The machine and office screens on design system v2; the platform chip; the announcement subtitle chip                                                                                                                                                                                                                              |
| **16** | Every sound in §9                                                                                                                                                                                                                                                                                                                  |
| **17** | People walking to stations, waiting at stops, getting on buses                                                                                                                                                                                                                                                                     |

## 13. Acceptance tests

1. Every line's stops exist, every stop on a line lies on its track within 2 m, and
   every station sits in its district.
2. On every platform, the headway in real seconds is at least the show cycle.
3. The same minute gives the same vehicles, boards and plans on every run.
4. A train's doors are open only while it stands at a stop, and the board marks that
   trip Boarding at that minute.
5. After the last departure the board shows no departures and the first train's time;
   the planner offers no rail.
6. The planner offers no train when the destination is beyond walking reach of every
   station, and no ride option that is slower than walking by the tuned margin.
7. A ticket is issued only after the Jar's debit succeeds; a refusal changes nothing.
8. The day cap: the fare that crosses 16 is charged only up to 16; after that, zero.
9. A gate opens only for an unexpired ticket from or to that station.
10. In the browser: at Riverside Central at 08:00 a train arrives, opens its doors,
    stands, closes and leaves, and the main board's top row reads the same train;
    shots at 844x390, 780x360, 1180x820 and 1440x900, by day and night, in
    `docs/screens/rail/`, beside the two reference images.
