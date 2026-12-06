# 07 — The travel system

**Design only. Gate 1 completes and is approved first.**

The founder's rule: _"This should be an actual gameplay journey."_ So the test
applied to every stage below is: **what does the player physically do, and
what can go wrong?** A stage that is only a confirmation button is cut or
merged. A stage that is a form is redesigned until it is a place.

Target length for a complete journey, first time: **12 to 18 minutes**.
Thereafter, with a "quick travel" option unlocked by having done the full
journey once on that route: **3 to 5 minutes**, still passing through
immigration, because that is where the destination's character lands.

---

## 1. The fifteen stages

| #   | Stage               | Where the player stands        | What they do                                                  | What can go wrong                |
| --- | ------------------- | ------------------------------ | ------------------------------------------------------------- | -------------------------------- |
| 1   | Invitation          | the flat                       | Read a letter that arrived; accept, decline or hold           | It expires                       |
| 2   | Documents           | the visa centre                | The documentation loop (`08`)                                 | Refusal, delay, missing paper    |
| 3   | Search              | the flat, on the in-game phone | Compare flights on price, time and cabin                      | The cheap one is at 05:00        |
| 4   | Booking             | the phone                      | Choose a cabin, pay, choose baggage                           | Not enough coins                 |
| 5   | Packing             | the bedroom                    | Choose what goes in the bag, by weight                        | Over the allowance               |
| 6   | To the airport      | the city                       | Get there by the city's own transport                         | Traffic; missing the train       |
| 7   | Check-in            | the terminal                   | Find the desk or the kiosk, drop the bag                      | Bag overweight; queue            |
| 8   | Security            | the terminal                   | Put things in trays; some items are refused                   | Losing an item                   |
| 9   | Airside             | the terminal                   | Shops, food, seating, the board, the gate walk                | Losing track of time             |
| 10  | Boarding            | the gate                       | Queue by group, scan, walk the jetway                         | Last call; being left            |
| 11  | In flight           | the cabin                      | Seat, service, sleep, a neighbour, a window                   | Turbulence; a crying kit         |
| 12  | Arrival             | the arrival hall               | Follow the signs; the destination's light and sound land here | —                                |
| 13  | Immigration         | the desk                       | Present the document; answer questions (`08`)                 | Secondary questions; refusal     |
| 14  | Baggage and customs | the hall                       | Find the belt, collect the bag, the red/green choice          | Bag delayed or lost; declaration |
| 15  | Ground transport    | the forecourt                  | Choose a way into the city by the pack's own modes            | Overcharged; long wait           |

Stage 12 is where the money is. **The first thirty seconds in the arrival
hall is the entire payoff of the journey**, and every budget decision should
favour it: the destination's light, its colour palette, its sound, its
signage style, its raccoons' clothing, all at once, after a corridor that was
deliberately neutral. If that moment does not land, the other fourteen stages
were a loading screen with extra steps.

---

## 2. The journey as a loop, not a line

Stages 1 to 5 happen at home over several sim days and can be interrupted.
Stages 6 to 15 are a continuous run, typically 10 to 14 minutes.

```
                   ┌──────────── expires ──────────┐
 at home ─→ invited ─→ documents ─→ searching ─→ booked ─→ to-airport
                           │ refused ↑ reapply        │ cancel (refund rules)
                           └──────────┘               ↓
 arrived ←─ ground ←─ baggage ←─ immigration ←─ arrival ←─ in-flight
                                      │ refused                  ↑
                                      └──→ return flight ────────┘
```

Every transition is a server decision. The client's job is to show the place
and collect the intent.

---

## 3. Cabins

Four, as the brief specifies.

| Cabin    | Price × | Seat              | Baggage                 | Boarding     | What you get in gameplay                                                       |
| -------- | ------- | ----------------- | ----------------------- | ------------ | ------------------------------------------------------------------------------ |
| Economy  | 1.0     | upright, 3-across | 1 bag, low allowance    | last group   | Shortest sleep, noisiest neighbour, highest chance of a middle seat            |
| Premium  | 1.8     | wider, 2-across   | 1 bag, higher allowance | mid group    | A better rest; a small lounge pass chance                                      |
| Business | 3.5     | reclining pod     | 2 bags                  | second group | Full rest: arrive with energy near full; lounge access; fast-track at security |
| First    | 7.0     | suite             | 3 bags                  | first        | Arrive fully rested with a mood bonus; a cabin cosmetic; a story beat          |

**The cabin must change the simulation, not just the mesh.** The hook is
`needs`: a long flight drains energy and mood, and the cabin determines how
much. Arriving in Tokyo exhausted because you flew economy to save 400 coins
is the kind of trade-off this game is about. It also makes Business a real
purchase rather than a cosmetic, which matters for `10-ECONOMY`.

