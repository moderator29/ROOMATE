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

**Lane 23's table is the one table**: `packages/content/src/perf/vehicleBudgets.ts` (`VEHICLE_BUDGETS`, `VEHICLE_TIER`, `SHOWROOM_BUDGET`), written up in `docs/perf/BUDGETS.md`. Lane 19's near/mid/far of 16,000/4,000/800 is replaced by it. Nothing here repeats the numbers as a second source; this is a reading of that file on 14 December.

| Class                    | Hero   | LOD 0  | LOD 1 | LOD 2 | Materials (hero / LOD 0) |
| ------------------------ | ------ | ------ | ----- | ----- | ------------------------ |
| Car                      | 50,000 | 10,000 | 3,000 | 600   | 8 / 4                    |
| Large (pickup, van, bus) | 60,000 | 14,000 | 3,500 | 800   | 8 / 4                    |
| Motorcycle               | 40,000 | 8,000  | 2,000 | 400   | 6 / 3                    |
| Scooter                  | 25,000 | 6,000  | 1,500 | 300   | 5 / 3                    |
| Bicycle                  | 20,000 | 5,000  | 1,200 | 250   | 4 / 2                    |

Triangles. Hero is the showroom and the purchase render only. The distance bands and how many vehicles may be at each level are per device tier in `VEHICLE_TIER` (mid tier: 25 m, 60 m, 150 m; four at LOD 0). The showroom scene as a whole: 60 draw calls, 160,000 triangles, 96 MB.

