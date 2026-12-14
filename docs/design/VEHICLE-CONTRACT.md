# The vehicle contract (Lane 30, version 1, 14 December 2026)

The founder's directive §7: "Agree on shared vehicle data, asset naming, dimensions, pivots, wheel positions, animation requirements, physics and integration contracts before mass importing."

This is that agreement. One vehicle, whether we modelled it or sourced it, is built to this file, and every lane that touches a vehicle reads it the same way. `docs/VEHICLE-CONTRACT.md` (8 December) stays the contract for **money**; this one is for **the model and the data**.

Status: **proposed by Lane 30.** The proof vehicles (§12) are built to it. Lanes 12, 3, 25, 23, 19 and 34 are asked to agree or counter-propose in this file. Lane 19's draft, when it lands, is merged in here.

## 1. Two layers: a model plays as a kind

- A **kind** (`VehicleKindId`, `packages/content/src/transit/vehicles.ts`) is what the sim drives and the traffic spawns: a footprint, a wheel radius, a top speed. Lane 12 owns it.
- A **model** (`VehicleModel`, `packages/content/src/vehicle/collection.ts`) is what the player buys and looks at: a maker, a name, a class, a price, its own body and its own anchors. Lane 30 owns it.

Every model names the kind it plays as (`playsAs`). Many models may share a kind. The sim never needs to know a model exists.

```ts
interface VehicleModel {
  id: string; // kebab-case, stable for ever: 'aurel-meridian'
  makerId: string; // 'aurel'
  name: string; // 'Meridian'
  category: VehicleCategory; // the founder's own list, see collection.ts
  form: 'car' | 'motorcycle' | 'scooter' | 'bicycle';
  priceClass: 'affordable' | 'middle' | 'premium' | 'exotic';
  playsAs: VehicleKindId;
  priceMinor: number; // integer minor units of Coins
  size: { length: number; width: number; height: number }; // metres, overall
  wheelbase: number;
  track: number; // 0 for a two-wheeler
  wheelRadius: { front: number; rear: number };
  seats: number;
  paints: { id: string; name: string; colour: string }[];
  specs: { label: string; value: string }[]; // for the showroom card
  anchors: VehicleAnchors; // §5, in model space
  line: string; // one line in the game's voice, twelve words or fewer
}
```

Until Lane 12 adds `modelId` to `OwnedVehicle`, each kind has at most one model (`modelForKind`), and buying the kind buys that model.

## 2. Space, scale and pivot

