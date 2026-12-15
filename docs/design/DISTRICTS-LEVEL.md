# Districts at the founder's level (DISTRICTS agent, 15 December 2026)

The founder's ask: `docs/refs/chat-prompts/2026-12-15-city-life-districts.md`.
His frames: `docs/refs/benchmark/2026-12-15-city-life-districts/`, plus the dusk
corner street `docs/refs/benchmark/2026-12-15-times-square-level/07-corner-street-dusk-palms.jpg`.
Binding on top: `docs/GRAPHICS.md`, `docs/HIGH-GEN-UPGRADE.md`, `docs/design/VISUAL-REBOOT.md`.

Districts may carry the feel of a part of the world. They never carry a real
flag, country, landmark, brand, script or currency, and no lettering is copied
from a frame: every sign is wordless or carries an invented name in the game's
own type.

## 1. The references, two lines each

| Ref                   | What it is                                                                                                                                                           | What we match                                                                                                                                                                                  |
| --------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 02, 16 (video frames) | Seaside road beside a single tram line, golden hour, a green-and-cream tram, wooden rail fence, poles and a web of wires, headland and islands out to sea.           | The read of the line: road, fence, ballast and catenary, with poles and wires layered against a warm low sun. Blocks with balconies behind, trees in front, sea and hills as the depth layers. |
| 13                    | An elevated station platform in morning haze, with a canopy of steel trusses, strip lights, vending machines, a yellow tactile strip, ticket gates and wires beyond. | The canopy's structure and its rhythm of lights, the tactile strip, the clutter of machines and bins, and the haze that turns the town beyond into layers. Never its lettering or script.      |
| 06                    | A lakeside resort: a pool deck in warm timber, cream umbrellas, a glass-and-steel lodge, a still lake and conifer forest on every side.                              | Timber deck, glass lodge with a planted terrace, a still mirror lake and dense conifer ridges. The forest is the frame; nothing is bare ground.                                                |
| 03                    | An aerial of a podium park: a pool on a deck, an amphitheatre of timber steps full of people, curving paths and dense planting, office towers round it.              | It must read from above: the curves of the paths, the steps as seats, sunbeds in rows, and planting so dense it hides the ground.                                                              |
| times-square 07       | A dusk corner street: stucco blocks with red-tile roofs, palms and broadleaf trees, lit cafés with awnings, parked saloon cars, a hedge median.                      | Warm windows against a blue dusk, a clipped hedge median in the foreground, palms against the sky, and cars along the kerb.                                                                    |

## 2. Before

Phone 844x390 shots of the coast as it stood: `docs/screens/districts/coast/before/`.
The coast had Lane 38's sea and transit pieces, but no town. The fog was a beige
wash under the phone renderer, the land was flat colour, nothing stood behind
the line, and nobody rode the trams.

## 3. Options, ranked

1. **One district harness, one module per district, shared kit (chosen).** Each
   district is a lazily loaded module (`DistrictModule`) with a scene, a raccoon
   mark and named shots. They share PBR surfaces (`districts/surfaceMaterial.ts`),
   landforms, a sea, light and batching. A district loads only when it is
   visited, and its textures are cached for the next visit.
2. A single world scene with every district placed in it. That is the eventual
   map, but it is too slow to judge one place at a time, and a phone cannot
   carry it all at once.
3. Bespoke scenes with no shared kit. Each district would be quick to start,
   but every one would need new light and materials, and they would drift apart
   in look.

## 4. The plan

1. **Coastal tram town, "Gull Point"** (refs 02, 16): the first district.
2. **Station quarter** (ref 13): a raised platform reusing the line's kit, with a canopy, gates and machines.
3. **Lakeside resort** (ref 06): a calm `DistrictSea` and conifer `Landforms`, with the leisure kit's pool deck.
4. **Podium park** (ref 03): judged from the drone shot first.
5. **Dusk corner street** (times-square 07): stucco, tile roofs, palms, cafés, parked cars, and a hedge median.

Every district is judged at eye level (the chase camera,
`DISTRICT_CHASE_CAMERA`) and from a drone above, against the eight checks in
VISUAL-REBOOT §3.

## 5. The coastal tram town as built

- **Ground:** every surface uses a CC0 Poly Haven set, baked by
  `pnpm textures:districts`: asphalt, pavement, concrete, tiles, plaster,
  render, deck, grass and granite. They are box-projected in world space, with
  macro variation so a tile never repeats visibly. The land runs on past the
  town to a sand shore and fields split by hedgerows.
- **The line:** ballast, sleepers and rails; timber fences on both sides;
  concrete poles with crossarms, insulators and transformers; sagging wires
  with service drops; a halt with its canopy and tactile strip; the level
  crossing.
- **The trams:** two two-car sets running on Systems' timetable
  (`coastTramPose`), in a sea-green and cream livery. They have lit interiors,
  sliding doors and a pantograph, and passengers ride in them.
- **The town:** two rows of three- and four-storey blocks. Each has balconies,
  railings, air-conditioning units, lit and dark rooms, a stair core, a roof
  membrane, solar panels, vents, a tank and aerials.
- **Life:** people wait on the halt, walk the street and ride the trams. The
  raccoon stands on the promenade in the game view.
- **Light:** a hard low sun with shadows that follow the view, a weak fill and
  far fog. The islands and hills fade into the haze.

Shots: `docs/screens/districts/coast/` (phone 844x390 first).

## 6. The other four, first pass (15 December)

- **Kestrel Rise, station quarter** (ref 13). An island platform on a
  viaduct, 7 m up. It has a coping, a tactile strip and a line; half-height
  edge screens with a red band that stop at the doors; a steel canopy with
  strip lights; drinks machines, benches and bins; hanging departure boards
  in amber blocks; and name boards carrying the invented name. The
  network's own trains (`rail/Train.tsx`) call on both tracks, with masts
  and wires overhead. Below, a quarter of walk-ups and shops
  (`districts/StreetBlocks.tsx`) carries poles and wires, bicycle racks
  under the viaduct and taller rows fading into a morning haze.
- **Stillwater Lodge, lakeside resort** (ref 06). A still lake
  (`DistrictSea` calm) held by conifer ridges. A timber deck surrounds the
  pool kit's pool, with rows of loungers, cream umbrellas, side tables,
  planted beds and pale boulders. A long glass lodge stands on the shore
  over a low wing whose roof is a planted terrace. It also has curving
  paths, a stepped arc of seats and a jetty.
- **Terrace Gardens, podium park** (ref 03), judged from above. A pool deck
  on a podium carries sunbeds under yellow umbrellas, a pergola and a dark
  pavilion. A twelve-step stair of timber seats full of people falls to the
  park. There are sinuous paths, fire-pit circles ringed with chairs, and
  ground-cover beds under the shrubs so the ground reads as planted, all
  inside a ring of curtain-wall towers.
- **Palm Corner, dusk corner street** (times-square ref 07). A divided
  avenue with a clipped hedge on its median, a green bike lane and
  crossings. Stucco blocks with tiled roofs and lit cafés under awnings line
  it, with palms and planes along both pavements and Lane 19's cars parked
  at the kerbs. Lamps throw warm pools of light, and towers stand far
  behind.

Shots: `docs/screens/districts/<station|lake|park|corner>/`.
