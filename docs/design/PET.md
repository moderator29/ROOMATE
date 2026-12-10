# THE CAT

**Written 2026-12-10, for the founder to read and rule on.**

> "the cat should be real cat in game cat small the way it flows"

Built: the simulation and the content behind it, tested, green. **Not built:
the model, the animations, and any screen.** Those are the next lane's, and
this file is the spine they sit on.

---

## 1. What it is, in one paragraph

There is one cat in flat 3B. It is called **Tuesday** — it turned up on a
Tuesday and never left — and it belongs to the **Freeloader**, who did not
ask anybody. It is an animal and not a person: it does not talk, it is not a
character you can be, and it has no needs panel. It has two meters, a place
it is, and a thing it is doing. Everything it does lands on the household's
real numbers: the flat's cleanliness, everybody's needs, the jar, the chore
list and, through the state of the flat, the illness rules. The comedy is
that it is funny. The game is that somebody has to clear up after it.

---

## 2. Why a cat and not a dog

In ROOMATE, dogs are already **people**. Four of the twenty-eight street
regulars in `packages/content/src/city/crowd.ts` are dogs holding jobs — a
bartender, a trainer, an attendant, a grounds worker — and the comment in
that file says so outright. A four-legged pet dog in the same world as a dog
who pulls pints is a contradiction nobody can unsee. There are no cat people
anywhere in the world (the only head shapes are `blob`, `human` and `dog`),
so the cat is clean, and it is what was asked for.

**If you want a dog later**, it has to be a decision about the world first:
either dogs stop being people, or the pet dog is a different, smaller kind of
animal with its own name. That is yours to rule on, not a lane's.

---

## 3. Whose cat it is, and whether the player can own it

**It is the Freeloader's, and the player cannot own it at launch.**

The reasoning, because this is the load-bearing design decision:

- The founder's brief was an animal that creates **consequences the other
  roommates suffer for**. That only works if the suffering is attributed. The
  whole feeling is "I did not bring this animal and I am cleaning up after
  it".
- A player who owns the cat is only ever neglecting themselves. The grievance
  inverts and the joke goes with it.
- The Freeloader is the only one of the three it could be. He has no bed, he
  keeps nocturnal hours, and he is the character who would bring an animal
  into a flat share without asking.
- An owned pet also needs a care screen, a buying flow and an adoption flow.
  None of those exist, and `docs/FEEL.md` §10 says a door that opens onto
  nothing is worse than no door.

**It is a data change, not a rewrite.** `ownerId` is a field on the cat, not
a constant, and every rule reads it. The day you want an adoption flow, the
owner becomes the player and the grievance maths already runs in both
directions — there is a test for the owner's own view of it.

---

## 4. The cat's own state

Five small numbers, a flag, two short ids and a seed. Nothing in it grows, so
it is cheap to put on the wire later.

| Field              | What it is                                                         |
| ------------------ | ------------------------------------------------------------------ |
| `ownerId`          | Whose cat. Today the Freeloader.                                   |
| `fed`              | 0 to 100, higher is fed.                                           |
| `content`          | 0 to 100, higher is settled. Low is where the mischief comes from. |
| `spot`             | Where it is, named as one of eight props already in the flat.      |
| `doing`            | Which of the ten behaviours is running.                            |
| `doingMinutes`     | How far into it.                                                   |
| `sinceTrayMinutes` | Tray clock.                                                        |
| `trayUses`         | Uses since somebody last emptied it.                               |
| `starvedHours`     | How long it has been properly neglected. Counts back down on care. |
| `poorly`           | Off its food and under a bed.                                      |
| `rng`              | Its own seeded generator.                                          |

**Two meters, not five.** It is an animal. A cat does not have a hygiene bar
and a social bar; it has "has it eaten" and "is it bored". The jobs it leaves
behind live in a separate ledger that moves when something happens rather
than every tick, so the hot path stays tiny.

**Deterministic.** No wall clock, no unseeded number, no timer, no import
from `apps/`. The same flat replayed from the same room code has the same mug
broken on the same morning. There is a test that runs a whole sim week with
`Math.random` replaced by something that throws.

