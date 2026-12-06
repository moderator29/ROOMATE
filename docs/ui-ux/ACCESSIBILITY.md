# ROOMATE accessibility audit

WCAG 2.2 level AA. Audited 2026-12-05 against the code in
`apps/client/src` and the screenshots in `docs/screens/`.

Every contrast ratio below was **computed** from the real hex values in
`apps/client/src/styles/tokens.css` using the WCAG relative-luminance
formula, with alpha-composited colours resolved against their real backdrop.
None is estimated.

Thresholds used: **4.5:1** normal text, **3:1** large text (18.66px bold or
24px regular and above), **3:1** non-text user-interface components and
graphical objects (1.4.11).

---

## 1. Contrast: the full table

### Text on night surfaces — all pass comfortably

| Foreground           | Background           | Ratio     | Needs | Verdict |
| -------------------- | -------------------- | --------- | ----- | ------- |
| cream `#fff6e4`      | night-deep `#171233` | **16.70** | 4.5   | pass    |
| cream                | night `#221a4a`      | **14.87** | 4.5   | pass    |
| cream                | night-lift `#2e2459` | **12.93** | 4.5   | pass    |
| cream-soft `#cfc3e8` | night-deep           | **10.78** | 4.5   | pass    |
| cream-soft           | night                | **9.60**  | 4.5   | pass    |
| cream-soft           | night-lift           | **8.35**  | 4.5   | pass    |
| gold `#f5b427`       | night-deep           | **9.77**  | 4.5   | pass    |
| gold                 | night                | **8.70**  | 4.5   | pass    |
| gold                 | night-lift           | **7.56**  | 4.5   | pass    |
| gold-deep `#c8830d`  | night-deep           | **5.73**  | 4.5   | pass    |
| ink `#120e26`        | gold                 | **10.25** | 4.5   | pass    |
| ink                  | gold-deep            | **6.01**  | 4.5   | pass    |
| ink                  | cream                | **17.51** | 4.5   | pass    |
| ink                  | cream-soft           | **11.31** | 4.5   | pass    |

The dark chrome is in excellent shape. Every failure below is on a
**category colour**.

### Text on category colours — five failures

| Foreground | Background       | Ratio    | Needs | Verdict  |
| ---------- | ---------------- | -------- | ----- | -------- |
| cream      | violet `#7c4ddb` | **4.96** | 4.5   | pass     |
| cream      | coral `#e0533f`  | **3.57** | 4.5   | **FAIL** |
| cream      | jade `#2f9e6a`   | **3.14** | 4.5   | **FAIL** |
| cream      | gold-deep        | **2.92** | 4.5   | **FAIL** |
| cream-soft | violet           | **3.20** | 4.5   | **FAIL** |
| cream-soft | coral            | **2.30** | 4.5   | **FAIL** |
| cream-soft | jade             | **2.03** | 4.5   | **FAIL** |

Where these land in the real build:

- `Button variant="danger"` is cream on coral. Its label at size `m` is 16px
  bold — **below** the 18.66px large-text threshold, so it needs 4.5 and gets
  **3.57**. The Settings reset button and its confirm button are both this.
- Any jade confirm or success button is cream on jade, **3.14**.
- `MenuRow` titles are 20px bold uppercase, which counts as large text, so
  3.14 on jade and 3.57 on coral squeak past the 3:1 bar. The **subtitles**
  do not — see below.

### `MenuRow` subtitles (14px, cream at 92% opacity)

| Row                                   | Composited colour | Ratio    | Needs | Verdict          |
| ------------------------------------- | ----------------- | -------- | ----- | ---------------- |
| Gold (ink at 80%) `#3f2f26` on gold   |                   | **6.95** | 4.5   | pass             |
| Violet, cream 92% `#f5e8e3` on violet |                   | **4.45** | 4.5   | **FAIL by 0.05** |
| Coral, cream 92% `#fde9d7` on coral   |                   | **3.25** | 4.5   | **FAIL**         |
| Jade, cream 92% `#eeefda` on jade     |                   | **2.89** | 4.5   | **FAIL**         |

On the Home screen this is "Be who you want" under CREATE CHARACTER (violet),
"Adjust your game" under SETTINGS (jade) and "See who's the best" under
LEADERBOARD (coral). Three of the four subtitles on the first screen a player
sees are below AA.

