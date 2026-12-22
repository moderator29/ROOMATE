# Games and reasons to return (lane `t23-games`)

Owner of: mini-games and activities, milestones, weekly events, collections. Updated 22 December 2026.

## 1. The audit: every game and activity, played at 390x844

**Which base.** Pictures and play are from the base at `e3428849` (before `6e21bb95`), on a dev server, software rendering. The game server was not running, so nothing here was tried with other players.

Scores are out of 10 on the eight lines of `docs/design/THE-LEVEL.md`: **1** first glance, **2** density, **3** material, **4** life, **5** motion, **6** interface, **7** identity and humour, **8** uniform. The lowest is the score. Then the four questions for a game: **5s** understood in five seconds, **Skill**, **Laugh**, **Again** worth a second go. Pictures are in `docs/screens/t23-games/audit/`.

| Activity                                                 | 1   | 2   | 3   | 4   | 5   | 6   | 7   | 8   | **Score** | 5s  | Skill | Laugh | Again | Picture                                                                             | What it is when you play it                                                                                                                                               |
| -------------------------------------------------------- | --- | --- | --- | --- | --- | --- | --- | --- | --------- | --- | ----- | ----- | ----- | ----------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Odd job (Shift the bins)                                 | 2   | 1   | 1   | 0   | 2   | 4   | 2   | 2   | **0**     | 9   | 0     | 0     | 0     | `odd-1-slip.jpg`                                                                    | One tap, 20 Coin. There is no job                                                                                                                                         |
| Shift (Hall porter; all six work the same way)           | 2   | 1   | 1   | 0   | 2   | 4   | 5   | 2   | **0**     | 8   | 1     | 4     | 1     | `work-2-beat.jpg`, `work-4-slip.jpg`                                                | Three written questions on a form. The first answer was the best one all three times                                                                                      |
| Cooking (the Larder)                                     | 2   | 2   | 1   | 1   | 2   | 3   | 4   | 2   | **1**     | 7   | 0     | 2     | 1     | `cook-2-wait.jpg`                                                                   | Pick a recipe, wait up to four seconds at an icon. A toast covers the pot                                                                                                 |
| A night out (The Deep End)                               | 3   | 3   | 2   | 0   | 3   | 4   | 6   | 3   | **0**     | 6   | 0     | 5     | 2     | `night-1-sheet.jpg`                                                                 | A notice about a night. The queue, the door and the bar are built and mounted only in a developer page                                                                    |
| A chore from the wheel (Fold Washing)                    | 4   | 5   | 5   | 5   | 4   | 3   | 6   | 4   | **3**     | 6   | 0     | 5     | 2     | `unwind-3.jpg`                                                                      | He walks over and a ring fills. A scene cut in within four seconds both times                                                                                             |
| A flat scene's answer (The Tick Box, The Midnight Snack) | 5   | 5   | 6   | 5   | 5   | 2   | 8   | 4   | **2**     | 5   | 2     | 8     | 6     | `comedy-2-choice.jpg`, `chore-3.jpg`                                                | The best writing in the game, and four of the five answers are cut off with dots, so nobody can read the joke they are choosing                                           |
| The skydive                                              | 5   | 4   | 3   | 2   | 5   | 4   | 5   | 3   | **2**     | 6   | 5     | 4     | 4     | `jump-briefing.jpg`, `jump-freefall.jpg`, `jump-canopy.jpg`, `jump-certificate.jpg` | The only real game. Skill arrives in the last third. The tandem has no instructor, the landing ring was not in view from the canopy, and the certificate sits in a corner |
| The raccoon deal                                         | 4   | 5   | 6   | 3   | 5   | 5   | 7   | 5   | **3**     | 8   | 0     | 6     | 3     | `spin-1.jpg`, `spin-3.jpg`                                                          | One draw, not a game. The drawn stand-in shows over the real raccoon for a moment                                                                                         |
| Events (the week)                                        | 3   | 4   | 3   | 0   | 3   | 4   | 5   | 3   | **0**     | 5   | 0     | 3     | 2     | `events.jpg`                                                                        | A list. Nothing in it is different next week because of anything you did                                                                                                  |
| Mileposts                                                | 3   | 4   | 2   | 0   | 3   | 5   | 5   | 3   | **0**     | 7   | 0     | 3     | 3     | `mileposts.jpg`                                                                     | Eighteen ticks. No picture, nothing to look at once it is passed                                                                                                          |

