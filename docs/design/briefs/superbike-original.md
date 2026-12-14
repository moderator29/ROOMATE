# Design brief: an original superbike for Sabrecut (the fallback)

For Lane 3, if the main coordinator sends the superbike to be modelled as an original design (Meshy or by hand) because no sourced mesh with an original fairing is found. One page. Written by Lane 30, 14 December 2026. The contract it must meet is `docs/design/VEHICLE-CONTRACT.md` with `VEHICLE-CONTRACT-LANE30.md`.

## What it is

The **Sabrecut Rapier**: the top of the two-wheel market, the extreme tier's superbike. It is ridden by one raccoon in a tuck. It must not be mistaken for any real maker's machine from any angle.

## Sabrecut's language (from `packages/content/src/brands/makers.ts`)

"Knife-edged fairings and winglets, built around the rider's tuck." Every model carries:

1. Winglets on the fairing flanks.
2. A single-sided swingarm showing the whole rear wheel.
3. A tail cut short and high.
4. Light signature: two narrow slits in the nose, a thin red tail line.

## Silhouette

- Seen from the side, three masses and a gap: a **blade nose** that ends flat and vertical (not a pointed beak, no central air intake), a **tank** that peaks over the engine, and a **short tail** that rises to its tip and stops at the rear axle line. The gap is under the seat, where the rear wheel shows.
- One hard crease runs from the nose down the flank to the footpeg. Surfaces either side of it are flat planes, not bubbles.
- Seen from the front, the fairing is a narrow wedge with the two lamp slits set wide and low, and the winglets as its widest point.
- No twin under-seat exhausts, no trellis frame on show, no single round or twin "angry eye" lamps: those are other makers' faces.

## Proportions (metres; origin on the road under the middle of the length, +Z forward, +X left)

| Measure                       | Value                                             |
| ----------------------------- | ------------------------------------------------- |
| Overall length, width, height | 2.06, 0.72 (bars), 1.14 (screen)                  |
| Wheelbase                     | 1.44                                              |
| Front tyre                    | 0.30 radius, 0.12 wide, round section             |
| Rear tyre                     | 0.32 radius, 0.19 wide, round section             |
| Rim                           | 0.218 radius, six thin blades                     |
| Steering rake                 | 24.8°                                             |
| Seat height                   | 0.82 (the hip anchor: x 0, y 0.82, z −0.36)       |
| Grips                         | (±0.31, 0.90, 0.32), below the top yoke: clip-ons |
| Footpegs                      | (±0.20, 0.42, −0.32)                              |
| Ground clearance              | 0.13 under the belly pan                          |

These are the stand-in's own numbers (`packages/content/src/vehicle/collection.ts`, `sabrecut-rapier`), so the delivered mesh drops onto the same anchors.

## Parts list (each a real part, none a block)

Fairing nose, two flank panels with winglets, belly pan, tank, seat pad, pillion pad, tail unit; low flat screen (glass); twin-spar frame visible between tank and fairing; engine cases and a radiator face in the gap; upside-down fork (gold upper tubes, bright sliders), two yokes, clip-ons with grips and levers, a small dash; front mudguard; two front discs with radial calipers, one rear disc; single-sided swingarm on the left with hub and sprocket, chain; one short exhaust low on the right; rearsets and pegs; plate hanger; mirrors on fairing stalks; side stand; two lamp slits and one tail line.

## Nodes and materials (contract §8)

`body` (material `paint`), `steer` (everything that turns: fork, yokes, bars, mudguard, and `wheel-front` as its child; local Y is the steering axis), `wheel-front`, `wheel-rear` (origin at the hub, spin about local X; `brake` as a non-spinning child), `stand`, and empties `seat-rider`, `grip-left`, `grip-right`, `foot-left`, `foot-right`, `badge-front`, `badge-rear`. Materials: `paint` (authored white, recoloured at runtime), `trim`, `glass`, `lamps`. No word, badge or logo in any texture.

## Budgets (Lane 23, `packages/content/src/perf/vehicleBudgets.ts`, motorcycle)

| Level | Triangles | Materials | Texture |
| ----- | --------- | --------- | ------- |
| Hero  | 40,000    | 6         | 2048    |
| LOD 0 | 8,000     | 3         | 1024    |
| LOD 1 | 2,000     | 2         | 512     |
| LOD 2 | 400       | 1         | none    |

Download under 2.5 MB after the intake.

## Paints

Blade red `#c1121f`, Chalk `#f5f5f5`, Carbon `#16161a`, Volt `#c8d400`. Lead with Chalk or Carbon in pictures; a red race bike is the image most likely to be read as someone else's.

## Accepted when

Shot in `collection.html` from front, rear, both sides, top and the rider's eye, with close crops of wheel, lamps and screen; ridden in the game by the proof spec (`tests/e2e/lane30-proof.spec.ts`); the budgets test green; and the main coordinator has looked at it beside the references and beside a raccoon.
