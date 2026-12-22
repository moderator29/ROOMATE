# Lane `map`: the city map (t23, 22 December 2026)

## Plan

- [x] Merge `origin/d22-districts` (Tower Quay and the district kit)
- [x] The city as drawing data, from the world's own tables, with a test that it does not lie
- [x] Painter: districts, water, roads, rail, buildings, trees, by day and night
- [x] Contract for nav (`map-contract.md`), the pin and the journey call
- [x] First view: the whole city at 390x844 by day, peek sheet at its smallest, in the running app (`docs/screens/t23-map/`)
- [x] Street names (`streetName`)
- [ ] Pan, zoom, inertia, eased limits, keyboard: built; drag, wheel, double click and keys run in a browser. Pinch, two-finger lean and the feel of it: not tried on a phone
- [ ] Built and passing its spec upright, not yet polished: peek, half and full sheet; place card, search, saved, filters, ways with time and fare
- [ ] Live: you, trains, the Loop bus and what is open are in; your car and who is in a place are built, not yet looked at
- [ ] Night, dusk, rain and sleet looked at; the six playing sizes
- [ ] Opening the map, and setting off, each a moment: first versions in, not reviewed frame by frame
- [ ] Street names written on the map

## Decisions

- **Canvas 2D, not a second WebGL context and not SVG.** The game already holds a WebGL context on the phone; a second one risks the browser dropping the first and carries its own buffers. SVG means thousands of live nodes. The map is a parallel (not perspective) view, so a pan is a slide and a zoom is a scale: one painted picture, larger than the screen, moves under the finger and is painted again only when it runs out or goes soft. Labels are page text over the top, so they stay sharp and can be focused. No dependency and no download.
- **Turned 20 degrees and tilted.** Buildings show two sides and a roof, which is what makes them read as buildings.
- **A district that is not built is a pale sketch.** Right size, right place, in its own accent, named "not open yet", never offered. Built districts are drawn from their real plots.
- **Towers sink as you zoom in,** so a skyscraper never hides the street being looked for.

## Data that disagrees with itself (for the owners)

- The river passes south of Tower Quay in `RIVER`, but Tower Quay's own plan has the water on its north edge. The map draws both, joined by a channel past the quay's east end.
- Glasswharf, Harbour station and part of The Waterfront stand on the river's course. The map puts them on wharf decks.
- Ferry lines cross dry land between piers, so ferries are not drawn yet.
- The runway in the airport's data is 3 km long and would run under Tower Quay; the map shows the stretch beside the terminal.

## Requests

- **Rail owner:** the ferry lines' paths should follow the river, then the boats can be drawn.
- **Districts:** say which is right about the water at Tower Quay, north (its own plan) or south (`RIVER`).
- **HUD:** the phone still reads `--m-accent-*`; the map's own pin colours are `--map-pin-*` now.
