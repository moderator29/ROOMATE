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
