# The ROOMATE design system

Lane 5, 14 December 2026. Written against the founder's prompts of that day:
`docs/refs/chat-prompts/2026-12-14-frontend-transformation-camera-world-map.md`
(frontend sections 1–3, 6, 8–10; camera prompt §4–6), the quality bar
(`docs/QUALITY-BAR.md`, its reference frames and his bug screenshots) and the
"colour that follows the place" ruling. Where this file and an older board
disagree, this file wins; where his chat disagrees with this file, his chat
wins and this file is corrected the same day.

## 1. What the interface is for

**The world carries the screen.** The reference he set has a HUD you barely
notice: a thin dark plate, small type, nothing coloured unless it means
something. Ours keeps its identity (deep purple, gold, cream) but applies it
with restraint.

Five rules every screen follows:

1. **Quiet by default.** A surface over the game is a see-through plate with a
   hairline edge, never a slab with a thick ink outline and a lip.
2. **Colour is meaning.** Gold marks the one action that matters on the screen
   and anything earned. Amber and coral mark trouble. Red marks an unread
   count. Everything else is the place's own palette (section 4).
3. **Small and sharp, never cramped.** Touch targets stay 44 px; the thing
   drawn inside can be smaller. Text never under 14 px.
4. **Edges, not the middle.** Controls live in the corners and along the
   edges; the middle half of the screen is the game. On a 780x360 phone the
   HUD covers under 15% (`tests/e2e/hud-layout.spec.ts`).
5. **Show what is possible.** A control that cannot do anything now is not
   drawn, or is folded and says why. Never a dead button.

## 2. Tokens

All in `apps/client/src/styles/tokens.css` and `themes.css`. Nothing in a
component stylesheet writes a colour (`tools/guards/palette.test.ts`) or draws
a container by hand (`tools/guards/containers.test.ts`).

### Type

| Role | Token | Phone landscape | Tablet and desktop | Face |
| --- | --- | --- | --- | --- |
| Display (title screens only) | `--t-display` | 24 | 40 | Baloo 2 |
| Title (a screen's name) | `--t-title` | 18 | 28 | Baloo 2 |
| Heading (a panel's name) | `--t-heading` | 16 | 20 | Baloo 2 |
| Body | `--t-body` | 14 | 16 | Nunito |
| Small (labels, prices, hints) | `--t-small` | 14 | 14 | Nunito |

Prices and counts use `font-variant-numeric: tabular-nums`. Kickers are the
display face, 14 px, uppercase with 0.06em tracking, never gold unless earned.
Mono (`--font-mono`) only where the place's object is a screen: the till and
the departures board.

### Space

`--s-1` 4, `--s-2` 8, `--s-3` 12, `--s-4` 16, `--s-5` 24 (16 short), `--s-6` 32
(20 short), `--s-7` 48 (24 short). The HUD uses 8 between keys and 12 from the
safe edge.

### Corners and edges

| Surface | Corner | Edge |
| --- | --- | --- |
| In-play plate (`--hud-radius`) | 12 | 1 px `--hud-edge` |
| Menu panel, sheet | 16 (`--radius-l`) | 2 px `--c-night-edge` |
| Card in a panel | 16 | 2 px `--c-night-line` |
| Row in a list | 12 | 2 px `--c-night-line` |
| Tag, chip | 10 (`--radius-pill`) | 2 px `--c-night-line` |
| Choice in a place | `--theme-choice-radius` | 1 px `--theme-choice-edge` |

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

| Name | What it is |
| --- | --- |
| `panel` | A section of a menu screen, with its header (`Panel.tsx`). |
| `float` | A card standing alone over a scrim: a dialog body, a refusal. |
| `card` | A thing in a panel you can pick: an item, a job, an outfit. |
| `row` | One line of a list. Flatter than a card: a list is read. |
| `well` | Sunken: an input, a stepper's value, a preview. |
| `tag` | A small count or label in a pill. |
| `disc` | A round icon mark or a round key. |
| `glass` | The in-play plate: `--hud-glass`, hairline edge, blur. |

**In play** (over the 3D world) everything is `glass`. **In menus** (over a
scrim or the shell) surfaces are `panel`, `card` and `row`, in the brand's
purple. Never a cream card with a gold circle on it.

## 4. Colour that follows the place

The brand is the base; each place and activity tints the interface. Which
theme belongs where is content (`packages/content/src/themes.ts`); the colours
are tokens (`apps/client/src/styles/themes.css`).

| Theme | Where | Plate and accent | Choices look like |
| --- | --- | --- | --- |
| `brand` | menus, map, anywhere not a place | night purple, gold | the HUD plate |
| `home` | homes, flats, landings | warm brown, honey | the HUD plate |
| `hospital` | the Mend | deep teal, clinic teal | a clinic display: white, teal rule |
| `airport` | terminal, gates | slate, signal yellow | the departures board: dark, yellow mono caps |
| `night` | the Long Room and night venues | near-black, cyan, magenta edge | a lit neon panel |
| `market` | stalls, grocer, shops | terracotta, burnt orange | a till screen: dark glass, green readout |
| `forest` | parks, forest | moss, leaf green | a printed trail card |
| `beach` | the coast | sea, sunset orange | a printed beach card |
| `snow` | the snow region | ice blue | the HUD plate, cold |
| `phone` | while the phone is out | system black, system blue | the OS's own lists |

How it works:

- `html[data-theme]` and `html[data-choice]` are written by
  `theme/ContextTheme.tsx`, mounted once in the game.
- The `--theme-*` colours are registered with `@property`, so a change of
  place blends over 900 ms instead of cutting.
- The HUD's `--hud-glass`, `--hud-edge`, `--hud-ink` and `--hud-quiet` are made
  from the theme, so every in-play surface follows the place with no work in
  its own stylesheet.
- **For other lanes:** read the live theme with `useContextTheme()`; ask how a
  choice list should look with `useChoiceStyle()`; while an activity has the
  screen, claim its theme with `useActivityTheme('phone', open)`. A new place
  takes its theme from what it is for, or from its id prefix
  (`THEME_BY_PLACE_PREFIX`: `airport`, `beach`, `snow` and so on).
- Choice lists use `--theme-choice-bg`, `-ink`, `-edge`, `-font`, `-case`,
  `-radius` and `-glow`, and the mark takes `--theme-accent`.
- Gold is never a theme colour. The one primary action keeps a gold edge and
  gold mark in every theme.

## 5. Icons

One set: Lucide. Stroke 2.4 at 16–18 px, 2.2 at 20 px and above. In play: 18 px
in a 44 px key. In menus: 20 px in a key, 16 px inline with text. The icon is
the theme's ink; the accent colours only the mark that carries meaning (the
quest, the action, a choice). No emoji, no invented symbols, and never the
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
  quiet cream until a need is in trouble; a tap opens the full card with the
  journey link), the quest as one slim line, then Play together.
- **Top right:** the hour and the purse on one plate, the phone, the hide key,
  pause in the corner.
- **Bottom left:** the stick, drawn under the thumb wherever it lands in the
  outer quarter; at rest a faint ghost.
- **Bottom right:** the action for the thing in reach (the one gold edge),
  emote, the actions wheel, Go.
- **Right edge:** choices for the roommate in front of you, docked, never over
  the characters.
- **Hide buttons** (benchmark 05): one key, or H, clears everything but itself
  and pause; the stick still works.
- Budget: under 15% of 780x360. Measured 14 December: 14.8% before the journey
  moved into the status card.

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
