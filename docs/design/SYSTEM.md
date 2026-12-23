# The ROOMATE design system: daylight and ink

Design lane, 22 December 2026. This is the one place the look is written down. It replaces `DESIGN-SYSTEM.md` and `IDENTITY.md` (the charcoal interface of 14 December) for anything new; those describe the older kit in `apps/client/src/ui/` until its screens are moved over. Where this file and the founder's chat disagree, his chat wins and this file is corrected the same day.

| What                     | Where                                                                                                                                      |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------ |
| Tokens (the only source) | `apps/client/src/styles/system.css`, every name starts `--rm-`                                                                             |
| Components               | `apps/client/src/kit/`, imported from `apps/client/src/kit/index.ts`                                                                       |
| Type classes to compose  | `apps/client/src/kit/type.module.css`                                                                                                      |
| Icons                    | `apps/client/src/ui/icons/index.ts`, drawn through the kit's `Icon`                                                                        |
| Gallery (dev only)       | `http://localhost:<port>/src/kit/gallery/index.html` (`?view=type\|buttons\|controls\|lists\|feedback`, `?ground=day\|ink`, `?sheet=open`) |
| Guard                    | `tools/guards/oneLook.test.ts`                                                                                                             |
| Pictures                 | `docs/screens/t22-design/kit/`                                                                                                             |

## 1. The look in six lines

1. **Daylight and ink.** Two grounds and no third: a cool near-white (`--rm-day-50`) and a deep navy (`--rm-ink-900`). Type on daylight is ink; type on ink is white.
2. **Flat, confident colour.** A surface is one solid colour. No gradients, no glass, no blur, no glow at rest.
3. **Gold means one thing per screen.** `--rm-gold-500` is the one important action, and anything the player earned. Nothing else is gold.
4. **Shape and light, not frames.** A card is told from its ground by a lighter fill and a soft shadow. The only edge the kit draws is round a place to type.
5. **One typeface, two cuts.** Mona Sans (SIL OFL 1.1), cut wide and heavy for display, normal width for text. Sentence case everywhere. No letterspaced capitals.
6. **Small to the eye, 44 to the thumb.** Controls are 36, 44 or 52 px tall; nothing answers a touch smaller than 44. Text is never under 14 px.

What the system has no primitive for, on purpose: an uppercase label, a glass panel, a card inside a card, a pill badge, an outline button. A screen built only from the kit cannot fall back into the old dashboard. `oneLook.test.ts` counts those patterns in the rest of the client and only lets the numbers fall (22 December, stylesheets and components together, the public site aside: 86 capitals, 82 opened-up trackings, 42 glass, 87 gradients), folder by folder (`oneLook.baseline.json`).

## 2. When daylight, when ink (the surface rule)

One rule, decided once:

- **Ink is for anything drawn over the live world.** The HUD, a prompt beside an object, a toast, a quick sheet opened mid-play at night. Ink controls with light icons sit on any 3D frame and read.
- **A sheet opened over play follows the clock.** Daylight by day, ink while the city's lamps are on (`LAMPS`, by the light's hour: 16:39 to 06:12 on a winter clock, 18:24 to 06:12 in summer): the HUD's sheets, the quick shop, the Jar pulled up mid-play. It says `ground="clock"`. The ground is settled as the sheet opens and never turns over in the player's hands.
- **One exception, the city map.** Its picture turns to night with the hour, so its own sheet and buttons turn with it, eased: `ground="clock-live"`, or `useGround('clock-live')` spread on whatever holds its buttons. No other full screen does this.
- **A screen that lies over a live 3D stage is ink.** The place behind is the picture, and ink controls sit on any frame of it. Character creation is the first: the hall runs under the raccoon's name into the ink of the choices. The founder saw it so and wants it so.
- **Daylight is for anywhere the player stops to choose or read.** Title, sign-in, wardrobe, shops, wallet, map, settings, pause, every full screen, and every sheet that is not over play.
- **The raccoon and the world supply the picture.** A full screen that has a raccoon or a place shows it, on a stage, with the interface on daylight beside or under it. A screen is never a stack of grey panels.
- **Loading belongs to the screen it leads to.** The first load is daylight with the mark; there is no separate purple loading identity.

