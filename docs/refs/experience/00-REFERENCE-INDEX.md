# The experience references — what each one teaches

Twenty-three images from the founder, 9 December, in two sets.
They are references for
**staging, readability and feeling**. They are not art to copy, and no
source product is named here or anywhere in the repository (see
`tools/guards/naming.test.ts`).

These were read one by one by the session that saved them. A lane that
cannot open an image must say so rather than describe it from this file.

**The originality rule.** Our raccoons stay ours. Nothing here changes
the art direction set by `docs/GRAPHICS.md` §0 or the green-flat
references in `docs/refs/`. What we take is *how a moment is arranged
so a player can read it at a glance* — which is a different thing from
how it is drawn.

---

## The six lessons that repeat across the first set (01 to 15)

Ranked by how many references show them, because a thing that appears
in nine pictures from nine different products is not a style choice.
Five more lessons, 7 to 11, come from the second set further down.

### 1. The state of a conversation is drawn ABOVE the head (9 of 15)
Speech bubbles, emoji pips, sticker bursts, little floating icons joined
by threads of light. In every crowded frame, the only reason a viewer
knows who is talking to whom — and whether it is going well — is what
floats over them. Bodies alone never carry it at this camera distance.

**For us:** a reaction layer over the world, not a panel at the edge.
ROOMATE has no emoji in its interface (`CLAUDE.md` §6), so these are our
own drawn marks, in the game's art.

### 2. One performer, a ring of watchers (6 of 15)
The party frames are never everyone doing the same thing. One character
is up on the table, dancing, mid-gesture — and four or five are turned
towards them, reacting. That ring is what makes it read as an event
rather than a crowd.

**For us:** a group activity needs a focal role and a watcher role, and
the watchers need facing and a reaction. Everyone performing at once is
the thing that looks cheap.

### 3. A room is converted by its props, not rebuilt (3 of 15)
Two of the party frames are an ordinary living room — sofa, shelves,
telly — with balloons, bunting, a hanging light and confetti on the
floor. The room is the same room. The props do all the work.

**For us:** this is already how our flat is built (code-geometry props
dropped in through `extras`, the way the mess lane just shipped), so a
party dressing is a set of prop kinds and a flag, not a new scene.

### 4. Several different things happening at once in one room (4 of 15)
In the strongest frames some characters dance while others sit on the
sofa with a handheld, someone queues at a counter, someone reads. Nobody
is idling. A room where everyone does one thing reads as a screensaver.

**For us:** venue occupancy needs a spread of activities, not a crowd
animation.

### 5. Pairs face each other, and the camera sees both (4 of 15)
The conversation frames all put two characters at a slight angle to the
camera, both faces visible, bodies turned in. Never shoulder-to-shoulder
and never one back to the lens.

**For us:** our camera yaw is fixed at 45°, so a two-person interaction
has to choose its anchor pair with that in mind or we photograph a
raccoon's back. This is a real constraint on any talk interaction.

### 6. The social HUD lives on the rails (3 of 15)
Name tags above characters, a thin action strip along one edge, a
currency pip in a corner, a vertical icon rail down one side. The middle
is always the world.

**For us:** exactly `CLAUDE.md` §3 — controls on the edges, the middle is
the game. The references agree with the rule we already have.

---

## The register

