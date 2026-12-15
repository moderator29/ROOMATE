# COMEDY-BEATS: the stage-direction contract

The bit engine (`packages/sim/src/comedy/`) decides what happens. World stages it and Screens presents it. This page is the contract between them: every beat the engine can emit, with its payload. The types live in `packages/content/src/comedy/types.ts` (`StageDirection`) and are the source of truth; this page explains them. See `docs/design/COMEDY.md` for the design.

Owner: Systems. A new beat is added here and in `types.ts` in the same commit, and announced to World and Screens.

## How a bit arrives

The server (or, in a solo game, the local game) sends one **`ComedyStage`** message for each part of a bit:

```ts
interface ComedyStage {
  runId: string; // stable for the whole bit, e.g. "d3-1140-midnight-thief"
  bitId: string; // BitDef id, e.g. "midnight-thief"
  part: 'setup' | 'outcome' | 'callback';
  directions: readonly StageDirection[];
  /** On a setup only, when somebody has to choose. */
  choice?: {
    chooserId: string; // an actor id; the player whose sheet opens
    options: readonly { kind: ChoiceKind; label: string }[]; // label: button text, twelve words max
    /** Sim minutes before the engine answers for them, in character. */
    timeoutMinutes: number;
  };
}
```

- **`setup`**: the want, the sneak and the catch. It ends on a `choice` direction when somebody must answer.
- **`outcome`**: what the answer did, then the room's reactions, then the ripple chips.
- **`callback`**: a later day bringing it back (a nickname in the morning, the padlock still on the fridge).

The client answers a choice with the **`comedyChoice`** intent, `{ runId, choice }`, checked by zod on the server. Nothing priced ever travels in either direction.

## Timing

Every direction carries `atMs`, measured from the start of its part. The engine lays beats one after another using each beat's own length (`COMEDY_TUNING.beatMs`). A beat marked `with` in the data starts at the same `atMs` as the one before it, for two things at once: the owner walks in while the culprit freezes. `ms` is how long the beat holds. The client may stretch a walk to fit the room; it must not reorder beats.

## Who and where

- **`who`** is always an actor id: a player's session id or a roommate's character id (`boss`, `bosslady`, `freeloader`). The engine has already cast the roles. The client never sees role names.
- **`Spot`** says where something happens:
  - `{ kind: 'object', objectKind: 'fridge' }`: the nearest piece of that kind in the actor's flat.
  - `{ kind: 'objectId', id: 'bed-a' }`: one particular piece.
  - `{ kind: 'actor', id }`: wherever that person is standing.
  - `{ kind: 'room', room: 'kitchen' }`: any free floor in that room.
  - `{ kind: 'door' }`: the front door.

## The beats