(The first version of this section derived the two-wheel columns as half of the car's, before Lane 23's file had reached this branch. The file's own figures above replace that.)

In code: `buildVehicle(id, { tier: 'hero' | 'near' })` and `loadVehicle` both return a `BuiltVehicle`; `near` is LOD 0. `measureVehicle` returns triangles, draw calls and materials, and `apps/client/src/world/vehicles/budgets.test.ts` holds every model to `VEHICLE_BUDGETS` for its class. LOD 2 is the instanced fleet that exists today (`world/transit/fleet.ts`, eight draw calls for a whole street). LOD 1 is produced by the intake for sourced models; the stand-ins do not have one.

**Lamps count.** Ruled by the main coordinator: head and tail lamps count against the material figure. A vehicle's lamps are therefore one slot, `lamps`: one unlit material for every lamp on the vehicle, told apart by vertex colour on our own models and by one emissive atlas on a sourced one. The brake lamp brightens through that colour or that atlas, never through a material of its own. A near-tier car is then four materials (paint, glass, trim, lamps) and a near-tier two-wheeler three (paint, trim, lamps; a screen is clear glass at hero and smoked trim at LOD 0). The stand-ins are built this way and the budgets test holds it.

## §8, confirmed with one addition: node names

Node and material names are as Lane 19 drafted (`body`, `interior`, `steer`, `wheel-front-left`, … hyphenated; materials by surface). One addition for sourced models:

- A model may ship **one** wheel mesh named `wheel-proto` and empty locators at each `wheel-*` node. The loader instances the prototype under each locator. Most sourced vehicles have four identical wheels, and this keeps their download small.

**What the intake must preserve.** Lane 23's intake (`pnpm asset:intake`) cleans, simplifies and compresses; it must not rename, merge or flatten any of these, at any LOD, because the runtime finds them by name:

| Kept exactly                                                                                                               | Why                                                                                 |
| -------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| Nodes `body`, `interior`, `steer`, `stand`, every `wheel-*` (and `wheel-proto`), every `door-*`, and `brake` under a wheel | Posed by `poseVehicle`; a merged wheel cannot roll and a merged `steer` cannot turn |
| The origin and local axes of each of those nodes (hub centres, the steering axis as `steer`'s local Y, hinge lines)        | They are the pivots                                                                 |
| Material names `paint`, `glass`, `lamps` (or `head` and `tail` before atlasing)                                            | `paint` is recoloured, `glass` and `lamps` are given our own slots                  |
| Empty anchor nodes (`seat-*`, `grip-*`, `foot-*`, `door-*-stand`, `badge-*`, `camera-interior`)                            | Written into the record at intake, then read by Lanes 12, 3 and 25                  |

Meshes inside one named node, with one material, may be merged freely. Simplification must not move a tyre's lowest point more than 5 mm from the road.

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

A model's `source` is `{ kind: 'stand-in' }` or `{ kind: 'glb', path }`. A glb is loaded through Lane 23's client loaders (`useAssetGLTF`, `useKtx2`) once they are on this branch; today `loadVehicle` uses three's plain `GLTFLoader`, which reads neither meshopt nor KTX2, and is the one line to change. Swapping an approved mesh in is changing that one field; no consumer changes.

**The stand-ins.** Until three sourced models are approved, the proof runs on Lane 30's own stand-in models (`build/car.ts`, `build/superbike.ts`, `build/scooter.ts`), built to this contract. By the main coordinator's ruling procedural vehicles do not pass the gate; they are there so the seam, the anchors and the gameplay can be proved now, and each is replaced by its approved glb.

## §9b, added: the register and the intake

- Candidates go to Lane 34's gallery register through `assets/gallery/inbox/lane30-batch-NN.json`, with previews under `assets/gallery/candidates/<id>/`. Lane 30 sets Discovered, Shortlisted or Rejected. **Only the main coordinator approves.**
- An approved model is taken in by Lane 34's `pnpm assets:intake`: re-pivot to §1, rename to §8, isolate `paint`, simplify to §7, meshopt and KTX2, write anchors from named nodes, log `ASSETS.csv` (and `CREDITS.md` for CC-BY).
- Lane 30 adds the vehicle checks: no real maker's design copied closely enough to be recognised; no badge, word or plate text in any texture; every tyre within 5 mm of the road; shot in the harness from front, rear, both sides, top and inside at the four playing sizes, with close crops of wheels, lights, glass, interior and paint, and looked at beside the references.

## §9c, added: where a player sees a model

Ruled by the main coordinator: the chosen model shows on the Forecourt and in the 360° showroom as **player surfaces** in normal play, on Lane 25's identity and Lane 5's v2 kit. `collection.html` stays the developer and budget-probe harness.

- **Buying** is the server's `buyVehicle` intent (Lane 12 is wiring the Forecourt to it): an id and nothing else on the wire, the result drawn from what the server returns. Lane 30 builds no client-side purchase result.
- **The showroom** is a real screen that builds its vehicle through `buildVehicle(id, { tier: 'hero' })` and repaints through `setPaint`.
- **"Your things"** on the phone (Cloud E, Lane 35) lists owned vehicles from the server's records. Lane 30 supplies a thumbnail per model and paint through the gallery's preview pipeline (`pnpm assets:preview`): `apps/client/public/vehicles/models/<model-id>--<paint-id>.webp`, 512 by 320, the three-quarter view on a transparent ground, plus `<model-id>.webp` in the model's first paint.

## §10, added: asked of each lane

- **Lane 12:** `modelId` on `OwnedVehicle` and the buy intent (still an id and nothing else); a paint choice at purchase; `DriveSeat` to read the model's seat (done as a small branch in this lane's proof; yours to keep or rewrite); the street's draw-call ceiling with one to three hero vehicles on it (`driving.spec.ts` holds 40).
- **Lane 3:** the riding and seated poses against `hip`, `grips`, `feet`; door entry and exit. Until then the rider uses the existing `sit` pose at the hip. That is a stated placeholder.
- **Lane 23:** whether the two lamp materials count against the material figure (§7); the street's draw-call ceiling with owned vehicles on it. The showroom line-up for the budget probe is `/collection.html?at=showroom`.
- **Lane 25 with Lane 5:** the showroom builds through `buildVehicle(id, { tier: 'hero' })`, `setPaint` and the record; it does not build meshes of its own.
- **Lane 19:** the look table keyed by Lane 11's maker ids, so each sourced model is finished (paint, light signature, brightwork) in its maker's language.
