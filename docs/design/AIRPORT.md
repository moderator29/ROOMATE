# Airports and flights: the whole journey

**Lane 7 design, 14 December 2026. Built by Lane 1 (place, people, aircraft,
flow, sim, server), Lane 4 (the Away travel app, boarding pass, notifications),
Lane 3 (luggage and seat animations, the airport camera indoors), Lane 5
(destination weather, the hide-HUD rule in the cabin), Lane 8 (the
"let them go" cinematic version).**

> "road to airports cab it would enter and take its the application for ticket
> no visa it's a world so no restrictions for now to any countries make the
> landing experiences inside plan experience many plans in the airport the
> looks of the airports looking modern high quality" (founder, 14 December)

> "anything airport, hospital etc build it all first ... in airport should
> build the airport the flow as the characters entering inside and sitting"
> (founder, 14 December, the reset)

> "The player should not simply click a button and instantly appear in
> another country. The journey can be faster than real life, but it should
> still feel like a journey." (the directive he sent, §8)

---

## 1. What it is, in one paragraph

A flight is a trip the player books on the phone, takes a cab to, walks
through and sits in. **Riverside International** is a modern glass terminal at
the edge of the home city with a drop-off kerb, a check-in hall, security, an
airside of shops and gates full of seated travellers, and an apron with
several aircraft on it, one of them always moving. The player checks in, drops
a bag that they watch go down the belt, puts their things in a tray, waits at
the gate, walks the boarding bridge, finds their seat, feels the take-off,
spends two or three minutes in a cabin where they can eat, sleep and look out
of the window, lands, walks out into a different place's light and sound, and
picks their own bag off a belt. No visa, no immigration desk, no form: the
world is open. The whole first trip takes about ten real minutes, and every
later trip can be shortened or watched rather than played.

---

## 2. What it changes in the repository

- **No visas, no immigration.** `docs/global/07-TRAVEL-SYSTEM.md` and
  `docs/global/08-EMBASSY-AND-IMMIGRATION.md` designed fifteen stages with a
  documents loop and an immigration desk. His chat of 14 December says no visa
  and no restrictions (`docs/DECISIONS.md`, "A world, not a country"). Stages
  2 and 13 are cut. The rest of `07` stays the reference: its missed-flight
  rule, its delayed-bag rule and its "the first thirty seconds of arrival is
  the payoff" rule are all kept below.
- **The travel document stops gating flights.** `packages/content/src/profile/documents.ts`
  has `travel-document` (1400 Coins) as the only paper that unlocks
  `board-a-flight`. That is a visa by another name. Proposed change for Lane 1:
  `board-a-flight` moves onto the free `resident-card`, and `travel-document`
  becomes the **Flyer card** (same fee, renamed): optional, it unlocks online
  check-in and the fast-track security lane. A paper is still a key, just not
  a wall. The coordinator records this in `DECISIONS.md`.
- **The cab already exists.** `packages/content/src/city/travel.ts`
  (`TRAVEL_MODES`, `cab`) and `packages/content/src/transit/fares.ts`
  (`HAIL_FARE`, the Flag) price the ride to the airport. `packages/sim/src/travel/journey.ts`
  runs it. Nothing new is invented for the ground legs.
- **Regions.** The founder's world has three climates (`DECISIONS.md`): the
  temperate home city, a warm coastal city with a beach, a snowy region.
  `places.ts` already has **Riverside** (home) and **Saltmere**
  (`SECOND_CITY`), which becomes the warm coast. The snowy region is new:
  **Whitepine**, in a second country, **the Northlands**. Riverside to Saltmere
  is a domestic flight; Riverside to Whitepine is international. Lane 5's
  `WEATHER.md` owns what the weather does there; this file only lands you in it.

---

## 3. Why go

1. **Somewhere different.** The beach is in Saltmere; snow is in Whitepine.
   You cannot get to either on foot.
2. **The trip itself.** A modern airport is a place people like being in:
   the board, the shops, the window over the apron, the people. The founder
   asked for it as a destination in its own right.
3. **Story.** Chapters of story mode (Lane 8) start and end at arrivals.
4. **Together.** Friends who book the same flight sit together. A cabin of
   players is the best accidental social room in the game.
5. **Hotels** (Lane 1, `HOTELS.md`) are where you sleep when you land.

---

## 4. The airports

Three at launch, one kit. Each is a `building` with a `venue` in the place
tree, with its concourses as floors (`docs/world/SCHEMA.md` §9 already allows
this without new schema).

| Airport                     | Where                             | Size and style                                                                                                            | Gates                                                       | What makes it itself                                                                   |
| --------------------------- | --------------------------------- | ------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| **Riverside International** | The edge of the home city         | Large, modern: a long glass hall under a wave roof, pale stone floor, timber ceiling slats, white steel columns, planters | 6: 1 to 3 domestic, 4 to 6 international, one with a lounge | The full kit, both sections, the VIP lounge, travelators, the apron with four aircraft |
| **Saltmere Coast**          | Behind the dunes of the warm city | Small regional, open and bright: white walls, ceiling fans turning, louvred windows, palms in pots, one belt              | 2, walk-out across the apron to stairs                      | Warm light, sea wind sound, a café terrace, the beach shuttle at the kerb              |
| **Whitepine**               | A valley in the Northlands        | Small alpine: dark timber, big windows on snowy peaks, a fireplace in the waiting area, boot mats                         | 2, boarding bridges                                         | Snow on the apron, a de-icing truck spraying the plane, coats on everyone              |

