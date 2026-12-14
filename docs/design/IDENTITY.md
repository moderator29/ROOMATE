# The ROOMATE identity system

Lane 25, 14 December 2026. Owner of the icon set, the control family, the motion language and the flow transitions. Lane 5 keeps every screen's layout and restyles screens with these parts; Lanes 4 and 8 consume them.

The founder's words, 14 December late night: *"the icons looks buttons the flows needs to be upgrade to new clean looks… it should be identity system of ROOMATE… Make it fucking amazing."* Story mode gets the same flows.

What we match: the compact charcoal-glass controls in `docs/refs/benchmark/2026-12-14/05-interior-ringlight.png` and `02-pool-garden-landscape.png` (thin white glyphs, rounded dark pills, very little chrome over a bright 3D frame), on the neutral base ruled in DECISIONS 14 December 19:00. We take the quality, never the layout.

## 1. Principles

1. **The world is the colour.** Controls are neutral: near-black and charcoal glass, off-white type, hairline edges. Place colour is an accent layer (Lane 5's theme layer). Purple stays in the logo and the loading identity only.
2. **Gold means one thing.** The single primary action on a screen, and anything earned. Never a surface, never a filter, never "selected".
3. **Small and sharp.** Controls are 36 to 40 px to the eye inside a 44 px touch area. Icons are 18 px. Chips are 28 px. Text never under 14 px.
4. **Every state is drawn.** Rest, hover, pressed, disabled, loading. Hover is a bonus for pointers; nothing depends on it.
5. **Nothing pops.** Arrivals decelerate in, departures accelerate out and take less time. A hand-over between places passes through a veil.
6. **Controls are silent.** The founder's rule (9 December, kept 14 December): no sound on any button, tab, toggle, panel or toast. A phone buzzes (haptics); the speaker is for the game. World events and money arriving may sound (`ui/feedback.ts`, `docs/design/SOUND-CATALOGUE.md` by Lane 29).
7. **No emoji.** Drawn glyphs only.

## 2. The icon family

| Rule      | Value                                                                                                     |
| --------- | --------------------------------------------------------------------------------------------------------- |
| Base set  | Lucide outlines (`lucide-react`, ISC), 24-unit grid, round caps and joins                                 |
| Our own   | Drawn on the same 24 grid with the same stroke: `ui/ChipIcon.tsx` (paw marks, the interaction chips)       |
| Sizes     | 14, 18, 22, 28, 40, 64, 96 px. 18 is the interface default; 14 sits in a line of text; 40+ is illustration |
| Stroke    | One optical table: 1.4 px at 14, 1.6 at 18, 1.75 at 22, 2 at 28, 2.25 at 40, 2.75 at 64, 3.25 at 96       |
| Colour    | `currentColor` always. An icon takes its control's text colour; it is never gold on its own               |
| Meaning   | One glyph per meaning. Before adding one, check the list for an icon that already says it                 |

How it is built: `apps/client/src/ui/icons/`. `family.tsx` wraps a Lucide icon so its size snaps to the scale, its stroke comes from the table (a call site's own `strokeWidth` is ignored) and the svg carries `data-icon="family"`. `index.ts` is the list of every icon the client may draw. Screens import from `ui/icons/index.ts`, never from `lucide-react`.

## 3. The control family

One sheet, `apps/client/src/ui/family.module.css`, and three components built from it (`Button`, `IconButton`, `Chip`, public APIs unchanged). A screen whose own markup needs a raw `<button>` composes the family in its stylesheet without touching layout: `.close { composes: iconKey from '../../ui/family.module.css'; }`.

| Member              | Face                                         | Size to the eye             | Use                                              |
| ------------------- | -------------------------------------------- | --------------------------- | ------------------------------------------------ |
| Primary             | Gold face, dark type, 1 px inner top light   | 40 (s 36, l 44, hero 48)    | The one action that matters on this screen       |
| Secondary           | Charcoal glass, hairline edge, off-white     | 40                          | Every other worded action                        |
| Ghost               | No face; soft type, a faint fill on hover    | 40                          | Tertiary: "Not now", "Skip", inline links         |
| Danger              | Deep red face                                | 40                          | Throws something away                            |
| Calm                | Charcoal glass with a green edge             | 40                          | A quiet confirm beside a primary                 |
| Icon key            | Charcoal glass square, 18 px glyph           | 40 x 40                     | Close, back, settings, undo                      |
| Chip                | Charcoal glass, 28 px; selected is off-white | 28                          | Filters, tags, picker options                    |

Shape: 12 px corner on controls, 8 px on chips. One 1 px edge. One soft shadow. No ink outlines and no solid lip (the 9 December "key" look is retired).

States, the same for every member:

| State    | What changes                                                                                |
| -------- | ------------------------------------------------------------------------------------------- |
| Rest     | The face                                                                                    |
| Hover    | The glass lifts a step and the edge brightens (gold faces brighten 6%). Pointer devices only |
| Pressed  | Scales to 0.96 in `--motion-press`, shadow tightens (gold darkens 6%)                       |
| Focus    | A 2 px off-white ring on a 2 px dark gap: visible on glass and on a bright frame             |
| Disabled | 38% opacity, no shadow, `not-allowed`                                                       |
| Loading  | Keeps its colour and its label; a ring takes the icon's place; presses are blocked           |

Touch: every member's `::after` extends the hit area to 44 px however small the face.

Tokens (`apps/client/src/styles/identity.css`): `--id-ink-0…4`, `--id-text`, `--id-text-soft`, `--id-text-faint`, `--id-line`, `--id-line-strong`, `--id-glass`, `--id-gold*`, `--icon-s/m/l/xl`, `--ctl-h-s/--ctl-h/--ctl-h-l/--ctl-h-hero`, `--ctl-hit`, `--ctl-radius`, `--chip-h`, `--chip-radius`, `--press-scale`, `--disabled-opacity`. On a short screen (max-height 560) the faces drop to the low end of the band; the hit area never shrinks.

## 4. The motion language

| Token             | Value  | Curve                                | Use                                                    |
| ----------------- | ------ | ------------------------------------ | ------------------------------------------------------ |
| `--motion-press`  | 90 ms  | `--ease-press`                       | A control answering the thumb                          |
| `--motion-state`  | 140 ms | `--ease-standard`                    | Hover, selection, a value swapping                     |
| `--motion-enter`  | 260 ms | `--ease-enter` (decelerate)          | A panel, sheet, card, toast or page arriving           |
| `--motion-exit`   | 180 ms | `--ease-exit` (accelerate)           | The same leaving: always shorter than its entrance     |
| `--motion-flow`   | 520 ms | veil up, hold, veil down             | One place handing over to another                      |
| `--motion-reveal` | 760 ms | `--ease-enter`                       | The world appearing behind the veil                    |

Curves: enter `cubic-bezier(0.16, 1, 0.3, 1)`, exit `cubic-bezier(0.55, 0, 0.75, 0.2)`, standard `cubic-bezier(0.2, 0, 0, 1)`, press `cubic-bezier(0.3, 0, 0.5, 1)`. No overshoot on controls; a reward may use Lane 5's `--ease-pop`.

Enter and exit shapes: a side sheet comes in 18% from its own edge with a 0.98 scale and a fade; a page slides 9% with parallax; a card rises 4 px and fades. Exits reverse the move at the exit timing.

Code that must wait for an animation reads the token (`ui/motion.ts`, `motionMs('--motion-exit')`), never a copied number. Reduced motion (the OS setting or the in-game setting) sets every `--motion-*` token to 0 and the press scale to 1.

## 5. Flow transitions

| Flow                        | Status       | How it moves                                                                                                                                                                                       |
| --------------------------- | ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| First page to game          | Implemented  | Play raises the flow veil over the title (the title eases back a step). Under it the game mounts behind the game-reveal veil, which shows the loading identity (wordmark, running hairline). When the canvas has painted two frames the veil lifts over `--motion-reveal` while the world settles from 1.04 to 1. |
| Game to phone, and back     | Implemented  | The world dims (scrim) as the phone slides in from its edge on enter timing; it leaves on the shorter exit timing.                                                                                  |
| Phone app to a screen (shop, map, work…) and back to game | Implemented | Any change to or from the game world is a flow hand-over under the veil; there is never a second WebGL context and never a hard cut.                         |
| Screen to screen            | Implemented  | Page slide with parallax on enter/exit timing (forward from the right, back from the left).                                                                                                         |
| Map, shop, story stage      | Next         | The map's place panel and the shop's purchase card as side sheets on enter/exit; the story stage (Lane 8) enters through the veil with a letterbox.                                                  |

## 6. Story mode

Lane 8's story card, sheet and cutscene stage take these parts: family controls for every choice and skip, family icons, side sheets on enter/exit timing, and the cutscene stage entered through the flow veil. Lane 25 supplies the parts and the transitions; the layouts stay Lane 8's.

## 7. Guards

`tools/guards/identity.test.ts` fails the build if: a file outside `ui/icons/` imports `lucide-react`; an icon in the list bypasses the family; an emoji appears in the client or its copy; a family member loses a state or its 44 px touch area; `Button`, `IconButton` or `Chip` stop composing the family; a motion sheet writes a raw duration or curve; a motion token does not collapse for reduced motion; the count of hand-styled `<button>` elements rises above 102 (it may only fall).

`tests/e2e/identity-flow.spec.ts` runs the two flows in the game at every playing size: the veil appears on Play and lifts off the world; the phone's entrance and exit run on the motion tokens, the exit shorter; every icon on the game screen carries the family mark.

## 8. Still to move onto the family

The 102 hand-styled `<button>` elements in screens and the HUD (the phone's tiles, the title's settings and leaderboard links, the HUD keys, the den rows…) keep their own look until Lane 5 restyles each screen by composing the family. The list is in `docs/TODO.md` under Lane 25, "Needs improvement".

Next for Lane 25: the map, shop and story-stage flows; the 360° vehicle showroom and the premium purchase card (with Lane 5 and Lane 19's `VEHICLE-CONTRACT.md`), purchases only through the real wallet and announced after the transaction succeeds.
