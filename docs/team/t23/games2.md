# Games, second lane (`t23-games2`)

Owner of: cooking, chores from the wheel, a night out, events, mileposts and collections. Updated 22 December 2026.
The audit, the money ruling's first use and the shared kit are the first games lane's (`docs/team/t23/games.md`).

## Plan

- [x] d-first. Why a flat scene cuts into a chore: found, fixed as a patch for the controls and HUD lanes, tests written
- [x] c. Cooking: rules, scene, strip of eight frames
- [ ] c. Cooking: the everyday lane's grips, its own sounds, the cold plate
- [ ] d. Chores from the wheel: ten seconds of doing, a small gesture each
- [ ] e. A night out: the queue, the door and the bar, in the game
- [x] g-first. Days played: count, words, tests, and a migration waiting for backend's review
- [ ] g. Events, mileposts and collections you can see in the flat

## 1. The scene that cuts in

**What happened in the audit.** The scene did not interrupt the chore. It had already begun. The comedy desk takes its first look at the flat on the flat's very first frame, and a new flat's dice were seeded with the flat's own name, so every new flat rolled the same scene. Run again in node at 19:00 on day one, The Tick Box starts inside the first 2.5 seconds, before the wheel is pressed; its lines play for a few seconds and then the five answers cover the chore.

**Half of it is already mended, not on the base.** `7019fdd89` (on `t22-controls` and `d21-upright`) keeps scenes away for the first 20 seconds and until the player has walked, and gives each visit its own dice.

**The other half is still there on those branches.** Nothing in the comedy reads whether the player is doing something. On `d21-upright`, doing chores off the wheel one after another, five of six flats had a scene land in the middle of a job, and all six in a second run with other dice. By day the flat's clock stops under the answers and the job stands still; at night the 3am scene threw the job away.

**The rule, as a patch:** `docs/team/t23/patches/scene-waits.patch`, made against `t22-controls` at `151b89030`; it applies to `d21-upright` at `75536201d` as well.

- An actor can be `busy`: on the way to, or in the middle of, something they chose (`packages/sim/src/comedy/scene.ts`).
- A busy actor is cast in nothing, and no scene starts while every player is busy (`cast.ts`, `desk.ts`). The dice are not touched by the wait.
- The flat's two promised scenes wait as well (`localGame.ts`).
- Two sim minutes (three seconds) are left free after a job (`COMEDY_TUNING.afterJobMinutes`), so a scene never lands on the last wipe.
- **One exception, on purpose:** a sleeper is still woken for the 3am scene. It is written for that, it pays out the sleep he had (COM-141), and a player who sleeps every night would otherwise never see it. To drop the exception, make `sleeping()` in `localGame.ts` answer false.

**Tests.** `apps/client/src/game/sceneWaits.test.ts` plays the real flat frame by frame with no page: chores off the wheel at six hours with three seeds each, the breath and the promised opening after it, and the sleeper. `desk.test.ts` gains two for the shared rule. Without the change nine of the ten new cases fail (the sleeper passes either way); with it all pass.

**Not covered.**

- Online, the room has to say who is busy. The rule is ready for it: in `HouseRoom.#tickComedy`, give each player `busy: [...this.#holds.values()].some((hold) => hold.by === id)`. For `backend`. Until then a shared flat behaves as today.
- The house events, the pizza row and the landlord's knock open their own sheets and do not ask whether he is busy. Not part of this patch.
- Not looked at in a browser: this was proven in node only.

## 2. Decisions

- **The scene fix is a patch and not a commit to the code.** The same lines of `localGame.ts` and `director.ts` were changed today by the controls and HUD lanes.
- **Busy belongs to an actor, not to the flat.** In a shared flat one friend can be washing up while the other is in a scene.
- **How well he cooks never changes what the food gives.** The meal's grade stays what the shopping makes it, as today. The skill shows on the plate and in what the flatmates say. Best and worst cook leave the same larder and the same hunger, with a test.