| Rule | Value |
| --- | --- |
| Units | Metres. 1 unit = 1 m. No scale on any node. |
| Up | +Y |
| Forward (the nose) | **+Z**, which is glTF's own front and the sim's `facing = 0` |
| Left (the driver's side) | **+X** |
| Origin | On the ground plane (Y = 0), midway between the axles in Z, on the centre line in X |
| Rest pose | Wheels straight, on the ground at Y = 0, doors shut, stand up |
| Transforms | Applied. Only the moving nodes in §3 carry a transform. |

A model that arrives in another convention is converted by the intake, never at draw time.

## 3. Node names

Lower-case, underscores, sides as `_l` and `_r` (left is +X), ends as `_f` and `_r` for front and rear only inside wheel names (`wheel_fl`, `wheel_rr`).

### Cars

| Node | What it is | Moves |
| --- | --- | --- |
| `body` | Painted shell. Material slot `paint`. | no |
| `glass` | All glazing. Slot `glass`. | no |
| `trim` | Everything dark or bright that is not paint: grille, sills, seams, handles, mirrors' housings, arch liners. Slot `trim` (vertex colours allowed). | no |
| `interior` | Seats, dashboard, steering wheel, console, floor. Slot `interior`. | no |
| `lamps_head`, `lamps_tail` | Lamp lenses. Slots `lamp_head`, `lamp_tail`. | no (emissive is driven) |
| `wheel_fl`, `wheel_fr`, `wheel_rl`, `wheel_rr` | One node per wheel, origin at the wheel's centre. Local X is the axle. | steer about Y (front), spin about X |
| `door_fl`, `door_fr`, `door_rl`, `door_rr` | Optional. Origin on the hinge line. | swing about Y |
| `steering_wheel` | Optional. Origin on the column axis. | turns |

Under each `wheel_*`: `tyre` (slot `tyre`), `rim` (slot `rim`), and optionally `brake` (disc and caliper, slot `trim`; it steers but does not spin).

A model may instead supply **one** `wheel_proto` and four empty `wheel_*` locators. The runtime instances the prototype. Both forms are accepted.

### Motorcycles and scooters

| Node | What it is | Moves |
| --- | --- | --- |
| `body` | Fairing, tank, panels. Slot `paint`. | no |
| `trim` | Frame, engine, exhaust, swingarm, seat, pegs. | no |
| `glass` | Screen, if any. | no |
| `lamps_head`, `lamps_tail` | As cars. | no |
| `fork` | Everything that steers: fork legs, yokes, bars, front mudguard, and `wheel_f` as a child. Origin on the steering axis at the lower yoke; **local Y is the steering axis** (raked). | turns about local Y |
| `wheel_f`, `wheel_r` | As car wheels. `wheel_f` is a child of `fork`. | spin about X |
| `stand` | Optional side or centre stand. | folds |

The whole machine leans about the Z axis through the ground line; that is the runtime's job, not a node.

## 4. Material slots

| Slot | Meaning | Runtime material |
| --- | --- | --- |
| `paint` | The one colour the player chooses. Authored neutral (white base colour, no baked hue). | Physical: clearcoat 1, clearcoat roughness 0.06, roughness 0.45, colour from the paint. |
| `glass` | Tinted, see-through. | Transparent, dark tint, low roughness. |
| `trim` | Rubber, plastic, satin metal. | Standard, vertex colour, roughness 0.6. |
| `interior` | Cabin. | Standard, vertex colour, roughness 0.85. |
| `tyre` | Rubber. | Standard, roughness 0.9. |
| `rim` | Metal. | Standard, metalness 0.85, roughness 0.3. |
| `lamp_head`, `lamp_tail` | Lenses. | Unlit, bright; the tail brightens on the brake. |

No more than these eight. A sourced model with forty materials is merged down to them at intake or it is not taken. **No badge, word or logo in any texture.** Maker marks are ours and are applied by the runtime (§9).

## 5. Anchors

Points and frames in model space, stored in data (`VehicleModel.anchors`) and, for a glTF, as empty nodes with the same names. The data is the truth; the intake writes it from the nodes.

| Anchor | Meaning | Used by |
| --- | --- | --- |
| `seat_driver` | Where the driver's hips rest: position, and the seat's facing | Lane 12 (`DriveSeat`), Lane 3 (seated pose) |
| `seat_passenger_*` | Further seats | Lane 3 |
| `door_driver` | Where a raccoon stands to get in, on the ground | Lane 12 (`doorSpot`), Lane 3 (entry animation) |
| `grip_l`, `grip_r` | Paws on the wheel or the bars | Lane 3 |
| `foot_l`, `foot_r` | Pedals, footpegs or the scooter's floor | Lane 3 |
| `camera_interior` | The showroom's inside view | Lane 25 |
| `lamp_head_l/r`, `lamp_tail_l/r` | Where light comes from at night | Lane 2 (light), Lane 12 |
| `exhaust` | Smoke and sound | Lane 16 |
| `badge_front`, `badge_rear` | Where the maker's mark goes, with a normal | Lane 30 |

`seat_driver.y` is the height of the cushion's top under the hips. The seated rig is placed so its hips are there; today `DriveSeat` derives a height from the kind's box, and the proof passes the model's anchor through one helper (`seatFrameOf`) so the raccoon sits on the seat that is drawn.

## 6. Dimensions that must agree with the kind

The sim collides with the kind's box and spins wheels by the kind's radius. A model may differ from its kind by:

- length and width: within 8%;
- wheel radius: any, because the runtime rescales spin by `kind.wheelRadius / model.wheelRadius`;
- wheelbase: any (drawing only).

Outside that, it needs its own kind from Lane 12.

## 7. Levels of detail

| Tier | When | What | Budget (car) | Budget (two-wheeler) |
| --- | --- | --- | --- | --- |
| LOD 0, showroom | The showroom, the purchase card render, the vehicle the player is in | Everything, interior included | 60,000 triangles, 12 draw calls | 45,000 triangles, 10 draw calls |
| LOD 1, street | Owned or parked hero vehicles within 40 m | Half the segments, interior kept | 20,000 triangles, 12 draw calls | 15,000, 10 |
| LOD 2, traffic | Everything else | The instanced fleet (`world/transit/fleet.ts`), eight draw calls for the whole street | about 600 per vehicle | about 300 |

Textures: the proof uses none. A sourced model gets at most one 1024² base colour, one 1024² normal and one 512² packed ORM per vehicle at LOD 0, KTX2, and nothing above 512² at LOD 1. Lane 23 owns the numbers; these are the opening bid.

At most three LOD 0 or LOD 1 vehicles are drawn at once on a phone. More than that fall back to LOD 2 by distance.

## 8. What each consumer reads

| Consumer | Reads | Never |
| --- | --- | --- |
| **Gameplay (Lane 12)** | `playsAs` for physics; `anchors.seat_driver`, `anchors.door_driver`; `wheelRadius` | Reaches into a mesh |
| **Raccoon on board (Lane 3)** | Anchors `seat_*`, `grip_*`, `foot_*`, `door_driver`; the `door_*` nodes to swing | Moves a vehicle |
| **Showroom (Lane 25 with Lane 5)** | `buildVehicle(modelId, { lod: 0 })` returns the node tree of §3; `paints`, `specs`, `priceClass`, `anchors.camera_interior`; `setPaint(tree, colour)` | Builds its own vehicle meshes |
| **Street (Lane 30's `HeroVehicles`)** | A pose (`x, z, facing, spin, steer`), the model id, the paint | Decides where a vehicle is |
| **Traffic (Lane 12, Lane 19)** | The kind only (LOD 2) | Loads a hero model |
| **Budgets (Lane 23)** | `measureVehicle(tree)`: triangles and draw calls per tier, printed by `collection.test.ts` | — |
| **Intake (Lane 34)** | §2 to §5 as a checklist: axes, origin, node names, slots, anchors, budgets, no logo | Admits a model that fails one |

The client entry point is `apps/client/src/world/vehicles/index.ts`.

## 9. Makers and marks

A maker has an id, a name, a one-line character and a mark we draw (a simple vector shape, never a letterform lifted from a real badge). Marks are applied at `badge_front` and `badge_rear` by the runtime as small geometry in the `trim` slot. Names are checked against real makers before they are used (see `docs/DECISIONS.md`); Lane 11's brand bible and Lane 19's `VEHICLE-MAKERS.md` are the home for the full write-up, and Lane 30's `collection.ts` carries the data.

## 10. The intake checklist for a sourced model

1. Licence read on the asset's own page: commercial use, modification, serving the file to a browser. Recorded in the gallery register. Approved by the main coordinator.
2. No real maker's design copied closely enough to be recognised; no badge, word or plate text.
3. Converted to §2 (axes, metres, origin). Wheels separated and named. Paint isolated into the `paint` slot.
4. Merged down to the eight slots. Textures resized and compressed.
5. Anchors placed as empties and written to data.
6. Three tiers measured against §7.
7. Shot in the developer harness (`vehicles.html`) from front, rear, both sides, top and inside, at the four playing sizes, and looked at beside the references.
8. Logged in `ASSETS.csv` (and `CREDITS.md` for CC-BY).

## 11. Animation requirements (for Lane 3)

| Clip | Anchors used | Notes |
| --- | --- | --- |
| Car entry, left door | `door_driver` → `seat_driver`, `door_fl` swings | 1.2 s; exit is its reverse |
| Car seated, driving | `seat_driver`, `grip_*`, `foot_r` | Additive steer: paws follow `steering_wheel` |
| Motorcycle mount and dismount | `door_driver` (the left side) → `seat_driver` | Leg swings over the tail |
| Superbike riding | `seat_driver`, `grip_*`, `foot_*` | Tucked: hips back, chest down |
| Scooter riding | `seat_driver`, `grip_*`, `foot_*` (on the floorboard) | Upright, knees together |

Until those clips exist the rider uses the existing `sit` pose at `seat_driver`. That is a stated placeholder.

## 12. The proof set

| Model | Maker | Category | Plays as | Built by |
| --- | --- | --- | --- | --- |
| Meridian | Aurel | Luxury executive sedan | `sedan` | Our own modelling, `world/vehicles/build/car.ts` |
| Kite RS | Varro | Superbike | `motorcycle` | Our own modelling, `build/superbike.ts` |
| Piccola | Lumo | Retro scooter | `scooter` | Our own modelling, `build/scooter.ts` |

## 13. Open questions for the other lanes

1. **Lane 12:** `modelId` on `OwnedVehicle` and on the buy intent (still an id and nothing else); a paint choice at purchase; lean for two-wheelers in the drive state (or leave it to the drawing, as the proof does).
2. **Lane 3:** are the anchor names in §5 the ones the rig wants?
3. **Lane 23:** the budgets in §7, and the street's draw-call ceiling with one to three hero vehicles on it.
4. **Lane 25:** is `buildVehicle` + `setPaint` + anchors enough for the showroom?
5. **Lane 19:** the design language per maker, so each new model is drawn to it.
