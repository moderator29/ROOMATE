# The map and the destination registry (Lane 15)

Owner: Lane 15, map and navigation. Written 14 December 2026, late night.
The founder's words: `docs/refs/chat-prompts/2026-12-14-next-gen-research-links-more-agents.md`
§9 (map, discovery, destination navigation) and §18 (the map and the 3D world
share the same reality), and `2026-12-14-frontend-transformation-camera-world-map.md`
§8 (world map and destination experience).

> "Do not maintain two separate lists of fictional locations that disagree with
> each other." (§18)

This file is the **contract every lane uses to put a place on the map**. Lanes 13
(nightlife), 14 (rail), 1 (airport, hotels), 11 (shops and brands), 18 (recreation)
and 20 (the mall) register their places here, and nowhere else.

## 1. One registry, three layers

| Layer                      | Where                                  | Holds                                                                                                                                                                    | Who edits                                           |
| -------------------------- | -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------- |
| **The place**              | `packages/content/src/city/places.ts`  | `SEED_PLACES`: id (the address), name, line, position, size, arrival, status (`open`, `closed`, `listed`), venue                                                         | The lane that builds the place (layout: Lane 2)     |
| **The destination entry**  | `packages/content/src/destinations.ts` | `DESTINATIONS`: map facts only — purpose, mark, prominence, hours source, activities, keywords. Points at its place by id. **Never** repeats a name, line or coordinate  | The lane that builds the place, reviewed by Lane 15 |
| **The join and the maths** | `packages/sim/src/navigation/` (pure)  | `buildRegistry`: district, city, centre and door in city metres, hours from the venue, filter, mark, stops serving it, transport that reaches it. Distance, time, search | Lane 15                                             |

Doors and streets come from the district generator through
`packages/world/src/navigation.ts` (`districtDoors`, `districtStreets`), because the
generated street knows where its doors really are. The doorstep a journey ends at
is the same door the map measured to.

## 2. Registering a place (what your lane does)

1. **Add the place to `SEED_PLACES`** with its address id
   (`country/city/district/block/building/...`), name, one line (twelve words or
   fewer), position in its parent's metres, size, arrival and status. A place that is
   drawn but not built yet is `listed`: named, with a line that says what it is, and
   never offered as a destination. Never "coming soon".
2. **If it trades, add its venue** (`content/city/venues.ts` `VENUES`, or your own
   venue table) with its `place` id and its `hours`.
3. **Add one entry to `DESTINATIONS`**:

   ```ts
   {
     place: MY_PLACE,          // the SEED_PLACES id
     purpose: 'food',          // PlacePurposeId: sets the filter, mark and reward
     mark: 'market',           // optional icon id when the purpose's mark is too generic
     prominence: 'major',      // 'landmark' city view, 'major' district view, 'local' street view
     hours: 'venue',           // 'venue': read from the venue trading there; 'always': never shuts
     activities: ['Buy food'], // at most four, four words each, all real today
     keywords: ['grocer'],     // lower-case search words a player might type
   }
   ```

4. **If your district is generated**, give its landmark building the same `place`
   id (`LandmarkDef.place`) so its door is found. A square is arrived at on its east
   pavement.
5. **Transport stops** (Lane 14): supply them as `NavStop` (`id`, `name`, `place` it
   serves, `at` in city metres, `lines`, `mode`). The Loop's kerbs are joined today by
   `loopStops`; Tailway stops join from `TAILWAY_STOPS` through `tailwayNavStops`
   (Lane 14, `sim/transit/network/navStops.ts`), carrying their own `line` and a
   `listed` flag while their district is not yet a place (`TAILWAY_DISTRICTS[].place`).
   Each stop becomes a `transport` destination `stop:<id>` behind the place it serves.

Run `pnpm exec vitest run packages/sim/src/navigation packages/world/src/navigation.test.ts`.
It fails, with a sentence naming the place, on any of:

- a destination with no place behind it;
- a place with a venue, or a city or district, that the registry does not list;
- an entry entered twice;
- **a record filed under no category, or under the wrong one.** Every record carries
  `filter`: one of the eight (Food, Shopping, Entertainment, Recreation, Transport,
  Health, Housing, Services), or `area` for a city or a district and for nothing
  else. The map's filters and Lane 24's copilot ("Nosy") file places by this one
  field, so they can never file the same place two ways;
- hours that disagree (an entry says `venue` and nothing trades there, or says
  `always` while its venue keeps hours);
- a venue or a stop at a place that does not exist;
- an open destination nothing reaches;
- an open destination in a generated district with no door to arrive at;
- a door more than half its building's footprint plus a pavement from the place the
  map draws (the market hall was 35 m off, across the street, until this test).

## 3. What a record carries

`DestinationRecord` (`packages/sim/src/navigation/registry.ts`):

