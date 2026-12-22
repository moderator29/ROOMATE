# Devices a flat's room keeps: the contract (22 December 2026)

For the lanes that draw a fan turning or a television on, and the HUD lane's device panel. The server half is built behind a switch, `ROOM_SERVER_DEVICES`, off by default; off, a flat is exactly as it is today. The client half is one small adapter (below), built, that nothing calls yet.

## The gap

In a shared flat each device keeps its own idea of what is switched on. One friend turns the fan to 3 and the television on; the other friend's fan stands still in front of a dark screen.

## The rule

A flat's room keeps one `HomeState`, the sim's own (`packages/sim/src/homes/devices.ts`): every device in the flat, what it is set to, and an AC's degrees. A client asks to set a device; the room checks the ask with the sim's `setDevice` and writes the answer into the room's state, where everybody reads the same one. Nobody tells the room what a device is set to: they ask, and draw what the state says.

**What is a device** is content's list, `DEVICE_OF_KIND`: ceiling and standing fans, the split AC, the television (its wall unit and its socket). The server reads that list and keeps no copy.

**Lights and doors, said plainly:**

- **The devices are the place's own list, not one flat's.** The room builds its `HomeState` from the interior it is a room of (`interior()`, the same seam its walls and seats come from): every object of that place whose kind is in content's `DEVICE_OF_KIND`. The same-room rule reads that place's own rooms. A home under a new id with new rooms and new devices needs no change here; a place with no interior keeps none. Insulation is `INSULATION[place id]`, middling when content lists none. Proved by a room of another place in `devicesRoom.test.ts`, which the earlier code failed (it showed that place Flat 3B's six devices).
- **A lamp is not a device today.** Content gives the flat's lamps no switch and the sim no state for one, so there is nothing for anybody to agree on yet. The day a lamp is added to `DEVICE_OF_KIND` with its settings, the room carries it with no change here: one line of content, which is the homes lane's and is asked for, not made.
- **A door is not held.** Its leaf follows where bodies are, and positions are already shared, so two clients agree without a message (bodies' rule, recorded in `backend-contract.md`).
- The fridge door is already the room's (`state.fridge`).

## What the client sends

```
deviceSet { objectId, setting, targetC? }
```

- `objectId`: a device in the flat. `setting`: an index into that device's own `settings`, 0 is off. `targetC`: whole degrees, for an AC only.
- From **the same room of the flat as the device**: a fan is set from where it can be seen, not from the far bedroom. A device's remote is the room it is in.
- Through the same gate as every message: the sender's allowance, then zod, then the rule.

## What comes back

To the asker alone, `deviceAnswer`:

- `{ ok: true, objectId, setting, targetC }`: set. Everybody reads it from the state a patch later.
- `{ ok: false, objectId, code }`: `not-live` (this room does not keep the devices: draw your own), `no-such-device`, `no-such-setting`, `out-of-range` (an AC's degrees outside the unit's range, or degrees for a thing that is not an AC), `too-far` (not in the device's room).

## Where everybody reads it

`state.devices`, a map by object id of `{ objectId, kind, setting, targetC }`, and `state.devicesLive`: whether this room keeps them. A late joiner receives all of it with the first state.

## What the room does not do in this cut

- **The room's temperature and the electricity bill** are still worked out on each device, from the settings it reads. Two devices reading the same settings for the same minutes reach the same numbers; nothing checks that they do. Making the climate and the bill the room's is the next step, with the household.
- **A flatmate the room runs does not switch things.** The sim's agents take no devices today.
- **Saved with the home.** With `PURSE_SERVER_HOUSEHOLD` on and a saved home, what each device is set to is kept in the home's record and is as it was left the next time the flat opens. With no saved home the devices start as content lists them.

## The client adapter: `apps/client/src/net/devices.ts`

```ts
import { devices } from '../net/devices.ts';
const answer = await devices.set('fan-living', 3); // null alone or in a room that does not keep them: set your own
if (answer && !answer.ok) return refuse(answer.code); // do not show it changed
const settings = useSyncExternalStore(devices.subscribe, () => devices.all); // by object id, the room's
```

- `devices.live` says whether the room keeps them. When it does, draw every device from `devices.all` and stop keeping the local settings in a shared flat.
- `set` resolves with the room's answer, or `null` with no room, in a room that does not keep devices, or with no answer in five seconds.

## The switch

`ROOM_SERVER_DEVICES=1`, off by default, shown in `/health` under `switches` and held off by `defaults.test.ts`. It needs no other switch. The device panel is the client piece that must use the adapter first; until it does, turning this on changes nothing a player sees.

## Proof

`devicesRoom.test.ts`, a real server and real clients: one player sets the fan and both read the same setting; a late joiner reads it too; a set from another room is refused and changes nothing; a setting the device does not have, degrees on a fan and an unknown thing are refused; with the switch off the state is empty and the ask is answered `not-live`. `tools/net/devicesClient.test.ts`: two adapters on two SDK clients agree. The rules themselves are the sim's and are tested there.
