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

A job is named after the work, never after who owns it. Until 14 December
no employer in ROOMATE had a brand. The founder then asked for brand shops,
restaurants and a plaza with "characters as workers there", so the city now
has brands of its own (below). Every one of them is invented, and none is a
real company. A shift at Crumbcoat is still called by the work: "a shift on
the fryer", not "a Crumbcoat job".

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

### Vehicle models (Lane 19)

The makers are Lane 11's (`packages/content/src/brands/makers.ts`, listed below). Lane
19's own model names:

| Our name     | What it is                          |
| ------------ | ----------------------------------- |
| **Nocturne** | Halcyra's luxury saloon             |
| **Ledger**   | Halcyra's executive four-door coupe |
| **Dot**      | Pebble's city car                   |
| **Common**   | Wrenmoor's family estate            |
| **Ridge**    | Ironvale's four-by-four             |
| **Furrow**   | Ironvale's pickup                   |
| **Fare**     | Everyway's taxi saloon              |
| **Hauler**   | Everyway's panel van                |
| **Fletch**   | Arrowmere's sports coupe            |

Retired on 14 December, late night, before any player saw them: Solenne, Torvane,
Ironbark, Oriel, Ostler and Kavra (Lane 19's first maker names, folded into Lane 11's
makers). Do not reuse them.

### Brands (14 December, Lane 11)

Every brand is invented and drawn by us. None is, or resembles, a real chain.
The full bible is `docs/world/BRANDS.md` and the data is
`packages/content/src/brands/`. These names are taken: a new place, product or
character may not reuse one for something else.

| Name                 | What it is                                             |
| -------------------- | ------------------------------------------------------ |
| **Crumbcoat**        | Fried chicken, counter and tables, in the plaza.       |
| **Ember Wing**       | Hot wings until two in the morning, Lampside.          |
| **Bunline**          | Smash burgers, in the plaza.                           |
| **Doughwheel**       | Pizza, eat in or delivered.                            |
| **Grindshift**       | Coffee, Tower Quay, with a counter in the food court.  |
| **Proof Hour**       | The bakery on Market Row.                              |
| **Long Pull**        | Hand-pulled noodles.                                   |
| **Coalyard Grill**   | Open-fire grill house, table service, the Old Lanes.   |
| **Drip Theory**      | Ice cream.                                             |
| **Pearlwell**        | Bubble tea.                                            |
| **Pulp Mill**        | Juice bar.                                             |
| **Forkyard**         | The plaza's food court: eight counters, one hall.      |
| **The Ninth Course** | Fine dining in Hillcrest.                              |
| **Aisle Nine**       | The supermarket under the plaza.                       |
| **Still Open**       | The convenience store that never shuts.                |
| **Well Kept**        | The pharmacy. Its sign is a leaf, never a cross.       |
| **Fullbar**          | Phones and electronics, with a repair bench.           |
| **Laceway**          | Trainers and sportswear.                               |
| **Mirror Test**      | Fashion, at the dear end.                              |
| **Velvet Hour**      | Beauty.                                                |
| **Nestwell**         | Home and furniture, the big box on the Ring Road.      |
| **Plumb Line**       | Hardware and timber, on the Ring Road.                 |
| **Dog-Ear Books**    | The bookshop in the Old Lanes.                         |
| **Late Bloom**       | The florist in Larkhill.                               |
| **Short Back**       | The barber.                                            |
| **The Lint Trap**    | The laundromat.                                        |
| **Quiet Please**     | The cinema, on the plaza's top floor.                  |
| **The Deep End**     | The club in Lampside.                                  |
| **Half Measures**    | The bar in Lampside.                                   |
| **Sweat Equity**     | The gym.                                               |
| **Tilt Hall**        | The arcade.                                            |
| **Copperhold**       | The bank, with cash machines.                          |
| **Last Drop**        | The fuel station with a shop.                          |
| **Keyturn Motors**   | The car dealership.                                    |
| **Slow Pour**        | The pour-over café on Linden Walk, Grindshift's rival. |
| **Hotplate**         | The cheap smash-burger counter, Bunline's rival.       |
| **Off The Rail**     | Cheap fashion, the other end from Mirror Test.         |
| **Toe Room**         | The shoe shop.                                         |
| **Pocket Stop**      | The street kiosk.                                      |
| **The Overnight**    | The hotel in Tower Quay.                               |
| **Thin Air**         | Lane 13's rooftop lounge in Lampside.                  |
| **Loud Neighbours**  | Lane 13's live music hall in Lampside.                 |
| **Small Hours**      | Lane 13's late-night noodle and grill counter.         |

Places Lane 11 named on 14 December:

| Name                 | What it is                                                                  |
| -------------------- | --------------------------------------------------------------------------- |
| **Glasswharf**       | The plaza complex in Tower Quay: mall podium, food court, cinema, car park. |
| **Glasswharf Plaza** | The open plaza on top of and in front of it.                                |
| **Linden Walk**      | The pedestrian retail street (a working name until Lane 2 lays it out).     |

The Row's own shops (The Late Shelf, The Green Crate, Second Thread, Nail and
Bucket, Market Hall, The Long Room, The Short Lease) keep their names and are
brought onto the same standard.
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
