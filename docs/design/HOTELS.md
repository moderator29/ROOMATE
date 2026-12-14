# Hotels: seven places to stay, and a lift that really moves

**Lane 7 design, 14 December 2026. Built by Lane 1 (hotels, staff, the
moving lift, booking, the stay, checkout, content, sim, server), Lane 4 (the
Stays tab in Away, the key card in Papers, room service and the bill), Lane
3 (porter, key card tap, lift buttons, sleep in a hotel bed, swim, gym),
Lane 2 (the lift as a shared building part, so Number 14's lift moves too),
Lane 5 (destination weather at the hotel windows).**

> "areas to go hotels to book and sleep different kind of hotels built
> different and uniques" (founder, 14 December)

> "A luxury suite should not be a small room with more expensive wallpaper."
> (the directive he sent, §9)

> "Do not instantly teleport the player between floors unless it is a
> deliberate fallback for a technical limitation." (the directive, §10)

---

## 1. What it is, in one paragraph

There are seven hotels across the three regions, each its own building with
its own look, staff, rooms and sound: a cheap and cheerful small hotel, a
glassy business hotel, a characterful boutique, a grand luxury hotel with
suites, a beach resort, a family hotel with a splash pool and a timber
mountain lodge. A stay is booked in the Away app or at the desk, starts at
reception with a real check-in and a key card, goes up in a lift that
visibly moves past floors, along a numbered corridor to a door that opens
with a tap, into a room that is furnished to the hotel's class. The player
can sleep, shower, watch TV, work on the laptop, order room service, use the
pool, gym or restaurant, and leaves with an itemised bill.

---

## 2. What exists and what this adds

- **The lift today is a panel and a portal.** `packages/content/src/building/lift.ts`
  (`NUMBER_14_STOPS`, one button per floor, shut floors say why) chooses a
  destination place, and the move is a curtain transition. This design adds
  **the moving lift car** as a shared building part (section 7), used by
  every hotel and then by Number 14, so the founder's eleven lift steps
  happen everywhere.
- **Places**: a hotel is a `building` with a `venue`, its floors are
  `floor`s and its rooms are `unit`s (`docs/world/SCHEMA.md` §9 already says
  so). No new schema.
- **Interiors**: each room type is an `InteriorDef` with rest anchors for
  beds and seats (`apartment/types.ts`), so sleep and sit work as at home.
- **Homes' devices** (`HOMES.md` §9: fans, AC, TV, lights, curtains,
  shower) are reused in every room. A hotel room is a home for a night.
- **Travel**: `AIRPORT.md` ends at "cab to a hotel"; this is where it goes.
  The Away app gains a **Stays** tab.

---

## 3. Why stay

1. **Somewhere to sleep away from home**, after a flight or a long night;
   without it, travel has no second day.
2. **A treat.** A suite on payday is the most fun money can buy.
3. **Things to do**: pools, the resort beach, a rooftop bar, breakfast.
4. **Together**: friends book adjoining rooms or one family room.
5. **Story**: chapters stage scenes in a lobby or a suite (Lane 8).

---

## 4. The seven hotels

