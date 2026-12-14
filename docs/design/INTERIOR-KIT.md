# The interior kit (Lane 7)

How to build an interior that stands at the high-gen level: full-height walls with doors,
real windows with glass, ceilings with lights, textured floors, appliances that work, and a
collider under every piece of furniture. Flat 3B and the Mend are the two worked examples.
Lanes 11, 13, 14, 18, 20, 22 and 26 (every home but Flat 3B) build on this. Ask Lane 7, through the coordinator, for
anything it does not do yet.

## Put an interior on the kit

Give the `InteriorDef` (or `ApartmentDef`) a `style`. That one field switches the interior
from the old cutaway flat to the kit. Everything below is read only when `style` is set.

```ts
import { INTERIOR_KIT, type InteriorDef } from '@roomate/content';

export const MY_PLACE: InteriorDef = {
  id: 'my-place',
  name: 'My Place',
  style: 'modern-home', // or 'clinical'; ask Lane 7 for a new one
  width: 12,
  depth: 9,
  cellSize: 0.25,
  rooms: [/* floor: 'board' | 'tile'; surface overrides the style's choice */],
  walls: [/* see "Walls" */],
  objects: [/* see "Fittings" */],
  spawnPoints: [{ x: 1.5, z: 2.5 }],
};
```

## Sizes: `INTERIOR_KIT` (`packages/content/src/interior/kit.ts`)

| Field                   | Value         | Use                                       |
| ----------------------- | ------------- | ----------------------------------------- |
| `ceiling`               | 2.8 m         | Every full-height wall stops here.        |
| `doorHead`              | 2.2 m         | The top of every doorway in a full wall.  |
| `halfWall`              | 1.1 m         | A `low` wall: a counter front, a parapet. |
| `glazing.sill`, `.head` | 0.35 m, 2.5 m | The big black-framed window.              |
| `fan.drop`              | 0.42 m        | Ceiling fan: how far under the ceiling.   |
| `airCon.belowCeiling`   | 0.22 m        | Split unit: how far its top is under it.  |
| `ceilingLight.drop`     | 0.05 m        | Flush light.                              |

The ceiling and the door head move to Lane 3's scale table (`content/world/scale.ts`) when
it lands. Build with these names, never with the numbers, and you move with it.

## Walls

```ts
{ id: 'w-north', from: [0, 0], to: [12, 0], kind: 'exterior', thickness: 0.2 }
{ id: 'w-hall', from: [0, 5], to: [12, 5], kind: 'partition', thickness: 0.12,
  openings: [{ at: 1.2, width: 1 }], feature: true }
```

- `kind`:
  - `exterior` is the building's shell.
  - `partition` is a full-height wall between rooms.
  - `low` is a true half-wall, **never a room divider** (`docs/LANES.md`).
  - Every wall between two rooms is a `partition` with a doorway in it.
- `openings[].at` is the **centre** of the doorway, measured from `from`. The sim's colliders
  and the client's drawing both read it that way. A doorway gets a door head at
  `doorHead` and a lining in the style's trim.
- `feature: true` paints the wall in the style's accent colour.
- **The cutaway.** Every wall stands to the ceiling. While the camera is at the character stop,
  it cuts down only:
  - the walls on the south and east sides of the room the player is in;
  - everything further out on those sides;
  - the shell's own south and east faces.

  The rooms behind keep their ceiling. You do not mark walls for the camera; lay them as a
  builder would.

- Keep rooms rectangular and let the walls run along room edges. The cutaway decides from
  the room the player stands in.

## Floors

Each room's floor is laid in `FLOOR_SURFACES[style.floors[room.floor]]`. A room can set its
own `surface`:

| Surface     | Look                               |
| ----------- | ---------------------------------- |
| `oak`       | Light oak boards, staggered joints |
| `walnut`    | Dark boards                        |
| `porcelain` | 600 mm tiles in a grout            |
| `terrazzo`  | Flecked stone                      |
| `concrete`  | Poured, clouded                    |
| `vinyl`     | Seamless clinical sheet            |

