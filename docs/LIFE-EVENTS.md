# Life beyond the flat: an assessment, not a schedule

> **CORRECTED 8 December, and the corrections matter.** This document was
> written against a reading of the code that was wrong in three places. A
> fresh lane checked it and I confirmed all three myself. Read the
> corrections before the assessment, because two of them remove work the
> document says still needs doing:
>
> 1. **There are seven events, not twenty-five.** Six in `HOUSE_EVENTS` plus
>    `FLAT_ARGUMENT`, held out of rotation on purpose.
> 2. **Health and illness ARE modelled.** §4.2 below says they are not.
>    `packages/content/src/life/illness.ts` has falling ill in full — a
>    visible cause, a warning stage, a choice when it bites, nursing by a
>    roommate — and **our invented clinic already exists: the Mend**, a small
>    place on the Row with a waiting room and a kettle.
> 3. **Absence IS expressed.** §4.3 below says nothing in the code can say
>    "this character is elsewhere and unavailable". `awayFromFlat` says
>    exactly that, and `packages/sim/src/life/burden.ts` and `bill.ts` turn
>    days away into a rent share and chores nobody did.
>
> All three come from the **Spell framework**, built 7 December and recorded
> in `docs/DECISIONS.md`. The neighbour row, the Watchhouse, a stretch away
> and the Night Class are already laid in as data with `drawn: false`.
>
> **What survives, and it is still the finding that matters:** a Spell stage
> is a stretch of weather, not a sequence of moments. It has no place you
> walk to, no cast standing in it, no clip and no order. `HouseEventDef` is
> still a title, a line, choices and number deltas. So the gap is narrower
> and sharper than this document claims — it is the _minute_, not the arc.
> `docs/SCENE-PRIMITIVE.md` designs for the real gap.

> **Status: assessed, not scheduled. 8 December.** The founder asked for six
> further areas of life to be considered, and closed the ask with the
> instruction that matters most here: _"These are additional scenarios and
> potential future content. Please assess how the systems could accommodate
> them, but keep the initial development scope and delivery milestones
> protected."_
>
> So this document decides nothing about what ships next. It answers one
> question — **can our systems carry these, and what would have to be true
> first** — and it protects the gates by saying plainly which parts are
> cheap, which are expensive, and which cannot be built on what we have at
> all without becoming the thing he forbade.
>
> Nothing in `docs/TODO.md` moves because of this file. No gate grows.

---

## 1. The one sentence that governs the whole assessment

> _"The important thing is that these should be interactive experiences
> rather than simple text notifications. Characters should physically visit
> the relevant locations, interact with other characters and experience
> visible consequences."_

And his worked example: _"if a roommate is arrested, the player should see
the police arrive, the character being taken away and the resulting impact
on the household."_

Read against our code, that sentence is not a polish note. It is a finding
about the architecture, and it is the reason this document exists.

## 2. The finding: our event system is a card machine

We already have an event system, and it is good at what it does. The
incident director in `packages/sim/src/events/director.ts` carries a seeded
RNG, caps the day at two incidents so the flat is not a game show, honours
cooldowns and phases, and fires at most one event at a time because two at
once reads as noise. **Seven** events are written in `packages/content/src/events.ts` — this
document originally said twenty-five, which was wrong.

But look at what an event _is_. `HouseEventDef` is:

- a `title` — two or three words
- a `line` — the situation, in one line
- `choices` — each with a `label`, an `outcome` string, and `effects` that
  are need deltas, a money delta and a cleanliness delta
- `weight`, `phases`, `cooldownDays`

That is the complete vocabulary. **An event has no place, no cast, no
duration and no beats.** It cannot say _where_ it happens, _who else is
there_, or _what the player watches_. Its entire output is a card with
buttons and some numbers that move.

Which means: if the six new areas were written as `HouseEventDef`s
tomorrow, an arrest would be a card saying "The police are here" with three
buttons, and a hospital stay would be a card saying "You feel unwell" with
a coin cost. That is **precisely** the "simple text notification" the
founder ruled out, and we would have built it while believing we were
following the brief, because the system would have accepted the data
without complaint.

The gap is not content. It is that we have no way to express _a thing that
happens in a place, over time, with people in it._

## 3. What we already have, and it is more than half of it