**Not run, so not scored:**

| Activity                                                                                                                                          | Why                                                                                                                                                                                              |
| ------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Solo skydive                                                                                                                                      | Needs a tandem landed first. Same scene as the tandem                                                                                                                                            |
| Gym, lane swim, basketball, football, tennis, jog, picnic, bowling, arcade, cinema, beach day, paddleboard, rooftop event, sky gym, sky pool      | Written as data only. `ACTIVITY_DESKS` holds one desk, the skydive's, so **15 of the 17 activities cannot be reached by a player**. Even if they could, each is a timer with a result at the end |
| Play Games (the console in the flat)                                                                                                              | The wheel's Unwind chose a chore and a scene took over                                                                                                                                           |
| The Deep End's queue, door and bar                                                                                                                | Only reachable in the nightlife developer page                                                                                                                                                   |
| The other five shifts, the six house events (landlord, bins, parcel and the rest), the confrontation, story missions, the streak's milestone card | Not played this round                                                                                                                                                                            |

**What the table says.** The game has one thing with skill in it, and it costs 380 Coin and sits in an airport. The job a new player does on day one is a form. So the first rebuild is the porter's shift.

## 2. Rebuilt: the hall porter's shift ("One trip")

Was a form with three questions. Now a game: the flatmate in the van lobs crates, you run under them with the board on your head, and carry the lot. Three vans, about 47 seconds. A rubber duck comes last from every van.

- **Reach it:** Me, Work, Hall porter, Start the shift (Market Hall, 06:00 to 11:00, work permit). Dev address: `/?work=hall-porter&clock=1:6:0#work`.
- **Controls:** a thumb dragged anywhere on the glass; arrow keys or A and D. Escape or P pauses; leaving the tab pauses. Controls make no sound; crates, crashes and the duck do.
- **Skill:** a crate caught dead centre sits square and builds a run. Off centre, it stays off centre, and the tower leans. Run too hard and the tower whips. Past the limit all but two crates go.
- **For a first-timer:** the first crate always lands where you are standing, and a gold ring on the floor shows where each one is coming down.
- **The wage does not know the score.** A played shift pays its listed wage and its listed experience whatever happened on the floor (`played` in `payForShift`). Lateness, the Roster and standing still count, because none of them comes from the play. The score earns a best (this device only) and a stamp on the slip.
- **A miss** clatters, bursts the crate, and the pigeons walk over and eat it. **A topple** throws all but the bottom two crates sideways, the keeper puts a paw over his face and the flatmate laughs. **Dead centre** is within 7.5 cm: the crate snaps square, "Dead centre x2, x3", and each one in a row is worth more, up to four.
- **The third van against the first:** 7 crates, not 5; one every 1.5 seconds, not 2.1, so two are in the air at once; landing up to 1.6 m apart, not 0.9; and two of them are bricks, which pull the tower over nearly twice as hard.
- **If the game cannot load or draw,** the shift goes back to the card with the three questions, so nobody loses a day's work.
- Files: `packages/content/src/games/porter.ts` (numbers and words), `packages/sim/src/games/porter.ts` (rules), `apps/client/src/games/porter/` (drawing), `apps/client/src/screens/work/ShiftRunView.tsx` (the one mount), `apps/client/src/state/gameBests.ts`.

## 3. Money: what this branch touches, and the server request

**Every place this branch touches coins, experience or counters:**

| Where                                                      | What                                                                                                                                                                                                                                                |
| ---------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `packages/sim/src/work/shifts.ts`, `payForShift`           | `played: true` makes the quality share 100, for coins and for experience. Shifts answered on the card are as they were                                                                                                                              |
| `apps/client/src/screens/work/workStore.ts`, `playedShift` | Sets `played` on the run and calls the existing `finishShift`, once. That moves what it always moved: the wage into the Jar on the device, experience, `coinsEarnedMinor`, minutes on the clock, the day's shift count, shifts worked at that place |
| `PaySlipCard.tsx`                                          | Draws the stamp for a played shift, and no "How it went" percentage                                                                                                                                                                                 |
| `apps/client/src/state/gameBests.ts`                       | A best score. Not money, pays nothing, never leaves the device                                                                                                                                                                                      |

