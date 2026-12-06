# ROOMATE — Jobs and the economy

Agent A8, 2026-12-05. Gates and provenance tags per `CORE_GAMEPLAY.md`.

---

## 1. What exists today

**Built**, `Gate 1`.

| Thing                                              | Where                                   |
| -------------------------------------------------- | --------------------------------------- |
| The Coin, integer minor units, compact formatting  | `packages/content/src/money.ts`         |
| One shared household balance, starting 1,600 Coins | `packages/content/src/economy.ts`       |
| Rent: 1,200 Coins every 7 sim days, 180 late fee   | same                                    |
| Four chores paying 30-50 Coins                     | same                                    |
| Interactions that cost and pay Coins               | `packages/content/src/interactions.ts`  |
| Rent charging, late fees, chore crediting          | `packages/sim/src/economy/household.ts` |

**Decided** (`docs/DECISIONS.md`, 2026-12-05): one invented currency, the Coin,
code `RMC`, never written with a real currency symbol, always a gold coin icon
and a compact number.

---

## 2. The arithmetic problem, stated honestly

Rent is 1,200 Coins a week. The four chores pay 170 Coins a day between them,
so a flat that does every chore every day earns 1,190 a week. **The demo
economy is balanced to within ten Coins of impossible, and there is no other
income.** That is a tense demo and a dead game.

So the Gate 1 economy is a _pressure device_, not an economy, and that is
fine — but it means every statement about jobs below is `Gate 2`, because
jobs need somewhere to work, persistence to be worth doing, and a rebalance of
rent against wages. Attempting jobs inside Gate 1 would require the
neighbourhood, and the neighbourhood is Gate 2.

**Proposal**, `Gate 1`, cost XS: add **one** income verb inside the flat so
the demo is survivable by play rather than by luck — the `laptop` object kind
already exists in the apartment data. A `Freelance` interaction: 90 sim
minutes, 120 Coins, costs energy and social. One line of content, it fixes the
demo's arithmetic, and it is the seed of the whole jobs system.

---

## 3. The two wallets

`Gate 2`. **Proposal**, following the founder's ownership split in
`VISION.md` section 4: money is listed under **personal**, but rent is
**shared**.

Both are true, so there are two wallets:

| Wallet        | Owner      | Pays for                                          | Filled by                           |
| ------------- | ---------- | ------------------------------------------------- | ----------------------------------- |
| Personal      | One player | Your food, your clothes, your pet, your transport | Wages, your share of chore pay      |
| Household jar | The flat   | Rent, bills, repairs, shared groceries, furniture | Contributions, shared quest rewards |

**The loop this creates is the best one in the game.** Every payday you decide
how much goes in the jar. Contribute too little and rent fails and everybody
suffers, including you. Contribute too much and you cannot buy the hat.
Everyone can see the ledger. That is a real social decision, made weekly, with
real stakes, and it costs almost nothing to build on top of what exists.

**The ledger is the feature.** A list on the in-game phone: who paid in, how
much, on what day. No arithmetic is hidden. Shame is the enforcement
mechanism, not a rule.

```
Contribution { playerId, amountMinor, onDay }
LedgerEntry { kind: 'rent'|'bill'|'contribution'|'purchase'|'repair',
              byPlayerId | 'house', amountMinor, onDay, note }
```

Cost: S for the two wallets and the ledger, once identity exists.

---

## 4. Jobs

`Gate 2`. **Proposal**, shaped by the founder's list in `VISION.md` section 8:
food delivery, restaurant, office assistant, cleaner, retail, freelance.

### What the player does, moment to moment

This is the part that decides whether jobs are good or filler. Three options,
and the choice matters:

| Model                 | What it is                                                                                                      | Verdict                                                                                                     |
| --------------------- | --------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| **Idle shift**        | Tap "work", wait 4 sim hours, collect Coins                                                                     | Cheap, but it is a timer, not a game. It also takes the player out of the flat, which is where the game is. |
| **Mini-game shift**   | A bespoke small game per job                                                                                    | Expensive (one small game per job), and mini-games age badly                                                |
| **Interaction shift** | A shift is a short sequence of the same tap-an-object interactions the flat uses, in a job venue, under a timer | **This one.** Reuses the entire interaction system, no new mechanic, and it reads as the same game          |

