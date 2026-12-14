# The world expansion directive

Founder, 2026-12-06. This is the governing scope document for the world.
Where it disagrees with an earlier plan, this wins. Where it disagrees with
`CLAUDE.md`, `CLAUDE.md` wins and §12 below records how the two are reconciled.

> **ROOMATE IS NOT SUPPOSED TO BE ONE FLAT. THE FLAT IS JUST WHERE THE STORY
> OF THE PLAYER'S LIFE BEGINS.**

---

## 1. The sentence that decides everything

> "I would rather have a smaller, beautifully designed, densely interactive
> city than a massive empty environment. The objective is meaningful world
> density."

This is the founder's own brief and it agrees exactly with
`docs/global/12-WORLD-AREAS.md`: **a location with no loop is a backdrop.**
No empty map. No destination markers that open nothing. No building that is
only an exterior. Every place we ship is enterable and does something, or it
is not shipped yet and says so honestly through `status: 'listed'`.

Judge every piece of world work by: _can the player walk in, do a thing, come
out changed, and want to come back?_

---

## 2. The correction: the map is not the camera

Stated outright by the founder, and it corrects what the lead wrote earlier:

> "Do not confuse the existing camera zoom with a world map. They are
> different systems."

|             | Camera                  | Map                                 |
| ----------- | ----------------------- | ----------------------------------- |
| Answers     | "What am I looking at?" | "Where am I, and where could I go?" |
| Lives in    | the 3D scene            | a screen over it                    |
| Operated by | pinch, wheel, drag      | tapping a place                     |
| Result      | the view changes        | **travel begins**                   |
| Owner       | Lane A                  | Lane B                              |

The five camera levels and the four map levels are **parallel ladders over
the same address**, not the same ladder. The camera never initiates travel;
the map never moves the camera as its purpose. They meet only here: both read
`packages/world`'s place graph, and arriving somewhere sets the camera to that
place's default level.

### The camera's five levels (Lane A)

1. **Character** — expressions, movement, the animation clips.
2. **Room** — the whole room or flat. Today's resting camera.
3. **Building** — the building and what immediately surrounds it.
4. **Neighbourhood** — several buildings, the street, other characters.
5. **City** — the broader layout.

Smooth interpolation, no jumps, framing and obstruction handled, detail
preserved when wide, comfortable on a phone.

### The map's four levels (Lane B)

1. **World** — the cities that exist.
2. **City** — the districts within one.
3. **District** — streets, buildings, businesses, destinations.
4. **Building** — entrances, floors, interiors.

Shows: where you are, home, shops, restaurants, entertainment, friends,
workplaces, public facilities, activities, landmarks. Selecting a destination
**starts travel**, and shows distance, travel time and the transport available.

---

## 3. The hierarchy

```
WORLD → COUNTRY → CITY → DISTRICT → NEIGHBOURHOOD → BUILDING → FLOOR → ROOM
```

`packages/world/src/address.ts` already implements this as a nine-level path
(`block` is the directive's `neighbourhood`, `unit` sits between `floor` and
`room` for the flat itself). It stands. Every level has its own identity.

Architect for expansion so nothing is rebuilt later — but **do not build five
unfinished cities at once.** One proper city, then the system makes the next
one straightforward.

---

## 4. The first city: five districts

| #   | District       | Holds                                                                                                                                 |
| --- | -------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| 01  | **Home**       | Apartment blocks, houses, compounds, entrances, corridors, stairs, lifts, parking, gardens, benches                                   |
| 02  | **Market**     | Supermarkets, grocers, clothing, shoes, electronics, furniture, pharmacy, salon, barber, restaurants, cafés, bakery, roadside vendors |
| 03  | **Downtown**   | Offices, banks, co-working, company offices, careers                                                                                  |
| 04  | **Nightlife**  | Clubs, bars, lounges, cinemas, event and music venues, dance floors                                                                   |
| 05  | **Recreation** | Parks, beaches, waterfronts, sports, pools, gardens, community centres, playgrounds                                                   |

Plus **transport** threaded through all five: roads, parking, bus stops, taxi
ranks, terminals, crossings, signs, lights, vehicles.

> "A nightclub should not feel like an ordinary shop with different furniture."

Each district needs its own lighting, sound, crowd behaviour and atmosphere,
not one kit recoloured.

---

## 5. Multi-storey interactive buildings

From the cutaway reference: a building is not a façade. Players enter the
block, use the stairs or lift, visit floors, and knock on neighbours' doors.
This is the `floor` and `unit` levels of the address becoming real, and it is
what makes "many flats, neighbours surrounding you" true rather than claimed.

---

## 6. Travel and the wider world

Walking first, between connected places. Then taxis, buses, private vehicles,
ride services — each with a real fare and a real cost in time.

Beyond the city, and explicitly asked for: **airports, hotels, bus terminals,
train stations, flights, holidays, tourism, resorts.** These are venues with
loops, not pins:

- **Airport** — book, travel to it, check in, carry luggage, security, gate,
  board, fly, arrive in another city, collect baggage, take a taxi.
  The fifteen-stage journey in `docs/global/07-TRAVEL-SYSTEM.md` already
  designs this; it is not re-invented here.