| # | File | What it teaches | ROOMATE system | Do not take |
|---|---|---|---|---|
| 01 | `01-street-golden-hour-density.png` | A street at low sun: long shadows, people at many distances doing different things, dogs, prams, benches, bins. Density without clutter. | District crowd, street dressing, hour lighting | Photoreal rendering; the architecture |
| 02 | `02-evening-terrace-pair-dance.png` | Two characters close, holding hands, mid-moment — with the party continuing behind them, unbothered. The private beat inside the public one. | Paired interactions; venue background life | The character art and proportions |
| 03 | `03-cafe-table-conversation-threads.png` | Conversation drawn as light threads between people with icons riding them. The clearest statement in the set of "show the connection, not just the faces". | Reaction layer; group conversation state | The illustrated style; the emoji themselves |
| 04 | `04-outdoor-party-one-performer-many-watchers.png` | One character on a table, arms up, confetti; others watching and reacting. Lesson 2 in its purest form. **Contains a real drinks-brand can — nothing from this frame may be modelled.** | Party activity; focal + watcher roles | Everything drawn in it; the branded prop above all |
| 05 | `05-stylised-cafe-interior-crowd.png` | A venue interior full of avatars, flat bright palette, menu board, counter, soft seating in bays. | Venue interiors; seating bays | The palette (ours is `GRAPHICS.md`); the interface |
| 06 | `06-garden-venue-three-quarter-camera.png` | An outdoor venue read from a fixed three-quarter camera at distance — tables, parasols, a cluster of characters mid-gathering, all legible when small. | Our own camera; outdoor venue layout | The building style; the vegetation |
| 07 | `07-living-room-dressed-for-a-party.png` | An ordinary living room converted: balloons, hanging light, confetti underfoot, some dancing, some seated. Lesson 3. | Party dressing of the flat | The room's own furniture and art |
| 08 | `08-terrace-shift-nametags-and-action-bar.png` | A work shift as a social scene: name tags, mood pips over heads, a strip of actions along the bottom edge with a count on one. | Venue work; action strip; name tags | The interface layout verbatim; the pip art |
| 09 | `09-bedroom-party-reaction-stickers.png` | Reactions as drawn sticker bursts rather than icons, in a small room, top-down. Shows reactions can be art and still read small. | Reaction layer in our own art | The sticker drawings |
| 10 | `10-cafe-interior-many-parallel-activities.png` | A venue where a dozen characters each do something different at once. Lesson 4. | Venue occupancy spread | The character art; the fittings |
| 11 | `11-party-room-speech-bubble-and-emoji.png` | A spoken line in a bubble and separate emoji reactions from onlookers — two different marks doing two different jobs. | Speech vs reaction, kept distinct | The avatars; the emoji set |
| 12 | `12-group-portrait-staging.png` | Characters arranged deliberately for a group photograph — varied poses, varied heights, all facing out. | The photo interaction's posing | The avatar art entirely |
| 13 | `13-one-room-several-different-activities.png` | Dancing in the middle, two on the sofa with handhelds, a lamp and a telly — the room is doing four things. Lesson 4 again, in a flat like ours. | Flat party; simultaneous activities | The furniture designs |
| 14 | `14-mobile-social-hud-side-rail.png` | A phone social HUD: a vertical icon rail on one edge, counters along the top, a spoken line over a character. | Our side rail and top strip | The layout verbatim; the banner; the art |
| 15 | `15-corner-cafe-pairs-facing.png` | Two pairs at two tables on a street corner, each pair facing each other, warm light, one awning. Lesson 5 at the smallest scale. | Street-corner venues; two-seat tables | The clay-render look (`GRAPHICS.md` §0 forbids it) |

---

## Eight more, 9 December — references 16 to 23

A second set from the founder. Seven of the sixteen he sent were
screenshots of his own brief, not game references, so they are not
saved here. These eight are. **Three of them teach something the first
fifteen did not**, and one is the closest match to our own art style of
anything received so far.

### 7. The game says WHY a character did something (16)
A panel in the world, beside the act itself, giving the *reason* in one
plain sentence — the motive, not the mechanic. Not a tooltip, not a log
line: a short piece of writing that makes an autonomous character look
like it has an inner life rather than a timer.

**For us:** when a roommate acts on their own, a one-line reason can
surface with it. We already hold everything needed — `packages/sim`
drives the need that fired, and `packages/sim/src/ai/memory.ts` holds
the grievance that coloured it. Nothing new has to be simulated; the
reason is a *reading* of state we compute already. Twelve words or
fewer, `CLAUDE.md` §6. This is the cheapest distinctive thing in either
reference set, and it serves "the city is alive" more directly than any
amount of extra animation.

### 8. Interaction choices are chips in the world, beside the pair (17)
A short vertical stack of small pills floating next to the two
characters — each one a thing you could say or do. The world stays
visible behind them. No full-screen panel, no modal, no sheet.

