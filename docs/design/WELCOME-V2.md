# Welcome and onboarding in interface v2 (Screens, 15 December 2026)

The coordinator's order: a full high-gen pass on the welcome and onboarding flow, in v2
(`docs/design/VISUAL-REBOOT.md` §2.6). The city is a live backdrop, the transitions are
premium, nothing feels like a toy, and every screen matches the identity boards. This is the
plan and the shots it will be judged by; it is written before any code.

**What we are matching, in two lines.**

- Identity board 02: the cast in front of a living place, the wordmark top left, one big
  Continue that shows your home, and the household and the day at a glance.
- VISUAL-REBOOT §2.6: thin translucent ink panels under a strong blur, crisp body type, the
  brand face for titles only, and gold only on the one key action.

## 1. What exists

- **Today's flow** (Lane 35, on `screens`): boot, title, creator, welcome tour, home and the
  rotate card. It was audited at 844x390 by Lane 39 (`docs/design/welcome/FLOW.md` §1): one
  blurred still behind every screen, no Continue for a returning player, a hard cut into
  the flat, and chunky purple panels.
- **Lane 39** (`origin/cloud-d/lane39-welcome`, WIP 34a1f059): the target flow (FLOW.md §2),
  the front door's words (`packages/content/src/welcome.ts`) and a 3D seafront title scene
  (`apps/client/src/welcome/scene/`: sky and sea, shore, railway with crossing and tram, the
  cast, a timeline with a test). The menu, intro, press-to-start, glance cards, loading
  card and rotate art are **not built** yet.

## 2. Decisions for this pass

1. **Take Lane 39's scene and words; build the screens in v2 here.** Merge only
   `apps/client/src/welcome/scene/` and `packages/content/src/welcome.ts`, keeping both
   sides where they meet (`packages/content/src/index.ts`, `tools/assets/preview.ts`). The
   rest of that branch is an old integration base and is not merged.
2. **The city is the backdrop.** The title scene renders the seafront and, behind it, the
   city's skyline from CITY/DISTRICTS' atlas as each lands, so every front-door screen has
   a world moving behind it: sun, sea, the tram every thirty seconds, the cast idling. It
   pauses when hidden, caps the pixel ratio at 1.5, and falls back to a still on a phone
   that cannot hold 30 fps.
3. **Gold is the one key action.** This replaces Lane 39's off-white primary from 14
   December, because the 15 December v2 order is later. The gold key is Continue for a
   returning player and Start your life for a new one. Everything else is ink glass with a
   thin line.
4. **One shared element.** The wordmark is the same node from boot to title to menu. It
   resolves from blur once, then travels to the top left. There are no page slides: screens
   cross-fade over the living scene, which never reloads between them.
5. **Panels on the edges.** The menu sits on the left edge, the glance cards (Flat 3B,
   nights in a row, next rent) on the bottom right, and Friends, Leaderboard and Settings
   at 44 px in the top right. The middle is the scene.
6. **The creator and the tour** move onto the same scene. The creator becomes a studio
   moment: the camera comes in on your raccoon, and the choices sit in a left side sheet in
   v2 rows. The eleven-card tour becomes three captions on the first run only, which can be
   skipped.
7. **Into the flat, without a cut.** The loading card ("Flat 3B · Day 3 · evening", a rotated
   brand line and a quiet hairline) holds over the dimmed scene, and the flat fades up under
   it.

## 3. The shots

Before (today, on `screens`) and after, each at 844x390 first, then 780x360, 1180x820 and
1440x900. Upright 390x844 is used only for the rotate card. Saved to
`docs/screens/welcome-v2/{before,after}/`, from `tests/e2e/welcome-v2.spec.ts`.

| #   | Shot               | What it must show                                                   |
| --- | ------------------ | ------------------------------------------------------------------- |
| 01  | `boot`             | The seafront still, the wordmark, a loading line, no percent        |
| 02  | `title-reveal`     | The wordmark resolving over the live scene                          |
| 03  | `tap-to-start`     | "Tap anywhere to start" at the foot, the scene moving               |
| 04  | `door-new`         | Start your life in gold, two quiet keys, honest empty glance cards  |
| 05  | `door-returning`   | Continue with name, day and hour; Flat 3B and nights-in-a-row cards |
| 06  | `door-tram`        | The same frame with the barrier down and the tram crossing          |
| 07  | `intro-1..3`       | The three first-run captions, the Skip key top right                |
| 08  | `creator`          | The studio camera on the raccoon, choices in a left v2 sheet        |
| 09  | `loading`          | The loading card over the dimmed scene                              |
| 10  | `arrive`           | The first frame of the flat after the fade                          |
| 11  | `offline`          | The offline chip, Friends and Leaderboard dimmed with a reason      |
| 12  | `scene-failed`     | The menu on the still with its one-line note                        |
| 13  | `rotate` (upright) | The rotate card in the same horizon art                             |

Each "after" shot is placed beside identity board 02 and the coastal references in
`docs/refs/benchmark/2026-12-14-coastal-rail/` before it goes to the coordinator.

## 4. Gates

- tsc, vitest, guards, prettier and eslint pass.
- The welcome e2e passes at the four playing sizes.
- First load stays under 8 MB: the scene is code-built, with no new textures over budget.
- The HUD-coverage rule does not apply here, but the middle third of a phone frame stays
  clear of panels.
