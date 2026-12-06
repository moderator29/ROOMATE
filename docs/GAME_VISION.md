# ROOMATE: Life in the Trenches — the vision

By EBEN STUDIO. Written 2026-12-05.

---

## What it is

ROOMATE is a 3D multiplayer life sim you play in a browser on your phone. You
are a raccoon. You share a flat with other raccoons, most of them other people.
Rent is due. The fridge is a battleground. Someone has left the dishes again.

It plays in portrait, on a phone, with one thumb. There is nothing to install
and no console to buy: a link opens a living flat with real people in it.

Three words from the brand board say the loop better than a paragraph would:
**Survive. Decide. Repeat.**

---

## Who it is for

People who enjoy cosy, funny, social games and play them on a phone in short
bursts — on a bus, between lectures, on a sofa with a friend in the same room
somewhere else in the world. They want other people in the game, not an
opponent. They want a place to be rather than a level to beat.

It is written for a global audience from the first line. No country, no
currency, no flags, no local slang. The money is Coins. The jokes are about
shared living, which is the same everywhere.

---

## Why it is different

**Other people are the content.** Most life sims are single-player with a
social veneer. In ROOMATE the roommate who eats your food is a person, and that
is where the comedy and the friction come from.

**It is a real game, in a browser, on a phone.** Not a prototype with a canvas
and two buttons. A boot sequence, a title, a character you create, a flat with
daylight moving across it, needs that tick, and a HUD that was designed for a
thumb.

**Every event is a choice with a consequence.** The power cuts out. The landlord
knocks. A roommate takes the last of the pizza. Each one is a decision with a
cost and a possible reward — never a notification you dismiss.

**One connected world.** Create a character, move in, make the place yours, live
a day, work, earn, explore, socialise, progress, expand. Every screen is a view
onto a single persistent state. Nothing is an island, and nothing is a
disconnected demo.

**It can become global without becoming a hundred games.** One engine, a
hundred configurable country worlds, each one real enough that people who live
there recognise it. Start in Lagos, study in London, work in Tokyo, come home
for a festival — keeping your identity, your friends and everything you own.

---

## The world, as it grows

The flat sits inside a building, inside a neighbourhood, inside a city, inside a
country, on a world map. That nesting is the whole expansion plan in one line.

- **The flat.** Living room, kitchen, bedrooms, bathroom, balcony, hallways,
  laundry. Every major object does something; roommates interrupt each other;
  furniture is bought, moved and upgraded.
- **The neighbourhood.** Shops, restaurants, parks, transport, nightlife,
  other people's flats.
- **Work and money.** Delivery, restaurants, offices, cleaning, retail,
  freelance, and eventually your own business. Wages, rent, bills, savings, and
  the unexpected expense that ruins the week.
- **Other countries.** A hundred destinations, reached by an actual journey:
  an invitation, documents, a flight you book and sit through, immigration,
  baggage, and arrival somewhere that feels like a different world.

Nothing above the flat is built. All of it is designed, in `global/` and the
other design folders, so that building it is addition rather than rewrite.

---

## The gates

The founder's rule, and the reason this plan is credible: **finish one thing,
get it approved, then expand incrementally.**

| Gate               | What it delivers                                                                                         | State            |
| ------------------ | -------------------------------------------------------------------------------------------------------- | ---------------- |
| **1 — Clean Demo** | One flat, four raccoons, needs, a clock, an economy, real multiplayer, a full shell of screens around it | **In build now** |
| 2                  | The foundations the wider world needs: persistent identity, configurable world data, localisation keys   | Designed         |
| 3                  | A second country, end to end, as proof the architecture holds                                            | Designed         |
| 4                  | The travel journey                                                                                       | Designed         |
| 5                  | The documentation and embassy simulation                                                                 | Designed         |
| 6                  | International social life: invitations, hosting, group travel                                            | Designed         |
| 7                  | The global economy and the eleven leaderboards                                                           | Designed         |
| 8                  | The administration platform that makes a hundred countries an authoring job                              | Designed         |

Gate 1 is approved by the founder before Gate 2 is started. The gate plan, with
scope, dependencies, acceptance criteria and honest cost for each, is in
`global/15-GATE-PLAN.md` and `production/`.

---

## What we are honest about

A hundred countries researched to the standard this project sets — every fact
sourced, dated and graded, no stereotype presented as fact — is years of work,
not months. So the plan ships a catalogue of a hundred and a research pipeline:
ten deep countries at launch, the rest promoted from listed to playable as
research clears review. The map never pretends a country is ready when it is
not.

The administration platform is a product in its own right and costs months, not
weeks. The documentation simulation is the most sensitive system in the game and
is designed so it cannot be mistaken for real immigration advice: invented
categories, no real form or body named, a standing in-fiction disclaimer.

And the demo comes first. A beautiful plan for a hundred countries is worth
nothing until one flat is genuinely good.

---

## The bar

Our demo should stand next to a social life sim that has been live for three
months and not look early.

That means: a boot and title sequence, not a white flash. A pressed state that
moves. A number that counts up. A sound on every confirm. An empty state with a
drawing and a line of writing. Thirty frames a second on a mid-range Android
phone. No lorem, no filler, no emoji, no debug text, nothing that looks
machine-made.

Where to go next: `MASTER_GAME_DESIGN.md` for the whole design, `README.md` for
the map of everything, `TODO.md` for where the build stands today.
