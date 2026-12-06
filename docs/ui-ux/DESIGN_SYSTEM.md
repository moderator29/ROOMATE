# ROOMATE design system

Audited against the code in `apps/client/src` on 2026-12-05. This file
describes **what is actually built**, not what is planned. Gaps are marked
**GAP**. Where the build disagrees with `docs/VISION.md` section 2 it is
marked **DRIFT**.

Sources of truth, in order: `docs/CLAUDE.md` → `docs/VISION.md` →
`docs/refs/brand/10-roomate-app-board.png` (shell) and
`docs/refs/brand/11-roomate-ingame-hud-board.png` (in-flat HUD).

---

## 1. Where the tokens live

Every token is declared once, in `apps/client/src/styles/tokens.css`, on
`:root`. `apps/client/src/styles/global.css` imports it, plus `fonts.css`.
No component declares a raw hex value except `apps/client/src/ui/Meter.tsx`,
which maps a tone name to a `var()` reference, and
`apps/client/src/ui/RaccoonMark.tsx`, which draws character art.

`apps/client/src/ui/style.ts` exports `vars()`, the typed helper for setting a
custom property in an inline `style` object. Use it rather than casting.

---

## 2. Colour

### World palette (owned by the scene work, sampled from reference 04)

| Token            | Hex       | Use                     |
| ---------------- | --------- | ----------------------- |
| `--c-wall-green` | `#7ba169` | Lower wall panelling    |
| `--c-wall-upper` | `#e8ead9` | Upper wall              |
| `--c-floor-wood` | `#c49a6e` | Board floor             |
| `--c-floor-pale` | `#ddc9a8` | Tile floor              |
| `--c-trim-white` | `#f4f2e9` | Skirting, cornice       |
| `--c-wood-warm`  | `#8a5a3b` | Doors, furniture frames |
| `--c-fabric`     | `#cf5a44` | Sofa, soft goods        |
| `--c-plant`      | `#4f9a4a` | Planting                |
| `--c-shadow`     | `#46503f` | Contact shadow tint     |

### Interface palette (from the app board)

| Token             | Hex       | Use                                          |
| ----------------- | --------- | -------------------------------------------- |
| `--c-night-deep`  | `#171233` | App background, lowest layer                 |
| `--c-night`       | `#221a4a` | Screen gradient top                          |
| `--c-night-lift`  | `#2e2459` | Cards, sheets, raised surfaces               |
| `--c-night-edge`  | `#4b3d86` | Card borders, dividers                       |
| `--c-gold`        | `#f5b427` | Primary action, brand, active state          |
| `--c-gold-deep`   | `#c8830d` | Bevel under gold, pressed                    |
| `--c-accent`      | `#f2821a` | A need bar's warning state, and nothing else |
| `--c-violet`      | `#7c4ddb` | Create / customise category                  |
| `--c-violet-deep` | `#4f2d94` | Violet bevel                                 |
| `--c-jade`        | `#2f9e6a` | Settings / confirm / success                 |
| `--c-jade-deep`   | `#1b6945` | Jade bevel                                   |
| `--c-coral`       | `#e0533f` | Leaderboard / danger / alert                 |
| `--c-coral-deep`  | `#9d3022` | Coral bevel                                  |
| `--c-cream`       | `#fff6e4` | Text on dark, in-world dialogue              |
| `--c-cream-soft`  | `#cfc3e8` | Secondary text on dark                       |
| `--c-ink`         | `#120e26` | Outlines, text on gold                       |
| `--c-ink-soft`    | `#3a3060` | Legacy alias, low-contrast fills             |

### Aliases kept for files other agents own

`--c-panel`, `--c-panel-edge`, `--c-brand`, `--c-brand-deep`, `--c-danger`,
`--c-success`, `--c-overlay` (`rgb(18 14 38 / 72%)`). These are pointers, not
new colours. Do not add more; point new work at the real token.

**DRIFT.** `apps/client/index.html` sets `theme-color` to `#6f9b6a` and
`apps/client/public/manifest.webmanifest` sets `theme_color` `#7ba169` and
`background_color` `#46503f`. All three are the old green world palette. The
installed app and the browser chrome therefore read green while every screen
reads night-purple and gold. They should be `#171233`.

### Contrast

