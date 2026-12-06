# 10 — Economy and rankings

**Design only. Gate 1 completes and is approved first.**

---

## 1. Money

The recommendation from `01 §4.6`, restated here because it is the biggest
economy decision in the expansion.

**One global currency, the coin. A per-city price index. No live exchange
rates.**

```ts
export interface CityEconomy {
  readonly priceIndex: number; // 1.00 is the global baseline
  readonly wageIndex: number; // moves with it, so the ratio is designed
  readonly rentIndex: number; // may diverge: this is where cities bite
}
```

A coin is worth the same everywhere. What changes is how many coins a thing
costs and how many a shift pays. Lagos: low prices, low wages, rent paid a
year at a time. London: high prices, higher wages, rent a third of your
income every month. Tokyo: high prices, high wages, a large non-refundable
cost to get through the door. All three come from four numbers per city, all
anchored in researched data (`04`, `05`, `06`).

**Why the rent index is allowed to diverge from the wage index.** Because
that divergence is the actual, researched, lived experience the game is
about. ONS data gives London rents nearly three times the North East's inside
one country (`05 §2`); the UK minimum wage against the London average rent
consumes roughly two-thirds of a full-time month (`05 §8`). That ratio is the
game. Flattening it to be "fair" across cities would delete the only thing
that makes the cities feel different in the wallet.

### The flavour layer

A pack declares a `localUnit` — naira, pound, yen — and the world uses it
_visually_: a market stall's chalk price board, a shop's price tag, a rent
letter. The player's ledger, wallet and every number in the interface is
coins. The fiction of local money is there; the accounting complexity is not.

### If the founder wants true multi-currency

It is buildable and it is expensive. It needs: a `Money` type of integer minor
units with a currency tag; a double-entry ledger so a conversion cannot
create or destroy value; a rate table published by admin on a schedule (never
live-fetched); a conversion venue with a spread; and an anti-arbitrage rule,
because the moment two currencies and a rate exist, players will cycle money
between them. Estimate: six to eight weeks, plus a permanent operational job
setting rates. I would not do it before the game has players, and I would
want to know what it adds that a price index does not.

---

## 2. Earning

| Source                     | Cadence            | Scales with                                     |
| -------------------------- | ------------------ | ----------------------------------------------- |
| Jobs and shifts            | Per shift          | City wage index, skill, job tier                |
| Chores and household       | Daily              | The existing household system in `packages/sim` |
| Quests and events          | Occasional         | Difficulty                                      |
| Hosting                    | Per visit          | Preparation quality, number of guests           |
| Festivals and competitions | Seasonal           | Placement                                       |
| Businesses                 | Passive, late game | Investment, staff, location                     |
| Property                   | Passive, late game | Rent received, maintenance                      |

### Careers, including abroad

