# ROOMATE — our own words

**Rule.** The reference screenshots in `docs/refs/` are references for feeling,
camera, density and flow. They are not a source of names. Every screen, tab,
tool and button in ROOMATE carries a name we invented, in the game's own
voice, and reads the same in any country.

Three things follow from that, and they are not negotiable:

1. **No label is lifted from a reference.** If a word appears on a reference
   screenshot and then on ours, that is a bug, not a shortcut.
2. **No comment, commit or doc names another game as the source of a
   feature.** We learn techniques. We do not advertise where we looked.
3. **No country in the engine.** No real city, currency, dish, slang, brand,
   flag or landmark in base content. Those arrive later, as country packs,
   as data. `packages/world/src/neutrality.test.ts` enforces it.

---

## The lexicon

These are the names. Code, copy and screens all use them, so the same thing
is never called two things.

### Money

| Our name          | What it is                                 | Never call it          |
| ----------------- | ------------------------------------------ | ---------------------- |
| **the Jar**       | The wallet screen. The balance lives here. | Wallet, Purse, Balance |
| **Send**          | Coins to another player, by username.      | Transfer, Pay          |
| **Ask**           | A request for coins from another player.   | Request                |
| **the Stash**     | Money put by, out of reach of impulse.     | Bank, Savings          |
| **the Trail**     | The history of every movement, by day.     | History, Transactions  |
| **Standing jobs** | Payments that repeat: rent, subscriptions. | Standing orders, Bills |
| **Papers**        | The documents a life needs.                | Documents, ID          |
| **Coin**          | The currency. Invented, global, no symbol. | Any real currency      |

There is no **top-up** and there never will be. Nothing in ROOMATE costs real
money, so there is no screen that sells coins. The Jar only ever fills with
coins somebody earned in the world. `wallet.ts`, `banking.ts` and `shop.ts`
each say so in their own header, so the rule cannot be quietly dropped by
someone editing one file.

### The player

| Our name         | What it is                                    | Never call it               |
| ---------------- | --------------------------------------------- | --------------------------- |
| **Lights Out**   | The card that sums up a day, read before bed. | Wrap the day, Daily summary |
| **Mileposts**    | The milestones already passed, in order.      | Your road, Journey          |
| **Nights in**    | The run of days played in a row.              | Streak                      |
| **the Den**      | The profile screen: who this raccoon is.      | Profile, Account            |
| **the Den book** | Family and who came before.                   | Legacy, Family tree         |
| **Look**         | The character's appearance and outfit.        | Avatar, Skin                |
| **Put it down**  | Choosing the corner a bought thing stands in. | Place mode, Decorate, Build |

### Work

| Our name        | What it is                                            | Never call it             |
| --------------- | ----------------------------------------------------- | ------------------------- |
| **Work**        | The screen that lists what pays today.                | Jobs, Careers, Employment |
| **a shift**     | One worked session at a site, at an hour, for a rate. | A gig, a task             |
| **a beat**      | One small decision inside a shift.                    | A minigame, a round       |
| **Odd jobs**    | Small one-off errands that need no paperwork.         | Side hustle, Microtask    |
| **the Roster**  | Standing work: signed on, paid daily, expects you.    | Standing jobs, A contract |
| **the payslip** | What a shift came to, every deduction shown.          | Receipt, Summary          |

**Standing jobs** above are payments that repeat _out_ of the Jar. **The
Roster** is work that repeats _into_ it. They are different things and they
keep different names, so a screen cannot borrow one for the other.

No employer in ROOMATE is a company with a brand. Work happens at a place
that already exists on the Row — the market hall, a stall, the shop on the
corner — and a job is named after the work, never after who owns it.

### The world

| Our name        | What it is                                                                        |
| --------------- | --------------------------------------------------------------------------------- |
| **the Flat**    | Where the player lives. Flat 3B to start.                                         |
| **the Block**   | The building the flat is in, with its neighbours.                                 |
| **the Round**   | One district, walkable end to end.                                                |
| **the Map**     | Four levels: World, City, District, Building. Choosing a place **starts travel**. |
| **the Frame**   | The camera's five stops. Not the map. See `WORLD-DIRECTIVE.md` §2.                |
| **the Larder**  | The kitchen screen: what is in, what to cook, what to buy.                        |
| **the Shelf**   | Dry storage. Holds fourteen things.                                               |
| **the Chiller** | Cold storage. Holds ten, and keeps them three times as long.                      |

### Life beyond the flat

| Our name            | What it is                                                                              | Never call it                     |
| ------------------- | --------------------------------------------------------------------------------------- | --------------------------------- |
| **a Spell**         | One stretch of life that takes a raccoon out of the ordinary: ill, out, away, studying. | An event, an episode, a quest     |
| **Life**            | The screen: what is catching up with you, what is on tonight, and who is helping.       | Status, Health, Activities        |
| **looking after**   | What the others do for a raccoon in a Spell. It counts.                                 | Caring, nursing, healing          |
| **the Mend**        | Where a properly ill raccoon is seen and kept a day.                                    | A hospital, a clinic, a surgery   |
| **the Tin Lantern** | A room over a shop, sticky floor, one good song.                                        | A club, a bar, a venue name       |
| **the Watchhouse**  | A bench, a blanket and a cup of tea, after an incident.                                 | Any real force, station or agency |
| **the Night Class** | The evening timetable of Ringtail Academy: two evenings a week, with an exam.           | A college, a university           |

No institution in ROOMATE is a real one. A place a Spell happens at is
invented, reads international, and is named for what it does.

### Vehicle makers (Lane 19)

| Our name     | What it is                              |
| ------------ | --------------------------------------- |
| **Solenne**  | Luxury saloons and executive cars       |
| **Torvane**  | Sports cars and supercars               |
| **Ironbark** | Four-by-fours and pickups               |
| **Oriel**    | Family cars, compacts and hatchbacks    |
| **Ostler**   | Vans, lorries, buses and service fleets |
| **Kavra**    | Motorbikes and scooters                 |
| **Nocturne** | Solenne's luxury saloon                 |
| **Ledger**   | Solenne's executive car                 |

---

## When a new thing needs a name

Ask three questions, in order.

1. **Would a raccoon in this flat say it?** The voice is plain, short and dry.
   `the Jar` beats `Wallet` because somebody actually keeps coins in a jar.
2. **Does it read the same everywhere?** A word that needs a country to make
   sense is the wrong word.
3. **Is it already on somebody else's screen?** Then it is not ours.

Add it to the table above in the same commit as the code that uses it.

---

## The rule is a test, not a promise

`tools/guards/naming.test.ts` reads every source file and every document in
the repository on every `pnpm test` and fails the build if:

- any reference game is named anywhere, in code, a comment or a doc;
- a label from a reference screen reaches a player-facing string;
- anything that sells coins for real money appears at all;
- this lexicon stops listing the words we use.

A rule in a document is a rule somebody forgets at midnight. Two files are
allowed to name the forbidden words, because their job is to forbid them:
that guard and `packages/world/src/neutrality.test.ts`, which does the same
for real countries, cities, landmarks, carriers and currencies. Both are
listed in the guard by name, so a third cannot appear quietly.
