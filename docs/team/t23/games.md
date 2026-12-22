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
| `PlayedSlip.tsx`                                           | Draws a played shift's slip: the stamp, the listed wage running up, the rank and its rise                                                                                                                                                           |
| `apps/client/src/state/gameBests.ts`                       | A best score. Not money, pays nothing, never leaves the device                                                                                                                                                                                      |

Tests: `shifts.test.ts` ("a shift played as a game": best and worst run pay the same coins and experience, at every rank, and the same as plain grades on the card) and `playedShift.test.ts` (the same through the real store, and a second call pays nothing).

**What exists already.** `packages/sim/src/purse/starter.ts` (the same file on `t22-backend`) prices two earnings, `chore` and `day-bonus`. There is nothing for a shift on either branch.

**The payment is the backend lane's.** Its path makes the payment id, random for each run, and settles the wage. This lane's request that the shift and the day name the payment was wrong and is withdrawn: a player who starts again is on day one twice. `finishShift` stays the one call at the end.

**`shiftSeed(shiftId, day)` is a seed for the dice and nothing more.** Everybody on day 12 gets day 12's three vans on their first run, on purpose, so flatmates can compare scores on the same drops; the start card says so ("Day 12's vans. Same for everyone."). It names the day because two players may be on different days. "Go again" is thrown afresh.

**What a run is for: `PlayedFor`** (`packages/content/src/games/kit.ts`), in the backend's words (`t22-backend`, ccc9581a5). It is asked in one place, `playedPayNow` in `screens/work/playedPay.ts`, as he clocks on, and kept for that run: when it is over there is one fewer left, and the slip is about the one he did.

| `PlayedFor`  | Start card                                                       | Slip                                          |
| ------------ | ---------------------------------------------------------------- | --------------------------------------------- |
| `paid`       | "Pays 210. Paid shifts left today: 2", the wage of his rank here | stamp, wage, rank                             |
| `practice`   | "Practice: half the experience. Left today: 2", no figure        | stamp, best score, experience. No coin line   |
| `score-only` | "Just for the score. Show off."                                  | stamp, best score. No coin or experience line |

**When their branch lands, for whoever joins the two:** `playedPayNow` answers from `useWorkPay('shift')` and `useWorkLeft()`; `practice.shifts` is the second number. `finishShift` must keep `played: true`. Their slip can also be `waiting` or `refused`: `PlayedSlip` then has to show their line for it in place of the wage, and strike the pay sound only on `paid`, because today its wage has always arrived. The slip prints the store's own figures, so the halving is theirs. Only `paid` can be reached today.

**Kept for later, unused:** the rules can be played again from a seed and a list of thumb readings (`replayGame`), with the same result on any machine. If a board of scores between players is ever wanted, that is how a server would check one. It proves the score follows from the thumb, not that the thumb was a person's.

## 4. Plan

- [x] Play and score every activity
- [x] Rebuild the weakest: the porter's shift
- [x] The shared kit out of the porter (§8)
- [ ] Batting, the founder's named ask, with the sports on the Green
- (cooking, chores, a night out, events and collections are `games2`)
- [ ] Odd jobs: `carry-crates` and `shift-the-bins` can run on the porter's rules with one short van
- [x] The world behind a game rests (§7)
- [ ] The other five shifts, each its own verb. Until then they answer questions on the card
- [x] A rise at a job gets its own moment on the slip
- [ ] The backend's word for what a run is for (§3), when it is on the base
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

