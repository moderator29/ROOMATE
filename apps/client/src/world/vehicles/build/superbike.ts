/**
 * The Sabrecut Rapier: a superbike.
 *
 * Sabrecut's language, from `packages/content/src/brands/makers.ts`:
 * "Knife-edged fairings and winglets, built around the rider's tuck."
 * Winglets on the fairing flanks; a single-sided swingarm showing the whole
 * rear wheel; a tail cut short and high; two narrow slits in the nose and a
 * thin red tail line.
 *
 * Matching `docs/refs/benchmark/2026-12-14-vehicles-residential/
 * ref-cruiser-bike-grand-tourer.jpg`: a motorcycle is a frame, a fork, an
 * engine, an exhaust, discs and a seat you can each point at, with fat
 * round tyres under them. Nothing here is a box standing in for the whole.
 *
 * The directive's list: "detailed motorcycle frames, seats, handlebars,
 * suspension and wheels". Each is its own part below.
 */

import type { BufferGeometry } from 'three';
import type { CollectionModel } from '@roomate/content';
import { blob, box, join, mirrored, part, pipe, pod, put, rod, softBox, tint, turned } from './geo.ts';
import type { VehicleParts, VehicleTier } from './tree.ts';
import { buildWheel } from './wheel.ts';

const BLACK = '#131417';
const ALLOY = '#9aa0a8';
const GOLD = '#c9a227';
const TITANIUM = '#6a6258';

/** Both sides of a part drawn on the left. */
function pair(piece: BufferGeometry): BufferGeometry[] {
  const left = part(piece);
  return [left, mirrored(left)];
}

