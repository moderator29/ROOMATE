/**
 * The rebuilt home's own pieces (`look: 'loft'`), built to a raccoon's sizes.
 *
 * Real construction, softened: joinery with thickness and shadow gaps,
 * stuffed upholstery, cloth that folds, a fire with logs in it. Each is a
 * list of parts merged with the room, so a whole living room of them costs
 * one draw for each surface. In the object's own space: x along its width,
 * z towards the room, the floor at 0.
 */

import type { InteriorObjectDef, ObjectKind } from '@roomate/content';
import { BufferGeometry, Float32BufferAttribute } from 'three';
import { ball, box, cylinder, tube, type Part, type Vec3 } from '../shapes.tsx';
import { cloth } from '../softForms.ts';
import { trailing } from './loft/odds.ts';
import { hearth } from './loft/hearth.ts';
import { C, CLOTH, made, TIMBER } from './loft/kit.ts';
import { gallery, library } from './loft/library.ts';
import {
  clubChair,
  coffeeTable,
  drumTable,
  gourdLamp,
  knitPouf,
  logBasket,
  recordCabinet,
  velvetSofa,
} from './loft/seating.ts';

/** A steel-framed mill window: slim bars in a grid, a deep oak sill inside. */
function millWindow(o: InteriorObjectDef): Part[] {
  const { width: w, height: h } = o;
  const frame = 0.055;
  const bar = 0.024;
  const columns = Math.max(2, Math.round(w / 0.5));
  const rows = Math.max(3, Math.round(h / 0.62));
  const parts: Part[] = [
    ...[-1, 1].map((s) => box(C.iron, [(s * (w - frame)) / 2, h / 2, 0], [frame, h, 0.07])),
    ...[-1, 1].map((s) => box(C.iron, [0, h / 2 + (s * (h - frame)) / 2, 0], [w, frame, 0.07])),
    box('#cfe0e6', [0, h / 2, 0], [w - frame, h - frame, 0.008], { surface: 'pane' }),
    box(C.oak, [0, -0.03, 0.13], [w + 0.06, 0.05, 0.24], TIMBER),
  ];
  for (let i = 1; i < columns; i += 1) {
    parts.push(box(C.iron, [-w / 2 + (i * w) / columns, h / 2, 0], [bar, h - frame, 0.045]));
  }
  for (let i = 1; i < rows; i += 1) {
    parts.push(box(C.iron, [0, (i * h) / rows, 0], [w - frame, bar, 0.045]));
  }
  return parts;
}

/** Linen drapes drawn back either side of a window, on an iron pole. */
function drapes(o: InteriorObjectDef): Part[] {
  const { width: w, height: h } = o;
  const pole = h - 0.03;
  const each = 0.5;
  return [
    cylinder(C.iron, [0, pole, 0], [0.013, 0.013, w], { turn: [0, 0, Math.PI / 2] }),
    ...[-1, 1].flatMap((s) => [
      ball(C.iron, [(s * w) / 2, pole, 0], 0.032),
      made(
        C.linen,
        [s * (w / 2 - each / 2 - 0.04), 0, 0],
        cloth(
          [
            [0, pole - 0.03, 0],
            [0, h * 0.5, 0.005],
            [0, 0.015, 0.02],
          ],
          each,
          { folds: 5, depth: 0.032, flare: 1.12, steps: 6, oneSided: true },
        ),
        CLOTH,
      ),
    ]),
  ];
}

/** The mill's own clock, off the tower: iron hands on a white dial as wide as he is tall. */
function millClock(o: InteriorObjectDef): Part[] {
  const r = o.width / 2;
  const mid = o.height / 2;
  const face = { turn: [Math.PI / 2, 0, 0] as const };
  const parts: Part[] = [
    {
      ...cylinder(C.iron, [0, mid, 0], [r, r, 0.07], face),
      shape: { form: 'cylinder', top: r, bottom: r, height: 0.07, sides: 40 },
    },
    {
      ...cylinder('#e6dcc4', [0, mid, 0.02], [r, r, 0.05], face),
      shape: { form: 'cylinder', top: r * 0.93, bottom: r * 0.93, height: 0.06, sides: 40 },
    },
  ];
  for (let i = 0; i < 12; i += 1) {
    const a = (i / 12) * Math.PI * 2;
    const long = i % 3 === 0 ? 0.2 : 0.12;
    const at = r * 0.86 - (long * r) / 2;
    parts.push(
      box(
        C.iron,
        [Math.sin(a) * at, mid + Math.cos(a) * at, 0.052],
        [i % 3 === 0 ? 0.05 : 0.03, long * r, 0.008],
        {
          turn: [0, 0, -a],
        },
      ),
    );
  }
  /* Ten past ten, and it has been for years. */
  for (const [a, long, wide] of [
    [-1.05, 0.5, 0.055],
    [1.05, 0.74, 0.04],
  ] as const) {
    parts.push(
      box(
        C.soot,
        [(Math.sin(a) * long * r) / 2, mid + (Math.cos(a) * long * r) / 2, 0.066],
        [wide, long * r, 0.012],
        {
          turn: [0, 0, -a],
        },
      ),
    );
  }
  parts.push({ ...cylinder(C.brass, [0, mid, 0.075], [0.05, 0.05, 0.02], face), surface: 'gloss' });
  return parts;
}

