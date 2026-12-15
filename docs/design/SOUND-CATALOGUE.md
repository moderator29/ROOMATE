# The sound catalogue

**Lane 29, 14 December 2026, late night.** Every sound in ROOMATE: the
moment it plays, where, how loud, how often, and its licence. Lane 16 owns
the engine and the mix (`docs/design/SOUND.md`); this lane owns the list,
the files and the places they play from.

> "more new sounds in the current looks so new sounds vibes or instead add
> more sounds and where and when to use it okay ?" (the founder, 14 December)

> "Night ambience per district is explicitly asked for. Each district gets a
> distinct night bed, not the day bed played quieter." (ruling, 14 December)

**The data form** is `packages/content/src/sound/`:

- `catalogue.ts`: `SOUND_CATALOGUE`, one entry per shipped sound (kind, bus,
  when, where, how often, source, and `reward` for money);
- `sources.ts`: `SOUND_SOURCES`, each library or Freesound page with its
  licence and the URL it was read on;
- `placement.ts`: the tuning the hooks read (footsteps by surface and
  footwear, crossing cues, appliances, wind, night beds, the square).

The tables below add the sounds that are **planned** (not yet sourced),
so the list is complete. A planned sound becomes live by getting a file
through `tools/audio/import-library.ts`, an `ASSETS.csv` row and a catalogue
entry; the tests fail until all three agree.

---

## 1. The rules

1. **Controls make no sound.** A button, tab, sheet, slider, joystick, map,
   camera move or skip tap is silent and answers with a haptic. Every
   sound here is a thing that happened in the world. There is no `ui` bus
   in the catalogue's type. Tested in `apps/client/src/audio/rules.test.ts`.
2. **Money sounds only after the real transaction.** `coin`, `coinsPour`,
   `till` and `notes` (and the moments that speak with them) play on the
   success path of the wallet, till or server event, never on the tap that
   asked. Every call site is a reviewed site with its guard checked in
   `rules.test.ts`. A refusal is a buzz, never a coin.
3. **Barefoot by default.** Footsteps are pads unless the wardrobe says
   shoes (`FOOTSTEP_SOUND.barefoot` / `.shoes`).
4. **Every district has its own night.** A night bed is a different
   recording from the day bed, handed over across dusk (`NIGHT_BED`); the
   day bed keeps a floor of itself so far traffic never stops dead.
5. **No words, no brands.** Crowds are murmur; announcements are a chime
   plus a subtitle chip (D-S4). No jingle, no recognisable song, no sound
   from a game, film or advert.
6. **Licence read on the file's own page.** CC0 first, CC-BY credited in
   `CREDITS.md`. `import-library.ts` refuses a Freesound page that does not
   carry the CC0 deed and only that deed.

**Loudness by kind** (`LOUDNESS_TARGET`, from SOUND.md §4): beds −28 LUFS,
spot loops −24, one-shots, scatters, footsteps and accents −20, music −18.
Until Lane 16's intake re-normalises the set, every new file is
peak-normalised to −3.5 dBFS like the recorded foley, and its level in
`AUDIO_LEVELS` sits beside old sounds of the same kind.

**Columns.** _Level_ is `AUDIO_LEVELS` (0–1, before the bus sliders).
_Often_ is a loop, per event, or the scatter gap. _Status_: **Live** (file,
catalogue entry and the place that plays it all exist), **Wired-ready**
(file and hook exist, the place does not have the object yet), **Planned**.

---

## 2. District beds, day and night

Each district is a day bed, a distinct night bed, a weather layer and
scattered life. Phases follow the sim clock: dawn 05–08, day 08–17,
evening 17–21, night 21–01, late 01–05. The night bed rises 20:00–22:30
and falls 04:00–06:30 (`NIGHT_BED`). Each district is a zone in Lane 16's engine (`SOUND_ZONES`), and its night is a bed with `phase: 'night'`; the day bed has `phase: 'day'` and hands over. `zoneOf` maps a district's place id to its zone, so a district plays its own night the day Lane 2 opens it. A test fails if two districts share a recording.

