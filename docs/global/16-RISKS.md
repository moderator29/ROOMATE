# 16 — Risks

**Design only. Gate 1 completes and is approved first.**

Seven risks, each with what I would actually do. Ranked by what they cost if
ignored.

---

## 1. The research load for a hundred countries

**The risk.** `03 §7` measures it honestly: 30 to 47 hours per country to the
standard the founder has demanded, which is **3,000 to 4,700 hours** for a
hundred. One full-time researcher is two to three years. Five in parallel is
six to nine months and brings its own coordination and consistency problem.
This is not a schedule risk; at the briefed standard it is an impossibility
risk for a studio of this size.

What makes it worse: the standard is correct. Dropping it produces exactly
the hundred-flags failure the founder named.

**What I would do.**

1. **Ship a catalogue, not a hundred packs.** Ten `open`, ninety `listed`
   with honest written copy ("Not yet open. We research a country properly
   before we open it."). The world map looks global from day one; the
   research debt is visible and legitimate rather than hidden.
2. **Make the ladder a feature.** `listed → preview → open` lets players see
   a country being built, and a "which country next?" vote is cheap
   engagement that also tells you where to spend.
3. **Promote by demand, not by alphabet.** The analytics in `01 §4.14` say
   which countries players want.
4. **Build Gate 8 early.** The admin panel is what converts research hours
   into shipped content without engineering time. Its early delivery is the
   highest-leverage schedule change in the plan.
5. **Spend the research budget where it shows.** Housing, money, food,
   transport and language — in that order — produce almost all of the felt
   difference between the three worked packs. Architecture and soundscape are
   next. The rest can be thinner at `preview`.
6. **Publish the sources** (`14`, rank 21). Visible sources raise the quality
   of the research being done, because someone will check.

---

## 2. Cultural representation

**The risk.** A hundred countries rendered by a small team is a hundred
chances to be wrong in public, and getting it wrong is not a bug report — it
is a reputational event that is hard to undo, and it is worst in exactly the
countries whose players would otherwise be most delighted to be included.

The specific failure modes, from most to least likely: a country reduced to
its capital; a festival standing in for a life; traditional dress as everyday
dress; one dish as a cuisine; a region's accent used for comedy; a
religious object used as set dressing; poverty depicted only in poorer
countries.

**What I would do.**

1. **The reviewer rule is not negotiable** (`02 §5`, `03 §4`). At least one
   paid reviewer per country who lives there or is from there. At a realistic
   rate this is a few hundred pounds per country — **tens of thousands for a
   hundred countries, and it is the cheapest insurance in this document.**
   A pack without a reviewer stays at `preview`. All three worked packs here
   are at `preview` for exactly this reason.
2. **Keep the structural guards** in `03 §5`: the two-region requirement, the
   three-dish rule, the ordinary-Tuesday test, the no-duplicate-pack rule.
   They are in the validator, so they cannot be forgotten under deadline
   pressure.
3. **A kill switch per country** (`11`, area 21). If something is wrong, the
   country goes to `listed` in one click while it is fixed. Having this
   changes the character of the whole risk: a mistake becomes an hour, not a
   crisis.
4. **A fast, visible correction route.** A player-facing way to report a
   representation problem, a stated target for responding, and a changelog
   that says what was changed and why. Being corrigible in public is worth
   more than being right first time.
5. **Expect to be wrong somewhere.** Plan the apology and the fix, not just
   the prevention.

---

## 3. The legal-advice risk in the documentation system

**The risk.** Three distinct harms (`08 §1`): a player acting on a depiction
of a visa process; a political reading of who is modelled as hard to enter;
and a complaint from a real authority over a reproduced form, name or
category.

The first is the one that matters most. People make serious decisions about
migration with poor information, and a plausible-looking flow in a popular
game will be screenshotted out of context.

**What I would do.**

1. **Everything invented** (`08 §4`), enforced by a CI deny-list, not by
   discipline.
2. **The notice in six places** (`08 §0`), including in-fiction on the office
   wall, so it is unavoidable without being a legal-text wall.
3. **Refusal takes no identity input** (`08 §5`). The function signature
   itself is the control, and a reviewer can verify it in ten seconds.
4. **A legal read before Gate 5 ships.** A few thousand pounds. It is the
   best-value spend in the entire expansion.
5. **No outward links** (`08 §4`, rule 9), counter-intuitive but right.
6. **A standing rule for future changes**: if a change makes the §0 statement
   less true, the change is wrong.
7. **Consider the smaller version.** If after all that the risk still feels
   too high, the whole documentation layer can be reduced to a single "travel
   token" the player buys, with no office, no categories and no refusal. It
   loses a good system and it removes the risk entirely. That option should
   stay on the table until Gate 5 is approved.

---

## 4. Content moderation across borders

**The risk.** Open the game to cross-border social and you acquire, on day
one, an obligation to read reports in languages you do not speak, across time
zones you do not staff, with child-safety duties in jurisdictions you have
not read. This is a permanent operating cost, not a project.

**What I would do.**

1. **Make the phrase wheel the default** (`09 §8`). Curated, per-pack,
   translated expression is cheaper to moderate, better across a language
   barrier, funnier, and on-tone. Free text is friends-only and opt-in. This
   single decision removes most of the surface.
2. **No voice.** Already excluded by the stack (`01 §7`); keep it excluded
   for this reason too.
3. **No links, no free-text profile fields, no user-generated images except
   in-game photos** that are compositions of our own assets.
4. **Blocking is total and symmetric** (`09 §8`).
5. **Staff before you open.** Gate 6's approval requires a named person whose
   job is reading reports. Not a tool — a person.
6. **Treat every player as possibly a minor**, which rules out the mechanics
   that would otherwise need age verification.
7. **Keep the kill switch on chat**, per country and globally.

---

## 5. The asset budget against an 8 MB first load on a phone

**The risk.** A hundred countries of 3D content against a hard first-load
budget and a 30 fps floor on a 2021 mid-range Android. Naïvely done, the
first load grows with the catalogue and the game becomes unplayable on the
devices most of its audience has.

**What I would do** — this one is largely solved by the architecture, and
the discipline is in enforcing it:

1. **Nothing country-specific in the main bundle, ever** (`01 §4.12`). The
   first load does not grow with the catalogue. This is an invariant, checked
   in CI by a bundle-size assertion.
2. **The flight is the loading screen** (`07`). Two to four minutes of
   gameplay is a genuinely generous download window and it is the single best
   structural answer to this risk.
3. **Per-city budgets in CI** (`01 §4.12`): a city that misses its budget
   cannot be published, and the admin panel shows a budget meter while an
   artist uploads.
4. **The art direction is the performance strategy** (`13 §6`). Flat colour,
   no texture maps on architecture, instanced crowds, one material per kit.
5. **A low-data bundle variant** (`14`, rank 20) for the markets where it
   matters most — which, for a game with Lagos in it, is not a nice-to-have.
6. **Measure on the real profile**, not on a laptop. The reference devices
   are already fixed in `docs/DECISIONS.md`.

---

## 6. Server cost of a global, persistent, present world

**The risk.** Gate 1 is one process with no database. Gate 6 is multi-process
Colyseus with Redis presence, Supabase persistence, regional topology, a CDN
serving tens of megabytes per new player per city, and an analytics pipeline.
The step change in monthly cost is large, it arrives before revenue (Gate 7),
and presence fan-out across a friends graph is the kind of cost that scales
super-linearly if written carelessly.

**What I would do.**

1. **Measure cost per concurrent player at every gate** and record it. Gate 6
   has it in its regression checks for this reason.
2. **Rooms are cheap; presence is not.** Fan out presence to friends only,
   coalesce updates, and never broadcast a global player list.
3. **Two regions, not eight**, until the data justifies more.
4. **CDN egress is the sleeper cost.** Immutable, hashed, long-cached bundles
   and aggressive client caching (`02 §7`) are what keep it down. A pack
   republished carelessly invalidates caches for everyone — hence the
   patch/minor/major discipline in `02 §6`.
5. **Sleep empty rooms**, which Colyseus does, and keep persistence out of
   the tick.
6. **Country-of-the-month** (`14`, rank 22) concentrates players, which is
   cheaper per player than spreading them across a hundred quiet cities, and
   it is a better experience too.

---

## 7. Scope: a hundred countries designed before one flat is approved

**The risk, and I think it is the real one.** This document set describes
perhaps two years of work for a product whose first ten minutes have not yet
been shown to a player. The ordinary way a project like this fails is not a
technical failure. It is that the expansion becomes the plan, the demo gets
less attention because the interesting work is elsewhere, and eighteen months
later there is a magnificent architecture and nothing anyone has enjoyed
playing.

The founder has already seen this risk — rule 11 of the brief exists
precisely to stop it — and the single most valuable thing this document can
do is agree with that rule rather than erode it.

**What I would do.**

1. **Do not start Gate 2 until Gate 1 is approved** and has been put in front
   of people who are not in the studio. Not just approved — _played_.
2. **Do the eight cheap items in `01 §6` and nothing else** from this set
   during Gate 1. One day, no visible change, no risk to the demo.
3. **Treat Gate 3 as the real decision point.** One second country, end to
   end, is the smallest thing that proves or disproves the whole expansion.
   If the second country does not feel genuinely different, stop and
   reconsider; the problem will not be fixed by ninety-eight more.
4. **Be willing to ship a five-country game.** Five countries done to the
   standard in `04`, `05` and `06`, with travel, documents and social, is a
   better product than a hundred thin ones — and it is a far better product
   than an unfinished hundred.
5. **Keep the demo team and the expansion team from being the same people at
   the same time.** If they must be, the demo wins every scheduling conflict,
   in writing.

---

## One thing in the brief I think is a mistake

The brief's requirement 1 asks to _"research all 100 countries individually"_
and requirement 2 for _"100 Country Packs"_ before launch. Those two
requirements, taken together and taken literally, are not achievable at the
quality standard the same requirement sets, by roughly an order of magnitude
of effort (`03 §7`).

They do not need to be. The requirement that _matters_ — that no country is a
template with a flag swapped — is fully satisfied by ten researched countries
and a visible, honest ladder for the rest. A hundred `listed` destinations on
the world map gives the founder the global scale they are after on day one.
Promising a hundred _researched_ destinations on day one risks delivering
neither the scale nor the quality.

The second, smaller thing: **the flag-and-landmark visual direction in
references `01`, `03`, `05` and `06`** is in tension with the brief's own
anti-stereotype rule. A world of monuments and flags is the postcard view.
The ordinary street — a market shed, a terrace, a back lane with overhead
cables — is both more respectful and, at this art style, more distinctive.
That is a founder's call and it should be made deliberately (`13 §1`).