A ground is set with `<Surface ground="day">` or `<Surface ground="ink">` (or `data-rm` on any element). Everything inside reads role tokens (`--rm-surface`, `--rm-text`, `--rm-fill` ...) and changes with it; a component never asks which ground it is on. `Surface`, `Sheet` and the `useGround` hook take the same four words: `day`, `ink`, `clock`, `clock-live`. Toasts set their own ground to ink.

## 3. Tokens

All in `styles/system.css`. Component stylesheets write no colour, no curve and no size of their own.

**Palette.** Ink `950 #050a17`, `900 #0d1730` (the ink), `800 #16244a`, `700 #243565`, `600 #37435e`, `500 #55617d`, `450 #5b6a92`, `400 #7f8ca6`. Daylight `0 #ffffff`, `50 #f3f7fc`, `100 #e6edf6`, `200 #dde7f3`, `300 #aebbd0`; mist `200 #ccd6ec`, `400 #9dabc9` (quiet type on ink). Gold `300 #ffd467`, `500 #ffc02e`, `600 #f0ac12`, `800 #8a5a00`. Meaning: ok `600 #17794a` / `300 #5fd39a`, warn `700 #9a4a00` / `300 #ffa25e`, bad `600 #c8322b`, `700 #b3261e` / `300 #ff8a7a`, sky `600 #1d4fc4` / `300 #8fb4ff`.

**Roles** (what a component reads; each has a daylight and an ink value):

| Role                                                           | Daylight                          | Ink                         | Contrast      |
| -------------------------------------------------------------- | --------------------------------- | --------------------------- | ------------- |
| `--rm-surface` / `-raised` / `-sunken`                         | day-50 / white / day-100          | ink-900 / ink-800 / ink-950 |               |
| `--rm-text`                                                    | ink-900                           | white                       | 16.5 / 17.8   |
| `--rm-text-soft`                                               | ink-600                           | mist-200                    | 9.2 / 12.2    |
| `--rm-text-faint`                                              | ink-500                           | mist-400                    | 5.8 / 7.7     |
| `--rm-fill` + `--rm-on-fill` (the solid control)               | ink-900 + white                   | white + ink-900             | 17.8          |
| `--rm-quiet` (+ `-hover`, `-press`)                            | ink at 7, 12, 18%                 | white at 10, 16, 22%        |               |
| `--rm-edge` (round a field)                                    | ink-400                           | ink-450                     | 3.2 / 3.3     |
| `--rm-line` (between rows only)                                | day-200                           | ink-700                     |               |
| `--rm-earned`, `--rm-ok`, `--rm-warn`, `--rm-bad`, `--rm-link` | 800 / 600 / 700 / 700 / 600 steps | 500 / 300 steps             | 5.0 or better |
| `--rm-off` + `--rm-on-off` (refused)                           | day-100 + ink-400                 | ink-800 + ink-450           |               |

Ink on gold is 10.9 to 1. White on `bad-600` is 5.3, on `ok-600` 5.4.

**Type.** `--rm-font` is Mona Sans. Display cut: `font-stretch: var(--rm-wide)` (125%), weight 800, tracking -0.015em. Text cut: 100% width, weight 450, strong 650.

| Class (`kit/type.module.css`) | Phone     | Tablet, desktop | Sideways phone | Use                                     |
| ----------------------------- | --------- | --------------- | -------------- | --------------------------------------- |
| `display`                     | 40        | 56              | 28             | one line that names the screen's moment |
| `title`                       | 28        | 34              | 22             | a screen's title                        |
| `heading`                     | 20        | 22              | 18             | a section, a sheet's title              |
| `lead`                        | 17        | 18              | 16             | one sentence under a title              |
| `body`                        | 15        | 16              | 15             | reading                                 |
| `small`                       | 14        | 14              | 14             | the floor                               |
| `label`, `number`             | 15 strong |                 |                | a control's word; tabular digits        |

