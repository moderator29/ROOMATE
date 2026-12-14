# The honest platform audit — 2026-12-09

> The founder, 9 December: _"get one agent check entire platform and be very
> honest don't just think what we have is okay"_ and _"research if it's 200
> items or more tell me and get it real"_.
>
> This document answers the first half. `docs/prompts/experience-sheets-brief.md`
> answers the second. **The number is 315 new items, 60 of them already
> specified and 255 still to write** — the fraction and its working are in
> §13 below and in that file's own §0.
>
> Written by a lane that wrote and measured and built nothing. Every claim
> below carries a `file:line`. Where a claim could not be checked in the code,
> it is not here.
>
> **This container has no GPU.** No frame rate appears anywhere in this
> document. Draw calls, triangles, clip counts, file sizes and counts of
> things are what can honestly be measured here, so those are what is quoted.

---

## 0. The four findings that matter more than the rest

The fourth is §11 and it does not fit here because it is good news: **286
lines of personality dialogue and the whole good-moment half of the memory
system are already written, tested, and reachable from nothing.** Read it
with the three below, because it changes what "missing" means on this
project.

### 0.1 The game is not multiplayer, and the deploy command removes it

`CLAUDE.md` line 3 opens: _"3D multiplayer browser life sim."_ The shipped
game has no networking in it at all.

The whole network layer lives behind a second HTML entry, `net.html`, and
that entry is **excluded from the production build on purpose**:

- `apps/client/vite.config.ts:39` — `const withHarness = process.env['ROOMATE_HARNESS'] !== 'off'`
- `apps/client/vite.config.ts:42-45` — `net` is added to the Rollup inputs only `if (withHarness)`
- `apps/client/vite.config.ts:35` — the comment says `build:web` sets `ROOMATE_HARNESS=off` and _"which is the command Vercel runs"_

`NetGame` is reachable from exactly one place — `apps/client/src/net/main.tsx:19`,
the harness page. The game shell (`apps/client/src/app/Router.tsx`) never
imports it; its 31 routes contain no multiplayer route. The flat a player
actually walks in is `apps/client/src/game/FlatGame.tsx`, which has no
`NetProvider`, no `RemoteRaccoons` and no connection.

So the Colyseus server, the reconciliation, the snapshot interpolation, the
gift flow and the join gate are all real, all tested, and all unreachable
from the product. That is not a bug in the networking. It is the gap between
the first line of `CLAUDE.md` and the thing that deploys.

**Status: visually present but not functional — and not even visually
present, because the player never sees the page it lives on.**

### 0.2 Three of the four districts are four lines of data each

The founder's brief asked whether the districts _"differ in content, or are
one experience with different scenery"_. Neither. Three of them do not exist.

`packages/content/src/city/places.ts:341-366` is the whole of Lampside, The
Green and Saltmere: an id, a name, a one-line blurb, an x/z position, a width
and depth, and `status: 'listed'`. No buildings, no venues, no interiors, no
crowd, no arrival point that goes anywhere — `arrival` is `{x: 0, z: 0}` for
all three, which is the middle of Market Row.

Only `SEED_DISTRICT` (Market Row) is generated:
`apps/client/src/world/marketRow.ts:14` — `generateDistrict(MARKET_ROW)` is
called once, on one constant. There is no second call anywhere in the client.

This is _correct per the directive_ — `docs/DIRECTIVE.md` §17 says deeper
before wider and names this exact decision. The honest part is that it means
**ROOMATE has one district, one street, one building, five interiors and
seven shops**, and any document or plan that speaks of four districts is
describing a map legend, not a game.

Interiors that exist, in full — this is the entire set:

- `packages/content/src/apartment/flat-3b.ts` — Flat 3B
- `packages/content/src/building/number-14.ts:187` — ground floor landing
- `packages/content/src/building/number-14.ts:257` — third floor landing
- `packages/content/src/building/number-14.ts:370` — fifth floor landing
- `packages/content/src/city/grocer.ts:335` — The Green Crate

