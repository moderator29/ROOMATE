# ROOMATE — Pets and vehicles

Agent A8, 2026-12-05. Gates and provenance tags per `CORE_GAMEPLAY.md`.

The founder's missing-systems #1 and #2.

---

# Part one: pets and animal companions

`Gate 2`. **Proposal** throughout; nothing like this exists today.

## 1. Why a pet is a good fit for ROOMATE specifically

Most life sims add pets as decoration. ROOMATE has something most life sims do
not: **a shared flat with a cleanliness meter and four people who blame each
other.** A pet is a need-generating object that lives in shared space. It is
the perfect argument machine.

It is also the cheapest possible non-player character: it reuses the AI
decision loop, it needs no speech, no outfit, no nameplate, no identity, and
at a quarter the triangle budget of a raccoon.

## 2. What the player does, moment to moment

The pet is in the room, doing its own thing. It walks about, sleeps on the
warm spot, sits by the bowl when hungry, and follows whoever fed it last. You
tap it for a verb: Feed, Play, Clean up after, Stroke, Carry.

Each verb is the same shape as every object interaction in the game. No new
input, no new UI, no new mechanic. That is the whole point.

## 3. The loop

Feed and play → the pet's affection rises and it follows you, which restores
your social and sanity passively → the pet makes mess, so cleanliness falls
faster → someone has to clean it → whoever does gets relationship credit and
the pet's affection → the pet prefers them.

**Why it rewards:** affection is a competition between four players for the
same pet, and it is visible — the pet physically follows its favourite. That
is the most legible status symbol the game can offer, and it costs nothing to
read.

## 4. Pet needs

Three, not five. A pet with five needs is a second job.

| Need        | Filled by                         | If it empties                             |
| ----------- | --------------------------------- | ----------------------------------------- |
| Fed         | Food from the pantry, a Coin cost | Noise, mess, sanity drain for everyone    |
| Played with | The Play verb, or a toy object    | Mischief: knocks things over, raises mess |
| Clean       | The Clean up verb                 | Cleanliness penalty, the `disgusted` mood |

All three decay on the sim clock at a content-tuned rate, folded into the
existing `stepNeeds` pattern. A neglected pet is **never harmed and never
dies** — it gets loud, messy and mischievous. That is both the right call for
the audience and the funnier design.

## 5. Multiplayer

The pet belongs to the **household**, not a player. Adoption is a vote (see
house rules in `SOCIAL_AND_MULTIPLAYER.md` section 8), because committing
three flatmates to a recurring cost and a mess source without asking them is
exactly the kind of thing that should require asking them.

- Affection is per-player, so four people have four relationships with it.
- Feeding is an intent the server validates against the pantry.
- The pet's position is replicated like any character, at a lower rate
  (5 Hz is plenty) and interpolated.
- Visitors can stroke it but not feed it.

## 6. Connections

| System      | Connection                                                         |
| ----------- | ------------------------------------------------------------------ |
| Needs       | Stroking restores social and sanity; the pet's state drains sanity |
| Cleanliness | A pet raises the decay rate; cleaning after it is a fifth chore    |
| Pantry      | Pet food is a pantry item with a real cost                         |
| Memory      | "Fed my pet", "left the mess" are memory kinds                     |
| Events      | A dedicated pet event family: escaped, sick, brought something in  |
| Jobs        | Dog walking is a job variant at low skill                          |
| Housing     | The garden at house tier allows a larger pet                       |
| AI          | Runs the same utility decision loop with three needs               |

## 7. Data

```
Pet { id, householdId, speciesId, name, adoptedOnDay,
      needs: { fed, played, clean },
      affection: Record<playerId, number> }
PetSpecies { id, name, modelPath, triBudget, needRates,
             messPerHour, verbs[], upkeepMinorPerWeek }
```

Three species at launch is enough: a small dog, a cat and something odd
(a pigeon that lives on the balcony). Each is a 2,000-triangle model with
idle, walk and one action clip.

## 8. Cost

| Part                                           | Cost                               |
| ---------------------------------------------- | ---------------------------------- |
| Pet entity, needs, verbs, replication          | S, about 1 week                    |
| Reusing the AI loop for pet behaviour          | XS, if the AI loop exists          |
| Three species of art, rigged, three clips each | about 2 weeks of art               |
| Content, events, speech, adoption vote         | S                                  |
| **Total**                                      | **M, about 4 weeks including art** |

Verdict: **high value, low cost, build it in Gate 2.** It is the best value
item in the founder's entire missing-systems list.

## 9. What not to build

Breeding, training trees, pet competitions, pet clothing, pet death. Each is a
system in its own right and none of them touches the flat. A pet in ROOMATE is
a shared responsibility, not a collection.

