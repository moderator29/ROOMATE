# ROOMATE — The fifteen missing systems

Agent A8, 2026-12-05. Commissioned by `docs/global/01-MISSING-SYSTEMS-BRIEF.md`
section 1. Gates and provenance tags per `CORE_GAMEPLAY.md`.

The founder listed fifteen gameplay areas the design did not cover. Each one
is below, in the founder's order, with: what the player does moment to moment,
the loop and why it rewards, multiplayer, connections, data, cost, and a gate.
Where a system has a document of its own, the full treatment is there and this
file carries the verdict and the pointer.

**Nothing here is built until the founder approves the Clean Demo.**

---

## Cost scale used throughout

| Tag | Meaning, at one experienced full-time developer, art excluded |
| --- | ------------------------------------------------------------- |
| XS  | under a day                                                   |
| S   | 1 day to 1 week                                               |
| M   | 2 to 4 weeks                                                  |
| L   | 5 to 10 weeks                                                 |
| XL  | 3 months or more                                              |

---

## 1. Pets and animal companions

**Verdict: build it. Gate 2. Cost M including art. The best value item on the
list.** Full design in `PETS_AND_VEHICLES.md` part one.

In short: a household-owned pet with three needs, five verbs and per-player
affection, running on the same AI loop as the raccoons at a quarter of the
triangle cost. It generates mess in shared space, so it is an argument
machine, and the pet physically following its favourite roommate is the
clearest status symbol the game can show.

---

## 2. Vehicles and personal transport

**Verdict: build travel as a choice, not as driving. Gate 2, cost S. Do not
build open-world driving (XL, and a second game).** Full design in
`PETS_AND_VEHICLES.md` part two.

In short: a transport sheet where every trip trades time against Coins against
energy, five modes, personal ownership with upkeep, group travel, and a parked
scooter that other players can interfere with.

---

## 3. Weather, seasons and environment

**Verdict: build the three-consequence slice in Gate 2 (cost S); seasons
later (cost M).** Full design in `EVENTS_AND_QUESTS.md` section 5.

In short: weather is wallpaper unless it changes what the player does. It does
three real things — it decides whether the washing dries, it drives the bills,
and it prices the transport table. Build those three or do not build weather.

---

## 4. Family and life relationships

**Verdict: build visits, birthdays and celebrations. later, cost M. Keep it to
the audience and rating, exactly as the founder instructed.** Full design in
`NEEDS_AND_EMOTIONS.md` section 5.

In short: not a family tree, a **guest list**. People visit, they are in the
flat for a sim day with needs and opinions, they react to the state of the
place, and they score the visit. It is the only system that gives cleanliness
an audience from outside the household.

Explicitly out of scope, per the founder: romance, dating, marriage,
pregnancy, children, ageing, death. Not a narrowing of the instruction — the
instruction as given.

---

## 5. Construction and property development

**Verdict: build renovation, not construction. later, cost M. Free-form
building is XL and it is the wrong game.** Full design in
`HOUSING_AND_PROPERTY.md` section 6.

In short: authored room variants (knock through, convert the laundry) and
redecoration (floor kind, wall colour), swapped in as data over the base flat.
Delivers "I changed my home" with no runtime geometry, no dynamic navmesh, no
frame-budget risk and no moderation problem.

---

## 6. Creativity and hobbies

`Gate 2` for the pattern and two hobbies; `later` for the rest.
**Proposal**, cost M.

### What the player does

Sit at the desk with the guitar, the sketchbook or the laptop. Tap the verb.
The raccoon plays a loop, a progress ring fills over 30-60 sim minutes, and at
the end something exists that did not exist before: a drawing on the wall, a
tune other raccoons can hear, a plant that grows over days.

### The loop and why it rewards

Spend time → make a thing → **the thing is in the flat** → it raises sanity
for everyone who sees it, it can be sold, and it can be given away.

The reward is the artefact. This is the only system in ROOMATE where time
converts into a permanent, visible, personal object in shared space, and that
makes it the natural counterweight to a game otherwise made of chores and
bills. A player who hates the rent treadmill can be the one who makes things.

### The hobbies

