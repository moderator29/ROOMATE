# The vehicle contract: Lane 30's continuation (14 December 2026, late night)

`docs/design/VEHICLE-CONTRACT.md` is Lane 19's draft (on `claude/cloud-a-city` at `c5fe9547`; it reaches this branch through the main coordinator's merge). Lane 30 owns the programme now and continues that file here, **under its own section numbers**, so the two merge without a conflict. When both are on one branch these sections are folded into the draft and this file goes.

What Lane 19's draft says stands unless a section below changes it. The money rules stay in `docs/VEHICLE-CONTRACT.md` (8 December).

## §1, confirmed: axes and pivot

Confirmed as drafted: metres, +Y up, **+Z forward, +X the left-hand side**, origin on the road under the middle of the body's length. It is also what the sim already collides with (`driving.ts` takes the kind's box about its centre).

## §2, changed: makers, and a model plays as a kind

- **Makers.** By the main coordinator's ruling the only maker list is Lane 11's, `packages/content/src/brands/makers.ts`: Pebble, Everyway, Wrenmoor, Ironvale, Halcyra, Arrowmere, Kestrava; Nippa, Hushride, Gravelle, Longstroke, Sabrecut. `maker` in the record is one of those ids, the model id starts with it, and the model is drawn to that maker's `design` (language, cues, light signature). `packages/content/src/vehicle/makers.ts` is retired.
- **`playsAs`.** Each model names the gameplay kind (`VehicleKindId`, `content/transit/vehicles.ts`) it drives as. The sim, the wallet and the garage keep working on kinds; nothing in `packages/sim` changes when a model is added. A model must be within 8% of its kind's length and width, or it needs a new kind from Lane 12.
- **Until the garage record carries a model id**, one model stands for a kind (`collectionModelForKind`), and buying the kind buys that model. `modelId` on `OwnedVehicle` and on the buy intent is asked of Lane 12 (§10).
- Lane 30's data for this is `packages/content/src/vehicle/collection.ts` (`CollectionModel`): id, maker, name, segment (Lane 11's `MakerSegment`), `playsAs`, size, wheelbase, wheel radii, paints, showroom specs and the anchors of §4 as plain points. It is deliberately small; when Lane 19's `VehicleModelSpec` lands on this branch the two are made one record, with `playsAs` added to it.

## §4, added: how the seat is read today

`DriveSeat` (Lane 12) places the raccoon from the kind's box (`seatSpot`, `seatHeight`). For a model, the seat is `seats[0].hip` (in Lane 30's data, `anchors.seatDriver`): `seatFrameOf(model, pose)` in `apps/client/src/world/vehicles/seat.ts` turns it into the world-space rest frame the rig takes. The change in `DriveSeat` is one branch: a kind with a model uses the model's seat.

## §7, settled: one budget table

Lane 23's figures are the base (`vehicleBudgets.ts`, `docs/perf/BUDGETS.md`, Cloud B). Lane 19's near/mid/far of 16,000/4,000/800 are replaced by them. Distances are Lane 19's.

| Tier                      | Used                                                             | Car    | Motorbike or scooter | Bicycle |
| ------------------------- | ---------------------------------------------------------------- | ------ | -------------------- | ------- |
| **Hero**                  | The showroom and the purchase render only                        | 50,000 | 25,000               | 12,000  |
| **LOD 0, near**           | Inside 14 m: the player's own vehicle, the one beside the camera | 10,000 | 5,000                | 2,500   |
| **LOD 1, mid**            | 14 to 45 m                                                       | 3,000  | 1,500                | 750     |
| **LOD 2, far / stand-in** | Beyond 45 m and all traffic; instanced                           | 600    | 300                  | 150     |

The car column is Lane 23's "mid car" exactly. The two-wheel columns are a half and a quarter of it, the ratio Lane 19's draft used; Lane 23 is asked to confirm or replace them. Showroom scene as a whole: 60 draw calls, 160,000 triangles, 96 MB (Lane 23).

Textures per vehicle, from Lane 19's draft and unchanged: 1024² at near, 512² at mid, palette colours only at far, KTX2.