| District                           | Day bed                                                                      | Night bed (distinct)                                                                   | Level       | Status                                                                 | Source, licence                                              |
| ---------------------------------- | ---------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- | ----------- | ---------------------------------------------------------------------- | ------------------------------------------------------------ |
| **Market Row**                     | `toneStreet` (traffic, a European city day), `toneMarket` while stalls trade | `toneRowNight`: city night air, far traffic wash, lamp hum                             | 0.34 / 0.32 | **Live** (night bed new)                                               | Oculus CC BY 4.0; night: Freesound 427841 by leonelmail, CC0 |
| **Fairlight Square**               | `toneGarden`: wind in the trees, birds                                       | `toneSquareNight`: crickets and night insects over grass                               | 0.42 / 0.30 | **Live**                                                               | Oculus CC BY 4.0                                             |
| Pedestrian retail street           | Big-space murmur, footsteps on stone, café cups                              | Shutters down, one kiosk fridge hum, a street sweeper                                  | 0.3         | Planned                                                                | Freesound CC0 (pedestrian street, sweeper)                   |
| Tower Quay                         | Traffic between glass, river wash, gusts at corners                          | `toneTowerQuayNight`: city hum over the river                                          | 0.30        | **Night sourced**, wired by district id                                | Freesound 385104, softwalls, CC0                             |
| Lampside (nightlife)               | Pigeons, a sweeper, bottles into a crate                                     | `toneLampsideNight`: streets still out, voices far off; club bass from Lane 13 over it | 0.32        | **Night sourced**, wired by district id                                | Freesound 270881, vonfleisch, CC0                            |
| Larkhill (residential)             | Birds, a lawnmower, a garage door                                            | `toneLarkhillNight`: suburban crickets, a far car                                      | 0.30        | **Night sourced**, wired by district id                                | Freesound 162317, robmerkle, CC0                             |
| The Old Lanes                      | Birds, a radio through a window, a bicycle bell                              | `toneOldLanesNight`: a narrow alley, close walls                                       | 0.34        | **Night sourced**, wired by district id                                | Freesound 584048, Eigeus, CC0                                |
| Hillcrest / villa estate           | Wind in hedges, sprinklers, a pool pump                                      | `toneHillcrestNight`: crickets, dogs, the city far below                               | 0.30        | **Night sourced**, wired by district id                                | Freesound 482687, SukritSen, CC0                             |
| Waterfront (Saltmere, pier, beach) | `toneWaves`, `toneLapping`, `gulls` by day, a light street                   | The water itself, lapping; no gulls                                                    | 0.4 / 0.55  | **Wired-ready**: zone `waterfront`, plays when its district is entered | Oculus CC BY 4.0; gulls Freesound 166703 Snapper4298 CC0     |
| Airport district                   | `toneRunway`: jets spooling on the apron, the runway far off                 | The same apron, thinner (crowd drive)                                                  | 0.3         | **Wired-ready**: zone `airport-edge`                                   | Freesound 251977 clif_creates CC0                            |
| The Green and the woods            | Bird bed by hour, ducks, courts                                              | `toneGreenNight`: crickets in the park, an owl, the skyline far off                    | 0.32        | **Night sourced**, wired by district id                                | Freesound 451946, kyles, CC0                                 |
| Whitepine (snow)                   | Quiet wind, shovel scrape                                                    | Near silence, snow creak, a far dog                                                    | 0.26        | Planned                                                                | Freesound CC0                                                |
| Ring Road                          | `toneRingRoad`: traffic as the bed                                           | The same traffic, thinned by the crowd curve                                           | 0.32        | **Wired-ready**: zone `ring-road`                                      | Freesound 871591 brunoboselli CC0                            |

