# Vehicle audit, 14 December 2026 (Lane 30)

Step 1 of the founder's vehicle directive (`docs/refs/chat-prompts/2026-12-14-vehicle-collection-and-directives.md` §8): audit the vehicle code and engine as they stand, before anything is sourced or imported.

Written from the code on `claude/cloud-d-assets-vehicles` at `5b89d100`. Lane 19's draft had not landed on `origin/claude/cloud-a-city` (`6abe76dd`) when this was written: that branch has no vehicle file that differs from ours. When it lands, fold it in here.

## 1. What exists

| Part | Where | State |
| --- | --- | --- |
| Catalogue | `packages/content/src/transit/vehicles.ts` | 14 kinds (`VehicleKindId`): bicycle, scooter, motorcycle, compact, hatchback, sedan, family, suv, large-suv, pickup, van, delivery, coach, flagcar. Each is a box of dimensions, a wheel radius, a price in minor units and a colour list. 12 are for sale. |
| Models | `apps/client/src/world/transit/fleet.ts` (1,125 lines) | One procedural shape for every kind, scaled by the kind's numbers. Eight instanced meshes for the whole street (hull, cabin, glass, tyre, rim, arch, lamp, trim). Flat Lambert, faceted. |
| Traffic | `packages/sim/src/transit/traffic.ts`, `world/transit/Traffic.tsx`, `lanes.ts` | Deterministic lanes, gaps, junctions, stops for walkers. Works. Drawn from the same eight meshes. |
| Parked cars | `world/transit/parked.ts` | District dressing turned into fleet instances; the player's own row at the kerb outside Number 14. |
| Driving rule | `packages/sim/src/transit/driving.ts` | Throttle, brake, coast, reverse, steer that fades with speed, a two-circle bump test against buildings. Pure and tested (`driving.test.ts`). |
| Driving wire | `world/transit/DriveSeat.tsx`, `DrivePrompt.tsx`, `state/driving.ts`, `drivable.ts` | Walk to the driver's door, Get in, stick steers, brake pedal, Get out when stopped, the car stays where it was left for the session. Proved by `tests/e2e/driving.spec.ts`. |
| Ownership | `packages/sim/src/transit/owning.ts`, `state/garage.ts`, `apps/server/src/rooms/HouseRoom.ts` | `buyVehicle(kindId)` with a request id (no double charge), refusals with a written line, resale at 55%, a limit of three kept. Persisted locally; the server room has the same call behind a zod-checked intent. |
| Purchase screen | `screens/yard/ForecourtScreen.tsx`, `VehicleShot.tsx`, `public/vehicles/*.png` | List by group, inspect, confirm, pay, receipt, sell back. Proved by `tests/e2e/forecourt.spec.ts`. The picture is a pre-rendered PNG per kind. |
| Dealer as a place | The Short Lease on Market Row (`tests/e2e/dealer-door.spec.ts`) | A door and a counter that open the forecourt screen. No showroom floor with vehicles on it. |
| Studio | `world/transit/VehicleStudio.tsx` (`transit.html?show=vehicle`) | A developer turntable with five fixed views. Not a player showroom. |
| Old contract | `docs/VEHICLE-CONTRACT.md` (8 December) | The purchase seam between the catalogue and the screen. Still correct for money; says nothing about models. |
| Design | `docs/design/VEHICLES.md`, `docs/gameplay/PETS_AND_VEHICLES.md` | Lifecycle design from Lane 7. |

## 2. Measured against the directive

Looked at `docs/screens/vehicles/hatchback-quarter.png` and `gallery-motorcycle.png` beside `ref-stylised-city-street-car.jpg`, `ref-cruiser-bike-grand-tourer.jpg`, `ref-concept-hatch-ebike.jpg`, `ref-rainy-downtown-taxi-sportscar.jpg` and `ref-plaza-car.jpg`.

