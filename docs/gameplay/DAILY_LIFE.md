# ROOMATE — Daily life

Agent A8, 2026-12-05. Gates and provenance tags per `CORE_GAMEPLAY.md`.

Covers the clock, the shape of a day, the rooms, chores, household management,
and moving and storage.

---

## 1. The clock

**Built**, `Gate 1`. `packages/content/src/clock.ts`,
`packages/sim/src/clock/clock.ts`.

90 real seconds per sim hour, so a sim day is 36 real minutes and a sim week
is 4.2 real hours. Four phases: morning (06), afternoon (12), evening (18),
night (22). The day starts at 09:00 on Day 1.

### Why 36 minutes is the right number

Short enough that a single sitting sees a whole day arc, long enough that an
hour of sim time feels like a decision rather than a tick. A player on a bus
for twenty minutes sees most of a day. Do not change it without re-tuning
every need decay, because `decayPerHour` is calibrated against it.

### The one thing missing — **Proposal**, `Gate 1`, cost XS

**The day should end.** Right now the clock rolls over at midnight with
nothing to mark it. A one-screen day summary at 06:00 — needs at the close,
Coins in and out, chores done, what the flat thought of you — would turn 36
minutes into a chapter. It costs almost nothing because every number already
exists, and it is the cheapest way to make the game feel structured.

---

## 2. The shape of a day

`Gate 1`. Partly built; the pressure exists, the shape is emergent.

| Phase     | Hours | What the game pushes you toward                | What the flat does                         |
| --------- | ----- | ---------------------------------------------- | ------------------------------------------ |
| Morning   | 06-12 | Hunger and hygiene, chores before anyone is up | Light is cool and low, flat is quietest    |
| Afternoon | 12-18 | Work, errands, quests                          | Busiest, most roommates awake              |
| Evening   | 18-22 | Social, the sofa, shared meals                 | Lamps on, warm light, events weight social |
| Night     | 22-06 | Sleep, or the Night Owl's whole life           | Dark, noise matters, sneaking is viable    |

### The loop

The phases are not just a tint. Each one changes what is **worth** doing:
chores are uncontested in the morning, social needs can only be filled when
other people are awake, and the night is the only time you can do something in
someone else's room without being seen. That last one is what makes the day a
loop rather than a timer: the clock changes the tactics, not only the colour.

**Proposal**, `Gate 1`, cost S: make these pressures explicit rather than
emergent.

- Chores completed before 10:00 pay 25% more. (One number in `CHORES`.)
- Social interactions restore 50% more in the evening.
- Sleeping between 22:00 and 06:00 restores energy at double rate; napping
  outside it is inefficient. (This already half-exists via need gates.)
- Noise at night wakes sleepers, as `BUILD_SPEC.md`'s noise ring intends.

---

## 3. The rooms

**Built** as data, `Gate 1`. Nine rooms in `packages/content/src/apartment/`:
hall, living, kitchen, corridor, laundry, bedroom-a, bedroom-b, balcony,
bathroom. Fifty-odd object kinds. Interaction points, tag anchors and
footprints are all already in the data, which is exactly right.

| Room           | Its job in the loop                         | Contested?                       |
| -------------- | ------------------------------------------- | -------------------------------- |
| Kitchen        | Hunger, cooking, the fridge, the washing up | Heavily — one cooker             |
| Living         | Social, sanity, the TV, the sofa            | Heavily — the good seat          |
| Bathroom       | Hygiene                                     | Heavily — one shower, one toilet |
| Bedrooms       | Energy, the wardrobe, private storage       | Owned, not shared                |
| Laundry        | Hygiene via clothes, a chore                | Lightly                          |
| Balcony        | Sanity, quiet conversation, parties         | Lightly                          |
| Hall, corridor | Encounters, arguments                       | Transit                          |

### Contention is the design

The flat has one cooker, one shower and one good sofa seat for four raccoons.
That is not a limitation to be fixed, it is the entire multiplayer game. Any
later upgrade that adds a second bathroom must **cost** something real, or the
flat stops being funny.

**Proposal**, `Gate 1`, cost S: occupancy. An object in use by another
character shows a queue tag (`Occupied — 12m`) rather than a usable verb, and
tapping it queues you with a visible place in line. Queue-jumping is a move
the other player sees. This is cheap, it is legible, and it generates more
social incident per line of code than anything else in this folder.