| Line           | Score | Why                                                                                                                                          |
| -------------- | ----- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| 1 First glance | 8     | Warm van, cold street, one raccoon under a leaning tower                                                                                     |
| 2 Density      | 8     | Hall, van, stock, keeper, lamp, pigeons. On a short sideways screen the wall above the shutters is still plain                               |
| 3 Material     | 8     | Wood, wet stone, paint and fur read. The windows are a painted picture and look it on a tablet                                               |
| 4 Life         | 8     | Flatmate, keeper, four pigeons, bulbs, steam                                                                                                 |
| 5 Motion       | 8     | Looked at a thirtieth of a second at a time: a run, a catch, a topple (`motion-*.jpg`). Nobody has watched it at speed on a phone            |
| 6 Interface    | 8     | Kit and tokens, one gold button, thumb anywhere, pause, failure path. The slip lands over the bay: stamp, wage running up, rank and its rise |
| 7 Identity     | 9     | "Fresh / ish. Fruit, bread and regret." A duck on top                                                                                        |
| 8 Uniform      | 8     |                                                                                                                                              |

**Score: 8**, by the lane that built it, from stills and frames in steps. **Fun: not yet tried by a person.**

**Cost**, four crates up, shadows included. No frame rate is claimed: no device.

|          | Draw calls    | Triangles            |
| -------- | ------------- | -------------------- |
| Upright  | 77, now 73    | 287,000, now 193,000 |
| Sideways | 114, the same | 361,000, now 267,000 |

The saving is blocks and planks worn only on the face that shows (`facedBox`). Shader programs in his canvas: 38 in the last count, 31 before. The set's three finishes already share theirs; the rest differ by map, instancing or shadow, so there was no family to join without changing how something looks. The rise was not traced.

**Feet, measured** on the Boss's own bones over a whole three-van run (`feet.test.ts`): 43 cm of slide a step under the walk and run clips, worst 143; **0.0002 cm now, worst 0.002**. The flatmate's feet are planted the same way and were looked at, not measured. The street's new walk (`scene/walk`) steps the way a body faces, and the porter runs sideways facing the player, so his steps stay his own; he takes its weight (`bodyWeight.ts`), at under half so the tower stays over him.

**Paws, measured** in the running game over a whole run, 314 readings, the nearest skin of each paw to what carries the crates. Before, his paws reached for grips on ropes and touched nothing of it.

|                  | Nearer paw          | Further paw         | One on it | Both on it |
| ---------------- | ------------------- | ------------------- | --------- | ---------- |
| The Boss, before | 20.7 cm, worst 34.5 | 24.2 cm, worst 38.1 | never     | never      |
| The Boss, now    | 0, worst 0          | 0.04, worst 4.2     | always    | 99%        |
| The Cook, now    | 0, worst 0          | 3.0, worst 13.1     | always    | 24%        |

A raccoon's palms come up to his brow (the Boss: crown 1.28 m, highest palm about 1.1 m), so nothing on his ears can be held by its underside without stretching him or hiding his face. He now wears a stool upside down over his head: crown under the seat, a paw round the end of each red leg, crates on the seat. The ropes with pink ends were the old grips and are gone. `carry.ts` does it, `carry.test.ts` holds it for four raccoons with the idle held at one moment.

**The world behind** (`useCoversWorld`, one line in `GameScreen`). The work board is a screen of its own today, with no flat behind it, so the porter gains nothing yet; a game opened from the world will. Measured by putting the porter over the running flat: the flat draws nothing while the porter loads, plays, is paused, or the tab goes and comes back. It drew again 9 and 16 ms after he closed, in two runs. The first two frames were 339 and 433 ms, then 680 and 780, where the flat's usual frame was about 300 in this software renderer: up to two and a half times one frame, on a shared machine, so worth a look on a phone.

**Found on the way and fixed:** when a game failed to load, the waiting card stayed over the error card and its button could not be pressed. `porter.spec.ts` now breaks a model on purpose and works the shift on paper.

**Three things that would lift it:** a person with a phone, for whether it is fun; the hall's windows as rooms with depth, not a painting; the keeper chalking up the count where the player can see it.

## 8. The kit

`packages/sim/src/games/kit.ts`, `packages/content/src/games/kit.ts`, `apps/client/src/games/kit/`. The porter runs on it, and the same scripted thumb gives the same 225 as before the move. `games2` asks for changes; `games` makes them.

