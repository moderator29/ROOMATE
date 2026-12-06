# ROOMATE navigation

Audited 2026-12-05 against `apps/client/src/state/router.ts`,
`apps/client/src/app/Router.tsx` and `apps/client/src/screens/navigation.tsx`.

---

## 1. How routing works

A hand-rolled hash router in `apps/client/src/state/router.ts`, held in
zustand. There are no nested routes and no router dependency.

- The hash is the source of truth: `#home`, `#shop`, `#play`.
- `boot` is the only route never written to the hash. It is the start state
  and a player cannot navigate back to it.
- `go(route)` pushes history and sets `direction: 'forward'`.
- `back(fallback = 'home')` sets `direction: 'back'` and calls
  `history.back()`, or falls back to `replaceState` on the fallback route when
  there is no history to pop.
- `startRouteSync()` listens for `popstate` and `hashchange`, so the browser
  and the Android system back button both work.
- `initialRouteFromHash()` runs once on mount: **a deep link skips the boot
  sequence entirely.**
- `direction` drives the slide transition in `Router.module.css`.

---

## 2. The screens

Fourteen routes, each with exactly one screen and no fallback (the `switch`
in `Router.tsx` is exhaustive over the `Route` union, so an unknown hash is
simply ignored and the player stays put).

| Route         | Deep link          | Screen                  | Gate                          |
| ------------- | ------------------ | ----------------------- | ----------------------------- |
| `boot`        | — (never linkable) | `BootScreen`            | 1                             |
| `title`       | `#title`           | `TitleScreen`           | 1                             |
| `create`      | `#create`          | `CreateCharacterScreen` | 1                             |
| `home`        | `#home`            | `HomeScreen`            | 1                             |
| `play`        | `#play`            | the flat                | 1                             |
| `settings`    | `#settings`        | `SettingsScreen`        | 1                             |
| `profile`     | `#profile`         | `ProfileScreen`         | 1                             |
| `stats`       | `#stats`           | `StatsScreen`           | 1                             |
| `friends`     | `#friends`         | `FriendsScreen`         | 1 shell, Gate 2 content       |
| `shop`        | `#shop`            | `ShopScreen`            | 1 shell, Season 1 content     |
| `inventory`   | `#inventory`       | `InventoryScreen`       | 1 shell, Gate 2 content       |
| `map`         | `#map`             | `MapScreen`             | 1 shell, one open destination |
| `events`      | `#events`          | `EventsScreen`          | 1                             |
| `leaderboard` | `#leaderboard`     | `LeaderboardScreen`     | 1 shell, Gate 2 data          |

Multiplayer has a **second page**, `/net.html`, served from the same build
(`apps/client/vite.config.ts` declares two inputs). It runs `NetApp`: a join
gate, then the networked flat. It is not reachable from the shell. Share
links carry a four-letter room code as `?flat=ABCD`
(`apps/client/src/net/config.ts`), and `rememberRoomInUrl` writes the code
back so a refresh rejoins the same flat.

---

## 3. The journey

```
boot ──► title ──┬── Play ──► create (first run) ──► play
                 │        └── play (returning player)
                 ├── Create character ──► create
                 ├── Settings ──► settings
                 └── Leaderboard ──► leaderboard

home ──┬── Play ──► play
       ├── Create character ──► create
       ├── Settings ──► settings
       ├── Leaderboard ──► leaderboard
       ├── avatar ──► profile
       └── tab bar ──► friends | stats | shop
```

`TitleScreen`'s Play button branches on `useProfile().created`: a player with
no raccoon goes to `create`, everyone else straight to `play`. That is the
correct behaviour and it is the one branch in the whole map.

---

## 4. Back behaviour

| From                                                                               | Back goes to                                         | How                                            |
| ---------------------------------------------------------------------------------- | ---------------------------------------------------- | ---------------------------------------------- |
| `title`                                                                            | nowhere — it is the root of the player-visible stack | —                                              |
| `create`                                                                           | `home`                                               | `SubHeader` back arrow → `back('home')`        |
| `settings`                                                                         | `home`                                               | same                                           |
| `profile`, `stats`, `leaderboard`, `shop`, `friends`, `inventory`, `map`, `events` | the previous screen, or `home`                       | `back('home')`                                 |
| `play`                                                                             | **nothing**                                          | **GAP — see below**                            |
| any screen                                                                         | the previous screen                                  | browser or Android system back, via `popstate` |