The physical half of his sentence is largely built. This is the good news
and it is why these scenarios are plausible rather than fantasy.

| What he needs                                              | What exists                                                                                   | Where                                                                              |
| ---------------------------------------------------------- | --------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| Places you can go to                                       | The world graph: `world → country → city → district → block → building → floor → unit → room` | `packages/world/src/graph.ts`                                                      |
| A place with opening hours and somebody behind the counter | `Venue` — declares its shelves, its hours, its keeper, its price multiplier, all as data      | `packages/world/src/venue.ts`                                                      |
| Arriving somewhere and standing in the right spot          | `Mouth` and `Landing`, and `placeArrival`                                                     | `packages/world/src/portal.ts`                                                     |
| Getting there                                              | The travel system                                                                             | `packages/sim/src/travel`, `packages/content/src/destinations.ts`                  |
| A real door into a real building                           | Proved twice now: the dealer's door at the end of Market Row, and the shops                   | `dcddf4c`                                                                          |
| Using an object, and talking to somebody                   | `InteractionTarget` with a zod schema, `interactionTargets`, `act(targetId, actionId)`        | `3221235`                                                                          |
| People who go places on a schedule                         | Crowd agents with routines, 600 citizens, keepers who hold a counter                          | `packages/sim/src/ai/crowd`                                                        |
| Consequences that stick                                    | Relationships, standing, the profile, the wallet, needs                                       | `packages/content/src/relationships.ts`, `standing.ts`, `packages/sim/src/profile` |
| A thing that takes days and has to be seen through         | Quests                                                                                        | `packages/sim/src/quests`                                                          |

**A hospital, a police station, a school and a nightclub are each the same
shape as a shop we have already built**: a venue, with hours, with a mouth
you walk through, with somebody standing behind a counter, in a block on a
street. We are not missing the ability to make places. We proved that
tonight with a vehicle dealer.

## 4. What is actually missing

Five things. Only the first is architectural; the rest are ordinary work
once it exists.

### 4.1 A scene: the missing primitive

The thing we have no word for. A **scene** would be an event that knows:

- **where** it happens (a place id in the world graph)
- **who** is in it (the player, which roommates, which NPCs — and an NPC
  who has to _arrive_, which is the police turning up)
- **beats** in order, each one a thing you watch or do, not a line you read
- **how long** it lasts, in sim time, possibly across days
- **what it leaves behind** when it ends

Everything in section 5 below hangs off this one primitive. Without it,
each of the six scenarios either becomes a card, or gets hand-built as a
one-off with its own bespoke code — and six bespoke one-offs is how a
codebase stops being able to add a seventh.

This is the piece to design properly, once, before any of the six content
areas is written. It is also the piece that would make the twenty-five
events we already have better, because the good ones among them are scenes
pretending to be cards.

### 4.2 Health is not modelled — WRONG, see the correction at the top

The five needs are `hunger`, `energy`, `hygiene`, `social`, `sanity`
(`packages/content/src/needs.ts`). **There is no health and no illness.**
Sickness is not a low need — you can be perfectly fed, rested and clean and
still be ill, and being ill has to be able to _stop you doing things_,
which no need currently does. Hospital and sickness need a new state with
its own rules: how you catch it, what it blocks, how it clears, what
speeds recovery, and what a roommate can do to help.

### 4.3 Absence: a roommate who is not there — WRONG, see the correction at the top

This is the half of his example that is easy to miss. _"the resulting
impact on the household."_ A roommate in hospital, in custody or in prison
is **not in the flat for days**, and the flat is a shared-chore,
shared-rent machine. Their dishes do not get done. Their share of the rent
does not arrive. Nothing in the code can currently express "this character
exists but is elsewhere and unavailable", and that absence is where the
drama actually lives — it is the difference between a cutscene about an
arrest and an arrest that costs you something.

### 4.4 Multi-stage arcs

A `QuestDef` is one condition, one target number, one due day, one reward.
An arrest is not that shape: incident → the police arrive → the station →
questioning → custody → an outcome, over days, with the household running
short-handed throughout. Quests would need stages, or scenes would need to
be able to chain.

### 4.5 An NPC who arrives because something happened

Crowd agents have routines — they go places on a schedule. Nothing can
currently say _"two officers leave the station now, walk to Number 14, and
take this character away."_ Summoning a named NPC to a place on cue, and
having them leave with somebody, is new.

