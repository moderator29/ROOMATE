# Design system index: where the real things are

Ledger lane, 22 December 2026. A finder, not a rule book. The rules are in `docs/design/SYSTEM.md` (the design lane's). This page says where each token and component lives in the code, checked on the base branch, and how far the screens have moved onto them.

## The honest state

- The new look is "daylight and ink": tokens in one file, a kit of 20 component files, one guard.
- **Two screen files import the kit so far:** `apps/client/src/screens/ShopScreen.tsx` and `apps/client/src/screens/shop/TillSheet.tsx`. Character creation is rebuilt on the kit on `t22-design` and not merged.
- **About 200 component files still import the older kit** in `apps/client/src/ui/`. They already wear the new colours, because the old token names were pointed at the new values (`apps/client/src/styles/tokens.css`), but their shapes and layouts are the old ones.
- So the system exists and is enforced where it is used; most of the game is not on it yet (ledger A-076, A-082, A-086).

## Tokens

All in `apps/client/src/styles/system.css`. Every name starts `--rm-`. Nothing else may define a colour, size or time for a kit component.

| Group    | Names                                                                                                                                                                                           | For                                                    |
| -------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------ |
| Ink      | `--rm-ink-400` to `--rm-ink-950`                                                                                                                                                                | The dark ground, and type on daylight                  |
| Daylight | `--rm-day-0` to `--rm-day-300`                                                                                                                                                                  | The light ground, and type on ink                      |
| Gold     | `--rm-gold-300`, `--rm-gold-500`, `--rm-gold-600`, `--rm-gold-800`; role `--rm-earned`                                                                                                          | The one important action, and anything earned          |
| Status   | `--rm-ok`, `--rm-warn`, `--rm-bad` and their steps; `--rm-sky-300`, `--rm-sky-600`, `--rm-mist-200`                                                                                             | Good, careful, wrong; links and quiet tints            |
| Hours    | `--rm-hour-morning`, `-noon`, `-afternoon`, `-dusk`, `-evening`, `-night`                                                                                                                       | The day bar                                            |
| Roles    | `--rm-surface`, `--rm-surface-raised`, `--rm-surface-sunken`, `--rm-text`, `--rm-text-soft`, `--rm-text-faint`, `--rm-line`, `--rm-edge`, `--rm-fill`, `--rm-quiet`, `--rm-focus`, `--rm-scrim` | What a component asks for. They change with the ground |
| Type     | `--rm-font`, `--rm-fs-small` to `--rm-fs-display` and `--rm-fs-numeral`, `--rm-fw-*`, `--rm-lh-*`, `--rm-wide`                                                                                  | One family, seven sizes                                |
| Space    | `--rm-sp-1` to `--rm-sp-16`, `--rm-gutter`                                                                                                                                                      | A 4 px base                                            |
| Corners  | `--rm-r-s`, `--rm-r-m`, `--rm-r-l`, `--rm-r-round`                                                                                                                                              | Three radii and a circle                               |
| Sizes    | `--rm-ctl-s`, `--rm-ctl-m`, `--rm-ctl-l`, `--rm-touch`, `--rm-icon-s`, `-m`, `-l`, `-art`, `--rm-icon-stroke`                                                                                   | Control heights, the 44 px touch floor, icons          |
| Depth    | `--rm-e-0` to `--rm-e-3`, `--rm-card-shadow`                                                                                                                                                    | Shadows                                                |
| Motion   | `--rm-dur-press`, `-fast`, `-base`, `-slow`, `-scene`, `-run`, `-spin`, `-breathe`; `--rm-ease-out`, `-in`, `-move`, `-spring`; `--rm-stagger`                                                  | Every time and curve                                   |

Other style files, all in `apps/client/src/styles/`:

| File                | What it is                                                                         |
| ------------------- | ---------------------------------------------------------------------------------- |
| `global.css`        | Imports the rest, in order                                                         |
| `tokens.css`        | The older names (`--c-`, `--t-`, `--s-`, `--radius-`), now carrying the new values |
| `themes.css`        | The accent that follows the place                                                  |
| `identity.css`      | The older identity layer: icon family, control states, motion names                |
| `accessibility.css` | Text size and high contrast, by moving tokens                                      |
| `fonts.css`         | Self-hosted fonts. The files are in `apps/client/public/fonts/`                    |

The site has its own sheet, `apps/client/src/site/site.css`, and its Play key in `apps/client/src/site/playKey.module.css`.

## The kit

Folder `apps/client/src/kit/`. Import from `apps/client/src/kit/index.ts` and nowhere else.

| Component                                              | File               | It is                                       |
| ------------------------------------------------------ | ------------------ | ------------------------------------------- |
| `Surface`                                              | `Surface.tsx`      | One of the two grounds, day or ink          |
| `Button`                                               | `Button.tsx`       | The worded control; one gold one per view   |
| `IconButton`                                           | `IconButton.tsx`   | An icon alone, always with a label          |
| `Sheet`                                                | `Sheet.tsx`        | Bottom sheet upright, side sheet when short |
| `Card`                                                 | `Card.tsx`         | A thing to pick or read as one              |
| `List`, `Row`                                          | `Row.tsx`          | A list on one surface                       |
| `Tabs`, `Segmented`, `MAX_TABS`                        | `Tabs.tsx`         | Sections of a screen, five at most          |
| `Field`                                                | `Field.tsx`        | One thing to type                           |
| `Toggle`                                               | `Toggle.tsx`       | On or off                                   |
| `Price`                                                | `Price.tsx`        | Coins, the only way they are written        |
| `Progress`                                             | `Progress.tsx`     | How far along                               |
| `Toast`, `ToastStack`                                  | `Toast.tsx`        | One line of news along the top              |
| `EmptyState`, `ErrorState`, `LoadingState`, `Skeleton` | `States.tsx`       | Nothing here, something failed, a wait      |
| `Spinner`                                              | `Spinner.tsx`      | A short wait                                |
| `Icon`                                                 | `Icon.tsx`         | A glyph at a kit size                       |
| `Earned`                                               | `Earned.tsx`       | The earned moment                           |
| `DayBar`, `clockText`                                  | `DayBar.tsx`       | The day as a bar, with the clock            |
| `Portrait`                                             | `Portrait.tsx`     | A raccoon's picture                         |
| `RaccoonStage`                                         | `RaccoonStage.tsx` | The live raccoon on a stage                 |
| `Thumb`                                                | `Thumb.tsx`        | A thing's picture                           |

Shared sheets: `apps/client/src/kit/control.module.css` (control states) and `apps/client/src/kit/type.module.css` (type classes to compose).

The gallery, for development only: `apps/client/src/kit/gallery/` (`KitGallery.tsx`, opened at `/src/kit/gallery/index.html` on the dev server). Pictures of it at the playing sizes: `docs/screens/t22-design/kit/`.

## Icons

- The one list: `apps/client/src/ui/icons/index.ts`. Lucide outlines wrapped by `apps/client/src/ui/icons/family.tsx` so every icon has one stroke and snaps to a size.
- The site's icons: `apps/client/src/ui/icons/site.ts`.
- Kit components take the glyph itself and draw it through `Icon`.

## The older kit, still in use

`apps/client/src/ui/` (Button, Panel, Modal, Sheet, Chip, Meter, CoachMark, QuestCard and the rest), imported from `apps/client/src/ui/index.ts`. Its spec was `docs/design/DESIGN-SYSTEM.md` and `docs/design/IDENTITY.md`. Nothing new is built on it. A screen moves by following section 10 of `docs/design/SYSTEM.md`.

The shell that frames menu screens is in `apps/client/src/shell/` (`ScreenSheet.tsx`, `WorldBackdrop.tsx`, `motion.css`, `rail.ts`).

## The guards that hold the look

All in `tools/guards/`. Run with `pnpm exec vitest run tools/guards`.

| Guard                     | What fails the build                                                                                                                        |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| `oneLook.test.ts`         | Gradients, glass, uppercase labels or letterspacing rising in any folder above `oneLook.baseline.json`; the kit using any token but its own |
| `identity.test.ts`        | An icon imported from anywhere but the one list; a control under the 44 px reach                                                            |
| `palette.test.ts`         | A colour written by hand inside a component                                                                                                 |
| `motion.test.ts`          | An easing curve written by hand outside the token sheets                                                                                    |
| `silentControls.test.ts`  | A control that plays a sound                                                                                                                |
| `lane36-contrast.test.ts` | Unreadable text in the life and travel screens                                                                                              |
| `naming.test.ts`          | Another game named in any file outside `docs/refs`                                                                                          |

## Where the pictures are

| What                           | Where                             |
| ------------------------------ | --------------------------------- |
| The kit at the playing sizes   | `docs/screens/t22-design/kit/`    |
| Screens before the new look    | `docs/screens/t22-design/before/` |
| The remap, before and after    | `docs/screens/t22-design/remap/`  |
| The cast under the stage light | `docs/screens/t22-design/cast/`   |
| The new landing page           | `docs/screens/d21-landing/`       |
