# Games and reasons to return (lane `t23-games`)

Owner of: mini-games and activities, milestones, weekly events, collections. Updated 22 December 2026.

## 1. The audit: every game and activity, played at 390x844

**Which base.** Pictures and play are from the base at `e3428849` (before `6e21bb95`), on a dev server, software rendering. The game server was not running, so nothing here was tried with other players.

Scores are out of 10 on the eight lines of `docs/design/THE-LEVEL.md`: **1** first glance, **2** density, **3** material, **4** life, **5** motion, **6** interface, **7** identity and humour, **8** uniform. The lowest is the score. Then the four questions for a game: **5s** understood in five seconds, **Skill**, **Laugh**, **Again** worth a second go. Pictures are in `docs/screens/t23-games/audit/`.

| Activity | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | **Score** | 5s | Skill | Laugh | Again | Picture | What it is when you play it |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Odd job (Shift the bins) | 2 | 1 | 1 | 0 | 2 | 4 | 2 | 2 | **0** | 9 | 0 | 0 | 0 | `odd-1-slip.jpg` | One tap, 20 Coin. There is no job |
| Shift (Hall porter; all six work the same way) | 2 | 1 | 1 | 0 | 2 | 4 | 5 | 2 | **0** | 8 | 1 | 4 | 1 | `work-2-beat.jpg`, `work-4-slip.jpg` | Three written questions on a form. The first answer was the best one all three times |
| Cooking (the Larder) | 2 | 2 | 1 | 1 | 2 | 3 | 4 | 2 | **1** | 7 | 0 | 2 | 1 | `cook-2-wait.jpg` | Pick a recipe, wait up to four seconds at an icon. A toast covers the pot |
| A night out (The Deep End) | 3 | 3 | 2 | 0 | 3 | 4 | 6 | 3 | **0** | 6 | 0 | 5 | 2 | `night-1-sheet.jpg` | A notice about a night. The queue, the door and the bar are built and mounted only in a developer page |
| A chore from the wheel (Fold Washing) | 4 | 5 | 5 | 5 | 4 | 3 | 6 | 4 | **3** | 6 | 0 | 5 | 2 | `unwind-3.jpg` | He walks over and a ring fills. A scene cut in within four seconds both times |
| A flat scene's answer (The Tick Box, The Midnight Snack) | 5 | 5 | 6 | 5 | 5 | 2 | 8 | 4 | **2** | 5 | 2 | 8 | 6 | `comedy-2-choice.jpg`, `chore-3.jpg` | The best writing in the game, and four of the five answers are cut off with dots, so nobody can read the joke they are choosing |
| The skydive | 5 | 4 | 3 | 2 | 5 | 4 | 5 | 3 | **2** | 6 | 5 | 4 | 4 | `jump-briefing.jpg`, `jump-freefall.jpg`, `jump-canopy.jpg`, `jump-certificate.jpg` | The only real game. Skill arrives in the last third. The tandem has no instructor, the landing ring was not in view from the canopy, and the certificate sits in a corner |
| The raccoon deal | 4 | 5 | 6 | 3 | 5 | 5 | 7 | 5 | **3** | 8 | 0 | 6 | 3 | `spin-1.jpg`, `spin-3.jpg` | One draw, not a game. The drawn stand-in shows over the real raccoon for a moment |
| Events (the week) | 3 | 4 | 3 | 0 | 3 | 4 | 5 | 3 | **0** | 5 | 0 | 3 | 2 | `events.jpg` | A list. Nothing in it is different next week because of anything you did |
| Mileposts | 3 | 4 | 2 | 0 | 3 | 5 | 5 | 3 | **0** | 7 | 0 | 3 | 3 | `mileposts.jpg` | Eighteen ticks. No picture, nothing to look at once it is passed |

**Not run, so not scored:**

| Activity | Why |
| --- | --- |
| Solo skydive | Needs a tandem landed first. Same scene as the tandem |
| Gym, lane swim, basketball, football, tennis, jog, picnic, bowling, arcade, cinema, beach day, paddleboard, rooftop event, sky gym, sky pool | Written as data only. `ACTIVITY_DESKS` holds one desk, the skydive's, so **15 of the 17 activities cannot be reached by a player**. Even if they could, each is a timer with a result at the end |
| Play Games (the console in the flat) | The wheel's Unwind chose a chore and a scene took over |
| The Deep End's queue, door and bar | Only reachable in the nightlife developer page |
| The other five shifts, the six house events (landlord, bins, parcel and the rest), the confrontation, story missions, the streak's milestone card | Not played this round |

**What the table says.** The game has one thing with skill in it, and it costs 380 Coin and sits in an airport. The job a new player does on day one is a form. So the first rebuild is the porter's shift.

## 2. Rebuilt: the hall porter's shift ("One trip")

Was a form with three questions. Now a game: the flatmate in the van lobs crates, you run under them with the board on your head, and carry the lot. Three vans, about 47 seconds. A rubber duck comes last from every van.

