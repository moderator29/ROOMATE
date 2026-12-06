# ROOMATE — Housing and property

Agent A8, 2026-12-05. Gates and provenance tags per `CORE_GAMEPLAY.md`.

Covers the flat as a place, furnishing, upgrades, property tiers, and the
founder's missing-system #5, construction and property development.

---

## 1. What exists today

**Built**, `Gate 1`. One flat, Flat 3B, fully described as data in
`packages/content/src/apartment/flat-3b.ts`: nine rooms, walls with openings,
floor kinds, about fifty object kinds, footprints, interaction points and tag
anchors. The client builds meshes from it; the sim builds its collision grid
from it.

**This is the single best architectural decision in the repository.** Because
the flat is data and not a scene file, everything in this document — a second
flat, a furniture swap, a wall knocked through, a venue in the
neighbourhood — is content rather than engineering. Protect it.

---

## 2. The flat is a character

`Gate 1`. A design statement, not a feature.

The flat has state that every player can see and nobody owns alone:
cleanliness, the washing-up pile, what is in the fridge, what is broken, what
is on the walls. It is the fourth, fifth and sixth roommate. Every system in
this folder should ask: **does this leave a mark on the flat?** If it does
not, it is probably a menu.

Three cheap marks for Gate 1 (also listed in `NEEDS_AND_EMOTIONS.md` 6.5):
clutter that accumulates with mess, lamps that come on at dusk, a washing-up
pile that grows. Cost S between them.

---

## 3. Furnishing

`Gate 2`. The shop screen shell exists; `BUILD_SPEC.md` "Shop, belongings and
furnishing" already designs the shape.

### What the player does

Buy a thing at the shop → carry it home → enter **place mode**: the camera
lifts, the object follows a finger, valid floor cells highlight green and
invalid red, a tap confirms → the object is in the flat for everyone, for good.

### The mobile constraint

Place mode is the one piece of this game that is genuinely hard on a 390 px
phone. The design that works: **drag the object with one finger, rotate with a
two-finger twist or a dedicated 90-degree rotate button, confirm with a large
bottom-sheet button.** Free rotation is not needed — collision rounds to right
angles anyway (`ObjectDef.rotation`). Never require a long-press and a drag at
once.

### The loop and why it rewards

Earn → buy → place → everyone who enters the flat sees it → someone comments.
The reward is **social proof**, which is why visiting (`SOCIAL_AND_MULTIPLAYER`
section 6) and furnishing must ship in the same gate. Furnishing without
visitors is a doll's house nobody sees; with visitors it is the main reason to
earn.

### Multiplayer and ownership

A placed item belongs to the household, not the buyer. Moving or selling it
needs a vote if it cost over a content-defined threshold, or the flat becomes
a slow-motion argument. Below the threshold anyone may rearrange, and
rearranging someone's favourite chair is a legitimate prank.

### Data

Furniture is an `ObjectDef` with an `ownerHouseholdId` and a `placedOnDay`.
The flat's object list becomes base objects plus placed objects. No new type
system.

### Cost

Place mode, validation and persistence: M, about two weeks. Each item of
furniture is art plus one content record. Budget a catalogue of 40 items for
Gate 2; that is where the money goes, not the code.

---

## 4. Upgrades

`Gate 2`. **Proposal**, cost S on top of furnishing.

An upgrade replaces an object with a better one of the same kind, keeping its
position. A better cooker cooks faster and unlocks recipes. A second shower
head halves the bathroom queue. A bigger fridge holds more pantry items. A
better bed restores more energy per sim hour.

| Upgrade       | Fixes                          | Costs              |
| ------------- | ------------------------------ | ------------------ |
| Cooker tier 2 | Cooking duration, recipe range | Coins, Handiness 2 |
| Second shower | The bathroom queue             | Coins, a lot       |
| Fridge tier 2 | Pantry slots                   | Coins              |
| Bed tier 2    | Energy per hour asleep         | Coins              |
| Washer tier 2 | Laundry chore duration         | Coins              |
| Soundproofing | Night noise penalties          | Coins              |

**The design rule:** every upgrade must remove a specific, felt friction the
player has already complained about. An upgrade that improves a number the
player never noticed is filler. Contention is the game
(`DAILY_LIFE.md` section 3), so an upgrade that removes contention entirely
must be expensive enough to be a genuine choice against moving home.

---

## 5. Property tiers

`later`. **Proposal**, cost M once moving home exists (`DAILY_LIFE.md` 6.2).

| Tier     | Rooms             | Beds | Rent/week | Unlocked by                  |
| -------- | ----------------- | ---- | --------- | ---------------------------- |
| Bedsit   | 3                 | 1    | 400       | start, solo                  |
| Flat 3B  | 9                 | 2-4  | 1,200     | the demo default             |
| Big flat | 12                | 4    | 2,400     | weeks survived + jar balance |
| House    | 16, plus a garden | 4-6  | 4,200     | the long game                |