Twelve words or fewer per line in the game. Numbers that change use `number` so they do not jump.

**Space** (4 px base): `--rm-sp-1` 4, `-2` 8, `-3` 12, `-4` 16, `-5` 20, `-6` 24, `-8` 32, `-10` 40, `-12` 48, `-16` 64. `--rm-gutter` is the page margin: 20 on a phone, 16 sideways, 32 from tablet up.

**Corners:** `--rm-r-s` 8 (a small control, a thumbnail), `--rm-r-m` 12 (controls, fields, toasts), `--rm-r-l` 20 (cards, lists, sheets), `--rm-r-round` (a dot, an avatar, a switch; never a button or a badge).

**Elevation:** `--rm-e-0` flat, `-1` a card, `-2` a sheet, `-3` a toast or dialog. On ink a card has no shadow; its lighter fill does the work.

**Motion: one language, shared with the HUD** (ruling of 22 December). The `--rm-*` names are the one set; the HUD's older `--motion-*` and `--hud-*` names are aliases of them, made in the HUD lane's own file. A screen never writes a time or a curve of its own (`tools/guards/kitMotion.test.ts` fails the kit if it does).

| What happens                     | Token                                       | Value                         | How it moves                                                             |
| -------------------------------- | ------------------------------------------- | ----------------------------- | ------------------------------------------------------------------------ |
| A key is pressed                 | `--rm-dur-press`                            | 90 ms                         | Scales to 0.97 and back. A haptic, never a sound.                        |
| A state changes (hover, on, off) | `--rm-dur-fast`                             | 140 ms                        | Colour only.                                                             |
| A thing moves where it stands    | `--rm-dur-base`, `--rm-dur-slow`            | 220, 360 ms                   | A toggle's knob, the tab line, a bar filling: `--rm-ease-move`.          |
| A panel or toast comes in        | `--rm-dur-enter`                            | 260 ms                        | Rises from the edge it belongs to, `--rm-ease-out` (0.16, 1, 0.3, 1).    |
| A panel or toast goes out        | `--rm-dur-exit`                             | 180 ms                        | Back the way it came, `--rm-ease-in` (0.55, 0, 0.75, 0.2).               |
| A full-height sheet              | `--rm-dur-enter-tall`, `--rm-dur-exit-tall` | 360 in, 240 out               | The one exception to 260 and 180: it has further to travel.              |
| One place to another             | `--rm-dur-scene`                            | 520 ms                        | `--rm-ease-move`.                                                        |
| A place shown for the first time | `--rm-dur-reveal`                           | 760 ms                        | The stage's arrival runs on this length.                                 |
| A number counts                  | `ui/useCountUp`                             | to the figure, then stops     | Full figures; it never counts down to fake a loss.                       |
| Something is earned              | `--rm-ease-spring`, `--rm-stagger` 40 ms    | the mark lands, then the rest | The only overshoot in the interface. Gold, one flourish, never a shower. |
| A wait                           | `--rm-dur-spin` 800, `--rm-dur-run` 1200    | loops                         | The spinner and the running bar.                                         |