| beat       | payload                                                                                                   | what the client does                                                                                                         |
| ---------- | --------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| `move`     | `who, to: Spot, pace: 'sneak' \| 'walk' \| 'run'`                                                         | Walk the navmesh. `sneak` is the tiptoe, low and slow.                                                                       |
| `enter`    | `who, from: Spot`                                                                                         | Arrive through a door or into a room and stop in the doorway. The catch usually starts here.                                 |
| `exit`     | `who, to: Spot`                                                                                           | Leave. With `quick: true` it is the walk-in-and-straight-back-out.                                                           |
| `look`     | `who, at: Spot`                                                                                           | Turn head, then body, to face it.                                                                                            |
| `use`      | `who, objectKind, verb: 'open' \| 'close' \| 'switch' \| 'sit' \| 'lie' \| 'cook' \| 'knock' \| 'search'` | The interaction pose at that piece. `search` is rummaging.                                                                   |
| `eat`      | `who, item: ComedyProp`                                                                                   | Chew, with the prop in the paw.                                                                                              |
| `freeze`   | `who`                                                                                                     | Stop dead mid-motion. Hold until the next beat.                                                                              |
| `hide`     | `who, item: ComedyProp`                                                                                   | Paw goes behind the back, and the prop goes with it.                                                                         |
| `gesture`  | `who, gesture: ComedyGesture, at?: Spot`                                                                  | A body move from the list below. `point` and `argue` use `at`.                                                               |
| `say`      | `who, line: string, tone: 'calm' \| 'loud' \| 'whisper' \| 'sing'`                                        | A bubble over the head. Twelve words max, never a figure.                                                                    |
| `emote`    | `who, mark: ComedyMark`                                                                                   | Emanata over the head: `sweat`, `stress`, `idea`, `question`, `exclaim`, `stars`, `smoke`, `zzz`, `anger`, `heart`, `music`. |
| `face`     | `who, face: ComedyFace`                                                                                   | The face decal (phase 2): `wide`, `guilty`, `chewing`, `shock`, `smug`, `sleepy`, `cross`. Ignore until the layer exists.    |
| `slip`     | `who`                                                                                                     | Feet go, arms windmill. Usually followed by `fall`.                                                                          |
| `fall`     | `who, onto?: Spot`                                                                                        | Land, on the floor or on `onto` (the sofa). `stars` follows.                                                                 |
| `getUp`    | `who, casual: boolean`                                                                                    | `casual` is the "I meant to do that" recovery.                                                                               |
| `chase`    | `who, after: actor id`                                                                                    | Run after them until the next beat.                                                                                          |
| `prop`     | `action: 'place' \| 'remove', prop: ComedyProp, at: Spot`                                                 | Put a Wave 1 prop in the world, or take it away. Props stay until removed, so scars persist across days.                     |
| `catchCam` | `on: actor id`                                                                                            | The one cinematic move: punch in on the face for about a second, then pull back to the room.                                 |
| `sting`    | `sting: 'catch' \| 'fall' \| 'reveal' \| 'trombone' \| 'alarm'`                                           | One comedy sting. Controls stay silent.                                                                                      |
| `wait`     | `ms`                                                                                                      | A held beat. Silence is part of the joke.                                                                                    |
| `choice`   | `chooserId`                                                                                               | The scene holds here until the choice comes back. The choice sheet opens from the right edge.                                |
| `chip`     | `who, chip: RippleChip`                                                                                   | A consequence chip on the edge (see below).                                                                                  |

### Gestures (`ComedyGesture`)

`shrug`, `point`, `facepalm`, `slow-clap`, `argue`, `film`, `phone-call`, `chew`, `sniff`, `yawn`, `stretch`, `tap-foot`, `cross-arms`, `whistle`, `clipboard`, `blow-whistle`, `waft`.

### Props (`ComedyProp`)

These are World's Wave 1 props: `sauce-face`, `milk-carton`, `pizza-box`, `last-slice`, `smoke`, `burnt-toast`, `remote`, `sock-pile`, `fridge-lock`, `rota`, `thermostat-sign`, `bin-bag`, `phone`, `takeaway-bag`, `mystery-sandwich`, `camera`, `towel`, `pillow`, `cake`, `delivery-bag`.

### Ripple chips (`RippleChip`)

These are shown after the outcome. A chip carries no figure. Money is shown by the real receipt, and only when money really moved.

- `{ kind: 'need', need: NeedKey, up: boolean }`
- `{ kind: 'bond', withId, up: boolean }`
- `{ kind: 'patience', up: boolean }`: the landlord's patience.
- `{ kind: 'nickname', name }`: a nickname was earned.
- `{ kind: 'scar', scar }`: the flat changed (a lock on the fridge, a rota on the wall).
- `{ kind: 'receipt', buyableId }`: a real purchase went through the real purse. The receipt shows the price, read from the ledger.

## Clip it

Every run keeps a `ClipLog`: `{ runId, bitId, seed, startMinute, cast, choice, outcome, stages }`. The `stages` field is the exact list of `ComedyStage` messages, so **Clip it** re-stages the bit by replaying them in order, with no sim and no server.

## The rules this contract keeps

- Joke lines (`say.line`) contain no digit, no currency mark and no placeholder. `comedy.test.ts` enforces this, as `humour.test.ts` already does.
- Money only moves through the real ledger. A `receipt` chip is emitted only for a purchase the purse accepted.
- No bit fires during a critical moment: rent due, the landlord at the door, a player in a menu.
