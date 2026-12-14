# The scene primitive: a design

> **Status: design only, 8 December. Nothing in this document is built.**
> No source file was written or changed for it. It opens no gate, moves
> nothing in `docs/TODO.md`, and commits the project to nothing.
>
> It exists because `docs/LIFE-EVENTS.md` §7.2 names one piece of work that
> can be done without growing a gate: _design the scene primitive first,
> because it is the one thing all six areas share and the one thing that
> cannot be retrofitted cheaply._ This is that design, written so a
> developer could build from it and so the founder can decide whether it is
> worth a gate — with the size of the work stated plainly in §10 rather
> than implied to be cheap.

---

## 0. Two corrections to `docs/LIFE-EVENTS.md` before anything else

A design document that starts from a wrong premise designs the wrong thing.
Two of that document's statements no longer hold, and both change what has
to be built.

**0.1 The Spell framework already exists, and it is most of §4.2, §4.3 and
§4.4.** `LIFE-EVENTS.md` was written against the tree as it stood and says
health is not modelled, absence cannot be expressed, and a quest cannot run
in stages. Since then — commits `7079dbd`, `f235a23`, `f9217ca`, recorded in
`docs/DECISIONS.md` under _2026-12-07 — Life beyond the flat is one system:
a Spell_ — `packages/content/src/life/` and `packages/sim/src/life/` landed.
A **Spell** is a stretch of life that takes a raccoon out of the ordinary:
a stack of stages, each running a number of sim days, each bending the needs
(`needRate`, `needGain`), each declaring `awayFromFlat`, handing on to
another stage or to an ending, with `care` from roommates deciding which.
`burdenOf` in `packages/sim/src/life/burden.ts` already turns days away into
a rent share and a count of chores nobody did. Illness and a night out are
drawn end to end; the neighbour row, the Watchhouse, a stretch away and the
Night Class are written as data with `drawn: false`.

So the scene primitive must **not** be a second framework for arcs over
days. That work is done. What a Spell has no vocabulary for is the thing the
founder's sentence is actually about: **the minute and a half you watch.**
A stage is a stretch of weather, not a sequence of moments. It has no place
you walk to, no cast standing in it, no clip that plays, no order of events.

**That is the gap, and it is narrower and sharper than `LIFE-EVENTS.md`
thought.** A scene is the _inside_ of a stage. The design below is built on
the Spell, not beside it. (§3 states the division as a rule.)

**0.2 There are seven events, not twenty-five.**
`packages/content/src/events.ts` holds `HOUSE_EVENTS` with six definitions —
`landlord-knock`, `leftovers-gone`, `bins-full`, `parcel-arrives`,
`upstairs-drilling`, `sofa-coins` — plus `FLAT_ARGUMENT`, which is held out
of the rotation on purpose because an argument is a consequence and never
random. Nineteen choices across the seven. The figure of twenty-five in
`LIFE-EVENTS.md` §2 is wrong on every reading I can find, and §9 of this
document costs the upgrade against the real seven.

Neither correction weakens that document's finding. The card machine is
still a card machine; `HouseEventDef` is still a title, a line, choices and
number deltas, with no place, no cast, no duration and no beats.

---

## 1. What a scene is, in one paragraph

A **scene** is a short, watched sequence that happens in a named place, with
a named cast, in an order, on the sim clock. It is declared as data, run by a
pure function in `packages/sim`, and decided by the server. It does not own
consequences: a scene emits an outcome id, and the Spell or the director it
belongs to turns that into coins, needs and bonds through machinery that
already exists. Its whole job is to be the thing the founder asked for —
_"characters should physically visit the relevant locations, interact with
other characters and experience visible consequences"_ — and to make the
alternative impossible to write by accident.

The test it has to pass: **an arrest written against this primitive cannot
come out as a card with three buttons**, because a scene that declares no
place, no cast and no beats fails its own schema.

---

## 2. The data shape

Three files of types. `SceneDef` and its parts are content; `SceneRun` and
its parts are simulation state; `SceneOrder` is what the runner emits.

### 2.1 Identity, place and cast

```ts
/** packages/content/src/scenes/types.ts */

/** A scene's own id. Kebab-case, unique across the content. */
export type SceneId = string;

/**
 * A place, as the world graph names it: `world.city.district.block...`.
 * Kept as a string in content because `packages/content` must not depend
 * on `packages/world`; the runner is handed a lookup instead (§4.2).
 */
export type PlaceKey = string;

/**
 * One member of the cast, by role rather than by name.
 *
 * A scene says "the officer" and "the subject"; who those actually are is
 * bound when the scene starts (§2.5). That is what lets one arrest scene
 * run for whichever roommate earned it, and what stops a scene hard-coding
 * a character id it has no business knowing.
 */
export interface SceneRoleDef {
  /** `subject`, `officer-a`, `neighbour`, `keeper`. Local to the scene. */
  readonly id: string;
  /** Two or three words, for the subtitle strip: "The caretaker". */
  readonly name: string;
  /**
   * Where this role comes from.
   *
   * - `player`   the raccoon the player drives.
   * - `resident` somebody who lives in the flat, bound at start.
   * - `cast`     a `CharacterId` from `packages/content/src/characters.ts`.
   * - `summoned` a `cast` member who is not here yet and has to arrive
   *              from `from` on their own feet (§8).
   */
  readonly source: 'player' | 'resident' | 'cast' | 'summoned';
  /** Required for `cast` and `summoned`: which character. */
  readonly characterId?: string;
  /** Required for `summoned`: the place they set out from. */
  readonly from?: PlaceKey;
  /**
   * False when the scene can still run without them: a second officer who
   * is busy, a roommate who is at work. A required role that cannot be
   * bound refuses the whole scene (§5.1), which is deliberate — a scene
   * with a hole in its cast is worse than a scene that did not happen.
   */
  readonly required: boolean;
}
```

### 2.2 A beat

A beat is one moment. It has an id, a thing it does, and a bound on how long
it may take. The bound is not optional, and §5.3 is the reason.