- **Hotel** — enter, reception, book a room, check in, lift, room service,
  sleep, check out.

Both come **after** the first city's five districts are genuinely playable.
Design the addressing for them now; build them in their wave.

---

## 7. A living city

> "I would make the city feel alive even when the player isn't doing anything.
> That is the real difference between a collection of locations and a living
> simulation."

Someone walking to work, someone buying food, someone sitting outside a shop,
someone entering their flat, someone in conversation. Pedestrians use pavements,
enter and leave buildings, queue, sit, talk, and have their own routines and
preferences. Traffic actually moves, parks, and picks people up.

**Performance rule, stated by the founder and non-negotiable:** do not simulate
every distant NPC at full detail. Tiered simulation by distance, visibility and
relevance — rich nearby, lightweight far away. The household AI in
`packages/sim/src/ai` is the near tier and already exists; the far tier is new
and must be cheap.

Plus: day and night across the whole city (lighting, routines and activities
adapt), live events — street events, gatherings, promotions, parties, seasonal
occasions, competitions, unexpected encounters — some scheduled, some
spontaneous.

---

## 8. Everything connects

The directive's own worked example, which is the acceptance test for the whole
expansion:

> Wake up in the flat → open the door → corridor → leave the building →
> neighbourhood → supermarket → buy groceries → **the wallet updates** →
> return home → put the groceries in the fridge → cook → invite a roommate to eat.

One wallet. One inventory. One item catalogue. One clock. The city is not a
showcase bolted on beside the flat; it is the same simulation with more rooms.

---

## 9. Wearables, wardrobe and characters

Called out directly:

> "wearing a slippers should be wearing it not just stuffs you get can have
> eye glass clothes closets etc"

Today an item is a number in a list and a need delta. It must become something
the raccoon **visibly wears**. Slippers go on the feet. Glasses go on the face.
A chain, a coat, a hat are seen by other players. That means:

- equipment slots on the character (feet, face, head, body, accessory),
- a wardrobe/closet the player opens, in the flat and in clothing shops,
- a live preview on your own raccoon before buying,
- what you wear visible to everyone else in the room.

And more characters: different people, not three. `FRIENDS` and `RANKS` must
not hardwire the household.

---

## 10. Visual direction

Density comes from **variety of silhouette and colour along a street**, not
unique models: different heights, roofs, shopfronts, balconies, windows, signs,
awnings, trees, benches, lamps, markings, parked vehicles, pedestrians.

> "Avoid repetitive buildings that look like duplicated boxes."

The existing style is preserved and made more sophisticated — the street must
be made of the same material language as the flat (flat colour, matte, chunky
low-poly, soft daylight) or walking out of the door looks like walking into a
different game.

**Never copy the references' assets, branding, interface or layouts.** They
are studied for density and presentation only.

---

## 11. Performance

A bigger world must not cost the existing game its frame rate. Streaming,
scene loading, asset reuse, LOD, occlusion, NPC simulation distance, texture
budget, draw calls, memory, mobile GPU, culling, transitions. Never load a
city at full detail while the player is inside a flat. The numbers in
`docs/world/SCHEMA.md` §1 are the budget and they still hold: first load under
8 MB, 30 fps floor, ≤ 40 draw calls in a street view.

Reusable systems: adding another shop, building or neighbourhood must not mean
reinventing anything.

---

## 12. The one place this meets CLAUDE.md

The directive asks for a first city "inspired by the atmosphere and character
of Lagos". `CLAUDE.md` §5 forbids a country-specific setting, currency, slang,
flag or landmark, and the founder has separately said the reference game is _a
reference game_, not our setting — ours is the world, "way bigger and more
dense".

These are reconciled the way the repo already decided, and no differently:

- `packages/world` stays **neutral**. No real country, city, currency, flag,
  landmark or brand in the engine, ever.
- A city is an **original fictional place**, as the directive itself requires:
  "original fictional locations rather than attempts to reproduce real streets
  exactly."
- Atmosphere, architecture, trade and street life arrive as **country-pack
  data** (`docs/global/02-COUNTRY-PACK-SCHEMA.md`), so one engine renders any
  pack and the game remains global.

Money stays symbol-free — coins, minor units, no `$ € £ ₦ ¥`. There is a test.

---

## 13. Build order

1. **Upgrade the flat.** Camera, interactions, animations, NPC behaviour,
   environmental detail. Keep what works. _(In flight: Lanes A and C.)_
2. **The building and its neighbourhood.** Entrances, corridors, stairs,
   outdoor areas, pavements, neighbouring buildings.
3. **The first commercial street.** A few genuinely functional shops,
   pedestrians, street activity, audio.
4. **Map and navigation.** Understand the neighbourhood, choose a destination,
   travel there.
5. **More districts.** Nightlife, downtown, recreation, more residential.
6. **Multi-city foundations.** Scalable to other cities and countries.

Technical sequencing may be adjusted; the principle may not: **nothing moves
to the next step while the previous one is an empty shell.**

---

## 14. What is explicitly forbidden

- A city map image presented as a finished world.
- Disconnected 3D buildings with no interaction.
- Empty destination markers.
- Buildings that are exterior decoration only.
- Five cities begun and none finished.
- Discarding or rebuilding what already works.
