# The vehicle data contract (Lane 19, 14 December 2026, late night)

**Status: DRAFT, handed to Lane 30 (Cloud D) on 14 December late night**, which now
owns the vehicle collection programme end to end by the founder's ruling. Written by
Lane 19; to be confirmed by Lanes 12, 3, 25 and 23 through Lane 30. This file is the
shape every vehicle is delivered in — bought, CC0 or built in code — so Lane 12 can
drive it, Lane 3 can seat a raccoon on it, Lane 25 can show it and Lane 23 can budget
it, without anyone opening the model.

The money and ownership rules are not here: they stay in `docs/VEHICLE-CONTRACT.md`
(one dealer, buying by intent, resale). This file is the object.

Lane 12's own data shape was looked for on `origin/claude/audit-2026-12-09`
(`packages/content/src/vehicle/`) on 14 December late night and is not there yet, so
this contract is built on `docs/design/VEHICLES.md` §11 and on what the sim already
does (`packages/sim/src/transit/driving.ts`: yaw 0 points along +Z). Where Lane 12
already has fields, they keep their names; the table in §9 maps them.

---

## 1. Units, axes, origin

| Rule           | Value                                                                                                             |
| -------------- | ----------------------------------------------------------------------------------------------------------------- |
| Units          | Metres, radians, kilograms. Prices in minor units of Coins.                                                       |
| Up             | +Y. The road is y = 0.                                                                                            |
| Forward        | **+Z.** Yaw 0 points along +Z, as everything in the sim does.                                                     |
| Across         | **+X is the vehicle's left-hand side.** (Right-handed axes: forward × up = −X is the right.)                      |
| Origin (pivot) | **On the road, under the middle of the body's length, on the centre line.** Not the rear axle.                    |
| Rear axle      | Given as `rearAxleZ`, so a bicycle-model steer can turn about it without moving the pivot.                        |
| Scale          | Real size. A raccoon is measured against it through `content/world/scale.ts` (Lane 3), never the other way round. |

An imported model is re-pivoted to this at intake (§7). A model whose origin is
anywhere else is refused by the intake check.

## 2. The record: `VehicleModelSpec`

One record per model, in `packages/content/src/vehicle/models/<id>.ts`, listed in
`VEHICLE_DESIGNS`. Pure data: the sim reads it, the client builds or loads from it.
Today's file `packages/content/src/vehicle/models/types.ts` (`VehicleDesign`) is the
car half of it; the two-wheel fields below are added as the first superbike and
scooter land.

```ts
interface VehicleModelSpec {
  id: string; // '<maker>-<model>', stable forever: saves refer to it
  maker: string; // a maker id in packages/content/src/brands/makers.ts (Lane 11)
  name: string; // the model's own name, ours
  class: 'car' | 'motorbike' | 'scooter' | 'bicycle';
  category: DesignCategory; // hatchback … hypercar; superbike … retro scooter; bicycle
  priceTier: 'everyday' | 'mid' | 'premium' | 'exotic';
  blurb: string; // 12 words or fewer
  driverSide: 'left' | 'right';

  dims: {
    lengthM;
    widthM;
    heightM; // body box, mirrors excluded
    wheelbaseM;
    frontAxleZ;
    rearAxleZ;
    trackM; // 0 for a two-wheeler
    groundClearanceM;
    massKg; // for Lane 12's feel, not a physics engine
  };

  wheels: WheelAnchor[]; // §3
  seats: SeatAnchor[]; // §4
  rider?: RiderAnchors; // two-wheelers only, §4
  steering: SteeringAnchor; // §3
  doors: DoorAnchor[]; // §5 (empty for two-wheelers)
  lamps: LampAnchor[]; // §6
  collision: { halfExtents: [x, y, z]; centreY: number }; // a box about the origin
  cameras: { driverEye: Vec3; chase: { back: number; up: number } };

  paints: string[]; // the maker's paint names this model is sold in
  lods: { near: Source; mid: Source; far: Source }; // §7
  performance: { topSpeedKph; accel0to100S; energy: 'fuel' | 'electric' | 'pedal' };
}

type Source = { kind: 'procedural' } | { kind: 'glb'; path: string };
```

`vehicleAnchors(design)` in `packages/content/src/vehicle/models/anchors.ts` already
derives §3–§6 for cars from the measured drawing, and is what Lane 12 and Lane 3
should call; for imported models the same fields are written by the intake (§7) from
the model's named nodes.

## 3. Wheels and steering

```ts
interface WheelAnchor {
  id: 'front-left' | 'front-right' | 'rear-left' | 'rear-right' | 'front' | 'rear';
  at: Vec3; // hub centre; at[1] === radiusM exactly (the tyre touches the road)
  radiusM: number; // outside of the tyre
  widthM: number;
  steers: boolean;
  driven: boolean;
}

interface SteeringAnchor {
  maxLockRad: number; // full lock at the road wheels (cars ~0.6, bikes ~0.55)
  axisPoint: Vec3; // two-wheelers: a point on the steering head axis
  axisDir: Vec3; // two-wheelers: unit vector along it (rake), cars: [0,1,0]
  wheelToHands: number; // steering-wheel or bar turn per road-wheel turn
}
```

