# Recreation and activities

Lane 18, 14 December 2026, late night. The brief is the founder's §11 of
`docs/refs/chat-prompts/2026-12-14-next-gen-research-links-more-agents.md`, read in
full. His three lines that govern this file:

- "The world must offer more than shopping and travelling."
- "Parachuting should be an actual experience with a proper start, animation,
  camera, descent and landing, not a button that plays a random animation."
- "Prioritise activities that can be integrated properly with the existing gameplay
  architecture." And from §12: "Do not use an instant-complete action where the
  character is supposed to physically perform something."

The one-line test from `docs/BUILD-FLOW.md` holds for every activity: would anyone
tell this is a life-sim from this frame? A gym is a real gym with people sweating in
it, not a menu with a dumbbell icon. The needs move underneath, and nobody notices.

## 0. What we are matching

- **City and park:** `docs/refs/benchmark/2026-12-14-quality-bar/ref-skyline-boulevard.jpg`
  (the park beside the road) for The Green; the Tower Quay skyline on its edge.
- **Commercial and indoor:** `high-gen/ref-board-commercial-plaza.jpg` for the sports
  centre front, the bowling alley and the arcade in the plaza complex.
- **Night:** `high-gen/ref-board-nightlife.jpg` for floodlit courts, the arcade's glow
  and rooftop events.
- **Architecture:** `high-gen/ref-modern-duplex-street.jpg` for the sports centre and
  pavilions: flat roofs with thin dark parapets, timber-look cladding over charcoal
  stone, big black-framed glazing you can see the pool through.
- Our own and unchanged: the approved raccoons, barefoot by default (the pool and the
  beach make that easy), the humour, invented names, no real brand anywhere.

## 1. The rules every activity keeps

1. **Pay at the door, before anything starts.** The price is read from content, the
   wallet takes it, and only then is the session marked paid. An unpaid session never
   starts, never moves a need and never pays a prize. A refusal leaves the purse as it
   was and says why in one sentence. (`sim/activity/session.ts`, `state/activity.ts`.)
2. **Integer minor units, announced after success.** A prize or a refund is credited
   through the wallet first, then shown. A joke never disguises an amount.
3. **Nothing completes instantly.** Every activity is a run of **beats**: each beat is
   a stretch of sim minutes at one prop, with one animation. The raccoon walks to the
   prop, performs the beat, and moves on. The session ends when the last beat ends.
4. **Needs move during the session, not at the end.** The session's whole effect is
   spread over its active minutes, the way a bed at the Mend is. Walking out early
   keeps what was earned so far and forfeits the finish bonus.
5. **A seeded outcome.** How well it went (rough, decent, great) is rolled from the
   save's seeded generator plus the player's skill, never `Math.random`. The same
   save gives the same result on every device, so the server can decide it later.
6. **Skills grow by doing.** Five skills, each from 0 to level 5: fitness, ball,
   bowling, reflex and sky. Each finished session adds practice. A higher level makes
   a great result likelier and opens the solo jump.
7. **People in the place.** Every venue has its staff on routines (Lane 22), citizens
   using it (Lane 17's crowd and Lane 1's people-in-a-place system), and other players
   on the same session (the roster on `PlaceRoom`).
8. **Hours, seats and weather are real.** A venue keeps hours; a slot has seats; an
   outdoor activity is refused in a storm with a line that points at an indoor one.
9. **Controls make no sound.** The world does: a ball on a backboard, a lane's pins,
   a plane's engine. Sounds are Lane 16's (`docs/design/SOUND.md`).

## 2. The ranked build order

Ranked by the founder's own rule: what integrates with the architecture we have first.
Each ranks on what it reuses (the Mend's session pattern, interiors as data, props
already built, the crowd) and on how much of the city it brings to life.