See `docs/ui-ux/ACCESSIBILITY.md` for the computed ratios. Short version:
cream, cream-soft and gold on any night surface are comfortable; **cream on
jade, cream-soft on any category colour, and `--c-night-edge` as a border all
fail**. Do not put small text on jade, coral or violet without checking.

---

## 3. Type

| Token         | Value           | Use                                   |
| ------------- | --------------- | ------------------------------------- |
| `--t-display` | 2.5rem / 40px   | Wordmark-adjacent headings            |
| `--t-title`   | 1.75rem / 28px  | Screen titles                         |
| `--t-heading` | 1.25rem / 20px  | Panel titles, menu-row titles         |
| `--t-body`    | 1rem / 16px     | Body, buttons at size `m`             |
| `--t-small`   | 0.875rem / 14px | Labels, tab labels, hints — the floor |

Families: `--font-display` is Baloo 2 (display, buttons, headings, tab
labels), `--font-text` is Nunito (body, data). Both fall back to `system-ui`.
`h1, h2, h3` get the display family and weight 800 at `line-height: 1.15` from
`global.css`.

Nothing in the kit sets a size below `--t-small`. Verified by reading all 28
module stylesheets in `apps/client/src/ui`.

**GAP.** There is no token for line height, letter spacing or weight. The
display uppercase style (`letter-spacing: 0.02em; text-transform: uppercase;
font-weight: 700`) is retyped in `Button.module.css`, `MenuRow.module.css`,
`TabBar.module.css` and `hud.module.css`. It should be one token trio or one
shared class.

---

## 4. Spacing, radius, size

`--s-1` 4px · `--s-2` 8px · `--s-3` 12px · `--s-4` 16px · `--s-5` 24px ·
`--s-6` 32px · `--s-7` 48px.

`--radius-s` 8px · `--radius-m` 14px · `--radius-l` 20px · `--radius-pill`
999px.

`--touch-min` 44px · `--outline-w` 2px · `--bevel-h` 4px.

Layout widths: `--shell-max` 460px, `--shell-max-wide` 920px.

Safe areas are resolved once as `--safe-top`, `--safe-right`, `--safe-bottom`,
`--safe-left` from `env(safe-area-inset-*)` with a `0px` fallback. Every fixed
element adds them rather than calling `env()` again.

---

## 5. Elevation and motion

| Token           | Value                               | Use                          |
| --------------- | ----------------------------------- | ---------------------------- |
| `--shadow-card` | `0 4px 0 rgb(18 14 38 / 55%)`       | The hard bevel under a card  |
| `--shadow-lift` | `0 14px 34px rgb(10 7 24 / 55%)`    | Sheets, modals               |
| `--shadow-glow` | `0 0 28px rgb(245 180 39 / 28%)`    | Gold focus glow, wordmark    |
| `--ease`        | `cubic-bezier(0.22, 0.61, 0.36, 1)` | Everything                   |
| `--dur-fast`    | 120ms                               | Press, hover, colour         |
| `--dur-base`    | 220ms                               | Enter, exit, meter fill      |
| `--dur-slow`    | 380ms                               | Screen transition, need bars |

All three durations collapse to `0ms` under
`@media (prefers-reduced-motion: reduce)`, and `global.css` additionally
forces every animation and transition to `0.001ms` both for the media query
and for `html[data-motion="reduced"]`, which the Settings toggle writes. That
is the correct belt-and-braces arrangement; keep it.

**Rule.** Nothing appears without a transition. Nothing uses a linear fade
where a spring or overshoot would read better (VISION section 9).

---

## 6. Component inventory

Everything is exported from `apps/client/src/ui/index.ts`. Import from there.
"States" lists what the component actually implements today.

### Actions

**`Button`** — `children`, `onClick?`, `variant?` (`primary` | `secondary` |
`ghost` | `danger`), `size?` (`s` 44px | `m` 52px | `l` 62px), `block?`,
`disabled?`, `loading?`, `icon?`, `type?`, `ariaLabel?`, `testId?`.
States: rest, hover (`brightness(1.07)`), pressed (drops `--bevel-h`, loses
the bevel), disabled (`grayscale(0.6)`, `opacity 0.55`, `cursor: not-allowed`),
loading (hides the label, shows `Spinner`, sets `aria-busy`, blocks the press).
Focus comes from the global `:focus-visible` rule, not from the component.
**GAP:** no per-variant focus ring, so a gold ring sits beside a gold button.