A career is a ladder of job tiers within a sector. A player's progress is
**global**, not per-country: skill earned waiting tables in Lagos counts
toward waiting tables in Tokyo. What differs by country is the _entry
requirement_ (a work document, `08 §6`), the _pay_ (the wage index) and the
_workplace_ (the pack's venue).

That is the design answer to "work abroad": not a separate career system, but
the same ladder in a different place with different money and a document
gate. It costs almost nothing beyond the document system and it means a
player's investment follows them, which is the home-progression guarantee
applied to work.

### Property

Three tiers, and the third is the long game.

1. **Rent** — the default. A clock and a bill.
2. **Own your home** — a large purchase, no more rent, maintenance instead,
   and the freedom to rebuild the interior.
3. **Own property you let out** — buy a second dwelling, let it, receive rent
   from NPC tenants or from players, pay for maintenance and repairs. This is
   the best long-term coin sink and the best status symbol in the game, and
   it is where a player who has "finished" the game keeps playing.

Owning property in several countries is the end-state flex, and it ties
directly into the multiple-homes design in `09 §6`.

---

## 3. Spending

Coin sinks, in rough order of how much they should absorb:

1. Rent, bills and maintenance — the constant pressure
2. Property purchase — the big one
3. Travel: tickets, cabins, baggage, document fees
4. Furniture and home customisation
5. Clothing and cosmetics
6. Food and daily living
7. Hosting: food, drink, decoration for a party
8. Business investment
9. Gifts and souvenirs — the only player-to-player value transfer, and
   capped (see §6)

A healthy economy needs sinks that grow faster than income, or the late game
inflates. Property and multiple homes are the designed answer.

---

## 4. The eleven leaderboards

The brief asks for eleven. Each one here answers three questions: what does
it measure, can it be cheated, and does it make someone want to play
differently tomorrow? A leaderboard that fails the third is cut.

| #   | Board     | Measures                                                                           | Period   | Scope                                |
| --- | --------- | ---------------------------------------------------------------------------------- | -------- | ------------------------------------ |
| 1   | Wealth    | Net worth: coins plus property plus inventory value                                | Season   | Global, country, city, friends       |
| 2   | Career    | Highest job tier reached, weighted by sector breadth                               | Season   | Global, country                      |
| 3   | Property  | Dwellings owned, weighted by value and condition                                   | Season   | Global, country                      |
| 4   | Traveller | Countries visited, weighted so the first visit counts most                         | All-time | Global, friends                      |
| 5   | Host      | Guests hosted, weighted by distinct visitors and preparation                       | Season   | Global, country, friends             |
| 6   | Household | Flat cleanliness and rent paid on time, as a household not an individual           | Season   | City, friends                        |
| 7   | Style     | Cosmetic sets completed and outfits rated by other players' likes                  | Season   | Global, country                      |
| 8   | Festival  | Points in the current seasonal event                                               | Season   | Global, country, city                |
| 9   | Skill     | Best score in a chosen activity: cooking, cleaning, dancing                        | Season   | Per activity, global                 |
| 10  | Social    | Reputation: friendships maintained, invitations honoured, reports **not** received | Season   | Friends and country only — see below |
| 11  | Country   | The aggregate of a country's players' scores, normalised by player count           | Season   | Global                               |

**Board 10 is friends-and-country only, deliberately.** A global "most
popular raccoon" board rewards mass friend-adding and punishes people who
play with three friends. Reputation is better as a private, personal number
with a friends comparison.

**Board 11 needs care.** A country leaderboard is the most engaging idea here
and the most dangerous: it can become a nationalist scoreboard. Mitigations:
normalise by active player count so a large country does not simply win;
score only _in-game_ behaviour, never anything about the real country; rotate
the metric by season (this season it is hosting, next it is festivals) so
nobody's country is permanently bottom; and show a band ("top quarter")
rather than a rank for the lower half.

### Country and city scoping

Every board filters to global, country, city and friends. **The friends view
is the one most players will actually use**, and it should be the default tab.
A global top-100 that a player will never enter is wallpaper; a board with
their six friends on it is a reason to come back.

---

## 5. Seasons

A season is eight weeks. It has a theme drawn from the packs' own calendars
(a harvest season, a festival season), a seasonal board set, a reward track,
and a reset of seasonal boards at the end. All-time boards (Traveller) do not
reset.

Rewards are **cosmetic plus convenience**: outfits, home decoration, a title,
a frame, an airline status tier. No seasonal reward grants coins at a rate
that makes a season mandatory, and nothing earned in one season becomes
unobtainable in a way that makes a returning player feel locked out — items
return in later seasons in recoloured form.

Admin schedules seasons, sets the theme and can extend one. Extending a live
season is the single most useful emergency control an operator has, and it is
in the panel (`11`).

---

## 6. Anti-cheat and ranking integrity, given a server-authoritative design

The existing server is already well built for this: every intent is
zod-validated, movement is re-simulated server-side, there is a per-client
message budget with flood strikes, per-action cooldowns and a room ceiling.
That is a good foundation and the global layer extends it rather than
replacing it.

### The threat model

| Threat                                          | Mitigation                                                                                                                                                                                                                                                        |
| ----------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Modified client sends false results**         | It cannot. The client sends intents; the server computes outcomes. This is already true in `HouseRoom` and must stay true for every new system. Nothing in travel, documents, economy or scoring accepts a client-computed value                                  |
| **Speed or teleport to farm time-gated things** | Movement is re-simulated against the same deterministic step; positions that do not follow are rejected. Already built                                                                                                                                            |
| **Macro / bot farming shifts and chores**       | Rate limits per action per sim day; diminishing returns on repetition; a shift requires a sequence of interactions at the right places, which is expensive to automate; behavioural flags on perfectly regular timing                                             |
| **Multi-accounting to farm social scores**      | Hosting and reputation scores count **distinct** visitors, weighted by the visitor's own account age and activity. A new account is worth almost nothing to a host's score for its first days                                                                     |
| **Coin transfer between accounts (RMT)**        | **There is no free coin transfer.** The only player-to-player value movement is gifting an item, capped per day, with value limits, bound items excluded, and a server-side log. This single rule removes most of the real-money-trading surface before it exists |
| **Market manipulation**                         | There is no player-to-player market in this design, for the same reason                                                                                                                                                                                           |
| **Collusion on competitive boards**             | Score only on verifiable server events; cap how much of a score can come from interactions with the same small set of players                                                                                                                                     |
| **Scraping leaderboards for harassment**        | Boards show display names and a frame, never a location finer than country, never a route, never a schedule                                                                                                                                                       |
| **Pack tampering**                              | Packs are fetched over HTTPS with a content digest checked against the registry; the **server never trusts a client-supplied pack** and computes every price from its own copy                                                                                    |
| **Clock manipulation**                          | The sim clock is server-authoritative and already does not read a wall clock in the sim package. Client-side time is never an input to a reward                                                                                                                   |

### Ranking integrity

Four operational rules, which matter as much as the technical ones:

1. **Every score is recomputable.** A board entry is derived from an event
   log, not from an incrementing counter. If a bug inflates scores, the fix is
   a replay, not an apology.
2. **Shadow scoring before a board goes live.** Run a new board for a full
   season without showing it, look at the top twenty, and find out what the
   metric actually rewards. Every leaderboard rewards something other than
   what the designer intended, and you only find out by looking.
3. **An appeal route.** A player whose score is removed is told why, in plain
   words, and can respond. Silent removal breeds more cheating than it stops.
4. **The top of every board is reviewed by a human before a season closes.**
   Automated anti-cheat catches the ordinary; the top of a leaderboard is
   where the interesting cheating is, and there are only ever a handful of
   entries to look at.

### What this does not solve

Account sharing, and a friend-group quietly boosting each other's hosting
score. Both are tolerable. Trying to eliminate them costs more in false
positives against ordinary players than they cost in integrity.

---

## 7. Monetisation, as an assumption to confirm

Not asked for, but the gate plan has to assume something, so this is explicit
and should be confirmed or replaced by the founder.

**Assumption:** cosmetics and a seasonal pass. Outfits, home decoration,
raccoon accessories, cabin and home skins, titles and frames. Plus optional
convenience that cannot be competitive: extra home slots, extra inventory,
a faster document queue that does not change outcomes.

**Never sold:** coins, progression, leaderboard position, a better document
outcome, anything another player competes for, loot boxes of any kind. The
reason is not only ethics: a game with purchasable rank has no credible
leaderboard, and this design has eleven of them.

Gate 7 is therefore the first gate that can earn money, and it is the one that
needs the leaderboards to be trustworthy first.