/** How much of the rug's near corner has been kicked over, along each edge. Metres. */
export const TURNED = 0.62;

/**
 * The rug's own body: its thickness in a corded edge all round, and the
 * near corner turned over on itself, canvas side up, where somebody always
 * trips. `LoftPrints` lays the pattern on what is left.
 */
function tuftedRug(o: InteriorObjectDef): Part[] {
  const x = o.width / 2;
  const z = o.depth / 2;
  const cord = { ...CLOTH, sides: 6 };
  const edge = '#434f56';
  const run = (from: readonly [number, number], to: readonly [number, number]): Part =>
    tube(
      edge,
      [0, 0.009, 0],
      [
        [from[0], 0, from[1]],
        [(from[0] + to[0]) / 2, 0, (from[1] + to[1]) / 2],
        [to[0], 0, to[1]],
      ],
      0.0095,
      cord,
    );
  /* The flap: the corner folded back over a soft roll. */
  const steps = 5;
  const flap: Vec3[] = [];
  const at = (across: number, k: number): Vec3 => {
    /* `across` runs along the fold, `k` from the fold to the tip. */
    const half = TURNED / 2;
    const lift = 0.035 * Math.sin(Math.min(1, k * 1.25) * Math.PI) + 0.03;
    const mid: readonly [number, number] = [x - half, z - half];
    const along = (across * (1 - k) * TURNED) / 2;
    return [mid[0] + along - half * k, lift, mid[1] - along - half * k];
  };
  for (let i = 0; i < steps; i += 1) {
    const k0 = i / steps;
    const k1 = (i + 1) / steps;
    flap.push(at(-1, k0), at(1, k0), at(1, k1), at(-1, k0), at(1, k1), at(-1, k1));
  }
  return [
    run([-x, -z], [x, -z]),
    run([-x, -z], [-x, z]),
    run([-x, z], [x - TURNED, z]),
    run([x, -z], [x, z - TURNED]),
    tube(
      edge,
      [0, 0.026, 0],
      [
        [x - TURNED, 0, z],
        [x - TURNED / 2, 0.012, z - TURNED / 2],
        [x, 0, z - TURNED],
      ],
      0.014,
      cord,
    ),
    made('#c4ab84', [0, 0, 0], sheet(flap), CLOTH),
  ];
}

/** Triangles seen from both sides, their weave in metres. */
function sheet(corners: readonly Vec3[]): BufferGeometry {
  const both = [...corners, ...[...corners].reverse()];
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(both.flat(), 3));
  geometry.setAttribute(
    'uv',
    new Float32BufferAttribute(
      both.flatMap(([px, , pz]) => [px, pz]),
      2,
    ),
  );
  geometry.computeVertexNormals();
  return geometry;
}

/** The plant beside supper, spilling down past the table's edge. */
const spillingPlant = (o: InteriorObjectDef): Part[] =>
  trailing([0, 0, 0], 63, { pot: o.width * 0.3, fall: 0.46, round: true });

/** The kinds the loft builds for itself. */
export const LOFT_BUILDERS: Readonly<
  Partial<Record<ObjectKind, (object: InteriorObjectDef) => Part[]>>
> = {
  glazing: millWindow,
  curtains: drapes,
  bookcase: library,
  sideboard: recordCabinet,
  clock: millClock,
  sofa: velvetSofa,
  fireplace: hearth,
  rug: tuftedRug,
  'coffee-table': coffeeTable,
  'side-table': drumTable,
  'table-lamp': gourdLamp,
  pouf: knitPouf,
  basket: logBasket,
  armchair: clubChair,
  plant: spillingPlant,
  rail: gallery,
};
