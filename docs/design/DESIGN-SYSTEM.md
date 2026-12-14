# The ROOMATE design system

Lane 5, 14 December 2026. Written against the founder's prompts of that day:
`docs/refs/chat-prompts/2026-12-14-frontend-transformation-camera-world-map.md`
(frontend sections 1–3, 6, 8–10; camera prompt §4–6), the quality bar
(`docs/QUALITY-BAR.md`, its reference frames and his bug screenshots), the
"colour that follows the place" ruling, and the neutral base the master
directive set at 19:00 (`docs/refs/chat-prompts/2026-12-14-skyscrapers-plazas-master-directive.md`,
second document §2, §9 and §13; QUALITY-BAR.md "Added 19:00"). Where this file and an older board
disagree, this file wins; where his chat disagrees with this file, his chat
wins and this file is corrected the same day.

## 1. What the interface is for

**The world carries the screen.** The reference he set has a HUD you barely
notice: a thin dark plate, small type, nothing coloured unless it means
something. Since 19:00 the base is neutral: near-black and charcoal surfaces,
white and off-white type, restrained greys, few borders, strong type, dark or
neutral core keys. "The interface remains consistent. The world supplies the
variety." ROOMATE purple lives in the logo and the loading identity only;
gold is only for things earned; yellow is not the brand.

Five rules every screen follows:

1. **Quiet by default.** A surface over the game is a see-through plate with a
   hairline edge, never a slab with a thick ink outline and a lip.
2. **Colour is meaning.** The place's accent marks district markers, category
   chips, place headers, the selected destination and the mark on a choice
   (section 4). Gold (`--c-earned`) marks things earned, and nothing else.
   Amber and coral mark trouble. Red marks an unread count. Everything else is
   charcoal, off-white and grey.
3. **Small and sharp, never cramped.** Touch targets stay 44 px; the thing
   drawn inside can be smaller. Text never under 14 px.
4. **Edges, not the middle.** Controls live in the corners and along the
   edges; the middle half of the screen is the game. On a 780x360 phone the
   HUD covers under 15% (`tests/e2e/hud-layout.spec.ts`).
5. **Show what is possible.** A control that cannot do anything now is not
   drawn, or is folded and says why. Never a dead button.

## 1a. Version 2 (14 December night, `docs/BUILD-FLOW.md` ruling 4)

"All the containers buttons icons etc should change and looks smaller." v2 is
the current system; everything below is written to it.

| Token                        | Value                                                                                | Rule                                              |
| ---------------------------- | ------------------------------------------------------------------------------------ | ------------------------------------------------- |
| `--key`                      | 40 px, 36 px under `max-height: 560px`                                               | what a control looks like to the eye              |
| `--touch-min`                | 44 px                                                                                | what a control answers; never smaller             |
| `--key-reach`                | `(44 - key) / 2`                                                                     | the invisible margin that makes up the difference |
| `--chip`                     | 28 px                                                                                | a reading or a tag: the hour, a count, a filter   |
| `--icon`                     | 18 px                                                                                | every icon in a control, row, tab or status       |
| `--radius-key` / `-m` / `-l` | 10 / 8 / 12 px                                                                       | sharper than v1 (14 / 12 / 16)                    |
| `--outline-w`                | 1 px                                                                                 | few borders; panels use the decorative hairline   |
| `--lip-h`, `--sheen`         | 0, none                                                                              | no moulded-plastic lip or highlight               |
| type                         | display 22/28/36, title 16/20/24, heading 15/16/18, body 14/14/15 (short/phone/tall) | 14 px is the floor                                |

How a control gets its 44 px: compose `reach` (or `reachChip` for a 28 px
chip) from `ui/surface.module.css`. It adds an invisible absolutely
positioned `::after` round the control, so the control must not clip its
overflow. The HUD's keys use the same margin as `::before` (their `::after`
carries the hour's wash). `button` itself has a floor of `--key`, not 44:
a hand-written button that wants to be pressed composes `reach`.
`tests/e2e/hud-layout.spec.ts` counts the margin when it checks every HUD
target clears 44.

Icons: `styles/global.css` draws every Lucide mark inside a control, status,
tab or image role at `--icon` with stroke 2.25, whatever size the component
asked for. Art meant to be big opts out with the `art` class.