- Every wheel spins about **its local +X**, positive spin rolls the vehicle forward.
- Front wheels steer about **local +Y** at the hub (cars). A two-wheeler's whole front
  (fork, wheel, bars, lamp) turns about `axisDir` through `axisPoint`.
- Rule tested for every model: each tyre's lowest point is within 5 mm of y = 0 at
  every LOD, and inside the body's width.

## 4. Seats, hands and feet

```ts
interface SeatAnchor {
  role: 'driver' | 'passenger' | 'rider' | 'pillion';
  row: number; // 0 is the front row
  hip: Vec3; // where the raccoon's pelvis goes; it faces +Z
}

interface RiderAnchors {
  // motorbikes, scooters, bicycles
  grips: { left: Vec3; right: Vec3 }; // on the bars, in the straight-ahead pose
  feet: { left: Vec3; right: Vec3 }; // pegs, the scooter's floorboard, the pedals' axle
  pedalAxle?: Vec3; // bicycles: crank centre; crank length below
  crankM?: number;
  lean: number; // rider's torso pitch, radians (sport ~0.7, cruiser ~0.1)
  mountSide: 'left'; // the stand and the mounting side
  standDown: { pitch: number; roll: number }; // the parked pose on its stand
}
```

Lane 3 owns the poses that reach these points; the approved T-poses are unchanged.
For a car, Lane 3 also gets `steeringWheel: { centre: Vec3; radiusM; tiltRad }` in
the interior block so the paws land on the rim.

## 5. Doors

```ts
interface DoorAnchor {
  side: 'left' | 'right';
  row: number;
  kind: 'swing' | 'scissor' | 'slide' | 'rear-hinge' | 'tailgate';
  hinge: Vec3; // foot of the hinge line, on the skin
  hingeAxis: Vec3; // unit; a swing door is about +Y, a scissor door about ±X
  maxOpenRad: number; // ~1.1 swing, ~1.3 scissor
  handle: Vec3; // on the skin
  stand: Vec3; // where the raccoon stands to open it, on the road
  node: string; // the door's node name (§8)
}
```

A procedural car without opening door panels reports `node: ''`; Lane 12 then plays
the door as a sound and a swing of the seam-bounded panel is added by Lane 19 when
the first car goes into the game.

## 6. Lamps

```ts
interface LampAnchor {
  kind: 'head' | 'tail' | 'brake' | 'indicator-front' | 'indicator-rear' | 'reverse' | 'drl';
  side: 'left' | 'right' | 'centre';
  at: Vec3; // the lamp's centre on the skin; where a beam or a flare starts
}
```

- The lamps glow through **their own materials**, one per function and per indicator
  side: `head`, `drl`, `tail`, `brake`, `indicatorLeft`, `indicatorRight`, `reverse`.
- Lane 12 switches them through one call: `setVehicleLamps(car, { lights, brake,
indicator: 'none' | 'left' | 'right' | 'hazard', blinkOn, reverse })` in
  `apps/client/src/world/vehicle/design/lights.ts`. The blink clock is Lane 12's.
- Far away a car's tail is one shape; braking brightens it.

## 7. Levels of detail, budgets, files

| LOD | Name     | Used                                                                           | Car                                         | Motorbike / scooter | Bicycle | Textures             |
| --- | -------- | ------------------------------------------------------------------------------ | ------------------------------------------- | ------------------- | ------- | -------------------- |
| 0   | `near`   | inside 14 m: the player's own vehicle, the showroom, the one beside the camera | ≤ 16,000 tris, full interior                | ≤ 8,000             | ≤ 4,000 | ≤ 1024² KTX2         |
| 1   | `mid`    | 14 to 45 m: every street                                                       | ≤ 4,000, interior as shapes                 | ≤ 2,000             | ≤ 1,000 | ≤ 512²               |
| 2   | `far`    | 45 m out                                                                       | ≤ 800, opaque glass, no interior            | ≤ 300               | ≤ 150   | palette colours only |
| 3   | stand-in | beyond 150 m                                                                   | Lane 23's instanced light sprites and boxes |                     |         | none                 |

The 16,000 near budget replaces the 6,000 in `VEHICLES.md` §4.4 for the near level
only: it is drawn for one to three vehicles at a time, and the mid level that fills a
street is under the old figure. Numbers live in `VEHICLE_LOD`
(`packages/content/src/vehicle/models/types.ts`); a test holds every model to them.

**Files.**