**A game brings three things.**

1. **Rules**, a `GameRules`: `create(seed)`, `step(state, input)`, `events(state)`, `done(state)`, `mostTicks`. `input` is `{ x, y, tap, act }`: x and y whole steps from -100 to 100, read every 3 ticks; `tap` and `act` true on the very tick they happened. Every three ticks go down as one whole number, taps included, and `replayGame(rules, seed, readings)` plays the list again.
2. **A `GameSpec`**: its id, words, and what each state looks like. `strip` is the line along the top (the score is optional). `control` is what the thumb does now, and may change as the game goes on. `act` is the gold button's words, or null.
3. **A scene** that draws `handle.run.state` every frame and sets `handle.hear`, which is told each event and answers where words about it go.

`<GameScreen game runId notes onEvent result onFirst onLeave onBroken>` does the rest: loading, one start, the count, the pause (Escape, P, a hidden tab), the best score, the card, going again. `onFirst` is called once, with the first run's end, when the player leaves; `onLeave(begun)` if he left before finishing one, `begun` false when it never started; `after` is drawn in the card's place with the scene still behind it (a payslip); `notes` are lines over the start button; `onBroken` if it cannot be drawn.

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
- **Somebody says something:** the scene keeps `handle.heads` (a name and a spot over the ears), and `onEvent` calls `talk.speak('keeper', line)`. The bubble stays on the glass and its tail stays on the speaker. `talk.say` is still the line along the top.
- **Feet that stay put:** `Feet` plans the steps and `Limbs` bends the legs to them and the paws to their grips, after the clip has played (`feet.ts`).
- `facedBox` is a block worn on the one face anybody sees: 10 or 20 triangles where a rounded box is 108.
- A stir's ring is as small as the one drawn (62 px); `result.clear` leaves the scene undimmed behind the card; the card stands to one side on a wide screen; "Go again" sits beside the gold button.
- In development `window.gameHandle` is the run and the hand, and `?gamepace=4` runs it faster.
- **Proved by the porter:** `slide`, the loop, start, pause, card, retry. **Built and not yet used by any game:** `stir`, `tap`, `tap-stir`, `act`, the count, the card's picture. Their rules side is tested (`kit.test.ts`); their feel on glass is not.

## 9. The fifteen activities nobody can reach

**None of them can open today.** Each is a row of data: a price, a length and a few jokes, run by a timer with a grade at the end. Read from the code on 22 December; the places were not walked for this list. "Soon" is how soon each could be a real game on the kit, 1 first.

**Since then:** the lead's order replaces mine: the bathtub, one cabinet at Tilt Hall, penalties, bowling, the gym, basketball. The sky gym, sky pool, jog, picnic, beach day and cinema are gone from the data; nine rows are left.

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

## 10. The bathtub on skates: one page

Not started. It waits for the porter and cooking. Agreed shapes are with `areas`, who own the lake, the tubs and the queue.

- **What it is.** Two laps of The Green's frozen lake in a claw-foot bath on skates, about 70 seconds.
- **The thumb.** `slide`. The tub goes by itself and gathers speed; the thumb leans it round. On ice the nose turns first and the tub follows late, so a bend is steered before it arrives.
- **The ducks.** About ten are on the course. Touch one and it gets in. Each duck aboard makes the tub heavier, later to turn and louder.
- **How it fails.** Too wide, and it ploughs into the snow at the side and has to push off. Into the hole, and it floats: he has the bath he was avoiding, and the queue objects. It costs seconds and dignity, never the run.
- **The score.** Fewest ducks at the finish, then the time. The card shows who came home with you.
- **Why a second go.** The first lap teaches the bends, the second is for the clean one. The ducks stand somewhere else each run.
- **With friends.** Up to four tubs, one each. Bump a friend and one of your ducks climbs across: a duck nobody wants, passed round at speed. Alone, the other tubs are flatmates. Each phone runs its own tub and sends where it is; who holds which duck must be decided in one place, the room, so that part needs `backend`.
- **Pays nothing**, since there is no paid job behind it.

