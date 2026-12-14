# Nightlife: Lampside after dark

Lane 13, 14 December 2026, late night. The founder's words are in
`docs/refs/chat-prompts/2026-12-14-next-gen-research-links-more-agents.md`, §6
("Nightlife — make night-time a complete experience") and §8 ("Restaurants and
clubs"). The plan it serves is `docs/BUILD-FLOW.md`. The district card is
`docs/design/DISTRICT-KITS.md`, "Lampside". Lane 9's study is
`docs/research/nightlife.md`.

His test, in one line: **"Do not simply change the lighting and call it
nightlife."** Ours, from the build flow: **would anyone tell this is a life-sim
from this frame?**

## 0. What we are matching

Four frames, held beside every screenshot this lane takes.

| Frame                                                                                                                    | What we take                                                                                                                                                                                                                                                                    | What we leave                                                                                                             |
| ------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| `benchmark/2026-12-14-next-gen/ref-nightlife-boulevard-neon-facades.jpg`                                                 | A wide boulevard of 4 to 6 storey facades, each lit in **one** colour of its own (teal, cool white, blue). The club front is a long lit glass band with dancers in silhouette. Trees lit up their trunks, bollard lights on the pavement, a kerb of parked cars, towers behind. | The flat grass foreground; the empty pavements.                                                                           |
| `benchmark/2026-12-14-next-gen/ref-nightclub-district-signage.jpg`                                                       | Layered signage density on the club street: a big event screen, blade signs, a marquee with chaser bulbs, a lit poster wall, a canopy arch over the lane, searchlights in the sky.                                                                                              | Every name on it, every face, and the casino. Our signs carry our own marks, and controlled colour: one accent per venue. |
| `benchmark/2026-12-14-high-gen/ref-board-nightlife.jpg` and `benchmark/2026-12-14-quality-bar/ref-night-corner-cafe.jpg` | The corner venue: a lit ground floor under a dark six-storey mass, an awning that wraps the corner, one vertical neon blade, trees in string lights, **wet asphalt doubling every light**, a railed terrace with tables.                                                        | The period stone detail; the word on its sign.                                                                            |

Two lines on what we are matching, as `CLAUDE.md` §5 asks:

1. The boulevard frame's rhythm (one lit colour per building, lit trees, a row
   of cars) is Lantern Parade; the signage frame's density is Late Lane.
2. The corner frame's lit base under a dark mass, the wet road and the string
   lights are the standard for every venue front in the quarter.

## 1. The quarter

Lampside is already a listed district (`content/city/places.ts`, `LAMPSIDE`).
Lane 13 fills it. Lane 2 places it in the city; Lane 10's kit puts up the
buildings when it lands; until then the quarter's buildings are built in
`world/nightlife/` at true storey heights (4.5 m shop ground floor, 3.0 m
above), so the swap to the kit changes the mesh and nothing else.

Two streets meet at a corner, which is the hero view.

- **Lantern Parade, the neon boulevard.** 22 m between facades: two pavements of
  dark slabs (5 m), two traffic lanes and a parking lane each side. Plane trees
  wrapped in warm string lights every 9 m, bollard lights, a taxi rank and a
  night-bus shelter. Facades of 5 to 9 storeys, each washed in its own single
  colour. Thin Air sits on the roof of the tallest; Half Measures and Small Hours
  have the corner.
- **Late Lane, the club street.** Narrower (14 m), one-way, the pavement wider on
  the club side for the queue. The densest signage in the city: the marquee of
  Loud Neighbours, The Deep End's arched door and its blade, a poster wall, a
  canopy arch of bulbs over the lane's mouth, a big event screen on the gable.
  Two searchlights sweep the sky on event nights.
- **The corner.** Chamfered, with Small Hours' awning wrapping it, a railed
  terrace, a crossing with signals. This is the frame every hand-back takes.

**By day** (the founder asked for day shots of every exterior): shutters down on
the clubs, a delivery van at the kerb, Small Hours shut, one café open (Half
Measures serves coffee until 16:00), pigeons, the street sweeper. Signs unlit,
paint and metal readable. Quiet, never empty.

## 2. The venues

