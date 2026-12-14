# The ROOMATE identity system

Lane 25, 14 December 2026. Owner of the icon set, the control family, the motion language and the flow transitions. Lane 5 keeps every screen's layout and restyles screens with these parts; Lanes 4 and 8 consume them.

The founder's words, 14 December late night: _"the icons looks buttons the flows needs to be upgrade to new clean looks… it should be identity system of ROOMATE… Make it fucking amazing."_ Story mode gets the same flows.

What we match: the compact charcoal-glass controls in `docs/refs/benchmark/2026-12-14/05-interior-ringlight.png` and `02-pool-garden-landscape.png` (thin white glyphs, rounded dark pills, very little chrome over a bright 3D frame), on the neutral base ruled in DECISIONS 14 December 19:00. We take the quality, never the layout.

## 0. One system with design system v2 (reconciled 14 December, late night)

Lane 5's design system v2 is the base; this family is the layer on top. Where the two disagreed, BUILD-FLOW ruling 4 and the 19:00 neutral base decided, and the choice is written here for Lane 5:

| Question                  | v2                                                    | Family before                     | Now                                                                                                                              |
| ------------------------- | ----------------------------------------------------- | --------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| Surface of a control      | `surface.module.css` `glass` (in play), `row` (lists) | its own charcoal glass            | Family members **compose** v2's `glass`/`row`; the family adds only kind and states                                              |
| 44 px touch               | v2 `reach` / `reachChip` (an invisible margin)        | its own `::after`                 | v2's `reach`; the family's `::after` is gone                                                                                     |
| Key size                  | `--key` 40 (36 short), `--chip` 28, `--icon` 18       | `--ctl-h` 40/38                   | v2's `--key`, `--chip`; `--ctl-h` is an alias of `--key`                                                                         |
| Corner                    | `--radius-key` 10, `--radius-pill` 8                  | 12 / 8                            | v2's                                                                                                                             |
| Primary action            | `--c-gold`, now off-white on charcoal                 | gold gradient                     | **Off-white on charcoal** (19:00: core buttons neutral). Real gold is v2's `--c-earned`, for things earned only, never a control |
| Lip, bevel, sheen on keys | kept from 9 December                                  | removed                           | **Removed** (the "new clean looks"); pressed is a 0.96 scale on `--motion-press`                                                 |
| Motion                    | `--dur-*`, `--ease-*`                                 | `--motion-*`, `--ease-enter/exit` | Both exist; controls and flows use `--motion-*`. Folding `--dur-*` into one set is the next [25] item                            |
| Night                     | none                                                  | own ink tokens                    | The family redefines v2's `--c-night*`, `--c-scrim` and `--c-cream` under `html[data-hour='evening'                              | 'night']`, so every v2 surface follows the hour |
| Place colour              | `themes.css` `--theme-accent`                         | none                              | v2's, unchanged: accents only                                                                                                    |

`styles/global.css` imports `tokens.css`, `themes.css`, `identity.css`, then `motion.css` (the shared enters and exits).

Two order rules, added after review: **variants and states are doubled classes** (`.primary.primary`), so a variant outranks the composed v2 surface whichever sheet loads first; and **the 44 px reach is v2's recipe written in the family** (`--key-reach`, its anchor in a zero-specificity `:where()`) rather than composed, because composing v2's `reach` brought `position: relative` with it and put the story skip on top of "Tap to carry on" when the sheets loaded in the other order.

## 1. Principles