| His words | What the game has | Gap |
| --- | --- | --- |
| "Do not give all vehicles the same silhouette with different colours." | One hull, one cabin, one glasshouse, stretched per kind. | Every car is the same car at another size. The largest gap. |
| "Avoid box-shaped tyres, oversized wheels, poor proportions, flat windows, missing interiors and placeholder geometry." | Lathed tyres and spoked rims (good), a faceted wedge body, opaque dark glass, no interior at all. | Bodies are placeholder geometry. No interiors. Glass is a painted panel. |
| "Detailed motorcycle frames, seats, handlebars, suspension and wheels." | The two-wheeler is a hull box with a T-bar, a saddle box and a mudguard. | Not a motorcycle. No frame, fork, engine, exhaust, swingarm or lights worth the name. |
| "Convincing bodywork, paint, glass, metal and rubber materials." | `MeshLambertMaterial`, flat shaded, matte by design (8 December style). | No clearcoat paint, no reflective glass, no metal. |
| "Original fictional manufacturers, model names, badges." | Kinds are generic nouns ("Saloon", "Motorcycle"). | No makers, no model names, no badges. |
| "Rotate the vehicle through a complete 360-degree view… interior… paint… compare… specifications." | A PNG per kind on the forecourt card; a developer studio with five fixed cameras. | No showroom. (Owner: Lane 25 with Lane 5.) |
| "Car entry and exit animations. Character seating and correct driving position." | The raccoon is lerped onto a seat point in a `sit` pose. Doors do not exist. | No door, no entry or exit animation. (Owner: Lane 3.) |
| "Motorcycle mounting and dismounting. Correct riding poses and steering." | Same `sit` pose on the middle line; the seat height comes from the box (`wheelRadius + height × 0.6`), which puts a rider 0.32 m above the road. | No riding pose; seat point is not on a saddle. (Owners: Lane 3 for poses, Lane 12 for the seat read.) |
| "Steering, acceleration, braking and reversing. Working wheels." | All present and tested. Wheels spin by distance and the front pair steers. | None for cars. A two-wheeler does not lean. |
| "Parking, ownership and vehicle storage." | Kerb outside the home door; position remembered for the session only (`keptAt: 'home-kerb'`). | No garage, car park, rack or persistent parking place. (Owner: Lane 12.) |
| "Dealership purchasing and vehicle selection." | Works end to end through the real wallet, one dealer. | Selection is by kind, not by model; colour cannot be chosen (the first of the kind's colours is taken). |
| "Distant traffic should not consume the same resources as a vehicle the player is inspecting." | One tier for everything, with small parts dropped past 34 m and nothing drawn past 140 m. | There is no close tier to drop from. The instanced fleet is a good far tier and should stay as one. |
| "Establish a repeatable asset pipeline." | No vehicle glTF has ever been loaded. `ASSETS.csv` has no vehicle mesh. | No pipeline. (With Lane 34 and Lane 23.) |

## 3. What is worth keeping

- **The whole gameplay spine.** Purchase, ownership, the kerb, getting in, driving, parking and getting out all work in the running game and have end-to-end tests. The directive says "do not replace working game systems unnecessarily"; none of it needs replacing.
- **The instanced fleet as the far tier.** Eight draw calls for a street of traffic is the right cost for vehicles nobody is inspecting. It becomes LOD 2 in the new contract.
- **The purchase contract of 8 December** for everything about money.
- **The wheel work** (lathed tyre, separate rim, spin by distance, steer easing).

## 4. What has to change

1. **A model is not a kind.** The catalogue needs a second layer: a _model_ (maker, name, class, price class, its own geometry and anchors) that plays as a _kind_ (the physics and ownership numbers the sim already has). `docs/design/VEHICLE-CONTRACT.md` defines it.
2. **A close tier.** Owned and inspected vehicles need real bodies: lofted panels, flush glass you can see through, an interior, lamps, mirrors, seams, detailed wheels, clearcoat paint. Built to one node-naming contract so a sourced glTF and our own modelling are interchangeable.
3. **Anchors come from the model.** Seat, door, grips and footpegs must be read from the model, not derived from the box. Today `seatSpot`/`seatHeight` use fractions of the kind's box.
4. **Model and colour on the ownership record.** `OwnedVehicle` has `kindId` and `colour`; it needs `modelId`. The forecourt needs a colour choice.
5. **Two-wheelers.** Lean in corners, a stand when parked, a riding pose.
6. **Budgets.** `tests/e2e/driving.spec.ts` holds the street to 40 draw calls with a fleet vehicle. A close-tier vehicle costs draw calls of its own; Lane 23 needs to set the street's budget for one to three of them.

## 5. Who owns each gap

| Gap | Owner |
| --- | --- |
| Models, makers, names, the contract, the pipeline, the shortlist | Lane 30 |
| Design language and traffic models | Lane 19 |
| `modelId` on the record, colour choice at purchase, seat read from anchors, lean, parking places, garage | Lane 12 |
| Door entry and exit, seated and riding poses | Lane 3 |
| 360° showroom and purchase card | Lane 25 with Lane 5 |
| Close versus far budgets, LOD switch distances | Lane 23 |
| Dealerships as places with vehicles on the floor | Lane 11 |
| Intake script | Lane 34 with Lane 23 |
