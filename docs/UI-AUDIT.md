# THE INTERFACE, AUDITED: 2026-12-08

> Lane F. Written against the founder's upgrade brief of 8 December: _"This
> is an UPGRADE of our existing product, not permission to discard our
> current design, rebuild the entire frontend from scratch, or scatter the
> existing navigation."_
>
> So this document does the thing the brief asks for first: **what is there,
> what it is called, how a player reaches it, and which parts are weak.**
> Every count in it was measured in the repository on the date above, not
> remembered. Nothing here proposes a rebuild. Where a part is good it says
> so and leaves it alone.

---

## 1. What exists: the screen inventory

**30 routes** in `apps/client/src/state/router.ts`, **68 screen components**
in `apps/client/src/screens/`, 25 of them top-level `*Screen.tsx`. Not a prototype: a built product with more
surface than anybody has a map of. That is the problem, and it is a better
problem than an empty one.

| Route                    | What it is                           | How a player reaches it today              |
| ------------------------ | ------------------------------------ | ------------------------------------------ |
| `boot` `title` `welcome` | Start-up, title, first run           | Automatic                                  |
| `create`                 | Character creation                   | Welcome, Den, Settings, Profile            |
| `play`                   | **The game**: flat, landings, street | Home, Map, Friends, Events, Leaderboard    |
| `home`                   | The shell's front page               | Tab bar, pause sheet                       |
| `map`                    | Places and fares                     | Flat tab bar, Home link, pause map         |
| `kerb`                   | Hail a ride                          | Home link, pause map                       |
| `place`                  | A place's own page                   | Shop, Inventory                            |
| `shop`                   | Catalogue and buying                 | Tab bars, Home, Wardrobe, Place, pause map |
| `inventory`              | What you carry                       | Tab bar, Shop, pause map ("Bag")           |
| `wardrobe`               | What you wear                        | Inventory, Den, pause map                  |
| `larder`                 | The kitchen's stock                  | **pause map only**                         |
| `jar`                    | Wallet: coins, owed, owing           | Home link, pause map                       |
| `trail`                  | The ledger, newest first             | pause map, Den, Jar                        |
| `stash`                  | Savings                              | Jar, pause map                             |
| `papers`                 | Documents and what they unlock       | Jar, Work, Den, pause map                  |
| `send`                   | Send coins                           | **Jar only**                               |
| `ask`                    | Ask for coins                        | **Jar and Shop only**                      |
| `work`                   | Shifts                               | Home link, pause map                       |
| `life`                   | Needs and what would help            | Home link, pause map, district preview     |
| `events`                 | The week                             | Flat tab bar, Home link, pause map         |
| `friends`                | Who you live with                    | Tab bars, pause map ("The Flat")           |
| `profile`                | Badges                               | **pause map only**                         |
| `raccoon`                | The character, posed                 | Profile, studio                            |
| `den`                    | Name, settings, reach                | Home, pause map                            |
| `mileposts`              | Firsts behind and ahead              | Den, pause map                             |
| `stats`                  | Days, chores, rent                   | Tab bar, Home, pause map                   |
| `leaderboard`            | Ranks                                | Tab bar, Home, Router, pause map           |
| `settings`               | Graphics, sound, controls            | Router, pause sheet                        |

**Finding 1 — the product is wide and already mostly wired.** Of 30 routes,
every one has at least one way in. The two screens that were "shipped and
walled in" (Larder, Life) were found on 7 December and wired to the pause
map; the comment in `wayBindings.ts:26` records it. There are no dead
routes. There are **three thin ones**: `larder`, `profile` and `send` each
have exactly one way in, and that way is the pause map, which a player opens
by pressing a pause button.

**Finding 2 — navigation is not scattered, it is _stratified_.** There are
four separate navigation systems, and a feature's rank depends on which one
it landed in:

