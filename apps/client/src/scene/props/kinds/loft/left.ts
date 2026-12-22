/**
 * What people left on the living-room floor, in twos and threes: somebody's
 * floor cushion with the controller still on it, a pizza box with a slice
 * nobody will own up to, and the cat's bed with a piece of the puzzle in it.
 */

import { BufferAttribute, BufferGeometry } from 'three';
import type { InteriorObjectDef } from '@roomate/content';
import { ball, box, cylinder, lathe, soft, tube, type Part, type Vec3 } from '../../shapes.tsx';
import { C, CLOTH, made, stuffed } from './kit.ts';

/** A games controller, its two grips towards `turn`. */
function controller(at: Vec3, turn: number): Part[] {
  const cos = Math.cos(turn);
  const sin = Math.sin(turn);
  const put = (x: number, y: number, z: number): Vec3 => [
    at[0] + x * cos + z * sin,
    at[1] + y,
    at[2] - x * sin + z * cos,
  ];
  const shell = '#33363d';
  return [
    soft(shell, put(0, 0.022, 0), [0.135, 0.034, 0.06], 0.014, { turn: [0, turn, 0] }),
    ...[-1, 1].flatMap((s) => [
      soft(shell, put(s * 0.056, 0.018, 0.036), [0.04, 0.032, 0.072], 0.014, {
        turn: [0, turn + s * 0.32, 0],
      }),
      cylinder('#1f2126', put(s * 0.026, 0.044, 0.014), [0.011, 0.009, 0.012]),
    ]),
    ...(
      [
        [C.ochre, 0.05, -0.02],
        [C.rust, 0.062, -0.008],
        [C.velvet, 0.038, -0.008],
      ] as const
    ).map(([colour, x, z]) => cylinder(colour, put(x, 0.041, z), [0.0055, 0.0055, 0.006])),
  ];
}

/** A square floor cushion, dented where somebody was, the controller on it and its cable off across the boards. */
export function floorSeat(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  const top = h - 0.012;
  return [
    /* Four quarters pulled down to a button, a welt round the seam, one corner sat flatter than the rest. */
    ...[-1, 1].flatMap((sx) =>
      [-1, 1].map((sz) =>
        stuffed(
          sx * sz > 0 ? '#643648' : '#5d3143',
          [(sx * w) / 4.12, h / 2 - (sx > 0 && sz > 0 ? 0.008 : 0), (sz * d) / 4.12],
          [w / 2 + 0.012, h, d / 2 + 0.012],
          { round: h * 0.44, puff: 0.012, detail: 6, shade: 0.5, worn: 0.28 },
        ),
      ),
    ),
    tube(
      '#7d4a5c',
      [0, h / 2, 0],
      Array.from({ length: 16 }, (_, i): Vec3 => {
        const a = (i / 16) * Math.PI * 2;
        /* A square with its corners eased. */
        const r = 1 / (Math.abs(Math.cos(a)) ** 6 + Math.abs(Math.sin(a)) ** 6) ** (1 / 6);
        return [Math.cos(a) * r * (w / 2 + 0.004), 0, Math.sin(a) * r * (d / 2 + 0.004)];
      }),
      0.0075,
      { ...CLOTH, sides: 5, closed: true },
    ),
    ball('#8a5066', [0, top - 0.004, 0], 0.017, CLOTH),
    ...controller([0.1, top, 0.09], -0.5),
    /* The cable: off the cushion, a loop, and away towards the big screen. */
    tube(
      '#26282d',
      [0, 0, 0],
      [
        [0.085, top + 0.022, 0.06],
        [0.0, top + 0.02, -0.12],
        [-0.16, top + 0.012, -0.2],
        [-w / 2 - 0.02, h * 0.5, -0.22],
        [-w / 2 - 0.08, 0.018, -0.18],
        [-w / 2 - 0.3, 0.018, -0.02],
        [-w / 2 - 0.22, 0.018, 0.16],
        [-w / 2 - 0.42, 0.018, 0.12],
        [-w / 2 - 0.62, 0.018, 0.3],
        [-w / 2 - 1.3, 0.018, 0.52],
        [-w / 2 - 1.62, 0.017, 0.5],
        [-w / 2 - 1.8, 0.006, 0.44],
        [-w / 2 - 2.3, 0.006, 0.3],
        [-w / 2 - 3.4, 0.006, 0.42],
      ],
      0.0048,
      { sides: 4 },
    ),
  ];
}