Five venues, each with one identity: a letter style, a colour and a sign form
of its own. Two come from Lane 11's brand bible (`content/brands/leisure.ts`):
The Deep End and Half Measures, so their names, marks, palettes, prices and
uniforms stay Lane 11's single source. Three are new, written in Lane 11's
`Brand` shape in `content/nightlife/venues.ts` and offered back to the bible
(see §9). Prices are in Coins; rent is 1,200 a week, so a big night out is a
real decision and a quiet one is affordable.

### 2.1 The Deep End: the big club (flagship)

- **Identity.** A club in the old public baths. The drained pool is the dance
  floor, three steps down; the DJ plays from the high-board platform at the deep
  end; the changing cubicles are the booths; the tiled walls take the light show.
  Cyan water-line neon against black, one magenta accent (Lane 11's palette).
- **Where.** Late Lane, the arched warehouse door with a rope line.
- **Hours.** 22:00 to 04:00. Door closes to new guests at 03:00.
- **Entry.** Door price 40; event nights by ticket only (prices per event, §3).
  Capacity 420. Groups of up to six. Dress rule: **no sleepwear** (pyjamas,
  dressing gowns and the duvet cape are turned away; barefoot is fine, it is a
  pool). Too wobbly is refused (energy or sanity in the red), with a glass of
  water offered free.
- **Inside.** Reception and ticket scan; cloakroom (4, numbered tag); the pool
  floor; the high-board DJ booth; a stage on the shallow end for live sets; the
  long bar on the poolside; booths in the cubicles; a raised VIP balcony on the
  old spectator gallery, with its own bar and a host; screens on the end wall;
  speaker stacks at the four corners; a lighting truss with moving heads, lasers
  and a haze machine; restrooms ("Showers", signed in tile); a staff corridor
  with the office and the keg store.
- **Staff (from the bible).** Door host x2, cloakroom x1, bar crew x3, resident
  selector x1, floor security x2; plus a VIP host and a lighting operator.
- **Music.** House and disco on the house nights, bass music on the late event.
- **Menu.** Neon cooler 18, house pour 14, bottle of water 5. Water is always
  sold, and always the cheapest line.
- **Events.** Thursday "Shallow End" (cheap, early), Friday "Deep Night"
  (resident, door price), Saturday "Headliner" (ticketed, guest selector).

### 2.2 Thin Air: the rooftop lounge

- **Identity.** A lounge on the ninth floor of Parade House, with the skyline as
  its wall. Low sofas, fire tables, a glass balustrade, a bar under a timber
  pergola strung with warm bulbs. Soft gold and deep teal; no neon, a halo-lit
  name at the lift doors and on the roof edge.
- **Where.** Lantern Parade. A street door, a lobby, a lift that visibly climbs.
- **Hours.** 17:00 to 01:00 (sunset is the point).
- **Entry.** Free, but capacity 110 and **a host at the lift**: walk-ins wait when
  it is full. A table booking costs 30 and is taken off the first round. Dress
  rule: **smart**: a jacket, shirt, dress or anything from the wardrobe's smart
  tag; no sleepwear.
- **Staff.** Lift host x1, bar x2, floor x2, a DJ on Friday and Saturday.
- **Music.** Downtempo and soul at low volume; you can talk.
- **Menu.** Sunset spritz 22, rooftop lemonade 12, sharing board 34, olives 9.
- **Events.** Friday "Golden Hour" (sunset DJ), Sunday "Slow Sunday" (acoustic).

### 2.3 Loud Neighbours: the live music venue

- **Identity.** A small theatre turned gig hall: a marquee with chaser bulbs, a
  standing floor, a horseshoe balcony, a proscenium stage with a real backline.
  Red and warm white. Its sign is the marquee, with the act's name on the board.
- **Where.** Late Lane, opposite The Deep End.
- **Hours.** Doors 19:00, curfew 23:30.
- **Entry.** Ticketed gigs (16 to 38 by act). Capacity 600, balcony 140 of it.
  All ages before 21:00 is not a rule here: the game has no age gate, so the rule
  is simply the ticket.
- **Inside.** Box office, merch table, coat rail, the floor, a sound desk mid-room,
  the stage with drum riser and amps, the balcony, two bars, restrooms, the
  green room behind the stage.
- **Staff.** Box office x1, merch x1, bar x3, stewards x3, sound engineer x1.
- **Music.** Original fictional bands (§4): indie, funk, a choir night.
- **Menu.** Can of pale 12, cola 6, pretzel 7.

### 2.4 Half Measures: the music bar

- **Identity.** A listening bar: a wall of records, two turntables behind the bar,
  big wooden speakers, low amber light, candles. The bible's mark (a glass
  exactly half full) as a halo-lit sign and a small blade.