| Hobby      | Object           | Produces                                                | Skill      | Gate   |
| ---------- | ---------------- | ------------------------------------------------------- | ---------- | ------ |
| Drawing    | Desk, sketchbook | A framed picture for the wall                           | Creativity | Gate 2 |
| Plants     | Pot, windowsill  | A plant that grows over sim days, raises sanity         | Patience   | Gate 2 |
| Music      | Instrument       | A tune: raises sanity in earshot, raises noise at night | Creativity | later  |
| Baking     | Cooker           | A cake: a shareable food item, a party requirement      | Cooking    | later  |
| Collecting | Shelf            | A set with a completion bonus                           | —          | later  |
| Writing    | Laptop           | A publishable piece, which is also a freelance job      | Creativity | later  |

### Multiplayer

The artefact is the social object. A picture you drew hangs where everyone
sees it; a tune plays in the room; a cake is eaten by somebody else. **A gift
is a relationship credit with a physical form**, and gifting a made thing
should be worth more than gifting a bought thing. Quality scales with skill,
so a high-Creativity raccoon's gifts are genuinely better.

### Connections

Needs (sanity), skills, housing (wall and shelf slots), economy (sellable),
social (gifts), parties (a cake is a requirement), events (a competition).

### Data

```
Artefact { id, kindId, madeByPlayerId, madeOnDay, quality: 0..100,
           placedAtObjectId?, givenToPlayerId? }
HobbyDef { id, objectKinds[], minutes, skillId, producesKindId, needDeltas }
```

### Cost

The hobby pattern plus two hobbies: M, about three weeks, of which the
artefact-placement system is most of it. Each further hobby after that: S,
mostly art and content.

### What not to build

A freehand drawing tool. Player-drawn images are user-generated content in a
global game with unknown ages, and that is a moderation problem, not a
feature. The drawing hobby produces one of a set of authored pictures, with
quality deciding which. Say this clearly to the founder; it will be asked.

---

## 7. Sports and competition

`later`. **Proposal**, cost M for the indoor version, L for anything outdoor.

### The honest assessment

Sport in a life sim is usually either a mini-game bolted on, or an idle timer
called a sport. Neither is worth much. But ROOMATE has a strong, cheap version
available: **the household competition**, which `VISION.md` section 8 already
lists ("cooking challenges, cleaning competitions, household competitions").

### What the player does — the household competition

A competition is declared (by a player, an event or the calendar). For a fixed
window — usually one sim day — a counter runs for every participant on an
existing verb: chores done, meals cooked, Coins earned, mess made. A live
leaderboard sits on the HUD. At the end, a winner, a prize and a title worn on
the nameplate for a week.

### The loop and why it rewards

Opt in → the thing you were already doing now has a scoreboard and an opponent
→ you do more of it → you win or you lose publicly → a title that everyone can
see until the next one.

Why it rewards: it is **zero new verbs**. It takes the game's existing actions
and gives them stakes against a named person. That is the cheapest competitive
content a multiplayer game can make, and it is the correct answer to "sports".

### Physical sport — later, cost L

Football in the park, a gym, a running route. Each needs an outdoor venue, new
animation, a new control scheme and a physics approximation the stack has
deliberately excluded (`CLAUDE.md` section 7: no physics engine). The nearest
buildable thing is a **rhythm-and-timing mini-game** at a gym object — three
taps on a beat, an energy cost, a fitness stat — which is M and honest about
what it is.

### Multiplayer, connections, data

Competitions are server-scored from existing sim counters. Data is
`Competition { id, metric, startDay, endDay, participants, scores, prize }` —
about a hundred lines of sim. Titles connect to nameplates, leaderboards
(`docs/global/10-ECONOMY-AND-RANKINGS.md`) and the profile record.

**Verdict: build household competitions in Gate 2 (cost S, excellent value).
Treat physical sport as later and probably never.**

---

## 8. Media and content creation

`later`. **Proposal**, cost M, and it is more interesting than it sounds.

### What the player does

The in-game phone (already designed in `VISION.md` section 8) has a Social
app. The player takes an in-game photo — the camera pulls out, a frame appears,
they aim at their flat, their pet, their party, their friend — and posts it.
Other players in the game see it in their feed. Posts get reactions. Reactions
become followers. Followers unlock things.

### The loop and why it rewards

Do something worth showing → photograph it → post → other real players react →
followers → a sponsorship that pays Coins, or a cosmetic only available at a
follower tier → which makes you want something worth showing.

Why it rewards: it is the only loop in the game that pays you for **what your
flat looks like**, which means it pays for furnishing, hobbies, pets and
parties all at once. It is the retention multiplier on every other system.

### Why it is dangerous

A player-populated feed is user-generated content. Even with no text, an
in-game camera can frame things people should not be shown, and a follower
count is a harassment surface. It needs: no free text (authored captions
only), report and block on every post, a server-side moderation queue, and
rate limits. That is **a product area with staff**, not a sprint.

