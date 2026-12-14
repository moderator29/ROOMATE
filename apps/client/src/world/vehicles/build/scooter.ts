/**
 * The Nippa Biscuit: a retro scooter.
 *
 * Nippa's language, from `packages/content/src/brands/makers.ts`: "Light,
 * cheerful and tough: two colours, rounded panels, a big basket." A flat
 * floor you can stand a bag on; chunky small wheels with white sidewalls; a
 * round headlamp in the handlebar; one round lamp up front and a little
 * smile of red behind.
 *
 * Matching the two-wheelers of `docs/refs/benchmark/
 * 2026-12-14-vehicles-residential/` for finish (every part a part) and the
 * scooter on `docs/refs/props/sheet-06-vehicles.png` for the silhouette we
 * already own: leg shield, flat floor, a rounded tail over a small wheel.
 */

import type { BufferGeometry } from 'three';
import type { CollectionModel } from '@roomate/content';
import { blob, box, hoop, join, mirrored, part, pipe, pod, put, rod, softBox, tint, turned } from './geo.ts';
import type { VehicleParts, VehicleTier } from './tree.ts';
import { buildWheel } from './wheel.ts';

const CREAM = '#fff3e6';
const CHROME = '#c9ccd1';
const RUBBER = '#17181b';
const SADDLE = '#7a4b2a';
const WICKER = '#b98a52';

function pair(piece: BufferGeometry): BufferGeometry[] {
  const left = part(piece);
  return [left, mirrored(left)];
}

