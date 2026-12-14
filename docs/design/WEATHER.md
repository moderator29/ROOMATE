# Weather and seasons: a world that changes under your feet

**Lane 7 design, 14 December 2026. Built by Lane 5 (the calendar, the
weather sim, sky, rain, snow, wet and white surfaces, the forecast), Lane 3
(how raccoons react: umbrellas, running for shelter, shivering, winter
clothes), Lane 2 (shelters, awnings, vendors and places that change with the
weather, room comfort in `HOMES.md`), Lane 1 (vehicles in rain and snow),
Lane 4 (the forecast and alerts on the phone).**

> "one big things snow there should be winter period and summer there should
> be areas that much snows around and it snowing there should sometimes in
> games is sudden rain there should be system too that sometimes too sunny
> and it should be flowing and feeling the frotnend and the characters you
> get normal humans feeling" (founder, 14 December)

> "Weather should not be a background image or a random UI label." (the
> directive he sent, §11)

> "A snow effect that does not affect the world is not finished." (the
> directive, §24)

---

## 1. What it is, in one paragraph

The world has a calendar with four seasons and three climates. **Riverside**
is temperate: mild summers, cool wet autumns, grey winters with frost but no
snow, and sudden showers any time. **Saltmere** is warm and coastal: a long
hot dry season, a short wet season of afternoon storms, never snow.
**Whitepine** in the Northlands is cold: a long winter where snow falls and
settles on roofs, roads, trees and raccoons, and a short bright summer. The
weather is simulated per region, hour by hour, from a seed, so every player
in a region sees the same sky. Rain falls, darkens the roads, fills puddles
at the drains, sends people under awnings and umbrellas, closes the ice
cream bike and changes the sound of the street. Heat sends people into the
shade and turns fans and AC on. Snow settles, muffles footsteps, puts coats
on everyone and opens a snowball fight. The phone has a forecast, and a
warning ten sim minutes before a sudden downpour.

---

## 2. What exists and what this adds

- **The clock.** `packages/content/src/clock.ts` (`CLOCK`, 90 real seconds a
  sim hour, four day phases) and `packages/sim/src/clock` step the day.
  There is **no calendar beyond day numbers** today. The calendar is new.
- **A daily weather already exists, and this design grows it rather than
  replacing it.** Checked on 14 December against `claude/audit-2026-12-09`
  and both Lane 5 branches (`lane5-interface`, `lane5-ui`, and their
  worktrees: no weather work started there yet):
  - `packages/content/src/city/crowd.ts`: `WeatherId` (`bright`,
    `overcast`, `rain`), `WeatherDef` (sun and sky scale, tint, crowd
    `density` and `pace`, `lampHoursEarly`, `fogScale`), `WEATHERS` with
    weights, and `FIRST_DAY_WEATHER = 'bright'` (a new player's first street
    is never the worst roll).
  - `packages/sim/src/ai/crowd/weather.ts`: `weatherOnDay(seed, day)`, a
    seeded roll once per day, plus `lampGlow` and `lampsLit`.
  - The client reads it in `world/OutdoorLight.tsx` (`outdoorSky`),
    `audio/cityTone.ts` (`streetGain`, `rainGain`: rain already has a
    sound bed), `world/StreetScene.tsx`, `world/life/CityLife.tsx`,
    `world/transit/TrafficHarness.tsx` and `audio/ambientLife.ts`.

  What changes, in order, so nothing that works breaks:
  1. `WeatherId` widens to the eleven states of section 5. The three that
     exist keep their ids' meaning (`bright` is `clear`, `overcast` is
     `cloudy`, `rain` is `light-rain`; Lane 5 may rename them in one
     commit or keep the old ids as aliases). Every new state gets a
     `WeatherDef` row with the same palette and crowd fields, so
     `outdoorSky`, `streetGain` and `lampGlow` keep working unchanged.
  2. `weatherOnDay` becomes `weatherAt(seed, region, simMinute)` (section
     6). `weatherOnDay(seed, day)` stays as a thin wrapper (the state at
     noon) until every caller has moved. `FIRST_DAY_WEATHER` is kept: day
     one is clear in every region.
  3. The file's rule "palette and density, never particles" is retired by
     the founder's chat of 14 December ("it snowing", "sudden rain") and
     the directive ("Rain should fall visibly"). Palette and density stay
     the base layer; particles and surfaces (section 7) are added on top,
     and degrade by device tier.