| Rank | Activity                       | Where                                      | Why this rank                                                                                                              |
| ---- | ------------------------------ | ------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------- |
| 1    | Gym workout                    | Sports centre (Tower Quay)                 | A session at props, like the Mend. Needs, skill, staff. Lane 11 lists a gym as a brand category. The Gym Bro lives for it. |
| 2    | Lane swim                      | Sports centre pool                         | Same building and desk as the gym; changing room, shower and lifeguard are interior-kit pieces.                            |
| 3    | Basketball shootaround         | The Green courts                           | Free, outdoor, no booking: the cheapest real activity; floodlights at night.                                               |
| 4    | Five-a-side football           | The Green pitch                            | Group play on the roster; ball physics is a simple kinematic ball, no physics engine.                                      |
| 5    | Tennis court hire              | The Green courts                           | Booked slot, two to four players, split hire.                                                                              |
| 6    | Jog loop and outdoor gym       | The Green                                  | Reuses `outdoor-gym`, `drinking-fountain`, `park-bench`. Free.                                                             |
| 7    | Picnic                         | The Green lawn                             | Reuses `picnic-table`; food from the larder. Social, free.                                                                 |
| 8    | Parachuting, tandem then solo  | Drop zone at the airport district          | Its own full experience (§4.10). Needs Lane 1's airfield and a plane.                                                      |
| 9    | Bowling                        | Plaza complex (with Lane 20)               | Booked lane, scoring, shoes. Reuses `queue-belt`, `reception-desk`.                                                        |
| 10   | Arcade                         | Plaza complex                              | Reuses `arcade-cabinet`, `pool-table`, `foosball`. Prize tickets.                                                          |
| 11   | Cinema showing                 | Mall cinema (Lane 20 lobby, Lane 11 brand) | Fixed showtimes on the sim clock; seats; the auditorium is ours.                                                           |
| 12   | Beach day and paddleboard hire | Saltmere waterfront                        | Needs the waterfront district and water rendering from Lane 2.                                                             |
| 13   | Rooftop events                 | Tower Quay rooftops (Lane 10)              | Weekly programme: rooftop cinema, sunset yoga, a barbecue. Lane 13's Thin Air lounge stays Lane 13's.                      |

The framework (§6) is built first and every activity above is data on it. Parachuting
adds one pure phase machine of its own.

## 3. The flow every activity shares, step by step

Nothing is skipped. The lane that builds each screen or scene is named.

1. **Discover.** The map (Lane 15) shows the venue under Recreation with its hours and
   price. The phone's activity card lists what is open now and the next showtime.
   Walking past, the venue is alive: people on the court, swimmers behind the glass.
2. **Arrive.** Walk, bus, cab (Lanes 14, 12). Arrival at the venue's door or the
   park gate.
3. **The desk or the gate.** A side sheet (Lane 18 panel on Lane 5's design system
   v2): name, one line, hours, price, how long, seats left in the next slot, what it
   does for you in plain words ("Tiring. Good for the head."). One action: **Book**
   (or **Play** where it is free and walk-up).
4. **Pay.** The wallet takes the price. The button shows a waiting state. Only after
   the wallet answered does the sheet say "You're in". A refusal shows the gap
   ("You're 6 short") and keeps the balance.
5. **Get ready.** The beat list starts: changing room, locker, shoes, harness. Each is
   a beat at a prop with an animation, never a fade to black.
6. **Do it.** Beats in order. The player can watch, move the camera, or take a beat's
   small optional input (a shot, a bowl, a steer). A slim progress chip at the top
   edge shows the beat name and the time left; nothing sits in the middle of the
   screen.
7. **Finish.** The last beat ends. The sheet shows how it went (rough, decent, great),
   practice gained, and any prize, credited first and announced after.
8. **Leave.** Shower and change back where it applies. Out through the door.

**Leaving early.** Before the slot starts: a refund where the venue gives one, through
the wallet, announced after. During the session: allowed, no refund, the needs earned
so far stay, no finish bonus. A jump cannot be left after the plane has taken off.

## 4. The activities

Prices are in Coins against the economy that already exists: rent 1,200 a week, a
worked day about 264, the weekly surplus after rent about 645. Free things exist on
purpose: The Green is "free things to do when the jar is empty". Minutes are sim
minutes (one every 1.5 real seconds, `CLOCK.secondsPerSimHour`). Needs are the five we
have: hunger, energy, hygiene, social, sanity. Every number lives in
`packages/content/src/activity/activities.ts`; this table is the design, the file is
the truth.

### 4.1 Gym workout (sports centre)

