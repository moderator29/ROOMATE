# Airport and terminal

**Where it applies:** the new airport district: a tower, the terminal, the apron, a
rail link and car parks (BUILD-FLOW: Lanes 1, 14 and 10). The flight experience is in
the first directive's §10: exterior, terminal, departures and arrivals, check-in,
ticketing, baggage, security, gates, waiting areas, aircraft interiors, boarding,
take-off and arrival.

## 1. What to match

**Our images**

- `docs/refs/benchmark/2026-12-14-next-gen/ref-airport-tower-terminal-rail-carpark.jpg`:
  - a **control tower**: a tapered concrete shaft with a flared cab and a ring
    gallery, over a round base building;
  - a **terminal pavilion** with a curved, overhanging, glazed roof;
  - an **enclosed elevated walkway** linking to the main concourse;
  - a landside **forecourt** with palms, a sculptural tree and paving in a radial
    pattern;
  - a **surface car park** of about 60 bays with lamp masts and palm islands, behind
    acoustic panel walls;
  - a **commuter train** at a platform alongside;
  - the apron with parked jets in the distance;
  - dry grassland all round. The airport sits in open land, not in the middle of
    town.
- `docs/refs/benchmark/2026-12-14-next-gen/ref-airport-terminal-monorail-viaduct.jpg`:
  - a **long terminal under a single curved standing-seam metal roof**, with deep
    eaves over a full-height curtain wall;
  - **a monorail on a concrete viaduct** sweeping past the front, with T-shaped piers;
  - a **flyover road system** with ramps and planted verges;
  - the apron with stands and jets;
  - a horizon of flat land.

**Pages found today**

- ArchDaily, checked today:
  - <https://www.archdaily.com/category/airport>
  - <https://www.archdaily.com/tag/airports>
  - <https://www.archdaily.com/tag/terminal>
  - <https://www.archdaily.com/tag/transportation-hub>
  - "Shaping space with curves: four modern airport projects" (curved roofs, column-
    free halls):
    <https://www.archdaily.com/1020495/shaping-space-with-curves-explore-the-architectural-fluidity-in-4-modern-airport-projects>
- e-architect: <https://www.e-architect.com/airport-buildings>
- Dezeen airport terminals tag (from search): <https://www.dezeen.com/tag/airport-terminals/>
- Searches to open:
  - designboom: `https://www.designboom.com/?s=airport%20terminal`
  - ArtStation: `https://www.artstation.com/search?query=airport%20terminal%20environment`

## 2. Construction principles

1. **One roof is the building.** A terminal reads as one sweeping roof:
   - standing-seam metal, with seams every 0.5 to 0.6 m picked out by a normal map
     and a roughness stripe;
   - eaves overhanging the curtain wall by 6 to 12 m;
   - a clear height inside of 15 to 25 m.

   Build it as one curved surface from a spline profile swept along the building,
   with a skylight band.

2. **Compress the distances, keep the proportions.** Real terminals are hundreds of
   metres long. Ours keeps:
   - the **sequence**: forecourt, check-in hall, security, airside concourse, gates;
   - the **heights**.

   It shortens the walks. Moving walkways cover what remains.

3. **The landside sequence.**
   - Departures drop-off on an upper road deck; arrivals pick-up below.
   - Taxi rank, bus stops and the rail or monorail station.
   - Multi-storey and surface car parks (see `car-parks-garages.md`).
   - Flyovers and ramps (see `roads-junctions.md`).
4. **The interior sequence, every step real** (first directive §10):
   - **Check-in:** island counters with bag belts, queue lanes, kiosks.
   - **Security:** tray tables, scanners, walk-through arches, staff.
   - **Airside:** duty-free shops and cafés (Lane 11 brands).
   - **Departure boards** driven by Lane 1's flight data.
   - **Gates:** seats in rows of 6 to 10, a gate desk, and the jet bridge.
   - **Arrivals:** a baggage carousel that moves.
5. **Airside outside.**
   - Apron concrete with stand markings and lead-in lines.
   - Aircraft at stands, with service vehicles moving.
   - Runway edge lights at night.
   - The control tower, whose cab glows at night.
   - The **aircraft are original designs** (Lane 12 or 14, Meshy only through Lane 3).
     No real airline livery.
6. **Light.** A bright, high-key, sun-and-sky interior through the curtain wall, baked
   into a lightmap (R-41). At night, the roof soffit is uplit and the apron sits under
   sodium-orange or cool-white floodlights.

**Costs**

- The terminal shell is one batched mesh with a baked lightmap.
- The apron is a large plane with a markings decal atlas.
- Aircraft are a few hero models, instanced across the stands.
- Travellers use the people-in-a-place system (R-22) and the distance-tiered crowd
  (R-37).

## 3. CC0 assets

| What                      | Source and ID                                                                                                                                          | Licence | Notes                                                                         |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ | ------- | ----------------------------------------------------------------------------- |
| Apron and hangar concrete | Poly Haven `hangar_concrete_floor`, `concrete_floor_02`, `smooth_concrete_floor`; ambientCG `Concrete031`, `Concrete034`, `Concrete046`, `Concrete049` | CC0     |                                                                               |
| Roof metal                | Poly Haven `box_profile_metal_sheet`, `metal_plate`; ambientCG `SheetMetal001`–`004`                                                                   | CC0     |                                                                               |
| Terminal floors           | ambientCG `Terrazzo0xx`, `Tiles138`–`144`; Poly Haven `large_grey_tiles`, `long_white_tiles`                                                           | CC0     |                                                                               |
| Seating, desks, signs     | Kenney Furniture Kit; Poly Haven `metal_office_desk`, `WetFloorSign_01` (228)                                                                          | CC0     |                                                                               |
| Baggage, carts            | Poly Haven `hand_truck` (13,220), `industrial_storage_cart`                                                                                            | CC0     | Decimate                                                                      |
| Floodlights               | Poly Haven `flood_lights` (76,868)                                                                                                                     | CC0     | Reference to rebuild; far too heavy as downloaded                             |
| Trains and transit        | Kenney Train Kit (100); Quaternius Modular Train, Public Transport                                                                                     | CC0     | Base meshes; restyle to the reference                                         |
| Interior lighting         | Poly Haven `rostock_laage_airport`, `small_hangar_01`, `_02`                                                                                           | CC0     | Lighting only                                                                 |
| Dry grassland around it   | Poly Haven `withered_grass`, `dry_ground_rocks`; ambientCG `Ground0xx`                                                                                 | CC0     |                                                                               |
| Aircraft                  | **None suitable as CC0 at game weight.** Original models through Lane 3's Meshy budget, or built by hand                                               | —       | **Meshy credits are the founder's money** (his standing 500-credit allowance) |

## 4. Who uses it

- **Lane 1:** flights, check-in, security, gates and boarding.
- **Lane 14:** the rail and monorail link.
- **Lane 10:** the terminal, the tower and the car parks.
- **Lane 2:** the district layout, apron, flyovers and landscape.
- **Lane 11:** airside shops.
- **Lane 12:** forecourt traffic and service vehicles.
- **Lane 17:** travellers and staff.
- **Lane 16:** announcements and engine noise.
- **Lane 15:** flights and the journey flow on the map.

## 5. Never do

- A terminal as a box with "AIRPORT" on it, or a gate that is only a door.
- Teleporting from the check-in desk to the destination. Every step is a place.
- Real airlines, real airport codes, or a real airport's silhouette.
- Aircraft that are capsules with wings, or a still apron.
- An airport set in the middle of houses. It sits in open land with its own roads.