Go with the third. A restaurant shift is: carry a plate to table 3, wash up,
take an order, repeat, with the clock running and a quality score. Every verb
is one the player already knows from the flat. The venue is a small room, the
objects are the same object kinds, and the pay scales with the score.

### The loop

Find a job on the phone → apply (a gate on skill, level or relationship) →
travel to the venue → work a shift of linked interactions → get scored → get
paid on a schedule, not immediately → spend or contribute.

**Paid on a schedule, not immediately** is important. Wages arriving every
third sim day makes the week have a rhythm, makes borrowing meaningful, and
makes the rent deadline bite.

### Why it rewards

Three reasons, in order of strength: it is the only way to afford the thing
you want; the quality score is a skill you can visibly get better at (Graft);
and a promotion changes the shift itself, not just the number.

### The job list

| Job        | Venue                   | Shift verbs                | Skill gate  | Pay band                   |
| ---------- | ----------------------- | -------------------------- | ----------- | -------------------------- |
| Freelance  | The flat, laptop        | Type, rest, type           | none        | low, flexible              |
| Cleaner    | Any venue               | Scrub, tidy, bins          | Tidying 1   | low                        |
| Delivery   | Street, needs transport | Collect, travel, hand over | none        | low, faster with a vehicle |
| Retail     | Shop                    | Stock, serve, till         | Charm 1     | medium                     |
| Restaurant | Restaurant              | Carry, wash, serve, cook   | Cooking 2   | medium                     |
| Office     | Office                  | Sort, type, meeting        | Composure 2 | high, rigid hours          |

Six jobs, each attaching to a different skill, each a different shape of
schedule. That is enough. A seventh job is content, not design.

### Multiplayer

Two players can work the **same shift** at the same venue, and a co-worked
shift scores higher than two solo shifts. That is a deliberate nudge to play
together, and it is free: the venue room is already a Colyseus room.

Jobs are personal, so one player working does not block another. A venue has a
capacity, so a popular shift queues (reusing the occupancy system from
`DAILY_LIFE.md` section 3).

### Data

```
JobDef { id, venueKind, shiftVerbs[], skillGate, payBandId,
         shiftMinutes, scheduleDays[], promotionLevels[] }
Employment { playerId, jobId, level, shiftsWorked, score, nextPayDay }
```

All job tuning in `packages/content`, keyed by a pay band so a later country
pack can change wages without touching the job (`docs/global/01-ARCHITECTURE.md`).

### Cost

The shift system and one job: M, about two weeks. Each further job: 2-3 days
of content plus the venue art. Six jobs plus venues: **L, about seven weeks**
with art, assuming venues reuse the existing prop registry.

---

## 5. Bills

`Gate 2`. **Proposal**, cost S.

Rent exists. Bills do not, and bills are better than rent for one reason:
**they are caused by behaviour.** Rent is a fixed tax; the electricity bill is
the TV nobody turned off.

| Bill        | Driven by                                | Due                            |
| ----------- | ---------------------------------------- | ------------------------------ |
| Electricity | Appliance-hours used since the last bill | Every 7 days, offset from rent |
| Water       | Showers, laundry, washing up             | Every 7 days                   |
| Internet    | Flat, fixed                              | Every 14 days                  |

Each is metered by the sim as usage accrues, and each is visible as a running
number on the phone **before** it is charged. Now turning off the lamp is a
decision, the Night Owl is expensive to live with, and the flat argues about
something real.

This is a very high value-to-cost system: the metering is one counter per
category incremented inside interactions that already exist.

**Keep the total mild.** Bills should be about 15% of rent. They are texture
and blame, not a second rent.

---

## 6. Shops and spending

`Gate 2`. The shop **screen shell** exists; it has nothing behind it.

### The sinks, in priority order

A game economy needs places for money to go. In order of how much they
improve the game per Coin removed:

1. **Food** (pantry, `DAILY_LIFE.md` 5.1) — recurring, necessary, contested.
2. **Rent and bills** — recurring, shared, the core pressure.
3. **Repairs** — punitive, caused by behaviour.
4. **Furniture and upgrades** (`HOUSING_AND_PROPERTY.md`) — permanent, shared,
   visible to everyone who enters the flat.