The air conditioners on Market Row's facades hum under the street on dry
afternoons, 11:00–20:00 (`acHum` bed in the Row's zones, 0.35,
market 0.3). **Live.**

---

## 3. Venue and interior beds

| Place                                  | Bed                                                                      | Spot sounds                                                                            | Level     | Status                          | Source                         |
| -------------------------------------- | ------------------------------------------------------------------------ | -------------------------------------------------------------------------------------- | --------- | ------------------------------- | ------------------------------ |
| Flat 3B                                | `toneRoom`, `toneKitchen`, `toneBathroom`, `toneBalcony` blended by room | `fridgeHum`, `kettle`, `waterRun`, `tv`; pipes, next door, crickets and rain on glass  | 0.22–0.34 | Live                            | Oculus CC BY, Constructive CC0 |
| The Mend                               | `toneWard`                                                               | `monitorBeep`, `callChime`; the vending machine's hum (`fanLoop` at 0.55, by distance) | 0.16–0.3  | Live (vending hum new)          | ROOMATE original; Oculus       |
| Venues (The Long Night, grocer)        | `toneVenue`, `toneVenueMusic`                                            | Glasses, laughter, clatter, till                                                       | 0.3       | Live                            | Oculus, Constructive           |
| Number 14 stairwell                    | Building hum (`tonePipes` until its own)                                 | Lift doors and bell, steps on tile                                                     | 0.26–0.3  | Live (crossings) / bed planned  | Oculus, ROOMATE original       |
| Supermarket, café, fast food, clothing | `SOUND.md` §6 table                                                      | Fryer, espresso, checkout beeps, hangers                                               | —         | Planned (with Lane 11)          | Freesound CC0                  |
| Club (Lane 13)                         | Its own stems from its speakers                                          | Crowd cheer on the drop, bar                                                           | —         | Planned                         | ROOMATE original stems         |
| Hotel, resort, clubhouse (Lane 27)     | Lobby murmur, pool water and echo                                        | Desk bell, card lock, lift, splashes                                                   | —         | Planned                         | Freesound CC0, Oculus `WATR*`  |
| Homes by tier (Lane 26)                | Room tone by size                                                        | Fans, AC, TV, kettle, pool pump                                                        | —         | Wired-ready (`APPLIANCE_SOUND`) | Oculus                         |
| Rail and bus (Lane 14)                 | Concourse murmur                                                         | Train doors (Oculus `TRNDoor`), passby, PA chime + subtitle                            | —         | Planned                         | Oculus, ROOMATE chime          |

---

### Brand venues by category

Every category in the brand bible (`packages/content/src/brands/`) has a
bed in `BRAND_CATEGORY_BED` (`placement.ts`): the shipped beds it layers
today, and the signature sound to source so the category has its own
identity. Exhaustive by type: a new category fails the build until it has
a bed.