### The safe version — `Gate 2`, cost S

**The photo album, without the feed.** The camera, the frame, the shot saved
to a personal album, shareable only with accepted friends. It is 80% of the
joy (people love photographing their homes), it has almost none of the risk,
and it can be built in a week. The feed can follow once moderation exists.

### Connections, data

Camera reuses the existing R3F render target. `Photo { id, takenByPlayerId,
takenOnDay, venueId, thumbnailUrl }`. The thumbnail is the only new storage
cost, and it should be capped hard — 256 px, 20 per player.

**Verdict: build the album in Gate 2. Hold the feed until there is
moderation. Streaming, influencer careers and video are `later` and should
not be attempted at all before the game has a population.**

---

## 9. Emergency and public services

`later`. **Proposal**, cost S for the right version, L for the founder's full
version, and the full version is not recommended.

### The honest assessment

Fire services, police, ambulances, road accidents and emergency response
missions are a **city game**. They need a city, vehicles, outdoor navigation
and incident simulation, and they put the player in a uniform rather than in
a flat. That is `JOBS_AND_ECONOMY.md`'s job system taken to an extreme the
rest of ROOMATE will not support, and it is L to XL.

Worse, emergencies in a comedy life sim are tonally risky. A kitchen fire is
funny. An ambulance is not.

### The version that fits — the household emergency, `Gate 2`, cost S

Keep emergencies **inside the flat**, comic, recoverable, and resolved by the
players present.

| Emergency    | Trigger                                  | The loop                                                       |
| ------------ | ---------------------------------------- | -------------------------------------------------------------- |
| Kitchen fire | Cooking unattended past a timer          | Grab the extinguisher object, or it spreads and costs a repair |
| Flood        | Washer broken and used, or a tap left on | Mop it, or cleanliness crashes and the floor needs replacing   |
| Power cut    | An event, or too many appliances at once | Find the fuse box in the hall, or the evening is dark          |
| Lockout      | A prank, or nobody has the key           | Wait, call a locksmith for Coins, or climb the balcony         |

**What the player does:** an alarm, a visible hazard in the room, a timer, and
one or two objects that fix it. Everybody present can help; helping is
relationship credit; ignoring it writes a memory.

**Why it rewards:** it is the only time the four players are forced to
co-operate **immediately**, with a clock, and it takes thirty seconds. It is
the game's action beat.

**Data:** `Hazard { id, kindId, atObjectId, startedOnDay, severity,
resolvedBy[] }` — essentially an event with a position and a timer.

**Connections:** events, repairs, cleanliness, memory, skills (Handiness
resolves faster), insurance (a Coin sink that pays out, `later`).

### Public services as background

A fire service that arrives if a fire is not put out — as an AI raccoon in a
hat who charges the household a call-out fee — is a good, cheap consequence
and does not need a city. Cost XS on top of hazards.

**Verdict: build household emergencies. Do not build emergency careers.**

---

## 10. Community and neighbourhood governance

**Verdict: build house rules and voting at flat scale (Gate 2, cost S,
excellent). Do not build neighbourhood associations (later, L, governance
without the governed).** Full design in `SOCIAL_AND_MULTIPLAYER.md` section 8.

In short: a flat can vote rules into existence — quiet hours, fridge sharing,
an enforced rota, equal shares — and each rule changes the simulation. It is
the only system where players change the rules of the game they are in, and
the machinery is about 200 lines because the house meeting already exists.

---

## 11. Moving and storage

**Verdict: build personal storage with a breakable chest in Gate 2 (cost S).
Moving home is later (cost L) and it is mostly glue over other systems.** Full
design in `DAILY_LIFE.md` section 6.

In short: a private chest in your bedroom with a capacity is what makes "mine"
and "ours" a decision rather than a label — and making the lock breakable,
loudly, at night, with a trace, turns storage from furniture into a game.

---

## 12. Household management

**Verdict: three of the six items are the same feature. Build the pantry
(Gate 2, M), repairs (Gate 2, S) and the shared shopping list (Gate 2, XS).
Cleaning schedules and roommate responsibilities are the chore board, which is
Gate 1. Do not build a budgeting UI.** Full design in `DAILY_LIFE.md`
sections 4 and 5.

In short: the pantry is the important one. It turns the fridge from an
infinite hunger button into owned, spoiling, stealable objects, and it is the
engine of the game's central joke — the speech bubble on the founder's own HUD
board says "Hey! That's my food!", and today there is no food for it to be
about.