- **Reach it:** Me, Work, Hall porter, Start the shift (Market Hall, 06:00 to 11:00, work permit). Dev address: `/?work=hall-porter&clock=1:6:0#work`.
- **Controls:** a thumb dragged anywhere on the glass; arrow keys or A and D. Escape or P pauses; leaving the tab pauses. Controls make no sound; crates, crashes and the duck do.
- **Skill:** a crate caught dead centre sits square and builds a run. Off centre, it stays off centre, and the tower leans. Run too hard and the tower whips. Past the limit all but two crates go.
- **For a first-timer:** the first crate always lands where you are standing, and a gold ring on the floor shows where each one is coming down.
- **Pay is unchanged.** Each van's grade takes the place of one answer, and the shift pays through `payForShift` as before. "Go again" is practice, says so, and pays nothing. The best score is a number on this device only.
- **If the game cannot load or draw,** the shift goes back to the card with the three questions, so nobody loses a day's work.
- Files: `packages/content/src/games/porter.ts` (numbers and words), `packages/sim/src/games/porter.ts` (rules), `apps/client/src/games/porter/` (drawing), `apps/client/src/screens/work/ShiftRunView.tsx` (the one mount), `apps/client/src/state/gameBests.ts`.

## 3. Request to `backend`: paying for a game the server can check

Not built on the server. Until it is, the shift's wage is settled where every wage is settled today, on the device (`state/onePurse.ts` says why); nothing new is paid there by this lane.

| Step | Ask | Answer |
| --- | --- | --- |
| Begin | `gameBegin { intentId, game: 'porter', shiftId }` | `{ runId, seed }`. The server picks the seed and writes the start time |
| Finish | `gameFinish { intentId, runId, inputs: number[] }` | the server runs `replayPorter(seed, inputs)` and answers with a `PurseAnswer` |

`inputs` is whole numbers from -100 to 100, one for every 3 ticks: at most `porterMostInputs()` of them (about 940). No score, grade or amount is sent.

**What the server can check:** that this list, on this seed, gives this result (the rules use only plain arithmetic, no sine or cosine, so every machine agrees); that the run took as long as it must (ticks divided by 60, in real seconds, since `gameBegin`); that a run is finished once; that the shift is open and not already worked that day.

**What it cannot check:** whether a thumb or a script made the list; whether the player was standing at the hall.

**So the limits are:** one paid run a shift a day, decided by the first run begun (a run left half way counts as walking out, or a player could deal himself seeds until an easy one came); the day's shift limit and the purse's hourly ceiling as they are; and the best a perfect script can win is the good-work share of one wage. No leaderboard or prize between players should ever hang on this score.

## 4. Plan

- [x] Play and score every activity
- [x] Rebuild the weakest: the porter's shift
- [ ] Next: cooking. The founder asked for "cooking with actually flow". One pan, three moves by thumb. Body and hands stay with `d22-everyday`
- [ ] Batting, his other named ask: the Green has a court and a pitch in data and no game
- [ ] Odd jobs: `carry-crates` and `shift-the-bins` can run on the porter's rules with one short van
- [ ] The other four trades still answer questions on a card
- [ ] Desks for the 15 activities nobody can reach, or take them out of the lists
- [ ] Part two: milestones, one weekly event, a collection. Rules in `packages/sim`, settled by the server, shown as "not open yet" until it is

**Part two, decided so far.** Count days played, never days in a row: a total cannot be lost by being away. A weekly event is something to do that comes round again, so missing one costs nothing. A collection is filled by finding and doing, never bought.

## 5. Decisions

- **The first rebuild is the shift, not the odd job that scored the same.** Both are 0; the shift is what a player does every day, and the odd jobs can reuse it.
- **The crates go on his head.** In his arms the tower hid his face by the third crate.
- **A topple keeps two crates.** Losing everything turned one slip into a lost van in the trial runs.
- **Rules in whole ticks from a seed**, so a server can play a run again instead of believing it.

## 6. For other lanes (through the lead)

- **Comedy / HUD:** the five answers in a flat scene are cut off at 390 wide ("Say sorry...", "Cook eve..."). The joke is in the part you cannot read. `docs/screens/t23-games/audit/comedy-2-choice.jpg`.
- **Airport / vehicles:** in the dev server the landside traffic throws every frame (`BatchedMesh.getMatrixAt`, "Cannot read properties of null (reading 'image')"), which also freezes the skydive at its briefing. `LandsideTraffic.tsx` makes its fleets in `useMemo` and disposes them in an effect's clean-up, which React's strict mode runs once on arrival. With strict mode off the jump plays to the end. A build does not run strict mode's second pass, so players should not see it, but I have not run a build to prove that.
- **HUD (streak):** the streak goes back to one after two missed days and is marked "at risk" in the evening (`packages/sim/src/streak/daily.ts`). That is a loss for being away, which this lane's brief rules out. Suggest showing total days beside or instead of it.
- **Nightlife:** the Deep End's queue, door and bar (`DoorSheet.tsx`) have no mount outside the developer page.