Number 14 has six addressed floors (`places.ts:54-56`: `f0`, `f3`, `f5`
named; `f1`, `f2`, `f4` addressed in the lift at
`packages/content/src/building/lift.ts:47,55,62`) and **three** of them are
built. The lift lists the other three and refuses them with
`LIFT_COPY.notStopping` (`lift.ts:78`). That is honest in the interface and
still means half the building is a button that says no.

### 0.3 There are no social clips and no face, and the founder is asking for a social game

This is the one that should change the next piece of work.

Measured directly out of the glTF files (`node`, JSON chunk, animation and
node names):

| File              | Clips                                                         | Count |
| ----------------- | ------------------------------------------------------------- | ----- |
| `boss.glb`        | idle, walk, run, sit, lie, scrub, reach, stand-use, lean, eat | 10    |
| `billpayer.glb`   | same ten                                                      | 10    |
| `freeloader.glb`  | same ten                                                      | 10    |
| `caretaker.glb`   | idle, walk, stand-use, lean                                   | **4** |
| `cook.glb`        | idle, walk, stand-use, lean                                   | **4** |
| `meterreader.glb` | idle, walk, stand-use, lean                                   | **4** |
| `rider.glb`       | idle, walk, stand-use, lean                                   | **4** |
| `server.glb`      | idle, walk, stand-use, lean                                   | **4** |
| `shopkeeper.glb`  | idle, walk, stand-use, lean                                   | **4** |

Three facts follow, and all three are load-bearing:

1. **No clip in the game is social.** Not one of talk, listen, nod, wave,
   point, laugh, clap, cheer, dance, hug, toast, pose, shrug, recoil. The
   type that names them is closed: `apps/client/src/scene/gait.ts:33` —
   `export type Pose = Gait | AnimHint` — and `AnimHint` is exactly seven
   strings at `packages/content/src/interactions.ts:50`:
   `'stand-use' | 'reach' | 'sit' | 'lie' | 'scrub' | 'lean' | 'eat'`.
   Every one of those is a chore or a posture. The social half of the game
   has no vocabulary at all.

2. **Six of the nine characters cannot sit down.** The civic cast has no
   `sit`, no `lie`, no `run`, no `scrub`, no `reach`, no `eat`. A shopkeeper
   can stand, walk, use something and lean. The reference index's lesson 4
   (four of fifteen references) is _several different things happening at
   once in one room_ — six of our nine characters can do two of them.

3. **The rig cannot make a face.** `boss.glb` has 30 nodes and they are all
   torso and limb bones: `Hips, Spine, Spine1, Spine2, Neck, Head,
HeadTop_End, headfront, Shoulders, Arms, ForeArms, Hands,
HandMiddle4 (one tip each), UpLegs, Legs, Feet, ToeBase, Toe_End`. No
   jaw, no eyes, no brow, no ears, **no tail bone**, no fingers, and
   `morph targets: 0`.

   So "expressive characters" cannot mean expression on the face. It can
   only mean (a) body silhouette from the 28 usable bones, and (b) marks
   drawn above the head. That is _lucky_, because above-the-head is exactly
   what nine of the founder's fifteen references teach
   (`docs/refs/experience/00-REFERENCE-INDEX.md`, lesson 1) — but it is luck,
   not a plan, and it needs writing down before anybody briefs a face.

   One consequence worth naming: the gesture called `tail`
   (`packages/content/src/interactions.ts:240-243`) rotates `Hips` and
   `Spine` in yaw. It is a hip sway with a tail's name on it, because there
   is no tail bone to turn. It works; it is just not what it says.

Mesh cost, for the record, since no frame rate can be quoted: one material,
one primitive, **10,550 triangles, 9,176 vertices** per raccoon. That is
under the 12,000 in `CLAUDE.md` §9 with 1,450 to spare.

---

