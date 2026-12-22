# The sea, the sky and the ground (Lane 38, Cloud D, 14 December 2026, night)

The founder's coastal directive (`docs/refs/chat-prompts/2026-12-14-coastal-rail-sea-sky-welcome.md`)
asks for "a real ocean (wave bands, breaking foam on the sand, sun glitter, depth colour), a
golden-hour sky with a low sun, soft clouds and a distant island; ground with real material".
This note is the audit of what the game already has, the plan, the public API Lane 37 and every
later coastal place mounts, and the exact lines each owner adds to adopt it.

**What we match** (`frames/video1-07.jpg`, `ref-level-crossing-sea.png`): a low sun with a soft
halo over pale streaked cirrus; a narrow bright glitter column on deep-blue water; two or three
white foam bands rolling up dark wet sand; a hazy horizon; long warm shadows on the ground.
**What we never take:** the island's silhouette (ours is a twin-humped headland with no lighthouse),
any sign, script or livery.

## 1. Audit: what the game already has

| What                               | Where                                                                            | Owner    | What it does                                                                                               | What it lacks for a coast                                                                                                                                                         |
| ---------------------------------- | -------------------------------------------------------------------------------- | -------- | ---------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `TIME_OF_DAY` keys, `skyAt(hours)` | `packages/content/src/palette.ts`, `apps/client/src/scene/lighting/timeOfDay.ts` | Lane 2/5 | Five keys (0, 7, 12, 18, 21 h): sun colour, strength, bearing, elevation, hemisphere and backdrop colours. | A _lighting_ design, not a solar arc: the sun never drops below 18 degrees and at 21 h becomes a high blue "moon" key. A sea horizon shows the disc, so it needs a sun that sets. |
| `SunRig`, `Backdrop`               | `scene/lighting/`                                                                | Lane 2/5 | The flat's rig: hemisphere, bounce, one shadowing sun; a clip-space gradient with a skyline.               | No sun disc, no clouds, no world-space sky that water can reflect.                                                                                                                |
| `OutdoorLight`, `outdoorSky`       | `world/OutdoorLight.tsx`                                                         | Lane 2/5 | `skyAt` scaled by `getWeather`; fog and background.                                                        | Same sun; flat background colour.                                                                                                                                                 |
| `DuskLight`, pool water            | `world/recs/`                                                                    | Lane 31  | A pool shader for one resort scene.                                                                        | Not a sea.                                                                                                                                                                        |
| drei `<Sky>` in the rail harness   | `world/rail/RailHarness.tsx`                                                     | Lane 14  | A Preetham sky for one harness.                                                                            | A second sky system; never in the game.                                                                                                                                           |
| Weather design                     | `docs/design/WEATHER.md`                                                         | Lane 5   | Saltmere is the warm coastal region.                                                                       | Nothing built for water.                                                                                                                                                          |
| Post stack                         | none                                                                             |          | ACES or Neutral tone mapping only, no composer.                                                            | Glow must be in the shaders.                                                                                                                                                      |

No ocean, shoreline, sand or sky dome exists on any branch (`git ls-tree` over every remote).

## 2. The plan

All new modules, nothing wired into another lane's files until the coordinator agrees.

- **Tuning:** `packages/content/src/sea/seaSky.ts`: the coastal sky keys (graded by hour), the
  solar and moon arcs, the wave bands, foam, beach and quality tiers.
- **State:** `apps/client/src/world/sea/seaSkyState.ts`: `seaSkyAt(hours)`, pure and tested: the
  sun and moon directions, the key light (sun by day, moon by night), every colour for the hour.
- **Shared GLSL:** `world/sea/skyGlsl.ts`: one sky function used by the dome _and_ by the water's
  reflection and haze, so the sea and the sky can never disagree at the horizon.
- **Modules:** `SkyDome`, `CoastLight`, `Ocean`, `Beach`, `Horizon` (island, boats), `Seafront`
  (all of them, one line), and the ground kit `world/sea/ground/`.
- **Review page:** `/sea.html` (developer tool, not in `build:web`), `?hour=`, `?view=`,
  `?tier=`, `?freeze=`, read-out of draw calls, triangles, textures and CPU ms.

### Ocean technique