| What                                                                     | Where                                                                                                      |
| ------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------- |
| Makers (names, marks, tiers, dealerships)                                | Lane 11's `packages/content/src/brands/makers.ts`                                                          |
| Maker looks (lights, grille, wheels, paints, cabin, badge finish, plate) | `packages/content/src/vehicle/makerLooks.ts` (Lane 19), in `docs/world/VEHICLE-MAKERS.md`                  |
| One spec per model                                                       | `packages/content/src/vehicle/models/<id>.ts`                                                              |
| Anchors, pure                                                            | `packages/content/src/vehicle/models/anchors.ts`                                                           |
| Procedural builders                                                      | `apps/client/src/world/vehicle/design/`                                                                    |
| Imported models, shipped                                                 | `apps/client/public/assets/vehicles/<id>/<id>.<lod>.glb`, textures `<id>.<map>.ktx2`                       |
| Sources as bought or downloaded, never shipped                           | `assets-src/vehicles/<id>/` with the licence text saved beside them                                        |
| Licence log                                                              | `ASSETS.csv` (every file), `CREDITS.md` (CC-BY)                                                            |
| Showroom harness                                                         | `apps/client/vehicles.html` (`?model=&view=&light=&angle=&detail=&paint=&lamps=`), left out of `build:web` |

**Intake** (Lane 23's script, Lane 19 runs it per model): re-pivot to §1, rename nodes
to §8, split the paint into one recolourable material, simplify to the three budgets,
meshopt + KTX2, write the anchors from the named nodes into the spec, log
`ASSETS.csv`, refuse a model with no licence on file.

## 8. Node and material names (imported and procedural alike)

```
vehicle                    the root, at the origin
├─ body                    one mesh per material (paint, trim, chrome, glass …)
├─ interior                seats, dash, wheel (near only)
├─ steer                   two-wheelers: fork, bars, front lamp, pivot on the steering axis
├─ wheel-front-left        pivot at the hub; children steer → spin (cars)
├─ wheel-front-right
├─ wheel-rear-left
├─ wheel-rear-right
├─ wheel-front / wheel-rear   two-wheelers
├─ door-<side>-<row>       pivot on the hinge line
├─ contact-shadow          a soft shadow card under the body
├─ lamp-head-left|right    empties for the maker's lamp drawing (see below)
├─ lamp-tail-left|right
├─ badge-front|rear        empties for the maker's badge
└─ plate-front|rear        empties for the plate
```

The anchor empties are what Lane 19's identity kit dresses (`dressVehicle`,
`docs/world/VEHICLE-MAKERS.md`): an empty's +Z points out of the skin, its +X is the
viewer's right, and its scale x and y are the part's width and height in metres.

Materials are named by surface, and the names are the contract: `paint` (the only one
recoloured), `glass`, `trim`, `chrome`, `rubber`, `rim`, `caliper`, `head`, `drl`,
`tail`, `brake`, `indicatorLeft`, `indicatorRight`, `reverse`, `plate`, `seat`,
`dash`, `screen`. No real badge, logo or word on any texture; plates carry a fleet
number only.

## 9. Runtime object

```ts
interface BuiltVehicle {
  group: Group; // the tree in §8
  design: VehicleModelSpec;
  detail: 'near' | 'mid' | 'far';
  anchors: VehicleAnchors; // also on group.userData.anchors
  materials: Record<Slot, Material>;
  wheels: { root: Group; steer: Group; spin: Group }[]; // anchor order
  triangles: number;
  meshes: number; // draw calls before instancing
}
```

`buildVehicle(spec, { detail, paint })` returns it for procedural models; the GLB
loader returns the same shape. Lane 12 drives `wheels[i].steer.rotation.y` and
`wheels[i].spin.rotation.x`, and calls `setVehicleLamps`. Nothing else is touched from
outside.

| Lane 12's existing field (`content/transit/vehicles.ts`) | Here                                                 |
| -------------------------------------------------------- | ---------------------------------------------------- |
| `length`, `width`, `height`                              | `dims.lengthM`, `widthM`, `heightM`                  |
| `axleAlong` (fraction of length)                         | `dims.frontAxleZ`, `rearAxleZ` (metres)              |
| `wheelRadius`                                            | `wheels[].radiusM`                                   |
| `topSpeedKph`                                            | `performance.topSpeedKph`                            |
| `colours`                                                | `paints` (maker paint names; hex from the maker)     |
| `priceMinor`                                             | stays Lane 12's, keyed by `id` (prices are gameplay) |
| `DRIVING.enterReachM`, `doorSpot`, `seatSpot`            | read `doors[].stand`, `seats[].hip`                  |

## 10. What each lane confirms

- **Lane 12:** the pivot (body middle, not the rear axle), +X as the left, the wheel
  rig (steer about Y, spin about X), the lamp call, and where prices live.
- **Lane 3:** hip, grips, feet, pedal axle and `lean` are enough for every seated and
  riding pose; the steering-wheel block for the driving pose.
- **Lane 25:** the showroom reads `name`, `maker`, `category`, `priceTier`, `paints`,
  `performance` and `dims` for its cards, and builds at `near`.
- **Lane 23:** the budgets and texture sizes in §7, the intake steps, and the file
  layout.
