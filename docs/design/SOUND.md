# Sound and atmosphere: the soundscape map

**Lane 16, 14 December 2026, late night.** This is what the city sounds like,
place by place and hour by hour. It also sets how the mix is built and how
much audio the game may download. Lane 16 builds the engine and fills the
places. The lanes that build each place hand Lane 16 the positions and events
that make sound (section 14).

> "Visual quality is not only what the player sees. … Sound should respond to
> the player's location and environment. Do not play the same ambient loop
> everywhere. Use spatial audio where supported." (the directive he sent,
> §15)

> "Use original fictional music and properly licensed audio." (the same
> directive, nightlife)

> "No sound for button click or anything. Game sound, different kind of
> sound." (founder, 9 December)

**Read with:** `docs/design/STORY-SOUND.md` (story mode's five layers, which
this keeps), `docs/design/DISTRICT-KITS.md` (each district's sound bed, one
line each), `docs/design/STREETS.md` §11, `docs/design/WEATHER.md` §11,
`docs/design/AIRPORT.md` §9, `docs/design/HOMES.md` §12,
`docs/design/HOTELS.md` §9, `docs/design/SCHOOL.md` §8,
`docs/design/VEHICLES.md` §9. Those tables list what each place should
contain. This file says how all of it is mixed into one city, so the lists
come out as one soundscape and not a heap of loops.

---

## 1. The rules this is built on

1. **The place is heard before it is named.** A player with their eyes shut
   should be able to tell Market Row from Lampside, noon from midnight, and
   a dry street from a wet one. A district is three layers: a **bed** for
   the place, a **time layer** for the hour and a **weather layer** for the
   sky. **Life** is scattered over all three. No two districts share a bed.
2. **Controls make no sound.** A button, a tab, a sheet, the joystick, the
   map and the camera are silent. They answer with a haptic. World events
   may make sound: a door, a till, coins landing, a goal completing. Each
   sound is the thing that happened in the world, never the thumb that
   asked for it. This is enforced by the `ui` bus, which holds no sounds and
   is tested to stay empty (section 4).
3. **Nothing in the background speaks a language.** The game ships
   globally. Crowds are murmur and laughter with no words you can make out.
   Announcements are a chime plus a subtitle chip. The words are text, so
   they translate. Signs and adverts never talk.
4. **Audio unlocks on the first tap, on Play,** as it does today
   (`platform/unlockAudioOnFirstTap.ts`). No zone, emitter or story beat may
   be the first thing that tries to make a sound.
5. **The city is the music.** Out of doors and in public places, music comes
   from something in the world: a club's speakers, a radio in a window, a
   busker, a hotel lobby. The menus keep their theme, and story mode keeps
   its cue layer. One tune following the player everywhere is retired
   (decision D-S1, section 12).
6. **Muted is a real state.** Every flow still reads with the sound off. The
   chip, the subtitle and the light carry it. Sound tells it a second time.
7. **Nothing cuts.** Beds cross-fade. Music fades over
   `musicFadeSeconds`. A loop that stops fades out over at least 120 ms.
   A click or a gap at a loop seam counts as a bug.
8. **No real brands, no other games.** No jingle, sonic logo or
   recognisable track. No sound taken from a game, film or advert. Every
   file comes with a licence read on its own download page (section 13).

---

## 2. What exists today (surveyed 14 December)

A working base. This design builds on it and replaces none of it without a
reason.

| Piece                                                         | What it does                                                                                                                                                                             |
| ------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `audio/bus.ts`                                                | howler 2.2.4. One Howl per file and take. Three sliders (master, music, effects) and a mute, saved. Music ducks for effects. Unlock inside the first gesture                             |
| `audio/sounds.ts` + `content/audio.ts`                        | 120 named sounds. Levels and pitch spread live in content (`AUDIO_LEVELS`, `AUDIO_PITCH_SPREAD`, `AUDIO_MIX`)                                                                            |
| `audio/useAmbientLife.ts`, `ambientLife.ts`                   | Four scenes (`flat`, `street`, `market`, `venue`). Each has beds by hour and weather (`AMBIENT_BEDS`) and random scattered life (`AMBIENT_SCATTERS`). Cross-fades when the scene changes |
| `audio/useCityTone.ts`, `cityTone.ts`                         | The street bed, scaled by the crowd curve. The market murmur. One rain bed. Runs only when the place id is exactly Market Row                                                            |
| `audio/RoomTone.tsx`, `roomTone.ts`, `reverb.ts`              | Flat 3B, room by room: four beds blended by distance to each room. A generated reverb send in the bathroom                                                                               |
| `audio/Footsteps.tsx`, `surface.ts`, `world/streetSurface.ts` | Footsteps on boards, tile, rug, paving and tarmac. Cadence follows speed. The two feet sound different                                                                                   |
| `audio/VerbSounds.tsx`, `verbVoice.ts`, `momentVoice.ts`      | A chore sounds like the thing it was done to. A world moment has its own voice                                                                                                           |
| `world/hospital/WardTone.tsx`                                 | The Mend's bed, monitors louder nearer the ward (distance faked from `x`), the call chime, murmur                                                                                        |
| `audio/storyScene.ts`                                         | A running story tells the background which scene the ear is in                                                                                                                           |
| `tools/audio/import-sounds.ts`, `make-sounds.ts`              | The build recipe from three cleared libraries (Wyzowl SFX Kit CC0, Oculus Audio Pack 01 CC BY 4.0, Constructive foley CC0), plus our own synthesis                                       |
| `hud/chat/voicePlayer.ts`, `liveVoice.ts`                     | Players' voice notes and live voice. They read the master and effects settings                                                                                                           |

**Size today:** 120 MP3 files, 2.30 MB in all. The menu plus Flat 3B (title
music, the flat's beds, footsteps, doors, the flat's scatters) is 0.97 MB.
The first street adds 0.57 MB.

The gaps the survey found are in section 16 and in `docs/TODO.md` under
Lane 16.

---

## 3. Zones: how the game knows what to play

`AmbientScene` has four values today, and the lanes' designs already ask for
more: `home`, `residential`, `school`, `airport`, `cabin`. Adding them one
by one would leave a switch statement in every system. Instead there is
**one zone registry** in content, and the four scenes become four of its
zones.

