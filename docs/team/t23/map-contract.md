# The map contract (lane `map`, 22 December 2026)

What the big map, the mini map and the driving map share, so the city is drawn once. Everything is in `apps/client/src/map/`. Shapes and calls here are kept; the look behind them is still moving.

## The drawing

```ts
import { cityDrawing } from '../map/draw/city.ts';
```

`cityDrawing()` builds the city on its first call and returns the same object after that. Importing the file builds nothing. The shapes are in `draw/types.ts`: `districts`, `areas` (water, parks, squares, wharves), `roads`, `rails`, `stations`, `solids` (buildings), `landmarks`, `trees`. All in city metres: Market Row's middle is the origin, +x east, +z south, heights above the street.

- **`state`** on every shape: `open` (a player can stand there today), `planned` (on the city plan, not built, drawn pale, never offered), `scenery` (woods and fields, no name, nothing to press).
- **`road.drivable`** is true only where the 3D world has that road. The avenues between districts follow the bus lines and are not laid in 3D yet: draw them, never route a car along them.
- There is no separate drawing per level. The painter leaves out what would be too small, by pixels.

## Painting

| Call                                                                                        | Gives                                                                                                                                        |
| ------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| `paintCity(ctx, { view, frame, palette, drawing })` in `draw/paintCity.ts`                  | the whole map: turned, tilted, with walls                                                                                                    |
| `paintFlat(ctx, { box, pxPerMetre, palette, drawing, calm? })` in `draw/paintFlat.ts`       | one box of the city straight down, north up, buildings as footprints. City (x, z) is at `((x - minX) * pxPerMetre, (z - minZ) * pxPerMetre)` |
| `projectorOf(view, frame)`, `toScreen`, `toGround`, `screenHeading` in `draw/projection.ts` | where a city point lands, and the way back                                                                                                   |

**At 96 to 128 px square** (the on-foot mini map) pass `calm: true` to `paintFlat` and show 120 to 200 m across: plain blocks, the places a player can use in their district's colour, no roofs and no rail. Paint it at the size it is shown; a big picture shrunk down goes to mush.

Scale the canvas to its pixel ratio first; both painters work in screen pixels. The view is parallel, so a painted picture can be slid and scaled without painting it again.

## Colour

`paletteAt(lightAt(minuteOfDay, weatherId))` in `draw/colours.ts` gives the hour's colours. The season is the city's own unless a third argument says otherwise, so winter came to every map without a change of call; `palette.snowy` says whether snow lies. Hold on to it; make a new one when the hour or weather moves.

- `palette.tokens`: `route`, `routeCase`, `you`, `car`, `pin`, `label`, `labelHalo`, and the ground (`land`, `road`, `roadMain`, `kerb`, `area.water` ...). The first seven flip between day and night and are never tinted by the weather.
- `palette.lit(hex, shade)`: any other colour, as the hour lights it.
- A district's colour is `district.accent`.

## The river

`RIVER_LINE` (`{ x, z, width }`, about 16 m apart) and `onRiver(x, z, margin)` from `@roomate/content`: one river, north of Tower Quay's front, the same one the map paints.

## Words in the picture

`paintCity` writes station names from the district level in, and never in a picture under 300 px wide, so a car's map stays clean. Pass `unnamed: true` to leave them out. `cityView(frame)` in `cityView.ts` is the opening view.

## Landmarks and mist

`paintCity` stands a landmark in every district and lays mist on the shut ones. Both stay out of a picture under 300 px wide, so a car's map keeps its streets.

## Walks and rides

Ways of kind `longwalk` (the free way home) and `nextdoor` (a short walk in one district where no street is laid: a close, a forecourt, up the inside) have an empty `route` on purpose: show them as journeys, never guide along them.

`walkBetween(from, to)` in `streets.ts`: `basis` is `street` only where one real street joins both ends; anything else is not a walk to offer. `roadLine(from, to)` is the line a ride is drawn along, a picture only.

## Calls

| Call                                                                          | Does                                                                                                                     |
| ----------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| `usePin` in `pins.ts`: `dropOn(placeId)`, `dropAt({ x, z })`, `lift()`, `pin` | the one dropped pin, shared by every map. Charges nothing, moves nobody                                                  |
| `waysTo(record, from, minute, minuteOfDay, balance)` in `ways.ts`             | every way there, with time and fare                                                                                      |
| `startJourney(record, way, at)` in `startJourney.ts`                          | sets off: the fare leaves the purse, `useTravel` runs the trip. False means refused; the reason is `useTravel().refusal` |

## Street names

```ts
import { streetName } from '@roomate/content';
streetName(district, id); // 'Quay Street', or null
```

`district` is the whole address (`mainland/riverside/tower-quay`). `id` is either a `StreetSegment` id (`street-n2`) or the id of any piece of the district's `RoadNetwork` (`<district>-n2-0`, `<district>-out-e2-w`, `quay-street-mid`), so a next-turn strip can pass the segment it is about to join. Names are at most `STREET_NAME_MAX` (16) letters. The table is `STREET_NAMES` in `packages/content/src/city/streetNames.ts`, the only place a street's name is typed. Null for the avenues between districts: they are not laid yet. `road.name` in the drawing is the same name.

## Opening a district

The map follows the district's own `status` in the place tree. While it is `listed`: mist, its words from `CLOSED_DISTRICTS`, its kit drawn as a plan, no street, no journey, and anything outdoors in it off every list. A room that is already built there may still be visited. Set its plot to `open` in `packages/content/src/city/riverside-layout.ts` and all of that turns over with no change to the map: Tower Quay's square and quay walk join the places and the destinations with it. The game still needs the district's own scene to walk in. `quayShut.test.ts` and `towerQuayShut.test.ts` hold Tower Quay to this.

A district built from a kit joins the map with one entry in `draw/kitDistricts.ts`: its kit, its `RoadNetwork`, and its plots through `plotsAsSolids`. Name its streets in `STREET_NAMES`, or `streetNames.test.ts` fails. Its sketch then stops being drawn. Its status comes from the place tree.

A district with no streets draws itself: The Green is `draw/greenPark.ts`, read from the park's own plan and laid from its gate (`greenGate.ts`), because the plan's one point for it is where the roads and the station meet, and the park's own origin is the middle of its lake. A district's card offers "Go here" when a trip ends on its own ground (`isGround` in `entry.ts`).