1. **`SHELL_TABS`** — 5 tabs outside the flat: Home, Friends, Stats, Shop, Ranks.
2. **`FLAT_TABS`** — 7 tabs inside the flat: Home, Shop, Inventory, Map, Friends, Ranks, Events. On a phone these collapse behind one 44px grid button in the top bar.
3. **`HOME_LINKS`** — 7 links on the shell's front page: Work, Life, Jar, Bag, Events, Map, Kerb.
4. **`WAYS`** (`packages/content/src/pause/ways.ts`) — **19 destinations in four groups**: Money, The day, Out, You. This is the real map of the product, and it is behind the pause button.

The same destination appears in up to three of them with three different
names: `inventory` is "Inventory" in the flat tabs and "Bag" on the pause
map; `friends` is "Friends" in both tab bars and "The Flat" on the pause
map; `leaderboard` is "Ranks". **One feature, three labels, three ranks.**

**Finding 3 — the pause map is already the six-destination structure the
brief asks for, under different names.** It has Money, The day, Out and You.
What it is missing is Explore as a first-class idea, and a Phone to put the
money group inside. That is an upgrade of a working component, not a
replacement, and §4 below does it that way.

---

## 2. The design system, measured

Tokens exist and are mostly obeyed. `apps/client/src/styles/tokens.css`
defines the scale; the audit is about where the code leaves it.

| Thing                  | Measured                                                                                                                                                                                      | Verdict                                                                                                                |
| ---------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| Corner radii           | 221 declarations: 76 `--radius-m`, 57 `--radius-pill`, 43 `50%`, 35 `--radius-l`, 10 `--radius-s`, 6 `--radius-xl` — **and 16 hard-coded** (`999px` ×8, `20px`, `14px`, `12px`, `6px`, `2px`) | Good, with a 7% leak                                                                                                   |
| Shadows                | 6 tokens carry 85 of 100 declarations; 15 are hand-written (`0 4px 0 var(--c-ink)`, `0 6px 0 var(--c-ink)`, two inset highlights)                                                             | Good, with a leak                                                                                                      |
| Touch height           | 45 use `--touch-min`; **18 hard-code** 56/52/48/44/34px                                                                                                                                       | The 34px ones are icon tiles inside a larger target, which is legitimate; the rest should be tokens                    |
| Icon sizes             | 7 sizes in regular use: 14, 16, 18, 20, 22, 26, 28 (plus 38/40/44/52 for display art)                                                                                                         | **Too many.** 18 and 20 are used 99 and 55 times for the same job                                                      |
| Buttons                | `Button` has 5 variants (primary, secondary, ghost, danger, calm) × 4 sizes, with loading, disabled, icon and feedback built in. Used 160 times. `IconButton` 14 times                        | **Strong. Keep it.**                                                                                                   |
| Raw `<button>`         | **70 of them across 51 files**                                                                                                                                                                | The real debt. Each is its own hover, press, disabled and focus treatment                                              |
| Bordered card surfaces | 29 stylesheets carry `--shadow-card`                                                                                                                                                          | At the edge of "every element a separate floating card". The HUD was the worst of it and is now one bar plus one panel |

**Finding 4 — the system is sound and the leaks are small and countable.**
16 hard-coded radii, 15 hand-written shadows, 18 hard-coded heights, 70 raw
buttons. That is a finite list, not a rebuild. Nothing here argues for a new
design system; it argues for finishing the one we have.

**Finding 5 — primary / secondary / tertiary / destructive is _defined_ but
not _enforced_.** The variants exist on `Button`. The 70 raw buttons do not
use them, and that is how the HUD ended up with three gold pills of equal
weight in one corner: nothing in the code said which was primary.

---

## 3. The HUD, after tonight

Fixed on 8 December, in this order, and framed at all five sizes in
`docs/screens/landscape/`:

- **The wheel.** Prank, Chat and Invite were `game.emote()` — three of six
  verbs on the main control were animations with a verb written on them.
  They are off; Rest, Freshen up and Unwind replace them, each finding a
  real object through `interactNearest`. The wheel is now five real verbs.
- **The quest pill.** The founder's own fix kept; two faults removed (a
  progress bar drawn on a phone held sideways, and a media query that had
  swallowed the card's entrance animation).
