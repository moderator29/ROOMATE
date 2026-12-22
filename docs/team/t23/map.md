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

## The flatmates' week

The errands and the words are `packages/content/src/outings/errands.ts`; the rule that makes a day of them is `packages/sim/src/outings`; `state/outings.ts` is the one place the flat, the street, the shops and the map ask where somebody is.

**The walks are data** (`outings/paths.ts`): the walking guide's own answer from the front door of the building he lives in to each place. The guide costs a phone more than a second to ask, so it is asked once, here. When the street changes, or the flat moves to another building, `matePath.test.ts` fails. Make them anew with

```
OUTING_PATHS=write npx vitest run apps/client/src/world/mates/matePath.test.ts
npx tsc --build packages/content packages/sim
```

then run `packages/sim/src/outings` again: a longer walk moves the clock times, and Tuesday and Saturday are held to the minute. Put them right with `stay` in `errands.ts`, never by hand in the paths.

**Nobody goes out on moving day** (`OUTINGS.from`), whatever hour it begins at: the first scene ends with the player's own errand to The Late Shelf.

## The test only a phone can do

The machine this is built on has no graphics chip, so the browser paints the map with the processor and stops for up to 0.3 s (slowed four times) each time a new picture goes up. A phone paints it on its chip. Nobody has measured one yet. On a mid-range Android phone and on an iPhone, held upright, about five minutes:

1. **Open the map in the evening** (the clock on it between 18:30 and 23:00). The cloud should part without a stutter and the city rise once.
2. **Leave it alone for 40 seconds.** Snow, trains and the harbour light must never catch. The clock ticks a minute every second and a half and the light moves every fifteen seconds: watch the snow at those moments.
3. **Drag slowly right across the city, then flick it.** Look for a hitch as fresh ground arrives, and for bare ground at the edge.
4. **Pinch in to a street and out again, three times.** It may be soft for a moment while the fingers are down. It must be sharp again within about a second of letting go.
5. **Press the arrow key at the lower right**, then the tail beside it. The flight in and out must be even.
6. **Do 2 to 4 again with the battery saver on.**

Write down the phone, which step, and what caught: a freeze (everything stops), a skip (it jumps) or bare ground. A freeze at step 2 means the light step needs painting in tiles. Bare ground at step 3 means the picture needs more room round it. Nothing at all means it is done.

## Data that disagrees with itself (for the owners)

- Glasswharf, Harbour station and part of The Waterfront stand on the river's course. The map puts them on wharf decks.
- Ferry lines cross dry land between piers, so ferries are not drawn yet.
- The runway in the airport's data is 3 km long and would run under Tower Quay; the map shows the stretch beside the terminal.

## Requests

- **Rail owner:** the ferry lines' paths should follow the river, then the boats can be drawn.
- **Nav:** once `packages/sim/src/guide` is on the base, the walk test here should ask it too.
- **HUD:** the phone still reads `--m-accent-*`; the map's own pin colours are `--map-pin-*` now.
