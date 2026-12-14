# How the city's vehicle makers look (Lane 19, 14 December 2026)

**Who owns what.** The makers are Lane 11's brand bible:
`packages/content/src/brands/makers.ts` and `docs/world/BRANDS.md` (names, tiers,
segments, badges, dealerships). Lane 30 owns the vehicle collection: the sourcing, the
contract (`docs/design/VEHICLE-CONTRACT.md`), the pipeline, the first proof. **Lane 19
owns how each maker looks on a vehicle** — the light signature, grille, wheels, paint,
cabin, badge finish and plate — and its own traffic models, built to Lane 30's
contract. Lane 19's first six maker names were retired on 14 December, late night, and
folded into the bible's makers (`docs/DECISIONS.md`).

## One look per maker

From `packages/content/src/vehicle/makerLooks.ts`. Each answers the design language and
light line the bible gives the maker. The clearcoat tier follows the bible's market tier
(affordable: plain lacquer; middle: clearcoat; premium and extreme: full clearcoat).

| Maker (bible) | Tier       | Lights        | Grille           | Wheel       | Badge (front/rear) | Plate   | Cabin   |
| ------------- | ---------- | ------------- | ---------------- | ----------- | ------------------ | ------- | ------- |
| Pebble        | affordable | `round-pair`  | slot             | aero disc   | chrome / chrome    | private | cloth   |
| Everyway      | affordable | `square-bar`  | honeycomb        | steel       | chrome / chrome    | fleet   | vinyl   |
| Wrenmoor      | middle     | `split-slash` | slot             | multi-spoke | chrome / chrome    | private | cloth   |
| Ironvale      | middle     | `square-bar`  | bar stack        | six chunky  | dark / dark        | private | leather |
| Halcyra       | premium    | `blade`       | crescent lattice | multi-spoke | lit / chrome       | private | leather |
| Arrowmere     | premium    | `split-slash` | intake           | split five  | dark / dark        | private | suede   |
| Kestrava      | extreme    | `split-slash` | intake           | split five  | lit / dark         | private | suede   |
| Nippa         | affordable | `round-pair`  | —                | steel       | chrome / chrome    | square  | vinyl   |
| Hushride      | middle     | `blade`       | —                | aero disc   | lit / chrome       | square  | vinyl   |
| Gravelle      | middle     | `tall-block`  | —                | six chunky  | dark / dark        | square  | vinyl   |
| Longstroke    | premium    | `round-pair`  | —                | multi-spoke | chrome / chrome    | square  | leather |
| Sabrecut      | extreme    | `split-slash` | —                | split five  | lit / dark         | square  | vinyl   |

The light signatures, drawn as the parts of a real cluster (`identity/signatures.ts`):

- `blade`: one thin bar of light with a short hook at the outer end, and a bar across the tail.
- `split-slash`: short forward-leaning slashes per lamp.
- `round-pair`: soft rounded lamps with a ring inside.
- `square-bar`: a squared lamp with a bar across it.
- `tall-block`: tall stacked lamps at the corner.

**What the bible's light lines ask for that the five signatures only approximate**
(to add as their models are built): Wrenmoor's "three-feather" running lights,
Ironvale's round lamps in square bezels with a roof bar of spots, Hushride's continuous
light ring, Kestrava's ice-blue tail line, Longstroke's two round tails on a chrome bar.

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
dressVehicle(root: Object3D, makerId: string,
             { detail: 'near' | 'mid' | 'far', paint?: MakerPaint, plate?: string }): DressedVehicle

// Light it (also works on a procedural car from buildVehicle).
setVehicleLamps(target, { lights, brake, indicator: 'none' | 'left' | 'right' | 'hazard',
                          blinkOn, reverse })