- **The right edge.** Three gold pills of equal weight became one night
  panel: where you are, then every way out with what is on the other side.
  Gold is now spent once per screen, on the contextual action.

What remains weak in the HUD, in priority order:

1. **There is no phone.** The brief calls it a major navigation centre; the HUD has no key for it at all.
2. **The grid button in the top bar** is the only way into seven destinations on a phone, and it is a 44px icon with no name.
3. **Notifications do not exist.** Nothing can arrive while you are doing something else.
4. **The contextual action panel is per-object, not reusable.** `ActionPrompt` does the job well for objects in the flat; a roommate gets a separate jade button beside it, and there is no shared panel a door, a vehicle or a shop could use.

---

## 4. The proposed structure: six destinations, mapped onto what exists

**No new screens.** Every row below already exists and already works. This
is a renaming and a regrouping of four navigation systems into one.

| Destination    | What goes in it                                        | Routes today                                              |
| -------------- | ------------------------------------------------------ | --------------------------------------------------------- |
| **Explore**    | Map, places, fares, the kerb, the block view           | `map` `place` `kerb` + the ways-out panel                 |
| **Phone**      | Wallet, savings, ledger, papers, send, ask, work, shop | `jar` `stash` `trail` `papers` `send` `ask` `work` `shop` |
| **Social**     | Flatmates, friends, profiles, ranks                    | `friends` `profile` `leaderboard`                         |
| **My Life**    | Character, wardrobe, bag, larder, needs                | `create` `raccoon` `wardrobe` `inventory` `larder` `life` |
| **Activities** | Shifts, events, mileposts, stats                       | `work` `events` `mileposts` `stats`                       |
| **Settings**   | Graphics, sound, controls, account                     | `settings` `den`                                          |

Two rules carried from the brief, and they decide the hard cases:

- **One feature, one name, one home.** `inventory` is "Bag" everywhere or
  "Inventory" everywhere — not both. Same for Friends/The Flat and
  Ranks/Leaderboard. The pause map's names are the better ones and should
  win, because they are the ones written in the game's own voice.
- **An icon ships when the screen behind it is real.** `WAY_NOT_YET` in
  `wayBindings.ts` is already exactly this contract, with a test that fails
  the build if a destination is drawn with nothing behind it. The phone's
  app grid will use the same mechanism rather than inventing one.

### The incremental plan, weakest first

| #   | Work                                                                                            | Why it is in this order                                                           | Size   |
| --- | ----------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- | ------ |
| 1   | **The phone shell and one real thread**                                                         | Roadmap priority 4, directive §5, "the connective tissue". Nothing exists         | Large  |
| 2   | **Wallet on the phone**: Jar, Trail, Stash, Send, Ask moved onto it, not duplicated             | They are the most-complete screens we have and the most buried                    | Medium |
| 3   | **One name per feature** across the four navigation systems                                     | Cheap, and it is half of "players know what to do without guessing"               | Small  |
| 4   | **The contextual interaction panel**, shared, with More — the contract agreed with lane W first | Directive §15 gameplay checks; `ActionPrompt` is the base to upgrade, not replace | Medium |
| 5   | **Notifications**: something arrives while you are playing                                      | The phone is pointless without them                                               | Medium |
| 6   | **The leaks**: 16 radii, 15 shadows, 18 heights, 70 raw buttons                                 | Finite, mechanical, and it is what stops the next three-gold-pill corner          | Medium |
| 7   | **Transitions between home, street and city**                                                   | Directive §18, the signature. Not started                                         | Large  |

---

## 5. What this audit refuses to do

- **Rebuild a working component to make it look different.** `Button`,
  `Sheet`, `MenuRow`, `TabBar`, `ActionPrompt` and the pause map all work
  and all stay.
- **Add a destination before its screen is real.** The existing
  `WAY_NOT_YET` contract and its test already forbid it; the phone will use
  the same one.
- **Make the game wider.** Directive §17: deeper before wider. Nothing here
  opens a district, a venue or a system that is not already built.