/** A wedge of pizza lying flat, point at the origin, a unit long: crust, cheese and its cut sides. */
function slice(colour: string, inner: number, outer: number, y: number, open: number): Part {
  const steps = 4;
  const positions: number[] = [];
  for (let i = 0; i < steps; i += 1) {
    const a = (i / steps - 0.5) * open;
    const b = ((i + 1) / steps - 0.5) * open;
    const at = (r: number, t: number, up: number): number[] => [
      Math.sin(t) * r,
      up,
      Math.cos(t) * r,
    ];
    positions.push(...at(inner, a, y), ...at(outer, a, y), ...at(outer, b, y));
    positions.push(...at(inner, a, y), ...at(outer, b, y), ...at(inner, b, y));
    positions.push(...at(outer, a, y), ...at(outer, a, 0), ...at(outer, b, 0));
    positions.push(...at(outer, a, y), ...at(outer, b, 0), ...at(outer, b, y));
  }
  const geometry = new BufferGeometry();
  const count = positions.length / 3;
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(positions), 3));
  geometry.setAttribute('uv', new BufferAttribute(new Float32Array(count * 2), 2));
  geometry.computeVertexNormals();
  return made(colour, [0, 0, 0], geometry);
}

const moved = (part: Part, at: Vec3, turn: number): Part => ({ ...part, at, turn: [0, turn, 0] });

/** A pizza box left open, two slices to go, and the crusts somebody does not eat. */
export function pizzaBox(o: InteriorObjectDef): Part[] {
  const { width: w } = o;
  const tall = 0.045;
  const card = '#b98f5f';
  const inside = '#d8bb8e';
  const parts: Part[] = [
    box(inside, [0, 0.004, 0], [w, 0.008, w]),
    ...[-1, 1].flatMap((s) => [
      box(card, [(s * w) / 2, tall / 2, 0], [0.006, tall, w]),
      box(card, [0, tall / 2, (s * w) / 2], [w, tall, 0.006]),
    ]),
    /* The lid, thrown right back, its far edge propped on the boards. */
    box(card, [0, 0.026, -w / 2 - w * 0.49], [w, 0.007, w], { turn: [-0.11, 0, 0] }),
    box('#b3512f', [0, 0.031, -w / 2 - w * 0.49], [w * 0.5, 0.004, w * 0.16], {
      turn: [-0.11, 0.0, 0],
    }),
    /* Grease, where the rest of it was. */
    cylinder('#c49a5e', [0.01, 0.0092, 0.01], [w * 0.4, w * 0.4, 0.001]),
  ];
  for (const [turn, out] of [
    [0.55, 0],
    [1.36, 0.018],
  ] as const) {
    const at: Vec3 = [Math.sin(turn) * out, 0.01, Math.cos(turn) * out];
    parts.push(
      moved(slice('#e2a13c', 0, w * 0.4, 0.014, 0.74), at, turn),
      moved(slice('#b8703a', w * 0.385, w * 0.45, 0.024, 0.74), at, turn),
    );
    for (const [r, a] of [
      [0.12, -0.16],
      [0.1, 0.2],
      [0.055, 0.02],
    ] as const) {
      parts.push(
        cylinder(
          '#a8351f',
          [at[0] + Math.sin(turn + a) * r * (w / 0.36), 0.026, Math.cos(turn + a) * r * (w / 0.36)],
          [0.019, 0.019, 0.004],
        ),
      );
    }
  }
  for (const [x, z, turn] of [
    [-0.09, -0.02, 0.7],
    [-0.05, -0.1, 2.2],
  ] as const) {
    parts.push(soft('#b8703a', [x, 0.02, z], [0.1, 0.022, 0.024], 0.01, { turn: [0, turn, 0.05] }));
  }
  return parts;
}