| Hotel              | Region, district        | Kind             | Look                                                                                                       | Floors, rooms                                   | Per night (Coins)           | What makes it itself                                                       |
| ------------------ | ----------------------- | ---------------- | ---------------------------------------------------------------------------------------------------------- | ----------------------------------------------- | --------------------------- | -------------------------------------------------------------------------- |
| **The Kip**        | Riverside, Old Lanes    | Small affordable | A narrow terrace house turned hotel, patterned carpet, a bell on the desk                                  | 3 floors, 10 rooms, **no lift**, a creaky stair | 90                          | The owner, **Marge**, is reception, porter and cook. Breakfast is toast    |
| **Ledger House**   | Riverside, Tower Quay   | Modern business  | Glass box, grey stone, a long desk, self-check-in kiosks                                                   | 12 floors, 4 lifts                              | 220                         | A work lounge with desks and charging, a 24-hour gym, an express breakfast |
| **Fernhouse**      | Riverside, Old Lanes    | Boutique         | A converted print works: brick, plants everywhere, mismatched vintage chairs, a record player in the lobby | 4 floors, 1 lift with a brass gate              | 260                         | Every room different (six designs), a courtyard café                       |
| **The Lantern**    | Riverside, Tower Quay   | Luxury           | Double-height marble lobby, a chandelier, a doorman, a grand stair                                         | 20 floors, 3 lifts, suites on 18 to 20          | 480; suites 1,200 and 2,800 | Rooftop pool and bar, a spa, a restaurant with a view, valet parking       |
| **Driftwood Bay**  | Saltmere, the beach     | Beach resort     | Low white buildings, palm-thatched walkways, a big pool, villas on the sand                                | 3 floors and 8 villas, golf carts               | 320; villa 900              | Private beach (`BEACH.md`), a pool bar, buggies, evening bonfire           |
| **The Sandpiper**  | Saltmere, the promenade | Family hotel     | Bright, colourful, a slide into the pool, a games room                                                     | 5 floors, 2 lifts                               | 200; family room 340        | Kids' club (young versions), bunk beds, a buffet                           |
| **Pinecone Lodge** | Whitepine, the valley   | Mountain lodge   | Dark timber, stone fireplaces, antlers made of branches (no animal parts), snow on the eaves               | 3 floors, 1 lift                                | 280; cabin 700              | A hot tub in the snow, boot room, sledges to borrow, hot chocolate         |

**Premium suites** (The Lantern 18 to 20): the **Corner Suite** (living room,
bedroom, walk-in wardrobe, bath with a city view) and the **Sky Suite** (two
floors, a private terrace with a plunge pool, a dining table for eight, a
piano, a butler, **Garnet**). They are not a room with dearer wallpaper: they
have more rooms, more devices and a person.

**Scale.** A hotel is built at the world's scale (raccoon 1.1 m times 0.88)
but floors repeat: only the lobby, one guest floor, the player's room and
the amenities are built in full; other floors are the same corridor
instanced, which is what makes a 20-floor hotel cheap. The lift visits
any floor, but floors without a booked room show the same corridor with
"Do not disturb" signs and room service trays outside doors.

---

## 5. Room types

| Room                    | Where                         | Contents                                                                                                                                                                                            |
| ----------------------- | ----------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Single                  | The Kip, Ledger House         | Single bed, desk and chair, wall TV, kettle and two cups, wardrobe with hangers, a shower room, a window that opens a crack                                                                         |
| Double                  | All                           | Double bed, bedside tables and lamps, wall or standing TV, desk, armchair, minibar fridge, safe in the wardrobe, luggage rack, AC, shower or bath, toiletries, robe and slippers (four-star and up) |
| Twin                    | All but The Kip               | Two singles, otherwise as double                                                                                                                                                                    |
| Family                  | The Sandpiper, Driftwood Bay  | A double and bunk beds, a sofa bed, a small table, a toy box, a bigger bathroom                                                                                                                     |
| Villa or cabin          | Driftwood Bay, Pinecone Lodge | Its own door outside, a terrace or porch, a living area, a kitchenette, a bedroom, a hot tub (lodge) or outdoor shower (resort)                                                                     |
| Corner Suite, Sky Suite | The Lantern                   | As above, section 4                                                                                                                                                                                 |

Every room has: a numbered door with a card reader that lights green, a
"Do not disturb" hanger, a fire-exit pictogram on the back of the door, a
room phone (room service and reception), a hotel information card, light
switches by the bed, curtains with blackout lining, a full-length mirror, a
bin, a hairdryer in a drawer, an iron, spare blanket, coat hangers, a
note from housekeeping on day two.

---

## 6. The flow, step by step

### Booking (about 40 s)

1. **Away → Stays.** Choose a region or "near me", dates (tonight,
   tomorrow, how many nights), guests.
