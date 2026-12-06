# ROOMATE — Vision and team brief

Written 2026-12-05 from the founder's newest direction (the ROOMATE app board,
the isometric room references in `docs/refs/brand/`, and the batch 1–10
development blueprint). **Every agent on this build reads this file first.**

Where this file and `docs/VISUAL_TARGET.md` disagree on the _interface_, this
file wins and the older file is corrected. Where they disagree on the _world_,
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

| Role       | Hex       | Use                                       |
| ---------- | --------- | ----------------------------------------- |
| Night deep | `#171233` | App background, lowest layer              |
| Night      | `#221a4a` | Screen background gradient top            |
| Night lift | `#2e2459` | Raised surface, cards, sheets             |
| Night edge | `#4b3d86` | Card borders, dividers                    |
| Gold       | `#f5b427` | Primary action, wordmark face, highlights |
| Gold deep  | `#c8830d` | Bevel under gold, pressed state           |
| Violet     | `#7c4ddb` | Create / customise category               |
| Jade       | `#2f9e6a` | Settings / confirm / success              |
| Coral      | `#e0533f` | Leaderboard / danger / alert              |
| Cream      | `#fff6e4` | Text on dark, in-world dialogue panels    |
| Cream soft | `#cfc3e8` | Secondary text on dark                    |
| Ink        | `#120e26` | Outlines, text on gold                    |

Nothing is pure white or pure black. No purple **gradient web-app** look — the
violet here is a _category colour on a flat card_, not a hero gradient.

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

| Area        | Activities                                     |
| ----------- | ---------------------------------------------- |
| Living room | TV, gaming, conversations, relaxing            |
| Kitchen     | Cooking, eating, stealing food, washing dishes |
| Bedrooms    | Sleep, wardrobe, personal storage              |
| Bathroom    | Shower, toilet, brushing teeth                 |
| Balcony     | Conversations, relaxation, parties             |
| Hallways    | Roommate encounters, arguments                 |
| Laundry     | Washing, drying, folding                       |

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
3. Character creation that is a _screen_, not a dropdown: three raccoons on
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

---

## 7. The in-game screen — `docs/refs/brand/11-roomate-ingame-hud-board.png`

**Open that image. It is the single most specific thing the founder has given
us, and it is the target for the playing screen.** Everything below is read off
it. Where it and anything else disagree, it wins for the in-flat HUD.

### Layout, by corner

- **Top left.** The ROOMATE wordmark, small. Under it a **Roommates panel**:
  `Roommates (4/4)`, then one row per player — round avatar in a gold ring, a
  green online dot, the player name, `Lv. 5`, and a gold crown on the host.
  This is the player list, and it is also the thing that makes the flat feel
  populated. On a phone it collapses to a tappable avatar stack.
- **Top centre.** A single dark pill: a sun or moon icon for the phase,
  `Day 12`, a divider, `Mon 08:32 AM`.
- **Top right.** A money chip (`$2,500`) with a gold `+`, a settings gear, and
  below them the **Needs panel**: a titled dark card with one labelled bar per
  need — Health (coral), Hunger (gold), Sanity (blue). Bars are rounded, with a
  dark track and a bright fill.
- **Centre, on demand.** A **radial action wheel**: a gold house button in the
  middle with action pills arranged around it — Cook, Chores, Prank, Chat,
  Invite. Each is a dark pill with a small icon and a label. This is the primary
  action affordance on the board, and it should open on a tap of the centre
  button or a long-press on the raccoon.
- **Over objects in the world.** Dark rounded **action tags** floating above
  interactables, each with an icon and a short verb: `Take Food`, `Watch TV`,
  `Wash Dishes`, `Bathroom`. They point at the object with a small tail.
- **Over characters.** **Speech bubbles** — white, rounded, with a tail:
  `Hey! That's my food!` This is how the flat talks.
- **Bottom left.** A **Current Quest** card: a gold alert icon, `Current Quest`,
  the quest name (`Pay the Rent`), and the condition (`Collect $1,000 by Day 14`).