- **Why go:** sanity up and the Gym Bro's respect. Builds fitness, which makes every
  sport go better.
- **What you do:** warm up on a treadmill, a set at the rack, a set on the cable
  machine, stretch on a mat. Each is a beat at its machine.
- **Who is there:** a desk attendant, an instructor walking the floor, two or three
  citizens on machines, other players.
- **Cost and pay:** day pass 18. No prize.
- **Effect:** over the session energy -16, hygiene -14, hunger -6, sanity +12; finish
  bonus sanity +4. Practice: fitness.
- **Props:** reception desk, turnstile, lockers, benches, treadmills, squat rack,
  plate tree, dumbbell rack, cable machine, mats, mirrors, water cooler, towel bin,
  wall clock, speakers, a rubber floor in zones, a fire exit sign.
- **Sounds:** treadmill belt, plates set down, a dropped dumbbell (rare), a fan.
- **Lines:** "The rack is free. Nobody trusts it." "Leg day. Your legs disagree."

### 4.2 Lane swim (sports centre pool)

- **Why go:** sanity and hygiene back after a shower; fitness.
- **What you do:** changing room, shower, enter by the steps, lengths, out, shower,
  change.
- **Who is there:** a lifeguard on the high chair, swimmers in other lanes, a class
  in the shallow end.
