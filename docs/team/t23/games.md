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
| The other five shifts, five of the six flat scenes, the confrontation, story missions, the streak's milestone card | Not played this round |

**What the table says.** The game has one thing with skill in it, and it costs 380 Coin and sits in an airport. The job a new player does on day one is a form. So the first rebuild is the porter's shift.
