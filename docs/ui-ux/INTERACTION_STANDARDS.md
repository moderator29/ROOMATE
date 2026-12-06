# ROOMATE interaction standards

Audited 2026-12-05. Touch is the main input. Everything here is a rule for new
work and a checklist for review.

---

## 1. Touch targets

- **Minimum 44x44 CSS pixels.** `--touch-min` is 44px and `global.css` sets
  `min-height` and `min-width` on every bare `button`, so the floor holds even
  where a component forgets.
- Button sizes: `s` 44px, `m` 52px, `l` 62px. `MenuRow` is 88px minimum.
  `TabBar` tabs are 56px tall and share the width equally.
- **Minimum 8px between two targets** (`--s-2`). Two 44px buttons touching is
  a mis-tap waiting to happen.
- Text is never below 14px (`--t-small`).
- An icon-only button must carry an `aria-label`, and the visible icon may be
  smaller than the target: pad, do not grow the glyph.

## 2. The thumb zone, phone portrait

On 390x844 held in one hand, the comfortable arc is the bottom 45% of the
screen and the 60% of the width nearest the holding thumb. Our layout:

| Zone                                  | Owner                                           | Rule                                                         |
| ------------------------------------- | ----------------------------------------------- | ------------------------------------------------------------ |
| Bottom left, 160x160 from the corner  | **the joystick**                                | nothing else may be drawn here, ever                         |
| Bottom right, 160x200 from the corner | **the action button and the emote button**      | nothing else may be drawn here, ever                         |
| Bottom centre strip between them      | quest and alert cards, bottom bar               | must not extend into either corner box                       |
| Top row                               | clock pill, coin chip, settings gear, roommates | read-only or rarely tapped; a two-handed reach is acceptable |
| Top right needs card                  | status only                                     | never make it the only way to do something                   |

The joystick (`apps/client/src/input/Joystick.tsx`) is a floating stick: the
pad is 142px across (`(RADIUS 44 + KNOB 54 / 2) * 2`) and the knob appears
wherever the thumb lands inside it, so the player never has to look down.

The radial wheel is anchored above the right thumb, not at the centre of the
screen, per VISION section 7.

**Current failure.** In `docs/screens/hud/phone.png` and `phone-small.png`
the Current Quest card overlaps the gold radial centre button, and at 360px
it also overlaps a speech panel that is clipped off the left edge. Both
corner boxes are clear, so the joystick and action button are safe, but the
quest card must be clipped or moved, not layered.

## 3. Gesture vocabulary

Keep it short. A player should never need to be taught a gesture.

| Gesture                                        | Meaning               | Where                                                                                          |
| ---------------------------------------------- | --------------------- | ---------------------------------------------------------------------------------------------- |
| Tap                                            | activate              | everywhere                                                                                     |
| Press and hold on the pad                      | steer                 | joystick only                                                                                  |
| Long press on your raccoon                     | open the radial wheel | planned by VISION section 7; **not implemented** — the wheel opens only from its centre button |
| Swipe down on a sheet                          | close it              | `Sheet` has a grabber; **the drag is not implemented**, only the scrim tap and Escape          |
| Swipe sideways on the stacked quest/alert card | next card             | specified by VISION section 7 for phones; **not implemented**                                  |
| Pinch, double tap, two-finger anything         | nothing               | disabled by `touch-action` and the viewport meta                                               |

Everything reachable by a gesture must also be reachable by a tap. No gesture
is the only route to anything today, and it must stay that way.

## 4. What the browser may never do

Enforced in `apps/client/src/styles/global.css` and `apps/client/index.html`:

- `html, body, #root { overflow: hidden; overscroll-behavior: none; }` — no
  scroll, no rubber band.
- `body { touch-action: manipulation; user-select: none;
-webkit-tap-highlight-color: transparent; }` — no double-tap zoom, no text
  selection, no grey flash.