| Category                                                       | Bed today                                     | Signature to source (CC0)                                                        |
| -------------------------------------------------------------- | --------------------------------------------- | -------------------------------------------------------------------------------- |
| Fried chicken, burgers, pizza, noodles, grill house, late food | `toneVenue` + `toneMarket` murmur             | Fryer and baskets; grill hiss; oven roar; wok and burner; charcoal; extractor    |
| Coffee, bakery                                                 | `toneVenue` (+ murmur)                        | Espresso grind, tamp, steam; oven door, trays, paper bags                        |
| Ice cream, bubble tea, juice bar                               | `toneVenue` + `fridgeHum`                     | Scoop on tub; shaker and sealer; blender bursts                                  |
| Food court, fine dining                                        | Big murmur; hushed room with soft music       | Trays at each counter; cutlery on china, a cork                                  |
| Supermarket, convenience                                       | `fridgeHum` + room                            | Checkout beeps, trolley wheels, door sensor chime, announcement chime + subtitle |
| Pharmacy, bank                                                 | `acHum` + room                                | Ticket call chime, paper bags; counting machine                                  |
| Electronics, sportswear, fashion, beauty, shoes, barber        | Room + `toneVenueMusic` (original shop music) | Hangers, curtains, shoe boxes, clippers, sprays                                  |
| Home furniture, hardware                                       | Big quiet hall; `works`                       | Key cutting, paint shaker, flat-pack boxes                                       |
| Bookshop, florist, secondhand                                  | `toneRoom` + clock, drip or creak             | Page turns, water spray, paper wrap, door bell                                   |
| Laundromat                                                     | `acHum` + room                                | Drums turning, spin cycle, coin slot                                             |
| Market, kiosk                                                  | `toneMarket`, `toneStreet`                    | Stall walla, crates, a hatch                                                     |
| Cinema, arcade                                                 | Foyer murmur                                  | Popcorn machine, film muffled; our own cabinet bleeps                            |
| Club, bar, lounge, live music                                  | `toneVenueMusic` + room                       | Lane 13's stems; glasses, taps, ice; a band (original)                           |
| Gym                                                            | Music + `acHum`                               | Weights set down, treadmills                                                     |
| Fuel, car dealer, hotel                                        | Street + kiosk fridge; showroom AC; lobby     | Pump click and flow; car door, keys; desk bell, card locks                       |

## 4. Weather

| Sound                                              | When                                                  | Where                    | Level     | Often          | Status                                          | Source                                 |
| -------------------------------------------------- | ----------------------------------------------------- | ------------------------ | --------- | -------------- | ----------------------------------------------- | -------------------------------------- |
| `toneRain`                                         | Overcast (0.12) and rain (0.8), a fifth less at night | Outdoors                 | 0.34      | loop           | Live                                            | Oculus CC BY                           |
| `toneRainGlass`                                    | Rain                                                  | Flat                     | 0.34      | loop           | Live                                            | Oculus                                 |
| `windLight`                                        | Bright 0.12, overcast 0.6, rain 0.25; ×0.7 at night   | Outdoors                 | 0.3       | loop           | **Live, new**                                   | Freesound 697217, dhallcomposer, CC0   |
| `windStrong`                                       | Overcast 0.1, rain 0.6; ×0.7 at night                 | Outdoors                 | 0.42      | loop           | **Live, new**                                   | Freesound 459981, florianreichelt, CC0 |
| `windGust`                                         | Any weather                                           | Outdoors                 | 0.34      | every 30–100 s | Live                                            | Constructive CC0                       |
| `thunder`                                          | Rain                                                  | Street, market           | 0.5       | every 70–220 s | **Live, new**                                   | Freesound 244053, lennyboy, CC0        |
| `thunderIndoor`                                    | Rain (low-passed at 420 Hz)                           | Flat                     | 0.4       | every 80–240 s | **Live, new**                                   | same file, filtered                    |
| `toneDrips`: drips from awnings, gutters and trees | Wet weather                                           | Outdoors, every district | 0.36 ×0.6 | loop while wet | **Live**                                        | Freesound 628404 xkeril CC0            |
| Rain on awnings, snow muffle, fog horn             | Cover volumes, snow and fog states                    | Outdoors                 | —         | —              | Blocked on Lane 2 (`WeatherNow`, cover volumes) | —                                      |

---

## 5. Footsteps by surface

Wired to Lane 6's feet model: `useFeet` reads `feetOf(own art, worn feet item)` live, so putting on shoes changes the next step. Five kinds: bare (pads), socks (the pad, duller), slippers (a soft scuff), sandals (a pad with a slap), shoes (the shoe recordings).

Cadence comes from speed (`AUDIO_MIX.walkCadence` 1.9/s, `runCadence`
2.9/s); the off foot is a shade quieter and lower; three takes each, never
the same twice in a row, plus pitch spread. A barefoot run is the same pad
landing harder (`BAREFOOT_RUN`: ×1.25 gain, ×1.05 rate).