Tests: `shifts.test.ts` ("a shift played as a game": best and worst run pay the same coins and experience, at every rank, and the same as plain grades on the card) and `playedShift.test.ts` (the same through the real store, and a second call pays nothing).

**What exists already.** `packages/sim/src/purse/starter.ts` (the same file on `t22-backend`) prices two earnings, `chore` and `day-bonus`. There is nothing for a shift on either branch.

**The request, for the backend lane:**

```ts
{ intentId: 'shift-hall-porter-day-12', kind: 'earn', what: { type: 'shift', id: 'hall-porter', count: 1, params: { day: 12 } } }
```

- No amount, no score, no grade. `intentId` is `shiftRunId(shiftId, day)` in `packages/sim/src/work/shifts.ts`: one for each shift worked, the same on every retry, in the characters the purse accepts.
- The rule prices it as `payForShift` does with `played: true`. It needs the shifts already worked at that place, **counted from the server's own ledger**, not told by the client. Lateness and the Roster are the client's word today; until the server knows them, leave both out.
- Suggested once-key `shift:hall-porter:day-12`, as `day-bonus` does it. **A question for backend:** the day is the game's day. A player who starts again is on day 1 a second time with the same guest purse, and would be told `done-already`. `day-bonus` has the same hole.
- **The server can check** that the shift exists, that this one was not paid before, how many shifts a real day can hold, and the hourly ceiling. **It cannot check** that anybody worked it.

**Kept for later, unused:** the rules can be played again from a seed and a list of thumb readings (`replayGame`), with the same result on any machine. If a board of scores between players is ever wanted, that is how a server would check one. It proves the score follows from the thumb, not that the thumb was a person's.

## 4. Plan

- [x] Play and score every activity
- [x] Rebuild the weakest: the porter's shift
- [x] The shared kit out of the porter (§8)
- [ ] Batting, the founder's named ask, with the sports on the Green
- (cooking, chores, a night out, events and collections are `games2`)
- [ ] Odd jobs: `carry-crates` and `shift-the-bins` can run on the porter's rules with one short van
- [ ] The other five shifts, each its own verb. Until then they answer questions on the card
- [ ] A rise at a job gets its own moment on the slip
- [ ] The console, bowling, the arcade, sports, gym, cinema; then the skydive's own faults

**Does anything offer the 15 unreachable activities today?** No map, list or sign names one of them: `ACTIVITY_DESKS` is the only way in and holds the skydive alone. Two near things: the mall has an arcade unit with a brand, Tilt Hall (`packages/content/src/mall/units.ts`), which is a shopfront with nothing to play; and the profile's skills panel says skills come from places a player cannot yet go. Read from the code, not walked.

## 5. Decisions

- **The first rebuild is the shift, not the odd job that scored the same.** Both are 0; the shift is what a player does every day, and the odd jobs can reuse it.
- **The crates go on his head.** In his arms the tower hid his face by the third crate.
- **A topple keeps two crates.** Losing everything turned one slip into a lost van in the trial runs.
- **Rules in whole ticks from a seed**, so a server can play a run again instead of believing it.

## 6. For other lanes (through the lead)

- **HUD (already ordered):** the five answers in a flat scene are cut off at 390 wide ("Say sorry...", "Cook eve..."). The joke is in the part you cannot read. `docs/screens/t23-games/audit/comedy-2-choice.jpg`.
- **Airport / vehicles:** in the dev server the landside traffic throws every frame (`BatchedMesh.getMatrixAt`, "Cannot read properties of null (reading 'image')"), which also freezes the skydive at its briefing. `LandsideTraffic.tsx` makes its fleets in `useMemo` and disposes them in an effect's clean-up, which React's strict mode runs once on arrival. With strict mode off the jump plays to the end. A build does not run strict mode's second pass, so players should not see it, but I have not run a build to prove that.
- **HUD (streak):** the streak goes back to one after two missed days and is marked "at risk" in the evening (`packages/sim/src/streak/daily.ts`). That is a loss for being away, which this lane's brief rules out. Suggest showing total days beside or instead of it.
- **Nightlife:** the Deep End's queue, door and bar (`DoorSheet.tsx`) have no mount outside the developer page.