---

## 5. What it does: ten behaviours

Each one has a trigger, a length, and a consequence. The weights are shares
of whatever else is eligible at that moment.

| Behaviour               | Trigger                                             | Length  | Consequence                                                                                                                                  |
| ----------------------- | --------------------------------------------------- | ------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| **Asleep**              | none; it is the floor                               | 180 min | Nothing. Content back up.                                                                                                                    |
| **Loafing**             | none; it is the floor                               | 60 min  | Nothing.                                                                                                                                     |
| **Asking to be fed**    | `fed` under 40                                      | 45 min  | Everybody at home loses sanity by the hour, and gains a little social. A yowling cat is still company.                                       |
| **Underfoot**           | somebody home, `content` under 70                   | 20 min  | Energy and sanity off everybody at home. You nearly go over.                                                                                 |
| **Knocking things off** | `content` under 45                                  | 6 min   | Flat 6 points dirtier, a sweep-up job, and 35 Coins about a third of the time when it was the good mug. The owner answers for it.            |
| **Shedding**            | none                                                | 45 min  | Flat 2 points dirtier, a fur job.                                                                                                            |
| **Using the tray**      | 7 hours since the last, and it has eaten            | 4 min   | One tray use. Four of them fills it, and from then on it costs the flat (§7).                                                                |
| **Raiding the larder**  | `fed` under 18 **and there is food in**             | 12 min  | 40 Coins of groceries gone, one portion off the household larder, a wipe-down, and a dinner off everybody at home. The owner answers for it. |
| **Waking the flat**     | 01:00 to 05:00, somebody asleep, `content` under 45 | 50 min  | Nine energy and four sanity an hour off everybody. The owner answers for it.                                                                 |
| **Off its food**        | not chosen — forced (§8)                            | 240 min | **Nothing to anybody.** That is the point.                                                                                                   |

The flow the founder asked about — "the way it flows" — is that the first two
have no trigger at all. The flat's normal state is an animal doing nothing on
the sofa. Everything else is something the household brought on itself by
not feeding it, not playing with it, or not doing the tray.

---

## 6. Where the consequences land

Every one of these is a system that already existed. Nothing parallel was
invented.

| Behaviour | Lands on                                                                            |
| --------- | ----------------------------------------------------------------------------------- |
| Mess      | `household.cleanliness`, the same number the mess props and the chores already read |
| Noise     | the five needs in `packages/sim/src/needs`, as hourly drain on everybody at home    |
| Raid      | the jar, and one portion off the kitchen's own larder                               |
| Breakage  | the jar                                                                             |
| Tray      | `illnessRisk` in `packages/sim/src/life/risk.ts`, as the state of the flat (§7)     |
| Jobs      | a ledger of who actually cleared up, which moves bonds (§9)                         |
| Vet       | `splitBill`, the same rule the illness chapter's bill keeps                         |

---

## 7. The tray, and how the cat reaches the illness rules honestly

This is the part worth reading twice, because it is where a cat could easily
have cheated.

`risk.ts` is built so that **illness is never a dice roll**. It is a weighted
sum of four things already on the player's own screen — eating badly, not
washing, never sleeping, and the state of the flat — and it hands back every
cause it counted so the screen can name them. A fifth cause called "the cat"
would have been a new thing for the player to learn, and adding it means
editing a file this work does not own.

So the cat does not get a cause. **It makes the flat worse, which is already
a cause.** An unemptied tray takes 3.8 points off how clean the flat reads,
per use beyond the fourth, capped at 24. By the time the cat itself has had
enough — ten uses, about two days past full — the tray alone has taken a flat
that started respectable below the line at which `risk.ts` starts counting
it. A player who goes down with something after a week of walking past the
tray is shown **the state of the flat** as the reason, and that is true.

The function is `catFlatCleanliness(cleanliness, cat)`. A caller passes its
result to `illnessRisk` instead of the raw number. There is a test that
asserts the cause appears with the cat and does not appear without it.