In code: `buildVehicle(id, { tier: 'hero' | 'near' })` and `loadVehicle` (§9a) both return a `BuiltVehicle`; `measureVehicle` returns triangles and draw calls; `apps/client/src/world/vehicles/budgets.test.ts` fails a model that passes its column. The far tier is the instanced fleet that exists today (`world/transit/fleet.ts`, eight draw calls for a whole street). A mid tier is produced by the intake for sourced models; the stand-ins do not have one.

## §8, confirmed with one addition: node names

Node and material names are as Lane 19 drafted (`body`, `interior`, `steer`, `wheel-front-left`, … hyphenated; materials by surface). One addition for sourced models:

- A model may ship **one** wheel mesh named `wheel-proto` and empty locators at each `wheel-*` node. The loader instances the prototype under each locator. Most sourced vehicles have four identical wheels, and this keeps their download small.

Minimum a sourced model must have to load: `body` with a material named `paint`; every `wheel-*` node the record lists, origin at the hub; `steer` for a two-wheeler. Everything else is optional and the loader says what it did not find.

## §9a, added: the swap-in seam

One runtime module, `apps/client/src/world/vehicles/`, is the only place a hero vehicle is made:

| Call                                                         | Does                                                                                                                                                                                          |
| ------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `buildVehicle(modelId, { tier, paint })`                     | Returns a `BuiltVehicle` from the model's `source`                                                                                                                                            |
| `loadVehicle(url, model, { tier, paint })`                   | Loads a glb that follows §8 into the same `BuiltVehicle`: finds the wheels, the steering group, the lamps and the paint by name; falls back to the record's anchors for anything unnamed      |
| `poseVehicle(built, { spin, steer, lean, parked, braking })` | The only way anything outside moves a vehicle's parts: wheels roll, front wheels or the `steer` group turn, a two-wheeler leans about the road line, the stand comes down, the tail brightens |
| `setPaint(built, colour)`                                    | The showroom's paint swap                                                                                                                                                                     |
| `measureVehicle(built)`                                      | Triangles and draw calls                                                                                                                                                                      |
| `<HeroVehicles />`                                           | Draws the player's own vehicles on the street from the same poses the fleet is given                                                                                                          |

A model's `source` is `{ kind: 'stand-in' }` or `{ kind: 'glb', path }`. Swapping an approved mesh in is changing that one field; no consumer changes.

**The stand-ins.** Until three sourced models are approved, the proof runs on Lane 30's own stand-in models (`build/car.ts`, `build/superbike.ts`, `build/scooter.ts`), built to this contract. By the main coordinator's ruling procedural vehicles do not pass the gate; they are there so the seam, the anchors and the gameplay can be proved now, and each is replaced by its approved glb.

## §9b, added: the register and the intake

- Candidates go to Lane 34's gallery register through `assets/gallery/inbox/lane30-batch-NN.json`, with previews under `assets/gallery/candidates/<id>/`. Lane 30 sets Discovered, Shortlisted or Rejected. **Only the main coordinator approves.**
- An approved model is taken in by Lane 34's `pnpm assets:intake`: re-pivot to §1, rename to §8, isolate `paint`, simplify to §7, meshopt and KTX2, write anchors from named nodes, log `ASSETS.csv` (and `CREDITS.md` for CC-BY).
- Lane 30 adds the vehicle checks: no real maker's design copied closely enough to be recognised; no badge, word or plate text in any texture; every tyre within 5 mm of the road; shot in the harness from front, rear, both sides, top and inside at the four playing sizes, with close crops of wheels, lights, glass, interior and paint, and looked at beside the references.

## §10, added: asked of each lane

- **Lane 12:** `modelId` on `OwnedVehicle` and the buy intent (still an id and nothing else); a paint choice at purchase; `DriveSeat` to read the model's seat (done as a small branch in this lane's proof; yours to keep or rewrite); the street's draw-call ceiling with one to three hero vehicles on it (`driving.spec.ts` holds 40).
- **Lane 3:** the riding and seated poses against `hip`, `grips`, `feet`; door entry and exit. Until then the rider uses the existing `sit` pose at the hip. That is a stated placeholder.
- **Lane 23:** confirm the two-wheel and bicycle columns of §7.
- **Lane 25 with Lane 5:** the showroom builds through `buildVehicle(id, { tier: 'hero' })`, `setPaint` and the record; it does not build meshes of its own.
- **Lane 19:** the look table keyed by Lane 11's maker ids, so each sourced model is finished (paint, light signature, brightwork) in its maker's language.