```ts
/** What a beat asks the world to do. One shape per verb, discriminated. */
export type BeatBody =
  /** Somebody walks to a spot in the scene's place and stands there. */
  | {
      readonly do: 'walk';
      readonly who: string;
      /** In the scene place's own local metres, like every other anchor. */
      readonly to: { readonly x: number; readonly z: number };
      /** Degrees from +Z, the convention `InteractionPoint` uses. */
      readonly facing?: number;
      /**
       * True when the scene may drive them there itself. False for the
       * player's own raccoon: see §6.1, the one rule about the controls.
       */
      readonly drive: boolean;
    }
  /** Somebody arrives through a portal, as a crossing, not a pop-in. */
  | {
      readonly do: 'arrive';
      readonly who: string;
      /** The place they come in from; `arriveThrough` picks the spot. */
      readonly through: PlaceKey;
    }
  /** Somebody leaves, and the scene says whether they are gone for good. */
  | {
      readonly do: 'exit';
      readonly who: string;
      readonly through: PlaceKey;
      /**
       * True when this is the beat that takes a character away: it opens
       * an absence (§7) rather than just moving somebody off screen.
       * This is the beat that gives an arrest its weight.
       */
      readonly takesAway: boolean;
    }
  /** Nothing happens, on purpose, for a measured length of time. */
  | {
      readonly do: 'wait';
      readonly minutes: number;
      /** Optional subtitle while it runs: "Nobody is saying anything." */
      readonly line?: string;
    }
  /** A clip plays on somebody. The id is an `AnimHint` or a scene clip. */
  | {
      readonly do: 'clip';
      readonly who: string;
      readonly clip: string;
      /** True to hold the last frame until the next beat moves them. */
      readonly hold: boolean;
    }
  /** Somebody says a line. Twelve words or fewer; §6.3 on why not free text. */
  | {
      readonly do: 'say';
      readonly who: string;
      /** The line itself, from the scene's own copy table. */
      readonly line: string;
      /** Which mark goes over the head, if any. `EmoteMark`. */
      readonly mark?: string;
    }
  /** The player is offered a choice, and the scene waits for it. */
  | {
      readonly do: 'choose';
      /** Whose choice it is. Normally the player; a role id all the same. */
      readonly who: string;
      /** The question, twelve words or fewer. */
      readonly prompt: string;
      readonly options: readonly [SceneOptionDef, SceneOptionDef, ...SceneOptionDef[]];
    }
  /** Write a flag the rest of the scene can branch on. No effects. */
  | { readonly do: 'set'; readonly flag: string; readonly value: boolean };

export interface SceneOptionDef {
  readonly id: string;
  /** What the button says. Twelve words or fewer. */
  readonly label: string;
  /** Odds it goes the player's way, 0 to 1. Omitted means certain. */
  readonly chance?: number;
  /** Where it goes. A beat id, or an outcome id to finish on. */
  readonly then: string;
  /** Where a failed `chance` goes instead. Required when `chance` is set. */
  readonly otherwise?: string;
}

export interface SceneBeatDef {
  readonly id: string;
  readonly body: BeatBody;
  /**
   * The beat after this one. Omitted means the next in the list; an
   * outcome id finishes the scene. A `choose` beat ignores it.
   */
  readonly then?: string;
  /**
   * The longest this beat may take, in sim minutes. **Not optional.**
   * A beat that has not completed by then takes `onStall`, or the
   * scene's own `stalledOutcome` if it has none. §5.3.
   */
  readonly maxMinutes: number;
  readonly onStall?: string;
  /** Only run this beat when every flag here holds. */
  readonly when?: Readonly<Record<string, boolean>>;
}
```

### 2.3 Outcomes

A scene does not carry coins, needs or bonds. It finishes on an **outcome
id**, and the thing that started it decides what that means (§3.2). This is
the single most load-bearing decision in the design and §3 argues it.

```ts
export interface SceneOutcomeDef {
  readonly id: string;
  /** Two or three words. It heads the card that closes the scene. */
  readonly name: string;
  /** How it reads. Twelve words or fewer. */
  readonly line: string;
  /**
   * The stage or ending this hands on to, when the scene belongs to a
   * Spell: an id in that `SpellDef`. Omitted for a standalone scene.
   */
  readonly handOn?: string;
  /**
   * Effects, for a standalone scene only — the same `EventEffects` the
   * card machine already uses, so a scene can replace an event without
   * a second idea of what a consequence is.
   */
  readonly effects?: EventEffects;
}
```

### 2.4 The scene itself

```ts
export interface SceneDef {
  readonly id: SceneId;
  /** Two or three words. The founder reads this in a list. */
  readonly name: string;
  /** The pitch, twelve words or fewer. */
  readonly line: string;
  /** Laid in but not drawn, exactly as `SpellDef.drawn` already means. */
  readonly drawn: boolean;
  /** Who owns the gap while `drawn` is false. */
  readonly owedBy?: string;

  /** **Where it happens.** Not optional. There is no placeless scene. */
  readonly place: PlaceKey;
  /** **Who is in it.** At least one role. There is no empty scene. */
  readonly cast: readonly [SceneRoleDef, ...SceneRoleDef[]];
  /** **What happens, in order.** At least one beat. */
  readonly beats: readonly [SceneBeatDef, ...SceneBeatDef[]];
  readonly outcomes: readonly [SceneOutcomeDef, ...SceneOutcomeDef[]];

  /** Where a stalled beat with no `onStall` of its own lands. */
  readonly stalledOutcome: string;
  /**
   * Where the scene lands when nobody watched it at all (§5.4).
   * Required, because "it did not happen" is never an answer.
   */
  readonly unwatchedOutcome: string;
  /**
   * The longest the whole scene may run, in sim minutes. A guard over the
   * sum of the beats, so a branch nobody traced cannot run for a day.
   */
  readonly maxMinutes: number;
}
```

The three required fields `place`, `cast` and `beats`, with their
non-empty tuple types, are the **whole of the enforcement**. An arrest
written as "The police are here" with three buttons does not compile.

### 2.5 The running scene

