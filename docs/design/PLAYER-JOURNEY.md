# Player journey: first open to day three, on a phone held upright

Ledger lane, 22 December 2026. One new player, a 390x844 phone, from the link to the third morning.

What this page is: the path as the code on the base branch runs it today, the screen at each step, and what can go wrong there. It was written by reading the code, not by playing on a phone; every file named was opened. Where a lane has changed a step on its own branch, the row says so.

What it is not: the design of what the journey should become. That is the design lane's `docs/design/JOURNEYS.md` (on `t22-design`, not yet merged), which also holds the journeys for buying, going outside and coming back.

## The clock, so "day three" means something

- One sim hour is 90 real seconds (`packages/content/src/clock.ts`), so a full sim day is 36 minutes awake. Sleep runs the clock faster.
- Day three starts after roughly an hour and a quarter of play. Most players reach it in a second or third sitting.
- The jar starts at 250 Coin. Rent is 1,200 Coin every 7 days, with a 180 Coin late fee (`packages/content/src/economy.ts`). On day three rent is four days away and the jar is short on purpose.

## The path

```mermaid
flowchart TD
  A[Link opened] --> B{Address}
  B -- "/ in a browser" --> C[Landing page]
  B -- "/play, a #route, or the installed app" --> D[Loading]
  C -- Play --> D
  D --> E{Accounts set up on this deploy?}
  E -- yes --> F[Sign up or sign in: email, 4-digit code, username]
  E -- no --> G[Title]
  F --> G
  G -- Play --> J[Flat 3B, as the default raccoon if none is made]
  G -- "Create, its own key" --> I[Create a raccoon]
  I --> G
  J --> K[Coach: move, interact, needs, quest, pause]
  K --> L[First chores, first Coin, first meal]
  L --> M[Bed: lights out, day recap]
  M --> N[Day two: needs, flatmates, comedy scenes, shop]
  N --> O[Day three: streak, rent in four days]
```

## Step by step