## 1. The four districts

| District   | Content                                                                                        | Honest status                                 |
| ---------- | ---------------------------------------------------------------------------------------------- | --------------------------------------------- |
| Market Row | one generated layout, 8 blocks, 7 venues, 1 building with 3 of 6 floors, 1 built shop interior | **partially implemented** — the only district |
| Lampside   | `places.ts:341-348`: a name, a line, a position, a size                                        | **missing**                                   |
| The Green  | `places.ts:350-357`: a name, a line, a position, a size                                        | **missing**                                   |
| Saltmere   | `places.ts:359-366`: a name, a line, a position, a size                                        | **missing**                                   |

They are honestly labelled `'listed'` and the map draws them as named tiles
with a reason for being shut, which is the mechanism the world directive
asks for. No complaint there. The complaint is that any plan that counts
them as four districts is counting one.

`DistrictKind` (`packages/world/src/district/types.ts:12-21`) declares seven
kinds — residential, commercial, market, entertainment, business, transport,
recreation. **One is in use.** `entertainment`, `recreation` and `transport`
have a type and no instance, which is where most of the founder's social ask
would live.

## 2. The street

**Working.** It is the strongest thing in the build and it is better than
`docs/STUDY.md` says it is (see §7).

- A generated kit of 25 part types, every one a box, a squashed 20-face blob
  (`dome`) or a wedge: `packages/world/src/district/kit.ts:19-57`.
- Seven street-furniture pieces: `packages/world/src/district/street.ts:535-542`
  — traffic light, bollard, round sign, triangular sign, barrier, postbox,
  hydrant.
- Seven dressing kinds: `packages/world/src/district/types.ts:22` — tree,
  lamp, bench, bin, car, planter, stall.
- Instanced crowd of four kinds over three head shapes, eleven instanced
  meshes: `apps/client/src/world/life/Crowd.tsx:220-230`,
  `packages/content/src/city/crowd.ts:623-704`.
- Traffic, lanes, a parked fleet and a drivable seat:
  `apps/client/src/world/transit/`.
- Weather that reaches the sky, the fog, the lamps, the crowd size and the
  walking speed: `packages/content/src/city/crowd.ts:390-443` (three
  weathers: bright, overcast, rain).

**Not working.** The street has no footsteps. `Footsteps` is mounted in
exactly two places — `apps/client/src/game/FlatGame.tsx:437` and
`apps/client/src/net/NetGame.tsx:116`, both the flat. Walk out of the front
door and the raccoon goes silent on his feet. This is the one half of the
brief's "known" fact that is still true; see §7.1 for the half that is not.

**Draw-call reality, which costs every proposal below.** The street measures
37 by day and 39 at night at 844x390 against a hard budget of 40
(`tests/e2e/lane2-street.spec.ts:24,149`). A batch is keyed
surface+colour+opacity, so **a new colour is a new draw call and a thousand
copies of an existing colour are free.** The street is one call from its
ceiling. Anything new out of doors must reuse a colour already uploaded, or
it does not go out of doors.

Triangles, since a frame rate cannot be quoted: the street draws **419k–445k
by day and 416k–429k at night** at 844x390
(`docs/screens/street/cost-844x390.json`). Nine raccoons at 10,550 each is
95k, so the street's geometry is where the triangles are, and more _copies_
of an existing shape are the cheap kind of growth.

The flat measures roughly 125–139 and **has no published budget at all** —
no file in `tests/e2e/` asserts a ceiling for it. That is a hole: the one
scene with the most room to grow is the one nobody has written a limit for.

## 3. Venues

**Seven, and every one of them sells something.**
`packages/content/src/city/venues.ts:87,120,141,163,188,207,240`: the market
stalls, The Late Shelf, The Green Crate, Second Thread, Nail and Bucket, The
Long Room, The Short Lease.