1. **The world is the colour.** Controls are neutral: near-black and charcoal glass, off-white type, hairline edges. Place colour is an accent layer (Lane 5's theme layer). Purple stays in the logo and the loading identity only.
2. **Gold means earned.** Real gold (`--c-earned`) is for coins, rewards and milestones only. The single primary action is the off-white key. Never a surface, never a filter, never "selected".
3. **Small and sharp.** Controls are 36 to 40 px to the eye inside a 44 px touch area. Icons are 18 px. Chips are 28 px. Text never under 14 px.
4. **Every state is drawn.** Rest, hover, pressed, disabled, loading. Hover is a bonus for pointers; nothing depends on it.
5. **Nothing pops.** Arrivals decelerate in, departures accelerate out and take less time. A hand-over between places passes through a veil.
6. **Controls are silent.** The founder's rule (9 December, kept 14 December): no sound on any button, tab, toggle, panel or toast. A phone buzzes (haptics); the speaker is for the game. World events and money arriving may sound (`ui/feedback.ts`, `docs/design/SOUND-CATALOGUE.md` by Lane 29).
7. **No emoji.** Drawn glyphs only.

## 2. The icon family

| Rule     | Value                                                                                                      |
| -------- | ---------------------------------------------------------------------------------------------------------- |
| Base set | Lucide outlines (`lucide-react`, ISC), 24-unit grid, round caps and joins                                  |
| Our own  | Drawn on the same 24 grid with the same stroke: `ui/ChipIcon.tsx` (paw marks, the interaction chips)       |
| Sizes    | 14, 18, 22, 28, 40, 64, 96 px. 18 is the interface default; 14 sits in a line of text; 40+ is illustration |
| Stroke   | One optical table: 1.4 px at 14, 1.6 at 18, 1.75 at 22, 2 at 28, 2.25 at 40, 2.75 at 64, 3.25 at 96        |
| Colour   | `currentColor` always. An icon takes its control's text colour; it is never gold on its own                |
| Meaning  | One glyph per meaning. Before adding one, check the list for an icon that already says it                  |

How it is built: `apps/client/src/ui/icons/`. `family.tsx` wraps a Lucide icon so its size snaps to the scale, its stroke comes from the table (a call site's own `strokeWidth` is ignored) and the svg carries `data-icon="family"`. `index.ts` is the list of every icon the client may draw. Screens import from `ui/icons/index.ts`, never from `lucide-react`.

Inline SVG is allowed in two lists, held by the guard. **Our own icons** (on the 24 grid with the family stroke, `data-icon="family"`): `ChipIcon`, `ChatIcon`, `ReactionMark`. **Drawings** (not icons): `ProgressRing`, `RotateCard`, the creator's garment thumbnails, the title's swash, `MapPlan`, `FlatRaccoon`, `NightCity`, `Wordmark`, `KeeperFace`. The former home-drawn sets `itemIcons` and `wayIcons` are Lucide lookup tables and now draw at family size and stroke. No component sets `strokeWidth` on an icon; literal sizes are on the scale.

**One coin** (ruled 14 December, critique A-4). Money has one mark: `ui/CoinMark.tsx`, a crown on a gold disc drawn on the 24 grid at the family sizes, in the earned gold (`--c-earned`). It replaces the two-coin Lucide outline (HUD wallet, phone, forecourt, story "Pay it", navigation, leaderboards) and the `/brand/coin.svg` picture (shop, jar, stash, trail, events, inventory, wallet panels). A guard keeps `Coins` out of the icon list and the picture out of the code.

## 3. The control family

One sheet, `apps/client/src/ui/family.module.css`, and three components built from it (`Button`, `IconButton`, `Chip`, public APIs unchanged). A screen whose own markup needs a raw `<button>` composes the family in its stylesheet without touching layout: `.close { composes: iconKey from '../../ui/family.module.css'; }`.

| Member    | Face                                         | Size to the eye          | Use                                           |
| --------- | -------------------------------------------- | ------------------------ | --------------------------------------------- |
| Primary   | Off-white face, dark type (v2 `--c-gold`)    | 40 (s 36, l 44, hero 44) | The one action that matters on this screen    |
| Secondary | Charcoal glass, hairline edge, off-white     | 40                       | Every other worded action                     |
| Ghost     | No face; soft type, a faint fill on hover    | 40                       | Tertiary: "Not now", "Skip", inline links     |
| Danger    | Deep red face                                | 40                       | Throws something away                         |
| Calm      | Charcoal glass with a green edge             | 40                       | A quiet confirm beside a primary              |
| Icon key  | Charcoal glass square, 18 px glyph           | 40 x 40                  | Close, back, settings, undo                   |
| Chip      | Charcoal glass, 28 px; selected is off-white | 28                       | Filters, tags, picker options                 |
| Skip      | Glass, strong edge, chevrons and one word    | 36                       | Every cutscene, story line and cinematic beat |

Shape: 12 px corner on controls, 8 px on chips. One 1 px edge. One soft shadow. No ink outlines and no solid lip (the 9 December "key" look is retired).

States, the same for every member:

| State    | What changes                                                                                      |
| -------- | ------------------------------------------------------------------------------------------------- |
| Rest     | The face                                                                                          |
| Hover    | The glass lifts a step and the edge brightens (the off-white face lightens). Pointer devices only |
| Pressed  | Scales to 0.96 in `--motion-press`, shadow tightens (gold darkens 6%)                             |
| Focus    | A 2 px off-white ring on a 2 px dark gap: visible on glass and on a bright frame                  |
| Disabled | 38% opacity, no shadow, `not-allowed`                                                             |
| Loading  | Keeps its colour and its label; a ring takes the icon's place; presses are blocked                |

Touch: every member's `::after` extends the hit area to 44 px however small the face.

Tokens (`apps/client/src/styles/identity.css`): `--id-ink-0…4`, `--id-text`, `--id-text-soft`, `--id-text-faint`, `--id-line`, `--id-line-strong`, `--id-glass`, `--id-gold*`, `--icon-s/m/l/xl`, `--ctl-h-s/--ctl-h/--ctl-h-l/--ctl-h-hero`, `--ctl-hit`, `--ctl-radius`, `--chip-h`, `--chip-radius`, `--press-scale`, `--disabled-opacity`. On a short screen (max-height 560) the faces drop to the low end of the band; the hit area never shrinks.

## 4. The motion language

| Token             | Value  | Curve                       | Use                                                |
| ----------------- | ------ | --------------------------- | -------------------------------------------------- |
| `--motion-press`  | 90 ms  | `--ease-press`              | A control answering the thumb                      |
| `--motion-state`  | 140 ms | `--ease-standard`           | Hover, selection, a value swapping                 |
| `--motion-enter`  | 260 ms | `--ease-enter` (decelerate) | A panel, sheet, card, toast or page arriving       |
| `--motion-exit`   | 180 ms | `--ease-exit` (accelerate)  | The same leaving: always shorter than its entrance |
| `--motion-flow`   | 520 ms | veil up, hold, veil down    | One place handing over to another                  |
| `--motion-reveal` | 760 ms | `--ease-enter`              | The world appearing behind the veil                |

Curves: enter `cubic-bezier(0.16, 1, 0.3, 1)`, exit `cubic-bezier(0.55, 0, 0.75, 0.2)`, standard `cubic-bezier(0.2, 0, 0, 1)`, press `cubic-bezier(0.3, 0, 0.5, 1)`. No overshoot on controls; a reward may use Lane 5's `--ease-pop`.

Enter and exit shapes: a side sheet comes in 18% from its own edge with a 0.98 scale and a fade; a page slides 9% with parallax; a card rises 4 px and fades. Exits reverse the move at the exit timing.

Code that must wait for an animation reads the token (`ui/motion.ts`, `motionMs('--motion-exit')`), never a copied number. Reduced motion (the OS setting or the in-game setting) sets every `--motion-*` token to 0 and the press scale to 1.

### 4a. One set of enters and exits

`styles/motion.css` holds the shared moves: `id-fade-in/out`, `id-rise-in`/`id-sink-out` (8 px), `id-drop-in`/`id-lift-out` (from and to above), `id-pop-in/out` (0.94), `id-slide-in/out-right/left` (16 px), and `id-veil-cross`. A module names them with `global(id-rise-in)` and takes timing from the tokens. 56 local keyframes that redrew one of these were removed; what remains local is a move of its own (a wheel turning, a coin leaving, a needle sweeping). Two stylesheets named an `enter` keyframe that did not exist, so their cards never animated; they use `id-rise-in` now.

Stagger is `calc(var(--i) * var(--stagger))`; code sets `--i`, never a delay.

Reduced motion is one rule: `styles/global.css` stops every animation and transition for the system setting and the in-game setting, and the motion tokens collapse to 0 for code that waits. Modules do not handle it, except three that choose a still pose (a transform, no timing): `hud/hud.module.css`, `ui/SpeechBubble.module.css`, `world/transit/drive.module.css`.

Durations come from the scale only (`--motion-*`, `--dur-*`, the loop tokens `--dur-spin`, `--dur-pulse`, `--dur-shimmer`, `--dur-breathe`, and `--dur-demo` for the rotate card's turning phone). No bare `ease` keywords.

## 5. Flow transitions

| Flow                                                      | Status      | How it moves                                                                                                                                                                                                                                                                                                      |
| --------------------------------------------------------- | ----------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| First page to game                                        | Implemented | Play raises the flow veil over the title (the title eases back a step). Under it the game mounts behind the game-reveal veil, which shows the loading identity (wordmark, running hairline). When the canvas has painted two frames the veil lifts over `--motion-reveal` while the world settles from 1.04 to 1. |
| Game to phone, and back                                   | Implemented | The world dims (scrim) as the phone slides in from its edge on enter timing; it leaves on the shorter exit timing.                                                                                                                                                                                                |
| Phone app to a screen (shop, map, work…) and back to game | Implemented | Any change to or from the game world is a flow hand-over under the veil; there is never a second WebGL context and never a hard cut.                                                                                                                                                                              |
| Screen to screen                                          | Implemented | Page slide with parallax on enter/exit timing (forward from the right, back from the left).                                                                                                                                                                                                                       |
| Map, shop, story stage                                    | Next        | The map's place panel and the shop's purchase card as side sheets on enter/exit; the story stage (Lane 8) enters through the veil with a letterbox.                                                                                                                                                               |

**One veil.** `ui/flowVeil.module.css` is the one surface every hand-over passes through, with three timings: `cross` (up, hold, down over `--motion-flow`: the shell's screen swap), `lift` (fades off over `--motion-reveal`: the world arriving, used by the game reveal and the HUD's first-frame curtain) and `hold` (up on enter, holds for the crossing's honest time, down on exit: the place crossing through a door, stair or lift). The loading card is the same surface standing still.

## 6. The interface at night

Ruled 14 December (Cloud D message): night in the world and the interface at night are one uniform look, with Lanes 2 and 5. The world supplies the light; the interface steps back so the lit windows, lamps and neon carry the frame.

| Token       | Day                  | Evening (dusk)    | Night                                                   |
| ----------- | -------------------- | ----------------- | ------------------------------------------------------- |
| Glass       | charcoal, 80% opaque | 76%               | blue-black, 70% opaque: more of the scene shows through |
| Type        | warm off-white       | neutral off-white | moonlit white, cooler soft and faint greys              |
| Edges       | white 12% / 24%      | as day            | cool white 11% / 22%                                    |
| Primary key | off-white            | off-white         | moonlit white, so it glows, never glares                |
| Shadow      | soft                 | soft              | deeper, so controls lift off a dark scene               |

How: the in-world HUDs write the sim clock's phase to `html[data-hour]` (`ui/useInterfaceHour.ts`), and `styles/identity.css` redefines the identity tokens for `evening` and `night`. Every family member already transitions its colours on `--motion-state`, so dusk eases in. Rules for night screens: no white panels; place colour (neon, lit signage) stays an accent; numbers and text keep 4.5:1 on the night glass; the flow veil and loading identity are already night-dark, so a night hand-over has no flash. Lane 2 owns the night scene's light; Lane 5 tints its screens from the same `data-hour`.

## 7. The streak display

Lane 4 builds streaks (`docs/design/PHONE-AND-STREAKS.md`); this is how they look and move.

- **The chip**: a 28 px family chip on the status edge, the Lucide `Flame` glyph at 18 px and the current count in tabular figures. Off-white on glass. It is never gold for simply existing.
- **At risk**: after the evening phase, a day not yet kept shows a thin ring drawn around the glyph, in the place accent, emptying toward midnight. No nagging copy on the chip; the reminder is a notification (Lane 4).
- **Kept today**: the glyph fills, one `--motion-enter` pop on the chip (scale 0.96 to 1), no sound (a control's change of state).
- **Milestones** (3, 7, 14, 30, 60, 100): the only time the streak is gold, because it was earned. A card enters as a side sheet on enter timing with the milestone number, the reward, and one gold ring sweep. The card and any world sound play only after the wallet confirms the reward was granted; nothing is announced before the transaction succeeds.
- **Best streak**: shown on the profile beside the current one, in soft type.
- **Broken**: the count returns to zero without drama: a state fade on the chip, a kind line in the phone, no red.

## 8. Brand marks are not the interface

Lane 11's 50 brands (`packages/content/src/brands/`, `docs/world/BRANDS.md`) live in the world: signs, packaging, uniforms, menus. The ROOMATE interface identity is the frame the player acts through. The two must never be confused.

- **A brand mark is never a control glyph.** Family icons are outlines; brand marks are filled shapes. A brand's flat interface mark (`flatMarkSvg(brand, 'interface')`) only ever appears on a **brand tile**: its own rounded square in the brand's paper or primary colour, 24 px or larger, with the brand's clear space, beside the brand's name. It never sits in an icon key, a button's icon slot, the HUD's status edge or a tab.
- **The control shape means ROOMATE.** The off-white primary key and the earned gold are the interface's; a brand's own yellow or gold stays inside its tile, its sign and its packaging; a "Buy" on a brand's menu is a family primary, not a button in the brand's colours.
- **The glass is ours.** Brand panels (a till screen, a clinic display, a menu board, per the 17:25 "choices look like the place" entry) are drawn as the place's object, with a brand header, inside a family sheet; they do not borrow the charcoal glass, the hairline edge or the off-white type as their own look.

**Marks that sit close to the interface palette** (CIELAB distance under 14 from the interface gold, or a primary within 6 of the charcoal glass, measured on 35f271c). None is a breach on its own; each is a brand that must stay on its tile:

| Brand                                                                                                                      | Close to                                                                         | Note                                                                                                                                                                                                                                                                |
| -------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Ember Wing                                                                                                                 | charcoal `#232326` primary with gold `#ffc23a` accent (ΔE 8 from interface gold) | **The closest clash**: it is the interface's own pairing. Its tile, sign and packaging must read as a shopfront (its lettering, its mark), never as a ROOMATE control. Suggest to Lane 11: warm the charcoal toward its ember red or move the accent toward orange. |
| Everyway                                                                                                                   | accent `#e0a12a` (ΔE 6.3)                                                        | Nearest gold of all; keep it off any surface shaped like a button.                                                                                                                                                                                                  |
| Crumbcoat, Nail and Bucket, The Long Room, Long Pull, Loud Neighbours, The Lint Trap, Coalyard Grill, Hotplate, Short Back | gold/amber primaries or accents (ΔE 8.8–13.2)                                    | Fine in the world; on the map and the phone they appear only as tiles.                                                                                                                                                                                              |
| The Ninth Course, The Deep End, Sweat Equity, Keyturn Motors, Kestrava                                                     | near-black primaries                                                             | A dark brand tile on dark glass needs its 1 px light edge or paper ground so it does not dissolve into the panel.                                                                                                                                                   |

## 9. Story mode

Lane 8's story card, sheet and cutscene stage take these parts: family controls for every choice, family icons, side sheets on enter/exit timing, and the cutscene stage entered through the flow veil. Lane 25 supplies the parts and the transitions; the layouts stay Lane 8's. Story screens are restyled each time the game's look changes.

**Skip, everywhere** (ruled 14 December: story mode is skippable everywhere, with no lost progress or reward). The skip is its own family member, `skip` in `family.module.css`: a 36 px glass control with the `ChevronsRight` glyph and the one word, top right of the stage, 44 px touch, never gold, silent. Both story skips (the cutscene stage and the journey chip) compose it today; any new cinematic beat composes the same class. A guard checks they do.

**A story beat owns the screen.** While the story stage is up, `StoryStage` marks the page `data-story="on"`; the HUD, the stick and the network bar fade out on `--motion-exit` under the letterbox and come back when the beat ends. The skip sits in the family's `skip` key, top right.

## 10. Guards

`tools/guards/identity.test.ts` fails the build if: a story skip stops composing the family skip; a file outside `ui/icons/` imports `lucide-react`; an icon in the list bypasses the family; an emoji appears in the client or its copy; a family member loses a state or its 44 px touch area; `Button`, `IconButton` or `Chip` stop composing the family; a motion sheet writes a raw duration or curve; a motion token does not collapse for reduced motion; the count of hand-styled `<button>` elements rises above 102 (it may only fall).

`tests/e2e/identity-flow.spec.ts` runs the two flows in the game at every playing size: the veil appears on Play and lifts off the world; the phone's entrance and exit run on the motion tokens, the exit shorter; every icon on the game screen carries the family mark.

## 11. Still to move onto the family

The 102 hand-styled `<button>` elements in screens and the HUD (the phone's tiles, the title's settings and leaderboard links, the HUD keys, the den rows…) keep their own look until Lane 5 restyles each screen by composing the family. The list is in `docs/TODO.md` under Lane 25, "Needs improvement".

Next for Lane 25: the map, shop and story-stage flows; the 360° vehicle showroom and the premium purchase card (with Lane 5 and Lane 30's `VEHICLE-CONTRACT.md` (Cloud D)), purchases only through the real wallet and announced after the transaction succeeds.