2. **The list.** Hotel cards: a picture, kind, the night price, what is
   included (breakfast, pool), the rating (written by the game, not fake
   reviews: a one-line description in the hotel's own voice).
3. **The hotel page.** Room types with pictures, prices and how many are
   left (real availability from the server: rooms booked by other players
   are taken).
4. **Pay.** Price times nights, any extras (breakfast 15 a day, late
   checkout 30), through the Jar. The confirmation only after the
   transaction succeeds. A reference and the stay land in Papers.
5. **Walk-up.** A player can also book at the desk with no app, at the
   walk-up price (+10%).

### Arriving (about 60 s)

6. **The front.** Cab or walk to the door. The Lantern's doorman opens the
   door; at Ledger House the doors slide; at The Kip there is a bell.
7. **A porter** (four-star and up) takes the case on a brass trolley
   (Lane 3: hand over). It goes up separately and is waiting in the room.
8. **The lobby.** Its own ambience (section 9), seating with NPC guests
   reading, on phones, waiting for a taxi; a concierge desk; a luggage
   room; a lobby bar or café.
9. **Reception.** Queue if there is one (one or two NPCs ahead at busy
   hours). The receptionist greets, asks for the reference, takes the
   resident card (the raccoon hands it over), types, and offers one choice
   (high floor or quiet floor; at the Kip, "front or back").
10. **The key card.** Encoded on a little machine with a beep, slid into a
    small card wallet with the room number written on it, handed over.
    It appears in Papers until checkout. Ledger House alternative: the
    self-check-in kiosk prints the card.
11. **Directions.** "Lifts are on your left. Breakfast is from seven." The
    room number and floor show on a small chip.

### The lift (the founder's eleven steps)

12. Walk to the lift lobby. A floor indicator above each door shows where
    each car is, moving.
13. Press the call button (it lights).
14. The nearest car arrives: a ding, the arrow lights, the doors open.
15. Walk in. NPC guests may be inside (with a case, with a towel going to
    the pool).
16. The doors close (they reopen if someone steps in the way).
17. Press the floor button on the panel (Lane 4's panel on the right edge,
    big numbered buttons; key card tap first at The Lantern's suite floors).
18. The car **moves**: the car is a real box moving in a shaft, the camera
    inside it; the floor indicator counts up; a gentle hum; a slight dip on
    start and stop. About 1.2 real seconds a floor, capped at 6 seconds for
    a long ride (the car speeds up on long rides).
19. It stops; ding.
20. The doors open onto the player's floor.
21. Walk out. A sign opposite with arrows: "301-315 →".

The Kip has no lift: the stair, with a creak on step seven. Fernhouse's lift
has a brass scissor gate the raccoon pulls across by hand.

### The room (as long as the player likes)

22. **The corridor**: carpet, numbered doors, wall lights, an ice machine
    alcove, a housekeeping trolley, a tray outside a door.
23. **The door**: tap the key card on the reader: green light, a click, push
    the door.
24. **First look**: the lights come on when the card goes in the slot by the
    door (a real switch: take the card out, the lights go off after a few
    seconds). The case is on the rack (if a porter carried it).
25. **Use it.** Every action real:
    - **Sleep** in the bed: energy restores as at home, better in a
      better room (comfort, `HOMES.md` §9).
    - **Shower or bath**: hygiene.
    - **TV**: the hotel's channel list adds a channel that is just the
      hotel's own advert on loop (humour).
    - **Laptop at the desk**: phone apps, remote gig work.
    - **Minibar**: open the fridge, take a drink or snack; each one is added
      to the bill at its (high) price, shown on the item before taking it.
    - **Room service**: the room phone or the app. Choose from the menu
      (four dishes, two drinks), the price shown. After a sim half-hour a
      knock, a waiter with a trolley, set it on the table, sign (a tap),
      eat. Added to the bill.
    - **Do not disturb**: hang it on the door; housekeeping skips the room.
    - **Housekeeping**: on day two the room is made up while the player is
      out (bed made, towels folded, a note).
    - **The view**: draw the curtains; Saltmere's sea, Whitepine's peaks,
      Tower Quay's lights.
26. **The hotel's places**: restaurant (breakfast buffet with a toaster that
    takes forever, dinner service), pool (swim, lounger, a pool attendant
    with towels), gym (treadmill, weights, a mirror wall), spa at The
    Lantern (a massage: lie down, sanity restores, a price), lounge, the
    rooftop bar at night, the games room at The Sandpiper, the hot tub at
    Pinecone Lodge in the snow.

### Leaving (about 40 s)

27. **Checkout** at the desk or in the app by 11:00 sim. Late checkout costs
    30 (or is free in a suite).
28. **The bill**: itemised: room nights (already paid), minibar, room
    service, spa, bar. The extras are paid now through the Jar; the
    receipt lands in the phone. Nothing is charged twice; a paid line shows
    "paid".
29. **Hand back the key card.** It leaves Papers.
30. **Luggage room** (optional): leave the case after checkout until a
    flight, collect it with a ticket.
31. **Out.** The doorman, a taxi from the rank.

**If the player never checks out**: at 11:00 the key card stops working, the
case goes to the luggage room, and the extras are charged automatically at
the next check (they were already shown); no fine.

**If the player cannot pay the extras**: the hotel adds them as a small debt
to the Jar's Trail with a polite letter, the same way rent arrears work; the
player is never locked in a room.

---

## 7. The lift, as a shared part

A lift is a building part (Lane 2 owns it) used by hotels, Tower Quay
blocks, the airport and Number 14.

| Piece         | Behaviour                                                                                                                                                        |
| ------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Shaft         | A vertical box from the lowest to the highest served floor, hidden by walls                                                                                      |
| Car           | A box with a floor, three walls, a mirror, a handrail, a panel, lights; it moves in the shaft                                                                    |
| Doors         | Two sliding leaves on the car and on each landing, opening together                                                                                              |
| Landing panel | Up and down call buttons that light; a floor indicator above the doors                                                                                           |
| Car panel     | A button per served floor (`LiftStopDef` already shapes it), open and close, an alarm button (rings, a voice says "Help is on the way" and nothing else happens) |
| Logic         | A simple controller: calls queue by direction; the nearest car in the right direction answers                                                                    |

Only the player's own floor and the destination are loaded; while the car
moves, the camera is inside the car with the indicator, so no floor between
needs to exist. On arrival the destination floor is already streamed. This
is how "visibly moves" stays cheap.

Number 14 gets the same car once it exists, replacing its curtain move.

---

## 8. Who is there

| Who                                  | Where                    | Does                                                                                              |
| ------------------------------------ | ------------------------ | ------------------------------------------------------------------------------------------------- |
| Doorman (The Lantern, Driftwood Bay) | Front door               | Opens doors, calls taxis, nods                                                                    |
| Porter                               | Lobby                    | Takes cases on a trolley, delivers them to rooms                                                  |
| Receptionists (one to three)         | Desk                     | Check-in, checkout, questions                                                                     |
| Concierge                            | Desk by the lifts        | Tips on places (opens a place's pin on the map)                                                   |
| Housekeepers                         | Corridors, with trolleys | Make rooms, carry towels, knock                                                                   |
| Room service waiter                  | Kitchen to rooms         | Brings trolleys                                                                                   |
| Restaurant staff, bartender          | Restaurant, bar          | Serve                                                                                             |
| Pool attendant                       | Pool                     | Hands towels, sets loungers                                                                       |
| Gym guest                            | Gym                      | Runs on a treadmill forever                                                                       |
| Guests                               | Everywhere               | Arrive with cases, read in the lobby, swim, eat breakfast, wait for lifts, walk to rooms in robes |
| Marge (The Kip)                      | All of it                | One raccoon doing four jobs, humour                                                               |
| Garnet (Sky Suite butler)            | The suite                | Brings things, holds doors, has opinions                                                          |

Guest numbers by hour: check-ins peak at 15:00, checkouts at 10:00,
breakfast crowd at 08:00, pool at 14:00, bar at 21:00. Crowd caps per spot.

---

## 9. Sounds

| Sound                                                            | Where          |
| ---------------------------------------------------------------- | -------------- |
| Lobby bed: soft music (each hotel its own style), murmur, a bell | Lobbies        |
| Desk bell, card encoder beep, keyboard                           | Reception      |
| Lift ding, doors, hum, the alarm bell                            | Lifts          |
| Door card beep and click, a door closing on its closer           | Corridors      |
| Ice machine clatter, a trolley rattle, a distant vacuum          | Corridors      |
| Room tone: AC hum, a fridge, muffled corridor                    | Rooms          |
| Knock, "Room service"                                            | Room service   |
| Pool splashes, lounge music                                      | Pools, bars    |
| Fireplace crackle, wind outside                                  | Pinecone Lodge |
| Waves and gulls                                                  | Driftwood Bay  |

---

## 10. Humour lines

Twelve words or fewer. New occasions: `hotel`, `room-service`, `lift`.

| Occasion     | Who        | Line                                                 |
| ------------ | ---------- | ---------------------------------------------------- |
| hotel        | Marge      | Reception, porter, chef. Also me. Welcome.           |
| hotel        | anyone     | The minibar water costs more than the room. Almost.  |
| hotel        | Freeloader | Are the little shampoos free? Taking them anyway.    |
| hotel        | Boss       | Suite. Obviously. Does it come with another suite?   |
| hotel        | Garnet     | Your terrace, your pool, your view. My patience.     |
| room-service | waiter     | Room service. Where would you like the regret?       |
| room-service | anyone     | Ordered toast. It came with a lid. Fancy toast.      |
| lift         | anyone     | Pressed the button nine times. It came at its speed. |
| lift         | anyone     | Stood in the lift. Forgot to press a floor.          |
| hotel        | Night Owl  | Breakfast ends at ten. So does my dignity.           |

---

## 11. Data shapes

Content (`packages/content/src/stay/`):

```ts
export type HotelId =
  | 'the-kip'
  | 'ledger-house'
  | 'fernhouse'
  | 'the-lantern'
  | 'driftwood-bay'
  | 'the-sandpiper'
  | 'pinecone-lodge';
export type RoomTypeId =
  'single' | 'double' | 'twin' | 'family' | 'villa' | 'cabin' | 'corner-suite' | 'sky-suite';

export interface HotelDef {
  readonly id: HotelId;
  readonly name: string; // on the facade, in letters (D: named landmarks)
  readonly placeId: string;
  readonly region: RegionId;
  readonly kind: 'small' | 'business' | 'boutique' | 'luxury' | 'resort' | 'family' | 'lodge';
  readonly floors: number;
  readonly lifts: number; // 0 for The Kip
  readonly rooms: readonly {
    readonly type: RoomTypeId;
    readonly count: number;
    readonly nightMinor: number;
    readonly interior: string;
  }[];
  readonly amenities: readonly (
    | 'restaurant'
    | 'pool'
    | 'gym'
    | 'spa'
    | 'bar'
    | 'lounge'
    | 'kids-club'
    | 'hot-tub'
    | 'beach'
    | 'valet'
  )[];
  readonly breakfastMinor: number;
  readonly minibar: readonly { readonly itemId: string; readonly priceMinor: number }[];
  readonly roomService: readonly { readonly itemId: string; readonly priceMinor: number }[];
}

export const STAY = {
  checkInSimHour: 15,
  checkOutSimHour: 11,
  lateCheckoutMinor: coins(30),
  walkUpBp: 11_000,
  roomServiceSimMinutes: 30,
  liftSecondsPerFloor: 1.2,
  liftMaxRideSeconds: 6,
  cardLightsOffSeconds: 4,
} as const;
```

Sim (`packages/sim/src/stay/`, pure):

```ts
export type StayPhase = 'booked' | 'checked-in' | 'checked-out' | 'expired';

export interface Stay {
  readonly ref: string;
  readonly hotelId: HotelId;
  readonly roomType: RoomTypeId;
  readonly roomNumber: string | null; // assigned at check-in
  readonly fromDay: number;
  readonly nights: number;
  readonly guests: readonly string[]; // usernames sharing
  readonly phase: StayPhase;
  readonly extras: readonly {
    readonly line: string;
    readonly priceMinor: number;
    readonly paid: boolean;
  }[];
}
```

Functions: `availability(hotel, day, nights, booked)`, `quoteStay`,
`book` (charge first, stay after success), `checkIn(stay, now)` assigning
a room number, `addExtra`, `checkOut(stay, now)` returning the unpaid
extras, `liftController(state, calls, dt)` (pure, in the building package).

Protocol, each zod-validated:

| Intent                              | Payload                                    | Server decides                            |
| ----------------------------------- | ------------------------------------------ | ----------------------------------------- |
| `stay.search`                       | region, fromDay, nights, guests            | Real availability, prices                 |
| `stay.book`                         | hotelId, roomType, fromDay, nights, extras | Price, affordability, a room left         |
| `stay.checkIn`                      | ref                                        | At the desk or kiosk, on or after the day |
| `stay.door`                         | ref                                        | At the right door with a live card        |
| `stay.minibar` / `stay.roomService` | itemId                                     | In the room; price from content           |
| `stay.checkOut`                     | ref                                        | The extras, charged once                  |
| `lift.call` / `lift.choose`         | liftId, floor                              | The controller; the player's position     |

---

## 12. Who builds what

| Lane  | Work                                                                                                                                                                                                                                                            |
| ----- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **1** | All seven hotels (The Kip and Ledger House first, then The Lantern with the suites, then Saltmere's two, then Pinecone Lodge), room types, staff and guests, the booking, check-in, room, room service, checkout, content and sim under `stay/`, server intents |
| **2** | The lift as a shared building part with its controller, used by hotels and then Number 14; the hotel interiors' furniture from the homes kit                                                                                                                    |
| **4** | Stays tab in Away, the key card in Papers, the lift panel, the room phone menu, the bill and receipt                                                                                                                                                            |
| **3** | Hand over a case, tap a card, press lift buttons, sleep in a hotel bed, swim, run on a treadmill, lie for a massage, eat from a trolley                                                                                                                         |
| **5** | Destination weather at the windows and on the pool                                                                                                                                                                                                              |
| **6** | Tests below; no intent can open a door without a live card                                                                                                                                                                                                      |

---

## 13. Acceptance tests

Screenshots at the four sizes into `docs/screens/hotels/`: each hotel's
front, lobby, a room, the lift ride, a suite.

**Vitest:**

1. Availability never sells more rooms than a hotel has on a night.
2. `book` with too little changes nothing; with enough, the stay exists
   only after success and the charge is exact.
3. Check-in before 15:00 waits (or offers early check-in for a fee);
   assigns a room of the booked type.
4. The key card opens only its own door and only during the stay.
5. Minibar and room service add exactly their content prices; checkout
   charges unpaid extras once and marks them paid.
6. The lift controller answers the nearest car moving in the right
   direction; a ride of N floors takes N times 1.2 s, capped at 6.
7. Naming guard green.

**Playwright:**

8. Book The Kip in Away; the Jar falls by the night price; walk there; Marge
   checks in; take the stair; open the door with the card; sleep.
9. Book Ledger House; take the lift from 0 to 9: call, ding, doors, inside,
   press 9, the indicator counts, doors open on 9.
10. Order room service: a knock after a sim half hour, the trolley, eat; the
    bill shows the line.
11. Check out: the bill is itemised; extras charged once; the card leaves
    Papers.
12. The Sky Suite has more rooms than a double and a terrace with a pool.
13. At 08:00 the breakfast room has guests eating; at 14:00 the pool has
    swimmers.
14. Console clean; CPU frame time in The Lantern's lobby written beside the
    shots.
