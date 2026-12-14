# The vehicle makers of ROOMATE (Lane 19, 14 December 2026)

**Draft.** The collection programme (shortlist, contract, pipeline, expansion) moved to
Lane 30 on Cloud D by the founder's ruling. Lane 19 keeps the makers' look and design
language and builds its own traffic models to Lane 30's contract.

Six invented makers make every vehicle in the world. The data is
`packages/content/src/vehicle/makers.ts`; the object contract is
`docs/design/VEHICLE-CONTRACT.md`. Every name is checked against real makers and model
names by `packages/content/src/vehicle/makers.test.ts` and registered in
`docs/world/NAMING.md`. We take the excitement of the great makers, never a shape, a
badge, a grille or a name. The marks are drawn as polygons in a unit square and shown
by the showroom at `vehicles.html?view=marks`.

| Maker        | Builds                                                            | Tier  | Who buys one                                    | Mark                                             | Lights                                                                          | Grille                                        | Wheel                                    |
| ------------ | ----------------------------------------------------------------- | ----- | ----------------------------------------------- | ------------------------------------------------ | ------------------------------------------------------------------------------- | --------------------------------------------- | ---------------------------------------- |
| **Solenne**  | Luxury saloons, executive cars                                    | high  | The Boss; anyone arriving somewhere at night    | A crescent over a short level line               | `blade`: one thin bar with a hook at the outer end, a light bar across the boot | Wide, low, framed, a field of small crescents | Ten thin polished spokes                 |
| **Torvane**  | Sports cars, supercars                                            | high  | The top of the money ladder                     | Two forward-leaning bars, sheared apart          | `split-slash`: two short slashes per lamp                                       | None above the bumper; one wide low intake    | Five split spokes, a turbine twist, dark |
| **Ironbark** | Four-by-fours, pickups                                            | mid   | Hillcrest families; anyone who goes off the map | Three staggered strata in a rounded frame        | `square-bar`: a square lamp with a bar across                                   | Three heavy horizontal bars                   | Six broad dark spokes                    |
| **Oriel**    | Family cars, compacts, hatchbacks; the taxi base                  | mid   | Most of the city                                | A bay window, three panes                        | `round-pair`: soft rounded lamps with rings                                     | A slim slot and a mesh below                  | A near-flat aero disc                    |
| **Ostler**   | Vans, delivery vans, buses, ambulances, fire engines, police vans | entry | Fleets and services                             | A horseshoe, open at the top, with a yoke across | `tall-block`: tall stacked lamps                                                | A big square honeycomb                        | Pressed steel, eight holes               |
| **Kavra**    | Motorbikes, scooters (and bicycles until a cycle maker is needed) | mid   | The Rider; couriers                             | Two quick slashes and a dot                      | `split-slash`                                                                   | —                                             | Five split spokes                        |

## Design language, in one line each

- **Solenne:** long bonnet, formal glasshouse, chrome round the glass, a quiet face. Clearcoat paint in deep, smoky colours; tan cabins.
- **Torvane:** low and wide, cabin pushed forward, a wedge nose, the engine behind the seats on the supercar. Solid reds, silvers and teals; black cabins with gold stitching.
- **Ironbark:** upright, square shoulders, black arch cladding, real ground clearance. Earth colours.
- **Oriel:** friendly, rounded, honest; big glass for a family to see out of. Pastel and everyday colours.
- **Ostler:** working shapes: tall, flat-sided, tough bumpers; fleet white, overcast grey and navy, carried in service colours by the city's services (care, civic and fire marks from `VEHICLES.md` §4.2).
- **Kavra:** exposed frames, tanks and forks, never a box; scarlet, asphalt, volt yellow, ice.

## The identity kit: dressing any model as one of our makers

Lane 30 sources the collection; Lane 19 owns how each maker looks. The kit applies a
maker's look to **any model that meets `docs/design/VEHICLE-CONTRACT.md`**, sourced or
built in code.

### Data (`packages/content`)