export function buildScooter(model: CollectionModel, tier: VehicleTier): VehicleParts {
  const hero = tier === 'hero';
  const around = hero ? 20 : 10;
  const between = hero ? 4 : 2;
  const front = model.wheelbase / 2;
  const rear = -front;
  const r = model.wheelRadius.front;
  const seat = model.anchors.seatDriver;

  /* ---- painted panels ------------------------------------------------ */
  /* The leg shield: drawn standing up, then stood up. */
  const shield = put(
    pod(
      [
        { z: 0.2, cy: -0.4, rx: 0.17, ry: 0.035 },
        { z: 0.34, cy: -0.42, rx: 0.228, ry: 0.046, power: 3.6 },
        { z: 0.6, cy: -0.455, rx: 0.228, ry: 0.052, power: 3.6 },
        { z: 0.8, cy: -0.44, rx: 0.17, ry: 0.052 },
        { z: 0.93, cy: -0.415, rx: 0.095, ry: 0.05 },
      ],
      around,
      between,
    ),
    { turn: [-Math.PI / 2, 0, 0] },
  );
  const floor = put(softBox(0.37, 0.055, 0.6, 10, 3.6), { at: [0, 0.225, 0.14] });
  const tail = pod(
    [
      { z: -0.1, cy: 0.4, rx: 0.14, ry: 0.19 },
      { z: -0.3, cy: 0.46, rx: 0.21, ry: 0.245, power: 3.1 },
      { z: -0.56, cy: 0.47, rx: 0.226, ry: 0.24, power: 3.1 },
      { z: -0.8, cy: 0.48, rx: 0.17, ry: 0.18 },
      { z: -0.94, cy: 0.52, rx: 0.06, ry: 0.07 },
    ],
    around,
    between,
  );
  const body = join([shield, floor, tail]);

  /* ---- the second colour, the saddle and the working parts ------------ */
  const trim: BufferGeometry[] = [];
  /* Nippa's two colours: a cream cowl on each flank and a cream nose strip. */
  trim.push(
    ...pair(tint(put(blob(0.05, 0.25, 0.46, 16, 10), { at: [0.212, 0.47, -0.47] }), CREAM)),
    tint(
      pod(
        [
          { z: 0.45, cy: 0.52, rx: 0.06, ry: 0.22 },
          { z: 0.515, cy: 0.52, rx: 0.045, ry: 0.19 },
          { z: 0.53, cy: 0.52, rx: 0.012, ry: 0.1 },
        ],
        10,
        2,
      ),
      CREAM,
    ),
  );
  /* The saddle: one long seat for two, stitched leather brown. */
  trim.push(
    tint(
      pod(
        [
          { z: -0.06, cy: seat.y - 0.05, rx: 0.11, ry: 0.035 },
          { z: -0.28, cy: seat.y - 0.04, rx: 0.175, ry: 0.045, power: 3.2 },
          { z: -0.6, cy: seat.y - 0.035, rx: 0.165, ry: 0.045, power: 3.2 },
          { z: -0.79, cy: seat.y - 0.025, rx: 0.11, ry: 0.035 },
        ],
        around,
        between,
      ),
      SADDLE,
    ),
  );
  /* The floor mat, ribbed. */
  trim.push(tint(put(box(0.29, 0.008, 0.46), { at: [0, 0.2545, 0.14] }), RUBBER));
  if (hero) {
    for (let i = 0; i < 6; i += 1) {
      trim.push(tint(put(box(0.27, 0.006, 0.02), { at: [0, 0.26, -0.04 + i * 0.07] }), '#2a2c30'));
    }
  }
  /* The engine and swing unit on the left, the exhaust on the right. */
  trim.push(
    tint(put(blob(0.15, 0.2, 0.42), { at: [0.1, 0.25, -0.48] }), '#3a3c41'),
    tint(rod([-0.12, 0.2, -0.3], [-0.135, 0.235, -0.82], 0.045, 10, 0.05), CHROME),
    tint(rod([-0.135, 0.235, -0.82], [-0.136, 0.238, -0.86], 0.032, 10, 0.028), RUBBER),
    tint(rod([-0.13, rear > 0 ? 0 : r, rear], [0.13, r, rear], 0.012, 6), '#3a3c41'),
  );
  /* The rack behind the saddle and the basket on it: Nippa's big basket. */
  trim.push(
    tint(
      pipe(
        [
          [0.13, 0.7, -0.72],
          [0.15, 0.74, -0.98],
          [0, 0.75, -1.06],
          [-0.15, 0.74, -0.98],
          [-0.13, 0.7, -0.72],
        ],
        0.011,
        6,
        hero ? 20 : 10,
      ),
      CHROME,
    ),
    tint(put(softBox(0.3, 0.19, 0.24, 10, 4), { at: [0, 0.855, -0.93] }), WICKER),
    tint(put(box(0.25, 0.02, 0.19), { at: [0, 0.945, -0.93] }), '#5a4028'),
  );
  if (hero) {
    for (const y of [0.8, 0.86, 0.92]) {
      trim.push(tint(put(softBox(0.31, 0.012, 0.25, 10, 4), { at: [0, y, -0.93] }), '#a0743f'));
    }
  }
  /* Amber indicators on the shield. */
  trim.push(...pair(tint(put(blob(0.05, 0.035, 0.03), { at: [0.19, 0.63, 0.5] }), '#f4a021')));

  /* A little smile of red behind. */
  const lampsTail = part(
    pipe(
      [
        [-0.075, 0.565, -0.925],
        [0, 0.535, -0.955],
        [0.075, 0.565, -0.925],
      ],
      0.016,
      6,
      hero ? 12 : 6,
    ),
  );

  /* ---- the fork: column, arm, mudguard and the whole headset ----------- */
  const rake = 0.3;
  const lean = (y: number): number => front - (y - r) * Math.tan(rake);
  const head: readonly [number, number, number] = [0, 1.0, lean(1.0) + 0.02];
  const forkTrim: BufferGeometry[] = [
    tint(rod([0, 0.98, lean(0.98)], [0, 0.46, lean(0.46)], 0.022, 8), CHROME),
    tint(rod([0.075, 0.47, lean(0.47)], [0.075, r, front], 0.02, 8), CHROME),
    tint(rod([0, 0.47, lean(0.47)], [0.075, 0.47, lean(0.47)], 0.02, 6), CHROME),
    tint(rod([-0.02, r, front], [0.09, r, front], 0.012, 6), CHROME),
    /* The bars, the grips and the levers. */
    tint(rod([-0.25, head[1], head[2] - 0.03], [0.25, head[1], head[2] - 0.03], 0.013, 6), CHROME),
    ...pair(tint(rod([0.22, head[1], head[2] - 0.03], [0.335, head[1], head[2] - 0.03], 0.02, 8), RUBBER)),
    ...pair(tint(rod([0.2, head[1] + 0.012, head[2] + 0.01], [0.32, head[1] + 0.004, head[2] + 0.03], 0.006, 4), CHROME)),
    /* Round mirrors on stalks. */
    ...pair(tint(rod([0.17, head[1] + 0.02, head[2] - 0.03], [0.29, head[1] + 0.2, head[2] - 0.06], 0.008, 5), CHROME)),
    ...pair(tint(put(blob(0.11, 0.11, 0.025), { at: [0.3, head[1] + 0.22, head[2] - 0.062] }), CHROME)),
    /* The bezel round the lamp, and the speedometer on top. */
    tint(put(hoop(0.072, 0.011, hero ? 20 : 10, 6), { turn: [0, Math.PI / 2, 0], at: [0, head[1], head[2] + 0.1] }), CHROME),
    tint(put(blob(0.09, 0.03, 0.09), { at: [0, head[1] + 0.075, head[2] - 0.01] }), RUBBER),
  ];
  const nacelle = put(blob(0.36, 0.16, 0.22, hero ? 18 : 10, hero ? 12 : 8), { at: head });
  const guard = turned(
    [
      [r + 0.012, -0.078],
      [r + 0.04, -0.052],
      [r + 0.048, 0],
      [r + 0.04, 0.052],
      [r + 0.012, 0.078],
    ],
    hero ? 18 : 9,
    -1.25,
    2.3,
  ).translate(0, r, front);
  /* One round lamp, in the handlebar. */
  const lamp = put(blob(0.135, 0.135, 0.06), { at: [0, head[1], head[2] + 0.092] });

  const stand = join([
    ...pair(tint(rod([0.1, 0.2, -0.22], [0.16, 0.012, -0.3], 0.012, 5), RUBBER)),
    tint(rod([-0.16, 0.012, -0.3], [0.16, 0.012, -0.3], 0.012, 5), RUBBER),
  ]);

  const wheel = buildWheel({
    style: 'scooter',
    radius: r,
    width: 0.115,
    rimRadius: 0.135,
    around: hero ? 32 : 10,
    rimColour: CREAM,
    accent: CHROME,
    brake: hero,
  });

  return {
    body,
    glass: null,
    trim: join(trim),
    interior: null,
    lampsHead: part(put(box(0.001, 0.001, 0.001), { at: [0, 0.6, 0.4] })),
    lampsTail,
    wheels: [
      { name: 'wheel-front', built: wheel, at: [0, r, front], front: true, turnedRound: false, onFork: true },
      { name: 'wheel-rear', built: wheel, at: [0, r, rear], front: false, turnedRound: false, onFork: false },
    ],
    fork: {
      pivot: [0, 0.7, lean(0.7)],
      rake,
      paint: join([nacelle, guard]),
      trim: join(forkTrim),
      lampsHead: part(lamp),
    },
    stand,
  };
}
