# The places brief

What to ask for, and the shape it has to come back in.

ROOMATE's world graph is `world → country → city → district → block →
building → floor → unit → room`. Everything in it is invented. The engine
never learns which country it is holding, and `packages/world/src/neutrality.test.ts`
fails the build if a real country, city, currency, carrier or landmark ever
appears. `tools/guards/naming.test.ts` fails it if another game's name does.

So a list of places cannot be collected from the real world or from a
reference game. It has to be written. This file is the brief for writing it.

Paste everything between the rules below into ChatGPT, or hand it to anyone
writing places, and the answer drops into `packages/content/src/city/places.ts`
with the venue tables beside it.

---

ROOMATE is a landscape-first 3D life simulation. Raccoons are the playable
characters; the streets are full of people, animals and neighbours. The first
district, Market Row, is built: a parade of shops, a market hall, and a
six-floor block of flats called Number 14. I need the rest of the city
written as data.

Give me a list of places. For each one:

| Field                  | What it is                                                                                                                                                                          |
| ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `id`                   | lowercase-hyphen slug, unique, no spaces                                                                                                                                            |
| `name`                 | what the sign says. 1–3 words                                                                                                                                                       |
| `line`                 | one line of flavour, **40 characters or fewer**, plain and dry, funny where it fits. Never "coming soon"                                                                            |
| `kind`                 | one of: `clinic`, `club`, `bar`, `lecture-hall`, `library`, `watch-house`, `terminal`, `bank`, `gym`, `salon`, `laundrette`, `cafe`, `workshop`, `office`, `park`, `pitch`, `depot` |
| `district`             | which of the four below it stands in                                                                                                                                                |
| `opensAt` / `closesAt` | 24-hour sim clock, e.g. `07:00` / `23:00`. Some never close                                                                                                                         |
| `verbs`                | 2–4 things a player can actually do there, as imperatives: `Register`, `Draw cash`, `Hand in a shift`, `Sit the test`                                                               |
| `regular`              | one person who is always there, and what they are. Name + one line. Humans, raccoons, dogs — the world is mixed                                                                     |

### The districts

1. **Market Row** — built. Shops, flats above, the market hall. 236 m across.
2. **Lampside** — clubs, bars, late buses. Night district.
3. **The Green** — parks, water, benches, playing fields.
4. **Saltmere** — the next city along the coast. Docks, ferries, cheaper rent.

### How many

Per district: 2 places a player must use (a clinic, a bank, a terminal), 3
they choose to use, 2 they only pass. Twenty-eight in all. Market Row's
shops already exist — do not re-invent those; give it the civic places it
is missing.

### Hard rules — a breach fails our build, not a review

- **No real place names.** No country, city, region, river, street or
  landmark that exists. Not disguised, not translated, not "inspired by".
- **No real brands, carriers, banks, chains or logos.**
- **No currency symbols** — no `$ € £ ₦ ¥ ₹`, and no currency name. Money is
  the **Coin**, written as a plain integer: `1,200 Coins`.
- **No country-specific slang, flags, holidays, uniforms or food names.**
  The game launches globally and belongs nowhere.
- **No emoji.** Icons come from Lucide; names and lines are plain text.
- **Nothing costs real money.** No place sells coins, credits or passes.
- **No name from another life-simulation game**, or anything that reads like
  one.
- `line` is **40 characters or fewer**. This is a width limit, not a style
  one: it is a single line on a 390-pixel-tall phone held sideways, and it
  arrives truncated at 42.

### The tone

Dry, specific, slightly worn. Not whimsical, not corporate. "Cheapest food
in the city. Bring your own bag." is the register — a fact about the place,
with a shrug in it. Names are concrete nouns, not compounds that sound like
a startup: _The Late Shelf_, _The Green Crate_, _Nail and Bucket_.

### Return it as

A JSON array. No prose around it, no markdown fence, nothing else — it is
going straight into a content file.