- **Near patch** around the camera (snapped to its own grid so it never swims): Gerstner waves in
  the vertex shader (3 bands on low, 5 on mid and high), damped by depth near the shore and to zero
  at the patch edge. **Far plane** to the horizon: flat, the same fragment shader, a hole where the
  near patch is. Two draw calls for the whole sea.
- **Detail:** a 256 px tileable normal texture generated once on the CPU at mount (no download),
  sampled twice scrolling in different directions.
- **Colour:** depth from the shore slope, turquoise shallows to deep blue; Fresnel mix with the
  reflected sky; sun glitter as a very tight specular lobe on the perturbed normal, so the column
  follows the real sun; a broad sheen under it; the moon does the same at night; up to four lamp
  reflections as streaks.
- **Shoreline:** foam bands travel landward through the surf zone, `fract(s / spacing + t / period)`,
  broken by noise; the swash sheet drapes over the sand and runs up and back once per band; a foam
  lip rides its edge. The sand shader runs the same swash clock, so the wet band and the glossy
  film behind the retreating water line up exactly.
- **Haze:** distance mix towards the sky's own horizon colour in that direction.

### Sky technique

One inverted sphere around the camera, one draw call: horizon-to-zenith gradient from the hour's
keys; sun disc in HDR (the tone mapper rolls it off) with a two-lobe glow and a warm horizon band
towards the sun (the "bloom" with no post pass); streaked cirrus from 3 to 5 octaves of value noise
projected on a cloud plane, lit warm on the sun side and drifting; stars and a moon disc at night.

### Light

`CoastLight` aims one directional light along the key light (sun, or moon after dusk) with soft
shadows that follow a target, a hemisphere tinted from the keys, the background and fog set to the
horizon colour so buildings fade into the same haze as the sea.

## 3. The public API (stable; Lane 37 mounts these)

```tsx
import { Seafront, Ocean, SkyDome, CoastLight, Beach, Horizon, type Shore } from '../sea/index.ts';

const shore: Shore = { origin: [0, 0], seaward: [0, -1] };   // the water's edge and which way is sea

<Seafront hours={19} shore={shore} tier="mid" />            // everything below, in one line
// or piece by piece:
<SkyDome hours={19} tier="mid" />
<CoastLight hours={19} target={[0, 0, 0]} reach={40} />
<Ocean hours={19} shore={shore} tier="mid" lamps={[[4, 4.5, 2]]} />
<Beach hours={19} shore={shore} length={300} rocks />
<Horizon hours={19} shore={shore} />
```

`hours` is the sim clock's hour (0 to 24, fractional); pass `clockAt(...)` from `@roomate/sim`.
The beach's top (`SEA_BEACH.bermHeight`) is where a promenade or seawall starts.

## 4. Adoption lines (for the owners, through the coordinator)

- **Lane 2/5 (sky and weather):** `seaSkyAt` is a strict superset of `skyAt` for outdoor scenes.
  Adoption: in `world/OutdoorLight.tsx`, when the place is coastal (`place.coastal === true`),
  render `<CoastLight hours={hours} target={...} />` and `<SkyDome hours={hours} />` instead of the
  flat background; weather scales go through `seaSkyAt(hours, weather)` once Lane 5 adds the
  weather argument (the keys already carry `haze` and `cloudCover` for it to scale).
  The world has one sun and one sky out of doors since 22 December: `OUTDOOR_SUN` and
  `CITY_SKY_KEYS`. `seaSkyAt` turns them the way the coast lies (`COAST_BEARING`) and adds the
  water's colours; `TIME_OF_DAY` lights rooms only.
- **Lane 14 (rail):** `RailHarness.tsx` replaces drei `<Sky>` with `<SkyDome>` so there is one sky.
- **Lane 27 (resorts and water):** a resort beach mounts `<Seafront>` with its own `shore`; the
  pool stays Lane 31's.
- **Lane 28 (landscape):** plants stop at `SEA_BEACH.bermHeight` above the waterline.
- **Lane 23 (perf):** add the `sea-golden-hour` scene to the budget harness at `/sea.html?view=beach`.
- **Lane 29 (sound):** `docs/design/coast/SOUNDSCAPE.md`; the swash clock is exported
  (`swashPhase(seconds)`), so the wave-wash sound lands on the visible run-up.
