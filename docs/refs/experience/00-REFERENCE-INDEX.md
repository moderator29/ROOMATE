# The experience references — what each one teaches

Fifteen images from the founder, 9 December. They are references for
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

## The six lessons that repeat across the set

Ranked by how many references show them, because a thing that appears
in nine pictures from nine different products is not a style choice.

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