## 5. The six, each costed honestly

Ordered by what they cost us, not by how interesting they are.

### Cheapest: the three that are venues plus a scene

**School and university.** A venue with hours, a timetable, classes you
attend, assignments with due days — and quests already do due days. The
nearest thing to systems we have. Its real cost is content: lessons,
examinations, friendships, a graduation worth reaching.

**Nightlife.** A venue that is open when everything else is shut, which is
the one genuinely new thing it brings: our clock has a night that is
currently only for sleeping. Dancing is animation and music; meeting people
is the crowd we already simulate; spending money is the purchase path we
already have; the consequence of a late night is `energy` tomorrow, which
the needs system already does well. **Tone note:** the fun is the night out
and the state of you the next morning, not what you drank.

**Hospital and sickness.** The venue is easy. The cost is §4.2 — health is
a new state, not a new place — plus the thing that makes it worth building:
_other roommates supporting them_, which is a care interaction between
players and the first time one player's state gives another player
something to do.

### Dearest: the three that need absence, authority and an arc

**Neighbour disputes.** Needs neighbours who are _persistent characters with
a memory_, not ambient crowd. A noise complaint only lands if the neighbour
remembers last Tuesday. It is also the natural trigger for the next two,
which is an argument for building it first of the three.

**Police and custody.** Needs §4.5 (an NPC who arrives on cue and leaves
with somebody), §4.3 (absence), §4.4 (an arc over days), and a written
civic system — see §6.

**Prison.** The deepest, because it is absence measured in days rather than
hours, and because _"affecting the other roommates and their household
responsibilities"_ means the flat has to keep running, visibly worse,
while somebody is gone. Everything prison needs is something one of the
other five also needs, which is the argument for doing it last rather than
never.

## 6. Two constraints that are not negotiable

**The civic system is invented, like the money.** `CLAUDE.md` §5: no
country-specific setting, currency, slang, flags or landmarks, and
`packages/world/src/neutrality.test.ts` fails the build over it. Police,
custody and prison are the most country-specific things in the list — every
player's idea of them is their own country's — so they would need an
invented civic body with invented procedure, the way the Coin is invented
money. No real force, no real rank, no real law, no uniform anybody can
place on a map. This is a design requirement, not a legal footnote, and it
should be settled in writing before a line is built.

**The tone stays this game's tone.** ROOMATE is funny, warm and about
sharing a flat with people who annoy you. These six are inconveniences and
stories, not grim ones: an arrest is embarrassing and expensive and leaves
the washing up to somebody else. Nothing here is graphic, nothing is
punishment, and the consequence is always something the household has to
work around together. That is what makes it ROOMATE rather than a different
game with a jail in it.

## 7. What I recommend, given that the scope is protected

1. **Build nothing from this list now.** The current gates stand.
2. **When one of them is next opened, design the scene primitive (§4.1)
   first**, because it is the one thing all six share and the one thing that
   cannot be retrofitted cheaply. Designing it alone, with no content
   attached, is a small piece of work with a large payoff — and it improves
   the twenty-five events we already have.
3. **Health (§4.2) is the second-cheapest unlock** and the one with the most
   reach: sickness, recovery, a roommate caring for another, and a reason
   for hygiene and rest to matter beyond a bar going down.
4. **If one area is ever to be a pilot, make it school.** It is the only one
   whose cost is almost entirely content rather than architecture, so it
   proves the scene primitive against something forgiving before the
   primitive is asked to carry an arrest.
5. **Settle the invented civic system in writing (§6) before, not during,
   any police work.**

## 8. The honest summary for the founder

Our systems can carry all six, and the places half is largely built —
venues, doors, arrivals, travel, interactions and a crowd that goes places
on a schedule are all live and proved. What we do **not** have is a way to
express an event that happens somewhere, with people in it, over time; a
character who is ill; or a character who is _absent_ and whose chores go
undone. Those three are the real work, and the third one is where his own
example gets its weight.

The thing worth saying plainly: his instruction that these be interactive
rather than notifications is the correct call _and_ a change to how our
event system works. If we had taken the six scenarios and written them as
events tomorrow, we would have shipped six cards with buttons and believed
we had done the job.
