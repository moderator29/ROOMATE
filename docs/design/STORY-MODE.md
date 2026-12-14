# Story mode: the game plays the boring part

**Status:** built, 14 December (Lane 8). Design written 10 December.

- **Built:**
  - the beats and the copy (§3.1);
  - the journey chip and the "Finding people" chip, on one beat ring, on neutral surfaces (§2, §2b);
  - skipping a line, or a whole scene, which always stops at a choice (§3.2);
  - the thrown arc and the ground ring;
  - the raccoon walking itself to a landing on the same street;
  - the story camera's shots, as poses in `apps/client/src/story/cinema/`.
- **Waiting:**
  - Lane 3's camera rig reading those poses;
  - Lane 16's engine for the district cues.
- **Superseded:** the palette note in §2 ("ours is the green reference"). Story screens follow the 14 December neutral base and the new identity as it lands.

---

## 1. The problem, in his own words

He circled two things in his own build:

- **"Finding people"** — a chip with a dot, sitting there while nothing happens.
- **"Fairlight Square"** — a name and a progress bar above the Go button, and
  then the raccoon is simply _there_.

> "when click it should do story mood showing the character moving to places
> flow areas fast quick to find people ... than that button loading and then
> the character find itself there ... it turns to story mood ... just the ai
> version of the character doing stuffs by itself quickly"

A progress bar is an apology for a wait. He wants the wait to **be** the
content: the raccoon goes, on screen, fast, and you watch it happen.

---

## 2. What the reference actually does

The X link is a trailer for a four-player raccoon game, posted by a games
news account. Three of his recordings are the same ~35s trailer caught at
different points (countdowns −0:32, −0:23, −0:10). Frames are saved in
`docs/refs/video/`. Per `docs/world/NAMING.md` the game is not named here or
anywhere else in the repository: we learn the technique, we do not advertise
where we looked. `tools/guards/naming.test.ts` enforces that.

The whole technique is one component, used four times:

| Beat   | State                        |
| ------ | ---------------------------- |
| beat 1 | pending → in progress → done |
| beat 2 | pending → in progress → done |
| beat 3 | pending → in progress → done |
| beat 4 | pending → in progress → done |

Their four beats are a burglary. Ours are a walk across the row — the
technique is the chip, not the crime, and their labels stay theirs.

**The chip.** Centred at the top. Dark translucent fill, white stroke, heavy
drop shadow, chunky rounded type. On its left, a **dashed ring** that fills
clockwise as the beat runs. On completion the fill turns **green**, the ring
becomes a **white tick**, and it flashes once. It then leaves and the next
beat arrives. One chip at a time — which is already our rule.

**The guide.** A thin white **arc** springs from the raccoon to the target and
lands in a **white ellipse on the ground**. Not a line painted on the floor: a
thrown arc, so it reads over clutter and at any camera angle.

**The camera.** Low, wide, behind and slightly beside. It is not the play
camera. It is a camera that has been told where to look.

**The cards.** Full-bleed title cards between sequences: `THE GANG` over the
cast, `THE EXTERMINATOR` over a villain portrait on a red no-raccoons sign.
Chunky outlined caps. This is the same component his locked character roster
needs, so build it once.

### What we are not taking

- Not the art, not the palette (theirs is night blue; ours is the green
  reference, `docs/refs/03`–`06`), not the labels. `tools/guards/naming.test.ts`
  already bans naming reference games and lifting their strings, and their
  beat labels are their verbs, not ours.
- **Not the music.** The bed is 136 bpm, bass-forward and brickwalled —
  trailer music, which is a different job from in-play sound. A trailer bed
  under our game would be exhausting within a minute. What is worth taking is
  the _shape_: the bed ducks and the scene is allowed to speak at each tick.

---

## 2b. Two different waits, one technique

The two things he circled are not the same wait, and that matters:

- **"Fairlight Square"** is a _travel_ wait. We know exactly how long it
  lasts, because the fare screen priced it. The beats can be dealt out in
  advance and the story is guaranteed to land on the arrival.
- **"Finding people"** is a _network_ wait. Nobody knows how long it lasts.
  It may be half a second or it may fail.

So the chip is the same component, but the second one cannot be put on a
timer. It plays beats that each stand on their own — out the door, down the
steps, looking up the row — and holds on the current beat until the room
answers. If the connection fails, the last beat is where the friendly failure
and its retry live, in the raccoon's own voice, rather than a toast over a
frozen scene. The one thing it must never do is tick a beat off that has not
happened: a story that claims to have found people and then does not is worse
than the spinner it replaced.

---

## 3. The design

### 3.1 A journey is a list of beats

`packages/sim/src/travel/journey.ts` already prices and times a journey, and
it is pure. It has `elapsedMinutes` and nothing else — which is why the screen
can only draw a bar.

Story mode adds `packages/sim/src/travel/story.ts`: a journey's minutes split
into **named beats**, derived from the route, deterministic, no RNG.

```
Flat → Fairlight Square, 14 minutes:
  "Out the door"            2 min
  "Down Alder Lane"         5 min
  "Over the tram line"      3 min
  "Into Fairlight Square"   4 min
```

The screen never invents a beat and never times one. It asks which beat is
running and how far through it is, exactly as it asks `journeyProgress` today.
Beat copy lives in `packages/content`, never in the sim — same rule as every
other tuning number.

### 3.2 It is skippable, and it is honest

- **Tap once to skip.** The journey still costs its fare and its minutes; only
  the watching is optional. A cutscene you cannot leave is a punishment, and
  `canCancel` already says a journey in flight cannot be unwound.
- **Seen it once, it shortens.** The first trip to a district plays long. The
  fifth plays two beats. The sim counts the visits; the screen reads the count.
- **It is not a loading screen.** If the destination is ready early the story
  still finishes its beat, and if it is slow the story waits on a beat rather
  than freezing mid-tick.

### 3.3 Landscape, which the reference is not

The recordings are portrait. Our chip sits in the **top centre**, inside the
safe area, and the arc and ground ring live in the world, not the HUD — so
nothing new lands in the middle of a 390 px-tall screen. Controls stay in
their corners and are disabled, not hidden, while a story runs.

### 3.4 Sound

One bed per district, ducked under the beats. Each tick gets its own short
sound; the arrival gets the one with the weight. Sources must be CC0 from
`docs/SOURCES.md` and logged in `ASSETS.csv`. No sound on the skip tap —
that is a control, and controls are silent.

---

## 4. Build order

1. `packages/sim/src/travel/story.ts` + tests — beats, pure, deterministic.
2. `packages/content/src/travel/beats.ts` — the copy, per route.
3. The chip component and the title card, in our art, at the four sizes.
4. The travel camera and the arc.
5. Sound.

**1 and 2 do not depend on his prompt and can be built now. 3 to 5 do:
his images govern how all of this looks, and building it twice is waste.**