Fairness rule: **a cabin never buys progression that cannot be earned**. It
buys comfort and time. A player who always flies economy loses nothing but
some hours of sim rest.

---

## 4. Airlines, schedules and prices

### Carriers

Invented, per pack, with a studio-designed livery and a two-letter code that
is **checked against the real IATA code list and rejected if it collides**.
Three to five carriers per open country. Each has a personality that is a
mechanic: one is cheap and late, one is expensive and punctual, one has
generous baggage, one has the best food, one flies at inconvenient hours.
That turns the search screen into a real choice.

No real airline is named, drawn, coloured after, or alluded to. This is a
legal line as much as a creative one.

### Schedules, generated not stored

```ts
// packages/world/src/flights.ts  (proposal)
export function schedulesFor(route: RouteDef, simDay: number): readonly FlightOption[] {
  const rng = createRng(seedFromString(`${route.id}:${simDay}`));
  // route.frequencyPerDay and route.carriers come from the two packs involved
  // departure minutes, carrier, cabin availability and base price all roll here
}
```

Deterministic from the seeded RNG already in `packages/sim`, so the server and
every client agree on today's timetable without a flights table, and any
future date generates for free. A route exists if both packs declare the other
as reachable; distance is computed from the two `mapPin` values and sets the
flight's sim duration.

### Price

```
price = basePerDistance × distance
      × cabinMultiplier
      × carrierMultiplier
      × demandMultiplier(daysUntilDeparture)   // 1.0 at 14+ days, up to 2.2 at 0
      × seasonMultiplier(destination calendar) // festivals and holidays cost more
      × routeIndex(origin.priceIndex, destination.priceIndex)
```

Booking early is cheaper. Flying into a festival is dearer. Both are
researched behaviours and both are good for the game: they give the calendar
section of a pack real teeth.

### Refunds, rebooking, delays, missed flights

