# Story mode: the sound

**Status, 11 December: layers 1, 2, 3 and 5 are done. Layer 4 waits on one
decision from the founder.** The brief it was held for has landed, and he
said _"Don't forget sounds and story mode in all areas and flow."_

| #   | Layer      | State                                                                             |
| --- | ---------- | --------------------------------------------------------------------------------- |
| 1   | **World**  | **Done and wired.** The bed now follows the walk on screen, not just in the data. |
| 2   | **Life**   | Already existed. `AMBIENT_SCATTERS` runs throughout, untouched.                   |
| 3   | **Motion** | **Done, and it needed less than this doc thought** — see below.                   |
| 4   | **Score**  | **Blocked on him:** one cue per district, or one per journey type?                |
| 5   | **Accent** | **Done.** Three sounds, synthesised, 20 KB in all. The skip tap is silent.        |

**Layer 1 is wired, 11 December.** Naming the scene on every beat was the
data half; the other half was that nothing read it. A journey does not move
the player's place id — the raccoon is put down only on arrival — so for the
whole walk the background still thought it was standing in the flat, which
is the one thing this document exists to stop. `apps/client/src/audio/
storyScene.ts` is the handover: a running story says which scene the ear is
in, `useAmbientLife` prefers it to the place, and the cross-fade it already
had does the rest. One value and one line. The city is never muted; the bed
crosses from the stairwell to the street to the market hall as the raccoon
walks, and story mode hands it back on arrival.

**Layer 3 turned out to be already built.** This doc asked for the beat to
name its surface so a stairwell, a pavement and a square floor sound like
three things. They already do, and not because a beat says so: the street
has its own reader, `apps/client/src/world/streetSurface.ts`, which asks
the district's geometry what the ground is and maps paving to the hard step
and tarmac to the dull one. The geometry knowing is better than the beat
knowing, because it is right wherever the raccoon walks and not only on a
route somebody wrote down. **Nothing to do.** The camera-move air is the
one part of layer 3 still outstanding, and it is deliberately not built
yet: story mode has no screen, so there is no camera move to put a sound
under, and a sound nothing plays is dead code.

**What is actually left:** the score, once he rules, and the screen — the
chip, the ring and the turn — which is a lane's work and not sound's.

Original note, 10 December: ready, not wired. Built to drop into the
founder's big brief when it lands, not before.

> "the sounds we would be using on the story mood should be different one
> that blend with it all ... But those ones too should be used in some parts
> ... many different sounds that blend with the stuffs like a motion video
> movies flows particules etc"

---

## 1. The rule this is built on

Story mode does **not** get its own private soundtrack that replaces the
city. It gets a **new layer that sits on top of the city's own sound**, and
the city keeps playing underneath. That is the whole of what he asked for:
a voice of its own, blending, with the existing area sound still used in
parts.

The reason it matters mechanically: a story mode that mutes the world and
plays a cue is a cutscene, and the player feels taken out of the game. One
that keeps the market audible while a cue rises over it is the same game,
moving faster. We already have the world layer — `AMBIENT_BEDS` and
`AMBIENT_SCATTERS` in `packages/content/src/audio.ts`, with hours, weather
and per-event pitch wander. Story mode rides it.

---

## 2. Five layers

Mixed in this order. Each one has a job and may be silent.

| #   | Layer      | What it is                                       | Who owns it                   |
| --- | ---------- | ------------------------------------------------ | ----------------------------- |
| 1   | **World**  | The bed for the area the beat passes through     | exists: `AMBIENT_BEDS`        |
| 2   | **Life**   | The scatter over it — a bird, a shutter, a crate | exists: `AMBIENT_SCATTERS`    |
| 3   | **Motion** | Feet, and the air of the camera moving           | exists in part: `walkCadence` |
| 4   | **Score**  | The story's own cue. New.                        | new                           |
| 5   | **Accent** | The tick on a beat, the weight on arrival        | new                           |

### Layer 1 and 2 — the part he means by "those ones too"