/** The cat's bed: a plump ring round a sunk cushion. The puzzle's missing piece is hers now. */
export function catBed(o: InteriorObjectDef): Part[] {
  const r = o.width / 2;
  const h = o.height;
  return [
    lathe(
      C.linen,
      [0, 0, 0],
      [
        [r * 0.86, 0],
        [r, h * 0.3],
        [r * 0.99, h * 0.72],
        [r * 0.84, h],
        [r * 0.68, h * 0.82],
        [r * 0.62, h * 0.42],
      ],
      { ...CLOTH, sides: 26, folds: [13, 0.018] },
    ),
    lathe(
      C.rust,
      [0, 0, 0],
      [
        [r * 0.68, h * 0.3],
        [r * 0.6, h * 0.5],
        [r * 0.32, h * 0.44],
        [0.001, h * 0.4],
      ],
      { ...CLOTH, sides: 20 },
    ),
    box('#6fa3b8', [r * 0.2, h * 0.47, r * 0.24], [0.05, 0.008, 0.04], { turn: [0.08, 0.6, 0.1] }),
    cylinder('#6fa3b8', [r * 0.2 + 0.024, h * 0.475, r * 0.24 - 0.018], [0.01, 0.01, 0.008]),
  ];
}

/** By the gallery's wall: three pairs of wellingtons, one of them fallen over, and the umbrellas. */
export function bootRow(o: InteriorObjectDef): Part[] {
  const { width: w } = o;
  const boot = (colour: string, x: number, z: number, turn: number): Part[] => [
    lathe(
      colour,
      [x, 0, z],
      [
        [0.05, 0],
        [0.05, 0.05],
        [0.044, 0.12],
        [0.054, 0.23],
        [0.048, 0.23],
        [0.03, 0.12],
      ],
      { sides: 12 },
    ),
    soft(
      colour,
      [x + Math.sin(turn) * 0.05, 0.034, z + Math.cos(turn) * 0.05],
      [0.09, 0.066, 0.17],
      0.03,
      {
        turn: [0, turn, 0],
        smooth: true,
      },
    ),
  ];
  const stand: Vec3 = [w / 2 - 0.14, 0, 0];
  return [
    ...boot(C.ochre, -w / 2 + 0.1, 0, 0.1),
    ...boot(C.ochre, -w / 2 + 0.23, 0.02, -0.12),
    ...boot(C.velvet, -w / 2 + 0.44, -0.01, 0.2),
    ...boot(C.velvet, -w / 2 + 0.57, 0.05, 0.5),
    lathe(
      '#8d5a35',
      stand,
      [
        [0.1, 0],
        [0.115, 0.3],
        [0.105, 0.3],
        [0.09, 0.02],
      ],
      { sides: 16 },
    ),
    ...(
      [
        [C.rust, -0.03, 0.12],
        ['#39506b', 0.04, -0.1],
      ] as const
    ).flatMap(([colour, dx, lean]) => [
      lathe(
        colour,
        [stand[0] + dx, 0.06, 0],
        [
          [0.012, 0],
          [0.034, 0.26],
          [0.03, 0.38],
          [0.008, 0.44],
        ],
        { ...CLOTH, sides: 12, folds: [6, 0.16], turn: [0, 0, lean] },
      ),
      tube(
        C.walnut,
        [stand[0] + dx - lean * 0.44, 0.48, 0],
        [
          [0, 0, 0],
          [0, 0.07, 0],
          [0.025, 0.1, 0],
          [0.05, 0.07, 0],
        ],
        0.009,
      ),
    ]),
  ];
}
