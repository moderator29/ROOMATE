# ROOMATE — Vision and team brief

Written 2026-12-05 from the founder's newest direction (the ROOMATE app board,
the isometric room references in `docs/refs/brand/`, and the batch 1–10
development blueprint). **Every agent on this build reads this file first.**

Where this file and `docs/VISUAL_TARGET.md` disagree on the *interface*, this
file wins and the older file is corrected. Where they disagree on the *world*,
the green apartment references (03–06) still win.

---

## 1. What we are actually building

A life sim that **feels like a finished, serious game** from the first tap, not
a tech demo with a canvas and two buttons. The player should move through:

> Boot → Title → Home → Create your raccoon → Flat 3B → live, with other people

and at no point think "this is a prototype".

The Stage 0 scope is still one flat and four raccoons. What changes is the
**finish**: a real shell around the game, a real economy of screens, a world
that reads as lived-in, and systems that tick while you watch.

The bar: our demo should stand next to a three-month-live social life sim and
not look early.

### The Clean Demo rule (from the founder, batch 10)

1. Complete Gate 1, the Clean Demo.
2. Get founder approval.
3. Then expand.
4. Expand incrementally.
5. Test existing functionality after every meaningful change.

So: build the **shells** for the bigger game now (screens, data shapes, systems)
and fill them with what Gate 1 needs. Never ship a screen that lies — a shop
with no items says "Opening soon, Season 1" as designed copy, not "TODO".

---

## 2. Brand: the new direction

Taken from `docs/refs/brand/10-roomate-app-board.png`. **This supersedes the
cream-panel interface described in the old `docs/VISUAL_TARGET.md`.**

### Wordmark

`ROOMATE` in heavy extruded rounded caps, warm gold face with a deeper gold
bevel and a near-black outline, a small gold crown on the O. Beneath it,
`Life in the Trenches` on a carved wood banner. Tagline:
`SURVIVE. DECIDE. REPEAT.` in white caps with `DECIDE.` in gold, underlined by
a gold swash.

### Interface palette (dark chrome, gold brand)

| Role | Hex | Use |
| --- | --- | --- |
| Night deep | `#171233` | App background, lowest layer |
| Night | `#221a4a` | Screen background gradient top |
| Night lift | `#2e2459` | Raised surface, cards, sheets |
| Night edge | `#4b3d86` | Card borders, dividers |
| Gold | `#f5b427` | Primary action, wordmark face, highlights |
| Gold deep | `#c8830d` | Bevel under gold, pressed state |
| Violet | `#7c4ddb` | Create / customise category |
| Jade | `#2f9e6a` | Settings / confirm / success |
| Coral | `#e0533f` | Leaderboard / danger / alert |
| Cream | `#fff6e4` | Text on dark, in-world dialogue panels |
| Cream soft | `#cfc3e8` | Secondary text on dark |
| Ink | `#120e26` | Outlines, text on gold |

Nothing is pure white or pure black. No purple **gradient web-app** look — the
violet here is a *category colour on a flat card*, not a hero gradient.

### Component language

- **Menu rows.** Full-width rounded rect (radius 20), flat category colour,
  2 px ink outline, 4 px hard bottom bevel in the deeper shade. Left: Lucide
  icon in a soft inset. Centre: title in display caps + one-line subtitle.
  Right: character art or trophy. Height 84–96 px, so they are thumb-sized.
- **Buttons.** Gold pill, ink outline, 4 px bevel, pressed state drops 3 px and
  loses the bevel. Secondary: night-lift fill with a gold outline.
- **Top bar.** Left: avatar in a gold ring, name, `Lv. 1`, thin XP bar. Right:
  coin chip, gold coin icon, `+` button.
- **Bottom tab bar.** Four tabs — Home, Friends, Stats, Shop. Active tab gold
  with a lifted icon; inactive cream-soft. Sits above `env(safe-area-inset-bottom)`.
- **In-world dialogue.** Cream panel, ink border, speaker name in a gold tab,
  numbered choice buttons stacked below. This is the one place cream panels stay.