// The pieces, for anyone building their own:
vehicleMaterials(look, paint, detail, plateText, inlayColour) // materials.ts: every surface
badgeGeometry(bibleMark, sizeM, solid); badgeSlot(finish); inlayColour(maker) // identity/badge.ts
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
   - `badge-front`, `badge-rear`: the brand bible's mark, as a thin solid near and a
     flat shape at mid. Its first colour is the metal — chrome, dark chrome, or a lit
     insert that glows with the running lights (Halcyra's, Kestrava's and Sabrecut's
     fronts, Hushride's nose) — and its other colours are an enamel inlay in the
     maker's palette.
   - `plate-front`, `plate-rear`: the maker's plate style with a fleet number.

   An empty's +Z points out of the skin and its +X is the viewer's right; its scale x
   and y are the part's width and height in metres. The drawing's outer edge always
   points to the car's side.

3. **Returns** the materials and the added decal groups.

For a sourced lamp lens that already has UVs across its face, use `signatureMask` as
the lens material's `emissiveMap` instead of decals.

Tested by `identity/dress.test.ts`: every maker in the bible on a stand-in sourced model, lamps
switching, the far level, and the masks. Seen at `vehicles.html?view=identity` (fronts
in the top two rows, rears below; `&light=night&lamps=left|brake`) and
`vehicles.html?view=marks`. Shots: `docs/screens/vehicles/lane19-identity-*.jpg`.

## Lane 19's models

| Model                             | Maker     | Category                                  | Status                                                                   |
| --------------------------------- | --------- | ----------------------------------------- | ------------------------------------------------------------------------ |
| **Nocturne** (`halcyra-nocturne`) | Halcyra   | Luxury saloon, 5.18 m                     | Three levels; hero-distance work stopped by ruling (Lane 30 owns heroes) |
| **Ledger** (`halcyra-ledger`)     | Halcyra   | Executive four-door coupe, 4.96 m         | As above                                                                 |
| **Dot** (`pebble-dot`)            | Pebble    | City car, 3.75 m                          | Traffic model, three levels                                              |
| **Common** (`wrenmoor-common`)    | Wrenmoor  | Family estate, 4.75 m                     | Traffic model                                                            |
| **Ridge** (`ironvale-ridge`)      | Ironvale  | Four-by-four, 4.85 m, black arch cladding | Traffic model                                                            |
| **Furrow** (`ironvale-furrow`)    | Ironvale  | Pickup, 5.3 m, open bed                   | Traffic model                                                            |
| **Fare** (`everyway-fare`)        | Everyway  | Taxi saloon with a lit roof sign          | Traffic model                                                            |
| **Hauler** (`everyway-hauler`)    | Everyway  | Panel van, 2.15 m tall                    | Traffic model                                                            |
| **Fletch** (`arrowmere-fletch`)   | Arrowmere | Sports coupe, 1.27 m low                  | Traffic model                                                            |

Traffic bodies are drawn from a body kit (`content/vehicle/models/kit.ts`): a dozen
heights and lengths per model, the same rounded nose and tail as every Lane 19 body.

## Traffic at distance (`apps/client/src/world/vehicle/design/traffic.ts`)

```ts
const field = new TrafficField(
  designs /* every model the street may show */,
  capacity /* most cars at once */,
  (nearFromM = 14),
  (farFromM = 45),
  (cullFromM = 140),
);
scene.add(field.group);
field.update(camera.position, cars /* {design, x, z, yaw, paint, spin?, steer?}[] */);
field.near; // the cars inside 14 m: the near pool draws each one whole
field.setLamps({ lights, brake }); // every car's head and tail lamps at once
field.drawCalls(); // what the field costs now (three at most)
```

Each model is built once per level and baked into two `BatchedMesh` surfaces: the paint
(one colour per car from its maker's range, with a clear coat) and everything else in
one material, each vertex carrying its own colour, metalness, roughness and lamp glow
(glass, trim, wheels, head and tail lamps, a taxi's sign). One instanced soft shadow
serves every car, and an empty surface is not drawn. Distance is measured from the eye in 3D, so a camera pulled up
high draws more of the street at the cheaper levels, and nothing past 140 m is drawn.
Lane 12 owns where cars go and the game's density, which stays moderate
(the founder's "neat street"); `sampleStreet` is a test street only, with parked rows
square in evenly spaced bays.

The showroom's test street (`vehicles.html?view=street`) stands the field on Lane 21's
commercial road (one lane each way, a parking lane at each kerb), with its streetlights
lighting the road through the kit's shared light uniforms and the four nearest lamps as
real lights on the cars.

Measured on the 28-car test street (software rendering, no frame rate claimed): the
field costs about 77 draw calls; the kerb crop with two cars drawn whole is about 205
calls and 128,000 triangles in frame. Per car: up to 4,000 triangles at mid (3,200 to
3,920 today), up to 800 at far.

## In the running game: `DesignedTraffic`, a drop-in for Lane 12's `Traffic`

`apps/client/src/world/vehicle/design/DesignedTraffic.tsx` takes exactly `Traffic`'s
props (`TrafficProps`) and steps Lane 12's sim exactly as `Traffic` does: lanes, gaps,
junctions, stopping for a raccoon, the player's own car, the parked rows. Only the
drawing changes:

- Each sim vehicle kind with a designed model is drawn by it: compact and hatchback as
  the Pebble Dot, sedan as the Halcyra Ledger, family as the Wrenmoor Common, both
  four-by-fours as the Ironvale Ridge, pickup as the Ironvale Furrow, van and delivery
  as the Everyway Hauler, the hire car as the Everyway Fare. The paint comes from the
  maker's range, chosen from the sim's colour so a car is the same paint on every
  device.
- Middle and far: the batched `TrafficField` (three draw calls for the whole street).
- Inside 14 m: the `NearPool`, each model's whole near car built once in idle time and
  cloned per car with its own paint and lamps; wheels turn and steer from the sim's
  spin and steer. Until a model is built its cars stay in the field.
- Lamps come on after dark by the sim hour.
- Kinds not designed yet (the coach, the bicycle, the scooter, the motorcycle) keep the
  old fleet meshes until Lane 19 builds them.

**The switch** (Lane 12's sign-off, through the main coordinator), one line in each
scene that draws traffic:

```ts
// apps/client/src/world/StreetScene.tsx
import { DesignedTraffic as Traffic } from './vehicle/design/DesignedTraffic.tsx';
// apps/client/src/world/preview/DistrictPreview.tsx
import { DesignedTraffic as Traffic } from '../vehicle/design/DesignedTraffic.tsx';
```

replacing `import { Traffic } from './transit/Traffic.tsx'` (and `'../transit/…'`).
The switch is applied on Lane 19's branch so it can be seen in the game.

### Lane 9's critique, 14 December (folded in)

`docs/research/2026-12-14-critique-mall-nightlife-people-vehicles.md` §5 found the hero
cars' panels melted and their reflections lumpy. Done: the body's hard creases are gone
(the light now breaks only at the shut lines), every wheel arch sits closer to its tyre,
and the field's paint has a clear coat. Next in the queue: a near car in four materials
with one emissive lamp atlas (today 48 meshes; the showroom label's 112 calls were the
whole scene, floor and lights included), then the coach and the motorcycle.

## Never

- A real maker's name, model name, badge, grille shape or light signature.
- A word on a vehicle other than a fleet number on its plate.
- Two models that are one shape in two colours.