- **Where.** The Parade corner, beside Small Hours.
- **Hours.** 16:00 to 01:00 (coffee by day, records by night).
- **Entry.** Free. Capacity 60. No rule beyond "the record is playing, talk
  quieter".
- **Staff and menu.** From the bible.
- **Events.** Wednesday "Bring a Record": players can request a track from the
  booth, the selector plays it next (a social event, not a purchase).

### 2.5 Small Hours: the late-night food spot

- **Identity.** A noodle and grill counter that opens when the clubs fill and
  closes when the buses start. Steamed glass, a long counter of stools, an open
  grill, a lit menu board. Warm white and chilli red, an awning-print sign that
  wraps the corner, the railed terrace outside.
- **Where.** The corner of Lantern Parade and Late Lane.
- **Hours.** 20:00 to 05:00.
- **Entry.** Free. Twenty stools inside, sixteen seats on the terrace.
- **Staff.** Grill cook x1, noodle cook x1, counter x1.
- **Menu.** Midnight noodles 16, grilled skewers 14, egg bun 9, hot tea 4,
  "after-club box" 26 (noodles, skewers and tea, cheaper than the three).
- **Why it matters.** Eating restores hunger at night when every kitchen at
  home is shut, and it is where groups sit down together after the club: the
  social end of the night.

### 2.6 The street itself

