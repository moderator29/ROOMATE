# THE DIRECTIVE: 2026-12-08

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

**So: no more lone buttons.** A piece of work from here lands a *flow* — a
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
   2D *and* 3D interfaces. Beautiful transitions. Camera controls.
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
arrive together. *A beautiful character walking through an empty city is not
enough.* That sentence describes our build exactly, and it is why density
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

| System | What a player does |
| --- | --- |
| Wallet | see the balance, receive, send |
| Bank | accounts, transfers, statements |
| Employment | apply, interview, work, get paid |
| Freelancing | take a gig, finish it, get paid |
| Housing | rent, deposit, pay the landlord |
| Shopping | buy goods and services |
| Bills | power, water, connection, the rest |
| Travel | tickets, fares, somewhere to stay |
| Social | send a gift, split a bill |
| Business | own a shop, employ somebody, take income |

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