- **The light.** `apps/client/src/scene/lighting/SunRig.tsx` moves the sun by
  the hour and tints the scene, and `OutdoorLight.tsx` already applies the
  weather's sun and sky scale and tint. New states only add rows.
- **The clothes exist.** `garments.ts` and `catalogue/wardrobe.ts` already
  have a rain coat (280), a puffer coat (420), a wool overcoat and a poncho.
  This design gives them a reason to be worn and adds an umbrella, a scarf,
  gloves, a beanie and boots-for-show (raccoons stay barefoot underneath;
  boots are a winter wearable the player chooses, never forced).
- **Places already have places to shelter**: awnings on shophouses
  (`SCHEMA.md` §4 `awning`), bus shelters, the market hall, doorways. They
  become **shelter spots** the crowd uses.
- **Homes** (`HOMES.md` §9) take the outside temperature from here for room
  comfort. This file owns that number.

---

## 3. The world calendar

| Unit    | Length                                              |
| ------- | --------------------------------------------------- |
| Sim day | 24 sim hours, 36 real minutes (exists)              |
| Week    | 7 sim days (rent already uses this)                 |
| Season  | 2 weeks, 14 sim days                                |
| Year    | 4 seasons, 56 sim days, about 34 real hours of play |

Seasons are **spring, summer, autumn, winter**, and they run on the server's
world clock, not on any player's own day count, so everyone shares the same
season. Saltmere and Whitepine have their own season names on the forecast
(Saltmere: "dry" for spring and summer, "storm season" for autumn, "mild"
for winter; Whitepine: "thaw", "bright", "first frost", "deep snow"), but
underneath it is the one calendar.

**Why two weeks a season.** A player who plays an hour a day sees a season
change roughly every two weeks of real life: often enough to notice, slow
enough to feel like a season. It is tuning (`CALENDAR.daysPerSeason`).

