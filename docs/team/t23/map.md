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
- [ ] The veil over a closed district, lifting as it opens
- [ ] One tall, funny landmark per district
- [ ] Street names written on the map
- [ ] Pinch, two-finger lean and frame rate on a real phone
- [ ] Look hour: swap to `lightHour` in `lightAt` (`draw/colours.ts`, one line) when it is on the base, then look at the new sunset
- [ ] The Green's paths, once its kit is on this branch

## Which districts can be entered (`entry.ts`, with a test)

- **Out on the street:** Market Row, Tower Quay.
- **Rooms only:** Airport Edge (the terminal), Larkhill (Fern Close homes), and Glasswharf, the thirteenth, beside the plan's twelve.
- **Shut:** the Ring Road, Silk Walk, Lampside, the Old Lanes, the Green, the Waterfront, Hillcrest, Villa Estate.

## Decisions

- **Canvas 2D, not a second WebGL context and not SVG.** The game already holds a WebGL context on the phone; a second one risks the browser dropping the first and carries its own buffers. SVG means thousands of live nodes. The map is a parallel (not perspective) view, so a pan is a slide and a zoom is a scale: one painted picture, larger than the screen, moves under the finger and is painted again only when it runs out or goes soft. Labels are page text over the top, so they stay sharp and can be focused. No dependency and no download.
- **Turned 14 degrees and tilted.** Buildings show two sides and a roof, which is what makes them read as buildings.
- **A district that is not built is a pale sketch.** Right size, right place, in its own accent, named "not open yet", never offered. Built districts are drawn from their real plots.
- **Towers sink as you zoom in,** so a skyscraper never hides the street being looked for.

- **The season is the city's.** Snow lies on what faces up and stands still, swept off the windward slopes; roads are cleared; moving things carry none.
- **Suburb houses are scenery.** No name, no pin, nothing to press.
- **A walk needs a street.** Market Row and Tower Quay are separate places with no pavement between them, so the map offers a ride there and says nothing of walking (`streets.ts`).
- **The sheet and keys use the kit's `useGround('clock-live')`,** in one line of `CityMap.tsx`. Until the clock has first run it reads midnight while the map reads 14:00, so there the sheet is told `day`.

## Data that disagrees with itself (for the owners)

- Glasswharf, Harbour station and part of The Waterfront stand on the river's course. The map puts them on wharf decks.
- Ferry lines cross dry land between piers, so ferries are not drawn yet.
- The runway in the airport's data is 3 km long and would run under Tower Quay; the map shows the stretch beside the terminal.

## Requests

- **Rail owner:** the ferry lines' paths should follow the river, then the boats can be drawn.
- **Travel owner:** with no walk between places, a player in Tower Quay or Glasswharf with less than the fare has no way home on the map. Say what the free way back is.
- **Nav:** once `packages/sim/src/guide` is on the base, the walk test here should ask it too.
- **HUD:** the phone still reads `--m-accent-*`; the map's own pin colours are `--map-pin-*` now.