**`Chip`** — `children`, `selected?`, `onClick?`, `disabled?`, `icon?`,
`testId?`. Sets `aria-pressed`. Used for graphics quality.

**`MenuRow`** — `title`, `subtitle`, `icon`, `tone` (`gold` | `violet` |
`jade` | `coral`), `onClick`, `art?`, `disabled?`, `testId?`. 88px minimum
height, 2px ink outline, 4px bevel, top-edge gloss via `::after`.
States: hover, pressed (drops onto the bevel), disabled.
**GAP:** the subtitle fails contrast on jade and coral (see accessibility).

**`TabBar`** — `items` (`TabItem` = `id`, `label`, `icon`), `activeId`,
`onSelect`, `testId?`. Below 768px it keeps five and moves the rest behind a
More tab that opens a `Sheet`. Active tab is gold with an ink border, a bevel
and a 2px lifted icon; `aria-current="page"` is set. Tab height 56px, label
14px, truncated with an ellipsis.

**`RadialMenu`** — `actions` (`RadialAction` = `id`, `label`, `icon`,
`onSelect`, `disabled?`), `radius?`, `arcFrom?`, `arcTo?`, `centreIcon?`,
`centreLabel?`, `testId?`. Centre button sets `aria-expanded` and swaps its
label between the open and closed name.

### Surfaces

**`Screen`** — `children`, `header?`, `footer?`, `background?`, `wide?`,
`testId?`. The standard page frame: capped at `--shell-max`, `--shell-max-wide`
when `wide`.

**`Panel`** — `children`, `title?`, `action?`, `flush?`, `raised?`,
`className?`, `testId?`.

**`Sheet`** — `open`, `title`, `onClose`, `children`, `testId?`. Bottom sheet
on a phone, side panel from 768px. `role="dialog"`, `aria-modal`, labelled,
`tabIndex={-1}` and focused on open, Escape closes, scrim click closes.
**GAP:** no focus trap, and the page behind is not made `inert`.

**`Modal`** — `open`, `title`, `onClose`, `children`, `actions`, `testId?`.
Same dialog semantics and the same gap.

**`Toast` / `ToastHost`** — `message`, `tone?` (`info` | `success` |
`warning` | `error`). The host is an `aria-live="polite"` region.

### Data display

**`Meter`** — `label`, `value` (0–1), `tone?` (`gold` | `jade` | `coral` |
`violet`), `icon?`, `showValue?`, `slim?`, `testId?`. Track is a
`role="progressbar"` with `aria-valuenow/min/max` and `aria-label`. `slim`
drops the label row — used for the XP bar.

**`NeedBar`** — `label`, `value` (0–100), `tone` (`health` | `hunger` |
`sanity` | `energy`), `icon`, `testId?`. Exports `NEED_CRITICAL`. Below the
critical threshold the fill throbs and the label turns coral.

**`PlayerListPanel`** — `players` (`PlayerEntry` = `id`, `name`,
`characterId`, `level`, `online`, `host`), `capacity`, `onOpen?`, `compact?`,
`testId?`. `compact` collapses to a tappable avatar stack.

**`QuestCard`** — `name`, `condition`, `progress?`, `testId?`.

**`AlertCard`** — `title`, `countdown`, `actionLabel`, `onAction`, `icon?`,
`testId?`.

**`ActionTag`** — `label`, `icon`, `onClick?`, `testId?`. The floating verb
tag over a world object.

**`SpeechBubble`** — `text`, `speaker?`, `tail?` (`left` | `right`),
`testId?`. `role="note"`.

**`CoinChip`** — `amountMinor`, `onAdd?`, `testId?`. The `+` is a separate
button labelled "Get more coins".

**`TopBar`** — `name`, `characterId`, `level`, `xpFraction`, `coinsMinor`,
`onAvatar?`, `onAddCoins?`, `extra?`.

**`Avatar`** — `characterId`, `size?`, `onClick?`, `label?`, `testId?`.

**`RaccoonMark`** — `characterId`, `variant?` (`head` | `body`), `size?`,
`title?`. SVG with `role="img"` and a label.

