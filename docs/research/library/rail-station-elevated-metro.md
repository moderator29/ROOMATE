# Rail station and elevated metro

**Where it applies:** Lane 14's network. That covers:

- trains;
- a metro or monorail on viaducts;
- stations: architecture, ticket machines, departure boards, platforms and waiting
  areas;
- boarding, journeys and arrivals;
- the bus terminal.

The directive's list (first directive §10): stations, entrances, ticket counters or
machines, digital departure boards, platforms, waiting areas, seating, passengers,
ticket purchase, boarding, train interiors, doors, journey transitions, arrival
announcements, and getting off at the destination.

## 1. What to match

**Our images**

- `docs/refs/benchmark/2026-12-14-next-gen/ref-airport-terminal-monorail-viaduct.jpg`:
  - a two-car monorail, white with a blue band, glazed nose, on a **single concrete
    beam carried by a box-girder viaduct**;
  - T-shaped piers about every 25 to 30 m;
  - the viaduct curving smoothly over roads.
- `docs/refs/benchmark/2026-12-14-next-gen/ref-airport-tower-terminal-rail-carpark.jpg`:
  - a commuter train at a platform with a yellow safety line;
  - lamp posts along the platform;
  - an acoustic barrier wall between the tracks and the car park.

**Pages found today**

- ArchDaily, checked today:
  - <https://www.archdaily.com/category/train-station>
  - <https://www.archdaily.com/tag/transportation-hub>
  - <https://www.archdaily.com/category/infrastructure>
- e-architect:
  - <https://www.e-architect.com/railway-stations>
  - <https://www.e-architect.com/railway-station-buildings>
- Searches to open:
  - designboom: `https://www.designboom.com/?s=metro%20station`
  - ArtStation: `https://www.artstation.com/search?query=metro%20station%20environment`
- The browser open-world site studied in [../founder-links.md](../founder-links.md)
  (link 7) generates elevated lines on viaducts from data. The technique is the useful
  part.

## 2. Construction principles

1. **The viaduct is a generated mesh from a spline.** One profile (box girder, beam
   and parapet) is swept along the line. Piers are placed every 25 to 30 m and lifted
   to the deck from the ground height below. Expansion joints are a darker band every
   pier.

   Lane 2's flyovers use the **same generator** (R-43), so one tool makes every
   elevated road and line.

2. **Clearances are real.**
   - The deck is 6 to 8 m above roads.
   - A two-car monorail is about 3 m wide, 3.5 m tall and 25 to 30 m long.
   - Heavy rail cars are about 3 m wide, 3.8 to 4.2 m tall and 20 to 24 m long.
   - The platform edge is about 1.1 m above the rail, with a 0.6 m tactile strip and
     a yellow line.
   - Elevated stations have platform screen doors on the newer lines.
3. **Two station types.**
   - **An elevated station:** a canopy over the platforms on the viaduct, with stairs,
     escalators and a lift down to a ticket hall at street level.
   - **A ground-level hub:** a hall with a big span roof, ticket machines, gates,
     departure boards and shops.

   Both read from the street: a sign mast, a lit entrance and bus stops outside.

4. **Boards and announcements are data.** Departure boards render from Lane 14's
   timetable, driven by the sim clock (R-21). Delays and platform changes come from
   the same data. Announcements are Lane 16's.
5. **The train is a place.**
   - Doors open, people get off before others board.
   - Inside: seats, handrails, a route map, people standing at rush hour.
   - Through the windows, the city passes. A low-cost moving impostor strip works on
     low and mid; the real city is used on high.
6. **The track bed.** Ballast, sleepers every 0.6 m (instanced) and rails, with
   overhead wires on masts on electrified lines. The sleepers far away become a
   texture.

**Costs**

- The viaduct is a merged mesh per segment, with piers instanced.
- Sleepers are instanced within about 60 m and a texture beyond.
- A train is one hero model per type, instanced per car.
- The interior is loaded only when the player boards.

## 3. CC0 assets

| What                 | Source and ID                                                                                             | Licence | Notes                                                             |
| -------------------- | --------------------------------------------------------------------------------------------------------- | ------- | ----------------------------------------------------------------- |
| Trains, track pieces | Kenney Train Kit (100); Quaternius Modular Train (April 2019), Public Transport (February 2017)           | CC0     | Base meshes; restyle to our liveries                              |
| Viaduct concrete     | Poly Haven `concrete_wall_004`–`009`, `precast_concrete_wall`, `concrete_panels`; ambientCG `Concrete0xx` | CC0     |                                                                   |
| Ballast, track bed   | Poly Haven `gravel`, `gravel_floor`, `tarred_gravel`, `rocky_gravel`                                      | CC0     |                                                                   |
| Platform surfaces    | Poly Haven `anti_skid_tiles`, `dashed_anti_skid_tiles`, `concrete_pavement`; ambientCG `Tiles0xx`         | CC0     | Tactile strip as a separate decal                                 |
| Station furniture    | Kenney Furniture Kit; Poly Haven `modular_street_seating`, `metal_trash_can`                              | CC0     | Decimate                                                          |
| Masts and wires      | Poly Haven `modular_electricity_poles` (200,610)                                                          | CC0     | Reference only; rebuild as simple instanced masts and line strips |
| Lighting HDRIs       | Poly Haven `alte_veste_station`, `freight_station`, `dresden_station_night`, `concrete_tunnel`            | CC0     | Lighting only                                                     |

## 4. Who uses it

- **Lane 14:** the network, trains, stations, timetable and journeys.
- **Lane 2:** the viaduct and flyover generator, and routing lines through districts.
- **Lane 10:** station buildings.
- **Lane 11:** station kiosks.
- **Lane 17:** commuters and staff.
- **Lane 16:** announcements and train sounds.
- **Lane 15:** lines and stations on the map, and "Go here" by train.
- **Lane 5:** ticket screens.

## 5. Never do

- A train that appears at a station and vanishes. It arrives on track from somewhere
  and leaves to somewhere.
- A viaduct that floats: no piers, or piers that do not reach the ground.
- Boards that never change, or that disagree with the timetable.
- A station platform with no edge line, no shelter and no seating.
- A real operator's livery, logo or line colours.