| Surface                  | Where                                | Barefoot (default)                                           | Shoes                                 | Level | Status                                                 | Source                             |
| ------------------------ | ------------------------------------ | ------------------------------------------------------------ | ------------------------------------- | ----- | ------------------------------------------------------ | ---------------------------------- |
| board                    | Flat living rooms, landings          | `padBoard`                                                   | `stepWalk` / `stepRun`                | 0.15  | **Live, new**                                          | Freesound 205835, Yuval, CC0       |
| rug                      | Rugs                                 | `padRug` (boards, low-passed 900 Hz)                         | `stepRugWalk` / `Run`                 | 0.13  | **Live, new**                                          | same                               |
| tile                     | Kitchen, bathroom, stairwell         | `padTile`                                                    | `stepTileWalk` / `Run`                | 0.15  | **Live, new**                                          | Freesound 338106, SpliceSound, CC0 |
| stone                    | Pavements, the square's paths        | `padStone`                                                   | `stepTileWalk` / `Run`                | 0.16  | **Live, new**                                          | Freesound 596538, tothrec2, CC0    |
| tarmac                   | Roads                                | `padStone` ×0.9 rate, ×0.85 gain                             | `stepWalk` / `Run`                    | 0.16  | **Live, new**                                          | same                               |
| grass                    | The square's lawns, past the streets | `padGrass`                                                   | `stepRugWalk` / `Run`                 | 0.2   | **Live, new**                                          | Freesound 720441, bruno.auzet, CC0 |
| wet                      | Paving and tarmac in the rain        | `padTile` (the wet-tile recording) for bare feet (`WET_PAD`) | the shoe steps                        | 0.15  | **Live**                                               | Freesound 338106 SpliceSound CC0   |
| metal, snow, sand, water | Stairs, Whitepine, beach, pool edge  | Next (Lane 29)                                               | Oculus `FEETHmn_ShoeMetal*`, `*Snow*` | —     | Blocked: no such ground in the world yet (Lane 2 / 21) | Oculus, Freesound CC0              |

Other people's feet a street away are a scatter (`stepTileWalk`, street,
every 8–22 s). Crowds get footsteps from density (section 11).

---

## 6. Doors and crossings

A crossing plays the world's own sounds at its start and at the reveal
(`CROSSING_CUES`, per portal in `CROSSING_CUES_BY_PORTAL`). This replaced
the fridge on every door, the hour chime in the lift and one running step
on the stairs.

| Crossing                                                                                  | Sounds, in order                                                                    | Level             | Status                           | Source                                               |
| ----------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- | ----------------- | -------------------------------- | ---------------------------------------------------- |
| Any wooden door                                                                           | `frontDoorKnob`, `doorOpen` (+0.12 s), `doorClose` at the reveal                    | 0.34 / 0.3 / 0.32 | **Live**                         | Oculus                                               |
| Into Flat 3B (`third-home`)                                                               | `doorUnlock`, `doorOpen` (+0.35 s), `doorClose`                                     | 0.34              | **Live**                         | Oculus                                               |
| Number 14's street door                                                                   | knob, open, close ×1.15 (a heavy door)                                              | —                 | **Live**                         | Oculus                                               |
| The grocer                                                                                | `glassDoorOpen`, `shopBell` (+0.15 s), `glassDoorClose`                             | 0.3 / 0.45        | **Live**                         | Oculus; Wyzowl CC0                                   |
| The Mend                                                                                  | `glassDoorOpen`, `glassDoorClose`                                                   | 0.3               | **Live**                         | Oculus                                               |
| A flight of stairs                                                                        | `padTile` every 0.36 s until the reveal                                             | 0.15 ×0.8         | **Live**                         | Freesound 338106                                     |
| The lift                                                                                  | `liftDoorClose`; at the reveal `liftDing`, `liftDoorOpen` (+0.3 s)                  | 0.26 / 0.28       | **Live**                         | Oculus; ROOMATE original (Lane 16, `make-sounds.ts`) |
| Garage, shop shutters                                                                     | `garageDoor`                                                                        | 0.28              | Wired-ready (Lane 10/11 garages) | Oculus                                               |
| Flat objects (fridge, drawers, wardrobe, sliding door, front-door latch, knock, doorbell) | Played when the object really moves (`PropAnimator`, `useGameSounds`, `VerbSounds`) | 0.26–0.4          | Live                             | Oculus, Wyzowl                                       |
| Car doors, a cab boarded or left                                                          | `carDoor`                                                                           | 0.35              | Live                             | Oculus                                               |