**The world layer changes beat by beat, not journey by journey.** A trip
from the flat to the square passes a stairwell, a row of shops and a square;
each beat names the scene it is in, and the bed crossfades to it as the beat
turns. That is what makes the journey feel travelled rather than skipped —
you _hear_ the row end and the square open up.

This needs one field added to a beat: the `AmbientScene` it passes through.
`AmbientScene` is already `'flat' | 'street' | 'market' | 'venue'`, which
covers every beat written so far.

The scatter keeps running throughout, untouched. It is already random in
timing, gain and pitch, so it will not repeat across a journey.

### Layer 3 — motion

Feet at `walkCadence`, already tuned, already alternating with `offFoot` so
a pair of feet is a pair. Two additions for story mode:

- **Surface.** A stairwell, a pavement and a square floor are three sounds.
  The beat says which, because the beat knows where it is.
- **Air on a camera move.** A short, soft movement of air on each camera
  change — his "motion video movies flows". Low and brief: this is the thing
  that most easily becomes a cheap video-editor whoosh, and the test is that
  you should not be able to name it after hearing it.

### Layer 4 — the score

**One short cue per district, not one cue for story mode.** A single cue
played on every journey is the fastest way to make travel feel like a load
screen again, because the ear learns it in three trips.

Each cue is built to be entered and left at any moment: no intro that must
play, no resolution that must finish. It fades in under the first beat and
out on arrival, on `musicFadeSeconds` (1.6s), which is already long enough
that nobody hears it start.

**It ducks for the accents** on the existing `duckTo` / `duckMs` (0.45 /
420ms) — that is the shape worth taking from the reference trailer: the bed
drops and lets each tick speak.

### Layer 5 — accents

Three sounds, and only three:

- **beat done** — short, dry, confident. Plays as the chip's ring completes
  and it turns. This is the one the player hears most, so it must be small.
- **beat arrives** — the next chip sliding in. Softer than the tick.
- **arrival** — the one with weight, when the last beat lands and control
  comes back. One sound, used once per journey, so it is allowed to be the
  biggest thing in the mix.

**The skip tap is silent.** It is a control, and controls make no sound —
founder's standing rule.

### Particles

His "particules". Particles are _seen_, not heard, with one exception: the
arrival. Anything that sparkles on every beat tick becomes visual tinnitus
on a 390 px screen. One accent, on the landing, matched to the layer-5
arrival sound so the eye and the ear agree.

---

## 3. What has to be true

- **Nothing new in the middle of the screen, and nothing new to carry.**
  Every sound here is short. The budget is the one in `CLAUDE.md` §9: first
  load under 8 MB total. Story audio is loaded with its district, not up
  front, so a player who never travels never pays for it.
- **iPhone.** Audio unlocks on the first tap, on the Play button, as it
  already does. Story mode must never be the first thing that tries to make
  a sound.
- **Muted is a real state.** The whole story must read with the sound off:
  the chip, the ring and the tick carry it. Sound is the second telling, not
  the only one.
- **A journey skipped mid-cue fades, never cuts.** Music that cuts reads as
  a bug — already the rule for the title bed.

---

## 4. Sourcing

CC0 first, from `docs/SOURCES.md`: Kenney audio packs, Freesound (CC0 files
only, or CC-BY with the credit going in `CREDITS.md`), Sonniss GDC bundles,
Pixabay. **Check the licence on the page every time**, and log every file in
`ASSETS.csv`: file, source URL, licence, author, date.

What to fetch, in priority order:

1. The three accents. Smallest, most heard, hardest to get right.
2. Surface footsteps: stair, pavement, interior floor.
3. One district cue, as a pilot, before committing to a set of them.
4. The camera-move air.

Nothing is downloaded until the big brief lands, because his images may
change what the districts are.

---

## 5. What this needs

- One field on a beat: the `AmbientScene` it passes through. Small, and it
  makes layer 1 work.
- The founder's call on **one cue per district versus one per journey type**
  (going out / coming home / going to The Mend). Per district is the
  recommendation; per journey type is cheaper and may be funnier, because
  the walk home from the square could have its own exhausted little theme.
