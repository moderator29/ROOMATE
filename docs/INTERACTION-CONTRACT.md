# THE INTERACTION CONTRACT: lane W and lane F

> Proposed by lane F on 2026-12-08, from the founder's upgrade brief item 5
> and `docs/DIRECTIVE.md` §11: _"both agree the data contracts, interaction
> events, component ownership and integration points **before** overlapping
> work. Neither invents a system the other already has. Agent 1 supplies
> stable functionality and events; Agent 2 finds the presentation in them."_
>
> **Status: AGREED, 8 December, by the coordinator.** §9 settles the five.
> This waited since the 8th while both lanes had other work, and a contract
> nobody answers is worse than one answered wrongly: lane F had nothing to
> build against. Lane W may amend it, but by editing this file and saying
> so in the same breath, never by leaving it open.
>
> Superseded: lane F builds nothing behind the
> seam until it is agreed. Nothing in it is new machinery: it is the shape
> `packages/sim`'s `Interactable` already has, widened to cover the three
> other things a player stands next to, and given the one field it is
> missing — whether the action can be taken right now, and why not.

---

## 1. What it is for

Five things in the game put a verb under the player's thumb, and today each
has its own control, its own prompt and its own idea of what a verb is:

| Near the player     | Today's control                              | Owner |
| ------------------- | -------------------------------------------- | ----- |
| An object in a room | `hud/ActionPrompt.tsx` + its verb sheet      | F     |
| A roommate          | the jade greet button, inside `ActionPrompt` | F     |
| A way out           | `hud/WayOut.tsx`                             | F     |
| A shop counter      | `world/venue/CounterPrompt.tsx`              | W     |
| A lift              | `world/building/LiftPanel.tsx`               | W     |

The brief asks for **one reusable panel**: Door → Open, Knock, Enter. Chair
→ Sit. Sink → Wash plate, Wash hands, Clean. Character → Talk, Greet,
Invite. Vehicle → Enter, Drive. Shop → Browse, Buy. Most relevant first,
the rest behind a labelled **More**.

One panel needs one shape of data. That shape is below.

---

## 2. The seam

**Lane W owns everything on the left. Lane F owns everything on the right.**

```
  the place, the sim, the clock, the economy          the panel
  ──────────────────────────────────────────  │  ──────────────────────
  what is near the player                     │  what it looks like
  which verbs each thing offers               │  what order they read in
  whether a verb can be taken right now       │  how many before "More"
  why not, in one short line                  │  the press, the wait, the
  what happens when it is taken               │    sound, the animation
                                              │  the error and the retry
            useInteractionTargets()  ────────►│
            ◄────────  intent(targetId, actionId)
```

**Lane F never computes availability.** Not opening hours, not distance, not
money, not need thresholds. If the panel has to ask "is the bar shut", the
contract has failed: a panel that offers "Order a drink" at four in the
morning reads as broken, and lane F has no business knowing when a bar
shuts.

**Lane W never decides presentation.** Not label casing, not icons, not how
many fit on a 390px screen, not what goes behind More.

---

## 3. The data

Proposed in `packages/shared`, so the Colyseus room can fill the same shape
the local game fills today, exactly as `GameApi` already promises.