| Field              | Meaning                                                                                                                                                                                                                                                                                             |
| ------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `id`               | The place id, or `stop:<id>`                                                                                                                                                                                                                                                                        |
| `name`, `line`     | Straight from the place                                                                                                                                                                                                                                                                             |
| `kind`             | `district`, `building`, `unit`, … or `stop`                                                                                                                                                                                                                                                         |
| `purpose`          | What you go there to do (`content/city/purpose.ts`), or `transport`                                                                                                                                                                                                                                 |
| `filter`           | One of the eight filters: Food, Shopping, Entertainment, Recreation, Transport, Health, Housing, Services (and `area` for districts and cities, which are opened, not visited)                                                                                                                      |
| `mark`             | The icon id; the client maps it to one Lucide icon. No two kinds of place share a mark                                                                                                                                                                                                              |
| `prominence`       | Which zoom level first shows it                                                                                                                                                                                                                                                                     |
| `district`, `city` | Address ancestors                                                                                                                                                                                                                                                                                   |
| `point`            | Centre, city metres (x east, z south, Market Row's origin at 0, 0)                                                                                                                                                                                                                                  |
| `door`             | The doorstep, city metres, with facing; null where the world has laid no door yet                                                                                                                                                                                                                   |
| `status`           | `open`, `closed` (a shut neighbour) or `listed` (drawn, never offered); inherited down                                                                                                                                                                                                              |
| `stage`            | **What the map shows**: `open` (go now), `built` (drawn, nothing reaches it yet), `planned` (listed, not built), `locked` (built and shut to the player). Derived from `status` and `reachedBy`; an entry may set `stage: 'locked'` to lock a built place, so Lane 32's W-13 is data, not a rewrite |
| `hours`            | From the venue; null means never shuts                                                                                                                                                                                                                                                              |
| `reachedBy`        | `walk`, `taxi`, `loop` today; rail, bus, ferry and flight join from the planners                                                                                                                                                                                                                    |
| `stops`            | The stop ids serving it                                                                                                                                                                                                                                                                             |

## 4. Distance and time are real

- **Walking** is measured door to pavement, along the street centre lines the
  generator laid, by the shortest path (`walkRoute`), and pavement to door. Its
  polyline is the route line the map draws.
- Where no street network covers both ends (another district, another city), the
  distance is the straight line and `basis` is `straight`; the map writes "about"
  in front of it. **Never** a made-up detour factor.
- Minutes are sim minutes at the mode's speed from `content/city/travel.ts`.
- **Public transport** is never estimated here: options come from Lane 14's
  `planJourneys` (`docs/design/TRAIN.md` §11.3). The map never offers a public
  transport option the planner did not return. Taxi and own vehicle come from
  Lane 12's quotes, flights from Lane 1's.

## 5. Discovery

`discover(registry, { from, city, filter, search, includeUnavailable, limit }, streets, walkKph)`:

- nearest first from where the player stands, measured to each door;
- open places before shut or listed ones;
- districts and cities only when searching (they are opened, not walked to);
- search matches every word typed, against the name first, then the filter and
  purpose, the district, the line, the activities and the keywords;
- `filtersPresent` offers only the filters something stands behind.

## 6. What moved into the registry (14 December, late night)

| Was                                                                                                                                          | Now                                                                                                                           |
| -------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| `content/destinations.ts` Gate 1 list (locked "Nightlife strip", "Transport hub", no places behind them, no consumers)                       | Replaced by the registry entries                                                                                              |
| `content/world.ts` `worldMapSource` (unused)                                                                                                 | Removed; the map reads `graphMapSource` and the registry                                                                      |
| `content/city/purpose.ts` `PURPOSE_BY_PLACE`                                                                                                 | Each entry's `purpose`; `purposeOfPlace` reads the registry first                                                             |
| `content/transit/routes.ts` `KERB_DESTINATIONS` and `KERB_LINES` (own lines, Lampside and The Green at 0, 0, a "Row End" kerb with no place) | Derived from the Loop's kerbs and the listed districts in `SEED_PLACES`, with the places' own lines and real city coordinates |
| Old categories Home, Shops, Services, Activities                                                                                             | The founder's eight filters                                                                                                   |
| `HOME_BLOCK` and `MARKET_BLOCK` as 44 by 34 slabs at the generator's anchors                                                                 | Measured lots (`HOME_LOT`, `MARKET_LOT`), like `SHOP_LOTS`                                                                    |
| Doorsteps computed inside `map/travelWorld.ts`                                                                                               | `districtDoors` in `packages/world`, shared by the map and travel                                                             |

## 7. Still to come (Lane 15's queue)

2. The map at four levels (city, district, local, destination), search, filters,
   nearby first, saved places, the side-sheet place panel with real distance and
   time, and "Go here".
3. The journey flow: real transport options, confirm before any charge, paid through
   the sim wallet's `debit`, the route line, the arrival card.
4. Friends' real locations from presence, never faked; closed places shown honestly
   with their hours.