| Table                         | File                  | What it holds                                                                                                                                                                                                                                                           |
| ----------------------------- | --------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `VEHICLE_MAKERS`, `makerById` | `vehicle/makers.ts`   | Per maker: name, tagline, tier, mark polygons, mark colour, light signature, grille, wheel style, rim and caliper colours, trim colour, paints (name, hex, finish, premium), cabin colours, `badge` finish and size front and rear, `plate` style, `upholstery`, lineup |
| `PAINT_FINISHES`              | `vehicle/identity.ts` | Base coat per finish: `solid`, `metallic`, `pearl`, `matte` (metalness, roughness)                                                                                                                                                                                      |
| `PAINT_COAT`                  | `vehicle/identity.ts` | Lacquer per tier: `entry` none, `mid` clearcoat 0.8 at 0.09, `high` clearcoat 1 at 0.035, with a roughness floor                                                                                                                                                        |
| `PLATE_STYLES`                | `vehicle/identity.ts` | `private`, `fleet`, `service`, `square` (two-wheelers): field, ink, border, size. A fleet number only, never a word                                                                                                                                                     |
| `UPHOLSTERY`                  | `vehicle/identity.ts` | `leather`, `suede`, `cloth`, `vinyl`: roughness and sheen                                                                                                                                                                                                               |

### Client (`apps/client/src/world/vehicle/design/`)

```ts
// Dress a loaded model as a maker. Returns lamp materials for setVehicleLamps.
dressVehicle(root: Object3D, maker: VehicleMaker,
             { detail: 'near' | 'mid' | 'far', paint?: MakerPaint, plate?: string }): DressedVehicle

// Light it (also works on a procedural car from buildVehicle).
setVehicleLamps(target, { lights, brake, indicator: 'none' | 'left' | 'right' | 'hazard',
                          blinkOn, reverse })

// The pieces, for anyone building their own:
vehicleMaterials(maker, paint, detail, plateText)   // materials.ts: every surface, by name
badgeGeometry(maker, sizeM, solid); badgeSlot(finish) // identity/badge.ts
lampDrawing(signature, 'head' | 'tail', wM, hM)      // identity/signatures.ts: the cluster parts
signatureMask(signature, end, slots, aspect, size?)  // identity/mask.ts: an emissive mask texture
buildWheel(dims, wheelStyle, materials, detail, facing) // wheel.ts: the maker's wheel, if a model's own is replaced
plateTexture(text, PLATE_STYLES[style])              // textures.ts
```

What `dressVehicle` does:

1. **Swaps materials by name.** Every material named for a surface in the contract (§8:
   `paint`, `glass`, `trim`, `chrome`, `rim`, `caliper`, `seat`, `dash`, `plate`, `head`,
   `drl`, `tail`, `brake`, `indicatorLeft`, `indicatorRight`, `reverse` …) becomes the
   maker's. A material with no name is matched by its mesh's name. A single `indicator`
   material is split left and right by which side of the car its mesh is on. Anything
   else is left as the model made it.
2. **Lays the maker's parts on anchor empties.**
   - `lamp-head-left|right`, `lamp-tail-left|right`: the maker's light signature as
     thin layered decals, each part on its own lamp material, so head, running lights,
     tail, brake, reverse and each indicator switch separately. Far away a lamp is one
     shape.
   - `badge-front`, `badge-rear`: the mark, as a thin solid near and a flat shape at
     mid; chrome, dark chrome, or a lit insert that glows with the running lights
     (Solenne's front, Kavra's tank).
   - `plate-front`, `plate-rear`: the maker's plate style with a fleet number.

   An empty's +Z points out of the skin and its +X is the viewer's right; its scale x
   and y are the part's width and height in metres. The drawing's outer edge always
   points to the car's side.

3. **Returns** the materials and the added decal groups.

For a sourced lamp lens that already has UVs across its face, use `signatureMask` as
the lens material's `emissiveMap` instead of decals.

Tested by `identity/dress.test.ts`: all six makers on a stand-in sourced model, lamps
switching, the far level, and the masks. Seen at `vehicles.html?view=identity` (front
row above, rear row below; `&light=night&lamps=left|brake`) and
`vehicles.html?view=marks`. Shots: `docs/screens/vehicles/lane19-identity-*.jpg`.

## Lineup so far

| Model                | Category                          | Status                                   |
| -------------------- | --------------------------------- | ---------------------------------------- |
| Solenne **Nocturne** | Luxury saloon, 5.18 m             | Built in code, three LODs; being refined |
| Solenne **Ledger**   | Executive four-door coupe, 4.96 m | Built in code, three LODs; being refined |

The rest of the lineup follows the collection programme in `docs/LANES.md`: a sourced
shortlist first, then one car, one superbike and one scooter proven in the running game,
then category by category.

## Never

- A real maker's name, model name, badge, grille shape or light signature.
- A word on a vehicle other than a fleet number on its plate.
- Two models that are one shape in two colours.
