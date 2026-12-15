# THE DIRECTIVE: 2026-12-08

> **Superseded in part, 15 December 2026 (the founder's chat).** Every
> instruction in this file that asks for a cartoon, chunky, toy, low-poly,
> flat-colour or box-shaped look, or for a cartoon interface, is void. The
> world and the interface are realistic, modern and clean; only the raccoon
> characters keep their style. Low-poly kits may be used only far off in haze,
> never close to the camera. The standard is `docs/REAL-CITY.md`.

> This document outranks every other plan in the repository. `CLAUDE.md`
> still wins on rules; this wins on **level**. If a piece of work satisfies
> `CLAUDE.md` and does not reach the level set out here, it is not done.
>
> Read it with `docs/VISION.md` (what the game is) and `docs/STUDY.md`
> (what to learn from the references). This one says **how high**.

The founder's words, 8 December, after seeing a screenshot of the flat:

> what I'm seeing as screenshots is all the old looks all of it but just
> some button or flow addition … that's not it … I need something really
> legendary

That is the measure. A new control on an old screen is not progress. The
screens themselves change.

---

## 0. The thing we keep getting wrong

We have been shipping **additions**. A button here, a card there, a bar that
loses a row. Every one of them green, tested, screenshotted — and the game
still looks like the game did a week ago.

The founder is not asking for more additions. He is asking for the product
in section 3 to exist. The difference between those two is the whole gap
between where we are and where this is going.

**So: no more lone buttons.** A piece of work from here lands a _flow_ — a
thing a player starts, moves through, and finishes, with money or time or a
relationship different at the end of it.

---

## 1. The five requirements

Everything below serves these. They are the founder's own, in his order.

1. **Visual ambition.** Proper roads. Cars that look like cars. Architecture
   with detail. Interiors you can see into. Buildings with depth. Lighting,
   shadows, reflections, weather and atmosphere.
2. **Gameplay depth.** Every important button, object, building and place
   leads to a real interaction. Nothing on screen is decoration pretending
   to be a verb.
3. **Life simulation.** Money, employment, housing, shopping, travel,
   friendships, messages, relationships, routines — and the freedom to
   ignore all of it.
4. **Presentation.** Landscape gameplay. Premium menus. Character creation.
   2D _and_ 3D interfaces. Beautiful transitions. Camera controls.
   Navigation that is organised rather than improvised.
5. **Development discipline.** Coordinated agents, one persistent
   architecture, a frontend that improves continuously, and a real way of
   judging whether a feature is any good.

## 1.1 The distinction that changes the design

> the raccoons are selectable player characters, not the entire population

The raccoons are **who you can be**. The world is **everyone else**: other
kinds of people, animals, townsfolk, roommates, neighbours and companions
you befriend. We have been building a world made entirely of the player's
own species, and that is why it reads as a cast rather than a city.

This is already decided and dated in `docs/DECISIONS.md` ("the city has
people in it, and they are built like us"). It is now a requirement, not a
decision: **a street with only raccoons on it is unfinished.**

---

## 2. What to study, and the one rule about it

The founder sent a research document covering several published games and
several rendering techniques. **Their names are not written anywhere in this
repository** — `tools/guards/naming.test.ts` fails the build on them, and a
screenshot of a name is still the name. What follows is the content with the
names removed. That is not squeamishness: we learn techniques, we never
advertise where we looked, and we never ship anybody else's labels.

### A. The life-system benchmark

The deepest published life sim is worth studying for **systems**, not looks:

- **Build and buy.** Furniture catalogues, object placement, room design,
  household inventory.
- **Character creation.** Faces, glasses, clothing, hairstyles, accessories.
- **Managing worlds.** Neighbourhoods, choosing a household, discovering
  destinations.
- **Life management.** A phone, relationships, careers, needs, household
  information.

The single most transferable idea: an **action queue**. You click several
things and the character does them in order, and you can see the queue, and
cancel from it. Paired with context menus on objects, mood readouts and a
relationship panel, it means the player always knows what is happening and
what they can do next.

**Ours goes further:** context actions, a real phone, a wallet, live
messaging and a city economy behind it.

### B. Visual ambition in a modern urban life sim

Urban character interactions. Modern city environments. Deep character
creation. Residential interiors with real materials.

**The lesson, in one line:** character detail and environment detail have to
arrive together. _A beautiful character walking through an empty city is not
enough._ That sentence describes our build exactly, and it is why density
sits above modelling on every list we keep.

### C. A connected open world

City scale. Properties with interiors. A phone with services on it. Roads
with traffic. The point is not any one of those: it is that they are
**parts of one world**, and the player never feels a seam between them.

### D. City construction

Roads and intersections built properly. Building density. Stop treating the
world as one flat environment.

### E. Social worlds and virtual society

Personal spaces. Social venues. Player identity, spaces people make their
own, gatherings, friendships, and presence that persists when you log off.

### F. Rendering, for the frontend and environment lanes

Dynamic lighting, indirect illumination, reflections. Window reflections,
glass, atmospheric interiors. Wet streets, headlights, puddles, neon.
Warm interior light, shadow, material, depth. Emissive signage and glow.

**A technical note the founder made himself, and he is right:** those
references come from a desktop engine we do not use. We are a browser game
on WebGL 2. **Investigate the equivalent technique; never try to import the
engine feature.** A screen-space reflection, a baked light probe, an
emissive material and a bloom pass are all ours to have. Nothing in this
section is permission to add a dependency — `CLAUDE.md` §7 still stands.

---

## 3. The world to build

This is the product. Each item is a **flow**, and a flow is only done when a
player can walk the whole of it.

### A. Residential and urban life

Apartment towers. Estates. Penthouses. **Buildings you can see inside.**

The building system supports: ground-floor businesses · homes above ·
lifts and staircases · different tenants · shared facilities · rooftops and
balconies · entrances · visitor access · landlords and rent · maintenance
and repairs.

> A player should be able to see a building, approach it, enter it, access
> its floors and discover what is inside.

Each of those six verbs is a step we either have or do not. Today we have
"enter" for exactly one building.

### B. Commercial life and shopping

Supermarkets · malls · street markets · clothing shops · furniture
showrooms · electronics shops.

**The shopping flow, in full:**

> browse → inspect → select → purchase → pay → receipt → collect or arrange
> delivery → see the item in your inventory

**And for furniture, it does not end at the till:**

> purchase → delivery notice → a vehicle arrives → somebody unloads it →
> your character puts it somewhere → the room is different

**The world visibly reflects what the player has bought.** A television you
paid for is a television in your flat that you can switch on.

### C. Transport and travel

Road traffic · cabs and ride-hailing · air terminals · check-in and
boarding · rail stations · coach terminals.

**The travel flow, in full:**

> choose where → choose how → see the fare → pay → get a ticket → travel to
> the hub → board → a transition → arrive → carry on playing

> The player should not just tap a far-off place and magically appear there
> without any sense of having travelled.

(The founder's example named two real cities. Ours are invented and belong
to no country — `CLAUDE.md` §5 and `packages/world`'s neutrality guard.)

### D. Social and entertainment life

Clubs · restaurants · cinemas · events and parties · sports venues · parks
and recreation.

---

## 4. The architecture, which is the most important technical point here

> I don't want two agents independently building pretty screens that don't
> communicate. I want ROOMATE to have a shared foundation.

```
                      PLAYER EXPERIENCE
   landscape gameplay · HUD · menus · phone · map · camera
                              |
   +---------------+----------+----------+---------------+
   | World Engine  | Character Engine    | Life Systems  |
   | buildings,    | movement, animation,| needs, moods, |
   | roads,        | AI, interactions    | careers,      |
   | districts,    |                     | routines      |
   | places        |                     |               |
   +---------------+---------------------+---------------+
   | Social        | Economy Engine      | Travel Engine |
   | friends,      | wallet, purchases,  | cars, cabs,   |
   | messages,     | wages, bills        | terminals,    |
   | visits,       |                     | tickets       |
   | companions    |                     |               |
   +---------------+---------------------+---------------+
                              |
                     SHARED GAME STATE
   identity · inventory · location · transactions ·
   relationships · world events
                              |
                  PERSISTENCE AND SERVICES
   database · auth · APIs · multiplayer · economy
   validation · asset delivery
```

**Every major action talks to the same shared state.** The worked example,
which is the test of whether the architecture is real:

> A character buys a television.
>
> 1. the shop records the purchase
> 2. the wallet is debited
> 3. an order is created
> 4. a delivery is scheduled
> 5. the character gets a message
> 6. the delivery worker arrives
> 7. the furniture inventory updates
> 8. the television appears in the flat
> 9. the player can interact with it

Nine steps, six systems, one purchase. **If a feature cannot be drawn like
that, it is a screen and not a system.**

Our mapping today: `packages/sim` and `packages/world` are the engines,
`packages/content` is the tuning, `packages/shared` is the protocol, and the
Colyseus room is the shared state. The pieces exist. What is missing is that
most of them do not yet talk to each other across a single player action.

---

## 5. Money, properly

| System      | What a player does                       |
| ----------- | ---------------------------------------- |
| Wallet      | see the balance, receive, send           |
| Bank        | accounts, transfers, statements          |
| Employment  | apply, interview, work, get paid         |
| Freelancing | take a gig, finish it, get paid          |
| Housing     | rent, deposit, pay the landlord          |
| Shopping    | buy goods and services                   |
| Bills       | power, water, connection, the rest       |
| Travel      | tickets, fares, somewhere to stay        |
| Social      | send a gift, split a bill                |
| Business    | own a shop, employ somebody, take income |

**The phone is the central part of the game**, and the wallet lives on it.

Rules that do not bend, from `CLAUDE.md` and `docs/DECISIONS.md`:
money is the invented **Coin**, integers in minor units, no symbol and no
real currency; **nothing costs real money and nothing is a loot box**; every
price is resolved **server-side from its own data** and never travels on a
client message; every client message is validated with zod on the server.

---

## 6. Ranking and progression

> there should be ranking flow of things they should be level by level
> flows easily and sharp … make it interesting and competitive

Not yet designed. What is settled: it is **level by level**, it is legible
at a glance, and it is competitive between players. What it is **not**: a
paid tier, a loot box, or anything that sells an advantage.

This needs a design before it needs code. It is on the queue in
`docs/TODO.md` as its own item, not bolted onto something else.

---

## 7. The two notes on the current screen

Both from the founder, on the flat at 844x390, and both already queued:

1. **The quest card is too big and too loud.** It should be small, and it
   should use the same container, type and weight as the action pills
   beside it. It is a reminder, not an announcement.
2. **The right-hand stack of actions needs a different shape, and it needs
   to lead somewhere.** Those controls are where a player reaches to go to
   another part of the city, and at the moment they are three pills and a
   wheel that mostly plays an animation.

---

## 8. How we work from here

**Three agents.** Two build. The third — suggestions — **now builds what it
proposes**: it writes the feature, tests it, audits it, and hands it back
for the coordinator to commit and deploy to a preview. It is no longer a
notebook.

**What every lane owes on every piece of work:**

- A flow, not a button.
- The nine-step test in §4: name which systems it touches.
- Green `pnpm typecheck`, `pnpm lint`, `pnpm test` before it hands back.
- Frames at the four playing sizes, phone landscape first, **looked at**.
- Path-by-path commits. Never `git add -A`. Never a push: that is mine.

**What the coordinator owes:** every load-bearing claim verified in the code
before it is acted on or repeated. A lane that cites a file path that does
not exist has not checked its own work, and the finding is worth nothing
until somebody opens the file.

---

## 9. The one-line test for any piece of work

> Is this the game at the level in section 3, or is it last week's screen
> with something new on it?

If it is the second one, it does not ship.

---

# PART TWO: execution, 8 December

The founder's second message the same night. Part one says what to build.
This says **how the work is run**, and it is just as binding.

> Do not treat my messages as unrelated feature requests. Everything I have
> sent you … forms one connected product vision.

## 10. What ROOMATE is, said once more

A **premium, large-scale living virtual society**. Not a room simulator,
not a clone of anything. The experience combines:

- High-end character creation and expressive 3D characters.
- **Our own raccoons as the selectable characters**, alongside humans,
  animals and a diverse wider population.
- Active roads, cars, pedestrians, buildings, interiors, districts.
- Homes, shops, hotels, restaurants, terminals, places of study,
  entertainment, travel and social spaces.
- Daily activities, relationships, jobs, businesses, shopping, travel.
- A polished phone, wallet, messaging, social features, map, inventory and
  a connected economy.
- Landscape gameplay with the presentation of a premium console game.

> Do not copy another game's assets. Learn from its presentation, visual
> quality, interaction patterns, environment design and systems, then
> create ROOMATE's own identity.

## 11. The two agents, and what each owns

**AGENT 1 — WORLD, GAMEPLAY AND SIMULATION**

3D world and environment architecture · character movement, animation and
interaction · NPC behaviour and daily routines · roads, traffic, vehicles,
pedestrians, transport · buildings, interiors you can enter, multi-floor
navigation · jobs, activities, shops, travel, world simulation · wiring
world events into shared state.

**AGENT 2 — FRONTEND, UX AND EXPERIENCE**

Landscape interface and HUD · main menus, character selection and creation ·
phone, wallet, bank, messaging, social · map, inventory, profiles,
settings, navigation · transitions, feedback, animation, interface sound ·
visual consistency, usability, **continuous improvement**.

> Agent 2 must not become passive after completing assigned screens.

**Shared, and non-negotiable:** both agree the data contracts, interaction
events, component ownership and integration points **before** overlapping
work. Neither invents a system the other already has. Agent 1 supplies
stable functionality and events; Agent 2 finds the presentation in them.

**The third lane — suggestions — now builds.** It no longer keeps a
notebook. It writes the feature, tests it, audits it, and hands it back for
the coordinator to commit and put on a preview.

## 12. One shared architecture, agreed before parallel work

Shared game state · character and NPC models · world location and building
models · interaction and action definitions · economy and transaction
events · inventory and purchase events · messaging and notification events ·
API contracts and component ownership.

> Build around connected systems rather than disconnected demonstrations.

The television flow in §4 is the test, and the founder restated it with the
shop display and the player's confirmation at the front. **Ten steps, one
connected flow backed by shared persistent state — not ten screens
pretending to work independently.** The same thinking applies to jobs,
wages, rent, bills, shopping, lodging, transport, travel, friendship and
social activity.

## 13. A world that is actually alive

> Prioritise believable execution over a long list of inactive features.

A character physically does the thing: walks to the sink and washes a
plate, walks to a chair and sits, opens a door, goes to bed, walks to a
shop and comes back with something, travels to work and does the job,
turns to another character to talk to them.

NPCs have routines. Cars follow roads. Pedestrians use pavements. Buildings
are places. The world answers time, weather, light, location and activity.

## 14. Visual quality is assessed, never assumed

Judge, with a screenshot of **our own build** beside the reference:

character modelling, proportion, clothing, expression, animation ·
materials, texture, light, shadow, reflection · night glow, lit signs,
streetlights, lit windows · road markings, pavements, crossings,
junctions, traffic behaviour · façades, balconies, interiors, furniture,
detail · day-to-night, weather, particles, ambience · sound and the
atmosphere of a particular place · landscape HUD layout, type, spacing,
touch controls, transitions.

> Do not simply tell me that something looks premium.

## 15. The quality inspection: twenty checks, five groups

**A feature is not finished until it passes.** A screenshot can look
impressive while the interaction underneath is broken; **both have to pass.**

**Visual** — lighting, shadows, reflections and materials are right ·
environments are detailed and the art direction is consistent · buildings
have convincing depth and visible interiors · characters and objects have
polished animation.

**Gameplay** — actions produce real movement and animation · interactions
work in context · objects and places have meaningful function · players
know what to do without guessing.

**Frontend** — the landscape layout is composed · menus, buttons and panels
have a clear hierarchy · transitions, feedback and loading states are
polished · every control works under a thumb.

**World** — NPCs have believable routines · cars and pedestrians behave
coherently · places connect by actual navigation · day, night and ambience
work.

**Economy** — transactions are validated and persistent · purchases update
inventory and world state · jobs and rewards explain themselves · money
cannot be duplicated or lost through an interface error.

## 16. Money: one authoritative system

Every transaction carries a **unique id, a validated amount, a sender and a
receiver (or a system account), a type, a timestamp, a status**, is
**recorded persistently**, is **protected against duplicate payment**, and
**updates balances correctly**.

Jobs, wages, purchases, rent, bills, transfers, delivery fees and business
income all go through the same rules.

> Never rely on a frontend animation as proof that a transaction happened.
> The UI must reflect the authoritative result.

In our terms: the server decides, the client sends intents, zod validates
every message, and a price is resolved server-side from its own data.

## 17. The development order

| #   | What to establish                                                                 |
| --- | --------------------------------------------------------------------------------- |
| 1   | Landscape presentation, camera, character creation, world navigation              |
| 2   | A beautiful connected residential district: buildings, roads, vehicles, interiors |
| 3   | A working interaction engine, NPC routines, social behaviour                      |
| 4   | Phone, profiles, messaging, wallet, economic transactions                         |
| 5   | Shops, jobs, furniture delivery, property ownership                               |
| 6   | Lodging, transport, terminals, long-distance travel                               |
| 7   | Multiplayer, companions, events, deeper social systems                            |

**And the two warnings that go with it, which matter more than the order:**

> Do not abandon working systems just to replace them with new-looking
> versions. Inspect what exists, preserve what is good, and upgrade the weak
> parts.

> The biggest mistake would be making the game wider before making its
> foundation deeper. A beautifully connected district with excellent
> character behaviour, real interactions, convincing interiors and a working
> economy is worth more than 30 empty locations.

**This settles a live question in our own queue.** Three districts sit at
`status: 'listed'` in `places.ts`. Deeper before wider means: finish Market
Row, and do not open the other three to make the map look fuller.

## 18. The camera is a signature

> I would make the camera and presentation a signature of ROOMATE.

Landscape orientation · beautiful zoom-out transitions · cinematic
introductions to a place · HUD controls on the edges · a polished phone
interface · smooth movement between home, street and city.

> Not simply a game with lots of buildings, but a world that makes players
> want to stay in it.

## 19. The cycle, every time

inspect what is there → find the highest-impact weak or missing thing →
split genuinely independent work between the lanes → agree interfaces
before overlapping → implement → run it → walk the actual user flow →
capture frames → fix what the frames show → update the roadmap.

Parallel only where the work is truly independent. Two lanes must not edit
the same file or rebuild the same system.

> Preserve working features. If something already works, improve it only
> where necessary. If something is partially implemented, complete it. If
> something is missing, build it.

## 20. The roadmap

`docs/ROADMAP.md` is the living master list: every major system, its
features and sub-features, status, priority, owning lane, dependencies,
known bugs, test results and next action.

Statuses: **Not started · In progress · Blocked · Implemented · Tested ·
Needs improvement.**

> Do not mark a feature complete merely because its screen exists. It must
> work and pass the relevant test.

## 21. On tools, honestly

The founder asked for a capability report and added the rule that matters
most: **do not claim a tool is connected if it is not**, and do not ask for
access to something that can be inspected directly. `docs/CAPABILITIES.md`
holds that report, and it is written from what was actually run, never from
what the stack is supposed to have.

Two standing limits that belong in any such report: this container has **no
GPU**, so a frame rate cannot be measured here and we report draw calls and
triangle counts instead; and **no dependency is added without a dated line
in `docs/DECISIONS.md`** saying why (`CLAUDE.md` §7), however useful a tool
looks on a list.