## 3. Cooking

**Reach it.** Stand at the cooker in the flat, Cook, any recipe. Dev address: `/?larder=cooker#larder`, with shopping in (`&worktop=0.6` for a new kitchen's height, `&gamepace=2` to run it faster for pictures).

**What it is.** About 30 seconds, one thumb.

1. He peeks over the worktop. Light the gas and he hops up onto his step stool.
2. **Chop.** A flatmate pushes the food at him with a wooden pusher and will not slow down. Every touch is a cut. On the beat the slices are even; late leaves a lump; at the very end it is nearly a paw.
3. **Stir, at the same time.** The first load goes in the pan while the next is still coming. A touch held and moved is the spoon. What sits still browns, then burns; the hob is hotter on one side; stir too hard and food goes over the edge, where Tuesday is waiting on the rug.
4. The other flatmate turns the gas up to help.
5. **Plate it.** The pan goes on cooking until the player says stop. Too soon is pale, too late is smoke.
6. The plate shows the pieces he cut, as they came out, and a flatmate says one thing about whatever most went wrong.

**What "good" means.** At least 72 percent of the food, by weight, came out golden: browned right through and not burnt. "Fine" is 45 percent or more. Under that is "Dinner, technically".

Sixty pots of plenty each, by scripted hands, not people:

| Hands                                                                | Good | Fine | Poor |
| -------------------------------------------------------------------- | ---- | ---- | ---- |
| Practised: within 4 ticks of the beat, steady stirring between loads | 52   | 8    | 0    |
| A careful first go: within 12 ticks, stirs with rests, stops early   | 3    | 49   | 8    |
| Frantic: stirs as fast as it goes, and drops nearly 4 of 15 pieces   | 14   | 45   | 1    |
| Never stirs                                                          | 1    | 28   | 31   |

**The same dinner.** `serveUp` cooks the recipe through the larder as before and is not given the plate, so it cannot treat a good one differently. The test plays a whole game well, a whole game badly and walks out of a third, and finds the same shopping used, the same meal, the same hunger and mood after eating, the same purse and the same flat.

**Any worktop.** The height comes from the home's own counter. `cookStance` (sim) puts his belly half a centimetre off the edge, asks his wrists for nothing further than 8 cm past it, leans him in by 0.1 radians, and makes the stool as tall as he needs. A test asks it of all 20 bodies at 0.60, 0.75 and 0.94 m, against shoulders and arms measured off the shipped models (`COOK_BODIES`), and fails if a model moves.

**On the kit.** `CookingGame.tsx` is a spec, a word for each event and a result; the start, pause, card, thumb and loop are the kit's (`tap-stir`, `act`, `pips`). `cookingRules` (sim) runs a second and three quarters past "Plate it", so the plate has its moment before the card. Walking out once the gas is lit makes dinner; closing it before that uses nothing.

**Stand-ins.** How a tool sits in a paw is one file, `toolAtPaw.ts`: it already keeps a point and a turn for each paw, which is what the everyday lane asked for. The knife, spoon, pan and stool are drawn here until theirs exist. The stool's hop is `stoolHop` (sim).

**The food is what he bought** (22 December). `boardFor` takes the cupboards' own picks: carrots in, carrots on the board. `COOK_CUTS` (content) says what each thing looks like cut, 40 of them on ten shapes; a tin or packet is not cut but stands open by the hob, and what was in it lies in the pan (`COOK_TIPS`). It is only looks: the loads, slices and heat are the recipe's, and a test plays the same thumb over different shopping and gets the same run. Each slice is truly that stretch of that carrot (`cutShapes.ts`), and each end of it browns by itself (`cutLook.ts`): one never stirred is raw on top and black below, and lands on the plate black side up.

**Not done.** The cold plate is chopping only, with nothing to juggle, so it is out of the game: it is made on the quiet sheet, as is a hot recipe with no hob. Every sound is borrowed: a crate for the knife, a griddle for the pan. Nobody has played it with a thumb.

**The hunger bug, seen on screen** in the running flat: 82 percent, one bowl from the cupboards at the cooker, 100 percent, and 100 percent still after closing them for four seconds and opening them again.

## 4. Days played

**`streak_settings.pays` must not be switched on: it pays the old wallet.** The lead is agreeing the right purse with the backend.

The founder's rule: days are counted and never fall. The lead's ruling, 22 December: the same six amounts, once each, by days in all, paid by the server and only while its switch is on.

- **The count** goes up by one on each real day the player finishes a day in the flat, and nothing takes it down (`packages/sim/src/streak/daily.ts`).
- **An old save** starts from the larger of the two numbers it held, the run or the best. "Nights in" does the same, and also looks at the days it recorded surviving.
- **Mileposts** at 3, 7, 14, 30, 60 and 100 days. When one is reached the card says "A milepost" and "7 days played", and nothing about coins. "40 Coins in your wallet" is added only when the server's answer carries the ledger id of that payment. No line promises coins to come.
- **Loss wording is gone** from the count, notices, settings, the den, lights out and the front screen: no reminder, no "at risk", "ended", "rested". A test reads the words for it.

**BACKEND MUST REVIEW THIS BEFORE IT IS APPLIED: `supabase/migrations/20261222160000_roomate_days_played.sql`.** We have run it only on a throwaway Postgres on this machine (`tools/db/test.sh`), never on the hosted project. What it does:

- Adds `streaks.days_played`, filled for old rows with the larger of `best` and `current`.
- Replaces `keep_streak_day`. It pays every milepost passed and not yet paid, so days reached while the switch is off are paid on the next day kept after it goes on. Check that this back pay is wanted.
- Adds `streak_settings.pays`, false to begin with. No player can read or write it.
- Never pays one twice: the once-key is the old one, `streak_milestones (profile_id, milestone)`. `tools/db/streaks.test.sql` gives a player the row the old rule wrote and shows nothing more is paid, and that the key itself refuses a second row.
- **It pays the wrong purse.** The six rewards go to `public.wallets`, the old account wallet, which play cannot spend. The switch must stay off until the lead and the backend have agreed who pays the purse in play. Whoever has a `streak_milestones` row must be left out of that milepost there too.
- Where the old function is in place it has no switch, and pays that same old wallet by days in a row. The client cannot read its answer, so the game says nothing of it.
- The browser cannot tell whether the rewards are live: players cannot read the switch and the answer does not carry it. Nothing may show the amounts until something says so.
- **Order:** the new client selects `days_played`. Until the migration is applied that read fails and the chip says "Not synced yet"; the old function's answer has no `daysPlayed` either. Client and migration go live together, migration first.

**For the HUD lane** (`hud/streak`; only the card's coins line was touched here, to keep the types true):

- The chip is a number of days, a mark when today counts, and a dot for "Not synced yet". No ring that empties, no fade, and nothing at zero. A calendar leaf or a paw print, not a flame.
- Words: `streak.label` "Days played: 12", `streak.kept` "Today counts". Then `streakAtRisk`, `shownCount`, `atRiskFromMinute` and `streak.atRisk` can be deleted.

**For the landing lane** (`site/copy/story.ts`, `TOMORROW`): "You may miss one a week" is no longer true, "Days in a row that pay, once each" should be about days played, and it shows coins for days that pay nothing yet.

**For the games lane:** `kit/Earned.tsx` says "days in a row kept" in a comment.

## 5. Requests

- **Controls:** take `scene-waits.patch` (passed on, 22 December).
- **Backend:** the one line above, once the rule is in.
- **Two scenes at once** is answered by the frame lane's `useCoversWorld()`, called once in the kit's `GameScreen`. Everything played in cooking is inside it.
- **Everyday:** the five answers are taken in, see "Any worktop" and "Stand-ins".