```ts
/** packages/sim/src/scenes/types.ts */

/** An actor in the world, as the runner needs to know them. */
export type ActorRef =
  | { readonly kind: 'player'; readonly sessionId: string }
  | { readonly kind: 'resident'; readonly characterId: string }
  | { readonly kind: 'visitor'; readonly visitorId: string };

/** A scene actually happening. Plain data, safe to persist, no functions. */
export interface SceneRun {
  /** Unique per run: `<sceneId>#<startedDay>.<minuteOfDay>`. */
  readonly runId: string;
  readonly defId: SceneId;
  /** Role id to the actor bound to it. Settled once, at start. */
  readonly cast: Readonly<Record<string, ActorRef>>;
  readonly beatId: string;
  /** When the current beat began, on the sim clock. */
  readonly beatStarted: SimClock;
  readonly startedAt: SimClock;
  /** Flags written by `set` beats and by resolved choices. */
  readonly flags: Readonly<Record<string, boolean>>;
  /** The RNG, carried like every other seeded state in the sim. */
  readonly rng: RngState;
  /** The choice this run is waiting on, or null. */
  readonly awaiting: { readonly beatId: string; readonly who: string } | null;
  /** Visitors this run summoned, so they can be cleaned up (§8). */
  readonly visitors: readonly VisitorState[];
  /** The outcome id, once it has one. Null while it runs. */
  readonly outcome: string | null;
}
```

### 2.6 Orders: what a beat actually emits

This is the second load-bearing decision. **A beat does not animate
anything.** It emits an **order** — a declarative statement of where an
actor should be and what they should be doing by a given sim minute — and
the mover, the agent system and the renderer carry it out with the easing
and the blending they already do. `packages/sim/src/core/movement.ts` and
`routeBetween` do the walking; `MoverState.facing` takes the radians;
`restAnchorsFor` puts a raccoon on a chair rather than in front of one.

```ts
export type SceneOrder =
  /** Be at this spot, facing this way, by `byMinute`. */
  | {
      readonly kind: 'goto';
      readonly actor: ActorRef;
      readonly x: number;
      readonly z: number;
      readonly facing: number;
      readonly byMinute: number;
      /** False: ask, do not drive. The player's own raccoon. §6.1. */
      readonly drive: boolean;
    }
  /** Play this on them; `hold` keeps the last frame. */
  | {
      readonly kind: 'clip';
      readonly actor: ActorRef;
      readonly clip: string;
      readonly hold: boolean;
    }
  /** This actor is under the scene's control: their agent stands down. */
  | { readonly kind: 'lock'; readonly actor: ActorRef }
  | { readonly kind: 'release'; readonly actor: ActorRef }
  /** Set this character's absence running (§7). */
  | { readonly kind: 'away'; readonly actor: ActorRef; readonly placeKey: PlaceKey }
  /** Summon this visitor from this place (§8). */
  | {
      readonly kind: 'summon';
      readonly visitorId: string;
      readonly from: PlaceKey;
      readonly characterId: string;
    };

/** What the client is told, so it can draw and sound the beat. */
export type SceneCue =
  | {
      readonly kind: 'line';
      readonly who: string;
      readonly line: string;
      readonly mark: string | null;
    }
  | { readonly kind: 'wait'; readonly line: string | null; readonly minutes: number }
  | {
      readonly kind: 'choose';
      readonly beatId: string;
      readonly prompt: string;
      readonly options: readonly { readonly id: string; readonly label: string }[];
    }
  | { readonly kind: 'outcome'; readonly name: string; readonly line: string };

export interface SceneStep {
  readonly run: SceneRun;
  /** Orders to carry out. Empty when nothing changed this tick. */
  readonly orders: readonly SceneOrder[];
  /** Cues for the client. Empty when nothing changed this tick. */
  readonly cues: readonly SceneCue[];
  /** The outcome, when this step finished the scene. */
  readonly finished: SceneOutcomeDef | null;
}
```

### 2.7 The one function that matters

```ts
/** Everything the runner is allowed to know about the world. §4.2. */
export interface SceneWorld {
  readonly now: SimClock;
  /** Where an actor is, in the scene place's local metres, or null. */
  readonly positionOf: (actor: ActorRef) => { readonly x: number; readonly z: number } | null;
  /** The landing for a crossing from `from` into the scene's place. */
  readonly landingFrom: (
    from: PlaceKey,
  ) => { readonly x: number; readonly z: number; readonly facing: number } | null;
  /** Walking minutes between two places, for an honest `wait` (§8.3). */
  readonly minutesBetween: (from: PlaceKey, to: PlaceKey) => number;
  /** True when this actor is in the scene's place and able to act. */
  readonly isPresent: (actor: ActorRef) => boolean;
}

/** Move a scene on to where the clock says it should be. */
export function stepScene(def: SceneDef, run: SceneRun, world: SceneWorld): SceneStep;

/** Bind the cast and open the first beat, or refuse and say why. */
export function beginScene(
  def: SceneDef,
  binding: Readonly<Record<string, ActorRef>>,
  at: SimClock,
  rng: RngState,
): SceneResult<SceneRun>;

/** Answer a `choose` beat. The option is named; nothing else travels. */
export function chooseInScene(
  def: SceneDef,
  run: SceneRun,
  beatId: string,
  optionId: string,
  by: ActorRef,
  at: SimClock,
): SceneResult<SceneStep>;