```ts
// packages/content/src/audio/zones.ts (item 2)
export type SoundZoneKind = 'district' | 'interior';

export interface SoundZone {
  readonly id: SoundZoneId; // 'market-row', 'lampside', 'flat-3b', 'mend-ward', 'club', …
  readonly kind: SoundZoneKind;
  /** The district an interior stands in: its outdoor bed is heard through the walls. */
  readonly outside?: SoundZoneId;
  /** How much of the outside gets in, 0 (bunker) to 1 (no walls). Section 8. */
  readonly insulation?: number;
  /** Bed layers, each with hours and weather, like `AMBIENT_BEDS` today. */
  readonly beds: readonly BedLayer[];
  /** Scattered life, like `AMBIENT_SCATTERS` today. */
  readonly scatters: readonly AmbientScatter[];
  /** Room size for the reverb send: 'none' | 'small-hard' | 'room' | 'hall' | 'concourse'. */
  readonly reverb: ReverbPreset;
  /** Every sound this zone may play, so the streamer can fetch it ahead (section 11). */
  readonly pack: readonly SoundId[];
}
```

- **Resolving the zone.** The place id picks the zone: Flat 3B, Number 14's
  stairwell, a venue, a district. Inside a big interior, an area can name
  a sub-zone: the Mend's reception and its ward, a terminal's landside and
  its airside. Lanes do this with `setSubZone`. A story beat's
  `AmbientScene` maps to a zone as well, so story mode keeps working
  unchanged.
- **Crossing.** When the zone changes, the old beds fade out and the new
  beds fade in, over the crossing's own hold time (a door is 0.5 s, stairs
  longer) and never less than 0.6 s. The bed system never cuts.
- **Districts outdoors.** On the street the zone comes from the district
  under the player (Lane 2's layout, read through Lane 15's destination
  registry). Near a border, both districts' beds play, blended across a
  **40 m seam**, so walking from Market Row into Lampside changes the
  sound gradually. The Ring Road is its own narrow zone, mostly traffic.

---

## 4. The mix bus

Six buses, each a Web Audio gain node, all feeding the master. Settings gets
a fifth slider.

```
                     ┌── music ─────── title theme, story cues, the home's own radio
source → voice gain ─┼── ambience ──── beds, time and weather layers, scattered life
   (→ occlusion LPF) ├── world ─────── spot emitters, foley, vehicles, chimes, money, footsteps
   (→ panner)        ├── voice ─────── other players' voice notes and live voice, raccoon chitter
                     └── ui ────────── EMPTY by rule; a test fails if any sound routes here
                               ↓
                     master → reverb send (zone preset) → Howler master → speakers
```

| Bus      | Slider (Settings)  | Default | Notes                                                                                                           |
| -------- | ------------------ | ------- | --------------------------------------------------------------------------------------------------------------- |
| master   | Master             | 1.0     | Mute sits here                                                                                                  |
| music    | Music              | 0.7     | The theme and story cues. Venue music is **world** sound, because it comes from a speaker in a room             |
| ambience | Ambience (**new**) | 0.8     | Rides the music slider today, so turning the tune off also silences the city. That is the bug this slider fixes |
| world    | Effects            | 0.9     | The old `sfx` channel. Saved settings carry over: `sfx` becomes `world`                                         |
| voice    | Voices (**new**)   | 1.0     | Other players. Their clips follow this slider and mute, mid-clip, as they follow the effects slider now         |
| ui       | none               | 0       | Silent. It exists so "is this a control?" has an answer a test can check                                        |

**Ducking.** Ducking uses AudioParam ramps (`setTargetAtTime`) on the bus
gains, not timers, and never pumps:

| When                                            | Music                                                              | Ambience | World | Attack / release                |
| ----------------------------------------------- | ------------------------------------------------------------------ | -------- | ----- | ------------------------------- |
| A player's voice note or live voice is speaking | −8 dB                                                              | −5 dB    | −3 dB | 80 ms / 600 ms                  |
| Coins, a goal, a day grade, a story accent      | to 0.45 (as today)                                                 | —        | —     | 40 ms / 420 ms                  |
| An announcement chime in the player's zone      | −4 dB                                                              | −4 dB    | —     | 120 ms / 900 ms                 |
| A close thunder crack                           | —                                                                  | —        | —     | none: weather is not ducked for |
| Story mode running                              | the score rides on top; nothing under it is muted (STORY-SOUND §1) |          |       |                                 |

**Loudness, so levels mean something.** Today `AUDIO_LEVELS` corrects for
three libraries mastered at three loudness levels: interface peaks near
−15 dBFS, recorded foley near −3.5 dBFS, beds near −23 dB mean. From
item 4 on, the intake script normalises every new file to a target for its
class, so a level of 0.5 means the same in every file:

| Class                         | Target (integrated)   | True peak |
| ----------------------------- | --------------------- | --------- |
| Beds and weather layers       | −28 LUFS              | −3 dBTP   |
| Spot loops (fan, fryer, idle) | −24 LUFS              | −2 dBTP   |
| One-shots                     | −20 LUFS (short-term) | −1 dBTP   |
| Music and venue music         | −18 LUFS              | −1 dBTP   |

Existing files are re-normalised only when their source is re-imported, and
their levels are re-tuned at the same time. That way a level never changes
without someone listening to the result.

---

## 5. The districts: bed, time and weather

Time layers follow the sim clock (90 real seconds to a sim hour, so a phase
change happens over a few real minutes). A layer fades in over 30 sim
minutes, about 45 real seconds. **Phases:** dawn 05–08, day 08–17,
evening 17–21, night 21–01, late 01–05.

Weather layers follow the weather state (section 7). Each row below names
what is **different** about the district. The street's own life plays
everywhere at its own density: traffic from Lane 12's cars, footsteps from
Lane 17's crowd, birds from Lane 17's animals.

### Market Row: the busy commercial street (the first street, built)

