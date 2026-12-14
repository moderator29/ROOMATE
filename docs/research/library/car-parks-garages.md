# Car parks and garages

**Where it applies:**

- Lane 10's multi-level car park (kit version 1);
- the car park under the plaza complex;
- airport car parks;
- surface car parks on leftover lots (R-35);
- home garages;
- Lane 12's parking in use, the fuel station and the dealership.

**What the directive asks for:** parking structures (second directive §13), car parks
and garages in use (BUILD-FLOW, Lane 12), and parking that is part of the vehicle
lifecycle: walk up, door, sit, drive, park, exit.

## 1. What to match

**Our images**

- `docs/refs/benchmark/2026-12-14-next-gen/ref-airport-tower-terminal-rail-carpark.jpg`:
  - a surface car park with **painted bays at an angle**;
  - lamp masts down the islands;
  - palms in planted islands;
  - acoustic panel walls round it;
  - cars of mixed colours parked neatly, with empty bays between them.

**Pages found today (ArchDaily, checked today)**

- "The New Cool in Parking Garage Design":
  <https://www.archdaily.com/951448/the-new-cool-in-parking-garage-design>
- Parking Garage Facade P22a / wulf architekten (an organic shell round an S-shaped
  ramp structure):
  <https://www.archdaily.com/928400/parking-garage-facade-p22a-wulf-architekten>
- Parking House / Ejler Bille + JAJA Architects (a playground and a rooftop garden on
  a car park):
  <https://www.archdaily.com/906198/parking-house-ejler-bille-jaja-architects>
- Index: <https://www.archdaily.com/tag/parking>
- Searches to open:
  - designboom: `https://www.designboom.com/?s=parking%20garage`
  - ArtStation: `https://www.artstation.com/search?query=parking%20garage%20environment`

## 2. Construction principles

1. **Dimensions.**
   - Bays 2.5 x 5.0 m.
   - Aisles 6.0 m for two-way traffic at 90-degree parking.
   - Columns on a 7.5 to 8.1 m grid (three bays between columns).
   - Floor to floor about 3.0 m, with about 2.2 m clear headroom (a height bar at the
     entrance says so).
   - **Ramps** at about 1:7 to 1:10, with transition slopes at the top and bottom.
     Split-level decks or a spiral ramp.
2. **A structure you can read.** Concrete deck slabs with downstand beams, round or
   square columns with painted bases, edge barriers 1.1 m high, and a stair and lift
   core at each corner.
3. **A facade with character.** The pages above show the move: a screen over the
   open structure. Options:
   - perforated metal;
   - vertical fins;
   - a mesh of planting;
   - coloured panels by level.

   At night the screen glows from the deck lights behind it. It is one Lane 10 facade
   module.

4. **Wayfinding is the interior design.** A colour and a number per level, painted
   on columns and walls. Bay numbers on the floor. Arrows. Exit signs (green,
   emissive). A pay machine by the lifts. A barrier and ticket column at the entry
   and the exit.
5. **Parking is data.**
   - Every bay is a record: position, level, occupied, by whom.
   - Lane 12's parked cars fill the bays from it.
   - The player's own car is remembered in its bay, and the map can find it.
   - Prices go through the real wallet.
6. **Light is baked.** Fluorescent strip lights in rows are emissive, and the deck
   light is baked into a lightmap (R-41). That is the look: even, cool, slightly
   green, with pools of shadow between cars.
7. **Home garages.** Single (3 x 6 m) or double (6 x 6 m), with a sectional or flush
   door that opens. Inside: a light, shelves, the car and some household clutter
   (Lane 7).
8. **Surface car parks.** Bays and aisles as above, planted islands every 10 to 15
   bays, lamp masts 8 to 12 m tall, a pedestrian path to the entrance, and trolley
   bays at the supermarket.

**Costs**

- A deck level is one merged mesh plus instanced columns and barriers.
- Bay markings are a decal atlas.
- Parked cars are instanced by model with per-instance colour.
- Only the level the player is on gets real geometry for its cars. Other levels use
  a cheaper LOD.

## 3. CC0 assets

| What            | Source and ID                                                                                                                                        | Licence | Notes                                                       |
| --------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- | ------- | ----------------------------------------------------------- |
| Deck concrete   | Poly Haven `garage_floor`, `painted_concrete`, `_02`, `concrete_floor_painted`, `smooth_concrete_floor`, `hangar_concrete_floor`                     | CC0     | Tyre marks and oil stains as decals                         |
| Structure       | Poly Haven `concrete_wall_004`–`009`, `rough_concrete`, `ribbed_concrete_wall`; ambientCG `Concrete031`, `Concrete034`, `Concrete046`, `Concrete049` | CC0     |                                                             |
| Screens         | ambientCG `SheetMetal001`–`004` (perforated), `Fence007A`–`C`, `Fence008A`–`C`                                                                       | CC0     | Alpha-tested                                                |
| Lights          | Poly Haven `mounted_fluorescent_lights` (17,820), `security_light` (4,668)                                                                           | CC0     | Decimate; emissive                                          |
| Cars            | Kenney Car Kit (45, v3.1); Quaternius Cars (November 2018)                                                                                           | CC0     | Base meshes. Hero cars are Lane 12's (Meshy through Lane 3) |
| Barriers, cones | Kenney Road Block Kit (310), City Kit Roads (90)                                                                                                     | CC0     |                                                             |
| Garage clutter  | Poly Haven `tool_cart`, `metal_toolbox`, `cardboard_box_01`, `tire_pump`, `wooden_ladder`                                                            | CC0     | Decimate                                                    |
| Lighting HDRIs  | Poly Haven `parking_garage`, `skylit_garage`, `garage`, `mall_parking_lot`, `suburban_parking_area`, `future_parking`, `park_parking`                | CC0     | Lighting only                                               |

## 4. Who uses it

- **Lane 10:** the multi-level structure, the facade screens and home garages.
- **Lane 12:** bays as data, parked cars, entry and exit barriers, the player's car,
  prices, the fuel station and the dealership.
- **Lane 2:** surface car parks on leftover lots.
- **Lane 7:** garage interiors.
- **Lane 17:** drivers walking to and from their cars.
- **Lane 16:** the echo, engines and the barrier beep.
- **Lane 15:** "where is my car" on the map.

## 5. Never do

- A car park as a box with a ramp drawn on the side.
- Cars parked across bay lines, in aisles, or floating.
- Levels that look identical with no colour or number.
- A garage door that is a painted rectangle.
- A real car maker's badges, or a real parking operator's signs.