/** Land a scene nobody watched, without running its beats. §5.4. */
export function resolveUnwatched(def: SceneDef, run: SceneRun): SceneOutcomeDef;
```

`SceneResult<T>` is the same `{ ok: true, value } | { ok: false, reason }`
shape `packages/sim/src/life/spell.ts` already uses, with its own refusal
ids: `not-drawn`, `busy`, `no-cast`, `wrong-beat`, `not-yours`,
`finished`, `unknown`.

---

## 3. The division of labour: a scene is the inside of a stage

### 3.1 The rule

> **A Spell owns the arc. A scene owns the minute. A scene never owns a
> consequence.**

- Days, absence, burden, care, endings, coins, needs, bonds: the Spell,
  through `advanceSpell`, `actOnSpell`, `burdenOf`, `outcomeOf`, `splitBill`.
- Place, cast, order, what you watch: the scene.
- The join: `SpellStageDef` gains one optional field,
  `readonly sceneId?: SceneId`, and `SceneOutcomeDef.handOn` names the
  stage or ending the scene hands back to. A stage with no `sceneId` behaves
  exactly as it does today, so nothing already built changes behaviour.

### 3.2 Why a scene must not carry its own effects

Because two places that can move a balance is how a balance stops adding up.
`docs/DECISIONS.md` already records the cost of that lesson for the Jar. The
Spell's endings are the one place a Spell's consequences live; the
director's `resolveChoice` is the one place an event's do. A scene that
could also award coins would be a third, and the first time a scene inside a
Spell stage paid out _and_ its ending paid out, somebody would get paid
twice for being arrested.

`SceneOutcomeDef.effects` exists for the standalone case only — a scene that
replaces a `HouseEventDef` — and it is the exact `EventEffects` type the
director already resolves, applied by the director and not by the scene
runner.

### 3.3 Two ways a scene starts

1. **Inside a Spell stage.** `advanceSpell` turns into a stage that carries
   a `sceneId`; the caller calls `beginScene`. The stage waits on the scene;
   the scene hands back an outcome; the outcome's `handOn` picks the next
   stage or the ending. This is the arrest, the night out, the row on the
   landing.
2. **From the director.** `rollEvent` picks a `SceneDef` instead of a
   `HouseEventDef`. One new field on the director's candidate list, one new
   branch in `DirectorStep.fired`. This is the landlord at the door.

Nothing else may start a scene. In particular a _client_ may not.

---

## 4. Where it lives

### 4.1 Packages

| What                                                     | Where                                | Why                                                                                                                  |
| -------------------------------------------------------- | ------------------------------------ | -------------------------------------------------------------------------------------------------------------------- |
| `SceneDef` and its parts, the scene data, the copy       | `packages/content/src/scenes/`       | Content, beside `packages/content/src/life/`. Tuning numbers live in content, never in system code (`CLAUDE.md` §8). |
| `stepScene`, `beginScene`, `chooseInScene`, `SceneRun`   | `packages/sim/src/scenes/`           | Game rules live in `packages/sim` and never import from `apps/`.                                                     |
| Scene intents and the scene cue on the wire              | `packages/shared/src/protocol.ts`    | The wire contract already lives there and must not depend on content data.                                           |
| The scene runner's host: ticking it, applying its orders | `apps/server/src/rooms/HouseRoom.ts` | The server decides everything (§6).                                                                                  |
| Drawing cues, the subtitle strip, the choice sheet       | `apps/client/src/screens/scene/`     | Beside `apps/client/src/screens/life/`, which is the same shape of screen.                                           |

### 4.2 The import rule, and the one real constraint

`packages/world` imports `@roomate/sim`. So **`packages/sim` cannot import
`packages/world`**, and a scene runner in `packages/sim` therefore cannot
read the world graph, cannot call `arriveThrough`, and cannot measure a
distance across the city.

This is already a solved problem in this codebase and the solution should be
copied rather than reinvented: `packages/sim/src/travel/arrival.ts` takes a
`PlaceFacts` of three functions — `offsetOf`, `arrivalOf`, `isDrawable` —
and is pure and graph-free as a result. `SceneWorld` in §2.7 is the same
trick: five functions the host fills in from `packages/world`, so the runner
stays a pure function of its arguments and is testable with a toy world of
object literals, exactly as `arrival.test.ts` already is.

### 4.3 Purity

- No `Math.random`. Chance lives on `SceneOptionDef.chance` and is rolled
  through `chance()` from `packages/sim/src/core/rng.ts`, with the state
  carried on `SceneRun.rng` and handed back, the same as
  `DirectorState.rng`.
- No `Date.now`, no `setTimeout`, no `requestAnimationFrame`. A beat's
  length is sim minutes, and `stepScene` works out how many have passed
  from `hoursBetween(run.beatStarted, world.now)` — the same call
  `advanceSpell` and `hoursLeft` already make.
- No three.js, no DOM, no zustand. The runner returns orders and cues; it
  never touches a mesh or a store.
- `stepScene` never mutates. It returns the next `SceneRun`, like every
  other step function in this simulation.
- A beat that should have ended three times over while a tab was shut ends
  three times over, because each advance moves `beatStarted` on by that
  beat's own length rather than snapping it to now. `advanceSpell` already
  works this way and its comment says why.

---

## 5. Timing, stalling and the scene nobody watched

### 5.1 Starting

`beginScene` binds every role before the first beat runs. A `required` role
that cannot be bound refuses the scene with `no-cast`, and the caller —
director or Spell — treats that exactly as it treats an ineligible event:
nothing happens, nothing is logged for the player, the cooldown is not
burned. A scene with a hole in its cast is worse than a scene that did not
happen, because the player watches somebody talk to nobody.

Binding rules:

- `player` binds to the session the scene is about.
- `resident` binds to a roommate who is present and **not absent** (§7).
- `cast` binds to a `CharacterId`; if they are already in the place, they
  are used where they stand.
- `summoned` binds to a new `VisitorState` with a deterministic id,
  `scene:<runId>:<roleId>`, and emits a `summon` order (§8).

### 5.2 Advancing

One beat at a time, and one beat only. `stepScene` asks: is this beat's work
done? A `walk` beat is done when `positionOf` puts the actor inside
`SCENES.arriveWithinMetres` of its target. A `wait` beat is done when its
minutes have passed. A `say` or `clip` beat is done when its `maxMinutes`
have passed or its clip's length has, whichever the host reports. A `choose`
beat is done when `chooseInScene` has been called. Then the run moves to
`then`, or to the next beat in the list, or finishes on an outcome.

Two or more scenes never run at once in one flat. The Spell framework
already refuses a second Spell while one runs (`beginSpell` returns `busy`),
and the same rule holds here for the same reason: _trouble in ROOMATE
queues, it does not stack._

### 5.3 Stalling: the property that makes this safe

**Every beat has a `maxMinutes` and there is no way to write one without.**
This is the single rule that stops a scene from being a trap, and it answers
every awkward case at once:

- The player is asked to walk to the door and wanders off to the kitchen
  instead → the `walk` beat times out → `onStall`.
- A summoned officer cannot reach the flat because the lift is somewhere odd
  → the `arrive` beat times out → `onStall`.
- A roommate bound to a role is pulled into a night's sleep block that the
  agent system will not interrupt → times out → `onStall`.
- The player simply puts the phone down for ten minutes mid-scene → beats
  time out in order, the scene reaches `stalledOutcome`, and the household
  is told what happened while they were not looking.

A stalled scene is never an error and never a freeze. It is a shorter,
sadder version of the same story, which is also the funnier one: the
officers gave up and left a note.

### 5.4 Nobody watched it at all

A scene can only be watched by somebody who is in the place and has the game
open. The rule:

> **A scene's outcome never depends on being watched.**

If the room empties, or the only player in it never loads the place, the host
calls `resolveUnwatched(def, run)`, which skips the beats entirely and
returns `def.unwatchedOutcome`. That outcome hands on exactly as a watched
one does: the Spell still advances, the absence still opens, the burden still
lands, the coins still move. What is lost is only the watching.

`unwatchedOutcome` is a required field for this reason. A scene author has to
decide, in writing, what happens when nobody is there — and a scene whose
unwatched outcome is identical to its best watched outcome is a scene that
did not need to be a scene, which is a useful thing for a review to be able
to see.

---

## 6. The server is the authority

### 6.1 The one rule about the controls

> **A scene never takes the controls off the player.**

A `walk` beat whose `who` is the player carries `drive: false`, and the
schema should refuse `drive: true` on a `player` role. What the player gets
is a marker on the floor, the subtitle strip telling them where to be, and a
beat that times out kindly if they do not go. Everybody else in the cast —
roommates, cast members, visitors — the scene drives, by taking a `lock`
order that stands their agent down and then feeding `goto` orders through
the mover they already use.

This is a tone decision as much as a technical one. ROOMATE is a game about
annoying flatmates; a cutscene that peels your raccoon out of your hands and
walks it to the door is a different game. And the moment the player can be
puppeted is the moment a prediction mismatch becomes a visible teleport.

### 6.2 What travels, each way

**Client to server.** Two intents, both of which name things and carry no
numbers, following `docs/VEHICLE-CONTRACT.md` §4 and the money rule already
written into `protocol.ts`:

```ts
export const sceneChooseIntentSchema = z.object({
  runId: z.string().min(1).max(80),
  beatId: z.string().min(1).max(48),
  optionId: z.string().min(1).max(48),
});