---

# Part two: vehicles and personal transport

`Gate 2` for the simple version; `later` for anything driveable.

## 10. The question that decides this

**Is travel in ROOMATE a drive or a choice?**

A driveable car means a street, a street means a navigable outdoor world,
outdoor streaming, traffic, pedestrians, a driving control scheme on a phone,
and a collision model that is not a 0.25 m grid. That is **XL, three to four
months**, it is a second game, and it would be the largest single risk to the
30 fps floor on a 2021 Android in this entire document set.

A travel **choice** means: you are in the flat, you want to be at the
restaurant, and how you get there costs time and Coins. That is cheap, it fits
the phone, and it preserves the thing that makes ROOMATE good — the camera
stays close to characters in rooms.

**Recommendation: build travel as a choice. Do not build driving.**

## 11. Transport as a choice — `Gate 2`, cost S

When the player travels between venues (`Gate 2`'s neighbourhood), a sheet
offers the transport they own or can afford:

| Mode             | Owned  | Time       | Coin cost  | Energy | Other effect                          |
| ---------------- | ------ | ---------- | ---------- | ------ | ------------------------------------- |
| Walk             | always | 60 sim min | 0          | -6     | Chance of a street encounter event    |
| Bicycle          | buy    | 25 min     | 0          | -10    | Upkeep: occasional repair             |
| Scooter          | buy    | 15 min     | small fuel | -2     | Upkeep, can be stolen if left out     |
| Shared ride      | pay    | 10 min     | medium     | 0      | None                                  |
| Public transport | pay    | 30 min     | small      | -2     | Encounter events, runs on a timetable |

**The loop:** every trip is a three-way trade between time, Coins and energy,
and which one you can afford to spend changes hour by hour. Late for a shift
with low energy and a full jar? Pay for the ride. That is a real decision,
made several times a session, and it costs a content table and a sheet.

**Why it rewards:** it turns the map screen from a teleport menu into a series
of small, repeated, meaningful choices — and buying the scooter is felt
immediately, every single trip, which is the best kind of purchase.

### Ownership and multiplayer

- A vehicle is **personal** (the founder's ownership split), with an upkeep
  cost and a condition that degrades.
- Travelling together: a group that departs together arrives together and
  shares the fastest mode anybody in the group is paying for. That is a real
  co-operative benefit with no new systems.
- A vehicle left outside the flat is an object in the world that another
  player can see — and, with a trace, interfere with. The scooter is a prank
  target, which is more valuable than the scooter being a vehicle.

### Data

```
Vehicle { id, ownerPlayerId, kindId, condition: 0..100, parkedAtVenueId }
TransportMode { id, minutes, costMinor, energyDelta, requiresVehicleKind?,
                encounterWeight, upkeepMinorPerWeek }
```

All content. The engine learns nothing about vehicles beyond "a travel option
with requirements".

### Cost

S, about one week, plus a static model per vehicle. It depends only on there
being more than one venue, which is Gate 2.

## 12. The driveable version, if it is ever wanted

`later`, cost XL, and it should only be considered after Gate 4 (travel) in
`docs/global/15-GATE-PLAN.md`. The nearest thing that fits the stack:

**An on-rails drive.** A short, authored route between two venues, camera
behind the vehicle, steering limited to lane changes, obstacles and pickups
along the way, 20-40 seconds. No open world, no traffic AI, no dynamic
navmesh, fixed geometry, fully budgeted. It gives the feeling of driving for
about M of work instead of XL, and it can be skipped by players who want the
choice-based travel.

That is the nearest buildable thing, and it is still not recommended before
there are a hundred thousand players asking for it.

---

## 13. Summary table

| Item                                             | Gate   | Cost     | Status                        |
| ------------------------------------------------ | ------ | -------- | ----------------------------- |
| Pet entity, three needs, five verbs              | Gate 2 | S        | Proposal                      |
| Three species, art and clips                     | Gate 2 | 2 wk art | Proposal                      |
| Household adoption vote, per-player affection    | Gate 2 | XS       | Proposal                      |
| Pet event family                                 | Gate 2 | S        | Proposal                      |
| Transport as a choice, five modes                | Gate 2 | S        | Proposal                      |
| Vehicle ownership, upkeep, parking, prank target | Gate 2 | S        | Proposal                      |
| Group travel                                     | Gate 2 | XS       | Proposal                      |
| On-rails drive sequence                          | later  | M        | Proposal, not recommended yet |
| Open-world driving                               | never  | XL       | Proposed against              |
| Pet breeding, training, competitions             | never  | —        | Proposed against              |