**For us:** this is `CLAUDE.md` §3 stated by someone else's art
department. A phone in landscape is 390 pixels tall and the middle of
the screen is the game. A chip stack anchored to the pair is the only
interaction menu shape that obeys that rule. It also solves lesson 5's
constraint: at our fixed 45° yaw the chips sit in the open ground on
the camera side of the pair, where nothing occludes them.

### 9. A mark on the floor under an active character (18)
Under each dancer, a bright burst on the floor. From a raised camera
the floor is what you can see most of — so the floor is where activity
reads from, not the silhouette.

**For us:** a decal under a character who is mid-activity. We already
have `decal` in `apps/client/src/scene/props/shapes.tsx`. It costs one
instanced colour per state, and `surface|colour|opacity` batching means
every copy after the first is free. This is the single cheapest
readability win available at our camera.

### 10. A live performer gives a venue its reason to exist (21)
In two of these frames the thing that makes a venue a *place* is one
character performing while others face them. Not decoration — a reason
for the geometry to be pointed somewhere.

**For us:** lesson 2 (one performer, a ring of watchers) was already the
second-most-repeated lesson in the first set. These two confirm it and
add the staging: the performer is raised slightly, lit, and placed so
the ring of watchers forms on the camera side.

### 11. The cast line-up: a row of characters, one mark each (22)
A promotional composition, but a useful one — characters in a row, each
carrying exactly one mark that states their relationship state. One
glance, one fact per character.

**For us:** the shape for a roster or relationships screen. One mark per
roommate, drawn in our art, never an emoji (`CLAUDE.md` §6).

### The closest match we have been sent (20)
Reference 20 is a chunky low-poly interior: flat matte surfaces, warm
even light, simple blocky furniture, characters readable as shapes.
**It is nearer to `docs/GRAPHICS.md` than any other image in either
set.** Where a lane is unsure whether an interior upgrade is a quality
improvement or an art-style drift, this is the picture to hold it
against. It is still a reference, not a target to reproduce.

| # | File | What it teaches | Where it lands | Do not take |
|---|------|-----------------|----------------|-------------|
| 16 | `16-the-reason-an-npc-acted-shown-in-world.png` | Lesson 7. A one-line reason shown beside the act. | Roommate autonomy readout | The panel's chrome; the wording |
| 17 | `17-interaction-choices-as-chips-beside-the-pair.png` | Lesson 8. Choices as world-anchored chips. | Social interaction menu | The icon set; the pill art |
| 18 | `18-club-floor-marks-under-each-dancer.png` | Lesson 9. Floor marks under active characters. | Activity decals | The venue; the lighting rig; the crowd art |
| 19 | `19-seated-group-round-a-table-warm-lamps.png` | A seated group round one table, lit by practical lamps on it. | Group conversation staging | The fittings; the lamp designs; the HUD |
| 20 | `20-chunky-low-poly-venue-closest-to-our-look.png` | Closest match to our own art direction. Use as a sanity check, not a target. | Interior quality bar | The building; the props; the characters |
| 21 | `21-a-live-performer-gives-a-venue-its-reason.png` | Lesson 10. A performer is a venue's reason to exist. | Venue focal staging | The instruments; the set dressing |
| 22 | `22-cast-line-up-one-mark-each.png` | Lesson 11. A row of characters, one mark each. | Roster / relationships screen | The avatars; the background; the marks |
| 23 | `23-floating-markers-over-a-place.png` | A place marked from a distance by something floating over it. | District wayfinding | The badge art; the icons |

---

## What a lane must not conclude from these

- **Not an art-style change.** `docs/GRAPHICS.md` §0 governs: this is a
  quality and staging upgrade, never a replacement of the look.
- **Not a reason for emoji.** `CLAUDE.md` §6 stands. Lesson 1 is about
  *a mark above the head*, and ours must be drawn in our own art.
- **Not a licence to model anything seen here.** Reference 04 contains a
  real drinks brand; several frames carry product logos and interface
  furniture. `CLAUDE.md` §12: never anything with a logo.
- **Not a new district.** Market Row first, proven end to end, before any
  of this spreads. That is the founder's own sequencing, 9 December.