## 7. The porter's proof

Scores against `docs/design/THE-LEVEL.md`, by the lane that built it:

| Line           | Score | Why                                                                                                                                                             |
| -------------- | ----- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1 First glance | 8     | Warm van, cold street, one raccoon under a leaning tower                                                                                                        |
| 2 Density      | 8     | Hall, van, stock, keeper, lamp, pigeons. On a short sideways screen the wall above the shutters is still plain                                                  |
| 3 Material     | 8     | Wood, wet stone, paint and fur read. The windows are a painted picture and look it on a tablet                                                                  |
| 4 Life         | 8     | Flatmate, keeper, four pigeons, bulbs, steam                                                                                                                    |
| 5 Motion       | **7** | Seen only at about one frame a second here. Every move is written with a wind-up and a settle, but nobody has watched it run, so feet and timing are not proved |
| 6 Interface    | 8     | Kit and tokens, one gold button, thumb anywhere, pause, failure path. The payslip after it is still the old card                                                |
| 7 Identity     | 9     | "Fresh / ish. Fruit, bread and regret." A duck on top                                                                                                           |
| 8 Uniform      | 8     |                                                                                                                                                                 |

**Score: 7**, for motion. Cost with four crates up, shadows included: **77 draw calls, 287,000 triangles** upright; **114 and 361,000** sideways, where the wings are drawn. No frame rate is claimed: no device.

## 8. The kit

`packages/sim/src/games/kit.ts`, `packages/content/src/games/kit.ts`, `apps/client/src/games/kit/`. The porter runs on it, and the same scripted thumb gives the same 225 as before the move. `games2` asks for changes; `games` makes them.

**A game brings three things.**

1. **Rules**, a `GameRules`: `create(seed)`, `step(state, input)`, `events(state)`, `done(state)`, `mostTicks`. `input` is `{ x, y, tap, act }`: x and y whole steps from -100 to 100, read every 3 ticks; `tap` and `act` true on the very tick they happened. Every three ticks go down as one whole number, taps included, and `replayGame(rules, seed, readings)` plays the list again.
2. **A `GameSpec`**: its id, words, and what each state looks like. `strip` is the line along the top (the score is optional). `control` is what the thumb does now, and may change as the game goes on. `act` is the gold button's words, or null.
3. **A scene** that draws `handle.run.state` every frame and sets `handle.hear`, which is told each event and answers where words about it go.

`<GameScreen game runId onEvent result onFirst onLeave onBroken>` does the rest: loading, one start, the count, the pause (Escape, P, a hidden tab), the best score, the card, going again. `onFirst` is called once, with the first run's end, when the player leaves; `onLeave` if he left before finishing one; `onBroken` if it cannot be drawn.

| `control`  | Thumb                                                                                 | Keys           |
| ---------- | ------------------------------------------------------------------------------------- | -------------- |
| `slide`    | side to side from anywhere                                                            | arrows or A, D |
| `stir`     | across and up from anywhere                                                           | arrows or WASD |
| `tap`      | counted the moment it lands                                                           | Space          |
| `tap-stir` | one thumb for both: every touch is a tap the moment it lands, and drags on from there | both           |
| `none`     | nothing                                                                               |                |

- A drag goes on from where the hand was, not from the middle, so lifting the thumb and putting it down again never throws the spoon.
- The gold button sits above the glass, so pressing it is never a drag or a tap. Enter presses it.
- The arrow keys need the game's own `keys(state, held)`, which says where they put the hand.
- `countFrom: 3` counts down before the run and before every retry. The porter leaves it out: his first second is the van opening.
- Cast: `pawTargets()` for `motion.grip`, `react(motion, 'laugh' | 'wince' | 'duck' | 'point', since)`, `ease`, `standing`. Set: `Dress`, `Steam`.
- In development `window.gameHandle` is the run and the hand, and `?gamepace=4` runs it faster.
- **Proved by the porter:** `slide`, the loop, start, pause, card, retry. **Built and not yet used by any game:** `stir`, `tap`, `tap-stir`, `act`, the count, the card's picture. Their rules side is tested (`kit.test.ts`); their feel on glass is not.

