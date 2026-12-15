# ROOMATE at level ten

> **Superseded in part, 15 December 2026 (the founder's chat).** Every
> instruction in this file that asks for a cartoon, chunky, toy, low-poly,
> flat-colour or box-shaped look, or for a cartoon interface, is void. The
> world and the interface are realistic, modern and clean; only the raccoon
> characters keep their style. Low-poly kits may be used only far off in haze,
> never close to the camera. The standard is `docs/REAL-CITY.md`.

**Read this before you touch anything.** `CLAUDE.md` says how we work.
`docs/STUDY.md` says what to learn from the references. This file says
**what we are actually building**, and the standard it has to hit.

The founder, 2026-12-08, after sending four batches of references:

> you are in level two to me while I want level 10 … make it feel real
> real … that's where I'm heading too … think update the entire todo list
> all agents all things the level they should all be working at not this
> current level … that level of mastery update it that even any new
> session understand the level and also go at the level and beyond

So: a new session reads this file and knows the bar. The bar is not "a
working demo". The bar is **a life you can live inside a city**, on a
phone, in a browser, that someone screenshots and sends to a friend.

---

## 1. The sentence

**You are a raccoon who moved to the city, and you have to make it work.**

Rent is due. The flat is shared. The city is full of people doing their
own thing. You get a job or you do not. You cook or you buy. You pay the
fare or you walk. You message someone and they message back. Some days you
do nothing at all and that is allowed.

Everything below serves that sentence. A feature that does not make that
life more real does not ship.

## 2. What a day has to contain

Not a feature list — the texture of one played day, at level ten.

- You wake up in your own bed in your own room in a flat on a floor of a
  building you can see from outside.
- The kettle is where you left it. The washing up from last night is still
  in the sink, because nobody did it.
- Your phone has messages on it. One is from a flatmate about the rent.
  One is from someone you met last week. One is an offer of a shift.
- You walk out of the flat, down the stairs, past a neighbour's door, out
  onto a street with traffic on it, people on both pavements, a shop with
  its lights on and a bin that is actually full.
- You buy something. Money leaves your account and arrives in theirs. You
  can see both halves of that happen.
- You get a cab, or you take the Loop, or you walk because you are broke.
  The journey is a thing that happens, not a fade to black.
- You work a shift and it is boring in a way that is funny.
- You send a friend money by their username and they say thanks.
- Something happens that nobody wrote: two people wanting the same chair.
- It gets dark. The windows of the building come on one at a time.
- You go home and sleep, or you do not, and tomorrow is worse for it.

**If a build cannot do that end to end, it is not finished.**

## 3. The pillars

### 3.1 A city that is somewhere

Density first. A street is parked cars at uneven spacings, queued
traffic, marked crossings, lamps, trees, bins, bollards, and people
walking **both** directions. Buildings are tall and **you can see inside
them** — the dolls-house cutaway is not a gimmick, it is how you know a
building has lives in it. Districts differ at a glance: palette, height,
signage, how clean.

References `16`, `18`, `27`, `concepts/01`, `concepts/02`.

### 3.2 Buildings you go into, floors you go between

Street, door, lobby, stair, landing, flat. Each a place, not a loading
step. Rooms taller than one storey, a balcony over a lobby, an escalator
between floors of a market. Shops with an inside.

References `20`, `33`, `36`, `concepts/04`.

### 3.3 Money you can feel

Everything costs. Rent, fares, food, a round, a haircut. **Every
transaction has two sides and you see both** — your balance down, theirs
up, a receipt in a ledger you can scroll. Money moves between players by
**username**, like it does in real life. You earn it by doing things: a
shift, a chore, a favour, a sale.

Money is the **Coin**. Integers, no symbol, no real currency, ever. It is
never bought with real money and nothing in this game is a loot box.

### 3.4 A phone in the game, with people on the other end

A messaging surface inside the game: threads, unread marks, someone
typing. Flatmates, friends, your landlord, the person whose shift you
covered. **Messages arrive while you are doing something else**, and the
game's own events arrive in the same place — _your rent cleared_, _she
paid you back_, _the shop wants someone Saturday_.

This is the connective tissue of the whole product. Reference `31` for
how a conversation offers choices rather than a list.

### 3.5 Travel as a journey

Pick a place on a map that is drawn and not a rectangle. See what it
costs. Buy a ticket. Wait somewhere that has a queue in it. Arrive. Cabs,
the Loop, the long walk, and eventually a terminal you fly out of.

References `26`, `28`, `30`, `35`, `concepts/03`, `concepts/07`.

### 3.6 People who are not you, and are not all raccoons

The cast you _play_ is raccoon. The city is not. Townsfolk — people,
dogs — built from **our own rig, our own proportions, our own shader**,
different head, different outfit. Never imported at another fidelity.

Some of them are worth knowing. You see the same face twice and it is the
same person. You can visit them. They can like you. Over time somebody
becomes a regular, and the game remembers.

References `19`, `22`, `concepts/08`.

### 3.7 A life with a mood on it

Actions carry weight. Doing a shift when you are exhausted is not the
same as doing it rested. The game says so — in the fiction, in the
character's body, in the line that lands in your phone afterwards.

### 3.8 Nothing, as a valid choice

You can sit on the sofa and do nothing. The game should be pleasant to be
in while you do. A life sim where idling is boring has failed.

### 3.9 Not everything is 3D

Flat art is a first-class citizen, not a fallback. Portraits in a message
thread, items in an inventory, a ticket, a receipt, a poster, a map, a
face on a card. **2D is cheaper, sharper on a phone, and more
characterful than a low-poly model of the same thing.** Use it on purpose.

### 3.10 It sounds like something

Every interaction has feedback. A door, a till, a message arriving, a
kettle, a street at rush hour that is louder than at four in the morning.
Currently the weakest row on the scorecard and the cheapest to fix.

## 4. The standard, stated as tests

A thing is at level ten when **all** of these are true of it:

1. **Density.** Enough in frame that the eye has somewhere to go.
2. **Light.** Lit from somewhere specific, with shadow between.
3. **Height.** Things at floor, waist and eye level. Not one band.
4. **Verbs.** Most of what is in frame can be used, not only walked past.
5. **Consequence.** Doing it changes something that persists.
6. **Feedback.** It makes a sound and it moves.
7. **It reads on a 390-pixel-tall phone**, held sideways, in one glance.

Four of those seven — density, light, height, verbs — are **cheaper than
modelling**. That is the whole strategic point of `docs/STUDY.md`, and it
is why "we need better assets" is almost always the wrong answer.

## 5. The rules that never bend

These outrank ambition. Every one has bitten us already.

- **Global.** No country, city, currency, flag, landmark, language or
  region, anywhere, ever — including in a concept image's caption. One of
  his own concept tiles arrived labelled with a continent; the _density_
  is the reference, the label is not. `packages/world/src/neutrality
.test.ts` enforces it.
- **No other game's name in this repository.** Not in code, not in a
  comment, not in a commit message, not in a filename.
  `tools/guards/naming.test.ts` enforces it.
- **No logos, no ripped assets.** CLAUDE.md §12.
- **The server decides.** Clients send intents, never results. Every
  message validated with zod. A price is resolved server-side from its own
  data and never travels on a client message.
- **Landscape.** 844x390 is the target. Controls on the edges.
- **No emoji. No real money. No loot boxes.**

## 6. How to use this file

Before starting anything, ask: _which pillar is this, and does it pass all
seven tests?_ If it is not a pillar, it is probably not the next thing. If
it fails a test, it is not finished.

And the founder's own rule, which is the best line anyone has written
about this project:

> every new visual reference should inspire an actual environment,
> interaction, animation or gameplay improvement — not just another pretty
> building.
