# Games, second lane (`t23-games2`)

Owner of: cooking, chores from the wheel, a night out, events, mileposts and collections. Updated 22 December 2026.
The audit, the money ruling's first use and the shared kit are the first games lane's (`docs/team/t23/games.md`).

## Plan

- [x] d-first. Why a flat scene cuts into a chore: found, fixed as a patch for the controls and HUD lanes, tests written
- [ ] c. Cooking: rules and tests in node, then the scene, then a strip of eight frames
- [ ] d. Chores from the wheel: ten seconds of doing, a small gesture each
- [ ] e. A night out: the queue, the door and the bar, in the game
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

## 3. Cooking, the design

About 50 seconds, thumb only, nothing to read. Two moves and one decision.

1. **Chop (about 15 s).** His paw feeds the food under the knife. A tap is a cut. Cuts on the beat are even; a late one leaves a lump, an early one a sliver. The pieces he makes are the pieces that go in the pan.
2. **Stir (about 25 s).** The thumb goes round and the spoon follows. A piece that sits still browns, then burns; slivers burn first and lumps stay raw. The hob is hotter on one side. Stir too hard and pieces go over the edge. Half way a flatmate turns the gas up to help.
3. **Plate it.** The pan goes on cooking until the player says stop. Too soon is pale, too late is smoke.

The plate shows those pieces: how many, what size, how brown. No meter is needed, because the food is the meter.

Cooking on the cold counter is chopping only. A brew has nothing to chop.

**State.** The rules are written and tuned in node, not on the branch yet: over sixty seeds of the pot of plenty, careful stirring gives 22 good plates and no poor one, fast stirring loses four or five pieces over the edge, and no stirring never earns a good plate. Chopping takes 11 seconds and the whole game about 31. These are scripted hands, not a person.

## 4. Requests

- **Controls and HUD:** take `scene-waits.patch`.
- **Backend:** the one line above, once the rule is in.