The kit on v2 (publish order, for Lanes 4, 12 and 15): `Button` (s and m at
`--key`, l at 44, xl at 48 for the one Play), `IconButton` and `HotKey` at
`--key`, `Chip` at `--chip`, `ChoiceButton` 48, `MenuRow` 52, `OptionTile` 80,
`TabBar` 48, `CoinChip` with a purse `label`, and the surfaces in
`ui/surface.module.css`.

## 2. Tokens

All in `apps/client/src/styles/tokens.css` and `themes.css`. Nothing in a
component stylesheet writes a colour (`tools/guards/palette.test.ts`) or draws
a container by hand (`tools/guards/containers.test.ts`).

### Type

| Role                          | Token         | Phone landscape | Tablet and desktop | Face    |
| ----------------------------- | ------------- | --------------- | ------------------ | ------- |
| Display (title screens only)  | `--t-display` | 24              | 40                 | Baloo 2 |
| Title (a screen's name)       | `--t-title`   | 18              | 28                 | Baloo 2 |
| Heading (a panel's name)      | `--t-heading` | 16              | 20                 | Baloo 2 |
| Body                          | `--t-body`    | 14              | 16                 | Nunito  |
| Small (labels, prices, hints) | `--t-small`   | 14              | 14                 | Nunito  |

Prices and counts use `font-variant-numeric: tabular-nums`. Kickers are the
display face, 14 px, uppercase with 0.06em tracking, never gold unless earned.

### Space

`--s-1` 4, `--s-2` 8, `--s-3` 12, `--s-4` 16, `--s-5` 24 (16 short), `--s-6` 32
(20 short), `--s-7` 48 (24 short). The HUD uses 8 between keys and 12 from the
safe edge.

### Corners and edges

| Surface                        | Corner               | Edge                                                      |
| ------------------------------ | -------------------- | --------------------------------------------------------- |
| In-play plate (`--hud-radius`) | 12                   | 1 px `--hud-edge`                                         |
| Menu panel, sheet              | 16 (`--radius-l`)    | 2 px `--c-night-edge`                                     |
| Card in a panel                | 16                   | 2 px `--c-night-line`                                     |
| Row in a list                  | 12                   | 2 px `--c-night-line`                                     |
| Tag, chip                      | 10 (`--radius-pill`) | 2 px `--c-night-line`                                     |
| Choice in a place              | 12 (`--hud-radius`)  | 1 px `--hud-edge`, 3 px `--theme-accent` rule on the left |

### Elevation

Three steps only: `--shadow-ambient` (in-play plates, a soft drop with no lip),
`--shadow-card` (menu cards, the lip under a pressable key), `--shadow-lift`
(something floating over a scrim: a dialog, a sheet). No glow except on earned
things (`--shadow-glow`).

### Motion

`--dur-fast` 120 ms for presses, `--dur-base` 220 ms for things arriving,
`--dur-slow` 380 ms for panels, `--dur-slower` 620 ms for celebrations, the
theme blend 900 ms (`THEME_BLEND_MS`). Easing `--ease` in and out,
`--ease-back` only for something landing. A press scales to 0.95. Everything
goes to zero under reduced motion.

## 3. Materials and the container family

`apps/client/src/ui/surface.module.css` holds every surface once. A stylesheet
composes one and writes only its layout:

```css
.tile {
  composes: card from '../../ui/surface.module.css';
  display: grid;
}
```

| Name    | What it is                                                    |
| ------- | ------------------------------------------------------------- |
| `panel` | A section of a menu screen, with its header (`Panel.tsx`).    |
| `float` | A card standing alone over a scrim: a dialog body, a refusal. |
| `card`  | A thing in a panel you can pick: an item, a job, an outfit.   |
| `row`   | One line of a list. Flatter than a card: a list is read.      |
| `well`  | Sunken: an input, a stepper's value, a preview.               |
| `tag`   | A small count or label in a pill.                             |
| `disc`  | A round icon mark or a round key.                             |
| `glass` | The in-play plate: `--hud-glass`, hairline edge, blur.        |

**In play** (over the 3D world) everything is `glass`. **In menus** (over a
scrim or the shell) surfaces are `panel`, `card` and `row`, in charcoal.
Never a cream card with a gold circle on it.

### The kit: what to reach for (Lanes 4, 8, 35, 36 and everyone else)

Every part below is exported from `apps/client/src/ui/index.ts` and drawn on one
page in the gallery (`ui/gallery/Gallery.tsx`). A screen is built from these and
from `surface.module.css`; a hand-drawn button, panel or chip in a screen's own
stylesheet is a one-off, and the sweep replaces it. If the part you need is not
here, ask Lane 5 for it rather than drawing your own: it then exists for everyone.

| You need                                 | Use                                                                      |
| ---------------------------------------- | ------------------------------------------------------------------------ |
| A whole menu screen with a back key      | `Screen` + `SubHeader` (or `TopBar`)                                     |
| A section of a screen                    | `Panel`                                                                  |
| A dialog, a confirm, a refusal           | `Modal` (two asks for anything grave)                                    |
| A side sheet over play                   | `Sheet` (slides from a side, never from the bottom)                      |
| The one important action                 | `Button` `variant="primary"`                                             |
| Any other action                         | `Button` `secondary` / `ghost`, sizes `s` `m` `l`                        |
| A key with only an icon                  | `IconButton` (label required; 44 px reach built in)                      |
| A list line that opens or does something | `MenuRow`                                                                |
| A pick between a few options             | `SegmentedControl`, `OptionTile`, `ChoiceButton`                         |
| On or off, a level                       | `Toggle`, `Slider`                                                       |
| Five levels in a phone-tall sheet        | `Slider` `compact` (one 44 px row; `onRelease` for a sample)             |
| A small label or count                   | `Chip`, `Badge`                                                          |
| Money                                    | `CoinChip` (earned gold, the coin mark, a purse name)                    |
| A bar that fills                         | `Meter`, `NeedBar`                                                       |
| Tabs                                     | `TabBar`                                                                 |
| Waiting, nothing there, it broke         | `LoadingState`/`Skeleton`, `EmptyState`, `FailureState` (always a retry) |
| A short message                          | `Toast` via `useToasts`                                                  |
| A key in play, bottom right              | `HotKey`                                                                 |
| A line of text input                     | `Field`                                                                  |

Rules that come with the kit: sizes are `--key`, `--chip` and `--icon`, never
pixels; any pressable smaller than 44 px composes `reach` or `reachChip`; colours
are tokens (a component stylesheet holds no colour literal); icons are Lucide at
`--icon`, and inside a key, chip or status line the global rule in `styles/global.css` sizes them. Lane 25 is restyling
the insides of `Button`, `IconButton` and `Chip`; their props stay, so a screen
built on them today takes the new look with no change.

### The palette, 19:00

The token names are historic and kept so every lane's stylesheet follows the
change without an edit; the values are the neutral base.

| Token                                             | Value                             | Job                                                               |
| ------------------------------------------------- | --------------------------------- | ----------------------------------------------------------------- |
| `--c-night-deep` / `--c-night` / `--c-night-lift` | `#0d0e10` / `#15161a` / `#1f2125` | the three surface steps                                           |
| `--c-night-edge`                                  | `#6d717a`                         | a boundary that means something, 3.3:1 or better on every surface |
| `--c-night-line`                                  | `#2b2d32`                         | a decorative hairline                                             |
| `--c-cream`                                       | `#f2f0eb`                         | off-white: type, and the light face of the one important key      |
| `--c-cream-soft`                                  | `#b2b4ba`                         | secondary type, 7.8:1 on night lift                               |
| `--c-ink`                                         | `#0f1012`                         | type on a light face                                              |
| `--c-gold`                                        | `#f2f0eb`                         | historic name of the primary key face: now off-white, not yellow  |
| `--c-earned`                                      | `#e8b54a`                         | coins, rewards, grades, milestones: things earned, only           |
| `--c-identity-*`                                  | the old night purple and gold     | the wordmark and the boot screen, only                            |

## 4. Colour that follows the place

The interface is the same in every place. What the place changes is the
accent, `--theme-accent`: the mark and the edge rule on a choice, a place
header, a district marker, a category chip, the selected destination. Which
theme belongs where is content (`packages/content/src/themes.ts`); the accents
are tokens (`apps/client/src/styles/themes.css`).

| Theme      | Where                            | Accent                          |
| ---------- | -------------------------------- | ------------------------------- |
| `brand`    | menus, map, anywhere not a place | off-white                       |
| `home`     | homes, flats, landings           | soft clay                       |
| `hospital` | the Mend                         | clinical teal                   |
| `airport`  | terminal, gates                  | signal yellow, as the signs are |
| `night`    | the Long Room and night venues   | controlled neon pink            |
| `market`   | stalls, grocer, shops            | terracotta                      |
| `forest`   | parks, forest                    | leaf green                      |
| `beach`    | the coast                        | sea blue                        |
| `snow`     | the snow region                  | ice blue                        |
| `phone`    | while the phone is out           | system blue                     |

How it works:

- `html[data-theme]` is written by `theme/ContextTheme.tsx`, mounted once in
  the game.
- `--theme-accent` is registered with `@property`, so a change of place blends
  over 900 ms instead of cutting.
- The HUD's plate (`--hud-glass`, `--hud-edge`, `--hud-ink`, `--hud-quiet`) is
  neutral and does not follow the place.
- **For other lanes:** read the live theme with `useContextTheme()` (for a sign
  or a marker colour in the scene); while an activity has the screen, claim
  its theme with `useActivityTheme('phone', open)`. A new place takes its
  theme from what it is for, or from its id prefix (`THEME_BY_PLACE_PREFIX`:
  `airport`, `beach`, `snow` and so on).
- Gold is never a theme colour.

## 5. Icons

One set: Lucide. Stroke 2.4 at 16–18 px, 2.2 at 20 px and above. In play: 18 px
in a 44 px key. In menus: 20 px in a key, 16 px inline with text. The icon is
off-white; the place's accent colours only the mark that carries meaning (the
quest, a choice, a selected place). No emoji, no invented symbols, and never the
same generic mark for every place: the map's purposes each have their own.

## 6. States

Every pressable has: rest; hover (pointer only, behind `@media (hover: hover)`,
edge lightens); pressed (scale 0.95, plate darkens to `--hud-glass-press`);
focus (3 px outline in the accent, 2 px offset); disabled (0.45 opacity, says
why where there is room); loading (`Spinner` or `Skeleton`); error
(`FailureState` with a retry). A selected item carries the accent edge and a
check, never colour alone.

## 7. The in-play HUD

Measured, not eyeballed: `tests/e2e/hud-layout.spec.ts` holds every rule below
at the four playing sizes.

- **Top left, one line:** the status chip (faces and three short need bars,
  quiet off-white until a need is in trouble; a tap opens the full card with the
  journey link), the quest as one slim line, then Play together.
- **Top right:** the hour and the purse on one plate, the phone, the hide key,
  pause in the corner.
- **Bottom left:** the stick, drawn under the thumb wherever it lands in the
  outer quarter; at rest a faint ghost.
- **Bottom right:** the action for the thing in reach (the one light key),
  emote, the actions wheel, Go.
- **Right edge:** choices for the roommate in front of you, docked, never over
  the characters.
- **Hide buttons** (benchmark 05): one key, or H, clears everything but itself
  and pause; the stick still works.
- Budget: under 10% of 780x360 (v2), measured by `tests/e2e/hud-layout.spec.ts`.
- **Slots for other lanes:** `hud/hudSlots.ts`. A lane puts its key in the HUD
  with `registerHudSlot(id, Component)` and never edits the HUD: today one slot,
  `nosy` (Lane 24), one `--key` left of the hide key, hidden with the HUD.
- **Bindings:** a key a control answers to is a row in
  `packages/content/src/controls/bindings.ts`; code asks `matchesControl(id, event)`.

## 8. Responsive

Four playing sizes, phone landscape first: 844x390, 780x360, 1180x820,
1440x900. The short query is `max-height: 560px` (also `SHORT_QUERY` in
`ui/useMediaQuery.ts`): type steps down, spacing tightens, words on keys fold
to icons with the words kept for screen readers. Upright is the rotate card's
size and never a layout, but the HUD still must not stack its corners on each
other there (`max-width: 600px` wraps the left line under the right).

## 9. Still to do (tracked in `docs/TODO.md`)

- Bring every menu screen onto the quieter panel (the shell still uses the
  2 px edges and lips of 9 December).
- Customisable HUD layout: stick and action positions, button size, opacity,
  with a reset (camera prompt §4.5).
- The opening, the map and the dealership, each on this system.