| Phase   | Bed and layers                                                                                                            |
| ------- | ------------------------------------------------------------------------------------------------------------------------- |
| Dawn    | Low traffic, shutters going up (scatter), birdsong layer, a delivery van idling, crates landing at the market hall        |
| Day     | Full traffic bed, the market murmur (walla, no words), stall sounds, the till and the shop bells at each open door        |
| Evening | Traffic thins, shutters coming down, The Late Shelf's door chime, The Long Night's music leaking from its door            |
| Night   | A far traffic wash, one car at a time, a fox or a dog, the corner shop's fridge hum at its door, a far siren once an hour |
| Late    | Near silence that is never silence: the city a long way off (`STREET_QUIET`), the hum of the street lamps                 |

Spot emitters: the shop doorways (bell, door sensor chime, the room heard
through the open door), the market hall's wide doors (its reverberant
murmur), the crossing's beeps, the Mend's door, bus stops, parked cars
(door, fob chirp, engine start, all from Lane 12), the fountain in Fairlight
Square, Number 14's front door.

### The pedestrian retail street (new)

No traffic, so footsteps and voices carry. A big-space murmur and
footsteps on stone, music faint from shop doors (world bus, at each door),
umbrellas over café tables, a kiosk's coffee machine, a street sweeper at
dawn, a busker by day and in the evening (one at a time, original melody),
shutters at night. In rain: rain on umbrellas and awnings near them, and
fewer footsteps.

### Tower Quay: towers and the plaza

A tall, hard sound. Traffic echoes between glass. The river is a low wash
beside the quay. Wind is stronger here than anywhere else in town, with
gusts that whistle at the tower corners. By day: office crowds at lunch, a
bus pulling away, revolving doors, lobby lifts heard through each lobby
door. At night: cooling towers and rooftop plant hum (a spot emitter at
every tower base), the river, a lone taxi, a cleaner's floor polisher behind
lit glass. The plaza's water feature is an area emitter (section 9).

### Lampside: the nightlife quarter

| Phase          | Bed and layers                                                                                                                                                                                                                     |
| -------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Day            | Quiet. Pigeons, a street sweeper, a delivery van's tail lift, one café open, empty glass bottles into a crate                                                                                                                      |
| Evening        | Voices build up. Taxis idling at the rank. Kitchen extractors from the late-food places                                                                                                                                            |
| Night and late | Bass **through the walls** from every club. Each club is an emitter at its door, low-passed outside and opening as you come close. Queue chatter, a bouncer's radio crackle (no words), taxis, a far siren, the night bus kneeling |

Every club plays its own music (section 10). Two clubs side by side must
never play in time with each other, so each club picks a different tempo.

### Residential: Larkhill, the Old Lanes, Hillcrest and the villa estate

| District                | Day                                                                          | Night                                                    |
| ----------------------- | ---------------------------------------------------------------------------- | -------------------------------------------------------- |
| Larkhill                | Birds, a lawnmower, a distant car, kids in the cul-de-sac, a garage door     | Crickets in gardens, AC outdoor units humming, a far car |
| The Old Lanes           | Birds, a radio through a window (world music emitter), a bicycle bell, a dog | Crickets, one window with a television murmur, a cat     |
| Hillcrest, villa estate | Wind in hedges, sprinklers, a pool pump, a gate motor, a hedge trimmer       | Pool pumps, crickets, the city far below, a gate motor   |

Houses are emitters at their walls: an AC outdoor unit, a TV murmur behind
a lit window, music through the wall where a character's home calls for it
(`HOMES.md` §12).

### The waterfront: Saltmere, the ferry pier and the beach