**Scale.** The raccoon is 1.1 m times 0.88. Riverside's terminal is about 70 m
by 32 m and two levels (departures above, arrivals below), much smaller than a
real one, and it must still feel big: high ceiling, long sightlines, glass,
repetition of seats and columns. The camera indoors uses Lane 3's elevated and
overhead-cutaway modes so a tall hall does not hide the raccoon.

**Performance.** Each airport is its own streamed area, loaded during the cab
ride (the cab ride is the loading screen, which is why it is told in story
beats). Seats, columns, lights, trays, trolleys and boards are instanced. Each
aircraft has a near model (boarding) and a far model (the apron) and is under
the triangle budget Lane 1 sets for vehicles. Lane 1 measures draw calls and
CPU frame time on entering the hall, the gate and the cabin, and records them.

---

## 5. Who is there

Raccoons in the approved style, staff uniforms as wearables on sockets. Names
one word, global.

| Who                   | Where                                     | Count at Riverside               | What they do                                                       |
| --------------------- | ----------------------------------------- | -------------------------------- | ------------------------------------------------------------------ |
| Kerb marshal          | Drop-off lane                             | 1                                | Waves cars on, blows a whistle at a car that stays                 |
| Check-in agents       | Airline desks                             | 4 (two per carrier open)         | Greet, scan, weigh, tag, print                                     |
| Bag-drop agent        | Self bag drop                             | 1                                | Helps with the kiosk                                               |
| Info desk             | Middle of the hall                        | 1, **Ada**                       | Answers "where is", hands out a map                                |
| Security officers     | Security                                  | 4                                | Scan passes, call the next tray, run the arch, check a bag by hand |
| Shop and café staff   | Airside                                   | 6                                | Serve, restock, wipe tables                                        |
| Gate agents           | Each active gate                          | 2                                | Announce, scan, close the gate                                     |
| Lounge host           | Lounge                                    | 1, **Sol**                       | Checks the pass, offers a drink                                    |
| Cleaners              | Everywhere                                | 2, with trolleys                 | Sweep, empty bins, mop a spill                                     |
| Pilots and cabin crew | Walking airside in a line with crew cases | 1 crew of 5 every 20 sim minutes | Walk to a gate, board first                                        |
| Cabin crew on board   | The aircraft                              | 3                                | Safety demo, trolley, the seatbelt check                           |
| Ground crew           | Apron                                     | 6                                | Marshaller with wands, tug driver, bag loaders, fuel, catering     |
| Belt attendant        | Reclaim                                   | 1                                | Lifts a stuck case, puts lost-looking bags in a row                |
| Greeters              | Arrivals hall                             | 4                                | Hold name boards, one holds flowers, one has a balloon             |
| Taxi rank attendant   | Arrivals kerb                             | 1                                | Points to the next cab                                             |
| Passengers            | Everywhere                                | 30 to 60 depending on the hour   | See below                                                          |

**Passengers.** The founder's ask, "the characters entering inside and
sitting", is the test of this whole file. Passengers are crowd agents with a
trip of their own: they arrive by cab or shuttle, walk in pulling a case,
queue at a desk, go through security, shop, **sit at their gate** (gate seats
at least half full from forty sim minutes before a departure), stand when
their group is called, queue at the gate, walk the bridge and are gone. Arriving
passengers come the other way and wait at the belt. Kinds: business traveller
on a laptop, family with a child (a young version at 0.72) and a stroller,
couple with matching cases, a backpacker asleep across three seats, a
grandparent with a cane, someone running late, someone on a phone call at the
window, a child with a face on the glass watching a plane, a group of friends
in holiday hats. Crowd caps per spot from Lane 3: no clumps at a desk, a
proper queue shape between the belt barriers.

---

## 6. Carriers, aircraft, routes and prices

**Carriers** (invented, no real livery, no real logo):

| Carrier        | Character                                             | Livery                                                    | In the cabin                                                     |
| -------------- | ----------------------------------------------------- | --------------------------------------------------------- | ---------------------------------------------------------------- |
| **Bandit Air** | The main carrier; the mask on the tail is a raccoon's | Deep purple, a gold stripe, a white mask mark on the tail | A meal on longer flights, free water                             |
| **Hopscotch**  | Budget, cheerful, a bit much                          | Cream with coral dots                                     | Everything costs extra, even the water (humour, priced honestly) |
| **Lumen**      | Small and smart, flies to the snow                    | Navy with a pale blue line                                | Hot drink and a blanket                                          |

**Aircraft** (generic shapes, no real model name):