**There is not one social venue in the game.** No cafe, no bar, no club, no
restaurant, no park, no gym, no cinema, no sports ground. The founder sent
fifteen references about social staging and the game has nowhere to stage
anything. Six of his fifteen are venue interiors; we have one shop interior.

Six of the seven venues are traded at from the pavement, at a counter — only
the grocer has an inside (`places.ts:76-78`, and the single `InteriorDef` in
§0.2). So "enter a venue" is a verb the game has once.

**Status: partially implemented, and entirely commercial.**

## 4. Characters

**Nine rigged characters, three of them playable.** §0.3 has the clip table.

Two separate character systems, at two fidelities, which is a real
architectural fact and not a criticism:

- The rigged glTF raccoons: `apps/client/src/scene/CharacterRig.tsx` (578
  lines), skinned, mixer-driven, gesture-layered.
- The instanced crowd: `apps/client/src/world/life/Crowd.tsx` — capsule
  bodies, split legs and arms for a walk cycle, one of three head meshes,
  a mask band, hair, workwear and a tail scaled to nothing when a kind does
  not have one.

The crowd's only behaviour is `AgentActivity` at
`packages/sim/src/ai/types.ts:15` — **`'idle' | 'walking' | 'using'`**.
Three states for the whole population. Nobody in the city can sit, talk,
watch, queue, react or gather. `docs/STUDY.md` says _"a background character
without a verb is scenery"_; by its own test, the entire crowd is scenery
that walks.

Four crowd kinds exist (`crowd.ts:623-704`): raccoon (weight 30), townsfolk
(44), townsfolk-stout (20), dog (10), folk-tailed (12) — five rows, and the
directive's instruction that a raccoon-only street is unfinished has been
met in the data. **No reference art exists for any of the four non-raccoon
kinds.** The heads were invented in code at
`apps/client/src/world/life/body.ts:696`.

## 5. Animation

Covered in §0.3. The summary, as a count: **10 clips on three characters, 4
on six, 6 non-locomotion gestures** (`interactions.ts:158`: look, scratch,
shift, tail, yawn, notice), **0 social clips, 0 face capability.**

What the social play the founder describes would need, enumerated honestly
in `docs/prompts/experience-sheets-brief.md` §A: about 30 new clips, two of
them transitions (sit-down, stand-up) that the game needs even for the chore
loop it already has — today a raccoon arrives at a chair and is simply in the
`sit` clip on the next frame.

## 6. Audio

**Better than the documents say, and still half-mounted.**

31 files in `apps/client/public/assets/audio/`, totalling about 420 KB. Six
room tones, seven footstep variants, a day grade, and the interface set.

| Layer                              | File                   | Mounted where                                     | Honest status                         |
| ---------------------------------- | ---------------------- | ------------------------------------------------- | ------------------------------------- |
| Footsteps, 4 surfaces, walk + run  | `audio/Footsteps.tsx`  | flat only (`FlatGame.tsx:437`, `NetGame.tsx:116`) | **working indoors, missing outdoors** |
| Room tone, per room                | `audio/RoomTone.tsx`   | flat only (`FlatGame.tsx:438`)                    | working                               |
| Street bed, by hour and weather    | `audio/useCityTone.ts` | the shell (`Router.tsx:205`)                      | **working**                           |
| Rain bed                           | same, `cityTone.ts:66` | the shell                                         | working                               |
| Reverb per room                    | `audio/reverb.ts`      | —                                                 | working                               |
| Interface sounds, 12               | `audio/sounds.ts`      | throughout                                        | working                               |
| Voices, barks, any character sound | —                      | —                                                 | **missing entirely**                  |
| Venue ambience, crowd murmur       | —                      | —                                                 | **missing**                           |
| Music                              | —                      | —                                                 | **missing**                           |

The silence that matters for the founder's ask: **a social game with no
voice at all.** Not speech — a bark, a hum, a laugh pip under a reaction
mark. The speech layer draws bubbles (`apps/client/src/hud/SpeechLayer.tsx`)
and nothing in the game has ever made a sound with its mouth.