---

## 4. Chores and cleanliness

**Built**, `Gate 1`. `packages/content/src/economy.ts`: four chores (dishes,
bins, surfaces, laundry), each tied to interactions and each paying Coins.
Cleanliness runs 0-100, falls 0.55 per occupant per sim hour, is "messy" below
50 and "grimy" below 25, and grimy costs everyone 2 sanity an hour.

Four raccoons take a tidy flat to grim in about two sim days. That is the right
pressure.

### Why chores currently under-deliver

A chore pays Coins. Coins are shared. So the rational player does no chores and
lets someone else do them — and in a four-player flat that is what will happen.
The free-rider problem is in the design as written, and the Freeloader is
literally a character, so it is a feature only if the game does something about
it.

### **Proposal**, `Gate 1`, cost S: the chore board

A visible rota object on the kitchen wall (`pinboard` already exists as an
object kind). Each sim day it assigns one chore to each raccoon by seeded RNG.

- Doing **your** chore pays the full reward and a relationship credit from
  everyone else.
- Doing **someone else's** chore pays the reward and a large relationship
  credit from them specifically, and writes a `did-my-chore` memory.
- Skipping your chore writes a `left-mess` memory against you for everyone.
  This is `BUILD_SPEC.md`'s `passive: true` move, already designed.

Now a chore is a social transaction instead of a wage, the free-rider is
visible, and the Freeloader has something to be bad at in public.

Data: `ChoreAssignment { choreId, assignedTo, onDay, doneBy }`. All sim.

---

## 5. Household management

The founder's missing-system #12: "shopping lists, food expiry, pantry
management, cleaning schedules, shared budgets, repairs and roommate
responsibilities."

### Honest assessment

This is six features and **three of them are the same feature**. Cleaning
schedules is the chore board (section 4). Roommate responsibilities is the
chore board. Shared budgets is the household wallet, which exists. What is
genuinely new is **the pantry**, **repairs** and **the shopping list**.

### 5.1 The pantry — `Gate 2`, cost M. **Proposal.**

Today the fridge is an infinite hunger button. A pantry turns it into a
resource.

**What the player does:** opens the fridge and sees actual items with actual
owners. Takes one. If it is yours, fine. If it is not, you have taken it, the
owner finds out, and the whole "Hey! That's my food!" speech bubble on the
founder's own HUD board finally means something.

```
PantryItem { id, defId, ownerId | 'house', boughtOnDay, spoilsOnDay, portions }
```

**The loop:** buy food → it sits in the fridge with your name on it → you eat
it or it spoils → it runs out → you buy more, or you take someone else's.

**Why it rewards:** it is the engine of the game's central joke. It converts
the economy into something physical in the room, it gives the Freeloader a
job, and it makes the grocery shop (Gate 2) worth travelling to.

**Spoilage** uses the sim clock and a per-item shelf life in content. A spoiled
item in the fridge drops cleanliness and smells, which is already a mood
trigger (`disgusted`).

**Multiplayer:** the fridge is shared state in the room; taking an item is an
intent the server validates and broadcasts. Ownership is a string on the item.
A theft writes an `ate-my-food` memory with a visible trace.

**Connects to:** needs (hunger), cooking (ingredients), shopping (Gate 2),
memory and relationships, events (a missing-food event already exists in
`HOUSE_EVENTS`), the Messy and Freeloader personalities.

**Cost:** M, about two weeks, plus the fridge interior UI, which should be a
sheet listing items, not a 3D inventory — on a 390 px phone a 3D fridge is
unusable.

### 5.2 Repairs — `Gate 2`, cost S. **Proposal.**

Objects break. A broken object loses its verbs and gains one: `Fix it`. Fixing
needs the Handiness skill or Coins for a call-out. An unfixed appliance is a
standing cost: a broken washer means no laundry chore, so cleanliness falls
faster.

The breakage event already exists in spirit in `HOUSE_EVENTS`. This makes it
persistent rather than momentary, which is the difference between an event and
a system.

```
ObjectCondition { objectId, condition: 0..100, brokenSinceDay? }
```

**Why it rewards:** it gives Handiness a reason to exist and it gives the flat
a decay axis other than dirt. **Risk:** too many broken things is just tax.
Cap it: **at most two broken objects at once**, enforced in the director.