Waves broken into three emitters along the shore (lapping by the pier,
surf on the beach, wash against the harbour wall). Gulls (scatter). Rigging
clinking on boats. The ferry's engine and its horn (a huge-class emitter,
heard across the bay). Beach voices and a ball game by day. A beach bar's
music in the evening. Cicadas on hot afternoons (Saltmere's climate). In a
storm: surf rises, rain hiss on the sea, flags snapping.

### The airport district

Outdoors: jet engines spooling on the apron (huge class, heard late, as
AIRPORT.md asks), a take-off roar every few real minutes, the rail link's
train on its viaduct, car-park barriers, the forecourt's taxis and the
sliding doors' air curtain. The control tower is silent. Inside, the
terminal zones are in section 6.

### Parks and forest: The Green and the woods

The Green: birds (dense at dawn), wind in the trees (an emitter at each tree
cluster, louder in wind), ducks at the lake, ball bounces and shoes on the
courts, a dog walker's whistle, the ice-cream bike's chime on hot days, the
Ring Road far off. Night: owls, crickets, the lake lapping, the court
floodlights buzzing until 22:00. Forest: a denser bird bed with species
mixed by hour, a stream as an area emitter, branches creaking in wind,
wildlife from Lane 17 (a deer stepping, a woodpecker). No traffic at all in
the deep forest. The silence matters as much as the birds.

### Whitepine (snow) and weather by region

Snow muffles everything: the ambience bus gets a 3.5 kHz low-pass and −3 dB
while snow lies, footsteps become snow crunch, there is a shovel scrape
scatter and a quiet wind bed. Saltmere gets cicadas and a still heat bed on
hot afternoons. Riverside is temperate and gets the full rain set.

---

## 6. Interiors

An interior has its own bed. It hears its district **through its walls**
(section 8), and it has its own **reverb preset**. Its spot emitters sit at
the objects that make the sound.

| Interior                      | Bed                                                  | Spot emitters (each at its object)                                                                                                              | Reverb                    | Insulation        |
| ----------------------------- | ---------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------- | ----------------- |
| **Flat 3B** (built)           | Room tone per room, blended (as today)               | Fridge, kettle, tap, shower, TV, fan, AC (Lane 7), the window open to the street, the neighbours through the wall                               | room; bathroom small-hard | 0.15              |
| Other homes by class          | `HOMES.md` §12 per class                             | The devices of `HOMES.md` §9                                                                                                                    | room                      | 0.1–0.3           |
| Number 14 stairwell, landings | Building hum, the lift motor in its shaft            | Lift doors and ding, a door on another floor, footsteps on concrete stairs                                                                      | hall (hard)               | 0.08              |
| **The Mend** (built)          | Reception: murmur, ventilation. Ward: hush, monitors | Ticket machine, the call chime + now-serving board, monitors at each bed, curtain rails, a trolley, the pharmacy hatch, the vending machine hum | room                      | 0.1               |
| Convenience and grocer        | Refrigeration hum, a low radio                       | Door sensor chime, till beeps and drawer, fridge doors, crates, the scale                                                                       | room                      | 0.3 (glass front) |
| Supermarket                   | Big refrigerated hum, a trolley wheel                | Checkout beeps per lane, an announcement chime, freezer doors, a pallet truck                                                                   | hall                      | 0.2               |
| Clothing, hardware, beauty    | Each its own low shop music (original), a murmur     | Hangers, a fitting-room curtain, key cutting, a paint shaker                                                                                    | room                      | 0.3               |
| Fried chicken, burger, pizza  | Kitchen extractor, murmur                            | Fryer sizzle with basket shakes, grill hiss, pizza oven roar, order-ready chime, the till                                                       | room                      | 0.25              |
| Café                          | Murmur, cups                                         | Espresso machine (grind, tamp, pour, steam wand), milk jug, the door                                                                            | room                      | 0.3               |
| Food court and mall           | Big-space murmur, footsteps, a fountain              | Each counter's kitchen at its counter, escalators, trays                                                                                        | concourse                 | 0.1               |
| Bar                           | Murmur, music from its speakers                      | Glasses, a bottle opened, the tap, ice                                                                                                          | room                      | 0.15              |
| **Club** (Lane 13)            | Its music, full, from its speakers                   | The DJ booth's speakers (stereo pair), the crowd cheering on a drop, the bar, the cloakroom, the toilets muffled                                | hall                      | 0.05              |
| Rooftop lounge                | Lounge music, wind, the city far below               | Glasses, a fire table hiss                                                                                                                      | none                      | 1 (open)          |
| Rail station concourse        | Big hard murmur, footsteps, rolling cases            | Departure board ticks, ticket machines, the PA chime, a coffee kiosk, ticket gates                                                              | concourse                 | 0.15              |
| Platform                      | Open air with a roof, wind under the canopy          | A train arriving (approach rumble, brakes, doors' chime and slide), a departing train, the platform board                                       | hall                      | 0.7               |
| Train and metro interior      | Wheels on rail (pitched by speed), the air system    | Door chime, doors, the next-stop chime with a subtitle                                                                                          | small-hard                | 0.1               |
| Bus terminal                  | Buses idling, a murmur                               | Bus kneel hiss, doors, the stop bell, ticket validators                                                                                         | hall                      | 0.6               |
| **Airport terminal** (Lane 1) | Landside and airside beds (`AIRPORT.md` §9)          | Check-in scale beep and label printer, the belt, security trays and arch, board flip, PA chime, travelators, café                               | concourse                 | 0.1               |
| Aircraft cabin                | Cabin hum, rising on take-off                        | Seatbelt chime, bins, the trolley, turbulence rattle                                                                                            | small-hard                | 0                 |
| Hotel lobby, corridor, room   | `HOTELS.md` §9                                       | The desk bell, lift ding, card locks, the ice machine                                                                                           | room / hall               | 0.1–0.2           |
| School                        | `SCHOOL.md` §8                                       | The bell (heard across the Row), chairs, the exam clock                                                                                         | room / hall               | 0.2               |
| Gym, pool, courts (Lane 18)   | Gym: machines and music; pool: water and echo        | Weights set down, treadmills, a whistle, splashes                                                                                               | hall                      | 0.1               |
| Cinema                        | Foyer murmur, popcorn machine                        | The film heard muffled through the screen doors (an original score only)                                                                        | concourse                 | 0.05              |
| Courthouse                    | Hush, a ventilation hum                              | The gavel, papers, a cough, the usher's door                                                                                                    | hall                      | 0.05              |
| Construction site (outdoors)  | Generator, radio from the site cabin                 | The crane slewing, the cement mixer, hammering, an angle grinder (rare), reversing beeps                                                        | none                      | 1                 |

---

## 7. Weather

Lane 2 owns the weather and exposes `WeatherNow` (`WEATHER.md` §6). Audio
reads `state`, `intensity`, `windMps`, `wetness`, `snowDepth` and
`lightning`. Nothing in audio rolls its own weather.

| Weather     | Outdoors                                                                                                                                                | Indoors                                                                                        |
| ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| Light rain  | Drizzle hiss bed. Footsteps get a wet layer. Tyres hiss on wet roads (Lane 12's cars)                                                                   | Rain on glass, quiet                                                                           |
| Heavy rain  | Steady rain bed over the hiss. Rain on awnings and umbrellas near them. Gutters running                                                                 | Rain on glass and roof, louder under a thin roof (the box room, a market stall, a bus shelter) |
| Storm       | Downpour layer. Wind beds. Thunder (below)                                                                                                              | Rain on the roof, thunder low-passed                                                           |
| Wind        | Three wind beds by `windMps` (under 4, 4 to 9, over 9). Gusts become more frequent as wind rises. Trees, flags and loose signs rattle at their emitters | A whistle at windows, only above 9 m/s                                                         |
| After rain  | Drips from awnings and trees while `wetness` > 0.3. Birds come back louder for 30 sim minutes                                                           | Drips from the gutter outside the window                                                       |
| Fog         | The bed loses its top (a 6 kHz low-pass). Distant emitters drop faster. A foghorn on the waterfront                                                     | Unchanged                                                                                      |
| Hot         | Cicadas (Saltmere), a still heat bed, AC units louder                                                                                                   | Fans and AC louder                                                                             |
| Snow, sleet | Section 5, Whitepine. Footsteps crunch. Sleet gets a slushy layer                                                                                       | A quiet, muffled room tone                                                                     |

Each layer is weighted by `intensity` and eased, so rain arrives as a
drizzle before the downpour. **Thunder** happens when `lightning` is true.
The strike gets a distance between 0.4 and 6 km and a delay of distance ÷
343 m/s. Its low-pass and the tail length grow with distance, so a near
strike cracks and a far one rumbles. Strikes are never nearer than 400 m.

---

## 8. Occlusion, and going indoors and out

There are no ray casts. They cost frame time a phone does not have, and the
world is already split into places. The approximation uses three numbers.

1. **Same zone:** open. The sound is only attenuated by distance.
2. **Through a wall:** a sound from another zone (the street heard from
   Flat 3B, a club heard from the pavement) plays at the zone's
   `insulation` gain, through a low-pass at 700 Hz.
3. **Through an opening:** each door and window that a lane marks as a
   **portal** opens this up. The closer the listener is to an open portal,
   the more of the other side comes through. The gain rises to 0.8 and the
   low-pass rises to 6 kHz when standing in the doorway.

```ts
// content (item 2): the numbers, tuned by ear
export const OCCLUSION = {
  wall: { gain: 1, lowpassHz: 700 }, // multiplied by the zone's insulation
  closedDoor: { gain: 0.3, lowpassHz: 1_000 },
  window: { gain: 0.45, lowpassHz: 1_800 },
  openDoor: { gain: 0.8, lowpassHz: 6_000 },
  portalReach: 4, // metres over which a portal opens up
} as const;
```

**Indoors to outdoors.** Places are separate scenes, so the street does not
exist while you are in Flat 3B. Its sound does. Each interior plays its
`outside` district's bed through its walls. A window or the balcony door
works as a portal, so standing on the balcony brings the street in, as the
flat's room blend does today. Walking out through a door: the interior's
beds fade over the crossing's hold time. The street's beds come up from
"through the wall" to open. Nothing restarts, so the loops stay in phase
and nothing clicks.

**A club from outside** is one example. The club's music emitter stands at
its door, the low-pass opens as the player nears the queue, and passing the
bouncer crosses into the club zone, where the same music is the full mix.

---

## 9. Spatial audio

**Where the listener is.** The listener stands at the raccoon's head and
faces the way the camera faces. Distance is measured from the character, so
zooming the camera out, or using the overhead view, does not silence the
street. Left and right still match the screen, so a car crossing from left
to right is heard that way. When the camera swings round, sounds move
around the head. This is the usual setup for third-person games. Decision
D-S3.

**Panning.** Equal-power panning on every tier. It is cheap and stable on
phones. HRTF can come later for the four nearest emitters on desktop's high
tier, if a measurement says it is worth the cost.

**Distance.** The inverse distance model, cut off at `maxDistance`. Emitters
come in classes, so lanes pick a class instead of tuning curves:

| Class  | Ref (m) | Max (m) | Rolloff | Priority | Examples                                                    |
| ------ | ------- | ------- | ------- | -------- | ----------------------------------------------------------- |
| tiny   | 0.8     | 10      | 1.2     | 2        | Till beep, kettle click, monitor beep, card lock            |
| small  | 1.5     | 16      | 1.0     | 3        | Fan, AC indoor unit, fryer, tap, espresso machine           |
| medium | 2.5     | 28      | 1.0     | 4        | Door, shop bell, vendor, AC outdoor unit, radio in a window |
| large  | 5       | 70      | 0.9     | 5        | Car engine, bus, crossing beeps, a club's door, the crane   |
| huge   | 20      | 600     | 0.7     | 6        | Ferry horn, jet, siren, the school bell                     |
| area   | box     | +20     | 1.0     | 4        | Fountain, stream, a shoreline segment, a crowd, the lake    |

An **area** emitter measures distance to the nearest point of a box or a
line, not to a point, so a shoreline is heard along its whole length.

**Voice cap and pooling.**

- Voice cap: phone tier 20, tablet 28, desktop 40. Per bus inside it: beds
  8 (allowing for a cross-fade), music 2, world 24, voice 3. The tier
  comes from Lane 2's quality tiers (`perf/AdaptiveQuality.tsx`).
- **Virtual emitters.** A lane can register a thousand emitters, and only
  the audible ones hold a voice. Every 0.2 s the engine scores each emitter
  within its `maxDistance` plus a 5 m margin, using its expected gain times
  its priority. The best ones up to the cap get voices; the rest stay
  virtual. A virtual loop keeps its playhead (time keeps passing for it),
  so when it gets a voice back it resumes at the right point and fades in
  over 150 ms.
- **Stealing.** A new one-shot that beats the weakest playing voice takes
  that voice, which fades out over 60 ms. Otherwise the one-shot is
  dropped. Dropping quiet one-shots on a busy street is correct behaviour.
- **Pooling.** Buffers are decoded once per file and shared. Source nodes
  are cheap and made per play. Panner and filter chains are pooled and
  reused, so there is no garbage per footstep.
- **Cost.** The listener updates once a frame: one write per AudioParam,
  no allocation. Scoring runs at 5 Hz. There is no `useFrame` per emitter;
  lanes hand over a position getter, and the engine reads them in one loop.

---

## 10. Music

| Where                       | What plays                                                                                 | Bus   |
| --------------------------- | ------------------------------------------------------------------------------------------ | ----- |
| Title, menus, pause         | The theme (as today)                                                                       | music |
| At home                     | The home's own radio: the calm bed today, now heard in the home only, from the living room | music |
| Out of doors, public places | **No score.** The city plays. Music comes from world emitters only                         | world |
| Story mode                  | One short cue per district, layered over the city (STORY-SOUND §2, decision D-S2)          | music |
| Clubs, bars, lobbies, shops | Each venue's own music from its speakers                                                   | world |

**Every venue has its own identity.** Each club gets its own tempo, key and
style (Lane 13 names them), so two clubs never sound like one loop.
**Original only:** music is either made by us (written and rendered with
our own tools, then logged as ours) or a properly licensed track whose
licence file is kept in the repository. It is never a recognisable song,
never named after a real artist, and never a remix of someone's track.

**How a long set fits the budget.** A minute of decoded stereo audio takes
about 23 MB, which a phone cannot hold for six venues at once. So:

- **Stems, not tracks.** A club's music is four short loops: drums, bass,
  chords and a top line, eight bars each. A bar-synced sequencer brings
  stems in and out on the bar, so a 16 s loop plays as a set that changes
  for minutes without repeating. The crowd cheers when the drums come back.
- **Streamed when long.** Anything over 20 s (the theme, a lobby playlist)
  streams through a media element routed into the graph
  (`createMediaElementSource`), so it is never decoded whole. The bus gain
  still controls it, which matters on iPhone, where a media element's own
  volume cannot be set. Two such elements are primed inside the unlock tap,
  so a later stream is allowed to start.

---

## 11. The budget: download, memory and CPU

**Download.** The first load for the whole game is under 8 MB
(`CLAUDE.md` §3, §9). Audio's share of it is **1.2 MB at most**: the title
theme, Flat 3B, Number 14's common parts, Market Row and the footsteps.
That is the "first street" pack. Today it is about 1.5 MB as MP3. Two
steps bring it under the cap in both formats:

- the Opus re-encode in item 4, about a third smaller;
- a split for the MP3 fallback. Only what plays in the first ten seconds of
  play is fetched before the game starts: the theme, the flat's room tone,
  the footsteps and the doors. The rest of the flat and the street load in
  the background straight after.

- Every other zone's sounds load as that zone's **pack**, ahead of need:
  when the player is within 60 m of a portal into the zone, when a journey
  to it is confirmed, or when "Go here" is confirmed on the map. A zone
  never waits for its pack to load: a bed that has not arrived fades in
  when it lands.
- A pack unloads when the player is two zones away and nothing in it has
  played for 60 s.
- A test adds up the first-street pack's bytes and fails above 1.2 MB.
  A second test checks that every sound id has a file and every file is in
  `ASSETS.csv`.

**Formats.** Each file is encoded twice: **Opus in WebM** and an **MP3**
fallback. Howler picks the first format the browser says it can play.
Beds and one-shots are mono. Wide outdoor beds and music are stereo.

| Class             | Opus           | MP3 fallback                   |
| ----------------- | -------------- | ------------------------------ |
| One-shots         | mono 32 kbps   | mono 32 kHz, 48 kbps           |
| Beds, spot loops  | mono 24 kbps   | mono 32 kHz, 32 kbps (today's) |
| Wide outdoor beds | stereo 40 kbps | stereo 44.1 kHz, 56 kbps       |
| Music and stems   | stereo 64 kbps | stereo 44.1 kHz, 96 kbps       |

**Loops are seamless.** MP3 adds encoder padding, which leaves a gap at the
seam. The intake script records each file's exact sample length in the
manifest. The engine sets `loopStart` and `loopEnd` from those numbers, so
an MP3 loop is cut where the audio really ends. Opus handles its own
pre-skip.

**Decoded memory.** The browser decodes to 32-bit float at the context's
rate, so 16 s of mono costs about 3 MB in memory whatever the file size.
Caps for decoded audio held at once: phone 32 MB, tablet 48 MB, desktop
96 MB. Buffers that are not playing are evicted, oldest first. Beds stay
12 to 20 s long. Variety comes from the time and weather layers and the
scattered life, not from longer loops.

**CPU.** One update a frame (the listener), one 5 Hz loop (scoring,
occlusion, zone blend) and one 1 Hz loop (scatters and time layers). The
audio engine has no per-frame React state and no per-emitter
`useFrame`. When the tab is hidden, the audio context is suspended, as the
renderer pauses (`perf/PauseWhenHidden.tsx`). It resumes when the tab is
visible again. If iPhone needs a gesture to resume, the next tap does it.

---

## 12. Decisions (also in `docs/DECISIONS.md`, 14 December, late night)

- **D-S1. One tune under all play is retired.** The calm bed becomes the
  home's own radio, heard at home only. Out of doors the city is the music.
  Why: "do not play the same ambient loop everywhere", and a score that
  follows the player covers exactly the place sound this lane exists to
  make. The menu theme stays.
- **D-S2. Story mode's score is one cue per district.** STORY-SOUND §5 left
  this to the founder. On 14 December he handed big decisions to us, and
  per district was the recommendation. Why: a single journey cue is learned
  in three trips, and the district cue reinforces the place.
- **D-S3. The listener is at the raccoon's head and faces the camera.** Why:
  the overhead and wide cameras would otherwise silence the street, and
  left and right must still match the screen.
- **D-S4. Announcements are a chime plus a subtitle, never a voice.** Why:
  a global game with a voice that speaks one language has to pick a
  country.
- **D-S5. Opus with an MP3 fallback, normalised to a loudness per class.**
  This adds no new dependency: ffmpeg in the intake tool, howler in the
  client.

---

## 13. Licences and sources

- **CC0 first.** CC-BY is accepted only with the credit in `CREDITS.md`.
  Music is original or properly licensed, with the licence file kept.
  Sources are listed in `docs/SOURCES.md` (Kenney audio, Freesound per file,
  Sonniss GDC bundles, OpenGameArt per file, Pixabay, Mixkit). The three
  libraries already in use are in `CREDITS.md`.
- **The licence is read on the exact page the file comes from**, at the
  time of download, and the page URL goes in `ASSETS.csv`. A pack's licence
  does not cover a file re-uploaded somewhere else. No licence, no
  download.
- **Never** audio from a game, film, advert or broadcast. Never a
  recognisable song or sample. Never a voice saying words. Never a sound
  that is a brand's (a phone maker's ringtone, a chain's jingle, an
  operating system chime).
- **Our own synthesis is logged too.** `ASSETS.csv` gets a row for each file
  `make-sounds.ts` writes, with "ROOMATE original" as the source. Six such
  files are missing today (section 16).
- **The intake script** (item 4) does every step in one command: trim,
  fade the edges, make loops seamless, normalise to the class target,
  encode Opus and MP3, record the sample length, and write the
  `ASSETS.csv` row and the `CREDITS.md` line. A file without a licence
  field is refused.

---

## 14. The API other lanes call (built in item 2)

Lanes say **where** a sound is and **when** it happens. Lane 16 says what it
sounds like and how loud it is. A lane never sets a gain on the bus.

```ts
import { registerEmitter, playAt, useSoundEmitter, useSoundZone, announce } from '../audio';

// A looping emitter on a world object: a fryer, an AC unit, a club door.
const fryer = registerEmitter({
  sound: 'fryerSizzle', // a SoundId; its level and class come from content
  at: () => fryerPosition, // read by the engine at 5 Hz; no per-frame work for the lane
  zone: 'restaurant-chicken', // for occlusion; defaults to the current zone
  loop: true,
});
fryer.setActive(open); // e.g. only while the place is trading
fryer.setGain(0.7); // a state of the object (fan speed 2 of 3), not a mix level
fryer.dispose();

// The React form, for an R3F object: reads the object's world position.
useSoundEmitter(meshRef, { sound: 'acHum', loop: true, active: acOn });

// A one-shot in the world: a door, a car horn, a ball bounce.
playAt('doorOpen', { x, y, z });

// Interiors and sub-areas say which zone the ear is in.
useSoundZone('mend-ward');

// A PA chime in a zone (the subtitle chip is the caller's).
announce('terminal-airside');
```

- **Weather:** Lane 2 calls `setWeatherAudio(weatherNow)` whenever the
  weather ticks. Until `WeatherNow` exists, the engine reads today's
  `weatherOnDay`.
- **Portals:** a lane marks doors and windows with
  `registerPortal({ from, to, at, open })`.
- **Vehicles:** Lane 12 registers an engine emitter per car and sets its
  rate and gain from speed and throttle (`setRate`). Lane 16 provides one
  engine set per vehicle kind.
- **Crowds:** Lane 17 calls `setCrowdDensity(zone, share)`, and the walla
  bed and the footstep scatter follow it. Individual pedestrians get no
  emitters except the ones near the player.
- **Character actions:** footsteps take the footwear as well as the
  surface. **Barefoot pads are the default**, with slippers and shoes when
  worn (Lane 3 / Lane 6 provide the footwear state). Sit, lie, pick up and
  the chores keep `VerbSounds`.

Existing calls (`playSound`, `loopSound`, `fadeSoundGain`, `playMoment`)
keep working, routed to the right bus. Callers move to the new API as their
lanes touch them.

| Lane | Gives Lane 16                                                                            | Gets                                               |
| ---- | ---------------------------------------------------------------------------------------- | -------------------------------------------------- |
| 1    | The Mend's and the terminal's sub-zones, check-in and security events, flight phases     | Ward, terminal and cabin zones; announcement chime |
| 2    | `WeatherNow`, district outlines, cover volumes (awnings, shelters), tree clusters, water | Weather layers, district beds, area emitters       |
| 3    | Footwear, the listener's head position, camera yaw                                       | Footsteps by surface and footwear; action foley    |
| 7    | Device states (fan speed, AC, TV) and their objects                                      | Device emitters                                    |
| 11   | Venue kind and trading hours, door positions                                             | Shop, restaurant and café zones and emitters       |
| 12   | Car positions, speed, throttle, doors, horns                                             | Engine sets, pass-bys, doors, horns, wet tyres     |
| 13   | Each club's identity (tempo, style), door, booth, drop moments                           | Club music stems, bass through walls, crowd        |
| 14   | Train and bus positions, station boards, door events                                     | Rail, platform, bus and terminal sound; chimes     |
| 15   | The destination registry (zone per place), journey confirmations                         | Pack prefetch on "Go here"                         |
| 17   | Crowd density, animals, vendors, workers                                                 | Walla, birds and animals, vendor emitters          |
| 18   | Activity events (ball, splash, whistle)                                                  | Court, pool and beach sound                        |

---

## 14b. How to add a sound, and how to place it (built, 14 December)

For Lane 29 (the catalogue) and every lane that makes noise. The engine is
`apps/client/src/audio/engine/`; its tuning and the zone registry are
`packages/content/src/soundscape/`. Nobody sets a bus gain by hand.

### Add a sound

1. **The file.** Mono MP3 under `apps/client/public/assets/audio/<name>.mp3`
   (several takes: `<name>-1.mp3`, `-2`, `-3`). Kebab-case, no brand or game
   names. Beds and loops 12 to 20 s and seamless; one-shots trimmed tight.
   Until the intake script (item 4) lands, encode as today's set: 32 kbps
   beds, 48 to 64 kbps one-shots.
2. **The licence log.** One row in `ASSETS.csv` (file, the exact download
   page URL, licence, author, tool, date, bytes). CC0 first; CC-BY also gets a
   line in `CREDITS.md`. No licence on the page, no download. Our own
   synthesis: a recipe in `tools/audio/make-sounds.ts` and "ROOMATE original".
3. **The level.** An entry in `AUDIO_LEVELS` (`packages/content/src/audio.ts`),
   camelCase id, 0 to 1. This key _is_ the sound's id everywhere. Optional
   pitch spread in `AUDIO_PITCH_SPREAD`.
4. **The file and channel.** One line in `SHAPES` in
   `apps/client/src/audio/sounds.ts`: `{ file: 'name', channel }`, or
   `takes('name')`, plus `loop: true` for a loop. Channel picks the slider:
   `ambience` (beds and scattered life), `sfx` (the world bus: foley,
   emitters, one-shots), `music` (the theme only; venue music is world sound
   from a speaker). There is no `ui` channel: controls make no sound, and a
   test keeps it that way. `sounds.test.ts` checks every id has a file.

### Place a sound

**In a zone** (`SOUND_ZONES` in `packages/content/src/soundscape/zones.ts`):

- **Bed** (a loop under a place): `{ sound, gain, hours?, weather?, drive?, input? }`.
  `hours: [from, to)` on the sim clock, wrapping midnight when `from > to`.
  `weather: 'wet' | 'dry'`. `drive`: `'crowd'` (the street's crowd curve,
  never silent), `'stalls'` (crowd squared, gone at night), `'rain'`, `'wind'`,
  or `'constant'`. `input`: a live number a scene sets with
  `setSoundInput(key, value)` (the flat's room blend).
- **Scatter** (life over the bed, at random moments): `{ sound, hours, gap,
gain, rate, weather?, drive?: 'wind' }`. `gap` is seconds between two;
  `gain` and `rate` are ranges. Keep gains at 0.6 or under.
- **Fixed emitter** (at an object): `{ id, sound, at: {x, y, z}, cls, gain?,
loop?, pulse?: { first, every: [lo, hi] } }`. `cls` is the distance class:
  `tiny` (till beep), `small` (fan), `medium` (door), `large` (engine),
  `huge` (ferry horn), `area` (a box: fountain, shoreline).
- **Portal** (a door or window to another zone): `{ id, to, kind:
'openDoor' | 'window' | 'closedDoor', x: [a, b], z: [a, b] }`.
- **A new zone**: add its id to `SOUND_ZONE_IDS`, its entry to `SOUND_ZONES`
  (an interior names `outside` and `insulation`), and map its place ids in
  `zoneOf` (`audio/engine/rules.ts`). `rules.test.ts` fails if any zone names
  a sound the set does not have or is silent at any hour.

**From a scene, at run time** (`import { ... } from '../audio'`):

```ts
const fryer = registerEmitter({ sound: 'fryerSizzle', at: () => pos, cls: 'small', loop: true });
fryer.setActive(open);
fryer.setGain(0.7);
fryer.dispose();
useSoundEmitter(meshRef, { sound: 'acHum', loop: true, active: acOn }); // R3F object
playAt('doorOpen', { x, y, z }, { cls: 'medium' }); // one-shot in the world
useSoundZone('mend-ward'); // a sub-zone while mounted
registerPortal({ to: 'market-row', kind: 'window', x: [a, b], z: [c, d] });
setWeatherAudio({ rain, windMps, crowd }); // Lane 2, once WeatherNow lands
announce('the-mend'); // the zone's chime, ducked
```

**A club** (Lane 13): its music, cheers and the bass through its walls
come from one call in the club's scene, with the booth and the street door
as boxes in the scene's metres. The stems, tempo, set and insulation are in
`CLUB_SOUNDS` (`soundscape/clubs.ts`); the quarter and each club are zones
(`lampside`, `deep-end`, `thin-air`), named with `useSoundZone`:

```ts
useSoundZone(insideClub ? 'deep-end' : 'lampside');
const rig = registerClubRig('deep-end', {
  speakers: () => boothPosition,
  door: { x: [a, b], z: [c, d] },
});
rig?.dispose(); // when the scene unmounts
```

**Night beds:** a district's night is its own bed in its own hours, never
the day bed turned down. Give the day bed `hours` that end in the evening
and the night bed `hours` that start an hour before; each time layer fades
over `layerFadeHours` at both ends, so they cross-fade.

Every emitter is virtual until it is loud enough to win one of the tier's
voices (phone 20, tablet 28, desktop 40). Check placement with
`window.__roomateSound()` under `?debug=1`: zone, zones heard through the
walls, each bed's level, voices against the cap, the tick's cost.

---

## 15. Acceptance

Each item is a test or a recorded listen with the probe numbers in the
hand-back.

1. Walking from Flat 3B down the stairs and out to Market Row changes the
   bed at each crossing, with no gap and no click. The audio probe shows
   one zone at a time and fades that overlap.
2. Market Row at 12:00 and at 03:00, dry and wet, gives four different
   mixes. The probe lists different beds and layers for each.
3. Standing in Fairlight Square plays a street bed (today it plays only
   birdsong and crickets).
4. Inside Flat 3B in rain: rain on glass, the street low-passed. On the
   balcony: the street open.
5. With 200 emitters registered on a street, the playing voice count stays
   at or under the tier cap. The voice allocator is unit tested.
6. A car passing left to right pans left to right, at the raccoon and with
   the camera turned 180°.
7. Mute gives zero output. Each slider moves only its own bus.
8. No control makes a sound: a unit test checks that the `ui` bus has no
   sounds and that `FEEDBACK` keeps sound only for `coin` and `goal`. An
   end-to-end test taps through the HUD and the menus and the probe's
   `played` count does not move.
9. A hidden tab suspends the context, and coming back resumes it.
10. The first-street pack is under 1.2 MB, and every file is in
    `ASSETS.csv`.
11. Two clubs side by side play at different tempos, and outside each club
    its bass is low-passed until the door.

---

## 16. Leftovers found in the survey (listed in `docs/TODO.md`, Lane 16)

1. One music bed (`musicPlay`) plays under all of play, everywhere. Venue
   music (`tone-venue-music`) is the title theme's own source.
2. The street bed only plays when the place id is exactly Market Row.
   Fairlight Square, the Mend corner and the shop forecourts get birdsong
   and crickets but no street.
3. There is no positional audio. The Mend fakes distance from `x`, and
   Lane 2's device sounds (`lane2-homes-b`) fake it by hand.
4. There is no voice cap and nothing unloads. Every Howl built stays
   decoded for the whole visit.
5. Four separate drivers (`useCityTone`, `useAmbientLife`, `RoomTone`,
   `WardTone`) write bed gains on their own timers, with ramps on 40 ms
   intervals.
6. Ambience rides the music slider, and there are no ambience or voices
   sliders.
7. Footsteps are shoe recordings, but the raccoons are barefoot by default.
8. Crossing a door plays `fridgeOpen`, the lift plays the interface's hour
   ding, and stairs play a single running step (`PlaceTransition.tsx`).
9. The market's "stall calls" and the venues' voices are recorded laughs.
   There is no crowd walla.
10. `AmbientScene` has four values, while the designs ask for `home`,
    `residential`, `school`, `airport` and `cabin`.
11. Weather sound has three states and one rain layer: no wind bed, no
    thunder, no rain on the roof in venues.
12. MP3 only. Loops can gap at the seam (encoder padding).
13. Six synthesised files are missing from `ASSETS.csv`: `call-chime`,
    `monitor-beep`, `story-beat`, `story-next`, `story-arrive`,
    `tone-ward`.
14. Story mode's score (layer 4) was waiting for a ruling. Now decided:
    D-S2.
15. `tone-balcony` and `tone-street` come from the same recording.
16. The audio keeps playing in a hidden tab.

---

## 17. Build order (this lane's queue)

1. **This map.** Done.
2. **The engine:** the zone registry in content, the bus graph, the
   listener, emitters with virtual voices and the cap, occlusion and
   portals, the weather input, the probe, and the tests. Fold the four
   drivers into it. Leftovers 2 to 6, 8, 10 and 16.
3. **Fill:** the first street, Flat 3B and the Mend at the new level
   (walla, barefoot steps, the street bed everywhere outdoors, door and
   lift sounds, wind and rain layers). Then each district and venue as its
   lane lands it.
4. **Intake:** the one-command script (trim, loop, normalise, Opus and
   MP3, sample lengths, `ASSETS.csv` and `CREDITS.md`). Re-encode the set.
   Leftovers 12 and 13.
