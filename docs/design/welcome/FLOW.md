# The front door: welcome screen and first-screen flow (Lane 39)

The founder, 14 December night (`docs/refs/chat-prompts/2026-12-14-coastal-rail-sea-sky-welcome.md`):
_"the welcome screen upgrade the entire flow should look industry standard … Think of how to
make a industry standard welcome screen first screen flow look really high gen and really
worthy … think of many things and flows to implement"_. Read with the identity directive of
10 December (`2026-12-10-identity-experience-frontend-upgrade.md` §3 and §4) and the coastal
references in `docs/refs/benchmark/2026-12-14-coastal-rail/`.

**What we are matching, in two lines.** The level-crossing frame: a low sun on the horizon,
glitter on a deep blue sea, a two-tone tram, flashing lamps and a barrier across a yellow
deck, wires overhead. The identity board 02: the cast in front of a living place, the
wordmark top left, one big Continue with the home shown, the household and the day at a
glance, quiet ways to everything else.

**Ownership.** Every §1 surface (boot, scene loading, rotate card, title, welcome, home) is
Lane 35's (Cloud E). Lane 39 builds the front door as new modules in
`apps/client/src/welcome/` and `packages/content/src/welcome.ts`, reviewable at
`/welcome.html` on the dev server, and hands Lane 35 the adoption lines in
`docs/design/welcome/ADOPTION.md`. The title scene is a stand-in for Lanes 37 and 38's
seafront and sea; it mounts theirs when their modules land.

## 1. The audit: what ships today (14 December, 844x390)

Shots: `docs/screens/lane39-welcome/audit/` (spec `tests/e2e/lane39-audit.spec.ts`).

| #   | Screen                       | Shot                       | What is weak                                                                                                                                                                                                                                                       |
| --- | ---------------------------- | -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Boot                         | `01-boot-early`, `02-late` | A blurred still of the flat, a hairline bar, a percent and a status word ("Nearly there") at 18%. Reads as a web loader. No art, no motion in the world, no tip. The founder asked for loading screens with tips and art rather than bars.                        |
| 2   | Title, arriving              | `03-title-arriving`        | The flat-mark fallback (a gold and brown cut-out) shows behind the 3D raccoon while he loads: two raccoons on top of each other for a frame.                                                                                                                     |
| 3   | Title, new player            | `04-title-new`             | A still, blurred photo of the flat interior; nothing moves but one raccoon's idle. Play and Create only. The tagline is "SURVIVE. DECIDE. REPEAT." while the identity is "Slow is smooth. Smooth is fast." No press-to-start moment, no audio moment, no logo reveal. |
| 4   | Title, returning player      | `10-title-returning`       | Identical to the new player's: no "Continue", no day, no name, no flat, no streak. A returning player is greeted like a stranger (Lane 35's own queue item 10).                                                                                                   |
| 5   | Creator                      | `05-create`                | Works, and is on the v2 kit, but reads as a form: a dense grid of chips, the raccoon in a small left panel, no studio moment, no reveal. (Lane 35 / Lane 4; ideas below.)                                                                                       |
| 6   | Welcome tour                 | `06-welcome`               | An eleven-card side sheet over the same still. Play no longer passes through it, so a new player never sees the city, the slogan or the household rules framed.                                                                                                |
| 7   | Play → flat                  | `07-play-loading`, `08`    | A hard cut into the flat. No arrival beat (no "Flat 3B, day 1, 14:00"), and the coach card lands at once over the scene.                                                                                                                                         |
| 8   | Home (returning)             | `11-home-returning`        | The best screen of the set: a hero card with Play, three rows, a hotbar. But it is a second menu behind the title: a returning player taps Play on the title, then is not shown Home at all.                                                                       |
| 9   | Error / offline              | `12-error-offline`         | A clean card, but over the same blurred still; no "play offline" path although the flat runs locally.                                                                                                                                                            |
| 10  | Rotate card                  | `13-rotate`                | Clean, but tiny type at 390x844 and a grey handset: not in the game's art.                                                                                                                                                                                       |