- **Icons.** Lucide only. No emoji anywhere, ever.
- **Type.** Baloo 2 for display and buttons; Nunito for body and data.

---

## 3. World art bar

References: `docs/refs/04` (the main target) plus the isometric room boards in
`docs/refs/brand/20`–`24`.

What those references give us that we do not have yet:

- **Cutaway box.** The room reads as a dollhouse box: two tall back walls, a
  floor slab with a visible thickness edge, open on the camera sides.
- **Floor pattern.** Planks, tiles or parquet laid in a real pattern with a
  visible joint, plus a rug that sits inside it. Not one flat colour.
- **Skirting and cornice.** A pale band at the floor and a darker one at the
  wall top. Cheap, and it is what makes a box read as a room.
- **The wall is dressed.** Pictures, a clock, open shelves with small objects,
  a pinboard, bunting, a window with a pelmet and curtains.
- **Clutter at the right scale.** Small props on every surface: mugs, books,
  a plant, a bowl. Ten small objects beat one more big object.
- **Soft warm light with real contact shadows** and a dark floor-edge line.

Still true: chunky low-poly, flat colour, no texture maps, nothing with a logo,
nothing copied from another game.

---

## 4. The world beyond the flat (design now, build later)

From the founder's batch blueprint. Data shapes land now so nothing has to move.

Locations: Residential apartment → Residential building → Neighbourhood →
Commercial district → Entertainment → Workplaces → Social spaces.

Apartment areas and what they are for:

| Area | Activities |
| --- | --- |
| Living room | TV, gaming, conversations, relaxing |
| Kitchen | Cooking, eating, stealing food, washing dishes |
| Bedrooms | Sleep, wardrobe, personal storage |
| Bathroom | Shower, toilet, brushing teeth |
| Balcony | Conversations, relaxation, parties |
| Hallways | Roommate encounters, arguments |
| Laundry | Washing, drying, folding |

Mechanics the blueprint commits to: every major object has interactions;
characters move independently; roommates can interrupt each other; furniture
can be upgraded and repositioned; shared and private spaces have different
ownership rules.

Ownership split: **personal** = character, possessions, skills, money,
achievements, identity. **Shared** = apartment, relationships, household
finances, multiplayer events.

---

## 5. What "feels like a real game" means in Gate 1

These are in scope now, because they are what separates a demo from a game:

1. A boot and title sequence with the wordmark, not a white flash.
2. A Home screen with a profile, a coin balance and real menu rows.
3. Character creation that is a *screen*, not a dropdown: three raccoons on
   pedestals, turning, a name field, a personality pick.
4. A HUD in the flat: needs meters, the day and clock, the room you are in.
5. Needs that actually tick, and objects that actually change them.
6. A day/clock that moves and tints the light.
7. Interact prompts above objects, with a verb list on tap.
8. Nameplates, emotes and a live player count.
9. Settings that persist, including sound and quality.
10. Friendly failure and retry everywhere, loading states everywhere.
11. Every button with hover, pressed, disabled and focus states.
12. Sound on every action, and music that ducks.

---

## 6. Non-negotiables (from CLAUDE.md, repeated because they get broken)

- Mobile first: 390×844 is the main target. Test at 390×844, 360×780,
  820×1180, 1180×820, 1440×900 and save shots in `docs/screens/`.
- Touch only in the thumb zone, 44 px minimum, nothing depends on hover.
- Safe areas respected; the game screen never scrolls, bounces or zooms.
- Strict TypeScript, no `any`, no `@ts-ignore`, no unexplained `!`.
- Rules live in `packages/sim`, tuning in `packages/content`, and the sim uses
  the seeded RNG and sim clock — never `Math.random`, `Date.now` or timers.
- The server decides everything but the local player's predicted movement.
  Every client message is validated with zod on the server.
- No new dependency without a dated line in `docs/DECISIONS.md`.
- No emoji, no lorem, no "coming soon" filler, no debug text on a player screen.
- 30 fps on a 2021 mid-range Android, 60 on a recent iPhone. First load < 8 MB.