### Non-text: borders, dividers, meters

| Element                                         | Ratio    | Needs | Verdict        |
| ----------------------------------------------- | -------- | ----- | -------------- |
| night-edge `#4b3d86` border on night-lift       | **1.53** | 3.0   | **FAIL**       |
| night-edge border on night-deep                 | **1.97** | 3.0   | **FAIL**       |
| ink-soft `#3a3060` on night-deep                | **1.51** | 3.0   | **FAIL**       |
| `Meter` gold fill on its track (`#1c1638`)      | **9.37** | 3.0   | pass           |
| `Meter` jade fill on its track                  | **5.09** | 3.0   | pass           |
| `Meter` coral fill on its track                 | **4.49** | 3.0   | pass           |
| `Meter` violet fill on its track                | **3.23** | 3.0   | pass, narrowly |
| `ui/NeedBar` jade fill on its track (`#16112e`) | **5.39** | 3.0   | pass           |
| jade on night-deep (icon)                       | **5.31** | 3.0   | pass           |
| coral on night-deep (icon)                      | **4.68** | 3.0   | pass           |
| coral on night-lift (icon)                      | **3.62** | 3.0   | pass           |
| violet on night-deep (icon)                     | **3.37** | 3.0   | pass, narrowly |

`--c-night-edge` is the token VISION names for "card borders, dividers". At
1.53:1 on a card it is decoration, not a boundary. Where a border is the only
thing separating two regions, that is a 1.4.11 failure.

### Disabled states (informational — WCAG exempts them)

| Element                                                      | Ratio    |
| ------------------------------------------------------------ | -------- |
| Disabled primary button face (gold at 55%) `#916b2c` vs page | **3.71** |
| Disabled primary label (ink at 55%) on that face             | **2.29** |

Exempt from 1.4.3, but 2.29:1 is illegible. A disabled button a player cannot
read is a button they will tap anyway. Raise it.

---

## 2. Concrete failures and the fix for each

### A. Viewport blocks text scaling — **1.4.4 Resize Text, AA**

`apps/client/index.html`:

```
content="width=device-width, initial-scale=1.0, maximum-scale=1.0,
         user-scalable=no, viewport-fit=cover"
```

`maximum-scale=1.0, user-scalable=no` stops a player enlarging the page. iOS
Safari has ignored it since iOS 10, but Android Chrome honours it.

**Fix.** Delete `maximum-scale=1.0, user-scalable=no`. Pinch zoom on the game
screen is already prevented by `touch-action: manipulation` on `body` and
`touch-action: none` on the canvas, which is the correct mechanism. Keep
`viewport-fit=cover`.

### B. Nothing survives 200% text — **1.4.4 and 1.4.10 Reflow, AA**

`html, body, #root { overflow: hidden; }` and fixed-height bars mean that at
200% text the Home menu rows, the Settings panels and the create-character
steps are clipped with no way to reach them. The screenshots already show
this at 100%: at 360x780, "The Bill-Payer" wraps to two lines inside its
card and "The Freeload…" is cut off at the right edge.

**Fix.** Allow the shell screens (everything but `play`) to scroll inside
`Screen`'s content area, with `overscroll-behavior: contain`. Keep
`overflow: hidden` on the flat only. Test at 200% at 390x844.

### C. Text on jade, coral and gold-deep — **1.4.3 Contrast, AA**

The five failures above.

**Fix, smallest change that works.** Add two tokens and use them:

- `--c-on-jade: #0d2b1d` (ink-dark green). Against jade this is above 7:1.
- Keep ink `#120e26` on coral: **4.91**, which passes.
- For the danger button, either use ink on coral (4.91) or darken the fill to
  coral-deep `#9d3022` and keep cream.
- For `MenuRow` subtitles on violet, coral and jade, drop the 92% opacity and
  use full cream, then darken the three fills one step, or move the subtitle
  to ink on the two light-enough fills. Deciding per tone is better than one
  rule: run the numbers again after the change.

### D. Borders invisible — **1.4.11 Non-text Contrast, AA**

`--c-night-edge` at 1.53:1 on night-lift.

**Fix.** Either use the existing ink outline (`--c-ink`, 2px) as the boundary,
which is what the app board actually draws, or lighten the divider token to
roughly `#7d6cc0` and re-measure. Do not do both: the board's language is a
dark outline plus a bevel, not a pale hairline.