**Across the flow:** the world behind every screen is one still; nothing says "3D game" until
the flat loads. No screen shows the household (rent, tidiness, the kitty), the streak, or
what is next. Friends and settings are reachable but small. Transitions are a page slide;
there is no shared element between steps (the wordmark jumps size between boot and title).

## 2. The target flow

```
boot (seafront still, wordmark, warm loading line)
  → title scene alive behind: tram, crossing, sea, the cast on the promenade
  → first run only: three-beat intro over the scene (skippable, once per device)
  → logo reveal → "Tap anywhere to start"   [first tap unlocks audio]
  → front door menu
       new player:      Start your life (primary)  · Make your raccoon · the city
       returning:       Continue — Day 3, evening. Scrapper is home. (primary)
                        · Change your look · the city
       always:          Flat 3B at a glance · nights in a row / next up
                        Friends · Leaderboard · Settings (top right, 44 px)
                        Offline chip when there is no signal
  → loading card (tips in the game's voice over the scene, the flat's name and day)
  → the flat
```

Rules it keeps: the primary key is off-white (main coordinator, 14 December late night);
gold only on the wordmark and on earned things (the level, the streak at a milestone);
charcoal and deep-purple glass; Lucide icons; 44 px targets; 14 px text; twelve words a
line; controls silent; the middle of the screen is the scene, the menu lives on the left
edge and the glance cards along the bottom right.

### Screen by screen

1. **Boot.** Kept as Lane 35 built it, with the seafront still instead of the flat once the
   scene has been shot (adoption line), and the loading lines instead of a percent.
2. **Title scene.** A real 3D seafront at golden hour: sky with a low sun and soft cloud,
   a sea with wave bands, glitter on the sun's path and foam at the wall, an island of our
   own on the horizon, a seawall and railing, a road with a yellow crossing deck, track on
   ballast, masts and wires, a crossing with two flashing lamps and striped barrier arms
   that come down for a two-car teal-and-cream tram every thirty seconds (alternating
   direction), and three of our raccoons on the pavement, the player's own in front. The
   camera sways slowly. Lanes 37 and 38 replace the stand-in parts with theirs.
3. **Intro (first run).** Three captions over a camera that comes down from above the sea
   to the crossing: the city by the sea, the flat and the four raccoons, the rent. Skip in
   the top right. Shown once per device.
4. **Press to start.** The wordmark resolves (blur and scale to sharp, a light sweep across
   it), the slogan fades in under it, then "Tap anywhere to start" breathes at the foot.
   The tap is the gesture that unlocks audio (the shell's capture listener). The wordmark
   then travels to the top left: one shared element, no jump.
5. **Front door menu.** Left edge: the primary card (Continue with name, day and hour, or
   Start your life), then two secondary keys. Top right: Friends, Leaderboard, Settings.
   Bottom right: Flat 3B at a glance (rent state, tidiness, kitty), and nights in a row /
   next rent. Every number is read from the saved profile and the saved flat; a new player
   sees honest empty states ("Keys on the mat. Nobody has moved in.").
6. **Loading card.** The scene dims and blurs behind a card with the flat's name, the day,
   and one of the founder's brand lines, rotated; a quiet running hairline, no percent.
7. **Offline.** A chip under the top-right keys; Friends and Leaderboard dim with a reason.
   Continue still works: the flat is local.
8. **Scene failure.** If WebGL is missing or the scene throws, the menu stands on the
   still with a one-line note. Nothing else is lost.
9. **Rotate card.** The same horizon in CSS: sky, sun, sea line, the handset turning.

## 3. What Lane 39 builds now, and what goes to owners

Built now (Lane 39 modules): the title scene stand-in, the intro, the press-to-start and
logo reveal, the front-door menu with Continue / Start, the two glance cards, the offline
chip, the loading card, the scene-failure state, the rotate card art, the review page and
its shots. Owners adopt through `ADOPTION.md`: Lane 35 (Router title case, boot still,
SceneLoading, RotateCard), Lane 29 (the sea's bed: waves, gulls, bell, tram), Lanes 37/38
(their tram, crossing, sea and sky into the scene's slots).