---

## 13. Entertainment and leisure

`Gate 2` for in-flat leisure; `later` for venues.

### The honest assessment

The founder's list — cinemas, arcades, bowling, clubs, amusement parks,
concerts, gaming lounges, group outings — is **eight venues, each needing art,
a venue scene and an activity**. At roughly two weeks of art and a week of
design each, that is about six months, and each one is visited for five
minutes.

The in-flat version costs a fraction and is used every session.

### In-flat leisure — `Gate 2`, cost S

The sofa, the TV and the console already exist as object kinds. What is
missing is that they are **single-player timers**. Make them shared:

| Activity    | Shape                                                                     | Reward                                                                |
| ----------- | ------------------------------------------------------------------------- | --------------------------------------------------------------------- |
| Film night  | Everyone on the sofa for an hour, blocks the living room                  | High sanity for all, a shared memory                                  |
| Couch co-op | Two players, a shared score on the TV                                     | Social and sanity, a bragging title                                   |
| Music on    | Anyone can start it, everyone in earshot gains sanity, raises night noise | Cheap, ambient, and a source of argument                              |
| Balcony sit | Two players, quiet, long                                                  | The highest sanity-per-minute in the game, but it costs the most time |

The pattern is the shared-activity pattern from
`SOCIAL_AND_MULTIPLAYER.md` section 7: a shared object, a participant list, a
duration, and a reward that improves with each extra participant. Build the
pattern once and all four are content.

### Venues — `later`, cost L for three

If venues are built, build **three, not eight**, and pick the three that
support activities the flat cannot: a cinema (large group, scheduled
showings, a reason to meet at a time), an arcade (short competitive sessions
with a leaderboard), and a park (free, outdoors, the default meeting place and
the cheapest to build). Bowling, clubs, amusement parks and concerts are the
same loops in more expensive rooms.

**Why group outings reward:** they are a reason to agree a time with real
people. A scheduled 20:00 showing that four friends travel to is the strongest
session-scheduling tool a social game has. That is worth one venue.

### Data

`LeisureActivity { id, objectKinds[], minParticipants, maxParticipants,
minutes, perParticipantBonus, needDeltas }`. Same table as shared activities;
there should not be two systems.

---

## 14. Knowledge and discovery

`later`. **Proposal**, cost S for the right version.

### The honest assessment

Libraries, museums, galleries and cultural centres are venues where the player
reads text. In a game played on a phone in short sessions, about raccoons,
with twelve-words-per-line copy rules, a reading venue will not be used. As
written this is the weakest item on the founder's list.

But there is a real and valuable system hiding inside it, and it is already
half-built: **collections**.

### Collections — `Gate 2`, cost S

The flat already has shelves. Give the world findable objects: odd things in
cupboards, things the pet brings in, things found while travelling, things
given by visitors. Each belongs to a set. A completed set, displayed on a
shelf, gives a permanent small bonus and a title.

**What the player does:** finds a thing, recognises it is part of a set, puts
it on the shelf, sees the gap.

**Why it rewards:** gaps. A visible incomplete set is the most reliable
retention mechanic that exists, it costs almost nothing, and it gives the
player a reason to open cupboards they have no other reason to open.

**Multiplayer:** sets are personal, items are tradeable within a household,
and a duplicate is a natural gift. Another player's completed shelf is both an
advertisement and a provocation.

**Data:** `CollectionSet { id, itemIds[], bonus, title }`,
`OwnedItem { playerId, itemId, foundOnDay, foundAtVenueId }`.

### Learning and discovery rewards — `later`, cost S

Keep the discovery framing but attach it to **skills**, which already exist in
`CHARACTER_SYSTEM.md` section 5: a book object in the flat gives skill
progress for a time cost, which is the "library" fantasy at zero venue cost.
If a library venue is ever built, it is a faster book.

**Verdict: build collections. Build the book object. Do not build museums.**

---

## 15. Personal businesses and entrepreneurship

**Verdict: build the market stall (later, cost M). Do not build the full
business sim (XL, and the largest exploit surface in the project).** Full
design in `JOBS_AND_ECONOMY.md` section 7.

In short: a single-room, stock-only, no-staff stall in the neighbourhood gives
nine-tenths of the "I own a business" fantasy at a twentieth of the cost.
Hiring real players, staff rosters, escrowed wages and a transaction economy
need an economy team and an admin panel to police them, and they open
real-money trading. If the stall is popular, that is the evidence that funds
the full version.