- **Cost:** 14. Effect: energy -12, hunger -6, sanity +10, finish bonus hygiene +10.
- **Props:** lockers, cubicles, showers, lane ropes, a tiled pool tank with real water
  (Lane 2's water material), steps and ladders, a lifeguard chair, a pace clock,
  kickboards on a rack, wet-floor signs, a first-aid point, the glazing to the street.
- **Sounds:** echo, splashes, a whistle, the drain gutter.
- **Lines:** "Walk, don't run. You know who you are."

### 4.3 Basketball shootaround (The Green courts)

- **Why go:** free, outdoor, social, ball skill.
- **What you do:** pick up a ball from the rack, shoot around, a game of first to
  eleven if others are there.
- **Who:** citizens shooting, a pickup game in the evening, players on the roster.
- **Cost:** free, walk-up, dawn to 22:00 under floodlights. Effect: energy -10,
  hunger -4, social +8, sanity +6. Practice: ball.
- **Props:** two hoops with nets, painted acrylic court with line decals, a ball rack,
  a fence, benches, a bin, a drinking fountain, floodlights.
- **Sounds:** dribble, rim, net swish, chain fence rattle.
- **Lines:** "Nothing but net. And a bit of fence."

### 4.4 Five-a-side football (The Green pitch)

- **Why go:** the biggest group activity; social above everything.
- **What you do:** team bibs from the pavilion, kick-off, two short halves, a
  handshake line.
- **Who:** up to ten on the pitch; citizens fill empty places so a lone player still
  gets a game; a park keeper.
- **Cost:** 6 each, a fifth of the 30 pitch hire for a side of five; walk-up kickabout is
  free when the pitch is not booked. Effect: energy -14, hunger -6, social +12,
  sanity +6. Practice: ball.
- **Props:** goals with nets, an artificial pitch with markings, corner flags, a
  pavilion with a bib basket, a ball bag, a dugout bench, floodlights.
- **Lines:** "Last one to the ball pays for the pitch. Kidding. Split."

### 4.5 Tennis court hire (The Green courts)

- **Why go:** a booked match with a friend; ball skill.
- **What you do:** rackets from the hut, a knock-up, a short set, collect the balls.
- **Cost:** 10 a player, two to a court, per half-hour slot. Effect: energy -12, social +8, sanity +8.
- **Props:** net and posts, court with lines, a court hut, a ball basket, a bench, a
  scoreboard flip card, a fence with a gate, floodlights.
- **Lines:** "Love means nothing here. Neither does your serve."

### 4.6 Jog loop and outdoor gym (The Green)

- **Why go:** free fitness, a lap of the lake.
- **What you do:** a lap of the resin path at a jog, pull-ups at the `outdoor-gym`,
  water at the `drinking-fountain`, stretch at a `park-bench`.
- **Cost:** free. Effect: energy -10, hunger -4, sanity +8. Practice: fitness.
- **Lines:** "The ducks are faster. The ducks are always faster."

### 4.7 Picnic (The Green lawn)

- **Why go:** social with no money spent; eat out of the larder.
- **What you do:** lay a blanket or take a `picnic-table`, eat, talk, lie in the sun.
- **Cost:** free. Effect: hunger +10 (the larder item eaten does the rest), social
  +10, sanity +8.
- **Lines:** "The wasps have also brought a picnic."

### 4.8 Bowling (plaza complex)

- **Why go:** a night out that is not a club; bowling skill.
- **What you do:** shoes at the counter, choose a ball, two frames each per beat,
  a score on the screen above the lane, return the shoes.
- **Who:** an attendant at the shoe counter, groups on other lanes, a snack bar.
- **Cost:** a lane for one game 32. Effect: social +10, sanity +8, energy -4.
  Practice: bowling. A strike streak in a great game pays a small house prize.
- **Props:** lanes with gutters, pinsetters, ball returns, ball racks, scoring
  screens, a shoe counter with pigeonholes, seating pods, a snack counter.
- **Lines:** "Gutter ball. The gutter thanks you for your support."

### 4.9 Arcade (plaza complex)

- **Why go:** quick, cheap, reflex skill, prize tickets.
- **What you do:** buy a card of credits, play cabinets (`arcade-cabinet`), the
  `pool-table`, the `foosball` table, cash prize tickets at the counter.
- **Cost:** 10 for a card. Effect: sanity +8, social +4, energy -2. A great run pays
  a small prize.
- **Lines:** "High score. Your thumbs would like a word."

### 4.10 Parachuting: a full experience (drop zone)

Not a button. A morning with a beginning, a middle and an end, with the camera doing
the work.

1. **Book at the drop zone desk** (airport district, beside Lane 1's airfield). Tandem
   380, solo 220 once sky skill is level 1 (a tandem gets you there). Hours 08:00 to
   18:00. Refused in wind or storm ("Wind says no. The wind is the boss here.").
2. **Briefing.** Sit on a bench before a whiteboard; the instructor walks the four
   points: arch, pull, steer, flare. A beat, with the instructor gesturing.
3. **Kit up.** Jumpsuit, harness, helmet, goggles: wearables on sockets (Lane 22's
   costume system), on the approved model, never a change to the T-pose. Barefoot
   becomes jump boots for this one activity, the way the building site gets safety
   boots.
4. **Walk out and board.** Across the apron to a small high-wing jump plane (Lane 19
   builds it to Lane 12's data shape). Climb in, sit on the bench.
5. **The climb.** A cabin camera: the city falls away through the window, the light
   changes, the altimeter on the instructor's wrist counts up. 2,400 m.
6. **The door.** The roller door goes up, wind noise floods in, the green light.
   Tandem: the instructor counts and you go. Solo: the player presses **Jump**.
7. **Freefall.** A chase camera beside and below the raccoon, arms out, ears flapping.
   The stick tilts the body a little; there is wind noise and nothing else. About 30
   seconds.
8. **Deploy.** Tandem: the instructor pulls at 1,000 m. Solo: the player pulls; the
   automatic opener fires at 700 m if they do not, so nobody is ever hurt. The canopy
   snaps open, the camera swings above and behind, and the noise drops to quiet.
9. **Under canopy.** Steer with the stick toward the landing target (a ring of
   panels on the field), against a seeded wind.
   About a minute. The city, the lake and the skyline below.
10. **Flare and land.** At low height a **Flare** button appears; tap it in the window
    and the landing is soft. Too early or never, and the raccoon rolls on the grass,
    unhurt and embarrassed. Distance from the target grades it.
11. **Pack up.** Gather the canopy, walk to the hangar, the instructor's high five.
12. **Certificate.** A card in the phone with the date, the grade and the landing
    distance. Sky practice; the first tandem unlocks solo.

- **Who:** desk staff, an instructor, a pilot, a packer in the hangar, other jumpers
  on the same load (the roster), spectators at the fence.
- **Effect:** sanity +20, social +6 over the session; energy -8. Finish bonus by
  grade. Never a need crash.
- **Props:** desk, briefing room with whiteboard and benches, kit racks, packing
  mats, hangar, the plane, windsock, landing target, spectator fence and benches.
- **Sounds:** engine climbing, the door, roaring wind in freefall, the canopy crack,
  quiet rustle under canopy, grass on landing.
- **Lines:** "Arch, pull, steer, flare. In that order, ideally." "The ground is
  undefeated. Today it was a draw."

### 4.11 Cinema showing (mall cinema)

- **Why go:** a date, a group, a sit in the dark. Social and sanity.
- **What you do:** a ticket for a showtime, snacks (Lane 11 counter, real wallet),
  find your seat, trailers, the film (an original title on the screen with a light
  that plays on the audience), credits, out.
- **Cost:** 24 a seat. Showings every two hours from 12:00 to 22:00.
- **Props:** a ticket desk, a snack counter, a lobby (Lane 20), an auditorium with
  raked seats, a screen, a projection port with its beam, aisle lights, exit signs.
- **Lines:** "Phones away. Yes, you. The raccoon with the phone."

### 4.12 Beach day and paddleboard hire (Saltmere)

- **Why go:** a trip, sun, the sea; the warm coast region.
- **What you do:** a towel on the sand, swim in the flagged zone, lie in the sun,
  hire a paddleboard from the hut and paddle along the shore.
- **Cost:** the beach is free; a paddleboard 25 an hour. Refused in rough sea.
- **Who:** a lifeguard tower with flags, holidaymakers, a hire-hut keeper, an
  ice-cream kiosk.
- **Props:** sand, towels, umbrellas, a lifeguard tower, flags, beach showers, the
  hire hut with boards in a rack, a kiosk, bins.
- **Lines:** "Sand in places sand should not know about."

### 4.13 Rooftop events (Tower Quay)

- **Why go:** a weekly event: rooftop cinema (Friday), sunset yoga (Sunday), a
  barbecue (Saturday). Social above all.
- **Cost:** 30 a ticket. On a Lane 10 roof terrace, by lift.
- **Note:** Thin Air, the rooftop lounge, is Lane 13's venue. Lane 18's rooftop
  events are community events on other roofs and never sell drinks.

## 5. Who builds what

| Piece                                                                                       | Lane     |
| ------------------------------------------------------------------------------------------- | -------- |
| Activity data, the session and parachute rules, the store, the panels, every activity scene | 18       |
| Sports centre shell, rooftop terraces                                                       | 10       |
| Sports centre interior (changing rooms, the pool hall shell) with the interior kit          | 7        |
| Placement of The Green's pitch, courts, lake and paths; water material; weather             | 2        |
| Staff on routines: desk, instructor, lifeguard, keeper, pilot, usher                        | 22       |
| Citizens using the place                                                                    | 17 and 1 |
| The jump plane (built to Lane 12's data shape)                                              | 19       |
| The airfield and drop zone placement                                                        | 1        |
| Mall cinema lobby and bowling unit                                                          | 20       |
| Cinema brand, snack counter                                                                 | 11       |
| Sounds                                                                                      | 16       |
| Map entries and filters                                                                     | 15       |
| Animations (§8)                                                                             | 3        |

## 6. Data shapes

All in `packages/content/src/activity/` (types, activities, tuning, copy) and
`packages/sim/src/activity/` (session, skill, parachute).

```ts
type ActivityId =
  | 'gym-workout'
  | 'lane-swim'
  | 'basketball'
  | 'football'
  | 'tennis'
  | 'jog-loop'
  | 'picnic'
  | 'parachute-tandem'
  | 'parachute-solo'
  | 'bowling'
  | 'arcade'
  | 'cinema'
  | 'beach-day'
  | 'paddleboard'
  | 'rooftop-event';
type SkillId = 'fitness' | 'ball' | 'bowling' | 'reflex' | 'sky';
type Grade = 'rough' | 'decent' | 'great';

interface ActivityBeat {
  id;
  label;
  minutes;
  prop;
  clip;
} // performed, never skipped
interface ActivityDef {
  id;
  name;
  line;
  venue;
  outdoor: boolean;
  priceMinor: number; // 0 is free
  hours: { opens; closes } | null; // minute of day, null is always open
  slot: { kind: 'walk-up' } | { kind: 'every'; minutes; from; until };
  seats: number; // per slot
  beats: readonly ActivityBeat[]; // minutes sum to the session length
  needs: Partial<Record<NeedKey, number>>; // over the whole session
  finishBonus: Partial<Record<NeedKey, number>>;
  skill: SkillId;
  practice: number;
  minEnergy: number; // too tired below this
  refundBeforeStart: boolean;
  prize: { minor: number; on: Grade } | null;
  requires: { skill: SkillId; level: number } | null;
  experience: 'timed' | 'parachute';
}

interface ActivitySession {
  activityId;
  requestId;
  bookedAt;
  startsAt;
  endsAt; // whole sim minutes
  endedAt: number | null; // left early, or landed
  priceMinor: number;
  paid: boolean; // set only after the wallet took the money
  settled: boolean;
}
type SessionStage = 'unpaid' | 'booked' | 'active' | 'finished' | 'settled';
```

The parachute's state is separate and runs inside an active jump session:
`JumpState { phase, phaseSeconds, altitude, vy, x, z, heading, deployed, flared,
wind, landing }`, stepped by `stepJump(state, input, dt)` with phases `briefing →
kit-up → board → climb → door → freefall → canopy → landed`. Tuning (altitudes,
terminal speed, canopy sink and forward speed, flare window, grading distances) is
`PARACHUTE` in content.

## 7. Multiplayer

- A session is joined per place: `PlaceRoom` is keyed by place id, so players at the
  same court are already in one room.
- Two client intents, zod-checked on the server: `joinActivity { activityId,
requestId }` and `leaveActivity { requestId }`. The server reads the price from
  content, debits, and broadcasts the roster for the slot. The client never sends a
  price. A repeated request id moves no money (the vehicle and ticket rule).
- Until the server path lands, the local game runs the same pure rules, exactly as
  the Mend does today.

## 8. Animations needed from Lane 3

Gym: treadmill run, squat with bar, cable row, stretch on a mat, drink from a bottle.
Pool: walk down steps, front crawl, tread water, climb out, towel off.
Ball: dribble, jump shot, catch, pass, kick, header (small), goal celebration, tennis
forehand, backhand, serve. Bowling: pick up ball, approach and release, wait,
celebrate, groan. Arcade: stand at cabinet with stick and buttons, lean over the pool
table and cue. Picnic: sit on the ground cross-legged, lie on back. Cinema: sit in a
raked seat, eat from a tub, laugh. Beach: lie on a towel, paddle standing on a board.
Parachute: sit on a plane bench, crouch at the door, exit, freefall arch (loop),
deploy pull, hang under canopy with toggles (loop, steer left and right), flare, soft
landing run-out, landing roll, gather canopy, high five.

## 9. Humour lines

Short, global, twelve words or fewer, never about money. They live in
`ACTIVITY_COPY` in content, and `humour.test.ts` checks their length.

## 10. Acceptance tests

- `activity.test.ts` (sim): booking refuses an unknown activity, a closed venue, a
  session already under way, a full slot, a short purse, a raccoon too tired, an
  outdoor activity in a storm, a solo jump without the skill; an unpaid session never
  becomes active and moves no needs; a paid one runs its beats in order and ends; the
  needs gained across the session add up to the activity's whole effect; leaving
  before the start refunds only where the venue does; leaving during keeps the gain
  so far and no bonus; settle grades from the seed and the skill and is the same for
  the same seed; settle twice is refused.
- `parachute.test.ts` (sim): phases run in order; nobody can jump before the door;
  the automatic opener always fires; a flare in the window lands soft; no flare rolls;
  steering moves the landing point; the same inputs give the same landing.
- `activity.test.ts` (content): ids unique, beats sum to the length, lines within
  twelve words, every price an integer, every prop named.
- `state/activity.test.ts` (client): the wallet is debited before a session is marked
  paid; a short purse refuses and moves nothing; a repeated request id charges once;
  completion pays a prize only after the credit; a refund lands in the purse.
- Each built activity: screenshots at the four sizes, by day and night where
  outdoors, in `docs/screens/activities/`, beside the references above.