export function buildSuperbike(model: CollectionModel, tier: VehicleTier): VehicleParts {
  const hero = tier === 'hero';
  const around = hero ? 20 : 10;
  const between = hero ? 4 : 2;
  const front = model.wheelbase / 2;
  const rear = -front;
  const rf = model.wheelRadius.front;
  const rr = model.wheelRadius.rear;
  const seat = model.anchors.seatDriver;

  /* ---- painted bodywork ------------------------------------------- */
  const nose = pod(
    [
      { z: 0.85, cy: 0.84, rx: 0.02, ry: 0.03 },
      { z: 0.77, cy: 0.85, rx: 0.12, ry: 0.1 },
      { z: 0.6, cy: 0.86, rx: 0.2, ry: 0.16, power: 3 },
      { z: 0.42, cy: 0.855, rx: 0.232, ry: 0.19, power: 3.2 },
      { z: 0.27, cy: 0.84, rx: 0.215, ry: 0.2, power: 3 },
    ],
    around,
    between,
  );
  const tank = pod(
    [
      { z: 0.34, cy: 0.9, rx: 0.1, ry: 0.08 },
      { z: 0.2, cy: 0.955, rx: 0.2, ry: 0.13 },
      { z: 0.0, cy: 0.965, rx: 0.215, ry: 0.14, power: 3 },
      { z: -0.14, cy: 0.92, rx: 0.19, ry: 0.13 },
      { z: -0.27, cy: 0.83, rx: 0.12, ry: 0.08 },
    ],
    around,
    between,
  );
  const tail = pod(
    [
      { z: -0.2, cy: seat.y - 0.08, rx: 0.12, ry: 0.05 },
      { z: -0.44, cy: seat.y - 0.07, rx: 0.145, ry: 0.052, power: 3.4 },
      { z: -0.66, cy: 0.88, rx: 0.13, ry: 0.06, power: 3.4 },
      { z: -0.86, cy: 0.97, rx: 0.09, ry: 0.045 },
      { z: -0.99, cy: 1.0, rx: 0.03, ry: 0.018 },
    ],
    around,
    between,
  );
  const belly = pod(
    [
      { z: 0.4, cy: 0.6, rx: 0.14, ry: 0.2 },
      { z: 0.24, cy: 0.52, rx: 0.215, ry: 0.3, power: 3.4 },
      { z: 0.0, cy: 0.46, rx: 0.225, ry: 0.27, power: 3.4 },
      { z: -0.2, cy: 0.38, rx: 0.2, ry: 0.17, power: 3 },
      { z: -0.4, cy: 0.31, rx: 0.13, ry: 0.07 },
    ],
    around,
    between,
  );
  /* Sabrecut's winglets, one on each flank of the fairing. */
  const winglet = put(softBox(0.12, 0.014, 0.17, 8, 3), {
    at: [0.27, 0.69, 0.5],
    turn: [0.12, 0, -0.22],
  });
  const body = join([nose, tank, tail, belly, ...pair(winglet)]);

  /* ---- everything that is not paint ---------------------------------- */
  const trim: BufferGeometry[] = [];
  /* The frame's twin spars, from the head to the swingarm pivot. */
  trim.push(...pair(tint(rod([0.13, 0.88, 0.36], [0.16, 0.5, -0.14], 0.032, 8), ALLOY)));
  /* The engine, seen in the gap under the tank. */
  trim.push(tint(put(softBox(0.3, 0.32, 0.42, 10, 3.6), { at: [0, 0.5, 0.06] }), BLACK));
  /* Air slashes in the fairing flank. */
  for (const z of [0.2, 0.11, 0.02]) {
    trim.push(
      ...pair(tint(put(box(0.012, 0.15, 0.03), { at: [0.222, 0.52, z], turn: [0.5, 0, 0] }), BLACK)),
    );
  }
  /* The seat and the pillion pad. */
  trim.push(
    tint(put(softBox(0.27, 0.06, 0.32, 10, 3.2), { at: [0, seat.y - 0.03, seat.z] }), BLACK),
    tint(put(softBox(0.2, 0.04, 0.2, 10, 3.2), { at: [0, 0.935, -0.7], turn: [0.36, 0, 0] }), BLACK),
  );
  /* The single-sided swingarm, on the left, with its hub and sprocket. */
  trim.push(
    tint(rod([0.1, 0.45, -0.16], [0.105, rr, rear], 0.05, 8, 0.042), ALLOY),
    tint(put(blob(0.1, 0.17, 0.17), { at: [0.08, rr, rear] }), ALLOY),
    tint(
      turned(
        [
          [0.02, 0.05],
          [0.1, 0.05],
          [0.1, 0.058],
          [0.02, 0.058],
        ],
        16,
      ),
      BLACK,
    ).translate(0, rr, rear),
    tint(rod([0.1, 0.5, -0.2], [0, 0.72, -0.3], 0.022, 6), GOLD),
  );
  /* Chain: a top run and a bottom run. */
  trim.push(
    tint(rod([0.06, 0.48, -0.16], [0.06, rr + 0.095, rear], 0.012, 4), BLACK),
    tint(rod([0.06, 0.38, -0.16], [0.06, rr - 0.095, rear], 0.012, 4), BLACK),
  );
  /* The exhaust: a short can low on the right, a dark tip. */
  trim.push(
    tint(pipe([[-0.1, 0.34, 0.2], [-0.15, 0.3, -0.1], [-0.17, 0.36, -0.3]], 0.03, 8, 10), TITANIUM),
    tint(rod([-0.17, 0.36, -0.3], [-0.2, 0.52, -0.72], 0.058, 12, 0.062), TITANIUM),
    tint(rod([-0.2, 0.52, -0.72], [-0.203, 0.533, -0.755], 0.05, 12, 0.044), BLACK),
  );
  /* Rearsets and pegs. */
  trim.push(
    ...pair(tint(put(box(0.012, 0.13, 0.08), { at: [0.165, 0.46, -0.31] }), ALLOY)),
    ...pair(tint(rod([0.165, 0.42, -0.32], [0.25, 0.42, -0.32], 0.014, 6), BLACK)),
  );
  /* The plate hanger under the tail, and the rear hugger over the tyre. */
  trim.push(
    tint(rod([0, 0.93, -0.88], [0, 0.66, -1.03], 0.014, 5), BLACK),
    tint(put(box(0.16, 0.1, 0.008), { at: [0, 0.66, -1.035], turn: [0.35, 0, 0] }), BLACK),
    tint(
      turned(
        [
          [rr + 0.02, -0.08],
          [rr + 0.035, 0],
          [rr + 0.02, 0.08],
        ],
        10,
        -0.2,
        1.0,
      ),
      BLACK,
    ).translate(0, rr, rear),
  );
  /* Mirrors on stalks from the fairing. */
  trim.push(
    ...pair(tint(rod([0.17, 0.97, 0.58], [0.34, 1.06, 0.5], 0.01, 5), BLACK)),
    ...pair(tint(put(blob(0.13, 0.07, 0.03), { at: [0.36, 1.07, 0.49] }), BLACK)),
  );

  /* ---- lamps and screen -------------------------------------------- */
  /* Two narrow slits in the nose. */
  const slit = put(blob(0.085, 0.022, 0.05), { at: [0.066, 0.852, 0.782], turn: [0, 0, 0.22] });
  const lampsHead = join(pair(slit));
  /* A thin red line under the tail's tip. */
  const lampsTail = part(put(softBox(0.15, 0.014, 0.03, 8, 3), { at: [0, 0.985, -0.955] }));
  const glass = pod(
    [
      { z: 0.68, cy: 0.975, rx: 0.09, ry: 0.025 },
      { z: 0.52, cy: 1.04, rx: 0.15, ry: 0.065 },
      { z: 0.37, cy: 1.085, rx: 0.13, ry: 0.045 },
    ],
    hero ? 14 : 8,
    between,
  );

  /* ---- the fork: everything that steers ------------------------------ */
  const rake = 0.432;
  const lean = (y: number): number => 0.72 - (y - rf) * Math.tan(rake);
  const forkTrim: BufferGeometry[] = [];
  forkTrim.push(
    /* Upside-down legs: gold tubes above, bright sliders below. */
    ...pair(tint(rod([0.105, 0.58, lean(0.58)], [0.105, 0.96, lean(0.96)], 0.029, 10), GOLD)),
    ...pair(tint(rod([0.105, rf - 0.03, lean(rf - 0.03)], [0.105, 0.6, lean(0.6)], 0.022, 8), '#c9ccd1')),
    ...pair(tint(put(box(0.05, 0.07, 0.05), { at: [0.105, rf, front] }), BLACK)),
    tint(rod([-0.12, rf, front], [0.12, rf, front], 0.012, 6), ALLOY),
    /* The yokes. */
    tint(put(softBox(0.28, 0.035, 0.1, 8, 3.4), { at: [0, 0.955, lean(0.955) - 0.02], turn: [-rake, 0, 0] }), BLACK),
    tint(put(softBox(0.28, 0.04, 0.1, 8, 3.4), { at: [0, 0.77, lean(0.77) - 0.02], turn: [-rake, 0, 0] }), BLACK),
    /* Clip-ons, grips and levers. */
    ...pair(tint(rod([0.105, 0.93, lean(0.93)], [0.24, 0.905, 0.34], 0.013, 6), ALLOY)),
    ...pair(tint(rod([0.23, 0.907, 0.345], [0.34, 0.895, 0.3], 0.019, 8), BLACK)),
    ...pair(tint(rod([0.2, 0.915, 0.37], [0.33, 0.9, 0.345], 0.006, 4), ALLOY)),
    /* The dash. */
    tint(put(box(0.13, 0.07, 0.012), { at: [0, 0.99, 0.47], turn: [-0.7, 0, 0] }), BLACK),
  );
  const guard = turned(
    [
      [rf + 0.018, -0.068],
      [rf + 0.04, -0.045],
      [rf + 0.046, 0],
      [rf + 0.04, 0.045],
      [rf + 0.018, 0.068],
    ],
    hero ? 16 : 8,
    -1.45,
    1.9,
  ).translate(0, rf, front);

  /* The side stand, drawn so its foot meets the road when leaned on. */
  const stand = join([
    tint(rod([0.12, 0.3, -0.05], [0.27, 0.05, -0.13], 0.013, 5), BLACK),
    tint(put(box(0.06, 0.012, 0.06), { at: [0.275, 0.046, -0.132] }), BLACK),
  ]);

  const wheel = (width: number, radius: number): ReturnType<typeof buildWheel> =>
    buildWheel({
      style: 'superbike',
      radius,
      width,
      rimRadius: 0.218,
      around: hero ? 36 : 14,
      rimColour: '#1d1e22',
      accent: hero ? GOLD : '#c1121f',
      brake: hero,
    });

  return {
    body,
    /* Lane 23 allows a near-tier motorcycle three materials, so close by
       the screen is clear and at street distance it is smoked trim. */
    glass: hero ? glass : null,
    trim: join(hero ? trim : [...trim, tint(glass, '#1a2026')]),
    interior: null,
    lampsHead,
    lampsTail,
    wheels: [
      { name: 'wheel-front', built: wheel(0.12, rf), at: [0, rf, front], front: true, turnedRound: false, onFork: true },
      { name: 'wheel-rear', built: wheel(0.19, rr), at: [0, rr, rear], front: false, turnedRound: true, onFork: false },
    ],
    fork: {
      pivot: [0, 0.8, lean(0.8) - 0.03],
      rake,
      paint: part(guard),
      trim: join(forkTrim),
      lampsHead: null,
    },
    stand,
  };
}