**What it is not:** it is not a hidden roll, it is not a penalty the player
cannot see coming, and the job appears on the list the moment the tray fills
— four uses, roughly a day in — so there is more than a day of warning.

---

## 8. The cost of neglect, both ways, and the line we did not cross

**The flat suffers.** Mess, lost sleep, a raided larder, broken things, a
tray that drags the flat towards illness, and a bond with the Freeloader that
goes quietly downhill.

**The cat suffers too, and here is exactly how far.** The worst state in the
game is called **Off its food**: it goes under a bed and stays quiet. There
is no injury, no illness that gets worse, nothing is ever drawn distressed,
and **no cat ever dies**. The tell the player reads is not a sad animal — it
is that **the mischief stops**. The flat goes quiet and that is worse than
the noise. The line that says it is five words long: _"Under the bed, gone
quiet. Not like it."_

It is reached only two ways, both long-warned:

1. **Fourteen cumulative hours below a `fed` of 10** — and a cat can only get
   there in a flat with **nothing in the larder**, because a cat with food
   within reach feeds itself. So the hunger route is: no cat food, no
   groceries, several days. That is a flat with a bigger problem than a cat.
2. **Ten uses of a tray nobody has emptied**, which is about two days after
   the job first appeared on the list.

And there are **two ways out, only one of which costs money**:

- **The vet: 240 Coins, today.** Never refused for want of money — the purse
  pays what it holds and the flat finds the rest, through the same
  `splitBill` the illness chapter uses. The one door that must always be open
  is the one that gets the animal seen.
- **Feed it and do the tray: free, over a day.** `recoverHours` is 24.

A cat that is hiding will still drag itself to the larder if there is
anything in it. That exception is deliberate and it was found by a test:
without it, the first bad day became permanent, because a hiding cat could
not raid and a raid was the only thing that would have fed it.

---

## 9. The grievance: who the flat blames

The ledger remembers **which raccoon cleared which job**, not just how many
got done. That is the whole reason it exists.

Three rules:

1. **Doing the cat's jobs beyond your share wins people over** — plus 2 bond
   with everybody in the flat, per job over an even split. The owner included:
   he is oblivious, not blind.
2. **The owner answers for the chaos** — minus 1 bond per raid, breakage,
   night of noise, and day the cat spent under a bed. If you are not the
   owner, that costs you only with him. If you are, it costs you with
   everybody else.
3. **A job left overnight costs the owner too** — minus 1 each, because it was
   his cat that left it.

Floored at **minus 24**, so a fortnight of neglect cannot bury a bond on the
cat's account alone — bonds are about people. Helping is worth twice what one
piece of chaos costs, so a flat that pulls together over a badly kept cat
ends the week **warmer than it started**. That is the shape we want: the cat
is a thing the household survives together.

---

## 10. The money

Coin only, integers in minor units, resolved from the content tables and
never passed in by a caller.

| Thing                   | Coins                | Why that number                                                                                                                                                                             |
| ----------------------- | -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Bag of cat food         | 85                   | Eight feeds. One feed a day, so about 74 a week.                                                                                                                                            |
| Bag of litter           | 45                   | Six tray fills. The tray fills about six times a week, so about 45.                                                                                                                         |
| **Keeping it properly** | **about 119 a week** | 18 per cent of the weekly surplus after rent, which is about 645. Felt every time you buy it; never the reason rent goes unpaid.                                                            |
| Vet                     | 240                  | Less than half the clinic's 420 for a raccoon — your own health costs more than the cat's, which is the right priority — and more than a fortnight of its upkeep, so it is a real decision. |
| A broken thing          | 35                   | A third of the time, when it was the good mug and not a pen.                                                                                                                                |
| Raided groceries        | 40                   | Plus a portion off the larder and a dinner off everybody.                                                                                                                                   |

**Doing nothing is never the cheap option.** A cat nobody feeds raids about
every six hours. Over a week that is well over 600 Coins of groceries before
the vet is counted — more than three times what keeping it properly costs.
There is a test that derives that from the tables, so a later tuning pass
that makes neglect cheap turns it red.