**`Wordmark`** — `width?`, `compact?`, `idle?`, `testId?`. `role="img"`,
labelled "ROOMATE, Life in the Trenches". `idle` adds the breathing motion.

### Input

**`Field`** — `label`, `value`, `onChange`, `placeholder?`, `error?`,
`hint?`, `maxLength?`, `showCount?`, `testId?`. Sets `aria-invalid` and
`aria-describedby`.

**`Slider`** — `label`, `value`, `onChange`, `icon?`, `disabled?`, `testId?`.
Native range input with `aria-label`.

**`Toggle`** — `label`, `checked`, `onChange`, `hint?`, `disabled?`,
`testId?`. `role="switch"` with `aria-checked`.

### Feedback and states

**`Spinner`** — `size?`, `label?`. `role="status"`.
**`Skeleton`** — `width?`, `height?`, `circle?`, `className?`. `aria-hidden`.
**`EmptyState`** — `icon`, `title`, `line`, `action?`, `testId?`.

### Decoration

**`NightCity`** — the parallax skyline behind the title and home screens.
`aria-hidden`. Deterministic: it seeds its own noise rather than calling
`Math.random` at render.

### Helpers

`cx(...)` class joiner · `tap()` haptic (`navigator.vibrate` where offered) ·
`useCountUp(value, ms)` · `useMediaQuery` / `useIsWide` / `WIDE_QUERY` ·
`vars()` typed custom properties · `useDismissable(open, onClose)` shared
dialog behaviour.

---

## 7. State coverage matrix

| State    | Covered by                                                                                       | Gaps                                                                                                                       |
| -------- | ------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------- |
| Rest     | every component                                                                                  | —                                                                                                                          |
| Hover    | `Button`, `MenuRow`, `TabBar`, `Chip`                                                            | `ActionTag`, `AlertCard` action, `RadialMenu` items                                                                        |
| Pressed  | `Button`, `MenuRow`, `TabBar`                                                                    | `Chip`, `Avatar`, `CoinChip` `+`                                                                                           |
| Disabled | `Button`, `MenuRow`, `Chip`, `Slider`, `Toggle`                                                  | `RadialMenu` accepts `disabled` on an action but draws no distinct style                                                   |
| Focus    | one global `:focus-visible` rule in `global.css`                                                 | no component-level ring; gold ring on a gold surface is invisible                                                          |
| Loading  | `Button` (`loading`), `Spinner`, `Skeleton`                                                      | **`Skeleton` is exported but used by no screen and no HUD panel.** Every list currently appears fully formed or not at all |
| Empty    | `EmptyState`, used by `Inventory`, `Events`, `Leaderboard`, `Friends`, `Shop`                    | good coverage                                                                                                              |
| Error    | `Field` (`error`), `Toast` (`error` tone), `ErrorScreen` (`roomNotFound`, `roomFull`, `offline`) | no inline error on `Slider`, `Toggle`, `Sheet`                                                                             |

---

## 8. The two bars of the brand, as built

**Shell bottom bar** (`SHELL_TABS` in `apps/client/src/screens/navigation.tsx`):
Home, Friends, Stats, Shop. Matches the app board.

**In-flat bottom bar** (`FLAT_TABS`): Home, Shop, Inventory, Map, Friends,
Leaderboard, Events. Matches the HUD board's seven.
**GAP:** `FLAT_TABS` is exported but the HUD (`apps/client/src/hud/Hud.tsx`)
does not render a `TabBar`. The in-flat navigation on the board is not on
screen.

---

## 9. Rules for adding to the kit

1. A new colour, size, radius or duration goes in `tokens.css` or nowhere.
2. A component lives in one file in `apps/client/src/ui`, with a sibling
   `*.module.css`, and is exported from `index.ts`.
3. Every interactive component must state, in its own stylesheet, what hover,
   pressed, disabled and focus look like. Inheriting the global focus ring is
   acceptable only on a dark surface.
4. No emoji. Lucide icons only, `strokeWidth` 2.4 at 22px in navigation.
5. No text below `--t-small`. No tap target below `--touch-min`.
6. Every animation has a reduced-motion path.
7. Player-facing words live in `packages/content/src/copy`, reached through
   `t()`. A string typed into a component is a bug.