### E. Focus ring is invisible on gold — **1.4.11 and 2.4.13 Focus

Appearance**

`global.css` gives one ring to everything:
`outline: 3px solid var(--c-gold); outline-offset: 3px`.

Gold on night-deep is 9.77:1 — excellent. Gold on gold is **1:1**. The 3px
offset usually puts the ring on a dark backdrop and saves it, but not when
a gold control sits on a gold surface: the `+` button inside the coin chip,
a gold `Button` inside a gold `MenuRow`, the active gold tab lifted inside
the bar.

**Fix.** Two-tone ring:
`outline: 3px solid var(--c-gold); box-shadow: 0 0 0 6px var(--c-ink);`
so one of the two always contrasts. Add a `:focus-visible` rule to
`Button.module.css` and `MenuRow.module.css` that swaps the ring to ink on
gold tones.

### F. No focus trap in dialogs — **2.4.3 Focus Order, 4.1.2**

`apps/client/src/ui/useDismissable.ts` focuses the panel and handles Escape.
It does not trap Tab, and neither `Sheet` nor `Modal` marks the page behind
as `inert` or `aria-hidden`. A keyboard or screen-reader user tabs straight
out of the dialog into the screen underneath, which is still interactive.

**Fix.** In `useDismissable`, add `inert` to the app root while open (React 19
supports the attribute) and cycle Tab between the first and last focusable
element in the panel. Restore focus to the opener on close — that is also
missing.

### G. The game is invisible to a screen reader — **1.1.1, 4.1.3**

The three.js `Canvas` in `apps/client/src/scene/HouseScene.tsx` has no
`role`, no `aria-label` and no text alternative. Needs, the clock, the room
you are in, who is in the flat and what just happened are all conveyed
visually or inside the canvas.

**Fix, in rising order of effort.**

1. Give the canvas `role="img"` and an `aria-label` that names the room and
   the flat, updated as the player moves. One line of work.
2. Add a visually hidden `aria-live="polite"` region beside the HUD that
   announces: room changes, a need crossing the complaint or critical
   threshold, an interaction starting and finishing, an event arriving, a
   roommate joining or leaving. The data for all of these is already in
   `useGameStore`.
3. The existing `ToastHost` is already `aria-live="polite"` — route game
   events through it and most of step 2 is free.

### H. The needs panel reads only as colour — **1.4.1 Use of Colour**

`docs/screens/hud/phone.png` shows three bars distinguished by an icon colour
(jade heart, gold bowl, violet face) and nothing else. For a player with
deuteranopia the jade and the gold are close; for one with tritanopia the
violet and the jade are close.

The code has since improved: `ui/Meter` renders its `label` text above the
track, and `hud/NeedBar` passes "Health", "Hunger" and "Sanity" into it. **The
committed screenshots therefore do not match the current code and must be
retaken** before anyone judges this one. What still needs doing either way:

- Show the number as well as the bar (`Meter showValue`) — shape and digits,
  not hue.
- The critical state is a throb plus a coral label; the throb is removed
  under reduced motion, so the colour change must carry it alone. Add a
  warning glyph next to a critical need.
- Distinguish the three icons by **silhouette** as well as colour. Heart,
  bowl and face already differ — keep it that way and never add two round
  icons.

### I. Category colour is the only signal on the Home rows — **1.4.1**

Gold Play, violet Create, jade Settings, coral Leaderboard. Each also has a
distinct Lucide icon and its own words, so this passes. Keep that rule: a
category colour is never the only difference between two rows.

### J. Colour-blind check on the whole palette

Gold `#f5b427` and coral `#e0533f` are the risky pair under protanopia: both
collapse towards a muddy yellow-brown. They are used for "primary action" and
"danger" respectively. In the Settings reset modal they sit side by side as
the two buttons.

**Fix.** The secondary button is already night-lift with a gold outline, not
a solid colour, so the current modal is fine. The rule going forward:
**never put a gold button beside a coral button as the only distinction
between keep and destroy** — one of the two must be outlined rather than
filled, and both must be labelled with a verb, which they are
("Keep my flat" / the reset action).

### K. Target size and spacing — **2.5.8, AA (24px)** — pass