---

## 11. What was deliberately left out

- **The model and the animations.** Not mine, by the brief. The data names
  the prop the cat is sitting on (`catSpotObjectId`) and says nothing about
  how it is drawn.
- **Any screen.** No HUD, no panel, no sheet. Every player-visible line
  exists, with a stable id, in `packages/content/src/pet/copy.ts`, ready for
  whoever draws it. Nothing is drawn, so nothing can lie.
- **Buying the cat, or a second animal.** One cat, one flat.
- **The cat going outside, or onto the street.** It lives in the flat.
- **A fifth cause in `risk.ts`.** On purpose — see §7.
- **Merging the cat's bond movers into `BOND_MOVERS`.** Not my file. See §12.

---

## 12. What this needs from other files

Nothing below has been changed. Each is one small edit for whoever owns it.

1. **`packages/content/src/relationships.ts`** — the three cat movers in
   `CAT_BOND_MOVERS` want to appear in `BOND_MOVERS`, so the Friends screen
   lists them with the rest. They are written in the same shape and read the
   same way. One spread, or three lines.

2. **The game loop (wherever the household step is driven)** — the cat needs
   four things wired, all of which it hands back ready to apply:
   - `stepCat(cat, ledger, dtHours, view)` called on the same step as
     `stepHousehold`, with `occupantsHome`, `sleepersHome` and
     `larderPortions` read off the state that already exists.
   - its `drain` added to the needs step for every raccoon at home, and each
     event's `needDeltas` applied once.
   - each event's `cleanlinessDelta` and `moneyDelta` applied to the
     household, and `larderPortions` taken off the kitchen.
   - `catFlatCleanliness(household.cleanliness, cat)` passed to
     `illnessRisk` in place of the raw number.

3. **`packages/content/src/economy.ts`** — the cat's jobs are chores, and
   today `CHORES` has four ids and no cat. Either the cat's five jobs join
   that table, or the chore screen reads both. My recommendation: keep them
   separate. A cat job is not a flat job, and the grievance only works
   because the two are counted apart.

4. **The shop catalogue** — cat food and litter have prices in
   `CAT.price` but no catalogue entries, so there is nowhere to buy them yet.
   `buyCatSupplies` exists and is tested; it needs a shelf.

5. **The character roster** — the cat is not a `CharacterId` and should not
   become one. It is not a person and nothing should be able to message it,
   befriend it, or pick it in the character picker.

6. **The server protocol** — `CatState` is deliberately small enough to sync.
   When it goes on the wire it is read-only to clients: the cat is the
   server's, and a client that could choose what the cat does could break a
   mug it never broke.

---

## 13. Where the code is

| Path                                 | What is in it                                                                                     |
| ------------------------------------ | ------------------------------------------------------------------------------------------------- |
| `packages/content/src/pet/types.ts`  | The shapes.                                                                                       |
| `packages/content/src/pet/tuning.ts` | Every number, with its arithmetic written out.                                                    |
| `packages/content/src/pet/cat.ts`    | Whose cat, the eight spots, the ten behaviours, the five jobs, the five actions, the bond movers. |
| `packages/content/src/pet/copy.ts`   | Every word it makes the game say.                                                                 |
| `packages/sim/src/pet/cat.ts`        | The loop.                                                                                         |
| `packages/sim/src/pet/behaviour.ts`  | Eligibility and the seeded roll.                                                                  |
| `packages/sim/src/pet/jobs.ts`       | The ledger of who cleared up.                                                                     |
| `packages/sim/src/pet/upkeep.ts`     | The shopping and the five actions.                                                                |
| `packages/sim/src/pet/grievance.ts`  | What it does to bonds.                                                                            |

**119 tests, in five files beside the code.** Three of them found real design
holes while they were being written, and each is recorded in a comment where
it was fixed: the cat that could never go hungry while there was food in the
flat, the cat that could never climb back out of the quiet state, and a tray
penalty that was too small to reach the line it was supposed to reach.