| #   | Step                 | The screen (file)                                                                                                 | What the player does                                                | What can go wrong                                                                                                                                                                                                                                                                                                                                               |
| --- | -------------------- | ----------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Opens the link       | `apps/client/src/site/siteRoute.ts` decides: landing, a site page, or the game                                    | Nothing yet                                                         | A shared link with a `#route` or an app query skips the landing by design. The live site is still the 17 December build: none of this week's work is on it until the founder says `main`                                                                                                                                                                        |
| 2   | Landing page         | `apps/client/src/site/SiteApp.tsx`, sections in `apps/client/src/site/sections/`                                  | Scrolls one day from 07:00 to 07:00, taps Play                      | New page is on the base, not yet rated by the founder. On 21 December the old page overflowed a 390 px phone by 539 px; the new one has pictures at 390 and 360 wide (`docs/screens/d21-landing/`) but has not been held in a hand                                                                                                                              |
| 3   | Loading              | `apps/client/src/site/gameLoader.tsx`, then `apps/client/src/screens/BootScreen.tsx`                              | Waits                                                               | First download and shader work on a mid-range phone are unmeasured on a device (`docs/perf/LOADING-RULES.md` holds the budget). The loading look is still the old one (ledger A-076)                                                                                                                                                                            |
| 4   | Account, if set up   | `apps/client/src/auth/AccountGate.tsx`, steps in `apps/client/src/auth/steps/`                                    | Email, a 4-digit code from the inbox, a username                    | The gate stands only when the deploy has its keys and migration; otherwise it falls open and the player is a guest. The code email can be slow or land in spam. Five wrong tries kill a code. The card still reads as a web form                                                                                                                                |
| 5   | Title                | `apps/client/src/welcome/FrontDoor.tsx`                                                                           | Taps Play                                                           | The design lane's audit: the one action is small and the title shows no raccoon for seconds. Not rebuilt yet                                                                                                                                                                                                                                                    |
| 6   | Welcome cards        | `apps/client/src/screens/WelcomeScreen.tsx`; the eleven steps are data in `apps/client/src/state/welcomeSteps.ts` | Reads hello, account, character, world, household, one at a time    | Five cards before any play is a lot of reading. A returning player on a new browser sees them again, because progress is kept in that browser Checked in code on 22 December: these cards are NOT on the path today. `useStartRoute()` in `state/welcome.ts` always returns `'play'`, so Play opens the flat for everyone and the first lesson is taught there. |
| 7   | Makes a raccoon      | `apps/client/src/screens/CreateCharacterScreen.tsx`                                                               | Picks one of the cast, names him, moves in                          | On the base this is the old dark panel. Rebuilt on `t22-design` (three steps, the raccoon is the screen), not merged. The Look step is gone until clothes are real (ledger A-092)                                                                                                                                                                               |
| 8   | Arrives in Flat 3B   | `apps/client/src/screens/FlatScreen.tsx`; cover `apps/client/src/hud/Curtain.tsx`                                 | Sees the flat                                                       | A cut, no handover from creation. The upright camera can frame floor (world audit). The ruling of 22 December (`docs/DECISIONS.md`): no random scene until the player has walked, 20 seconds have passed and the coach's first two steps are done. This page did not find where the code holds that rule, so it is unverified                                   |
| 9   | Learns to move       | `apps/client/src/screens/FlatCoach.tsx`; stick `apps/client/src/input/Joystick.tsx`                               | Pushes the stick, walks through a door                              | "Moves by itself" had ten causes, fixed on the base (`docs/team/controls-report.md`); none has been tried on a real phone. Walking still slides and turns on the spot (ledger A-026, A-028)                                                                                                                                                                     |
| 10  | First interaction    | `apps/client/src/hud/ActionPrompt.tsx`, `apps/client/src/hud/ActionPanel.tsx`                                     | Walks to the fridge or the sink, taps the action                    | He can stand off the object and play an unrelated pose: there is no one action system yet (ledger A-030). Two players can sit in one chair on screen, because the client does not send `claim` (`docs/ARCHITECTURE.md` section 8)                                                                                                                               |
| 11  | Needs and the quest  | `apps/client/src/hud/NeedsPanel.tsx`, `apps/client/src/hud/QuestCard.tsx`                                         | Reads the needs, opens the first objective                          | On the base the objective is a card over the room; it folds to a chip on `d21-upright`. The top row is crowded at 360 wide until that lane merges                                                                                                                                                                                                               |
| 12  | First chores         | Chores in `packages/content/src/economy.ts`; coin chip `apps/client/src/hud/CoinPill.tsx`                         | Does dishes or bins, earns Coin                                     | Chores do not yet look like the chore (ledger A-029). The Coin is counted on the device: clearing the browser loses it, and the server purse is not wired to the client yet (ledger A-095)                                                                                                                                                                      |
| 13  | First meal, the shop | `apps/client/src/screens/ShopScreen.tsx`, `apps/client/src/screens/larder/`                                       | Eats; may open the shop                                             | The shop lists 28 real things, no clothes. A double tap cannot double charge (`packages/sim/src/items/till.ts`)                                                                                                                                                                                                                                                 |
| 14  | Bed, end of day one  | `apps/client/src/screens/den/LightsOut.tsx`, `apps/client/src/screens/parts/DayRecap.tsx`                         | Goes to bed, reads the day's card                                   | Sleep on the base is the old stiff pose; the rebuilt one is on `t22-motion`. The camera sits on the bedside and the blanket fills an upright screen (motion's recommendations)                                                                                                                                                                                  |
| 15  | Day two              | Flatmates and scenes: `apps/client/src/comedy/`; the phone: `apps/client/src/hud/phone/`                          | Lives the loop: needs, chores, a job, a scene with a flatmate       | Each player's device runs its own flatmates, so two players in one flat see different ones (`docs/ARCHITECTURE.md` section 8). The home menu's ten tabs are clipped on a phone until the five places land                                                                                                                                                       |
| 16  | Leaves and returns   | Save: the browser's own storage; optional copy `apps/client/src/lib/cloudSave.ts`                                 | Closes the tab, comes back later                                    | The whole save is in that browser. A different phone or a cleared browser starts again unless cloud save is on. After ten idle days an account is signed out                                                                                                                                                                                                    |
| 17  | Day three            | Streak: `apps/client/src/hud/streak/StreakChip.tsx`; rent: `apps/client/src/screens/confrontation/`               | Keeps the streak, sees rent coming, goes outside for the first time | Nothing else pulls a player back yet (ledger A-102). Outside is one walkable street with painted doors (world audit); Fern Close is on `t22-world`. The landlord's visit is four days off, so day three has no event of its own                                                                                                                                 |

## The five weakest joins, in order

1. **Creation to the flat (steps 7 to 9).** A cut, then a HUD with everything on, then a walk that slides. This is the first minute, and the one the first-journey work is aimed at.
2. **Loading to title (steps 3 to 5).** Three looks in a row: the site, the old loading screen, the old title.
3. **The first interaction (step 10).** The first thing the player does with the world is where bodies fit objects worst.
4. **Coming back (step 16).** Nothing is kept off the device yet, and nothing invites a return except the streak.
5. **Going outside (step 17).** The city is thinner than the flat, so the first trip out is a step down.

## What nobody has checked

- Any of this on a real phone. There is none on the build machines.
- The whole path in one run on the merged base. Each lane tests its own part (`tests/e2e/first-journey.spec.ts`, `tests/e2e/controls-rest.spec.ts`, `tests/e2e/owning.spec.ts`).
- Step 4 against a live mail sender.