| Type                            | Seats | Layout                         | Flies                                         |
| ------------------------------- | ----- | ------------------------------ | --------------------------------------------- |
| Hopper, twin propeller regional | 48    | 2-2                            | Saltmere, Whitepine short hops                |
| Jet, single aisle               | 150   | 3-3, front 4 rows 2-2 Comfort  | Riverside to Saltmere, Riverside to Whitepine |
| Long jet, twin aisle            | 260   | 2-4-2, Business 2-2-2 lie-flat | Reserved for the first long route Lane 1 adds |

At Riverside the apron always has **four aircraft**: one at a bridge being
loaded, one at a bridge boarding (the player's when they fly), one pushing back
or taxiing, and one on the far stand being refuelled. A take-off happens in the
distance every few real minutes, with the sound arriving a moment late.

**Routes** (`packages/content/src/flight/routes.ts`):

| Route                  | Carriers              | Sim duration | Departures a sim day | Economy             | Comfort | Business |
| ---------------------- | --------------------- | ------------ | -------------------- | ------------------- | ------- | -------- |
| Riverside to Saltmere  | Bandit Air, Hopscotch | 1 h 10       | 4                    | 160 (Hopscotch 110) | 260     | —        |
| Riverside to Whitepine | Bandit Air, Lumen     | 2 h 20       | 3                    | 280                 | 420     | 760      |
| Saltmere to Whitepine  | Lumen                 | 2 h 50       | 1                    | 320                 | 480     | —        |

All prices are whole Coins written with `coins()`, both directions. Rent is
1200 a week and a good shift 210 to 260, so a cheap trip is about a day of
work and a business seat about three. The price formula from `07 §2` is
simplified: **base fare × cabin × a demand factor** (booking on the day is
+30%, a day ahead +10%, two or more days ahead the base). Basis points, so it
stays integer arithmetic, the way `FARE_BANDS` does.

**Extras:** a hold bag 30 (Hopscotch 45; Bandit Air Comfort and Business
include one), choosing a seat 10 (free in Business), the lounge 60 (free in
Business), the Flyer card's fast track free. A walk-up fare at the airport is
the day's fare +25%.

**Flight time in real time.** A sim hour is 90 real seconds. The cabin is
compressed: any flight is **about two to four real minutes** in the seat
(1 h 10 is a little under 2 minutes, 2 h 50 about 4), and the sim clock jumps to the arrival time
on landing so the destination's hour is right. This is said plainly on the
booking screen: "About 2 minutes in the air."

---

## 7. The flow, step by step

The founder's eighteen steps (directive §8) are all here, split until each
one is something the player sees and does. The sim phase is in brackets. Real
seconds are the first-time budget.

### At home: booking (about 60 s)

1. **Open Away.** The travel app on the phone (Lane 4). Its home screen is
   three destination cards, each a picture of the place in its weather
   (Saltmere: sun and sea; Whitepine: snow), the flight time, and "from" the
   cheapest fare. No "visa required" anywhere.
2. **Choose a destination.** Tap Saltmere.
3. **Choose a day.** Today, tomorrow, the day after, with the fare for each
   (the demand factor visible: today is dearer).
4. **See the flights.** A list: departure and arrival times, carrier mark,
   aircraft type, cabins with prices. The 05:40 one is cheapest and says so.
5. **Choose a flight and a cabin.**
6. **Choose a seat** (optional, 10): a seat map, window seats marked with a
   small window icon, a friend's booked seat marked with their portrait.
   Skipping it means the seat is given at check-in.
7. **Bags.** Cabin bag included. Add a hold bag or not. A short line says
   what a hold bag is for: "Coats for Whitepine. Or a lot of shoes."
8. **Pay.** The total, exact, every line itemised, through the real wallet.
   The confirmation appears only after the transaction succeeds.
9. **Booking confirmed.** A six-character booking code, the ticket in
   **Papers** (and the wallet's list), and reminders added: check-in opens
   (three sim hours before), leave for the airport (the app works out when
   from the cab time), boarding. [`booked`]
10. **Pack (optional, about 20 s).** At the wardrobe, "Pack" shows the bag:
    choose outfits to take (they are then worn at the destination; the rest
    stay home intact). "Pack for me" picks for the destination's weather. If
    the player skips it, the bag holds what they are wearing plus one change.

### To the airport (about 60 s, or watched)

11. **Leave on time.** The reminder: "Leave now for your flight."
12. **Call a cab.** Away has a "Cab to the airport" button, which hails a Flag
    (`HAIL_FARE`) to the kerb outside. The wait is the honest countdown. The
    raccoon walks down pulling the case (Lane 3), the driver lifts it into the
    boot (a real animation), the raccoon gets in.
    Alternatives: the airport shuttle bus from the Row (Lane 1, `TRAIN.md`
    and `VEHICLES.md`) at a flat fare, or the player's own car to the car park.
13. **The ride.** Story beats as `packages/content/src/travel/beats.ts` does:
    "Out of the Row.", "The ring road.", "Planes overhead.", "Departures." The
    airport streams in behind it. [`to-airport`]
14. **Drop-off.** The cab pulls into the departures lane under the canopy.
    Fare paid from the wallet. The driver lifts the case out. The kerb marshal
    whistles at a car that is not moving.

### Landside: check-in (about 90 s)

15. **The doors.** The glass front, **RIVERSIDE INTERNATIONAL** in letters
    over the doors, automatic sliding doors that open as the raccoon walks
    up (sensor, sound, the air curtain hum). Inside: the hall, the light, the
    big departures board. [`landside`]
16. **The board.** The departures board shows every flight of the next few
    hours with flight number, destination, time, desk numbers and status
    (On time, Check-in, Boarding, Delayed, Gate closed). The player's flight
    is highlighted with a gold edge. A floating chip names the desk.
17. **A trolley (optional).** Trolley bays by the doors; the raccoon can take
    one and push it (Lane 3, push).
18. **Desk or kiosk.** Two ways, both real:
    - **The desk.** Join the queue between the belt barriers (it snakes; NPCs
      ahead move up). At the desk the agent greets, asks for the booking and
      resident card (the raccoon hands it over), places the case on the scale
      (it reads in kg on a small display: 17.4), prints a **bag tag** and
      loops it on the handle, and the case **slides away on the belt** behind
      the desk and disappears through the rubber flaps. The agent hands over
      the **boarding pass** with seat, gate, boarding group and time.
    - **The kiosk** (cabin bag only, or with self bag drop): tap the booking
      code on the kiosk screen, choose a seat if not chosen, the pass prints;
      then the self bag drop belt for a hold bag.
      Overweight bag (over 23 kg): a fee of 20, or take something out (it goes to
      the cabin bag). [`checked-in`]
19. **The boarding pass.** It lands in Papers and on the lock screen of the
    phone with a code to scan. Gate number shows on the HUD chip.

### Security (about 60 s)

20. **The pass gates.** Glass gates that open when the pass is scanned (a
    green light, a soft beep). Flyer card holders take the fast-track lane.
21. **The trays.** At the tray table: take a grey tray, put the phone, the
    belt, the hat or glasses (whatever wearables the raccoon has on sockets)
    and the cabin bag into trays, push them into the X-ray tunnel. The trays
    roll on rollers; the screen beside the officer shows the outline of the
    bag in false colour.
22. **The arch.** The officer waves the raccoon through the walk-through arch.
    Most times: green, through. One trip in six (seeded): it beeps, a second
    officer runs a wand over the raccoon and smiles, "Belt buckle." Nothing
    bad ever happens here.
23. **A bag check (sometimes).** One trip in eight, the cabin bag goes to a
    side table; the officer opens it and takes out something funny the
    player owns (the flat's frying pan, a whole jar of honey, three
    remote controls) and asks to bin it, or the player can say "Post it home"
    for 10. Fiction, from the game's own items, never a real rule list.
24. **Get dressed.** The recombine bench: wearables go back on, the phone
    back in the paw. [`security` then `airside`]

### Airside: waiting (as long as the player likes)

25. **The airside hall.** Shops, cafés, seating rows, the big window on the
    apron, travelators to the gates, a second departures board. The flight's
    gate shows on the board with "Go to gate" at forty sim minutes before.
26. **Things to do.** Every one real, every price in Coins, through the
    wallet:
    - **Wanderwell** (the airside shop): travel essentials (neck pillow,
      sunglasses, sun cream for Saltmere, a scarf and gloves for Whitepine:
      wearables), gifts, sweets. Items bought here are marked with the
      airport and land in inventory.
    - **The Gazette kiosk**: books, snacks, drinks, a charger.
    - **Café**: coffee and a pastry at a table by the glass; hunger and
      energy move.
    - **A restaurant** on a mezzanine with a view.
    - **Charging columns**: plug in, the phone's battery icon fills.
    - **The window**: stand or sit and watch aircraft: a free activity that
      restores sanity slightly.
    - **The lounge** (Gate 5): Sol at the desk checks the pass; armchairs,
      a buffet, a shower, quiet zone, runway view.
    - **Toilets**, a water refill tap, a kids' play area, a quiet room.
27. **Announcements.** A three-note chime and a subtitle chip at the top:
    "Bandit Air flight 214 to Saltmere is now boarding at gate 2." Flights are
    named by the carrier's full name and a number, never by a two-letter code:
    real airline codes are a short list and most are taken, so we use none.
28. **To the gate.** Follow the gate signs (pictogram plane and a number);
    travelators speed the walk; a lift and an escalator to the lower gates.
29. **The gate.** A gate desk with a screen showing the flight and time, two
    agents, rows of seats facing the window, the aircraft right there through
    the glass with the bridge attached and bags going up the belt loader into
    the hold. **Sit down** among the other passengers (Lane 3, sit in a row
    seat). [`at-gate`]

### Boarding (about 45 s)

30. **Boarding by group.** "Group 1 may now board." The player's group is on
    the pass. When it is called, the HUD chip turns gold: "Your group." The
    player stands and joins the queue between the belt barriers.
31. **Scan.** The agent scans the pass: green light, beep, "Enjoy your
    flight." [`boarding`]
32. **The boarding bridge.** A sloped corridor with windows on one side, the
    engine whine louder as the raccoon walks, the floor joint clunk under
    foot at the aircraft door.
33. **The door.** A crew member greets at the door. Turn into the cabin.
34. **Find the seat.** Walk the aisle, row numbers on the bins, NPCs ahead
    stowing bags (one is always in the way). At the row: open the bin, lift
    the cabin bag in, close it with a clunk, sit (Lane 3, slide into a seat),
    fasten the belt (a click).
    Saltmere Coast and Whitepine with the Hopper: walk out across the apron
    behind a painted line and climb the stairs, wind and propeller sound.

### The flight (two to four minutes)

35. **Doors closed.** The crew calls doors to automatic. The seatbelt sign
    lights with its chime.
36. **The safety demo.** A crew member in the aisle with a belt and a mask,
    three lines on the chip; the player can watch or look out of the window.
37. **Pushback and taxi.** The window shows the tug, the terminal sliding
    away, the taxiway lights. The cabin sways gently. [`in-flight`]
38. **Take-off.** The engines spool, the cabin tips back, the runway lines
    blur, a rumble that stops when the wheels lift, the city below getting
    small, then cloud, then sun above cloud. Thirty real seconds, and the
    single best moment in the trip: Lane 1 and Lane 3 give it the most care.
39. **Cruise.** The seatbelt sign goes off with its chime. Now the player may:
    - **Look out**: the window view in close-up, clouds moving, the ground
      changing colour towards the destination (green for Riverside, sea and
      sand for Saltmere, white for Whitepine).
    - **The seat-back screen**: a map with the aircraft's dot moving and the
      minutes left, the destination's weather, and three short films that are
      just titles and a looping picture (humour).
    - **The trolley**: the crew comes down the aisle; Bandit Air offers two
      meals (pasta or chicken, free on Whitepine), Hopscotch sells water.
      Eating fills hunger.
    - **Sleep**: put the seat back, eyes shut, energy rises by the cabin's
      rate. The screen fades and wakes for landing.
    - **The neighbour**: an NPC with one of three conversations, or another
      player on the same flight seated beside a friend, with chat.
    - **The toilet**: walk to the back; "occupied" sign; queue of one.
40. **Turbulence (sometimes).** One flight in four: the seatbelt sign, a
    chime, the cabin shakes for five seconds, a drink wobbles. Harmless.
41. **Descent.** "Cabin crew, prepare for landing." Seat upright, the window
    shows the destination rising: Saltmere's coast and the sea, Whitepine's
    peaks and snow. The sim clock is set to the arrival time.
42. **Landing.** The bump, the reverse-thrust roar, the slowdown. Taxi to the
    gate. The seatbelt sign goes off and every NPC stands at once (humour).

### Arrival (about 60 s)

43. **Off the aircraft.** Take the bag from the bin, walk the aisle, thank the
    crew at the door, walk the bridge (or the stairs into Saltmere's warm wind
    or Whitepine's snow). [`deplaning`]
44. **The arrival moment.** The arrivals corridor at the destination is
    neutral for twenty metres, then opens into the hall in the destination's
    own light, colour and sound: Saltmere's sea-bright windows and ceiling
    fans, Whitepine's fire and snow beyond the glass. `07 §1` says this is
    the payoff of the whole journey and it is: Lane 1 and Lane 5 spend their
    best effort here. A welcome arch with the city name. No passport desk.
45. **Baggage reclaim.** A screen over each belt names the flight. The belt
    starts, cases come out through the flaps, the player's case (in their
    colour, with the tag looped on) appears after a few others, sometimes
    last (humour). The player lifts it off (Lane 3, lift). [`reclaim`]
    Delayed bag (one trip in twenty, seeded, never lost, per `07 §5`): the
    belt stops, the case never comes, the belt attendant takes details, and
    the case is delivered to the hotel or home the next sim day. The clothes
    in it are genuinely unavailable until then.
46. **Arrivals hall.** Greeters with name boards (one board is for the player
    when a story chapter expects them), a café, a car hire desk (Lane 1), a
    shuttle stop, the taxi rank sign.
47. **Out.** The automatic doors, the kerb, the destination's weather on the
    raccoon's fur (Lane 5). Choose: cab to a hotel (Lane 1 `HOTELS.md`),
    shuttle to the beach (Saltmere), or walk. **Arrived.** A short card names
    the place, the local time and the weather. [`arrived`]

The return journey is the same flow in the other direction, from the
destination's airport.

### 7.1 Shorter trips, after the first

The founder wants it to feel like a journey and to be easy to play. Both:

- **Online check-in** (Flyer card holders, or anyone after their first
  flight): check in from Away, choose a seat, the pass is on the phone. At
  the airport, drop the bag at the self drop or go straight to security.
- **Fast track** (Flyer card): a short security lane.
- **"Let them go"** at any step from the cab onwards: the story-mode
  presentation (Lane 8, `docs/design/STORY-MODE.md`). The raccoon does the
  next steps by itself in quick cuts (doors, desk, tray, gate seat, bridge,
  take-off, window, landing, belt) with the airport's own sounds blended, in
  about 40 real seconds, then hands control back at arrivals. Money moves
  exactly as if played; nothing is skipped, it is shown.
- **The flight itself is never shorter than ninety seconds.** Take-off and
  landing always play.

### 7.2 Late, missed and delayed

From `07 §2`, kept and simplified:

| Event              | Rule                                                                                                                                                                  |
| ------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Check-in closes    | 40 sim minutes before departure. After it, the desk offers the next flight at a change fee of 30, or standby (free, a seat is guaranteed on the next flight with one) |
| Gate closes        | 10 sim minutes before. A last call is announced twice, with the player's name in the subtitle. After it, the same choice at the gate desk                             |
| Missed flight      | Never a soft-lock and never a total loss: standby always works, rebooking is always offered, going home is always possible                                            |
| Delay              | A seeded delay per departure, 0 to 40 sim minutes, shown on the board ("Delayed 20:15") and in Away                                                                   |
| Cancel the booking | More than 6 sim hours before: full refund minus 10%. Less: 50%. Refunds are real transactions with their own confirmation                                             |

---

## 8. Every prop

### Landside outside

Approach road with pictogram signs (plane, car park, drop-off, pick-up),
departures canopy over the kerb, painted drop-off bays, kerb bollards,
benches, a trolley bay, bins in threes, a taxi rank shelter with a queue rail,
a shuttle bus bay and timetable, a short-stay car park with a barrier, a
ticket machine and a pay machine, landscaping (trees in planters, lawn, a
water feature), flagless banner posts with the airport mark, lamp posts,
the name in letters over the doors, sliding doors, a revolving door.

### Check-in hall

Departures board (large, two-sided, animated flips), arrivals board, desks in
islands per carrier with carrier marks on back panels, scales, belts with
rubber flaps, queue belt barriers (instanced posts and belts), self-service
kiosks, self bag drop, an oversize bag counter, a wrapping machine, trolleys,
an info desk, a lost-and-found window, seating, toilets, a café with tables,
a pharmacy kiosk, charging columns, planters, a floor map, wayfinding signs
hanging from the ceiling (pictograms and numbers), lifts, an escalator,
cleaning trolleys, bins.

### Security

Pass gates with glass flaps, a fast-track sign, tray tables, grey trays in
stacks, roller tables, the X-ray tunnel and its screen, the walk-through arch,
a hand wand, a side search table, a bin for refused items, a recombine bench,
a "liquids" pictogram poster, officers' podium.

### Airside

Duty-free style shop (Wanderwell) with shelves, a perfume island, a sweets wall,
tills, bags; the Gazette kiosk; a café; a restaurant on a mezzanine; a
souvenir stand; an electronics stand; a kids' play area; a quiet room; toilets
with baby change; a water refill tap; charging columns at the seats;
travelators; moving walkway signs; lifts; escalators; floor-to-ceiling glass;
rows of gate seats (instanced, some with armrests, some with sockets); gate
desks with screens; gate number totems; boarding lane barriers; a second
departures board; the lounge (reception desk, armchairs, low tables, buffet
counter, coffee machine, shower door, window bar, magazines).

### Apron and aircraft

Boarding bridges that extend and dock (animated), a tug, baggage carts in a
train, a belt loader, a fuel truck, a catering truck that lifts its box, an
airstairs truck, wheel chocks, cones, a marshaller with lit wands, ground
lights, taxiway markings, a distant runway, a de-icing truck at Whitepine.
Aircraft: fuselage with windows, doors, wings with engines or propellers,
tail with the carrier mark, landing gear, navigation and strobe lights.

### Cabin

Seats with fabric, headrests and tray tables, seat-back screens, overhead
bins that open, reading lights and call buttons, window shades that slide,
the seatbelt sign, the galley with a trolley, the toilet with an occupied
sign, safety card in the seat pocket, blankets and pillows (Lumen).

### Arrivals

Arrivals corridor, welcome arch with the city name, belt carousels with
flight screens, trolleys, the belt attendant's desk, lost-bag desk, greeters'
barrier, café, car hire desk, shuttle stop, taxi rank.

---

## 9. Sounds

World sounds only; buttons stay silent. New `AmbientScene` values `airport`
and `cabin` in `packages/content/src/audio.ts`.

| Sound                                                                         | Where                                                                     |
| ----------------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| Terminal bed: a large room's murmur, distant footsteps                        | Hall, airside                                                             |
| Rolling case wheels                                                           | Passengers pulling cases, the player's own                                |
| Sliding doors and air curtain                                                 | Entrances                                                                 |
| Board flip clatter                                                            | When the board updates                                                    |
| PA chime, three notes                                                         | Before every announcement (no voice; the subtitle chip carries the words) |
| Scale beep, label printer, belt motor                                         | Check-in                                                                  |
| Pass gate beep, tray clatter, roller rumble, arch tone                        | Security                                                                  |
| Espresso machine, cups, till                                                  | Café                                                                      |
| Travelator hum                                                                | Travelators                                                               |
| Jet whine and spool, propeller drone, a take-off roar heard late              | Apron, from inside through glass (muffled) and outside (full)             |
| Bridge floor clunk                                                            | Boarding                                                                  |
| Bin open and shut, belt click                                                 | Cabin                                                                     |
| Seatbelt chime, cabin hum, trolley rattle                                     | Cabin                                                                     |
| Turbulence rattle                                                             | Cabin                                                                     |
| Landing bump and reverse thrust                                               | Cabin                                                                     |
| Reclaim belt start klaxon, belt rumble, cases dropping                        | Reclaim                                                                   |
| Saltmere: sea wind and gulls at the doors; Whitepine: wind and a fire crackle | Arrivals halls                                                            |

---

## 10. Humour lines

Twelve words or fewer, never about an amount. New occasions in `humour.ts`:
`airport`, `security`, `flight`, `arrival`.

| Occasion | Who               | Line                                                     |
| -------- | ----------------- | -------------------------------------------------------- |
| airport  | anyone            | Three hours early. The board says relax. Nobody relaxes. |
| airport  | Boss              | Lounge. Obviously.                                       |
| airport  | Freeloader        | Is the free water free, or airport free?                 |
| airport  | agent             | Did you pack this bag yourself? It looks like it.        |
| security | officer           | Belt buckle. It is always the belt buckle.               |
| security | officer           | Is this a frying pan? Why is this a frying pan?          |
| security | anyone            | Shoes back on. Dignity next.                             |
| flight   | crew              | Please take your seat. Yes, that one is yours.           |
| flight   | anyone            | The neighbour has taken both armrests. And the window.   |
| flight   | Hopscotch crew    | Water is extra. Breathing is still included.             |
| flight   | anyone            | Everybody stood up. The door is still shut.              |
| arrival  | anyone            | My bag is last. My bag is always last.                   |
| arrival  | anyone            | Different air. Same raccoon.                             |
| arrival  | Whitepine greeter | Coat. You will want a coat.                              |
| arrival  | Saltmere greeter  | Sun cream first, then everything else.                   |

---

## 11. Data shapes

Content (`packages/content/src/flight/`):

```ts
export type AirportId = 'riverside-intl' | 'saltmere-coast' | 'whitepine';
export type CarrierId = 'bandit' | 'hopscotch' | 'lumen';
export type CabinId = 'economy' | 'comfort' | 'business';
export type AircraftTypeId = 'hopper' | 'jet' | 'long-jet';

export interface AirportDef {
  readonly id: AirportId;
  readonly name: string; // on the facade
  readonly placeId: string; // the building in the place tree
  readonly scale: 'small' | 'large';
  readonly gates: readonly GateDef[];
  readonly hasLounge: boolean;
  readonly boarding: 'bridge' | 'stairs';
  readonly arrivalScene: AmbientScene;
}

export interface RouteDef {
  readonly id: string;
  readonly from: AirportId;
  readonly to: AirportId;
  readonly carriers: readonly CarrierId[];
  readonly simMinutes: number;
  readonly departuresPerDay: readonly number[]; // sim minute of day for each
  readonly aircraft: AircraftTypeId;
  readonly fares: Readonly<Partial<Record<CabinId, number>>>; // minor units, base
}

export const FLIGHTS = {
  demandSameDayBp: 13_000,
  demandNextDayBp: 11_000,
  checkInOpensSimMinutes: 180,
  checkInClosesSimMinutes: 40,
  gateClosesSimMinutes: 10,
  holdBagMaxKg: 23,
  overweightFeeMinor: coins(20),
  seatChoiceMinor: coins(10),
  changeFeeMinor: coins(30),
  walkUpBp: 12_500,
  refundEarlyPct: 90,
  refundLatePct: 50,
  refundEarlyBeforeSimMinutes: 360,
  delayMaxSimMinutes: 40,
  realSecondsPerFlightSimHour: 85, // cabin compression: 1 h 10 is about 100 s, 2 h 50 about 240 s
  minCabinRealSeconds: 90,
  arcBeepOneIn: 6,
  bagCheckOneIn: 8,
  turbulenceOneIn: 4,
  delayedBagOneIn: 20,
} as const;
```

Sim (`packages/sim/src/flight/`, pure: the schedule is generated from the seed
and the sim day, never from the wall clock):

```ts
export type TripPhase =
  | 'booked'
  | 'to-airport'
  | 'landside'
  | 'checked-in'
  | 'security'
  | 'airside'
  | 'at-gate'
  | 'boarding'
  | 'in-flight'
  | 'deplaning'
  | 'reclaim'
  | 'arrived'
  | 'missed';

export interface Booking {
  readonly code: string; // six characters, from the seeded RNG
  readonly flightId: string; // route + day + departure index
  readonly cabin: CabinId;
  readonly seat: string | null; // "14A"
  readonly holdBag: boolean;
  readonly paidMinor: number;
  readonly packed: readonly string[]; // wardrobe item ids
}

export interface BoardingPass {
  readonly bookingCode: string;
  readonly seat: string;
  readonly gate: string;
  readonly group: 1 | 2 | 3 | 4;
  readonly boardsAt: number; // sim minute
}

export interface Trip {
  readonly booking: Booking;
  readonly phase: TripPhase;
  readonly pass: BoardingPass | null;
  readonly bagTag: string | null;
  readonly bagDelayed: boolean;
}
```

Functions: `scheduleFor(day, seed)`, `quote(route, cabin, bookDay, flightDay)`,
`book(...)` returning the charge (the caller takes it; the booking exists only
after the purse succeeds), `checkIn(trip, now, bagKg)`, `passSecurity(trip, rng)`,
`board(trip, now)`, `flightProgress(trip, now)`, `land(trip)`, `reclaim(trip)`,
`missed(trip, now)` and `rebook(...)`. The ground legs reuse
`packages/sim/src/travel/journey.ts` with the airport as a destination.

Protocol (`packages/shared`), each zod-validated:

| Intent            | Payload                                 | Server decides                                                                                                         |
| ----------------- | --------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| `flight.search`   | from, to, day                           | The schedule, fares                                                                                                    |
| `flight.book`     | flightId, cabin, seat?, holdBag, packed | Price, affordability, seat, code                                                                                       |
| `flight.cancel`   | code                                    | Refund by the rules                                                                                                    |
| `flight.checkIn`  | code                                    | Must be at a desk or kiosk in the right airport (position), or online with the right; bag weight from the packed items |
| `flight.security` | —                                       | Must be at the pass gates; the seeded events                                                                           |
| `flight.board`    | —                                       | Must be at the gate, group called, gate open                                                                           |
| `flight.reclaim`  | —                                       | Must be at the right belt after landing                                                                                |

The client never says "I landed". It says "I am at the gate" and the server,
from the sim clock and the player's position, decides what that means (`07 §9`).

---

## 12. Who builds what

| Lane  | Work                                                                                                                                                                                                                                                                                                                                  |
| ----- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **1** | All three airports (Riverside first, complete; the other two after), every prop in section 8, staff and passengers with trips, aircraft and apron life, the boarding bridge, the cabin, take-off and landing, reclaim; content and sim under `flight/`; server intents; the cab and shuttle to the airport; car hire desk             |
| **4** | The Away app (destinations, days, flights, seat map, bags, pay, booking, cancel); the boarding pass in Papers and on the lock screen; reminders and notifications (check-in open, leave now, boarding, last call, delay); the Flyer card rename in Papers                                                                             |
| **3** | Pull a case, lift a case onto a belt and off it, push a trolley, hand over a card, put things in a tray, walk through the arch with arms up, sit in a row seat, slide into an aircraft seat, fasten the belt, sleep upright, eat from a tray table; indoor camera framing in tall halls and a narrow cabin (no clipping through bins) |
| **5** | The announcement subtitle chip and the gate chip on the HUD; hiding the HUD in the cabin except one button; the destination's weather at the arrival doors (`WEATHER.md`)                                                                                                                                                             |
| **8** | "Let them go": the cinematic version of steps 12 to 45                                                                                                                                                                                                                                                                                |
| **6** | Tests below; review that no intent lets a client skip a phase or name a price                                                                                                                                                                                                                                                         |

**Order inside Lane 1:** Riverside landside and check-in with people sitting
and queueing; security; airside and the gate with people sitting; boarding and
the cabin; take-off, flight, landing; Saltmere Coast arrivals and reclaim; the
return; then Whitepine. Each step is playable before the next starts.

---

## 13. Acceptance tests

Screenshots at 844x390, 780x360, 1180x820, 1440x900 into `docs/screens/airport/`.

**Vitest:**

1. The schedule for a seed and a day is the same on every call; every route
   has its departures; no two departures share a gate at the same time.
2. Quotes: same-day is base × 1.3, next-day × 1.1, two days ahead the base,
   all integers in minor units.
3. `book` with too few coins changes nothing; with enough, returns the exact
   itemised charge; the booking exists only after success.
4. Check-in after it closes is refused with the rebooking offer; a 24 kg bag
   asks for the overweight fee or a lighter bag.
5. Boarding before the group is called, or after the gate closes, is refused;
   a missed flight always offers standby and rebooking.
6. Cancel more than 6 sim hours before refunds 90%; less, 50%; the refund is a
   real transaction.
7. Phases only move forward one at a time; no intent jumps from `booked` to
   `arrived`.
8. A delayed bag is delivered the next sim day; no roll ever loses a bag.
9. `board-a-flight` is granted by the resident card; no visa or document step
   exists anywhere in the flow.
10. Naming guard green; no real airline, airport, airline code or country.

**Playwright (running game):**

11. Book Riverside to Saltmere in Away; the wallet falls by exactly the
    itemised total; the ticket appears in Papers.
12. Call the cab; ride; arrive at the departures kerb; the doors open; the
    board highlights the flight.
13. At 30 sim minutes before departure, the hall has passengers queueing at
    desks and the gate has passengers sitting (count at least eight seated).
14. Check in at the desk: the case goes down the belt; the pass shows seat,
    gate, group.
15. Security: trays, arch, recombine; the wearables come back on.
16. Sit at the gate; the group is called; scan; walk the bridge; sit in the
    booked seat; take-off plays; the cabin lasts two to four real minutes.
17. Land at Saltmere: the arrivals hall is in Saltmere's light; the case
    comes off the belt; out the doors into Saltmere's weather.
18. Four aircraft are visible on Riverside's apron and one moves.
19. At every size, nothing but announcements and the gate chip sit near the
    middle of the screen; the cabin hides the HUD except one button.
20. Console clean throughout. CPU frame time measured in the hall, at the gate
    and in the cabin, written down beside the shots.
