# Lane `map`: the city map (t23, 22 December 2026)

## Plan

- [x] Merge `origin/d22-districts` (Tower Quay and the district kit)
- [x] The city as drawing data, from the world's own tables, with a test that it does not lie
- [x] Painter: districts, water, roads, rail, buildings, trees, by day and night
- [x] Contract for nav (`map-contract.md`), the pin and the journey call
- [x] First view: the whole city at 390x844 by day, peek sheet at its smallest, in the running app (`docs/screens/t23-map/`)
- [x] Street names (`streetName`)
- [x] Winter from the game's own season, by day and night (`docs/screens/t23-map/winter-day-night-390x844.jpg`)
- [x] One city: suburbs between the districts, one river, a first picture the city fills (test: 70 percent both ways)
- [x] Opening and setting off, looked at frame by frame (`opening-and-setting-off.jpg`)
- [x] Walks only where a real street joins both ends; rides drawn along the roads
- [x] Station names from the district level in; the six playing sizes looked at by day
- [x] One tall, funny landmark per district, built from solids in the city's own view, sun, shadow and snow (`draw/landmarks/models.ts`)
- [x] A shut district's card shows its landmark (`portrait.ts`)
- [x] Mist over a shut district, parting once when it opens (`draw/veil.ts`, `lifted.ts`)
- [x] What a shut district says: one table, `CLOSED_DISTRICTS` in `packages/content/src/city/closedDistricts.ts`
- [x] The long walk home, free, from anywhere in the city
- [x] Windows go out at bedtime, by the real clock (`awakeAt`, `draw/colours.ts`); chimney smoke; skaters
- [x] The map opens through cloud, which parts when the city is drawn
- [x] Street names written along the roads
- [ ] Pinch, two-finger lean and frame rate on a real phone
- [ ] Look hour: swap to `lightHour` in `lightAt` (`draw/colours.ts`, one line) when it is on the base, then look at the new sunset
- [ ] The Green's paths, once its kit is on this branch

## Which districts can be entered (`entry.ts`, with a test)

- **Out on the street:** Market Row. Tower Quay joins it when its plot opens.
- **When Tower Quay opens** is session E's decision, not the map's. Studio 12A, Tern House and Keyhole Lettings stay open rooms until then, as on the base.
- **Rooms only:** Airport Edge (the terminal), Larkhill (Fern Close homes), and Glasswharf, the thirteenth, beside the plan's twelve.
- **Shut:** the Ring Road, Silk Walk, Lampside, the Old Lanes, the Green, the Waterfront, Hillcrest, Linden Gate.

## Decisions

- **Canvas 2D, not a second WebGL context and not SVG.** The game already holds a WebGL context on the phone; a second one risks the browser dropping the first and carries its own buffers. SVG means thousands of live nodes. The map is a parallel (not perspective) view, so a pan is a slide and a zoom is a scale: one painted picture, larger than the screen, moves under the finger and is painted again only when it runs out or goes soft. Labels are page text over the top, so they stay sharp and can be focused. No dependency and no download.
- **Turned 14 degrees and tilted.** Buildings show two sides and a roof, which is what makes them read as buildings.
- **A district that is not built is a pale sketch.** Right size, right place, in its own accent, named "not open yet", never offered. Built districts are drawn from their real plots.
- **Towers sink as you zoom in,** so a skyscraper never hides the street being looked for.

- **The season is the city's.** Snow lies on what faces up and stands still, swept off the windward slopes; roads are cleared; moving things carry none.
- **Suburb houses are scenery.** No name, no pin, nothing to press.
- **The long walk home** is a journey, not a route: offered only to Flat 3B, last on the list, first when nothing else can be paid for, with no line for nav to follow. From Gull Point the flight home is already free, because the return is paid at the desk.
- **A district is open on the map if any door in it opens.** So Larkhill has no mist.
- **A landmark is built, not drawn.** `build.ts` has the shapes, `models.ts` the thirteen, `paintModel.ts` puts them through the houses' own rules. A flat figure with an outline read as a sticker on a window.
- **A name that would cover a landmark waits for the next zoom;** an open district's name never does.
- **When a district opens,** take its row out of `CLOSED_DISTRICTS` and change its line in `entry.test.ts`; the mist and the news on the map follow.
- **The map is drawn again when something on it changes, not every minute.** The clock key and the "Confirm" key listen to the clock (`ui/clockKeys.tsx`); the rest waits for a door to open (`hoursStep`) or the light to move.
- **Small things on open ground** (`draw/smalls.ts`) are never a door, a sign or a car, so nothing on the map is looked for in the street and not found.
- **A walk needs a street.** Market Row and the other districts have no pavement between them, so the map offers a ride there and says nothing of walking (`streets.ts`).
- **The sheet and keys use the kit's `useGround('clock-live')`,** in one line of `CityMap.tsx`. Until the clock has first run it reads midnight while the map reads 14:00, so there the sheet is told `day`.

## Data that disagrees with itself (for the owners)

- Glasswharf, Harbour station and part of The Waterfront stand on the river's course. The map puts them on wharf decks.
- Ferry lines cross dry land between piers, so ferries are not drawn yet.
- The runway in the airport's data is 3 km long and would run under Tower Quay; the map shows the stretch beside the terminal.

## Requests

- **Rail owner:** the ferry lines' paths should follow the river, then the boats can be drawn.
- **Nav:** once `packages/sim/src/guide` is on the base, the walk test here should ask it too.
- **HUD:** the phone still reads `--m-accent-*`; the map's own pin colours are `--map-pin-*` now.