**The world calendar also gives** a weekday name (invented, seven of them,
for bin day, market day and the school's timetable), and a few **seasonal
events**: a summer night market (Saltmere), a winter lights festival
(Riverside and Whitepine, no religious symbol), a first-snow day (Whitepine),
the storm-season kite day (Saltmere). The events themselves are in
`ACTIVITIES.md`.

---

## 4. Climates

Each region has a climate: for each season, a temperature curve over the day
and the odds of each weather state.

| Region    | Season                | Day high / night low (C) | Mostly               | Sometimes                           | Never         |
| --------- | --------------------- | ------------------------ | -------------------- | ----------------------------------- | ------------- |
| Riverside | Spring                | 16 / 8                   | Clear, cloudy        | Showers, sudden rain, wind          | Snow          |
|           | Summer                | 26 / 15                  | Clear, hot           | Sudden rain, thunderstorm           | Snow          |
|           | Autumn                | 15 / 8                   | Cloudy, light rain   | Heavy rain, fog, wind               | Snow          |
|           | Winter                | 7 / 1                    | Cloudy, fog          | Frost mornings, cold rain           | Settling snow |
| Saltmere  | Dry (spring, summer)  | 32 / 24                  | Clear, very hot      | Wind off the sea                    | Snow, fog     |
|           | Storm season (autumn) | 29 / 23                  | Clear mornings       | Afternoon thunderstorms, heavy rain | Snow          |
|           | Mild (winter)         | 25 / 18                  | Clear, cloudy        | Light rain                          | Snow          |
| Whitepine | Thaw (spring)         | 8 / -2                   | Cloudy               | Sleet, light snow, rain             | Heat          |
|           | Bright (summer)       | 21 / 9                   | Clear                | Showers                             | Snow          |
|           | First frost (autumn)  | 6 / -3                   | Cloudy, fog          | Light snow                          | Heat          |
|           | Deep snow (winter)    | -4 / -12                 | Snow, clear and cold | Heavy snow, wind                    | Rain, heat    |

Snow never falls in Saltmere and never settles in Riverside (the directive:
"Snow should not randomly fall across every warm beach"). A test holds it.

---

## 5. Weather states

| State        | Sky and light                                                       | Ground                            | Air         | How long it holds          |
| ------------ | ------------------------------------------------------------------- | --------------------------------- | ----------- | -------------------------- |
| `clear`      | Blue sky, full sun, sharp shadows                                   | Dries                             | Calm        | Hours                      |
| `hot`        | Pale sky, white sun, heat shimmer above roads                       | Dries fast                        | Still       | Hours, midday              |
| `cloudy`     | Grey-white, soft shadows, sun 50%                                   | No change                         | Light wind  | Hours                      |
| `fog`        | Low grey, the far LOD fades out early (a free cut in draw distance) | Damp                              | Still       | Morning, burns off by noon |
| `wind`       | Moving clouds, trees sway, litter blows, flags of cloth move        | No change                         | Gusts       | An hour or two             |
| `light-rain` | Grey, drizzle streaks                                               | Wet over 20 sim minutes           | Cool        | An hour                    |
| `heavy-rain` | Dark grey, dense rain, splashes                                     | Wet in 5 minutes, puddles         | Cool        | 20 to 60 sim minutes       |
| `storm`      | Very dark, lightning flashes, thunder a few seconds later           | Puddles, running water in gutters | Gusts       | 20 to 40 sim minutes       |
| `light-snow` | White-grey, slow flakes                                             | Snow settles slowly               | Cold        | Hours                      |
| `heavy-snow` | White-out at distance, dense flakes                                 | Settles fast                      | Cold, still | An hour or two             |
| `sleet`      | Grey, mixed                                                         | Slush                             | Cold        | An hour                    |

**Sudden rain** is a short, sharp `heavy-rain` that arrives from `clear` or
`cloudy` with only a ten sim minute lead: the sky darkens over the lead, the
wind picks up, people glance up, the first fat drops make dark spots on the
pavement, then it pours. The founder's word "sudden" means it is allowed to
catch you out; the phone's warning is the fair part.

---

## 6. The weather sim

**Deterministic.** The weather for a region and a sim hour is a pure function
of the world seed, the region and the hour: a seeded Markov chain whose
transition table is the region's season row. Same seed, same weather, on
every device and the server, with no message needed but the hour. Inside the
hour, intensity eases from the last state to the next over the transition
time (rain does not switch on like a tap).

**What it outputs**, per region, per moment (the **weather state** Lane 3,
the crowd and every other lane read):

```ts
export interface WeatherNow {
  readonly region: RegionId;
  readonly state: WeatherStateId;
  readonly intensity: number; // 0..1, eased
  readonly tempC: number; // from the season curve and the hour, minus rain or snow chill
  readonly feelsC: number; // wind and humidity
  readonly cloud: number; // 0..1
  readonly windMps: number;
  readonly windDir: number; // radians
  readonly wetness: number; // 0..1, the ground; rises in rain, falls in sun and wind
  readonly snowDepth: number; // metres on open ground, 0 outside Whitepine
  readonly lightning: boolean; // this tick
  readonly nextChange: { readonly atSimMinute: number; readonly to: WeatherStateId } | null;
}
```

**Ground memory.** `wetness` and `snowDepth` integrate over time: rain wets,
sun and wind dry (faster when hot); snow builds while snowing below zero and
melts above two degrees. So a road is still wet for a while after rain stops,
and snow lies for days in Whitepine's winter. The founder's test,
"rain stops → world returns naturally", is this.

**Indoors** is out of the weather: rain is heard on the windows and roof,
not shown on the raccoon; the temperature reaches rooms through `HOMES.md`'s
drift.

---

## 7. What the player sees

| Effect        | How (WebGL 2, inside the budgets)                                                                                                                                                                         |
| ------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Rain          | A camera-attached box of instanced streaks (GPU-animated in the vertex shader, no CPU per drop), density by intensity and device tier; splash sprites at a few hundred points near the camera on surfaces |
| Wet ground    | Roads and pavements darken and lose roughness by `wetness` (a uniform on the street material, no new textures); a faint sky reflection from the environment map                                           |
| Puddles       | Decals at drains, kerb dips and low spots baked in the street data; they fill with wetness and ripple in rain; shrink as it dries                                                                         |
| Running water | A scrolling strip in the gutters in `storm`                                                                                                                                                               |
| Lightning     | One frame of bright ambient, a sky flash, thunder delayed by a seeded distance                                                                                                                            |
| Snow falling  | Instanced flakes, slower, drifting with wind                                                                                                                                                              |
| Settled snow  | A world-space top-facing blend on every material that faces up (roofs, ledges, cars, hedges, the ground), scaled by `snowDepth`; trees get white on their crowns                                          |
| Footprints    | Dark prints behind the raccoon in snow and on wet ground (a short ring buffer of decals)                                                                                                                  |
| Breath        | A small puff at the mouth below 3 degrees                                                                                                                                                                 |
| Fog           | Scene fog colour and distance by state                                                                                                                                                                    |
| Heat          | A heat-shimmer band over roads at a distance on `hot`; bleached sky                                                                                                                                       |
| Wet raccoon   | Fur gets a darker tint and a little shine after a minute in rain without cover, dries indoors or in sun                                                                                                   |
| Windows       | Rain streaks on glass seen from inside; frost at the corners in Whitepine                                                                                                                                 |

**Device tiers.** Low tier: rain density halved, no splash sprites, no
footprints, snow blend kept (it is the point). The tier comes from the
existing performance settings (`content/src/performance.ts`).

---

## 8. What people do

The crowd (`city/crowd.ts`) reads `WeatherNow` and changes what each person
is doing. Lane 3 animates it.

| Weather                 | Crowd                                                                                                                                                                                                 |
| ----------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Sudden rain begins      | A third look up; half run for the nearest shelter spot (awning, bus shelter, doorway, market hall); a few open umbrellas; one holds a bag over their head; one keeps walking and gets soaked (humour) |
| Steady rain             | Fewer people outside; umbrellas; people walk faster and round puddles; vendors pull covers over stalls; café terraces empty                                                                           |
| Storm                   | Almost nobody outside; shelters full (cap per spot, Lane 3)                                                                                                                                           |
| Rain stops              | Umbrellas close and shake; people leave shelters over a minute; vendors uncover                                                                                                                       |
| Hot                     | People walk on the shady side, sit under trees, fan themselves, queue at the ice cream bike, carry water; fewer people at midday                                                                      |
| Cold (Riverside winter) | Coats, scarves, hands in pockets, faster walking                                                                                                                                                      |
| Snow (Whitepine)        | Everyone in coats and hats; people shovel paths; kids build a snowman over an afternoon (it stays until it melts); a snowball thrown now and then; careful walking on ice                             |
| Wind                    | Hats held, umbrellas turned inside out (one per gust, humour)                                                                                                                                         |

**Clothing.** NPCs pick a layer by `feelsC`: below 12, a coat; below 4, a
coat and hat; in rain, a rain coat or umbrella. It is a wearable swap on the
socket system (D-002), done when they are out of sight or by a quick
shoulder-shrug animation, never popping in view.

---

## 9. What it does to the player

| Weather                    | Effect                                                                                                                                                 |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Rain without cover         | After a sim minute, "Soaked" status: hygiene does not fall (it is clean water), sanity drains slowly, walking speed unchanged; dries indoors or in sun |
| Umbrella                   | A carried item (Lane 3, hold above the head); no Soaked; slows run to jog                                                                              |
| Rain coat                  | No Soaked                                                                                                                                              |
| Hot without shade or water | "Overheated" after a sim hour in `hot`: energy drains faster; a drink, shade, fan or AC clears it                                                      |
| Cold without a coat        | "Chilly" below 6 felt degrees: energy drains faster; a coat, a hot drink or going inside clears it                                                     |
| Snow                       | Footsteps change; running on packed snow has a small slip chance (a comic wobble, never a fall that hurts)                                             |
| Thunder                    | A small sanity dip the first time; the Night Owl loves it                                                                                              |

Statuses are shown as one small chip next to the needs chip (Lane 5's compact
HUD), with a Lucide icon, never an emoji.

**Activities that care** (each checked by the activity, read from
`WeatherNow`): the beach (`BEACH.md`) empties in storms and fills on hot
days; vendors close in rain; the ice cream bike only comes out when hot;
the field at school moves PE indoors in rain; outdoor events are postponed
with a message; snow activities in Whitepine only with snow on the ground;
vehicles brake longer on wet roads and drive slower in snow (Lane 1);
flights are delayed (not cancelled) in storms (`AIRPORT.md` §7.2 delay
rule).

---

## 10. The forecast and alerts (Lane 4)

- A **Weather** card in the phone's home screen: the current region, now
  (icon, temperature, feels-like), the next six sim hours as a strip, and
  tomorrow. Other regions one tap away (useful before booking a flight).
- **Alerts**: "Rain in 10 minutes" before sudden rain (once per shower, only
  when outside or about to leave); "Storm this afternoon" in the morning;
  "First snow" in Whitepine; "Hot day. Drink water." The alert settings live
  in the existing notification settings.
- The Away travel app shows the destination's weather on each card.
- The forecast is **honest**: it is read from the same deterministic sim,
  so it is always right. (The humour line about forecasts being wrong is
  said by a character, not true of the app.)

---

## 11. Sounds

| Sound                                                                                                                                             | When                                                    |
| ------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------- |
| Rain bed, three layers by intensity (drizzle hiss, steady, downpour); grows `rainGain` in `audio/cityTone.ts`, which already plays one rain layer | Outside in rain                                         |
| Rain on roof and windows                                                                                                                          | Inside in rain, louder under a thin roof (the box room) |
| Rain on an umbrella and on awnings                                                                                                                | Under them                                              |
| Gutters running, drips from awnings                                                                                                               | During and after heavy rain                             |
| Puddle splashes                                                                                                                                   | Footsteps and cars through puddles                      |
| Thunder, near and far                                                                                                                             | Storms, delayed after the flash                         |
| Wind, three levels, with gusts                                                                                                                    | Wind and storms                                         |
| Snow ambience (muffled, quiet) and footsteps that crunch                                                                                          | Whitepine with snow                                     |
| Shovel scrape                                                                                                                                     | People shovelling                                       |
| Cicadas and a still heat bed                                                                                                                      | Hot days in Saltmere                                    |
| Birds return                                                                                                                                      | After rain stops                                        |

Each is a layer crossfaded by `WeatherNow.intensity`, under the district's
bed, through the existing audio system (`content/src/audio.ts`).

---

## 12. Humour lines

Twelve words or fewer. New occasions: `rain`, `heat`, `snow`, `forecast`.

| Occasion | Who        | Line                                                          |
| -------- | ---------- | ------------------------------------------------------------- |
| rain     | anyone     | It was sunny five minutes ago. I was wearing it.              |
| rain     | Freeloader | Borrowed your umbrella. And your coat. And your sofa.         |
| rain     | Gym Bro    | Rain is just free cardio.                                     |
| rain     | anyone     | Everyone under one awning. Strangers now friends.             |
| heat     | anyone     | Too hot to think. Thinking anyway. Badly.                     |
| heat     | Boss       | AC on. Door open. Don't tell the Bill-Payer.                  |
| heat     | Night Owl  | The sun is up. I disapprove.                                  |
| snow     | anyone     | Snow on everything. Including inside my coat.                 |
| snow     | anyone     | Built a snowman. It looks like the landlord.                  |
| snow     | Influencer | Hold still. The snow is doing a whole thing.                  |
| forecast | anyone     | Forecast says rain. Forecast is never wrong here. Annoyingly. |

---

## 13. Data shapes

Content (`packages/content/src/weather/`):

```ts
export type RegionId = 'riverside' | 'saltmere' | 'whitepine';
export type SeasonId = 'spring' | 'summer' | 'autumn' | 'winter';
/** Widens the existing `WeatherId` in `city/crowd.ts` (section 2). */
export type WeatherStateId =
  | 'clear'
  | 'hot'
  | 'cloudy'
  | 'fog'
  | 'wind'
  | 'light-rain'
  | 'heavy-rain'
  | 'storm'
  | 'light-snow'
  | 'heavy-snow'
  | 'sleet';
// Each state also has a `WeatherDef` row (existing fields: sunScale,
// hemisphereScale, tint, tintStrength, density, pace, lampHoursEarly,
// fogScale), plus three new ones: precipitation: 'none' | 'rain' | 'snow',
// intensity: number, shelterShare: number (who runs for cover).

export const CALENDAR = {
  daysPerWeek: 7,
  daysPerSeason: 14,
  seasons: ['spring', 'summer', 'autumn', 'winter'],
  weekdayNames: ['Mooday', 'Tuesk', 'Wendle', 'Thorn', 'Fryday', 'Satch', 'Sunnow'],
} as const;

export interface SeasonClimate {
  readonly highC: number;
  readonly lowC: number;
  /** Markov transitions: from a state, weights of each next state, per sim hour. */
  readonly transitions: Readonly<
    Partial<Record<WeatherStateId, Readonly<Partial<Record<WeatherStateId, number>>>>>
  >;
  readonly suddenRainPerDay: number; // expected sudden downpours a day
  readonly snowSettles: boolean;
}

export interface ClimateDef {
  readonly region: RegionId;
  readonly seasons: Readonly<Record<SeasonId, SeasonClimate>>;
  readonly seasonNames: Readonly<Record<SeasonId, string>>;
}

export const WEATHER = {
  suddenLeadSimMinutes: 10,
  transitionSimMinutes: 8,
  wetPerSimMinuteInRain: 0.05, // heavy; scaled by intensity
  dryPerSimMinute: 0.01, // scaled by sun and wind
  snowPerSimMinute: 0.002, // metres, heavy, below zero
  meltAboveC: 2,
  soakedAfterSimMinutes: 1,
  overheatedAfterSimMinutes: 60,
  chillyBelowFeelsC: 6,
  coatBelowFeelsC: 12,
  hatBelowFeelsC: 4,
  warnBeforeSimMinutes: 10,
} as const;
```

Sim (`packages/sim/src/weather/`, pure; it absorbs
`packages/sim/src/ai/crowd/weather.ts`, whose `lampGlow` and `lampsLit`
move with it unchanged):

- `calendarAt(simDay)` → season, weekday, day of season.
- `weatherAt(seed, region, simMinute)` → `WeatherNow`. Computed from the
  start of the season forward with hourly memoised steps, so asking for any
  minute is cheap and gives the same answer everywhere.
- `forecast(seed, region, fromMinute, hours)`.
- `playerWeatherStatus(prev, now, covered, wearing, inside)` → statuses.

Protocol: nothing new from the client. The server includes the world seed
and clock in the room state it already sends; the client computes the same
weather. The server uses the same function for anything that costs or pays
(a vendor's open hours, a delayed flight).

---

## 14. Who builds what

| Lane  | Work                                                                                                                                                                                                                                   |
| ----- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **5** | Calendar, climates, the weather sim and its export; sky, light, fog; rain, splashes, wet ground, puddles; snow falling and settling; footprints; lightning; sounds; device tiers; the statuses chip; the region weather for `HOMES.md` |
| **3** | Crowd reactions (look up, run to shelter, umbrella open and close, shake, fan, shiver, shovel, snowman, snowball), the player's umbrella hold, wet fur tint, winter clothing swaps                                                     |
| **2** | Shelter spots on every place, vendors and terraces that change with weather, puddle points in street data, the snowman and shovelled paths in Whitepine                                                                                |
| **1** | Wet and snowy driving, spray from tyres, flight delays from storms                                                                                                                                                                     |
| **4** | Weather card, alerts, destination weather in Away                                                                                                                                                                                      |
| **6** | Tests below                                                                                                                                                                                                                            |

---

## 15. Acceptance tests

Screenshots at the four sizes into `docs/screens/weather/`: Riverside clear,
sudden rain, after rain, Saltmere hot, Whitepine deep snow.

**Vitest:**

1. `weatherAt` with the same seed, region and minute gives the same answer
   every call, and the same on server and client builds.
2. Over 10 simulated years, Saltmere never has a snow state and Riverside
   never has `snowDepth > 0`.
3. Over a Whitepine winter, `snowDepth` rises while snowing below zero and
   falls above two degrees.
4. `wetness` rises in rain and returns to dry in sun within the tuned time.
5. Every sudden rain has a `nextChange` visible at least ten sim minutes
   before it starts (so the warning can fire).
6. Statuses: Soaked after a sim minute in rain uncovered; not with an
   umbrella or rain coat; cleared indoors.
7. The forecast for the next six hours equals the weather when those hours
   arrive.
8. Naming guard green; no real place, holiday or religious symbol.

**Playwright (with a test seed that rains at a known minute):**

9. Clear Riverside → sudden rain: the alert arrives, the sky darkens, rain
   falls, the road darkens, people run to shelters and open umbrellas.
10. Rain stops: umbrellas close, people come out, the road stays wet then
    dries.
11. Whitepine: snow falls and settles on roofs and the ground; NPCs wear
    coats; footprints follow the raccoon.
12. Saltmere hot: people in the shade; the ice cream bike is out; a fan in
    a home turns on by itself.
13. Console clean; CPU frame time in heavy rain and heavy snow written
    beside the shots, on the low tier and the default tier.