The maps are generated (`apps/client/src/scene/floorTextures.ts`), so they cost no bytes. Rooms
in one surface share one mesh. Want another surface? Ask Lane 7 for a row in `FLOOR_SURFACES`.

## Styles: `INTERIOR_STYLES` (`interior/styles.ts`)

| Style         | Walls           | Accent      | Trim     | Frames | Floors (board / tile) |
| ------------- | --------------- | ----------- | -------- | ------ | --------------------- |
| `modern-home` | Warm white      | Charcoal    | Charcoal | Black  | Oak / porcelain       |
| `clinical`    | Pale grey-white | Timber-look | Grey     | Black  | Vinyl / vinyl         |

A new style is one entry: `wall`, `feature`, `trim`, `frame`, `curtain`, `metal`, `ceiling`, `floors`, and an
optional `bumper` rail. Lanes 11, 13, 14, 18 and 20 will want their own (a club, a
station, a gym, a mall). Send Lane 7 the reference and it adds the entry.

## Fittings (object kinds)

| Kind            | What it is                                                                                                                                                                                 | Footprint                                                                                                                                                                                      |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `glazing`       | A black-framed window, mullions at most every 1.3 m, one sheet of glass, a stone sill and a blind cassette. It cuts a real hole in the wall it sits on, so the city outside shows through. | `width` along the wall; `depth` is the wall's thickness; `height` runs from the sill (`elevation`) to the head. Centre it on the wall line. Rotation 0 for a wall along x, 90 for one along z. |
| `ceiling-fan`   | Canopy, rod, motor; five timber blades that spin up and run down.                                                                                                                          | `elevation: ceiling - fan.drop`, `height: fan.drop`                                                                                                                                            |
| `air-con`       | A split unit with a status light: green while it runs.                                                                                                                                     | On a wall, near the ceiling                                                                                                                                                                    |
| `ceiling-light` | A flush disc lit underneath, with its pool on the floor.                                                                                                                                   | `elevation: ceiling - drop`                                                                                                                                                                    |
| `tv`            | As before. **A TV is on unless `powered: false`**: its screen plays a drawn, wordless, moving picture. Above 1.2 m elevation it hangs on a bracket, not a foot.                            | As before                                                                                                                                                                                      |

`powered: true` switches a fan or AC on, and `powered: false` switches a TV off. The fan and
the AC also cool the room for the sim (see below).

### Home pieces (`apps/client/src/scene/props/kinds/home.ts`)

| Kind               | What it is                                                                  | Footprint                                                                        |
| ------------------ | --------------------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| `curtains`         | A pair drawn back either side of a window, on a ceiling track.              | `width` the track; `height` the drop; `elevation` just off the floor. Wall-hung. |
| `cable`            | A lead with two kinks and a plug.                                           | `width` end to end. Sits on a surface (`elevation`).                             |
| `charger`          | A plug, a coiled lead and a phone.                                          | About 0.2 x 0.15. On a surface.                                                  |
| `towel`            | Over a rail if `elevation` > 0.4 (`height` is the drop), else folded.       | On a rail or a shelf.                                                            |
| `throw`            | Over a sofa arm or a bed end: a fold on top, a fall down the front.         | `height` how far it falls; sits on the furniture.                                |
| `floor-lamp`       | Black disc, slim stem, lit linen drum, a pool on the floor.                 | About 0.4 square, 1.5 tall. Solid by rule.                                       |
| `floating-stair`   | Oak treads off the wall on minus x, black stringer, glass on the open side. | `depth` the going, `height` the rise. Mark it `solid: true`.                     |
| `pool-edge`        | Stone coping, the water's surface, tiled walls under it.                    | `width` x `depth` is the water. Where there is no floor slab under it.           |
| `glass-balustrade` | A frameless sheet in a black shoe with a black cap.                         | `width` along the edge, about 1.0 tall. Mark it `solid: true`.                   |

### Modern furniture: `look` (`apps/client/src/scene/props/kinds/modern.ts`)

A `look` on an existing kind draws the kit's modern build of it, at the level of the interior
references: pale oak, black handleless joinery, cream textiles, a pale stone worktop, brushed
chrome. The kind is unchanged, so the verbs, `interactAt`, `restAt` and animated nodes all
still work: a modern sofa is sat on, a modern bed slept in, a modern fridge door swings.