/** The player acknowledges a beat they were asked to act on. No result. */
export const sceneReadyIntentSchema = z.object({
  runId: z.string().min(1).max(80),
  beatId: z.string().min(1).max(48),
});
```

Added to `CLIENT_MESSAGE` and `clientMessageSchemas`, which the protocol's
own comment already names as the extension point. No scene state, no
position, no outcome, no amount. A hand-written client can choose a
different option; it cannot choose a different consequence.

**Server to client.** One new member of `simEventSchema`, whose comment
already says new members are how this union grows:

```ts
z.object({
  kind: z.literal('scene'),
  runId: z.string(),
  defId: z.string(),
  beatId: z.string(),
  cue: sceneCueSchema, // the discriminated union from §2.6
  cast: z.record(z.string(), z.string()), // role id -> actor id, for labels
});
```

The client renders the cue, draws the subtitle, offers the buttons, plays the
sound, and nothing else. It holds no copy of `SceneDef` beyond what is needed
to draw — and because the cue carries its own prompt, label and line, it does
not need the definition at all. An older client that does not know
`kind: 'scene'` drops the event rather than breaking, which is the property
that union was built for.

### 6.3 Why the lines are on the beat and not on the wire as free text

They are not free text. `SceneBeatDef.say.line` is authored content in
`packages/content`, checked by the same tests that already fail the build on
a line over twelve words, a currency symbol or a pictograph
(`packages/content/src/life/life.test.ts` does this today). No player ever
types a word into a scene, for the reasons `docs/FEEL.md` §12 gives about the
phrasebook.

### 6.4 The honest note about today

`docs/DECISIONS.md` already records, for the Spell, that there is no server
path yet: the purse, the Spell and the bonds live in `localStorage` and the
browser applies the deltas. A scene built today would sit in the same shell
and inherit the same gap. The design above is what it must be when the
multiplayer seam reaches it, and it is shaped so that moving behind the seam
changes the host and not the runner — the runner is already pure, already
takes its world as functions, and already returns orders rather than
performing them. That is the whole reason to shape it this way now. It
should be written down the same way the Spell's was: **satisfied in shape,
owed in substance.**

---

## 7. Absence: the half that gives an arrest its weight

### 7.1 What already exists

More than `LIFE-EVENTS.md` §4.3 credits. `SpellStageDef.awayFromFlat` is the
flag; `isAway(def, spell)` reads it; `burdenOf(def, days)` turns the days
into `rentShareMinor` (`ECONOMY.rentAmount / rentEveryDays / 3`, about 57 a
day) and `chores` nobody did, with a line to show for it;
`SpellBurdenDef.choresPerDay` is authored per chapter; `splitBill` handles
the bill the absent raccoon cannot pay and takes bond off the flat for
covering it. That is the arithmetic of absence, and it is done.

### 7.2 What is missing, exactly

Absence is modelled as a **property of a Spell stage**. Nothing else in the
game asks the question. So today an absent roommate is still:

- in the agent set, so they are still walking round the flat doing chores
  while the screen says they are at the Mend;
- in `interactionTargets`, so you can greet somebody who is in custody;
- reservable in `packages/sim/src/ai/reservations.ts`, so they can hold a
  seat on a sofa they are nowhere near;
- a candidate for `beginScene`'s `resident` binding, so a scene can cast
  somebody who is not there.

The gap is not the arithmetic. It is that **one fact is stored in one
subsystem and every other subsystem needs it.**

### 7.3 The design: one register, read by everybody

A small, dull, central thing rather than a clever one:

```ts
/** packages/sim/src/life/absence.ts */

