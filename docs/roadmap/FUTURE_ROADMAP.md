# Future roadmap

The ambition, staged so each step ships something playable. ROOMATE is global:
no country, city, currency, slang, flag or landmark, at any gate.

The reference the founder keeps reaching for is an open-world city game: you
leave the house, the street is alive, places are worth going to, and the world
carries on without you. That is the right north star. It is also three or four
gates of work, and the way to get there without a year of unplayable scaffolding
is to open **one destination at a time**, each one finished.

`packages/content/src/destinations.ts` already holds the spine: six places,
one open. Each gate below opens one and makes it worth the trip.

---

## Gate 1 — the Clean Demo _(built; blocked on deploy)_

One flat, three roommates, one week, two devices. See `CLEAN_DEMO_SCOPE.md`.

## Gate 2 — out the front door

**The pitch:** the flat stops being the whole world.

- The **corner grocery** opens. Walk there, buy food, carry it home, cook it.
  This is the first real loop that leaves the apartment and comes back.
- A **street** between the two: one block, walkable, with raccoons who are not
  your roommates going about their business.
- **Travel** as a moment, not a menu: a short walk with a camera that opens up,
  not a loading screen.
- The economy gets a second side. Right now money only leaves on rent.

**Why this one first:** it proves the hardest unknown — that the game can hold
more than one place at a time on a phone — against the smallest new content.

**Biggest risk:** draw calls and memory when two locations are resident. See
`TECHNICAL_RISK_REGISTER.md`.

## Gate 3 — the block is alive

- The **park** and the **noodle place** open.
- Ambient raccoons with somewhere to be, not set dressing on a loop.
- Weather and a day/night that changes what is open and who is out.
- Reputation: the flat has a standing on the block.

## Gate 4 — a reason to come back

- **Persistence**: accounts, a save that survives a new device. Supabase, as
  CLAUDE.md section 7 fixes.
- Progression past one week; the rent clock becomes a season.
- Real friends, real invites, the **nightlife strip** as the place you meet.
- The **transport hub**: more than one block exists.

## Gate 5 — the world

- Several households, visiting, neighbours.
- Jobs worth having rather than a chore that pays.
- Ownership: furniture, upgrades, a flat that becomes yours.
- Live events the whole world sees at once.

---

## What "GTA vibes" actually means here, concretely

It is worth naming, because the phrase can mean "crime game" and that is not
what this is. What makes that genre feel the way it does, and what each costs:

| The feeling                  | What produces it                          | Gate |
| ---------------------------- | ----------------------------------------- | ---- |
| The world is bigger than you | Places you can see but not yet reach      | 2    |
| It carries on without you    | NPCs with somewhere to be                 | 3    |
| Going somewhere is a moment  | Travel with a camera, not a loading bar   | 2    |
| You own a piece of it        | Furniture, upgrades, a flat that is yours | 5    |
| It has a voice               | Radio, ambient sound per place            | 3    |
| Freedom to ignore the plot   | Quests that wait rather than block        | 2    |

The one that buys the most feeling per unit of work is the third: **travel as
a moment**. It is a camera move and a sound, not a new system.