- `canvas { touch-action: none; }` — the joystick owns its pointer.
- `input { user-select: text; }` — typing a name still works.

The viewport meta carries `maximum-scale=1.0, user-scalable=no`. That stops
pinch zoom, and it also breaks a player's own text scaling. See
`ACCESSIBILITY.md`: this needs to go, and pinch must be stopped by
`touch-action` alone.

## 5. Feedback: every action answers

**Rule.** Every player action produces at least two of: a sound, a motion, a
visible state change, a mark in the world, a haptic.

| Action                | Sound | Motion                                | Visible                          | Haptic              |
| --------------------- | ----- | ------------------------------------- | -------------------------------- | ------------------- |
| Any button press      | yes   | drops 4px onto its bevel              | fill brightens                   | `tap()` where wired |
| Tab change            | yes   | icon lifts 2px                        | tab turns gold                   | yes                 |
| Start an interaction  | yes   | button becomes a progress ring        | ring fills, label names the verb | yes                 |
| Cancel an interaction | yes   | ring collapses                        | returns to the action button     | yes                 |
| Emote                 | yes   | mark rises over the head              | mark in world                    | yes                 |
| Need crosses critical | yes   | the bar throbs, the icon pulses       | label turns coral                | no                  |
| Coins change          | yes   | counts up, never snaps (`useCountUp`) | chip number moves                | no                  |
| Error                 | yes   | toast springs in                      | coral toast, polite live region  | no                  |

`tap()` in `apps/client/src/ui/haptics.ts` is the only haptic entry point; it
is a no-op where `navigator.vibrate` is absent. It is called from the HUD's
action, cancel and emote buttons. **GAP:** it is not called from `Button`,
`TabBar`, `MenuRow` or `Chip`, so the shell is silent to the thumb while the
flat is not.

**GAP.** The sound column above is the standard, not a complete report: audio
lives in `apps/client/src/audio` and is wired into the flat; shell screens
should be checked one by one against it before Gate 1 sign-off.

## 6. Timing and easing

Use the tokens. Do not type a duration.

| Thing                                 | Token        | ms  |
| ------------------------------------- | ------------ | --- |
| Press, hover, colour change           | `--dur-fast` | 120 |
| Element enters or leaves, meter fills | `--dur-base` | 220 |
| Screen transition, need bar settling  | `--dur-slow` | 380 |

Easing is always `--ease`, `cubic-bezier(0.22, 0.61, 0.36, 1)`: quick out,
soft landing. An entrance may overshoot; an exit never should.

Other constants already in the build, worth keeping consistent:

- List stagger: 30ms per row in the shell, 60ms per row in the needs panel.
- Count-up: 420ms for a need, which is slow enough to read.
- Critical throb: 1100ms on the bar, 900ms on the icon.
- Toast dwell: see `apps/client/src/state/toasts.ts`.

All of it collapses to zero under reduced motion, twice over: the duration
tokens go to `0ms`, and `global.css` forces every animation and transition to
`0.001ms` for both `prefers-reduced-motion` and `html[data-motion="reduced"]`.

## 7. Latency and honesty

- Optimistic first: the button reacts before the server answers.
- Anything over 150ms shows a loading state. `Button loading` for an action,
  `Skeleton` for a list, `Spinner` for a whole panel.
- Anything that can fail has a friendly line and a retry.
  `ErrorScreen` covers `roomNotFound`, `roomFull` and `offline`.
- Never move a control while a finger is on its way to it. A list that
  finishes loading must not reflow the buttons under the thumb.

## 8. Review checklist

- [ ] Every target 44px or more, 8px apart.
- [ ] Nothing new in the two bottom corner boxes.
- [ ] Nothing depends on hover.
- [ ] Every action has sound or motion plus a visible change.
- [ ] Every duration comes from a token.
- [ ] A reduced-motion path exists.
- [ ] The screen does not scroll, bounce or zoom.
- [ ] Tested at 390x844 first, then 360x780, then the tablets, then desktop.
