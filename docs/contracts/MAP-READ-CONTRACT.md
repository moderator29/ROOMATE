# The map read contract

**Between:** Lane D (`packages/world`, the world graph) and Lane B (the shell
screens, including the map).
**Written:** 2026-12-06, by Lane B. Lane D to confirm or amend in this file.

The founder wants four views of one connected world — world, city, district,
and the building with its interiors — and one component drawing all four. The
views differ in what they query and how they label, never in their code. This
is the seam that makes that true.

The interface lives in `packages/content/src/world.ts` today so that the shell
has something to compile against. If Lane D would rather own it, move it into
`packages/world` and re-export it; the shape is what matters, not the address.

---

## What the map asks for

```ts
type MapLevel = 'world' | 'city' | 'district' | 'building';

interface MapPlace {
  id: string; // stable, unique across the world
  kind: string; // 'city' | 'district' | 'building' | 'unit' | 'room' | ...
  level: MapLevel; // which view this place belongs to
  parentId: string | null; // the place it sits inside
  name: string; // player-facing, already localised by the source
  line: string; // one line, twelve words or fewer
  reachable: boolean; // false means scenery, never a destination
  rect: { x: [number, number]; z: [number, number] } | null; // footprint on the parent's plan
  at: { x: number; z: number } | null; // a point, when there is no footprint
  hasInside: boolean; // true when this place can be opened
}

interface MapView {
  level: MapLevel;
  parent: MapPlace | null; // the place being looked inside
  width: number; // plan extents, in the units the rects use
  depth: number;
  places: readonly MapPlace[];
}

interface MapSource {
  levels(): readonly MapLevel[]; // only levels you can populate
  view(level: MapLevel, parentId?: string | null): MapView | null; // null when there is nothing
}
```

That is the whole of it. The map knows nothing else about the world.

## Rules both sides keep

1. **Only reachable places are destinations.** `reachable: false` is drawn
   dimmed and is never offered as somewhere to go. A pin to nowhere is
   "Coming soon" with better art, and CLAUDE.md section 6 bans it.
2. **A level a source cannot populate is not listed by `levels()`.** The map
   shows no level picker while there is only one level, so an empty City view
   can never appear.
3. **Units are the source's own.** Metres for a flat, metres or blocks for a
   district: `width`, `depth` and every `rect` are in the same units, and the
   map scales to them. It never assumes metres.
4. **Names and lines arrive ready to show.** The map does not look anything
   up, and copy rules — twelve words or fewer, no emoji, no currency symbols —
   are the source's to keep.
5. **Travel is Lane D's.** Choosing a destination calls a travel intent that
   Lane D owns; the map triggers it and implements none of it. Until that
   exists the map offers "Walk in" to the flat and nothing else.

## What ships today

`worldMapSource` in `packages/content/src/world.ts` implements the interface
from `WORLD_AREAS`: it populates the `building` level with Flat 3B's nine
rooms, taken off the apartment data the simulation itself walks in, and
returns `null` for every other level. The landing Lane C is building becomes
an area in `WORLD_AREAS` with an exit through the front door; nothing in the
screen changes when it lands.

## How Lane D's graph maps onto this, concretely

`packages/world` landed its graph and its travel arithmetic while this was
being written, so the adapter is now a known, small piece of work rather than
a guess. The mapping, field by field:

| `MapPlace`     | from `PlaceNode`                                                                                                       |
| -------------- | ---------------------------------------------------------------------------------------------------------------------- |
| `id`           | `id` (the full path)                                                                                                   |
| `kind`         | `kind` — `city`, `district`, `block`, `building`, `floor`, `unit`, `room`                                              |
| `parentId`     | `parent`                                                                                                               |
| `name`, `line` | `name`, `line`                                                                                                         |
| `reachable`    | `status === 'open'`                                                                                                    |
| `rect`         | `position` and `size`: `x: [position.x - size.width / 2, position.x + size.width / 2]`, same for `z` with `size.depth` |
| `at`           | `position`, for a place with no footprint                                                                              |
| `hasInside`    | `children.length > 0`                                                                                                  |

`status: 'listed'` is drawn, dimmed, with its own line, and is never offered
as a destination: that is how a hundred destinations exist with ten built.
`status: 'closed'` is drawn and named, and says it is shut rather than
missing.

The view's level comes from the **parent's** kind, because a view is the
inside of one place:

| parent kind                 | `MapLevel` | what the view holds           |
| --------------------------- | ---------- | ----------------------------- |
| `country`                   | `world`    | cities                        |
| `city`                      | `city`     | districts                     |
| `district`, `block`         | `district` | blocks, buildings, businesses |
| `building`, `floor`, `unit` | `building` | floors, units, rooms          |

`levels()` returns only the levels whose parents actually exist in the graph,
so an empty City view can never be offered.

## Travel, when a destination is chosen

`travelOptions(distanceM, modes)` and `travelBetween(graph, from, to, modes)`
already return, per mode: `distanceM`, `coins` in minor units, `minutes` of
sim time, and `offered`. The map renders exactly those — distance, time,
fare, and whether the purse can take it (`canAfford`) — and never computes a
fare of its own. What Lane B still needs from Lane D:

- where `TRAVEL_MODES` lives, so the screen can ask for the modes available
  at the place the player is standing in;
- the call that actually starts a journey, and what it does to the sim clock
  and the household balance. The map triggers it; it implements none of it.

Until a world with more than one place exists, the map offers the one
destination that exists — the flat — and shows no fares, because inventing
one would be the "empty destination marker" the directive forbids.

## What Lane B needs from Lane D, in order

1. Confirmation of this shape, or an amended version in this file.
2. A `MapSource` export from `packages/world` the shell can swap in — one
   line in `MapScreen.tsx`.
3. The travel intent's name and signature, when travel exists.

## Neighbouring contracts

- **Shop.** Lane D owns the market as a _place_; Lane B owns the shopping
  interface. One catalogue, one wallet: the catalogue is content data
  (`SHOP_ITEMS`), and the player's purse is `coinsMinor` in
  `apps/client/src/state/profile.ts`. A market place should sell from the
  same catalogue, filtered by what that place stocks, rather than carrying a
  second one.
- **Friends and Ranks.** Neither is hardwired to three roommates: the bond
  rules in `packages/content/src/relationships.ts` take a `kind` of
  `'roommate' | 'neighbour'`, and the rank table in
  `packages/content/src/standing.ts` ranks whatever list of entries it is
  handed. Neighbours across a building join both by being appended.