### 5.3 The shopping list — `Gate 2`, cost XS. **Proposal.**

A shared list on the in-game phone that any roommate can add to and any
roommate can fulfil at the shop. Trivially cheap once the pantry and the shop
exist, and it is the best co-operation prompt in the game: someone else bought
the thing you needed.

### 5.4 What to cut

"Shared budgets" as a separate feature. The household wallet is the shared
budget. A budgeting UI with categories and limits is a spreadsheet, and
nobody opens a spreadsheet in a game about raccoons.

---

## 6. Moving and storage

The founder's missing-system #11: "packing belongings, moving apartments,
storage units, furniture transport, relocation costs and shared moving
activities."

### Honest assessment

`later`, with one exception. Moving house is only meaningful when there is
more than one house, which is `HOUSING_AND_PROPERTY.md` and Gate 2 at the
earliest. A storage unit is only meaningful when inventory can overflow, which
needs the wardrobe and the pantry first.

But there is a **small version worth having early**.

### 6.1 Personal storage — `Gate 2`, cost S. **Proposal.**

Each bedroom has a wardrobe and a chest. They are **yours**: a private
inventory the other raccoons cannot open, with a capacity.

**The loop:** your inventory fills → you must choose what to keep in the
bedroom and what to leave in shared space → shared space is not safe. A
capacity limit is what makes "mine" and "ours" a decision instead of a label.

**Multiplayer:** the lockable chest is the one piece of genuinely private
space in a shared flat, and that privacy is worth Coins. A chest upgrade with
a bigger capacity is a good early sink.

**Proposal**, and a pointed one: **a locked chest should be breakable.** A
roommate can force it, loudly, at night, leaving a trace. That one rule turns
storage from furniture into a game.

### 6.2 Moving home — `later`, cost L.

**What the player does:** pack belongings into boxes (an inventory-to-crate
operation with a limit), hire transport, lose or break a fraction of what does
not fit, arrive at the new flat with the boxes, unpack over the first sim day.

**The loop:** earn → qualify for a better flat → the move itself is a cost and
a risk → the new flat has more room and more rent. It is a **progression gate
with friction**, which is exactly what a life sim needs between tiers.

**Why it rewards:** moving is the moment you see how far you have come. The
old flat is still there, with somebody else in it.

**Multiplayer:** a household moves together, by vote (see
`SOCIAL_AND_MULTIPLAYER.md` governance). A shared moving day is a co-op
activity with a timer: every box carried before the van leaves is kept.

**Data:** `MoveOrder { fromVenueId, toVenueId, crates, costMinor, onDay }`.

**Cost:** L, about five weeks, and it depends on multiple venues, persistent
inventory, vehicles and the property tier list. Everything it needs is
elsewhere, which is why it is `later` and why it is also cheap _when_ it
arrives — it is mostly glue.

### 6.3 Storage units — `later`, cost S.

A rented off-site box. Monthly Coin cost, large capacity, nothing in it is
accessible from the flat. It is a sink for hoarders and a reason to keep
earning. Build it with moving home; alone it is a backdrop.

---

## 7. Summary table

| Item                                        | Gate   | Cost | Status           |
| ------------------------------------------- | ------ | ---- | ---------------- |
| Sim clock, phases, light tint               | Gate 1 | done | Built            |
| End-of-day summary screen                   | Gate 1 | XS   | Proposal         |
| Phase-dependent rewards                     | Gate 1 | S    | Proposal         |
| Nine rooms, object data, interaction points | Gate 1 | done | Built            |
| Object occupancy and queueing               | Gate 1 | S    | Proposal         |
| Four chores, cleanliness decay              | Gate 1 | done | Built            |
| The chore board (rota, credit, memory)      | Gate 1 | S    | Proposal         |
| Pantry with ownership and spoilage          | Gate 2 | M    | Proposal         |
| Repairs and object condition                | Gate 2 | S    | Proposal         |
| Shared shopping list                        | Gate 2 | XS   | Proposal         |
| Personal storage, breakable chest           | Gate 2 | S    | Proposal         |
| Moving home                                 | later  | L    | Proposal         |
| Storage units                               | later  | S    | Proposal         |
| A budgeting UI                              | never  | —    | Proposed against |