Each tier is a data file in the same shape as `flat-3b.ts`. That is the whole
implementation: the engine does not learn about tiers, the content does.

Why a bedsit below the demo flat: a solo player, or one who has been evicted,
needs somewhere to land that is not failure. A tier below the start gives
eviction a consequence that is not a game over.

**Garden**, at the house tier, is the hook for pets, hobbies, sports and
parties all at once, which is why it sits at the top.

---

## 6. Construction and property development

The founder's missing-system #5. `later`, and this is the one that needs the
most honesty.

### The full ask

Build and extend buildings, develop property, presumably buy land, presumably
sell at a profit.

### Why the full version does not fit ROOMATE

1. **It is a different game.** A construction and development sim is a
   top-down economic game. ROOMATE is a close-camera character game about
   four raccoons in a kitchen. Property development puts the player outside
   the flat, looking at spreadsheets, which is the opposite of the loop in
   `CORE_GAMEPLAY.md`.
2. **It breaks the shared-flat premise.** The whole comedy depends on scarcity
   and proximity. A player who can build another bathroom has solved the game.
3. **It is architecturally expensive.** Arbitrary player-built geometry means
   dynamic navmeshes, dynamic collision, dynamic lighting and a validation
   problem on the server. The flat-as-data design, which is currently the
   repository's best asset, would have to become a runtime geometry editor.
   That is XL, three to four months, and it risks the 30 fps floor on a 2021
   Android.
4. **It is a moderation problem.** Player-built space is player-built content.
   People build things. Someone has to look at them.

### The version that does fit — **Proposal**, `later`, cost M

**Renovation, not construction.** The player does not place walls; they choose
from a small set of authored room variants for the flat they already have.

- **Knock through**: merge the kitchen and the living room into one open room.
  One alternative room layout, authored, swapped in as data.
- **Convert**: turn the laundry into a third bedroom, or the balcony into a
  study. Authored variants again.
- **Redecorate**: floor kind, wall colour, skirting, cornice — all already
  fields on the room data (`FloorKind`, and the palette is in content).

**The loop:** earn → unlock a renovation → the flat visibly changes → the room
you live in is different and better, and visitors notice.

**Why it rewards:** it delivers "I changed my home" without any of the four
problems above. Every variant is authored, so it is always beautiful, always
navigable and always inside the frame budget. Redecoration especially is
almost free: it is palette tokens and floor kinds that already exist.

**Multiplayer:** a renovation is a household vote and a large Coin cost. The
flat is unusable in that room for a sim day while it happens, which is itself
good comedy — four raccoons sharing one room for a day.

**Data:** `RoomVariant { roomId, variantId, objects[], walls[] }`, selected per
household and merged over the base flat at load. Deterministic, validated
server-side, no runtime geometry.

### Recommendation

Build renovation. Do not build construction. If the founder wants the
development fantasy later, the honest route is **property ownership without
building**: a player buys a second flat and rents it to AI tenants or real
players for Coins, which is an economic loop with no geometry problem at all.
Cost M, `later`, and it belongs with the market stall in
`JOBS_AND_ECONOMY.md` section 7 as the cheap version of a big ask.

---

## 7. Eviction

`Gate 1` as pressure; `Gate 2` as consequence.

`BUILD_SPEC.md` already has an eviction meter and an eviction reaction (the
raccoon walks out carrying a box). What is missing is where they go.

**Proposal**, `Gate 2`, cost S: an evicted player lands in the bedsit tier
with their personal wallet and belongings, their household membership gone,
their friends intact. They can be invited back. Eviction is a setback with a
road out, never a wipe. A life sim that can delete your progress is a life sim
people stop playing.

---

## 8. Summary table

| Item                                      | Gate   | Cost    | Status                 |
| ----------------------------------------- | ------ | ------- | ---------------------- |
| Flat as data, nine rooms, 50 object kinds | Gate 1 | done    | Built                  |
| Clutter, lamps, washing-up pile           | Gate 1 | S       | Proposal               |
| Furnishing and place mode                 | Gate 2 | M       | Decided shape, unbuilt |
| Furniture catalogue, 40 items             | Gate 2 | art-led | Proposal               |
| Object upgrades                           | Gate 2 | S       | Proposal               |
| Eviction lands in the bedsit              | Gate 2 | S       | Proposal               |
| Property tiers                            | later  | M       | Proposal               |
| Renovation: variants and redecoration     | later  | M       | Proposal               |
| Property ownership and rental income      | later  | M       | Proposal               |
| Free-form construction and development    | never  | XL      | Proposed against       |