A grill cart under its own lamp, a busker on the Parade (Lane 17's crowd, Lane
16's sound), a taxi rank, the night bus shelter (Lane 14), standing tables
outside Half Measures, recycling crates behind the bars, and the poster wall that
advertises this week's events from the same data the phone reads.

## 3. The events system

One programme, read by the phone, the map, the poster wall, the event screen on
the gable, the door and the marquee. Nothing on any of them is typed twice.

**Data (`packages/content/src/nightlife/`).**

- `EventSeries`: a recurring night at a venue: id, venue, name, line, weekday,
  start and end minute, genre, entry (`door` with a price, or `ticket` with a
  price and an allocation), and the acts it can book.
- `NightAct`: an original fictional act: name, genre, one line.
- `NightVenue`: identity, hours, capacity, entry rules (dress, group cap, last
  entry, wobbly rule), menu, staff, the series it runs.
- Tuning: busy-ness by hour, how fast a queue moves, the searchlight nights.

**Rules (`packages/sim/src/events/night/`, pure; names prefixed `Night` so they never meet the event director's).**

- `programmeFor(day, seed)`: the nights on a given sim day, each an
  `NightEvent` with a stable id (`series:day`), the act chosen by the seeded
  RNG from the series' list, so a replay books the same band.
- `buyTicket(holdings, instance, clock, requestId)`: checks the sale is open
  (not past, not sold out, not already held) and the wallet covers it, then
  debits through `economy/wallet.ts` `debit` and adds the ticket. The same
  `requestId` twice returns the first result and moves nothing: a double tap
  buys one ticket. **A ticket is announced only after this returns ok.**
- `checkEntry(venue, guest, clock, tonight)`: open, last entry, capacity, group
  size, dress, wobbly, ticket. Returns what the door says and what is owed at the
  door (zero with a ticket).
- `queueWait(venue, occupancy, clock)`: minutes in the queue, from the venue's
  door rate and how full it is. Deterministic.
- `occupancyAt(venue, clock, eventOn)`: how full a venue is at a minute, from the
  content curve, so the crowd, the queue and the door agree.

**Server.** `buyTicket` is a client intent (`eventId`, `requestId`), validated
with zod; the server computes tonight's programme itself, reads the price from
content, calls the pure rule, writes the wallet and the ticket, and answers
`ticketBought` (with paid and left) or `ticketRefused` (with the sentence and
how short). The client never sends a price.

## 4. Original music only

No real artist, track, label or festival is named or played. Acts are ours:

- The Deep End: residents **Low Tide** and **Pool Party Collective**; guest
  selectors **Ninefold**, **Marrowbone**, **Glass Cat**.
- Loud Neighbours: **The Spare Keys** (indie), **Brass Tacks Revival** (funk),
  **Paper Lanterns** (dream pop), **The Thursday Choir** (a choir night),
  **Dial Tone** (synth).
- Half Measures: **Selector Ota** on records.
- Thin Air: **Golden Hour Sound** (sunset sets).

Audio is Lane 16's: original loops made for us or CC0 or properly licensed
tracks, each logged in `ASSETS.csv`. Until it lands, a venue plays nothing
rather than something unlicensed. Muffled bass through the walls outside,
louder at each door, is part of the request.

## 5. The player flow, step by step

Nothing is skipped. Each step names the lane that builds its screen or scene.

1. **Discover (phone, Lane 4 shell; map, Lane 15).** The phone's "Tonight" card
   lists tonight's events from `programmeFor`: venue, act, time, price, how busy.
   The map shows Lampside's venues with a neon-magenta accent and an event badge
   on any venue with something on. A poster wall in the world reads the same.
2. **View details (Lane 13 panel on Lane 5's system).** A side sheet: the
   venue's mark and name, its line, tonight's act, hours, entry (door price or
   ticket), dress rule, group cap, how busy now, the menu, "Get ticket" or "Go".
3. **Check entry and price.** The sheet runs `checkEntry` against the player
   as they are now and says what the door will say: "You're fine", "Smart only:
   change first", "Ticket only tonight". It never hides the price.
4. **Buy a ticket (where the night is ticketed).** "Get ticket" sends the
   intent; the button shows a waiting state; the ticket appears in the phone's
   wallet only after `ticketBought`. A refusal keeps the balance and shows the
   server's sentence ("You're 6 short").
5. **Travel (Lane 15 map, Lane 14 bus, Lane 12 taxi).** "Go" opens the journey
   with fare and time shown before any charge. Arrival is the taxi rank on the
   Parade or the bus shelter, at night with the street alive.
6. **Queue (Lane 13 scene, Lane 1 people-in-a-place).** The queue is a line of
   real people along the barrier; the player joins the end. The wait is
   `queueWait` minutes on the sim clock, shown as a small chip. Friends already
   in the queue can wave the player up to them (group entry).
7. **Security check.** The door host faces the player: a short exchange, the
   ticket scanned (a green flash on the scanner), or the door price charged
   through the wallet. Refusals are funny and fair, never a dead end: "Not in
   pyjamas. Home is that way." with a "Change and come back" action.
8. **Enter.** A short walk down the lit stair (The Deep End) or the lift ride
   (Thin Air), the music swelling. Reception, the cloakroom offered (4).
9. **Meet friends.** The phone shows friends inside (presence, never faked);
   their name tags show over the crowd. A group gathers at a booth or on the
   floor; group emotes.
10. **Dance.** On the floor the dance action loops a dance clip (Lane 3), synced
    to the venue's tempo, with a few styles. Dancing lifts social and fun, costs
    energy, and the floor around the player dances with them.
11. **Order through the real wallet.** At the bar, the bar panel (the counter
    pattern, on Lane 5's system) lists the menu; buying runs the one purchase
    path; the drink is in hand only after the wallet answered.
12. **Attend the event.** At the event's start the lights drop, the screens
    switch to the act's name, the headliner comes on, the crowd turns to the
    booth. Being there for the start is the moment.
13. **Leave and get home.** Out through the door (no fee to leave), Small Hours
    for food, then the taxi rank or the night bus. The next morning's needs show
    the night honestly.

## 6. Night lighting: a different atmosphere, not a dark overlay

From `docs/research/nightlife.md`, by tier:

- **Model.** Very low blue-violet ambient; the light comes from the place:
  emissive signs, lit windows, awning undersides, string lights, bollards, lamp
  pools on the ground. Fog dark blue for depth and halos.
- **Low tier.** Emissive and decals only. No post. Lamp pools as ground decals.
- **Mid and high tiers.** Bloom on emissives only (threshold so a white wall
  never glows), via three's own `UnrealBloomPass` (no new dependency; Lane 2's
  pipeline absorbs it when it lands). Wet road: roughness lowered and one
  instanced draw of vertical reflection streaks under every emissive near the
  camera. High tier adds two to four real point lights nearest the camera.
- **Signs.** Drawn by us to a canvas from each brand's mark and name, one
  texture per sign, emissive. One tube in ten flickers on the high tier.
- **Day.** The same scene with the sun up: signs off, shutters down, paint and
  metal read. One quarter, two atmospheres.

## 7. Performance budget

- Quarter exterior: under 140 draw calls at the hero view; buildings and props
  instanced or merged by material; every bulb on the street in one instanced
  draw; every reflection streak in one.
- Club interior: under 120 draw calls; light show in shader uniforms, not lights.
- Bloom at half resolution; off on low. Measured CPU cost reported (no frame
  rate claimed without a device).

## 8. Data shapes (summary)

```ts
interface NightVenue {
  id;
  name;
  kind: 'club' | 'rooftop' | 'live' | 'music-bar' | 'late-food';
  brandId?;
  street: 'lantern-parade' | 'late-lane';
  line;
  tagline;
  palette: { primary; secondary; accent; ink; paper };
  mark: BrandMark;
  hours: { opens; closes; lastEntry? };
  capacity;
  entry: { doorMinor; groupCap; dress: 'any' | 'no-sleepwear' | 'smart'; refuseWobbly };
  menu: readonly NightMenuLine[];
  staff: readonly NightStaff[];
  music: string;
}
interface EventSeries {
  id;
  venueId;
  name;
  line;
  weekday;
  starts;
  ends;
  genre;
  entry: { kind: 'door'; priceMinor } | { kind: 'ticket'; priceMinor; allocation };
  acts: readonly string[];
}
interface NightEvent {
  id;
  seriesId;
  venueId;
  day;
  starts;
  ends;
  actId;
  entry;
}
interface NightTicket {
  eventId;
  day;
  paidMinor;
  requestId;
}
```

## 9. Who builds what

| Piece                                                                                                                           | Lane    |
| ------------------------------------------------------------------------------------------------------------------------------- | ------- |
| Venues, events data, entry rules, sim events, ticket intent and server, quarter exterior, club interior, venue and event panels | **13**  |
| District placement in the city, roads, the night render pipeline it plugs into                                                  | 2       |
| Building kit for the quarter's blocks (swap-in)                                                                                 | 10      |
| Brand entries for Thin Air, Loud Neighbours, Small Hours in the bible; sign atlas                                               | 11      |
| Dance clips (three styles), bar lean, sit-at-booth, cheer                                                                       | 3       |
| Club music loops, muffled bass, crowd bed, door swell                                                                           | 16      |
| Crowd routines at night, groups arriving, queuers                                                                               | 17      |
| The phone's "Tonight" card                                                                                                      | 4       |
| Map pins, event badges, the "Go" journey                                                                                        | 15      |
| Taxi rank and taxis                                                                                                             | 12      |
| Night bus and stop                                                                                                              | 14      |
| Staff costumes on their routines                                                                                                | 7 and 1 |

## 10. Humour lines (door and bar, twelve words or fewer)

- "Not in pyjamas. Home is that way."
- "Ticket only tonight. The band insisted."
- "Full. One out, one in. You're the one in, soon."
- "You look tired. Water's on us."
- "Group of nine? Pick your six best friends."
- "Smart only up top. The view dressed up, so must you."
- "Doors at seven. The band is late. Bands are late."
- "Last entry was three. The night is going home."

## 11. Acceptance tests

- `programmeFor` returns the same nights for the same day and seed, and a ticketed
  night never books an act from another venue.
- `buyTicket` debits exactly the content price, refuses when short with the exact
  shortfall, refuses a sold-out or past night, and a repeated `requestId` moves no
  money.
- `checkEntry` refuses sleepwear at The Deep End, non-smart at Thin Air, a group
  over the cap, a guest with no ticket on a ticketed night, and anyone after last
  entry; it charges the door price exactly once.
- The server refuses a malformed `buyTicket` (zod) and never reads a price from
  the client.
- Screenshots at 844x390, 780x360, 1180x820 and 1440x900 of the corner by night
  and by day, Late Lane by night and the club floor, each beside its reference in
  `docs/screens/nightlife/`.
- Naming guard green: no real brand, venue, artist or game named.