---

## 7. Appliances

Each zone's emitters include its room's appliances (`applianceEmitters` in `soundscape/zones.ts`): any kind in `APPLIANCE_SOUND`
hums, full within `near` metres, gone at `reach`. It runs in every interior
`FlatGame` draws, so a fan placed by Lane 7 or Lane 26 is heard with no
further wiring.

| Sound                                        | Object                                         | When                                   | Level    | Status                                     | Source               |
| -------------------------------------------- | ---------------------------------------------- | -------------------------------------- | -------- | ------------------------------------------ | -------------------- |
| `fanLoop`                                    | `desk-fan` (near 1.2 m, reach 6 m)             | Always while it stands there           | 0.16     | Wired-ready (no fan placed yet)            | Oculus               |
| `fanLoop` ×0.55                              | `vending-machine` (0.8 m, 5 m)                 | Always                                 | 0.16     | **Live** (the Mend)                        | Oculus               |
| `fanOn` / `fanOff`                           | A fan switched by a player                     | On the switch's world event            | 0.26     | Wired-ready (needs a device state, Lane 7) | Oculus               |
| `acHum`                                      | AC units; Market Row facades on dry afternoons | 11:00–20:00 outdoors; while on indoors | 0.16     | **Live** outdoors                          | Oculus               |
| `acOn` / `acOff`                             | An AC switched                                 | On the world event                     | 0.24     | Wired-ready                                | Oculus               |
| `fridgeHum`                                  | The fridge                                     | Always, by the kitchen's weight        | 0.22     | Live                                       | Oculus               |
| `kettle`, `waterRun`, `tv`                   | Kettle, tap or shower, TV                      | While the verb runs                    | 0.26–0.3 | Live                                       | Oculus, Constructive |
| Washer drum, microwave, extractor, pool pump | Lane 26 homes                                  | While on                               | —        | Planned                                    | Freesound CC0        |

---

## 8. Vehicles (with Lane 12 and Lane 19)