export interface Absence {
  /** The character or session who is not here. */
  readonly who: SpellWho;
  /** Where they are. A `PlaceKey`, so the roommate card can name it. */
  readonly placeKey: PlaceKey;
  /** Why, as the others are told it. Twelve words or fewer. */
  readonly line: string;
  readonly sinceDay: number;
  /**
   * The day they are expected back, as the flat understands it. An
   * estimate, and allowed to be wrong: "back Thursday, probably" is
   * better copy and a better game than a countdown that is never wrong.
   */
  readonly backByDay: number;
  /** The Spell that opened it, so closing it is one lookup. */
  readonly spellDefId: string;
}

export interface AbsenceRegister {
  readonly away: readonly Absence[];
}

export function isAwayNow(reg: AbsenceRegister, who: SpellWho): boolean;
export function absenceOf(reg: AbsenceRegister, who: SpellWho): Absence | undefined;
export function openAbsence(reg: AbsenceRegister, a: Absence): AbsenceRegister;
export function closeAbsence(reg: AbsenceRegister, who: SpellWho): AbsenceRegister;
```

The register is derived from the running Spells on every step, never edited
by hand — one function, `absencesFrom(spells, defs)`, so the two can never
disagree. A scene's `exit` beat with `takesAway: true` emits an `away` order
and the host opens the absence; the Spell's stage turning to one with
`awayFromFlat: false` closes it.

Then four call sites read it, and that is the entire change:

1. `stepAgents` skips a resident who `isAwayNow`. They do not walk, do not
   decide, do not do chores, and do not hold reservations — `releaseAll` on
   the step that opens the absence.
2. `interactionTargets` omits them, and the roommate panel shows their card
   greyed with the absence's own line: _"At the Mend. Back Thursday."_
   Honest, in the game's own words, never "unavailable".
3. `beginScene` will not bind an absent resident to a role.
4. The day's recap and the chore board show the burden: _"Nobody did the
   bins. That was his."_

### 7.4 What the flat's chores and rent do while they are gone

This is already decided by the data and worth stating so nobody re-decides
it. `burdenOf` says: their rent share still has to be found, and
`choresPerDay` chores of theirs go undone per day away. The design question
the register raises is only **where that lands visibly**, and the answer
should be the two places the player already looks:

- **Cleanliness.** The chores nobody did are real mess. `HouseholdState.cleanliness`
  drifts down and the flat looks it — there is an unstaged `packages/content/src/apartment/mess.ts`
  in the tree right now from another lane, which is where that belongs.
- **The rent jar.** The share does not arrive. The others cover it or the
  rent is short, through the machinery the Jar already has.

Both are consequences the household works around **together**, which is the
tone note from `LIFE-EVENTS.md` §6 expressed as a rule rather than a mood:
an arrest is embarrassing, expensive, and it leaves the washing up to
somebody else.

---

## 8. Summoning an NPC on cue

The founder's example, as a mechanism: _two officers leave the station, walk
to Number 14, and leave with somebody._

### 8.1 Why not the crowd system

`packages/sim/src/ai/crowd/` is deliberately the wrong shape for this, and it
is worth being precise about why rather than bending it. A crowd citizen's
position is _a pure function of the citizen and the clock_ — `poseInSpan` over
a ring of `RoutineSpan`s built once by `buildDayPlan`. That is what makes the
far tier free and what makes 600 citizens cost nothing. A summoned officer is
the exact opposite: their path depends on something that happened, their
arrival time matters, and they carry an errand. Pushing that into the routine
model means either giving every citizen a mutable override field, or rebuilding
a day plan at runtime. Both spoil the thing the crowd is good at.

### 8.2 A visitor

A small, stateful mover, held on the `SceneRun` that summoned it and nowhere
else:

```ts
export interface VisitorState {
  /** Deterministic: `scene:<runId>:<roleId>`. */
  readonly id: string;
  /** A `CharacterId`, so the look comes from `characters.ts` and nothing new. */
  readonly characterId: string;
  readonly from: PlaceKey;
  readonly to: PlaceKey;
  /** Set out at this sim clock. */
  readonly leftAt: SimClock;
  /** Sim minutes the walk takes, from `minutesBetween`. */
  readonly minutes: number;
  /** `travelling` | `present` | `leaving` | `gone`. */
  readonly phase: 'travelling' | 'present' | 'leaving' | 'gone';
  /** Who they are leaving with, for the `exit` beat. Null until then. */
  readonly escorting: ActorRef | null;
}
```

Three facts make this cheap:

- **While travelling, a visitor is not drawn.** They are a departure clock
  and a duration. There is nothing to simulate and nothing to render until
  they are in the place the player is standing in. The arrival is the moment
  they exist, through `arriveThrough` like every other crossing, so they come
  in at the door rather than appearing in the middle of the room.
- **Once present, they are drawn by the near-tier crowd path**, instanced
  with everybody else, with `KEEPER_INDEX`-style handling for an index nobody
  else uses. No new renderer.
- **Their look is an existing `CharacterId`.** `caretaker` would carry a
  placeholder officer today; the invented civic cast from
  `docs/prompts/civic-cast-brief.md` replaces the id when it is modelled. The
  scene does not change.

### 8.3 Honest travel time

`SceneWorld.minutesBetween(from, to)` is measured across the world graph by
the host, which already knows how to do this —
`packages/sim/src/travel/journey.ts` and `destinations.ts` cost travel for the
player. So the `wait` beat between the summon and the arrival is the real
walk, and the scene can say _"They are about eleven minutes away"_ and be
telling the truth. A magic number here would be the first lie in the system
and the first thing a player would catch.

### 8.4 The arrest, written out

With the primitive above, the founder's example is a data file. Sketched
briefly, to prove the vocabulary is sufficient and for no other reason:

| Beat                        | Body                                                                          | `maxMinutes`                            |
| --------------------------- | ----------------------------------------------------------------------------- | --------------------------------------- |
| `summon`                    | `set` a flag; the `summoned` role's binding emitted the order at `beginScene` | 1                                       |
| `wait-for-them`             | `wait`, `minutes: minutesBetween(watchhouse, flat)`                           | _that, plus slack_                      |
| `knock`                     | `say`, who `officer-a`: _"Afternoon. Is there a Number 14 in?"_               | 2                                       |
| `answer-door`               | `walk`, who `subject`, `drive: false`, to the door anchor                     | 10, `onStall: 'they-let-themselves-in'` |
| `they-arrive`               | `arrive`, who `officer-a`, through the landing                                | 3                                       |
| `the-clipboard`             | `clip`, who `officer-b`, `clip: 'check'`, `hold: true`                        | 3                                       |
| `what-now`                  | `choose`: _Come quietly_ / _Explain about the bins_ / _Blame the flat_        | 60, `onStall: 'stalled'`                |
| `taken-away`                | `exit`, who `subject`, `takesAway: true`                                      | 4                                       |
| outcome `at-the-watchhouse` | `handOn: 'questioning'` — a Spell stage with `awayFromFlat: true`             | —                                       |

Nothing in that table is grim, nothing is graphic, nobody is restrained, and
the worst that happens is a long wait on a hard bench and a flat with the
washing up still in it. That is the tone note holding, and it holds because
the beats are _tedious and funny_ rather than because anything was softened
afterwards.

---

## 9. The seven events we already have

`HouseEventDef` upgrades without a rewrite, because **a card is the
degenerate scene**: one `choose` beat, in the flat, with the player as the
only cast member. So:

- `HOUSE_EVENTS` keeps working unchanged. The director gains a second
  candidate list, not a replacement one.
- A conversion helper, `sceneFromEvent(def): SceneDef`, is about thirty lines
  and means the existing seven do not have to be rewritten at all unless
  somebody wants to improve one.
- An event is improved one at a time, by hand, when somebody has a reason.

Which of the seven get better, honestly:

| Event               | As a scene                                                                                                                                                                                                                               | Worth it?                                                                                  |
| ------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| `landlord-knock`    | He is `cast: landlord`, he `arrive`s through the landing, he says his line in the doorway with the clipboard clip, and the choice is made to his face. The one event in the file that is most obviously a scene pretending to be a card. | **Yes.** The clearest single win in the game for the least work.                           |
| `upstairs-drilling` | A `wait` beat with the sound of it, then the choice. The unseen neighbour upstairs is a `summoned` role you never bind — which is a nice piece of restraint, not a gap.                                                                  | **Some.** Mostly a sound and a beat, but the beat is the joke.                             |
| `flat-argument`     | The complaining roommate `walk`s to you, says the line, and you answer them rather than a card. It is already a consequence and never random, which is what a scene wants.                                                               | **Yes.** The best test of a scene driving a _roommate_ rather than a visitor.              |
| `parcel-arrives`    | A `rider` arrives, hands it over, leaves.                                                                                                                                                                                                | **Some.** Charming, cheap, and nothing hangs on it.                                        |
| `bins-full`         | Walk to the bins, look at the bins, choose.                                                                                                                                                                                              | **No.** The card is fine. Making you walk to the bins to be asked about the bins is worse. |
| `leftovers-gone`    | Open the fridge, find nothing, choose.                                                                                                                                                                                                   | **No.** Same.                                                                              |
| `sofa-coins`        | Find coins in the sofa.                                                                                                                                                                                                                  | **No.** It is a nice small moment and a scene would inflate it.                            |

**Three of seven get better, two get a little better, two get worse.** That
is the honest answer, and it is an argument for the primitive rather than
against it: the two that get worse are the two that were always cards, and
having a vocabulary that distinguishes them is itself the gain. What the
primitive must not become is a rule that everything is a scene.

---

## 10. The smallest useful first version, and what it would actually cost

`LIFE-EVENTS.md` §7.4 recommends school as the pilot, on the grounds that its
cost is content rather than architecture. I disagree, narrowly, and this is
the one place I am arguing with the document I was told to build from.

School is the right _content_ pilot and the wrong _primitive_ pilot. A
timetable, lessons, assignments and a graduation is a lot of writing that
exercises the Spell framework far more than the scene one, and most of its
beats are `wait` and `say`. It would prove that scenes can be written; it
would not prove the two things that are actually hard, which are **a visitor
who arrives from somewhere else** and **a character who is taken away**. The
Night Class is also already laid in as a `drawn: false` Spell, so its content
cost is real and its architectural cost is near zero either way.

### 10.1 What I would build instead

**The landlord at the door.** It replaces `landlord-knock`, which exists, is
already funny, and is the event in the file most obviously straining against
the card shape. Four beats: he is summoned from the building's own ground
floor, he arrives through the landing, he says his line with the clipboard,
you choose to his face. No absence, no custody, no new Spell, no new need, no
civic system, and no new art — the landlord already has a `CharacterId`.

What it proves: the types, the runner, the stall rule, the clock-driven
advance across a reload, the server intents, the cue rendering, an
`arrive` through a real portal, a visitor drawn by the existing crowd path,
an honest travel time, and the degenerate-card path for the other six events.
That is every load-bearing part of §2 to §6 and §8 except `takesAway`.

What it does not prove: absence (§7), which should be a second gate, on its
own, because the register touches four other subsystems and each of those is
somebody else's lane.

### 10.2 The size, plainly

For the founder, so this is a decision and not a shrug. One gate, one lane,
and I would not put it in a gate with anything else:

| Piece                                                                             | Work                                                                                                                                                                                                                                                                          |
| --------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Types in `packages/content/src/scenes/` and `packages/sim/src/scenes/types.ts`    | Half a day. It is the design above, typed.                                                                                                                                                                                                                                    |
| `beginScene`, `stepScene`, `chooseInScene`, `resolveUnwatched`                    | **Two to three days.** The clock-driven advance, the stall rule and the branch resolution are where the real thinking is, and they need the same density of unit tests `spell.ts` and `director.ts` have.                                                                     |
| `SceneWorld` wired to `packages/world` in the host                                | A day. The pattern exists in `travel/arrival.ts`; the lookups are new.                                                                                                                                                                                                        |
| Orders applied to movers and agents; the `lock` / `release` path                  | **Two days, and the riskiest item here.** Standing an agent down mid-plan, giving it a scene's waypoints, and handing it back without it resuming a stale goal is exactly the kind of thing that works in a test and looks wrong on screen. Budget a day of just watching it. |
| Visitor summon, arrival through a portal, draw on the crowd path                  | A day and a half.                                                                                                                                                                                                                                                             |
| Protocol intents, zod schemas, `HouseRoom` wiring, the `scene` sim event          | A day. The extension points are already there and documented.                                                                                                                                                                                                                 |
| Client: subtitle strip, choice sheet, floor marker, the outcome card              | **Two days**, and it must be designed for 844x390 from the first pixel. A subtitle strip and a choice sheet on a 390-pixel-tall screen, as a side sheet and not a bottom one, is a real UI problem and not a trivial one.                                                     |
| `landlord-knock` rewritten as a scene, plus `sceneFromEvent` for the rest         | Half a day.                                                                                                                                                                                                                                                                   |
| Tests: unit, a Playwright run of the whole scene, four screen sizes, the re-audit | **Two days.** A scene is a sequence, so an end-to-end test of one is slower to write than anything else in this list.                                                                                                                                                         |

**Nine to twelve working days for one person, and I would quote twelve.** Not
cheap. Cheaper than six bespoke one-offs, and it is the only item in
`LIFE-EVENTS.md` whose cost _falls_ the earlier it is done, because
everything built against the card machine in the meantime has to be revisited
when it lands.

The absence register (§7) would be a second gate of **three to four days**,
most of it not writing `absence.ts` — which is half a day — but the four call
sites in agents, targets, reservations and the roommate panel, each of which
is live code somebody else is working in.

---

## 11. What I am not sure about

Named plainly, because a design document that hides its weak joints is worse
than one that admits them.

**11.1 The `lock` / `release` handshake with the agent system is the weakest
joint in this design, and I have not proved it.** `stepAgents` is a large,
carefully tuned decision loop with plans, reservations, schedule bands,
uninterruptible night blocks and grievances. Standing an agent down mid-plan
and handing it back is not a function call, it is a negotiation, and
`minutesLeftInNight` is a concrete example of a case where the agent system
will simply refuse to be interrupted. My `onStall` rule means that failure is
graceful rather than broken, but "graceful" means the scene does not happen,
and a scene that often does not happen because a roommate was asleep is a bad
feature. **This needs a spike before the gate is quoted, not during it.**

**11.2 I do not know whether a scene should pause the simulation.** I have
designed it so nothing pauses: needs keep decaying, the clock keeps running,
the crowd keeps walking. That is right for multiplayer, where you cannot
pause somebody else's game, and I believe it is right for the feel. But I
have not seen a scene run, and a forty-second conversation in which your
hunger bar visibly drops may read as the game not caring that something is
happening. The alternative — a `holdNeeds` flag on a scene — is one field,
and I have deliberately left it out rather than add a thing I cannot
justify. If a playtest asks for it, it is a cheap addition.

**11.3 `maxMinutes` on every beat may be the wrong unit for the short ones.**
Sim minutes are the right unit for a wait and for a walk. For a line of
dialogue it is awkward: a sim minute is a fraction of a real second at the
game's clock rate, so a `say` beat's bound is really about reading time, which
is real time, which this package may not read. I have papered over this by
saying the host reports when a clip or line is done. That works, and it also
means a beat's length is partly decided outside the pure runner, which I do
not love and which a reviewer should push on.

**11.4 Whether `SceneOutcomeDef.effects` should exist at all.** §3.2 argues it
is only for standalone scenes replacing events, and I believe the argument.
But it is a second door onto the balance, and a second door onto the balance
is how the Jar got into trouble before. A stricter design would convert the
seven events into Spells with one stage each and delete the field. That is
more honest and more work, and I have chosen the lesser of the two without
being certain it is the right choice.

**11.5 The `unwatchedOutcome` rule is correct and may be unsatisfying.** "A
scene's outcome never depends on being watched" is the only defensible rule
for a shared flat — otherwise closing your tab is a way of avoiding an
arrest. But it means a player can be told, on loading, that a whole scene
happened to them and here is what it cost. That is a notification, which is
the thing the founder ruled out. I think the answer is that the _recap_ of an
unwatched scene must be good — the day recap already exists and is the right
place — but I am describing a mitigation rather than a solution.

**11.6 I have not designed how two players in the same scene are kept in
step.** `NET.interpolationDelayMs` is 150 ms and remote raccoons are drawn in
the past. A `say` beat that lands on one client 150 ms before the other is
fine. A `choose` beat offered to two players at once is not, and I have
quietly assumed every choice belongs to exactly one raccoon. For the first
version that assumption holds. For a night out with two roommates in it, it
will not, and I do not know what the answer is.

**11.7 The size estimate in §10.2 is the part of this document I would most
expect to be wrong, and it would be wrong upwards.** Nine to twelve days
assumes the lock handshake in §11.1 goes well. If it does not, the honest
number is fifteen.

---

## 12. In one paragraph, for the founder

Our event system is a card machine and our Spell system is a calendar. Both
are good. Between them there is no way to say _"this happens here, with
these people, in this order"_, which is the exact thing you asked for when
you said these should be interactive experiences and not notifications. A
**scene** is that missing word: a place, a cast, an ordered list of beats,
and an outcome it hands back to machinery that already exists. It is
designed so that the alternative is impossible to write — an arrest with no
place and no cast would not compile. The first useful version is the
landlord knocking on your door and asking about the rent to your face, which
replaces something already in the game, needs no new art and no invented
civic system, and proves everything except the taking-away. That is nine to
twelve days of work for one person, and the absence register that gives an
arrest its weight is three to four more. Nothing in this document has been
built, and nothing should be until you say so.