5. **Cosmetics** — permanent, personal, the safe reward.
6. **Pets, transport** — permanent, personal, with upkeep.

### The rule

**Every Coin sink must be visible in the world.** A purchase that only changes
a number on a screen is a tax. A purchase that puts a new chair in the living
room that four people sit on is an economy. Where a sink cannot be made
visible, it should not exist.

### Shopping as a loop

Go to the shop → browse a stocked, changing list → the price moved since last
week → buy → carry it home (it is in your hands, visibly) → place or store it.
Carrying the shopping home is worth building: it is three seconds of animation
that makes the purchase real.

Cost: the shop venue and transaction: M. Stock rotation and price drift: S,
and it is what makes a player come back on a different day.

---

## 7. Personal businesses

The founder's missing-system #15: "open shops, restaurants, salons, fashion
stores, cafés and service businesses. Hire staff, manage stock and serve
customers."

`later`. **Proposal**, cost XL, and the honest answer is below.

### What it would be

**The loop:** buy or rent a premises → stock it → set prices → open → AI
customers and real players arrive → serve them or have staff serve them →
profit, reputation, upgrade. Away from the keyboard, the business runs at a
reduced rate so logging in has a reason.

**Why it rewards:** it is the end of the progression ladder. Everything the
player learned — cooking, charm, graft, the household ledger — becomes a
machine they own, and other real players are the customers. A player-run café
that other players actually visit is the strongest retention feature a social
life sim can have.

**Multiplayer:** this is the point. A business is a venue other players enter.
Co-ownership between flatmates. Employing another player is the deepest social
mechanic available — and the most abusable, so wages must be server-enforced
and escrowed, never a promise.

**Data:** premises, stock, price table, staff roster, reputation, an offline
accrual model, and a transaction log. That last one is where the fraud and
exploit risk lives.

### The honest cost

XL. Three to four months minimum, and it is the system most likely to be
exploited for real-money trading once Coins can move between players. It needs
an economy team, not a feature sprint. It also depends on jobs, venues,
persistence, inventory, offline simulation and an admin panel to police it.

**Recommendation:** do not build it. Build the **market stall** instead — a
single-room, stock-only, no-staff version in the neighbourhood, costing M.
It delivers nine-tenths of the fantasy at a twentieth of the cost, and if it
is popular it becomes the proof that the full version is worth funding.

---

## 8. Economic safety rules

Applies to every proposal here, `Gate 2` onwards.

1. **The server owns every Coin.** All transactions are server-side,
   zod-validated, idempotent, and logged. The client never computes a balance
   it then sends.
2. **Integer minor units only.** Already decided and already done
   (`money.ts`). No floats in money, anywhere, ever.
3. **No player-to-player free transfer** until there is moderation and an
   admin panel. Transfers are the vector for scams, begging and real-money
   trading. Contributions to the **household jar** are safe because the jar
   can only pay rent and shared goods. That distinction is deliberate.
4. **Offline accrual is capped.** Anything that earns while away caps at about
   8 sim hours, or the game plays itself.
5. **No real money in Gate 1 or Gate 2.** Monetisation is Gate 7 in
   `docs/global/15-GATE-PLAN.md` and nothing in this document presumes it.

---

## 9. Summary table

| Item                                       | Gate   | Cost    | Status                                   |
| ------------------------------------------ | ------ | ------- | ---------------------------------------- |
| Coin, household balance, rent, late fee    | Gate 1 | done    | Built                                    |
| One in-flat income verb (freelance laptop) | Gate 1 | XS      | Proposal                                 |
| Personal wallet, jar, visible ledger       | Gate 2 | S       | Proposal                                 |
| Shift system and one job                   | Gate 2 | M       | Proposal                                 |
| Six jobs with venues                       | Gate 2 | L, 7 wk | Proposal                                 |
| Behaviour-driven bills                     | Gate 2 | S       | Proposal                                 |
| Shop, stock rotation, carrying it home     | Gate 2 | M       | Proposal                                 |
| Market stall                               | later  | M       | Proposal                                 |
| Full personal businesses                   | later  | XL      | Proposed against                         |
| Player-to-player Coin transfer             | later  | —       | Proposed against until moderation exists |