**GAP 1.** `PlayScreen` has no back affordance and no settings entry. Once a
player is in the flat the only ways out are the browser back button and the
Android system back button. On an installed PWA in `standalone` display there
is no browser back button, so **a phone player who taps Play is stuck in the
flat**. `Hud` accepts an `onSettings` prop; `Router.tsx` does not pass one.

**GAP 2.** The route `play` renders `PlayScreen`
(`apps/client/src/app/PlayScreen.tsx`), which is the room, the raccoon and the
joystick — and nothing else. The full in-flat experience is `FlatGame`
(`apps/client/src/game/FlatGame.tsx`): HUD, needs, clock, quest card, radial
wheel, action prompt, emotes, world tags, speech. `FlatGame` is reachable only
from `apps/client/src/game/devPreview.tsx`, a development entry whose own
comment says it is temporary. **The shipped player journey does not reach the
HUD at all.** This is the single most important navigation fix before Gate 1
sign-off: route `play` must render `FlatGame`, with `onSettings` wired.

**GAP 3.** Settings is reachable from Title and Home but not from inside the
flat, even though the HUD draws a gear button — it is rendered `disabled`
whenever `onSettings` is undefined, which is always, in the shell.

---

## 5. Phone, 390x844 portrait (the main target)

- One screen at a time. No side panels, no split views.
- `Screen` caps content at `--shell-max` (460px), so at 390px it is full
  bleed minus padding.
- Bottom tab bar: four items in the shell, and it clears
  `env(safe-area-inset-bottom)` through `--safe-bottom`.
- In the flat, `TabBar` would show five and push the rest behind a **More**
  tab that opens a `Sheet` — the component supports this below 768px. It is
  not yet mounted in the HUD.
- Secondary content arrives as a bottom `Sheet`, never a new route. The verb
  list, the roommate list and the event choice all use one.
- Back is the `SubHeader` arrow, top left, 44px, always in the same place.

## 6. iPad, 820x1180 portrait and 1180x820 landscape

- `useIsWide` / `WIDE_QUERY` switch the layout at 768px.
- `Screen wide` widens the cap to `--shell-max-wide` (920px).
- `Sheet` becomes a right-hand side panel rather than a bottom sheet, so the
  flat stays visible while a list is open.
- `SettingsScreen` splits into two columns (`styles.columns`).
- The HUD spreads towards the board composition at 760px: the needs card
  widens to 208px and the quest and alert cards separate to the two bottom
  corners with the joystick and action button between them.

## 7. Desktop, 1440x900

- Same 768px breakpoint; nothing further is added above it.
- Keyboard works everywhere: Tab moves focus, Enter and Space activate,
  Escape closes a sheet or a modal, WASD and the arrow keys move the raccoon,
  Shift runs.
- Hover states exist but nothing depends on them, per CLAUDE.md section 3.
- **GAP.** There is no desktop-only navigation: no sidebar, no persistent
  menu. The 1440px layout is the iPad layout centred in more black. Worth a
  decision before launch, but it does not block Gate 1.

---

## 8. Deep links

| Link                                        | Lands on                      | Notes                                                                                                                                                   |
| ------------------------------------------- | ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/`                                         | boot → title                  | the normal entry                                                                                                                                        |
| `/#home` … `/#events`                       | that screen                   | skips boot                                                                                                                                              |
| `/#play`                                    | the flat                      | skips boot; a player with no raccoon still gets in, because `PlayScreen` falls back to `DEFAULT_CHARACTER_ID`. **GAP:** it should redirect to `create`. |
| `/net.html?flat=ABCD`                       | the join gate, code prefilled | the share link from `shareLink()`                                                                                                                       |
| `/?viewer`, `/?room`, `/?play`, `/?error=…` | development previews          | gated behind `import.meta.env.DEV`, so they do not exist in a production build                                                                          |

The room code is four letters, validated by `isUsableRoomCode`; a malformed
code is ignored and the gate opens empty rather than erroring.

---

## 9. What to fix, in order

1. Route `play` to `FlatGame`, not `PlayScreen`, and pass `onSettings`.
2. Give the flat a way out that works in a `standalone` PWA.
3. Redirect `#play` to `create` when no raccoon exists.
4. Mount `FLAT_TABS` in the HUD, or delete the export.
5. Decide what desktop does with its extra width.