Rules. **Out is always quicker than in.** One thing moves at a time. Nothing appears without easing. A sheet travels; it does not fade in place. **With less motion asked for** (the phone's setting or ours) nothing travels: every duration above is 0 except the two waits, which must still show they are alive. The guard reads all of this from `system.css`: out under in, the tall pair at most 360 and 240, every moving duration 80 ms or less when reduced, and the kit's unmount timers equal to the tokens they wait on.

**Surfaces over the live game.** `--rm-surface-over` (ink-900 at 74 per cent) is for what always stands over the room; `--rm-surface-raised` is the solid plate for what has just opened or changed. They are the HUD's `--hud-still` and `--hud-lift` under the one set of names.

**Sizes:** `--rm-touch` 44; controls `--rm-ctl-s` 36, `-m` 44, `-l` 52; icons 16, 20, 24, 40.

## 4. Icons

- One family: Lucide outlines, plus our own drawn on the same 24 unit grid with the same round 2 unit stroke. Import glyphs from `ui/icons` only (`tools/guards/identity.test.ts`).
- Four sizes: 16 beside small text, 20 in a control or row, 24 for navigation and headings, 40 as the picture of an empty or failed state.
- One stroke weight (`--rm-icon-stroke`). An icon takes the colour of the text beside it. Never filled, never two-tone, never an emoji.
- A kit component takes the glyph itself (`icon={Shirt}`), never an element, so no screen picks its own size or weight.
- An icon alone is a button only with a `label`. If two icons could mean the same thing, one of them goes.
- **One coin mark.** ROOMATE's R in ink on a gold disc with a darker rim: flat, three colours, no gradient and no outline, heavy enough to read at 16 px on both grounds. It is `Coin` in the kit and `Price` draws it; nothing else draws a coin. The crown belongs to the logo, so `public/brand/coin.svg` is not used for money. Older screens that still show that file or the Lucide coins move to the kit's `Coin` as they are touched.

## 5. Components

Import everything from `apps/client/src/kit/index.ts`.

| Component                             | What it is                           | States and rules                                                                                                                                                                                                     |
| ------------------------------------- | ------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Surface`                             | one of the two grounds               | `ground="day" \| "ink"`                                                                                                                                                                                              |
| `Button`                              | the worded control                   | `variant`: `primary` (gold, one per view), `secondary` (default, solid), `quiet`, `destructive`. `size` s/m/l. Rest, hover, pressed, focus, disabled, `loading` with `loadingLabel`. `icon`, `iconEnd`, `block`      |
| `IconButton`                          | an icon alone                        | `label` required. `variant` quiet/secondary/primary, `size` s/m, `pressed` for a control that stays on, `count` for unread                                                                                           |
| `Sheet`                               | secondary content over the screen    | bottom sheet upright (drag the header down to close); side sheet under 560 px tall and from 768 px wide. `title`, `detail`, `footer`, `ground`. Escape, scrim and close key all close; focus is trapped and returned |
| `Card`                                | a thing to pick or read as one       | `onClick` makes it a button; `selected` draws the ring and tick; `tone` raised/sunken; `flush` for a picture to the edges. Never a card inside a card                                                                |
| `List` + `Row`                        | a list on one surface                | `icon` or `leading`, `title`, `detail`, `trailing`; `onClick` adds the chevron; disabled, selected                                                                                                                   |
| `Tabs`                                | sections of a screen                 | words and a bar. **Five at most** (`MAX_TABS`); a sixth throws. Arrow keys, Home, End                                                                                                                                |
| `Segmented`                           | two to four choices of one setting   | same props as `Tabs`                                                                                                                                                                                                 |
| `Field`                               | one thing to type                    | `label` above, `hint` or `error` below, `icon`, `trailing`, disabled. 16 px text so a phone does not zoom                                                                                                            |
| `Toggle`                              | on or off                            | the whole line is the target; `detail`; disabled                                                                                                                                                                     |
| `Price`                               | coins, the only way they are written | `amountMinor`; `tone` plain/earned/short; `size` s/m/l; `wasMinor`; `exact`. Zero reads "Free"                                                                                                                       |
| `Progress`                            | how far along                        | `value` 0 to 1, or none while unknown (it runs); `tone`; `detail`; `bare`                                                                                                                                            |
| `Toast` + `ToastStack`                | one line of news, along the top      | `tone` info/ok/warn/bad/earned; `detail`; one `action`; `onDismiss`                                                                                                                                                  |
| `EmptyState`                          | nothing here yet                     | icon, what is missing, how it fills, one action                                                                                                                                                                      |
| `ErrorState`                          | something failed                     | a friendly line and a retry, always both; `retrying`                                                                                                                                                                 |
| `LoadingState`, `Spinner`, `Skeleton` | every wait                           | a wait says what it is waiting for                                                                                                                                                                                   |
| `Icon`                                | a glyph at a kit size                | `size` s/m/l/art                                                                                                                                                                                                     |

Rules for using them:

- **One gold button per view.** If two things look important, one of them is not.
- **A button says what it does** in one to three words: "Move in", "Buy", "Wear it". Never "OK", "Submit", "Continue" on its own.
- **A refused control says why** nearby, or is not drawn. Never a dead button. Refused, a button loses its fill and keeps only the outline of its shape, so it cannot be mistaken for a quiet one.
- **Every wait has a loading state, every failure an `ErrorState` or a `bad` toast with a retry.**
- **Controls make no sound.** A press gives a haptic through the kit; sounds belong to things that happened in the game.
- **Names promise what opens.** A label is the name of the thing the player lands on, and the same word is that screen's title.

## 6. Layout: phone first, desktop first class

Design order: 390x844, 360x740, 844x390, 820x1180, 1180x820, 1440x900.

- **Phone upright.** One column, `--rm-gutter` margins. The primary action sits at the bottom inside the thumb's reach, above the home bar (`env(safe-area-inset-bottom)`). Navigation has five places at most.
- **Phone sideways.** Height ran out: type steps down, sheets come from the side, nothing asks the player to turn the phone.
- **Tablet and desktop are their own layouts, not a stretched phone.** From 768 px: content in two or three columns inside a 1280 px measure, the stage (raccoon or place) beside the choices rather than above them, sheets as side panels 420 px wide, type one step larger. A line of text never runs past about 70 characters.
- **Controls on the edges, the middle is the game.**

## 7. Keyboard, mouse and controller

The game ships on the web and later in a desktop shell from the same build, so keyboard, mouse and controller are first class, not an afterthought.

- **Every control shows focus:** a 3 px ring in `--rm-focus` (ink on daylight, white on ink), 2 px off the control. Only on keyboard or controller focus (`:focus-visible`), never after a touch.
- **Everything is reachable without a pointer.** Tab order follows reading order: top to bottom, left to right, primary action last in its group. No positive `tabindex`.
- **Sets are one stop.** `Tabs` and `Segmented` take one Tab stop; arrows move inside, Home and End jump. A grid of cards is laid out in source order so a controller's d-pad, mapped to arrows and Tab, walks it without surprises.
- **Enter or Space presses; Escape goes back** one level: closes the sheet on top, else leaves the screen (`ui/dismissStack.ts`).
- **A sheet or dialog traps focus** while open and gives it back to what opened it.
- **Hover is a bonus.** It is only drawn where a pointer exists (`@media (hover: hover)`) and never carries information.
- **Controller:** d-pad and left stick move focus, the bottom face button presses, the right face button goes back, shoulder buttons move between tabs. The mapping layer is the controls lane's; the kit's part is that focus order and focus rings are already right.

## 8. Fonts and bytes

Mona Sans variable (weight 200 to 900, width 75 to 125%), SIL Open Font License 1.1, self-hosted from `apps/client/public/fonts/` (`CREDITS.md`, `ASSETS.csv`). It is the same file the landing page loads, so a player who came from the site already has it.

| File                        | Bytes  | Loaded                                       |
| --------------------------- | ------ | -------------------------------------------- |
| `mona-sans-latin.woff2`     | 98,124 | always                                       |
| `mona-sans-latin-ext.woff2` | 32,800 | only when a latin-ext character is on screen |

The older interface loads Baloo 2 (two weights) and Nunito (three): 5 latin files, 183,760 bytes. Once every screen is on the kit those go, and the first load is 85,636 bytes lighter than today. Until then a screen that mixes both pays for both; the first journey is moved first for that reason.

## 9. The raccoon, and the cast under light

**One raccoon everywhere.** The interface shows the real 3D model, lit and posed, through `RaccoonStage` (character creation, wardrobe, a shop's try-on, profile), and a still of that same model through `Portrait`: the cast's posed cut-outs in `public/media/landing/cast/` (the media lane's, the same pictures the landing page uses), whole or cropped to head and shoulders with one crop for every raccoon. No drawn stand-in, no paper doll, no T-pose, no empty box. One stage per screen: it is one canvas, and it stops drawing off screen and when the tab is hidden.

**The stage is a lit place.** It stands on the ground's own set (`STAGE_SETS` in `packages/content/src/stage.ts`): a sweep of light and a lit floor with a soft two-lobe contact shadow, in the daylight or the ink palette. `plate={false}` gives a see-through canvas where the screen itself is the backdrop.

**A sense of place, and of life.** On a set the sweep carries a floor line and a doorway of light behind him (`STAGE_PLACE`): enough to say he has just come in, and nothing else. He breathes and shifts his weight, and his head is held with his body so the idle cannot lift his chin or turn him away. When he is picked his face makes its one reaction (`STAGE_GREETING`, from the expressions the game already has) and then rests; a newly picked raccoon steps in from the side instead of popping. `still` holds one frame for a picture or a measurement.

**What a stage may offer to change.** Only what has a real model. Worn things are listed only when `hasArt` says they have a fitted model (none today, so creation has no Look step). Build is not offered: it scales the model per axis (girth and height, 0.9 to 1.15), and a rescaled raccoon has not been shown to fit a seat, a bed or a grip.

**The rig** (`STAGE_LIGHTS`, `CHARACTER_LIGHT`): no filmic tone mapping on the stage (colour goes straight from linear to the screen, so a bake is not washed out); a near-white sky and warm ground hemisphere at 3.1; a soft warm key from front left above at 2.3; a warm rim at 1.2 and a cool kicker at 0.5 behind; the character's own wrapped key and edge light at 0.10 and 0.14; environment at 0.45 for gold and lenses.

**The grade.** Under plain white light the baked fur measures about 0.2 less saturated than the approved sheets, and the Boss's about a quarter too light. Light cannot put saturation back, so the character material lifts it: gain 1.3 times (1 - saturation), fading out under 0.3 so grey fur stays grey, and a per-character exposure (Boss 0.42, Bill-Payer 1.25). The models and their textures are not touched.

**Measured** (22 December, daylight set, `docs/screens/t22-design/cast/`): HSV value and saturation of the same patch in the sheet and in the render.

| Patch                | Value: sheet, before, after | Saturation: sheet, before, after |
| -------------------- | --------------------------- | -------------------------------- |
| Boss chest fur       | 0.37, 0.47, 0.39            | 0.59, 0.52, 0.54                 |
| Boss brow fur        | 0.37, 0.51, 0.42            | 0.55, 0.43, 0.47                 |
| Bill-Payer shirt     | 0.93, 0.80, 0.98            | 0.12, 0.03, 0.05                 |
| Bill-Payer trousers  | 0.32, 0.12, 0.23            | 0.24, 0.09, 0.11                 |
| Bill-Payer cheek fur | 0.53, 0.38, 0.51            | 0.26, 0.09, 0.08                 |
| Freeloader T-shirt   | 0.99, 0.89, 1.00            | 0.84, 0.73, 0.88                 |
| Freeloader cheek fur | 0.67, 0.55, 0.67            | 0.69, 0.59, 0.67                 |

Value is within 0.05 of the sheet on every fur and cloth patch but the Bill-Payer's trousers (0.09 dark). Brown fur saturation is within 0.08. Not met: the Bill-Payer's greys are 0.07 to 0.18 under the sheet's saturation; his sheet is a lavender grey and his bake is a neutral one, and lifting a near-grey paints a false tint (tried: purple fur, teal trousers), so they are left neutral.

**Lenses, raccoon by raccoon** (each checked against his own sheet in `docs/refs/characters/` from close-ups, 22 December; the table is tested in `packages/content/src/face/rigs.test.ts`). **Provisional:** the cast's colours are being checked against the sheets by the bodies lane, and these numbers are not built on until it reports.

| On his sheet                                 | Who                                                                       | On the stage                                                                                                                                                               |
| -------------------------------------------- | ------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Dark sunglasses, eyes hidden                 | Boss, Shopkeeper, Cook, Server, Caretaker, Musician, Tech Bro, Influencer | Rig `hidden`: dark lenses, no eye. The Boss's lens measures 0.14 median luminance against 0.09 on his sheet.                                                               |
| Dark sunglasses with a hint of an eye        | Banker, Crypto Degen, Night Owl                                           | Rig `tinted` with its own `lens.show`: Banker 0.06, Crypto Degen 0.05, Night Owl 0.07 (he was 0.78). The mix is in linear light, so 0.14 already reads mid-grey on screen. |
| Dark sunglasses, a hint too faint to measure | Gym Bro                                                                   | Rig `hidden`: his sheet's eye is 0.03 over the lens.                                                                                                                       |
| Dark sunglasses with a hint of an eye        | Delivery Rider                                                            | NOT MET: his model carries no glasses, only the mask, and a rig cannot draw a frame. The garments lane is building them as a worn prop; his rig then goes dark.            |
| Clear or lightly tinted glasses, eyes read   | Bill-Payer, Freeloader, Night Nurse, Student                              | Eyes in full. Lens luminance, sheet to stage: Bill-Payer 0.12 to 0.15, Freeloader 0.15 to 0.14.                                                                            |
| No glasses                                   | Meter Man                                                                 | No lens. The Boss Lady and the Landlord are not playable and were not checked against a sheet.                                                                             |

Method: `tools/design/lens-shots.ts` shoots each face on the stage close and at play size, `tools/design/lens-sheet.py` lays sheet, before and after side by side. An earlier note here said three raccoons showed more eye than their sheets; close-ups showed it was two (Night Owl and the Banker), and both are now a hint.

**Headroom.** A screen that keeps keys over the top of the stage passes `headroom` (pixels); the camera steps back until the top of him is under it, and the stage reports where it framed him as `data-top`. Creation asks for 68 (12 in, a 44 key, 12 of clear air) and its spec measures it at every size.

**Cut-outs.** `kit/Portrait` shows stills shot from this same stage on nothing (`tools/design/cut-outs.ts`, packed by `cut-outs.py` into `apps/client/public/kit/cast/`, 448 wide, about 30 KB each), so a tile and the live raccoon are one character under one light. Re-shoot them whenever the rig, the light or a model changes.

**The whole cast on one sheet** (`docs/screens/t22-design/cast/all-eighteen-stage.jpg`): `tools/design/cast-light.ts` with the eighteen ids (each shot waits until he is seated, never a fixed time), then `tools/design/cast-sheet.py`; the exact commands are at the top of that file. The stage is held on one frame (`still`), so two runs give the same picture.

**Method**, so anyone can repeat it: with the dev server up, `flock -w 1500 /tmp/roomate-render.lock pnpm tsx tools/design/cast-light.ts http://localhost:<port> <dir>` photographs each raccoon bare and facing front on the stage; `python3 tools/design/cast-light.py <dir>` samples named square patches (listed in that file, picked once by eye in both pictures) and prints both numbers and the difference. A change to the rig, the grade or a model is checked with it before it lands.

**Still to do:** the baked portraits in `public/assets/portraits/` were rendered with the older rig and are a little paler than the stage; they are re-rendered with `pnpm portraits`. The flat's raccoons use the same material function but lose its shader when their materials are cloned (lane `bodies`); the proposal for the flat is in `docs/recommendations/t22-design.md`.

## 10. Moving a screen onto the system

1. Wrap it in `<Surface ground="day">` (or ink, by the rule in section 2).
2. Replace `ui/` components with `kit/` ones; compose type from `kit/type.module.css`; read only `--rm-*` tokens.
3. Delete the screen's uppercase labels, glass, gradients and nested panels; lower the numbers in `oneLook.test.ts`.
4. Check it with a keyboard, then shoot it at the six sizes.

The older `ui/` kit and `--c-*` tokens stay until their last screen has moved, then they are deleted. Nothing new is written against them.