## 7. Documents that are not true

The brief said to assume more documents are wrong. Three are.

### 7.1 `docs/STUDY.md` — the scorecard is wrong on three of its seven rows

The table at the end, dated 2026-12-08:

| It says                                                                    | What is actually there                                                                                                                                                                                                                                                           |
| -------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| "Sound — **Not started.**"                                                 | 31 audio files, a bus with per-room reverb and a day grade, footsteps on four surfaces, six room tones, and a street bed driven by the hour and the weather. `apps/client/src/audio/` is 1,180 lines across 15 files.                                                            |
| "City density and traffic — **Weakest.** A kerb, a pavement, one vehicle." | Traffic with lanes (`apps/client/src/world/transit/traffic.ts` → `packages/sim/src/transit/traffic.ts`, 592 lines), a parked fleet, a drivable vehicle, an instanced crowd of four kinds, and seven street-furniture pieces. It is now among the _strongest_ parts of the build. |
| "We have night; we have nothing else."                                     | Three weathers with fog, lamp and crowd-density effects: `packages/content/src/city/crowd.ts:390-443`.                                                                                                                                                                           |

The same file's §A says _"Our street has a kerb and one vehicle"_ and
_"right now our street is a stage set with nothing behind it."_ Both were
true when written and are not true now. A lane briefed off this file would
rebuild things that exist.

**Why it matters:** `CLAUDE.md` §1 item 5 orders every session to read
`STUDY.md` before building. It is currently teaching new sessions that the
street and the sound are unstarted.

### 7.2 `docs/prompts/asset-sheets-brief.md` — the prop counts are stale

- Line 13: _"The sofa in the flat is seven primitives."_ Still true
  (`apps/client/src/scene/props/kinds/living.ts`).
- The briefing I was given said _"~45 object kinds across ~1,300 lines"_.
  The registry has **48** (`apps/client/src/scene/props/registry.ts:22-77`,
  47 kinds plus `mess`, which fans out to 15 states) and `kinds/` is **2,242
  lines**, not 1,300. The file has grown 70% past the number being quoted
  at lanes.
- Line 28: _"222 credits remain and 198 are earmarked for the six civic
  characters."_ The six civic characters are **built and in the repo**
  (`caretaker, cook, meterreader, rider, server, shopkeeper`, all dated
  7 December). The credit sentence is describing a plan that has already
  happened, and nothing in the repo says what the balance is now. Anybody
  reading it will believe there is one hero object of budget left when
  there may be more or none.

### 7.3 The 450-prop brief is 37% delivered and that is nowhere written down

`docs/refs/props/` holds **11 of the 30 sheets** — 01, 02, 03, 04, 05, 06,
08, 09, 10, 11, 13 — plus three marked `HELD-` (civic desk, clinic, school).
So **165 of the 450 items are drawn**, and from those 165 the game has built
48 prop kinds. No document records this. `docs/TODO.md` does not have a line
for it, so a reader of the brief believes 450 things are coming and a reader
of the repo cannot tell which 285 are not.

### 7.4 Two claims made to me this session, checked

Both came from the coordinator, both were offered as verified, and **one of
them is out of date.** Recording it because the standing rule is that a
load-bearing claim is worth nothing until somebody opens the file.

- _"A personality is four numbers of per-hour need drift and nothing else —
  no dialogue, no reactions, no gestures, no behaviour."_ **Half true.**
  The file is four numbers. But `packages/content/src/temperament.ts` is 286
  lines of per-personality dialogue, tone and worth, and
  `packages/content/src/interactions.ts:185-195` already weights the idle
  gestures by personality and is wired. §11.1 has the detail.
