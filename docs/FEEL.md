# FEEL: the flow of a life, step by step

> **Superseded in part, 15 December 2026 (the founder's chat).** Every
> instruction in this file that asks for a cartoon, chunky, toy, low-poly,
> flat-colour or box-shaped look, or for a cartoon interface, is void. The
> world and the interface are realistic, modern and clean; only the raccoon
> characters keep their style. Low-poly kits may be used only far off in haze,
> never close to the camera. The standard is `docs/REAL-CITY.md`.

The founder played the build on 2026-12-07 and said the game does not feel
real. He is right. This file is what he said, turned into rules you can
build against. It outranks your lane's own plan. Where it disagrees with
`docs/BUILD_SPEC.md`, this file wins; where it disagrees with `CLAUDE.md`,
`CLAUDE.md` wins.

**Open `docs/refs/founder/` before you touch any of this.** Four shots from
his phone and desktop:

| File                           | What he is pointing at                        |
| ------------------------------ | --------------------------------------------- |
| `01-flat-fridge-doing-now.png` | The fridge, and the DOING NOW ring he circled |
| `02-street-cars-wrong.png`     | "things called car that don't look like"      |
| `03-street-empty.png`          | A street with nothing happening on it         |
| `04-camera-too-far.png`        | Zoomed so far out the raccoon is gone         |

His words, because the exact phrasing carries the brief:

> make the feelings real bro like it should feel real taking things should
> show thing in it hand … follow the steps and flow of human life that's how
> this game should feel … don't just tell agents to build blindly they
> should see understand flow

So: look at the shot, play the thing you are fixing, then build.

---

## The one rule underneath all of it

**Every step a person would take, the raccoon takes, and you can see it
happen.**

A human being hungry at home does this: walks to the fridge, opens the
door, looks at what is in there, picks something up, carries it, eats it.
Six visible steps. Today the game does one invisible one — a ring fills and
a number changes. That gap is the whole complaint, and it is the same gap
in the lift, in the shop, in the cab and on the street.

When you are about to build an action, write down the steps a person takes.
If your implementation has fewer, you are building the gap again.

---

## 1. You cannot act on what you are not standing at

Today an action can start from across the room, and nothing tells you to
move. That is the root of "the fridge don't feel real": the door is not
opened because the raccoon never went to it.

- An action is offered only when the raccoon is in reach of the object.
- Out of reach, the verb is **not greyed out and silent** — it says what to
  do, and the game shows the way: a marked spot on the floor where the
  raccoon must stand, and a direction to it. His words: _"it should tell
  them to go close and a direction stuffs on the floor to the right place
  should show"_.
- Tapping a far object **walks the raccoon there and then acts**. One tap,
  not a tap followed by a failure.
- The floor marker is the `interactAt` that already exists on every object.
  It is in the data and has never been drawn.

## 2. A container opens, and you can see inside

- The fridge door **swings**. So does a cupboard, a wardrobe, a bin.
- Open, you see **what is actually in it** — the real stored lines, not a
  menu of words. An empty fridge looks empty. A fridge with three things in
  it has three things in it.
- You take a thing **off a shelf**, and the thing leaves the shelf.
- Shutting the door is its own small beat.

This is the difference between a cupboard and a button labelled "cupboard".

## 3. What you are carrying is in your hands

> taking things should show thing in it hand you get also

- A carried thing is **parented to the raccoon's hand** and visible from the
  moment it is picked up until it is used, put down or stowed.
- Carrying changes how the raccoon moves: a box is held with both arms, a
  mug in one hand.
- Putting a thing down puts it **where it was put**, not into an inventory
  that swallowed it.
- The HUD may also count it. The hand is not optional because the HUD counts
  it.

## 4. Actions are sharp

He circled the DOING NOW ring and said it takes too long. Everything does.

- An everyday action — open, take, flick a switch, pick up — is **under a
  second**, and the progress ring does not appear at all. A ring on a
  half-second action makes the game feel like it is buffering.
- A real task — cooking, cleaning a room, a shift — keeps its ring, because
  the wait is the point.
- Nothing waits on an animation that could play while the next thing starts.
- Target: from tap to the thing visibly happening, **under 150 ms**. If you
  cannot hit that, the step is wrong, not the number.

## 5. Doors, stairs and the lift are journeys, not teleports

> the stairs stuffs or lift it should show the raccoon inside the lift
> opening the door putting the lift number to the place options

The lift is the test case for the whole file. The steps a person takes:

1. Walk to the lift and press the call button.
2. Wait — the floor indicator moves.
3. The doors open.
4. Walk **in**. The camera is inside with you.
5. Choose a floor from the panel.
6. The doors close, the indicator moves, the doors open.
7. Walk out onto a landing that is not the one you left.

Seven beats, each visible, none of them a fade to black. Stairs are the
same bargain: the raccoon climbs them and you watch.

## 6. The street is a place, not a backdrop

Look at `02-street-cars-wrong.png` and `03-street-empty.png`.

- **The cars are flat boxes with a smaller box on top.** They read as
  furniture lying in the road. A car needs a silhouette: a bonnet, a cabin
  that is set back, wheels, glass that is darker than the body, lights.
  Low-poly is the style; shapeless is not.
- **Nothing is happening.** A street with no one crossing, no door opening,
  no shutter going up is a model, not a place. It needs life at the
  distance you actually see it from.
- Buildings are extruded blocks with white banding and nothing at eye
  level. Shopfronts, awnings, signs, steps, railings — the things that tell
  you a street is a street.

Budget stays as it is: a street view is **40 draw calls**, the living layer
costs 4–6 of them. Instanced and merged, not a thousand objects.

### The ledger, 8 December

Kept here because the budget was nearly spent on estimates. Batching is by
shape **and** material together: one shape with one material is one
`InstancedMesh`, which is one draw call however many copies of it stand in
the street. So the cost of a feature is the number of distinct (shape,
material) pairs it adds, and nothing else — which makes every line below
arithmetic rather than a guess.

| What                    | Calls         | Where the number comes from                                                                 |
| ----------------------- | ------------- | ------------------------------------------------------------------------------------------- |
| The district, measured  | 26–29         | `docs/screens/street/cost-844x390.json`, day and night, two locations                       |
| The whole vehicle fleet | 8             | `FLEET_PARTS` in `apps/client/src/world/transit/fleet.ts`, inside the measured figure above |
| Crowd hair              | +1            | built, and it costs 0 on a street of raccoons                                               |
| Work clothes            | +1            | built, and it costs 0 at an hour nobody is on duty                                          |
| **Standing spend**      | **~34 of 40** |                                                                                             |

The crowd's own share of that, as arithmetic rather than as memory: ten
per-person meshes plus one per head shape in use, which is **13 draw calls
for every person in the district**, however many of them are standing in it.
The list is `CROWD_MESHES` in `apps/client/src/world/life/body.ts` and
`body.test.ts` asserts the count, so the price is on the record in the code
rather than in this table alone.

Two of the thirteen are **conditional**, which is better than priced. Hair
and the work garment are written compactly — the nth of them at instance n,
not at that person's own index — and three.js draws nothing and counts no
call for an instanced mesh whose count is zero. So a street with only
raccoons on it pays nothing for hair, and three in the morning with nobody
working pays nothing for the garment.

Two things follow from the fleet's eight.

**A new vehicle kind is free.** A kind differs from another kind by its
per-instance transform and its per-instance colour — `setColorAt` on
`instanceColor`, not a second material — so a bicycle, a saloon and a lorry
are slots in the same eight meshes. Fourteen kinds and fifty kinds cost the
same eight. Model previews on the forecourt also cost nothing: they are PNG
stills, not a canvas per row.

**Price a shape before you build it.** Anything that would take the standing
spend past 36 comes to the coordinator first, with its pair count stated. The
one known future spender is a vehicle interior you sit inside, which is new
geometry rather than a new slot.

## 7. The camera never loses the raccoon

`04-camera-too-far.png` is a city of boxes with no character anywhere in it.

- Clamp the zoom so the raccoon is **always on screen and always readable**.
  There is no view in this game where losing him is correct.
- A wide view is for choosing where to go, and it still shows him, marked.
- The camera eases. It does not snap, and it does not clip through a wall.
- Pulling out should feel like lifting your head, not like leaving.

## 8. Money is felt

> entering car paying for cab buying stuffs being debitted

- A fare, a till, a fee: the money **moves on screen**, in the moment, with
  the balance visibly going down. Not discovered later in a ledger.
- A cab is: hail it, it pulls up, you get in, the door shuts, you travel,
  you pay, you get out. Not a menu that charges you.
- Buying is: the thing goes in your hands, the coins leave the jar.

## 9. Pause is where you understand the game

> pause can pause to see more ways to understand the game and stuffs

Pause is not a dimmed screen with a Resume button. It is where a player who
is lost finds out what they are meant to be doing: what is owed, what is
due, who lives here, what each of them wants, where things are. Every
screen in the game should be reachable from it.

---

## 10. Nothing on screen may lie

The six tabs in the flat — Shop, Inventory, Map, Friends, Ranks, Events —
answered with a joke. _"Your pockets: one receipt, half a biscuit."_ _"You
are fourth of three."_ Behind every one of them sat a real screen, between
277 and 562 lines, reading real data. The sheet simply never opened them.

The founder tapped the tiles and got the gag back. His words:
_"nothing pull infos and flow look at the reaction when click"_.

The rule, and it is absolute:

- **A door that opens onto a joke is worse than no door**, because it reads
  as the finished thing and nobody goes back for it.
- A screen a player can reach shows **the real number**, or it is not drawn.
  The Den already does this: a thing with nothing behind it is removed, not
  rendered grey.
- Filler written in the game's own voice is still filler. Writing it well
  makes it worse, because it survives review.
- If you are tempted to write a line standing in for a feature: don't draw
  the entry point yet.

This outranks any instinct to make a screen look complete.

## 11. This is the platform, not a demo

> we not building demo anymore we are building the actually platform tell all
> the agents and make it know delete any infos saying demo

A demo may have a room that is a sketch. A platform may not. When you are
deciding whether something is finished, the question is not "is this good
enough to show" but "would a player live in this". `docs/QUEUE.md` tracks
what the change of standard costs us.

## 12. The people around you are people

> Make it possible to msg other characters can be people around it like real
> game like [a reference game] you can't interact with real people behind the
> character as they are the character send money multiplayer and real feeling
> flow think into this areas think deep bring many many many things around
> this and understand it and bring it to live

The raccoon beside you on the street is not scenery and not a bot. It is
somebody else playing. That changes what the game is, and it is the reason
the server exists.

- **You can talk to them.** Walk up, and a conversation is possible —
  in-world, short, and readable on a phone.
- **You can send them money.** The Jar already has Send and Ask, built and
  tested, and today they only reach your flatmates. They should reach the
  raccoon standing in front of you.
- **Presence is felt.** You can tell a player from a passer-by at a glance.
- **It has to be safe.** Open messaging between strangers needs a floor
  under it: what can be said, what can be reported, what a stranger can do
  to you. Nothing ships here without that floor. Say what you have built.

**About the game he named.** He pointed at one of the reference titles this
project was shown at the start. The brief is its _mechanic_: that the
characters around you are real people, that you deal with them directly, and
that money moves between players. Build that.

`CLAUDE.md` §5 governs the rest and does not bend: learn the technique,
never copy the art, the interface, the layouts or the naming. And the game
is never named in this repository — `tools/guards/naming.test.ts` fails the
build on any of the reference titles appearing anywhere, which is how this
very paragraph came to be written carefully. It caught the first draft.

Country-neutral still binds: no country-specific setting, currency, slang,
flags, landmarks or real place names. The money stays the Coin.

---

## What this means for the gates

This is a bigger scope than the Clean Demo gate carries today, and it is the
founder's own instruction, so it is authorised — but it is not free. A lane
that takes a section here finishes that section properly before it takes
another. **A half-built lift is worse than no lift**, because it teaches the
player that the game's doors are fake.

Order, hardest-felt first: §1 proximity and §4 sharpness change every
interaction in the game and cost the least. §2 and §3 make the flat real.
§7 is a clamp and an afternoon. §5 and §6 are the big ones.

## How to work on this file's items

1. Open the founder shot for your section. Open the matching board in
   `docs/refs/`.
2. Play the thing as it is now, in a browser, and watch it fail.
3. Write the steps a person takes.
4. Build them.
5. Screenshot at the five sizes and look at the shots yourself before you
   report.

More is coming from him. This file will grow.
