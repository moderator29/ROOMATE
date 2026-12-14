# The study brief: what "level ten" means, concretely

The founder, 2026-12-08:

> you are in level two to me while I want level 10 that's how far behind
> … depth visuals matters a lot so that's why frontend priority

He sent a research table: two dozen rows, each naming a studio, a game and
**what ROOMATE should study from it**. The studio and game columns cannot
enter this repository — `tools/guards/naming.test.ts` fails the build on a
reference game's name, and a picture of a name is still the name. **The
third column is the whole value**, and it is reproduced here in full,
grouped, with what each one actually means for us.

Read this with `docs/refs/city/README.md`. That file says what the thirty-
six images look like. This one says what to learn.

---

## A. The city: density, traffic, people

**Study: open-world city density, traffic, pedestrians, map and interiors.**
A street is not a road with cars on it. It is parked cars at uneven
spacings, queued traffic, marked crossings on every arm, lamp posts, street
trees, bins, bollards, people crossing _and_ people walking the pavement in
both directions. Reference `27`. Our street has a kerb and one vehicle.

**Study: city infrastructure and urban planning.** Streets that connect to
something. A junction implies four destinations. A bus stop implies a
route. Right now our street is a stage set with nothing behind it.

**Study: urban environments, city interactions and mobility.** Things on a
street you can _use_, not only walk past: a bench, a bin, a cash point, a
stall, a crossing button. Every one is a verb.

**Study: roads, vehicles and large-scale environments.** Vehicles that
belong to the world rather than decorating it — parked, moving, waiting,
loading. A car that never moves is scenery; a car that pulls away is life.

**Study: detailed districts, production and city atmosphere.** Districts
that differ from each other at a glance: palette, density, signage height,
how clean. A player should know which district they are in from one frame.

## B. People: routines, behaviour, stories

**Study: NPC routines and ambient behaviour.** Everyone on screen is in the
middle of something and on their way somewhere. Reference `19`: nobody
idles. A background character without a verb is scenery.

**Study: environmental storytelling.** The room says what happened without
a line of text. Washing up left in a sink. A bag by the door. A chair
pulled out. We have props; we do not yet have _evidence_.

**Study: character personalities and unexpected social stories.** The
moments players screenshot are the ones the designer did not script: two
roommates who happen to want the same chair. `packages/sim` already decides
behaviour deterministically — the room for this is in what it decides, not
in new machinery.

**Study: life systems, homes, social interactions.** Needs that argue with
each other. Hungry and broke. Tired and the bed is taken.

**Study: character simulation.** A character who is _doing_ a thing, with
weight and follow-through, not a model standing on an animation.

## C. Interiors: rooms worth being in

**Study: furnishing, renovations and home customisation.** Reference `34`:
clutter at three heights, a rug that is a shape and not a rectangle, plants
at different sizes, a guitar leaning, records on a wall. **Height variation
is what makes a room look lived in**, and it is nearly free.

**Study: hotel rooms, hospitality and interior design.** References `33`
and `36`: a double-height lobby, a balcony over it, people at human scale
underneath. We have never drawn a room taller than one storey.

**Study: multi-room environments and simulation readability.** Reference
`20`: many rooms at once, a crowd inside them, and you can still read what
is happening. Readability is a lighting and silhouette problem.

**Study: interior materials.** Reference `29`: light placed from inside —
warm strips, a lit screen, spill across a floor, deep shadow between. Not
lamp models. Light placement.

## D. Getting around: transport as a place

**Study: aircraft, trains, roads, ports and transport networks.** A network
whose parts connect: leave from here, arrive there, and the journey is a
thing that happens rather than a fade.

**Study: airport and terminal flow.** References `30` and `35`: a check-in
row with desks and queues, a snaking rail, banks of seating, scattered
groups waiting, a luggage belt. **The queue is what makes it a terminal**
rather than a shed. Our travel is a screen with a cost on it.

**Study: location-based activities and mobile-friendly discovery.**
References `26` and `28`: pins on a readable map. The pin is the interface.
Tap it, see what is there, decide whether the fare is worth it.

## E. Crowds and public space

**Study: crowds, attractions and environment design.** A crowd is not a
hundred identical figures. It is groups of two and three at different
speeds, some stopped, some arriving, some leaving.

**Study: multiplayer social life and hobbies / exploration and community.**
Reasons to be in the same place at the same time that are not a quest.

**Study: hospitals, patients, staff and services.** A service place has
three kinds of person in it: the one being served, the one serving, and the
one waiting. We draw a keeper behind a counter and nobody else.

**Study: animals, habitats, visitors.** Decided and dated: dogs and other
animals use a four-legged variant of our own rig. Not a second pipeline.

## F. Play and surprise

**Study: emergent interactions and environmental play.** Objects that react
to each other rather than only to the player.

**Study: open-world discovery and playful interactions.** Something to find
that nobody pointed at. A game with no secrets is a menu.

**Study: large-scale environmental simulation.** Weather, time of day and
crowd pressure changing how a place reads. We have night; we have nothing
else.

---

## The honest scorecard

Measured against this list, as of 2026-12-08:

| Area                     | Where we are                                                 |
| ------------------------ | ------------------------------------------------------------ |
| City density and traffic | **Weakest.** A kerb, a pavement, one vehicle.                |
| People and routines      | Roommates have real routines. The street has almost nobody.  |
| Interiors                | Flat 3B is furnished. Nothing is cluttered, nothing is tall. |
| Transport                | A cost and a fade. No terminal, no queue, no journey.        |
| Crowds and services      | A keeper behind a counter, alone.                            |
| Play and surprise        | Not started.                                                 |
| Sound                    | Not started.                                                 |

He is right that this is not level ten. The gap is **density, light,
clutter and verbs** — and none of those four is expensive. They are cheaper
than modelling, and they are what the whole list above keeps circling.