| Sound                                                                                                                             | When                                                                                                                                                               | Level class   | Status                                                                                    | Source                                                                                                                                                                                                         |
| --------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------- | ----------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `carPass`                                                                                                                         | A car passes (scatter today; per-car emitter with Lane 16's engine)                                                                                                | large         | Live (scatter)                                                                            | Oculus                                                                                                                                                                                                         |
| `carDoor`                                                                                                                         | A car door, a cab                                                                                                                                                  | medium        | Live                                                                                      | Oculus                                                                                                                                                                                                         |
| `tramPass`                                                                                                                        | A tram passes                                                                                                                                                      | large         | Live (scatter)                                                                            | Oculus                                                                                                                                                                                                         |
| `carIdle`/`carDrive`/`carPullAway`/`carPass`; `bikeIdle`/`bikeDrive`/`bikePullAway`/`bikePass`; `busIdle`/`busPullAway`/`busPass` | Idle at a standstill, the drive loop rising and pitching with speed, the pull-away on setting off, the pass-by from the pavement (`ENGINE_SETS`, `ENGINE_OF_KIND`) | large         | **Live** on the car the player drives (`EngineTone`); ready for Lane 12 / Lane 30 traffic | Oculus engine loops (CC BY 4.0); Freesound CC0: 175836 amthomas101, 119455 lmbubec, 724078 brucehep, 420464 TheNashvilleJason, 484486 JPBILLINGSLEYJR, 540398 bikesnbassboi, 263111 lauramellis, 110130 Ryding |
| `carDoorOpen`, `carStart`, `carStop`                                                                                              | Getting into and out of a car or bus (`EngineTone`)                                                                                                                | medium        | **Live**                                                                                  | Oculus CC BY 4.0                                                                                                                                                                                               |
| Horn (one per maker, original), indicator tick, reversing beep                                                                    | Lane 12 events                                                                                                                                                     | medium / tiny | Planned                                                                                   | ROOMATE original synthesis                                                                                                                                                                                     |
| Wet tyres hiss                                                                                                                    | Wet roads                                                                                                                                                          | large         | Planned                                                                                   | Freesound CC0                                                                                                                                                                                                  |
| Bus kneel, doors, stop bell; train doors and passby                                                                               | Lane 14                                                                                                                                                            | large         | Planned                                                                                   | Oculus `TRNDoor`, `TRNElec`, `TRNSbwy`                                                                                                                                                                         |
| Siren (far, once an hour at night)                                                                                                | Night                                                                                                                                                              | huge          | Planned                                                                                   | Freesound CC0, never a real country's pattern                                                                                                                                                                  |

---

## 9. The phone

| Sound                                        | When                             | Level | Often                                         | Status         | Source                                |
| -------------------------------------------- | -------------------------------- | ----- | --------------------------------------------- | -------------- | ------------------------------------- |
| `phoneRing`                                  | A call arrives in the game world | 0.4   | per call                                      | Live           | Wyzowl CC0                            |
| `phoneBuzz`                                  | A message arrives                | 0.4   | per message, folded when several land at once | Live           | Wyzowl CC0                            |
| Opening the phone, switching apps, scrolling | Never: controls                  | —     | —                                             | Silent by rule | —                                     |
| A photo taken in the camera app              | The shutter in the world         | 0.3   | per photo                                     | Planned        | ROOMATE original (no maker's shutter) |

---

## 10. Story beats

Story mode keeps the world's bed and lays its own layers over it
(`STORY-SOUND.md`). One short cue per district (D-S2).

| Sound                                                                                                           | When                                                                                              | Level           | Often                        | Status   | Source                                                                                                 |
| --------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- | --------------- | ---------------------------- | -------- | ------------------------------------------------------------------------------------------------------ |
| `storyBeat`                                                                                                     | A beat changes                                                                                    | 0.3             | 4–5 a journey                | Live     | ROOMATE original                                                                                       |
| `storyNext`                                                                                                     | A line advances by itself (the skip tap is silent)                                                | 0.26            | per line                     | Live     | ROOMATE original                                                                                       |
| `storyArrive`                                                                                                   | A journey arrives                                                                                 | 0.5             | once a journey               | Live     | ROOMATE original                                                                                       |
| `storyCue*`, one per district (Market Row, Larkhill, the Old Lanes, Hillcrest, Tower Quay, Lampside, The Green) | A story journey plays, from its first beat to arrival, over the city (`useStoryCue`, `STORY_CUE`) | 0.42, music bus | loop while the journey plays | **Live** | ROOMATE original, written in `tools/audio/make-cues.ts`, played on Meta's CC0 piano and guitar samples |
| `dayGood` / `daySoft`                                                                                           | The day is graded at midnight                                                                     | 0.55 / 0.5      | once a day                   | Live     | Wyzowl CC0                                                                                             |

---

## 11. Rewards (only after the real transaction)

| Sound       | Success path that plays it                                                                                                                                  | Level | Status        |
| ----------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- | ----- | ------------- |
| `coin`      | Shop buy `done.ok`; live shop and sale answered non-null; coin sent `result.ok`; sold from inventory `done.ok`; the balance pill rising on a server balance | 0.55  | Live, guarded |
| `coinsPour` | A server `gift` event                                                                                                                                       | 0.55  | Live, guarded |
| `till`      | Mend bill `paidMinor > 0`; story spend `spent.ok`; venue buy `done.ok`; a round bought `done.ok`                                                            | 0.6   | Live, guarded |
| `notes`     | The pay slip of a finished shift                                                                                                                            | 0.5   | Live, guarded |
| `keys`      | A vehicle bought or sold `done.ok`                                                                                                                          | 0.3   | Live, guarded |
| `goal`      | A quest goal completes on the server                                                                                                                        | 0.6   | Live          |

The Settings volume preview used the coin until 14 December; it now uses
a knock, so a money sound never plays when no money moved.

---

## 12. Crowds by density

Walla is three tiers, each its own recording, outdoors and indoors
(zone beds with `drive: 'walla-sparse' | 'walla-busy' | 'walla-packed'`). Each tier rises, peaks and falls on the crowd share
(`WALLA_TIERS`), so a filling street cross-fades from a few voices to a
murmur to a crowd. The share is the one the crowd on screen is drawn from
(`CROWD_DENSITY_BY_HOUR` times the weather's density); when Lane 17 knows
its real head count it hands it to the engine (`setWeatherAudio`'s `crowd`)
and the walla follows that. A room holds three quarters of the street's share
(`WALLA_INDOOR_SHARE`). Sparse recordings are low-passed (1.0–1.4 kHz) and
busy ones at 2.5–3 kHz, so no word can be made out; a human listen is
still owed before launch. Placed as beds in the engine's zones. **Live** on Market Row,
The Long Night, the grocer, the corner shop and the market hall
(the `venue` zone), and in every district zone.

| Tier (share)                     | Outdoors                                           | Indoors                       | Level       | Source, licence                                      |
| -------------------------------- | -------------------------------------------------- | ----------------------------- | ----------- | ---------------------------------------------------- |
| Sparse (0.03–0.45, full at 0.18) | `wallaOutSparse`: a few voices passing             | `wallaInSparse`: a quiet café | 0.22        | Freesound 703644 hobonski; 46310 moxobna; CC0        |
| Busy (0.25–0.85, full at 0.5)    | `wallaOutBusy`: a street murmur                    | `wallaInBusy`: a busy room    | 0.26 / 0.24 | Freesound 634880 brunoboselli; 465699 Breviceps; CC0 |
| Packed (0.62+, full at 0.88)     | `wallaOutPacked`: a festival crowd                 | `wallaInPacked`: a full hall  | 0.28 / 0.26 | Freesound 405308 kyles; 451733 florianreichelt; CC0  |
| Queue at a club door             | Queue murmur, a bouncer's radio crackle (no words) | —                             | —           | Planned (Lane 13)                                    |

## 13. Where the files come from

`tools/audio/import-library.ts` builds every Lane 29 file in one command
from its source and prints the `ASSETS.csv` rows. Freesound pages are read
for their licence on every run; a page without the CC0 deed stops the run.
Footsteps are cut out of real walks by an onset detector that keeps the
takes from the middle of the loudness range. Beds are cross-faded into
seamless loops. Mono, 32 kHz; one-shots 48 kbps, loops 32 kbps.

**Second set, 14 December:** six district nights and six walla beds, 12 files, 848 KB, all streamed with their zone, none in the first-street pack.

**First set, 14 December:** 37 files, 842 KB in all. Barefoot pads (15
files, 36 KB) and door hardware (about 100 KB) belong in the first-street
pack; the beds, wind and thunder (about 700 KB) stream with their zone
under Lane 16's pack loader. Lane 23's first-load test owns the budget.

**Hosts.** Freesound and its CDN and GitHub (the Oculus mirror) were
reachable. kenney.nl, sonniss.com and pixabay.com returned 403 through the
proxy on 14 December, so nothing came from them yet.