```ts
/** One thing the player is standing near. */
export interface InteractionTarget {
  readonly id: string;
  /** What it is, so the panel can pick an icon and a heading. */
  readonly kind: 'object' | 'character' | 'portal' | 'venue' | 'vehicle';
  /** Its own name: "The Counting Room", "Nel", "the front door". */
  readonly name: string;
  /** One short line under it, or null. "Number 14, Market Row". */
  readonly line: string | null;
  /** Metres. The panel sorts on it and says nothing else about it. */
  readonly distance: number;
  /** In arm's reach, or a few steps off. A step away is still offered. */
  readonly reach: 'now' | 'walk';
  /** Never offered first: the rug underfoot, the picture on the wall. */
  readonly incidental: boolean;
  readonly actions: readonly InteractionAction[];
}

export interface InteractionAction {
  readonly id: string;
  /** The verb as a player reads it: "Borrow a book", "Draw cash". */
  readonly label: string;
  /** Flavour, where there is any. Never an instruction. */
  readonly note: string | null;
  /**
   * How it ranks against the others on this target. Lane W decides; the
   * panel shows `primary` first and puts `extra` behind More.
   */
  readonly rank: 'primary' | 'secondary' | 'extra';
  /** Whether it can be taken right now, and if not, why. */
  readonly state: ActionState;
  /** Roughly how long it takes, in sim seconds, or null for one beat. */
  readonly seconds: number | null;
}

export type ActionState =
  | { readonly kind: 'ready' }
  /** Shown, dimmed, with the line. "Shuts at six. Opens at eight." */
  | { readonly kind: 'shut'; readonly line: string }
  /** Shown, dimmed. "You are 40 Coin short." Never a price on the wire. */
  | { readonly kind: 'cannot'; readonly line: string }
  /** The player is doing it now. The panel draws the ring, not a button. */
  | { readonly kind: 'running'; readonly progress: number };
```

Three rules inside that shape, and each exists because of something we have
already shipped and had to fix:

1. **An action that cannot be taken is still drawn, with its reason.**
   `docs/FEEL.md` §10 and the shut doors on the third-floor landing. A verb
   that vanishes when the shop shuts teaches a player nothing; a dimmed
   "Order a drink — shuts at four, opens at six" teaches them the world has
   hours.
2. **`line` is written by lane W, in the game's voice, twelve words or
   fewer.** Lane F does not compose sentences about the simulation.
3. **No price, no balance and no money ever travels on an intent.**
   `CLAUDE.md` and `docs/DIRECTIVE.md` §16. "You are 40 Coin short" is a
   line the server wrote after deciding; it is not a number the panel used
   to decide anything.

## 4. The two calls across the seam

```ts
/** Everything near the player, nearest first. Lane W fills it. */
export function useInteractionTargets(): readonly InteractionTarget[];

/** The one call the panel makes. Lane W does the rest. */
readonly act: (targetId: string, actionId: string) => void;
```

`act` is fire-and-intent, like `interact` already is: the panel shows the
press at once, the sim decides, and the answer comes back as a change in the
store — `state.kind` becomes `running`, or an `actionEvent` carries the
refusal. **The panel never predicts an outcome and never reports success on
its own animation** (directive §16).

## 5. What the panel does with it, which is lane F's half

- **Rank, then distance.** `primary` actions on targets in reach, then
  `secondary`, then everything else behind **More**. `incidental` targets
  are never first.
- **As many rows as the rung has room for**, then More. The panel is
  bottom-anchored like `WayOut`, on the same right-edge ladder.

  _Amended 8 December by lane F, after measuring rather than guessing._ The
  budget was written as three rows on a short screen and five above it.
  Three does not exist. At 844x390 the band between the pause button and
  the bottom of the screen is **272 pixels**, and the wheel (56), the ways
  out (100) and a three-row panel (188) want 344 of it. Nothing could be
  moved without pushing the wheel into the pause button.

  So the measured budget is:

  | Screen             | Rows on the face                            | The ladder                                                                               |
  | ------------------ | ------------------------------------------- | ---------------------------------------------------------------------------------------- |
  | 844x390, 780x360   | **1**, with More beside it on the same rung | unchanged: the panel is exactly as deep as the action button it stands in for            |
  | 1180x820, 1440x900 | **4**, with More under them                 | the panel takes the bottom 280, the wheel's button clears it at 330, the ways out at 380 |

  Nothing is lost on a phone: More is one tap and holds every other verb
  with every reason written on it. The numbers are in `actionPanel.ts`,
  `hud.module.css` and `wayOut.module.css`, each pointing at this table,
  and `tests/e2e/panel.spec.ts` measures the three boxes at every size.

- **Every state is drawn**: ready, shut, cannot, running, and the empty case
  — standing in the middle of a room with nothing near you says so in one
  line rather than showing a panel with nothing in it.