---

## 16. The whole list, ranked by value per unit of cost

Highest first. This is the build order recommendation.

| Rank | System                              | Gate   | Cost      | Why here                                              |
| ---- | ----------------------------------- | ------ | --------- | ----------------------------------------------------- |
| 1    | Pantry and food ownership           | Gate 2 | M         | Makes the game's central joke mechanical              |
| 2    | House rules and voting              | Gate 2 | S         | Players change the rules; almost free                 |
| 3    | Household competitions              | Gate 2 | S         | Stakes on existing verbs, zero new mechanics          |
| 4    | Pets                                | Gate 2 | M         | Shared responsibility, visible favouritism, cheap NPC |
| 5    | Household emergencies               | Gate 2 | S         | The game's only forced-co-operation beat              |
| 6    | Collections                         | Gate 2 | S         | Gaps retain players; shelves already exist            |
| 7    | Transport as a choice               | Gate 2 | S         | A real trade-off made many times a session            |
| 8    | Personal storage, breakable chest   | Gate 2 | S         | Makes "mine" a decision                               |
| 9    | In-flat shared leisure              | Gate 2 | S         | The release valve in a game made of friction          |
| 10   | Repairs and object condition        | Gate 2 | S         | Behaviour-caused costs; gives Handiness a job         |
| 11   | Photo album                         | Gate 2 | S         | Pays for furnishing; low risk without the feed        |
| 12   | Weather, three consequences         | Gate 2 | S         | Only if the three consequences ship with it           |
| 13   | Hobbies and artefacts               | Gate 2 | M         | Time becomes a permanent visible object               |
| 14   | Visits, birthdays, celebrations     | later  | M         | Gives the flat's state an outside audience            |
| 15   | Renovation                          | later  | M         | "I changed my home" without runtime geometry          |
| 16   | Moving home                         | later  | L         | Mostly glue; strong progression beat                  |
| 17   | Market stall                        | later  | M         | The cheap version of the business fantasy             |
| 18   | Three venues (cinema, arcade, park) | later  | L         | Group outings schedule real sessions                  |
| 19   | Seasons and festivals               | later  | M         | Build when there is a live game to run them for       |
| 20   | The social feed                     | later  | M + staff | Needs moderation before it can exist                  |

---

## 17. What each system needs before it can start

| Prerequisite                          | Blocks                                                    |
| ------------------------------------- | --------------------------------------------------------- |
| Persistent identity and save (Gate 2) | Everything in this file, without exception                |
| The AI decision loop (Gate 2)         | Pets, visits, social initiation, emergencies with AI help |
| Memory and relationships (Gate 2)     | House rules, competitions, gifts, visits                  |
| A second venue (Gate 2)               | Transport, jobs, shops, collections found abroad, outings |
| Inventory (Gate 2)                    | Pantry, collections, hobbies, storage, moving             |
| Moderation (unstaffed today)          | The feed, free text, player-to-player transfers           |

The first row is the whole message of this document set: **Gate 2 is not a
feature gate, it is a prerequisite gate**, and the right next prompt after the
Clean Demo is approved is identity and persistence, not content.

---

## 18. The three systems not worth building, and why

### 18.1 Free-form construction and property development

XL, and it turns the repository's best asset — the flat as validated data —
into a runtime geometry editor with dynamic navmeshes, dynamic collision and
a server-side validation problem. It also solves the game: a player who can
build a second bathroom has removed the contention the comedy depends on.
Renovation by authored variant delivers the feeling for M.

### 18.2 Full personal businesses with hired staff

XL, three to four months, and it is the largest exploit surface in the
project. Player-to-player wages mean escrow, disputes and real-money trading,
which need moderation staff and an admin panel before the first line is
written. The market stall delivers the fantasy for M, and if it proves popular
that is the evidence for funding the rest.

### 18.3 Emergency and public service careers

A fire service, police and ambulances require a city, outdoor navigation,
vehicles and incident simulation, and they take the player out of the flat and
out of the tone. They are a different game wearing ROOMATE's art. Household
emergencies — a kitchen fire, a flood, a power cut, resolved by the people in
the room in thirty seconds — cost S and are better for ROOMATE than the full
version would be at twenty times the price.

A fourth, honourable mention: **open-world driving**. XL, the single biggest
threat to the 30 fps floor on a 2021 mid-range Android, and travel-as-a-choice
is a better fit for a game played in portrait on a phone.