## 11. Three thumbs and the porter's tuning

Scripts, not people (`packages/sim/src/games/thumbs.testkit.ts`, 400 runs each, `pnpm tsx tools/games/porter-thumbs.ts`). They do not learn or panic.

| Thumb    | Sets off after a throw | Settles within | Allows for the lean | Drags the bay in |
| -------- | ---------------------- | -------------- | ------------------- | ---------------- |
| Careful  | 0.25 s                 | 5 cm           | all of it           | 0.4 s            |
| Average  | 0.4 s                  | 13 cm          | six tenths          | 0.5 s            |
| Careless | 0.65 s                 | 24 cm          | not at all          | 0.67 s           |

**Before.** No thumb that drags at a human speed ever toppled the tower, in any van. The topples in the first pictures came from a script that jumped the thumb across in one frame. The careful thumb won everything.

| Thumb    | Van | Carried  | Topples | Duck on top | Score | Something spilt | Nothing left | Good |
| -------- | --- | -------- | ------- | ----------- | ----- | --------------- | ------------ | ---- |
| careful  | 1   | 5.0 of 5 | 0.00    | 100%        | 170   | 0%              | 0%           | 100% |
| careful  | 2   | 6.0 of 6 | 0.00    | 100%        | 230   | 0%              | 0%           | 100% |
| careful  | 3   | 7.0 of 7 | 0.00    | 100%        | 256   | 0%              | 0%           | 100% |
| average  | 1   | 5.0 of 5 | 0.00    | 100%        | 108   | 0%              | 0%           | 100% |
| average  | 2   | 6.0 of 6 | 0.00    | 99%         | 126   | 1%              | 0%           | 100% |
| average  | 3   | 7.0 of 7 | 0.00    | 97%         | 141   | 4%              | 0%           | 100% |
| careless | 1   | 4.4 of 5 | 0.00    | 79%         | 76    | 55%             | 0%           | 85%  |
| careless | 2   | 5.0 of 6 | 0.00    | 75%         | 84    | 70%             | 0%           | 75%  |
| careless | 3   | 5.9 of 7 | 0.00    | 62%         | 86    | 88%             | 0%           | 73%  |

**After** (`sway`: pull 8.5 to 22, shove 0.1 to 0.26, damping 2.6 to 2.1).

| Thumb    | Van | Carried  | Topples | Duck on top | Score | Something spilt | Nothing left | Good |
| -------- | --- | -------- | ------- | ----------- | ----- | --------------- | ------------ | ---- |
| careful  | 1   | 5.0 of 5 | 0.00    | 100%        | 167   | 0%              | 0%           | 100% |
| careful  | 2   | 6.0 of 6 | 0.00    | 100%        | 209   | 0%              | 0%           | 100% |
| careful  | 3   | 6.2 of 7 | 0.18    | 98%         | 197   | 19%             | 0%           | 83%  |
| average  | 1   | 4.6 of 5 | 0.21    | 98%         | 100   | 18%             | 0%           | 85%  |
| average  | 2   | 5.0 of 6 | 0.41    | 95%         | 108   | 36%             | 0%           | 71%  |
| average  | 3   | 5.1 of 7 | 0.62    | 93%         | 116   | 56%             | 0%           | 55%  |
| careless | 1   | 3.8 of 5 | 0.30    | 71%         | 67    | 68%             | 0%           | 64%  |
| careless | 2   | 4.2 of 6 | 0.44    | 64%         | 72    | 86%             | 0%           | 51%  |
| careless | 3   | 3.9 of 7 | 0.80    | 69%         | 70    | 99%             | 0%           | 24%  |

The careless thumb spills something in two first vans out of three and never ends with an empty board. The careful one is graded good in five third vans out of six. `porter.test.ts` holds both.

**Fun: not yet tried by a person.**