## 9. The fifteen activities nobody can reach

**None of them can open today.** Each is a row of data: a price, a length and a few jokes, run by a timer with a grade at the end. Read from the code on 22 December; the places were not walked for this list. "Soon" is how soon each could be a real game on the kit, 1 first.

| Soon | Activity           | The verb                                                | Where it should open                                                                                                                    | What exists today                                                                                                                   |
| ---- | ------------------ | ------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| 1    | Arcade             | Keep the beat, aim and let go, sort. One cabinet a game | **Tilt Hall**, the mall, level 1: walk up to a cabinet                                                                                  | The unit is fitted: two rows of lit boxes and a counter. No screen shows anything. The data calls it High Score Hall, at Tower Quay |
| 2    | Bowling            | Aim and let go                                          | **Tilt Hall**, two lanes along the back wall; else its own unit                                                                         | No lane, ball or pin anywhere                                                                                                       |
| 3    | Basketball         | Aim and let go                                          | The Green: a court off the loop path, free, no desk                                                                                     | Data only. The areas lane has courts down for later                                                                                 |
| 4    | Paddleboard        | Alternate thumbs, balance                               | The Green instead of the sea: the areas lane is building a bathtub to paddle, and asked for the rules. The board at Gull Point after it | Gull Point's beach, bar and lifeguard are built. No board                                                                           |
| 5    | Gym workout        | Keep the beat, hold steady                              | Sweat Equity, the mall, level 1                                                                                                         | The brand and the unit; a set of machines and people using them, on a developer page only                                           |
| 6    | Football           | Aim and let go: penalties, a flatmate in goal           | The Green, on the grass by the court                                                                                                    | Data only                                                                                                                           |
| 7    | Rooftop event      | Keep the beat, a dance floor                            | The Overnight's roof, by its lift                                                                                                       | The roof, bar and pool are built. Best done with `games2`'s night out, not twice                                                    |
| 8    | Tennis             | Keep the beat, side to side                             | The Green, second court                                                                                                                 | Data only, and a racket in the catalogue's data                                                                                     |
| 9    | Lane swim          | Keep the beat: stroke and breath                        | The Overnight's pool, by its shower                                                                                                     | The pool and its lane spots are there. A swimming body is not                                                                       |
| 10   | Sky gym            | The gym again                                           | Nowhere                                                                                                                                 | A second copy of the gym at another price. **Drop it**                                                                              |
| 11   | Sky pool           | The lane swim again                                     | Nowhere                                                                                                                                 | The same. **Drop it**                                                                                                               |
| 12   | Jog round the loop | None: it is walking                                     | The Green's Long Waddle, as something that happens there                                                                                | Path built by the areas lane. A place to be, not a game                                                                             |
| 13   | Picnic             | None                                                    | A blanket on The Green to sit on                                                                                                        | The same                                                                                                                            |
| 14   | Beach day          | None                                                    | Gull Point, as sitting on the sand                                                                                                      | The beach is built. The same                                                                                                        |
| 15   | Cinema             | None: watching                                          | Quiet Please, the mall, level 2, as an evening out with flatmates and whispers                                                          | The brand and unit. A film to watch does not exist                                                                                  |

**For Tilt Hall, three:** a cabinet with one game in it first, a second cabinet once that is a 7, and bowling along the back if the unit is deep enough (it is 15 m wide in the plan; a lane needs about 9 m of depth with the run-up). Asked of the mall's owner: a spot to stand in front of one named cabinet, its screen as a separate mesh, and the back wall kept clear.

**Four are not games and should stop being called activities:** jog, picnic, beach day, cinema. They belong to whoever owns the place. **Two are copies and should go.** That leaves nine.