- _"`packages/sim/src/ai/memory.ts` holds grievances only: a bounded
  decaying list, with no memory of a good moment."_ **Out of date.** Fondness
  is in that file — `liveFondness`, `fondnessCount`, `addFondness`,
  `hasFondness`, `memoryBalance` at lines 101-150 — and its own comment at
  line 90 says so in the past tense. What is true, and worse, is that
  nothing in the game ever _calls_ `addFondness`. §11.1.

The pattern worth naming: on this project the documents and the briefings
run behind the code, not ahead of it. Four of the five stale claims found
today describe something as missing that has since been built. One
(`asset-sheets-brief.md`'s credit balance) describes something as pending
that has already happened. **Nobody is over-claiming; everybody is
under-reading.** That is a cheaper problem than the reverse and it still
costs a lane a day.

### 7.5 One rule the repo already breaks, for the coordinator to settle, not me

My own brief carried the rule: _"No text, letters, numbers, logos or brands
baked into any geometry — a glyph cut into geometry is a language and a
language is a country."_

The repo cuts glyphs into geometry in two places, on purpose, with a comment
explaining why:

- `packages/content/src/building/neighbours.ts:169-174` — `DOOR_PLATES`:
  `'3A'`, `'3B'`, `'3C'`, `'5C'`, built as blocks by `numberPlate` at
  `apps/client/src/scene/props/kinds/walls.ts:313-343` via `plateGlyph`.
- `packages/content/src/building/lift.ts:89-93` — `LIFT_INDICATORS`:
  `'G'`, `'3'`, `'5'`, built at
  `apps/client/src/scene/props/kinds/building.ts:178,199`. The comment at
  `lift.ts:85-88` argues the case: _"the one place in the building a number
  is worth reading."_

Nothing guards it: `tools/guards/naming.test.ts` reads documents for product
names, and `packages/world/src/neutrality.test.ts` bans countries, cities,
currencies and carriers — neither catches a Latin letter extruded into a
door. So the rule and the build disagree and have for days. **I have changed
nothing.** This needs a decision from the coordinator, because the answer
("Latin letters and Arabic numerals are allowed on an address plate" or
"they are not and the plates come out") changes what the new sheets may ask
for, and I have written the new brief to the strict reading: it asks for no
glyph anywhere.

## 8. Screens

**About 72 screen and screen-part files, 13,819 lines**
(`apps/client/src/screens/`). The router has 31 routes
(`apps/client/src/app/Router.tsx:56-...`) and the comment at line 55 says
_"Every route has one; there is no fallback"_, which checked out.

None of them is a lorem-ipsum shell. I looked for the usual tells — no
"coming soon", no debug strings, `EmptyState` used properly with real
reasons. The screen layer is the most finished part of the product and
`docs/UI-AUDIT.md` can be believed.

Two are honestly named wrong:

- **`LeaderboardScreen.tsx` is not a leaderboard.** It reads
  `useHouseholdTable()` (line 43) and ranks the three roommates of your own
  flat on chores, coins, days and tidiness. There is no other player in it
  and no server call. `docs/DIRECTIVE.md` §6 asks for ranking that is
  _"competitive between players"_. This is a household scoreboard with a
  trophy icon on it. **Status: working as built, mislabelled against the
  directive.**
- **`FriendsScreen.tsx` is a household list.** `useHousehold()` at line 80,
  over `FolkKind = 'roommate' | 'neighbour'`
  (`packages/content/src/relationships.ts:20`). There is no friend in the
  game who is not in your building.

## 9. Multiplayer

See §0.1 for the fact that it is not shipped. What it _would_ synchronise,
if it were, is small and worth knowing before anyone plans on it —
`apps/server/src/rooms/schema.ts` in full:

**Per player:** sessionId, name, characterId, x, z, facing, speed, lastSeq,
level, xp, coinsMinor, openTo, isHost, connected.
**Shared world:** a room code, and **the fridge door** (`FridgeState`:
open, openedBy, closesAt).

That is the entire shared world. Not synchronised: the clock, the weather,
the mess state, the chores, the larder, the needs, any other door, any
object's state, any NPC, anything on the street. Two players in one flat see
the same two bodies and one fridge.

Ten client messages are accepted and all ten are zod-validated
(`HouseRoom.ts:222-348`: move, interact, emote, say, gift, buyVehicle,
reach, report, ping). The server-authority rules in `CLAUDE.md` §8 are kept.
The room is 687 lines and well made. It is simply not a world.

## 10. What is actually working, stated plainly

So this is not read as a list of complaints: the following are finished and
good, and the directive's §17 warning says not to replace them.

- The flat: furnished, lit, dirtiable, cleanable, 48 prop kinds, mess states.
- The generated street, the traffic, the parked fleet, the drivable seat.
- The crowd: instanced, four kinds, hour-and-weather density, routines.
- The economy: `packages/sim/src/economy/` — wallet, banking, history,
  household, safety. Server-resolved prices, integer minor units.
- The screen layer: 31 routes, a real token system, no shells.
- Audio indoors, and the street bed.
- Camera, gait, approach and interaction feel: `docs/FEEL.md` is honest.
- **1,974 tests across 172 files, all passing.** `pnpm typecheck` clean.

The gap is not quality of execution. The gap is that what has been executed
is a chore game in one flat on one street, and the founder is describing a
social world. Those need different art and a different animation vocabulary,
and neither exists yet. That is what the companion brief is for.

---

## 11. Built, tested, and wired to nothing

The brief said not to assume what we have is fine. The reverse is also
true, and this section is the reverse: **three systems the founder is asking
for already exist, are tested, and cannot be reached from the game.** This
is the most valuable finding in the audit after §0, because it is the
cheapest to fix — no art, no design, no new simulation.

### 11.1 The personality-and-memory response engine is orphaned

I was told this session that _"a personality in
`packages/content/src/personalities.ts` is four numbers of per-hour need
drift and nothing else — no dialogue, no reactions, no gestures, no
behaviour"_, and that _"`packages/sim/src/ai/memory.ts` holds grievances
only… with no memory of a good moment"_. I checked both. **Half of it is
right and half of it is out of date**, and the true version is more
interesting than either.

**What `personalities.ts` is.** Correct: four ids, a name, a blurb and four
drift numbers. That file is tuning and nothing else
(`packages/content/src/personalities.ts:27-62`).

**But a personality is not only that file.** Three other things read it:

- `packages/content/src/interactions.ts:185-195` — `GESTURES.byPersonality`
  weights the six idle gestures. A messy raccoon scratches; a hustler cannot
  stand still. **Wired and working.**
- `packages/sim/src/ai/crowd/crowd.ts:238-239` — the drift reaches the
  crowd's needs. **Wired and working.**
- **`packages/content/src/temperament.ts` — 286 lines of written dialogue,
  tone and worth, `RESPONSES` keyed personality × approach, plus
  `TEMPERAMENT` per personality.** This is exactly the "no dialogue, no
  reactions, no behaviour" that was reported missing. It is written.

**And `memory.ts` holds fondness.** `liveFondness`, `fondnessCount`,
`addFondness`, `hasFondness` and `memoryBalance`
(`packages/sim/src/ai/memory.ts:101-150`). The comment at line 90 even says
it in the past tense: _"now that was all memory was: a bounded, decaying
list of complaints."_ So the good-moment half exists.

**Here is the actual problem.** Grep every symbol for a caller outside its
own file and its own test:

| Symbol               | Called from                                  |
| -------------------- | -------------------------------------------- |
| `addGrievance`       | `packages/sim/src/ai/agents.ts` — **wired**  |
| `hasGrievance`       | `packages/sim/src/ai/agents.ts` — **wired**  |
| `adjustRelationship` | `agents.ts`, `ai/crowd/crowd.ts` — **wired** |
| `respondTo`          | **nothing. Its own test, and two comments.** |
| `moodAfter`          | **nothing.**                                 |
| `fondnessFrom`       | **nothing.**                                 |
| `addFondness`        | **nothing but `respond.test.ts`.**           |
| `memoryBalance`      | **nothing but `respond.test.ts`.**           |

`packages/sim/src/index.ts:35` exports the whole of `respond.js` to the
world and no client file, no screen, no HUD and no server room imports it.

**So the honest statement, which is neither the directive's nor the one I
was handed:** the simulation remembers a slight and acts on it; it _can_
remember a kindness and **nothing in the game ever records one**. 286 lines
of personality dialogue are written, tested and unreachable. A roommate has
a temperament, a tone and an answer for every approach, and there is no
approach in the game to trigger it.

That is the right shape of finding for this project. The gap is not that
nobody wrote the system. It is that the system was written and the wire to
the player was never run. Three functions and one screen would turn it on,
and it needs no sheet from either brief.

### 11.2 A roster has five bond bands and no way to see them

`packages/content/src/relationships.ts:22` — `cold | wary | civil | warm |
thick`, with `bondScore`, `bandFor`, `nextBand` and `BOND_MOVERS` behind
them (lines 119-178). `FriendsScreen.tsx` draws the household. Nothing draws
the band as a mark, which is lesson 11 of the reference index and sheet 18
of the new brief.

## 12. The one thing worth building that needs no art at all

Lesson 7 of the reference index (reference 16): _the game states why a
character acted, in one plain line beside the act._

**It needs nothing drawn, and since this audit began another lane has
written the simulation half too.** `packages/sim/src/ai/reason.ts:96` —
`reasonFor(input)` returns a cause and a written line, voiced by the
raccoon's own personality. **Its only caller is its own test.** So the item
is no longer "build it": it is "connect it".

Every input already exists:

- the need that fired: `packages/sim/src/ai/decide.ts` scores from need
  pressure, hour, personality and mood
- the grievance that coloured it: `packages/sim/src/ai/memory.ts`, wired
- the place to put it: `apps/client/src/hud/SpeechLayer.tsx` already
  world-anchors a line over a roommate's head, with a tail pointing at him
  and a queue that steps two speakers apart
- the twelve-word limit: `CLAUDE.md` §6, and `packages/content/src/copy.ts`

So the single most distinctive item in either reference set — the thing that
makes an autonomous character look like it has an inner life rather than a
timer — is **a function that exists, called from a layer that exists.** Zero
art. Zero new simulation. Zero draw calls, because the speech layer is DOM.

This is the fourth orphan on the same list as §11's three, found in the same
hour, and a lane independently reached the same four at commit `d72e5fd`.
**Four written, tested, uncalled systems is not four accidents. It is a
process fact:** on this project a lane finishes the simulation, proves it
with a test, and the wire to the player is treated as somebody else's
half of the work. Nothing in `CLAUDE.md` §9's gate list catches it — a
system with no caller passes typecheck, lint and 1,974 tests. **The gate
that is missing is "name the screen that calls this".**

Every other item in the 315-item manifest is the opposite of this, and that
is why it belongs in the audit rather than in the brief. **If one thing is
done this week, it should be this one.**

## 13. The number, in one place

|                                                         | Items   |
| ------------------------------------------------------- | ------- |
| Already briefed by `docs/prompts/asset-sheets-brief.md` | 450     |
| — of those, drawn and in `docs/refs/props/`             | 165     |
| — of those, built as prop kinds                         | 48      |
| **Genuinely new, not covered by that brief**            | **255** |
| Gross visual material the game needs                    | **705** |

The 255 is 17 sheets of 15, and it is not more props. It is poses, marks,
people, seating modules, staging plates and venue plans — the five
categories the 450-prop brief explicitly does not contain. The working is in
`docs/prompts/experience-sheets-brief.md` §0, including which of the existing
30 batches already cover social-venue _fittings_ (batches 17, 18, 19 and 29
— 60 items) so that nobody briefs them twice.