| Event                              | Rule                                                                                                                                                                                                                            |
| ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Cancel, > 24 sim hours before      | Full refund if the fare was refundable; 50 % if not                                                                                                                                                                             |
| Cancel, < 24 sim hours             | 25 %, or free with the "flexible" add-on bought at booking                                                                                                                                                                      |
| Delay                              | A `delayMinutes` roll per flight, weighted by carrier. Short delays are flavour; a long one can make the player miss an event they were invited to, which is a real consequence                                                 |
| Carrier cancellation               | The carrier rebooks you free onto the next flight and gives a voucher. Never leaves a player stranded                                                                                                                           |
| **Missed flight** (player's fault) | The ticket is lost. The player is at the airport with a choice: buy a walk-up fare at a penalty, wait for a standby seat, or go home and rebook. **Never a soft-lock and never a total loss** — standby always eventually works |

The missed flight is the most important failure state in the system and it is
designed to be survivable. A player who loses a day and some coins has a
story. A player who loses an invitation and a hundred coins with no way back
deletes the game.

---

## 5. Baggage

One manifest per journey.

```ts
export interface BaggageManifest {
  readonly cabinBag: readonly { itemId: string; qty: number; weightKg: number }[];
  readonly holdBag: readonly { itemId: string; qty: number; weightKg: number }[];
  readonly allowanceKg: number; // from the cabin and the carrier
}
```

- **Packing (stage 5)** is a small inventory puzzle in the bedroom: a bag with
  a weight bar, items with weights, and a decision about what to leave.
- **Some items cannot fly.** Liquids over a size go in the hold; a few items
  are refused at security and must be abandoned or posted home. The refused
  list is per-pack, so what is awkward to carry differs by destination — and
  it is **fiction**, derived from gameplay need, not from a real security
  regulation. The pack's refused list may not reproduce a real one.
- **Delayed bags.** A roll per flight. A delayed bag arrives at the player's
  destination home one to two sim days later. The clothes and items in it are
  genuinely unavailable in the meantime, which is a real and funny consequence
  that costs almost nothing to build.
- **Lost bags do not exist.** Delayed, yes. Permanently destroying a player's
  possessions through a random roll is not a good time.
- **Items left at home stay at home**, intact, and are there on return. This
  is part of the home-progression guarantee in `09`.

---

## 6. The airport as a place

A terminal is a `venue` room with a shared, country-configurable layout.

```ts
export interface AirportFlow {
  readonly scale: 'small' | 'medium' | 'large' | 'hub';
  readonly departureSteps: readonly DepartureStep[];
  readonly arrivalSteps: readonly ArrivalStep[];
  readonly retailSlots: number;
  readonly kitRef: string; // the mesh kit from the pack
  readonly signageMotif: string;
  readonly queueStyle: 'orderly' | 'dense' | 'rope-maze';
}
```

A small airport has three steps and one shop; a hub has seven steps, a train
between concourses and twelve retail slots. The pack configures it. **The code
knows about terminals, never about a country's airport.**

### Airside retail

Not decoration. Four reasons for it to exist:

1. **A coin sink with a reason.** Things you buy before a flight.
2. **The last chance.** Forgot a charger, a coat, a gift? Buy it here at a
   markup. Players will learn to pack better, which is the loop working.
3. **Duty-free as a souvenir pipeline.** Items bought airside carry a
   `packOrigin`, which feeds the souvenir case (`14`, idea 2) and _omiyage_
   (`06 §11`).
4. **Somewhere to be while the city downloads.** `01 §4.12` makes the flight
   the loading screen; the terminal is the warm-up.

### Rewards

A simple, honest frequent-flyer scheme. One point per distance unit flown,
multiplied by cabin. Points buy: a seat upgrade, a lounge pass, extra baggage,
priority boarding, a free rebooking. Points **never** buy progression, rank or
anything another player competes for — see `10 §6`. Status tiers are cosmetic
plus convenience.

---

## 7. The flight itself

A `transit` room: one cabin, up to sixty seats, the players on that flight
plus ambient raccoons.

- **Compressed time.** A sim-hours flight becomes two to four real minutes.
  This is the default and it is what makes the system playable on a commute.
- **"Slow travel", opt-in.** A setting that lets the flight run closer to
  real time with the player free to do other things in the app, collecting a
  small rested bonus. Some players will love this, and it costs a flag.
- **Things to do in the cabin.** Sleep (restores energy by cabin class), eat
  the meal, look out of the window at a stylised map of where you are, talk to
  the raccoon next to you — who may be another player on the same route, which
  is one of the best accidental-social moments in the design — and watch the
  destination's price index and weather on the seat-back.
- **Turbulence** is a brief, harmless event with a good animation.
- **Group travel.** Friends who book the same flight are seated together, as a
  hard rule, and the cabin room is where a group trip actually starts.

---

## 8. Ground transport

The arrival forecourt presents the destination pack's own `transport.modes`
filtered to those that serve an airport. In Lagos that is a ride-hail, a bus,
or a chancy informal option; in London a train, a bus or a taxi; in Tokyo a
rail link with an IC card the player may not have yet.

**Not having the local payment method is a designed first-five-minutes
problem.** Tapping a Tokyo gate with no IC card, or having no cash for a Lagos
fare, sends the player to a machine or a kiosk and teaches the destination's
money in thirty seconds of play rather than a tutorial.

---

## 9. Intents and server authority

New client intents, every one zod-validated on the server exactly as
`HouseRoom` validates `move` today:

| Intent                | Payload                 | Server decides                                      |
| --------------------- | ----------------------- | --------------------------------------------------- |
| `travel.search`       | route, date             | Returns the generated schedule                      |
| `travel.book`         | flightId, cabin, extras | Price, affordability, seat, booking id              |
| `travel.cancel`       | bookingId               | Refund amount by the rules above                    |
| `travel.pack`         | manifest                | Weight, legality, what is refused                   |
| `travel.checkIn`      | bookingId               | Bag drop, boarding group, overweight fee            |
| `travel.board`        | bookingId               | Whether the gate is still open                      |
| `travel.advanceStage` | —                       | The next stage, only if the current one is complete |

The client **never** sends "I have arrived". It sends "I walked through the
gate" and the server decides what that means.

---

## 10. What this costs

Honest estimates, for `15-GATE-PLAN.md`.

| Piece                                        | Engineering   | Art           |
| -------------------------------------------- | ------------- | ------------- |
| Travel state machine, server-side, persisted | 2 weeks       | —             |
| Search, booking, refunds, rewards            | 2 weeks       | 1 week UI     |
| Airport venue, configurable flow, queues     | 3 weeks       | 3 weeks kit   |
| Packing and baggage                          | 1 week        | 3 days        |
| Cabin room, four classes, in-flight activity | 2 weeks       | 2 weeks       |
| Ground transport                             | 1 week        | 1 week        |
| Arrival moment: lighting, sound, reveal      | 1 week        | 2 weeks       |
| **Total**                                    | **≈12 weeks** | **≈10 weeks** |

The airport kit is reused by every country; only the signage motif, the
palette and the crowd clothing change. That is the whole argument of the pack
system, and travel is where it pays off most.