| Kind      | `look`            | What it draws                                                                    |
| --------- | ----------------- | -------------------------------------------------------------------------------- |
| `sofa`    | `modern`          | Low, slim arms, two seats under 1.7 m wide and three over, scatter cushions.     |
| `sofa`    | `corner`          | An L: the run along minus z, the return along plus x to the front.               |
| `bed`     | `modern`          | Oak base, tall upholstered headboard, duvet turned down, four pillows, a throw.  |
| `counter` | `modern`          | Black handleless base units, recessed plinth, stone worktop at 0.9 m.            |
| `counter` | `island`          | Doors on minus z, oak slats on the seating side, 0.3 m overhang, waterfall ends. |
| `cooker`  | `modern`          | Induction hob flush in the stone, a built-in black glass oven.                   |
| `sink`    | `modern`          | Undermount bowl, tall chrome tap.                                                |
| `fridge`  | `modern`          | Tall, built in, black, with the `door` node.                                     |
| `basin`   | `modern`          | Floating oak vanity, stone basin, wall tap.                                      |
| `toilet`  | `modern`          | Wall-hung on a concealed cistern.                                                |
| `shower`  | `modern` / `bath` | A walk-in with one glass screen and a rain head, or a stone-panelled bath.       |

Plus a new kind, `towel-rail` (wall-hung, chrome, a towel over it).

## Material swap: a home in its own colours

Every builder paints in one house palette. `Scenery` draws every part, walls and slab
included, in `swap[part.colour] ?? part.colour`. The swap for an interior comes from
`interiorSwap(interior.id, interior.style)` in `apps/client/src/scene/props/swap.ts`:

1. Its style's own swap (`styleSwap` in `interior/styles.ts`): window frames
   (`KIT_COLOURS.frame`), curtains (`KIT_COLOURS.curtain`) and metal (`KIT_COLOURS.metal`)
   take the style's `frame`, `curtain` and `metal`.
2. Then the interior's own swap, which wins. `OWN_SWAPS` in `swap.ts` is where Lane 26's
   `materialSwap(interiorId)` drops in: replace the body of `ownSwap` with it.

Key a swap on the colours the builders use: `KIT_COLOURS`, `PALETTE` and `PROPS` in
`packages/content`. A swap of `PROPS.fabric` re-covers every sofa in that home and no other.

Wall-hung kinds (`glazing`, `air-con`, pictures, clocks…) disappear with a wall when the
camera cuts it.

## Colliders

Every floor-standing furniture kind is solid by rule (`packages/content/src/apartment/footprint.ts`),
whatever its entry says. The sim's obstacle grid uses that rule. The one exception is a
piece standing on somebody's interaction point: a chair under a desk, a stool on a balcony.
Give a solid piece `solid: true` anyway; the rule is the backstop. A new furniture kind that
stands on the floor goes in `FLOOR_FURNITURE`.

## Comfort (`interior/comfort.ts`, `packages/sim/src/world/comfort.ts`)

- A room is warm in the afternoon and cool before dawn (`COMFORT.heatByHour`), with a warm
  or cool lean from the room's `warmth`.
- A powered `ceiling-fan`, `desk-fan` or `air-con` in the room takes heat away.
- A stuffy or hot room drains energy and sanity a little faster. Roommates (the AI) feel it
  today.
- Use `comfortAt(interior, x, z, minuteOfDay)` to ask the sim.

## Bed anchors

Lane 3 owns lying down. Leave every `restAt` on a bed exactly as Lane 3 sets it.

## Checklist for a new kit interior

1. `style` set; every room-to-room wall a `partition` with a doorway; the shell `exterior`.
2. At least one `glazing` on a north or west outside wall of each room that has one. Those are
   the walls the camera keeps.
3. A `ceiling-light` per room. A fan or AC where it is warm. `curtains` at the big windows.
   TVs are on unless `powered: false`.
4. Run the reachability tests (`packages/sim`) and `tests/e2e/no-void.spec.ts`. Shoot at the
   four sizes.