- **Bottom right.** An **alert card**: `Rent Due Soon!`, `2 Days Left`, and a
  gold `View` button.
- **Bottom bar.** The main navigation: **Home, Shop, Inventory, Map, Friends,
  Leaderboard, Events** — dark pills, the active one gold.

### How this maps to a phone

The board is a desktop/tablet composition. On 390×844 portrait:

- Top centre pill and money chip stay, shrunk into one top row.
- Needs collapse to three slim bars under the top row, tappable to expand.
- Roommates collapses to an avatar stack that opens a sheet.
- Quest and alert cards become one stacked card above the bottom bar, swipeable.
- The bottom bar reduces to five items (Home, Shop, Map, Friends, Events) with
  the rest inside Home; it must clear `env(safe-area-inset-bottom)`.
- The radial wheel stays — it is thumb-friendly and it is the best idea on the
  board. Anchor it above the right thumb, not dead centre.
- **Nothing may sit under the joystick (bottom left) or the action button
  (bottom right).**

---

## 8. The wider game, batches 4 to 10 (design now, build on approval)

Shapes land now so Gate 2 is additive, not a rewrite.

**Neighbourhood.** Grocery, restaurants, clothing shops, parks, transport hubs,
neighbouring apartments, nightlife. Flow: leave → explore map → visit → interact
or purchase → complete → return home.

**Jobs and economy.** Food delivery, restaurant, office assistant, cleaner,
retail, freelance, then personal businesses. Systems: salaries and payment
schedules, rent and bills, bank balance and savings, shopping, promotions,
unexpected expenses. Flow: find job → apply → shift → tasks → payment → spend
or save.

**Social.** Friends and relationships, invites, parties, pranks, arguments and
resolutions, co-op games, household meetings, reputation. Mechanics: shared
sessions, invitations, shared activities, co-op objectives, emotes and gestures,
relationship history.

**Activities.** Cooking challenges, cleaning competitions, video games, dancing,
sports, shopping challenges, fishing, household competitions.

**Random events.** Electricity outage, water problems, unexpected visitors,
missing food, broken appliances, rent reminders, roommate disputes. **Every
event must create a choice, a consequence and a possible reward** — that is the
founder's rule, not a suggestion.

**The in-game phone.** A phone the player opens in the flat, with apps:
Messages (chat with roommates and friends), Contacts (relationships), Bank
(balance and transactions), Jobs (find work), Map (locations), Calendar (events
and schedules), Shopping (products), Social (posts and updates). Plus main menu,
character profile, inventory, quest tracker, notifications, settings and
accessibility, audio/graphics/controls, multiplayer lobby.

**The interface must complement the 3D world, not overwhelm it.**

### The one connected world

`Create character → Move in → Customize home → Live daily life → Work → Earn →
Explore → Socialize → Progress → Expand.` The founder's most important
principle: **all of this connects to one persistent world, never isolated
screens or disconnected demos.** Build every screen as a view onto one state,
never as its own island.

---

## 9. Compulsory for every agent: the small high-end touches

Every agent must land **at least five** of these in their area. They take
minutes each and they are the difference between "a build" and "a product".

- A pressed state that actually moves the element down and drops its shadow.
- A spring or overshoot on anything that appears — never a linear fade.
- A number that counts up instead of snapping (coins, needs, XP).
- A skeleton or shimmer wherever something loads, never a blank gap.
- A sound on every confirm, cancel and error, at a sensible volume.
- Focus-visible rings that match the brand, on every interactive element.
- Staggered entrance on lists — 30 ms per row, so a panel assembles.
- A subtle idle motion on anything that sits still (a breathing wordmark, a
  drifting cloud, a blinking raccoon).
- Empty states with a drawing and a written line, never a blank panel.
- Optimistic feedback: the button reacts before the server answers.
- Haptics on touch where the browser offers `navigator.vibrate`.
- A `prefers-reduced-motion` path for every one of the above.