- **One gold per screen.** The single most relevant action is the gold
  button; everything else is the night panel. That rule is what the
  founder's note on the right-hand stack was about.
- **Touch targets 44px, text 14px, nothing depends on hover**, and the panel
  joins `hud-layout.spec.ts`'s safe-area and collision scans the day it
  lands.

## 6. Migration, in the order it should happen

Nothing is replaced on day one. Each step is green and shippable.

| #   | Step                                                                                                                           | Lane                                                |
| --- | ------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------- |
| 1   | Agree this document. Amend it where lane W knows better                                                                        | W + F                                               |
| 2   | `InteractionTarget` lands in `packages/shared` with a zod schema                                                               | W                                                   |
| 3   | The flat's objects and roommates are expressed as targets, from the data that already fills `nearby`, `within` and `greetable` | W                                                   |
| 4   | The panel is built behind a flag and proved against the flat alone                                                             | F — **done**, `?panel=1`, `tests/e2e/panel.spec.ts` |
| 5   | `ActionPrompt` and the greet button become the panel                                                                           | F                                                   |
| 6   | Portals join as targets; `WayOut` keeps its own shape as the _navigation_ rung and stops carrying verbs                        | F                                                   |
| 7   | Counters and the lift join as targets; `CounterPrompt` and `LiftPanel` become panel content                                    | W + F                                               |
| 8   | `places.json`'s verbs arrive with their places, hours included                                                                 | W                                                   |

Step 6 is the one worth arguing about and it is deliberate: **where you can
go is not the same question as what you can do here.** The founder circled
that corner because the two were mixed. The panel answers "what can I do
with this"; `WayOut` answers "where am I and where can I go". They stay two
controls on two rungs.

## 7. Places that are only listed

`places.json` has 28 places; seven of them are Market Row's and the rest
belong to districts that are not built. `docs/world/WORLD-DIRECTIVE.md`
already settles the treatment and this contract does not re-decide it:
`status: 'listed'` is named, carries its line, and is **never offered as
somewhere to go**. In panel terms a listed place produces **no target at
all** — it is a name on the map, not a door with a dimmed verb on it. A
dimmed verb promises a door exists.

## 8. What lane F is asking lane W to confirm

1. The shape in §3, or a counter-proposal from whoever owns `interact.ts`.
2. That **availability, hours and affordability are computed on your side**,
   and arrive as `state` with a written line.
3. That `act(targetId, actionId)` is enough, and no intent needs more.
4. The order of §6, and who takes step 3 and when.
5. Whether `kind: 'vehicle'` should be in the first version or wait for a
   vehicle a player can get into.

## 9. The five answers, 8 December

Decided by the coordinator. Reasons given, so a lane that disagrees argues
with the reason rather than re-opening the question.

**1. The shape in §3 stands.**

**2. Yes — availability, hours and affordability are computed on lane W's
side and arrive as `state` with a written line.** Same rule as the vehicle
contract and for the same reason: `CLAUDE.md` §8, the client sends intents
and never results. A shut shop that the screen decides is shut is a shop
the screen can decide is open.

**3. `act(targetId, actionId)` is enough.** Anything that needs a third
argument is really two actions wearing one name — "sit" and "sit on _that_
chair" are the same verb with a different target, and the target is already
in the call. If a case turns up that genuinely cannot be said this way,
bring the case, not a wider signature.

**4. The order of §6 stands, and step 3 is lane W's, next.** It is the step
everything else waits on: until the flat's objects and roommates are
expressed as targets there is nothing for the panel to show, so lane F is
blocked on it and has been for a day. Step 6 is correct as written and I
want it kept: **where you can go is not what you can do here.** The founder
circled that corner precisely because the two were mixed, and splitting
them back together to save a control would re-make his complaint.

**5. `kind: 'vehicle'` waits.** Not in the first version. A player can now
_own_ a vehicle but cannot yet get into one, and a verb that appears on a
thing it cannot act on is the fake button the founder has banned twice. It
joins the day lane W can place an owned vehicle at the kerb — which lane F
is already holding one commit for, and is correctly refusing to ship until
the kerb is real.