`--touch-min` is 44px, enforced globally on `button`. Comfortably above the
24px AA requirement and at the 44px AAA requirement.

### L. Focus not obscured — **2.4.11, AA** — at risk

The bottom tab bar is fixed over the content with a gradient. Once the shell
screens scroll (fix B), a focused control at the bottom of a list will sit
underneath it.

**Fix.** Add bottom padding to `Screen`'s content equal to the bar height
plus `--safe-bottom`, and `scroll-padding-bottom` to match.

### M. Reduced motion — pass, and well done

Both the OS preference and the in-game Settings toggle are honoured, the
duration tokens collapse, and `global.css` additionally kills every keyframe
animation for both. The HUD repeats the opt-out for its own animated classes.
This is the best-implemented accessibility feature in the build.

### N. Keyboard movement — pass, with one gap

`apps/client/src/input/useInput.ts` gives WASD and the arrow keys, Shift to
run, normalised diagonals, `preventDefault` so arrows do not scroll, and a
clear on blur and tab hide so no key sticks down. Good.

**Gap.** There is no keyboard shortcut for interact, cancel or emote. A
desktop player must leave the keys and click the on-screen button. Not a WCAG
failure — the buttons are focusable and operable — but it makes the game
awkward to play one-handed on a keyboard. Suggest `E` to interact, `Escape`
to cancel, `1`–`4` for emotes.

### O. Language and page title — pass

`<html lang="en">`, a real `<title>`, a real `<meta name="description">`.

### P. One-handed reach — pass in the flat, fail in the shell

In the flat the joystick and the action button are both in the bottom
corners, which is correct. In the shell, the `SubHeader` back arrow is top
left: on a 390x844 phone held in the right hand, that is the hardest pixel on
the screen to reach, and it is the only way back from Settings, Create and
every list screen.

**Fix.** Keep the top-left arrow for discoverability, and add a swipe-from-
the-left-edge back gesture, or a secondary Back in the footer of long
screens. The browser and Android back buttons already work; iOS standalone
has neither.

---

## 3. Summary of failures

| #   | Issue                                                       | Criterion      | Severity           |
| --- | ----------------------------------------------------------- | -------------- | ------------------ |
| A   | `user-scalable=no` in the viewport                          | 1.4.4          | high, one-line fix |
| B   | No reflow or scroll at 200% text                            | 1.4.4, 1.4.10  | high               |
| C   | Text on jade (3.14), coral (3.57), subtitles 2.89–4.45      | 1.4.3          | high               |
| D   | `--c-night-edge` borders at 1.53                            | 1.4.11         | medium             |
| E   | Gold focus ring invisible on gold                           | 1.4.11, 2.4.13 | medium             |
| F   | No focus trap, no focus restore, page behind not inert      | 2.4.3, 4.1.2   | medium             |
| G   | Canvas has no text alternative, no live region              | 1.1.1, 4.1.3   | high               |
| H   | Needs readable by colour alone; screenshots stale           | 1.4.1          | medium             |
| L   | Focus will be obscured by the tab bar once screens scroll   | 2.4.11         | low, do it with B  |
| P   | Back is top-left only, no gesture, no browser chrome in PWA | usability      | medium             |

Passing and worth protecting: reduced motion, target size, keyboard
movement, dialog Escape, live-region toasts, `lang`, progressbar semantics on
every meter, `aria-current` on tabs, `aria-pressed` on chips,
`aria-expanded` on the radial wheel, labelled icon-only buttons throughout.

---

## 4. What I could not assess

- **Screen-reader behaviour in practice.** This is a static audit. VoiceOver
  on iOS and TalkBack on Android need a real pass once the HUD is on the
  `play` route.
- **The in-flat HUD as a player meets it.** `Router.tsx` routes `play` to
  `PlayScreen`, which has no HUD. The HUD was audited from its source and
  from development screenshots, not from the shipped journey.
- **Audio cues.** Whether every action has a sound, and whether the mute and
  volume settings reach every one, needs listening to, not reading.
- **Motion sickness.** The fixed three-quarter camera should be safe, but the
  follow damping needs a judgement from a person.
- **Text scaling at 200%.** Predicted from the CSS, not measured, because the
  screenshots in `docs/screens/` are all at 100%.
