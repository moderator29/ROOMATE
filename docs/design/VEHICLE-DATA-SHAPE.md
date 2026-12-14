# The vehicle data shape

Owner: Lane 12 (vehicles, traffic, parking, the driving lifecycle).
Users: Lane 19 (vehicle design), Lane 3 (animations and the vehicle camera), Lane 21 (signals and kerbs), Lane 14 (buses on routes), Lane 5 (the dealership screen), Lane 23 (budgets).
Version: **1**, 14 December 2026. Code: `packages/content/src/vehicle/shape.ts`.

Every vehicle in the game says the same things about itself: how big it is, where its wheels are, where a raccoon stands to get in, what door opens and how, where they sit, where the lights are. The fleet draws from it, the traffic sizes its gaps from it, and the driving lifecycle walks a raccoon to a door, opens it and seats them from it. A vehicle that passes `checkVehicleShape` works in all of those without anybody touching Lane 12's code.

The version goes up only when a field changes meaning. A new optional field does not change it.

## 1. Vehicle space

- Metres.
- The origin is **on the road under the middle of the body**: half way along, half way across.
- **+Z is the nose. +X is the vehicle's own left. +Y is up.** This is also glTF's convention (an asset faces +Z), so a model exported the usual way needs no rotation.
- A vehicle placed in the world with facing 0 points its nose along world +Z. That is the angle `MoverState.facing` carries.
- The driver sits on the left (+X).

## 2. The fields

```ts
interface VehicleShape {
  version: 1;
  kindId: VehicleKindId;
  dimensions: VehicleDimensions;
  wheels: ShapeWheel[];
  seats: ShapeSeat[];
  entries: EntryAnchor[];
  lights: LightAnchor[];
  steering: ShapePoint; // middle of the steering wheel or handlebar
}
```

### Dimensions

| Field                       | Meaning                                                                     |
| --------------------------- | --------------------------------------------------------------------------- |
| `length`, `width`, `height` | The body's box: nose to tail, flank to flank without mirrors, road to roof. |
| `wheelbase`                 | Front axle to rear axle.                                                    |
| `trackFront`, `trackRear`   | Tyre centre to tyre centre across each axle; 0 on a two-wheeler.            |
| `wheelRadius`               | To the tread.                                                               |
| `groundClearance`           | The underside between the wheels, above the road.                           |

`length` and `width` must match the kind's entry in `VEHICLE_KINDS` (`packages/content/src/transit/vehicles.ts`): the traffic gaps, the parking bays and the shadow are sized from those.

### Wheels

One per wheel: `axle` (0 is the front), `side` (`left`, `right`, `centre` on a two-wheeler), `hub` (the middle of the hub; its height **is** the radius, so the tyre is on the road), `radius`, `width`, `steers`.

The fleet spins each wheel by the metres covered and turns the steering ones. A model's wheel pivots must be at these hubs.

### Seats

One per place: `id`, `role` (`driver`, `passenger`, `rider`, `pillion`), `pose` (`drive`, `sit`, `ride`, `pedal` — Lane 3's animation set), and `hip`, the point the raccoon's pelvis sits on. Seat ids: `driver`, `front-passenger`, `rear-left`, `rear-right`, `rider`, `pillion`. A vehicle has exactly one `driver` or `rider`.

### Entries

A way in: `id`, `side`, `stand` (on the road beside the vehicle, where the walk to it ends), `door` (or `null` on a bicycle or motorbike), and `seats` (the seat ids it reaches, nearest first; empty for a load door).

A door is `hinge` (the foot of its front edge), `width`, `height`, `swing` and `open`:

- `hinge`: swings out on a vertical hinge at the front edge; `open` is radians.
- `slide`: slides back along the flank, a van's load door; `open` is metres.
- `fold`: a bus's folding leaf; `open` is the share of its width it folds into.

Entry ids: `front-left`, `front-right`, `rear-left`, `rear-right`, `load`, `passenger-1`, `passenger-2`, `mount`.

### Lights

One per lens: `role` (`head`, `tail`, `brake`, `indicator`, `reverse`, `sign`), `side`, `at` (the middle of the lens on the body's surface), `facing` (`front`, `rear`, `up`) and `size` (about how big across, for a glow or a flare). On most cars `brake` is the tail lamp's own lens, lit brighter, and sits at the same point. Every vehicle has at least one head, tail and brake light; every car has a left and a right of each, and indicators both sides.

## 3. Two ways to add a vehicle

**A. A design on the sheet (the base set).** Add a kind to `VEHICLE_KINDS` and a `CarBody` or `TwoWheelBody` to `VEHICLE_BODIES` (`packages/content/src/vehicle/bodies.ts`). The client lofts the body from the lines, and `vehicleShape(id)` works out every anchor from the same data, so they can never disagree. The `access` block says where the doors are and whether there is a back row.

**B. A modelled vehicle (Lane 19's makers, heroes, emergency vehicles).** Deliver:

1. A kind in `VEHICLE_KINDS`, with the same length and width as the model.
2. A `VehicleShape` object written out by hand for it, beside the maker data, that passes `checkVehicleShape`.
3. A GLB through Lane 23's intake (meshopt, KTX2), in vehicle space, with these node names:
   - `body`, with materials named `paint` (takes the instance colour), `trim`, `chrome`, `interior`, `rubber`;
   - `glass`;
   - one node per lamp lens: `lamp-head-left`, `lamp-tail-right`, `lamp-indicator-front-left`, `lamp-indicator-rear-right`, `lamp-reverse-left`, `lamp-sign`, and so on, so the lamp shader can light each by role;
   - `wheel-0-left`, `wheel-1-right` ... pivoted at the hub, the axle along X;
   - `door-front-left` ... pivoted at the hinge;
   - `steering`, pivoted at its middle;
   - a `far` copy of `body`, `glass` and the lamps for the distance shell.

   The pivots must sit on the anchors in the shape. The GLB loader into the fleet is Lane 12's, built when the first model lands; the names above are fixed now so the model can be made to them.

## 4. Budgets

From `docs/design/VEHICLES.md` §4.4: a near model under 6,000 triangles for a car and 10,000 for a bus or fire engine, a far model under 800. Wheels are separate and shared by every vehicle. `apps/client/src/world/vehicle/geometry/catalog.test.ts` holds the base set to these.

## 5. What reads each field

| Field        | Read by                                                                                                   |
| ------------ | --------------------------------------------------------------------------------------------------------- |
| `dimensions` | traffic gaps and stop lines (`packages/sim`), parking bays, the shadow pad, the vehicle camera's distance |
| `wheels`     | the fleet's wheel batch: spin and steer                                                                   |
| `seats`      | the lifecycle: where the raccoon is seated and in which pose; the camera's eye in the driving view        |
| `entries`    | the lifecycle: the walk-to point, the door animation, which seat                                          |
| `lights`     | the lamp shader (state per role); Lane 2's night glows; Lane 21's wet-road reflections                    |
| `steering`   | the paws on the wheel (Lane 3's driving pose)                                                             |

## 6. The check

`checkVehicleShape(shape)` returns every problem as a sentence, and nothing when the shape is fit to drive. It checks that the wheels are on the road and inside the body, that one wheel steers, that there is exactly one driving seat, that every seat is inside the body and reachable by an entry, that every entry stands on the road outside the body, that every door can open, that the head, tail and brake lights exist and face the right ends, and that left is left. `packages/content/src/vehicle/shape.test.ts` runs it on the whole base set.
