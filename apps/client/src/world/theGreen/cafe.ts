/**
 * The Damp Biscuit's room (`GREEN_CAFE`): boarded walls, open rafters, a
 * counter with the windows behind it, tables cut for raccoons, and tub
 * number four, retired, on its ropes. Built in the boathouse's own frame;
 * the stove and what dries round it are `cafeStove.ts`.
 */

import {
  CircleGeometry,
  Color,
  CylinderGeometry,
  ExtrudeGeometry,
  Shape,
  SphereGeometry,
  TorusGeometry,
  Vector2,
} from 'three';
import { cafeSeat, GREEN_CAFE, GREEN_CAFE_TABLES, GREEN_PLAN, GREEN_SEAT } from '@roomate/content';
import { adopt, type Kit } from './build.ts';
import { BACK, CAFE_PAINT as P, contact, disc, turned, W, Y } from './cafeParts.ts';
import { addStove, addWetThings } from './cafeStove.ts';
import { SIGN_UV } from './greenMaterials.ts';
import { holePath, rod, slab, THICK, type At, type Hole } from './joinery.ts';
import { tubGeometry } from './parkPieces.ts';

const B = GREEN_PLAN.boathouse;
const C = GREEN_CAFE;

/** Boards on the inside of a wall, cut round its windows. */
function lining(
  kit: Kit,
  outline: readonly (readonly [number, number])[],
  holes: readonly Hole[],
  at: At,
  turn: number,
): void {
  const shape = new Shape(outline.map(([x, y]) => new Vector2(x, y)));
  shape.holes = holes.map(holePath);
  const g = new ExtrudeGeometry(shape, { depth: 0.04, bevelEnabled: false, curveSegments: 10 });
  g.rotateY(turn);
  g.translate(...at);
  kit.hallPlanks.add(g, P.honey);
}

function shell(kit: Kit): void {
  const rise = (B.width / 2) * Math.tan(B.pitch);
  const deep = -BACK - THICK;
  const mid = BACK / 2 - THICK / 2;
  /* Floorboards, each its own tone, running to the counter. */
  for (let i = 0; i < 27; i++) {
    const x = -W + 0.11 + i * 0.3;
    const tone = P.honey.clone().multiplyScalar(0.72 + ((i * 53) % 17) / 60);
    kit.hallPlanks.box([x, Y - 0.05, mid], [0.292, 0.1, deep], tone);
  }
  kit.hall.box([0, Y - 0.08, mid], [W * 2, 0.08, deep], P.darkOak);
  const high = (x: number): number => B.eaves + rise * (1 - Math.abs(x) / (B.width / 2)) - 0.1;
  const gable = [
    [-W, 0],
    [W, 0],
    [W, high(W)],
    [0, high(0)],
    [-W, high(W)],
  ] as const;
  const panes = C.backWindows;
  lining(
    kit,
    gable,
    [
      ...panes.x.map((x) => ({ x, y: panes.sill, w: panes.width, h: panes.height })),
      { x: 0, y: B.eaves + 0.1, w: 1.9, h: 0.5, arch: true },
    ],
    [0, Y, BACK],
    0,
  );
  lining(
    kit,
    gable,
    [
      { x: 0, y: 0.001, w: 2.5, h: 2.27 },
      { x: -2.72, y: 0.62, w: 1.75, h: 1.62 },
      { x: 2.72, y: 0.62, w: 1.75, h: 1.62 },
      { x: 0, y: B.eaves + 0.05, w: 2.3, h: 0.7, arch: true },
    ],
    [0, Y, -THICK],
    Math.PI,
  );
  const long = B.depth / 2 - THICK;
  const side = [1.6, 4.2, 6.8, 9.4].map((x) => ({ x: x - B.depth / 2, y: 0.62, w: 1.4, h: 1.75 }));
  const wallTop = [
    [-long, 0],
    [long, 0],
    [long, B.eaves],
    [-long, B.eaves],
  ] as const;
  for (const s of [-1, 1] as const) {
    lining(kit, wallTop, side, [s * W, Y, -B.depth / 2], (-s * Math.PI) / 2);
    /* A painted dado under the windows, in panels, with a rail along the top of it. */
    kit.hall.box([s * (W - 0.055), Y + 0.29, mid], [0.03, 0.58, deep], P.green);
    kit.hall.box([s * (W - 0.075), Y + 0.585, mid], [0.08, 0.035, deep], P.cream);
    kit.hall.box([s * (W - 0.075), Y + 0.06, mid], [0.05, 0.12, deep], P.panel);
    for (let z = -0.6; z > BACK; z -= 0.62)
      kit.hall.box([s * (W - 0.075), Y + 0.34, z], [0.03, 0.36, 0.5], P.panel);
    /* The ceiling follows the roof, boarded, on rafters. */
    const slope = (W + 0.05) / Math.cos(B.pitch);
    const half = (under: number): readonly [number, number] => [
      (s * (W + 0.05)) / 2,
      Y + high(0) - (slope * Math.sin(B.pitch)) / 2 - under,
    ];
    const [cx, cy] = half(0.02);
    kit.hallPlanks.add(slab(deep, 0.03, slope, s * B.pitch, cx, cy, mid), P.pale);
    const [rx, ry] = half(0.11);
    for (const z of [...C.beams, -3.05, -5.75, -8.4])
      kit.hallPlanks.add(slab(0.1, 0.16, slope, s * B.pitch, rx, ry, z), P.oak);
    /* The dado carries on round the two ends, open at the doors. */
    for (const [z, from] of [
      [BACK + 0.055, 0],
      [-THICK - 0.055, 1.32],
    ] as const)
      kit.hall.box([(s * (W + from)) / 2, Y + 0.29, z], [W - from, 0.58, 0.03], P.green);
  }
  for (const z of C.beams) {
    kit.hallPlanks.box([0, Y + B.eaves - 0.12, z], [W * 2, 0.2, 0.18], P.oak);
    for (const s of [-1, 1] as const)
      kit.hallPlanks.add(
        slab(0.12, 0.12, 0.85, (s * Math.PI) / 4, s * (W - 0.32), Y + B.eaves - 0.5, z),
        P.oak,
      );
  }
}

/** A cup on its saucer, the tea in it, and the biscuit already going soft. */
function cup(kit: Kit, x: number, y: number, z: number, k: number): void {
  const colour = [P.china, P.mint, P.china, P.mustard][k % 4] ?? P.china;
  turned(
    kit.hall,
    [
      [0.002, 0],
      [0.05, 0.002],
      [0.082, 0.014],
      [0.078, 0.016],
      [0.002, 0.008],
    ],
    [x, y, z],
    colour,
    16,
  );
  turned(
    kit.hall,
    [
      [0.002, 0.012],
      [0.03, 0.012],
      [0.046, 0.035],
      [0.052, 0.082],
      [0.047, 0.082],
      [0.042, 0.05],
    ],
    [x, y, z],
    colour,
    16,
  );
  kit.hall.add(
    new CircleGeometry(0.047, 14).rotateX(-Math.PI / 2).translate(x, y + 0.072, z),
    k % 3 === 0 ? P.cocoa : P.tea,
  );
  const handle = new TorusGeometry(0.02, 0.006, 5, 10).rotateY(k);
  kit.hall.add(
    handle.translate(x + Math.cos(k) * 0.058, y + 0.05, z - Math.sin(k) * 0.058),
    colour,
  );
  const dunked = new CylinderGeometry(0.034, 0.034, 0.011, 14).rotateZ(1.15).rotateY(k * 2.1);
  kit.hall.add(dunked.translate(x + 0.012, y + 0.095, z), P.crust);
}

function stool(kit: Kit, x: number, z: number, turn: number, cushion: Color): void {
  turned(
    kit.hall,
    [
      [0.002, 0.055],
      [0.15, 0.055],
      [0.2, 0.035],
      [0.205, 0.015],
      [0.18, 0],
      [0.002, 0],
    ],
    [x, Y + GREEN_SEAT.top - 0.055, z],
    cushion,
  );
  disc(kit.hall, 0.2, 0.035, [x, Y + GREEN_SEAT.top - 0.075, z], P.oak);
  for (let k = 0; k < 4; k++) {
    const a = turn + Math.PI / 4 + (k * Math.PI) / 2;
    rod(
      kit.hall,
      [x + Math.cos(a) * 0.2, Y, z + Math.sin(a) * 0.2],
      [x + Math.cos(a) * 0.13, Y + GREEN_SEAT.top - 0.08, z + Math.sin(a) * 0.13],
      0.02,
      P.oak,
      6,
    );
  }
  contact(kit, x, z, 0.36, 0.36, 0.14);
}

/** A round table for two and its stools. */
function table(kit: Kit, n: number): void {
  const t = GREEN_CAFE_TABLES[n];
  if (t === undefined) return;
  const [x, z] = t.at;
  const top = GREEN_SEAT.table;
  disc(kit.hall, 0.46, 0.036, [x, Y + top - 0.018, z], P.top, 28);
  disc(kit.hall, 0.44, 0.02, [x, Y + top - 0.045, z], P.darkOak, 24);
  turned(
    kit.hall,
    [
      [0.26, 0],
      [0.26, 0.025],
      [0.06, 0.06],
      [0.036, 0.14],
      [0.05, 0.3],
      [0.034, 0.42],
      [0.11, top - 0.05],
    ],
    [x, Y, z],
    P.iron,
    16,
  );
  contact(kit, x, z, 0.62, 0.62, 0.3);
  (['left', 'right'] as const).forEach((side, i) => {
    const [sx, sz] = cafeSeat(t, side).at;
    stool(kit, sx, sz, t.turn, (n + i) % 2 === 0 ? P.red : P.sage);
    cup(kit, x + (sx - x) * 0.32, Y + top, z + (sz - z) * 0.32, n * 2 + i * 2);
  });
  /* A plate between them, and a jar with a twig of winter berries. */
  const px = x + Math.sin(t.turn) * 0.2;
  const pz = z + Math.cos(t.turn) * 0.2;
  disc(kit.hall, 0.11, 0.012, [px, Y + top + 0.006, pz], P.china, 18);
  for (let k = 0; k < 4; k++) {
    const y = Y + top + 0.02 + (k === 3 ? 0.014 : 0);
    disc(
      kit.hall,
      0.04,
      0.014,
      [px + Math.cos(k * 2) * 0.045, y, pz + Math.sin(k * 2) * 0.045],
      k % 2 === 0 ? P.crust : P.cocoa,
      12,
    );
  }
  const jx = x - Math.sin(t.turn) * 0.16;
  const jz = z - Math.cos(t.turn) * 0.16;
  turned(
    kit.hall,
    [
      [0.002, 0],
      [0.034, 0],
      [0.04, 0.05],
      [0.024, 0.08],
      [0.028, 0.095],
    ],
    [jx, Y + top, jz],
    P.mint,
    12,
  );
  for (let k = 0; k < 5; k++) {
    const a = k * 1.3;
    const y = Y + top + 0.2 + (k % 2) * 0.05;
    const tip: At = [jx + Math.cos(a) * 0.07, y, jz + Math.sin(a) * 0.07];
    rod(kit.hall, [jx, Y + top + 0.08, jz], tip, 0.004, P.darkOak, 4);
    kit.hall.add(new SphereGeometry(0.016, 8, 6).translate(...tip), P.red);
  }
}

/** A pendant on its cord: an enamel shade, cream inside, the lamp under it. */
function pendant(kit: Kit, x: number, z: number): void {
  const y = Y + 2.06;
  const roof = Y + B.eaves + (B.width / 2 - Math.abs(x)) * Math.tan(B.pitch) - 0.2;
  rod(kit.hall, [x, y + 0.2, z], [x, roof, z], 0.007, P.iron, 5);
  turned(
    kit.hall,
    [
      [0.226, 0],
      [0.22, 0.004],
      [0.13, 0.1],
      [0.05, 0.15],
      [0.03, 0.2],
      [0.002, 0.2],
    ],
    [x, y, z],
    P.red,
    22,
  );
  turned(
    kit.hall,
    [
      [0.02, 0.12],
      [0.12, 0.085],
      [0.216, 0.002],
    ],
    [x, y, z],
    P.cream,
    22,
  );
  kit.glow.add(new SphereGeometry(0.062, 12, 9).translate(x, y + 0.03, z), P.lamp);
}

/** Things to eat in a glass case, two shelves of them. */
function pastryCase(kit: Kit, x: number, z: number, top: number): void {
  const w = 1.3;
  kit.hall.box([x, top + 0.02, z], [w, 0.04, 0.5], P.darkOak);
  kit.hallMetal.box([x, top + 0.53, z], [w, 0.03, 0.5], P.brass);
  for (const sx of [-1, 1] as const)
    for (const sz of [-1, 1] as const)
      kit.hallMetal.box(
        [x + sx * (w / 2 - 0.012), top + 0.28, z + sz * 0.238],
        [0.024, 0.5, 0.024],
        P.brass,
      );
  kit.hall.box([x, top + 0.29, z - 0.02], [w - 0.03, 0.012, 0.36], P.cream);
  kit.glass.quad([x, top + 0.28, z + 0.245], w, 0.5, 0);
  kit.glow.box([x, top + 0.508, z + 0.18], [w - 0.1, 0.012, 0.03], P.lamp);
  for (let k = 0; k < 6; k++) {
    const px = x - w / 2 + 0.13 + k * 0.208;
    if (k % 2 === 0) {
      /* Iced rings, piled. */
      for (const [dz, dy] of [
        [0.1, 0],
        [-0.07, 0],
        [0.02, 0.05],
      ] as const) {
        const ring = new TorusGeometry(0.052, 0.03, 7, 13).rotateX(Math.PI / 2);
        kit.hall.add(ring.translate(px, top + 0.072 + dy, z + dz), P.crust);
        const ice = new TorusGeometry(0.052, 0.027, 6, 13).rotateX(Math.PI / 2);
        kit.hall.add(ice.translate(px, top + 0.082 + dy, z + dz), k === 2 ? P.cocoa : P.icing);
      }
    } else {
      /* Buns with a cap of cream. */
      for (const dz of [0.1, -0.07]) {
        const bun = new SphereGeometry(0.078, 11, 7).scale(1, 0.72, 1);
        kit.hall.add(bun.translate(px, top + 0.085, z + dz), P.bun);
        kit.hall.add(new SphereGeometry(0.03, 9, 6).translate(px, top + 0.14, z + dz), P.cream);
      }
    }
    /* Above, sandwich biscuits in stacks. */
    for (let s = 0; s < (k % 3 === 2 ? 2 : 3); s++) {
      const y = top + 0.312 + s * 0.045;
      const crust = k % 2 === 0 ? P.crust : P.cocoa;
      for (const dy of [0, 0.028]) disc(kit.hall, 0.066, 0.013, [px, y + dy, z + 0.06], crust);
      disc(kit.hall, 0.058, 0.016, [px, y + 0.014, z + 0.06], k % 2 === 0 ? P.red : P.cream);
    }
  }
}

/** The one dry biscuit, on a stand under a glass bell, with its own card. */
function dryOne(kit: Kit, x: number, z: number, top: number): void {
  turned(
    kit.hallMetal,
    [
      [0.16, 0],
      [0.16, 0.02],
      [0.04, 0.04],
      [0.03, 0.1],
      [0.18, 0.13],
      [0.2, 0.15],
      [0.002, 0.15],
    ],
    [x, top, z],
    P.brass,
    26,
  );
  const middle = top + 0.285;
  kit.hall.add(
    new CylinderGeometry(0.125, 0.125, 0.034, 28).rotateX(Math.PI / 2).translate(x, middle, z),
    P.gold,
  );
  for (let k = 0; k < 18; k++) {
    const a = (k / 18) * Math.PI * 2;
    kit.hall.add(
      new SphereGeometry(0.017, 6, 5).translate(
        x + Math.cos(a) * 0.124,
        middle + Math.sin(a) * 0.124,
        z,
      ),
      P.crust,
    );
  }
  for (let k = 0; k < 7; k++) {
    const a = k * 2.4;
    const r = 0.028 * Math.sqrt(k * 1.6);
    kit.hall.add(
      new SphereGeometry(0.0085, 6, 5).translate(
        x + Math.cos(a) * r,
        middle + Math.sin(a) * r,
        z + 0.017,
      ),
      P.tea,
    );
  }
  kit.glass.add(new CylinderGeometry(0.17, 0.17, 0.26, 24, 1, true).translate(x, top + 0.28, z));
  const dome = new SphereGeometry(0.17, 24, 8, 0, Math.PI * 2, 0, Math.PI / 2);
  kit.glass.add(dome.translate(x, top + 0.41, z));
  kit.hallMetal.add(new SphereGeometry(0.024, 10, 8).translate(x, top + 0.6, z), P.brass);
  kit.hall.box([x + 0.02, top + 0.075, z + 0.255], [0.46, 0.17, 0.014], P.cream);
  kit.signs.quad([x + 0.02, top + 0.075, z + 0.264], 0.45, 0.15, 0, SIGN_UV.dry);
}

/** The copper urn: a belly, a lid, a gauge, two taps. It is always on. */
function urn(kit: Kit, x: number, z: number, top: number): void {
  const metal = kit.hallMetal;
  turned(
    metal,
    [
      [0.2, 0],
      [0.2, 0.03],
      [0.13, 0.06],
      [0.13, 0.1],
      [0.215, 0.16],
      [0.235, 0.3],
      [0.225, 0.52],
      [0.17, 0.6],
      [0.17, 0.63],
      [0.1, 0.7],
      [0.03, 0.73],
      [0.03, 0.78],
      [0.002, 0.79],
    ],
    [x, top, z],
    P.copper,
    30,
  );
  for (const [y, r] of [
    [0.18, 0.222],
    [0.5, 0.228],
  ] as const) {
    const band = new TorusGeometry(r, 0.01, 6, 28).rotateX(Math.PI / 2);
    metal.add(band.translate(x, top + y, z), P.brass);
  }
  for (const s of [-1, 1] as const) {
    metal.add(
      new TorusGeometry(0.055, 0.011, 6, 14).translate(x + s * 0.265, top + 0.4, z),
      P.brass,
    );
    rod(
      metal,
      [x + s * 0.09, top + 0.2, z + 0.2],
      [x + s * 0.09, top + 0.2, z + 0.3],
      0.014,
      P.brass,
    );
    metal.box([x + s * 0.09, top + 0.235, z + 0.28], [0.06, 0.012, 0.012], P.brass);
  }
  kit.hall.box([x, top + 0.012, z + 0.27], [0.42, 0.024, 0.16], P.iron);
  cup(kit, x + 0.09, top + 0.026, z + 0.27, 2);
}

function till(kit: Kit, x: number, z: number, top: number): void {
  kit.hallMetal.box([x, top + 0.09, z], [0.4, 0.18, 0.36], P.brass);
  kit.hallMetal.box([x, top + 0.27, z - 0.08], [0.36, 0.2, 0.16], P.brass, 0, -0.3);
  kit.hall.box([x, top + 0.4, z - 0.1], [0.24, 0.1, 0.03], P.cream);
  turned(
    kit.hallMetal,
    [
      [0.05, 0],
      [0.048, 0.02],
      [0.02, 0.045],
      [0.002, 0.05],
    ],
    [x + 0.34, top, z + 0.22],
    P.brass,
    14,
  );
}

function counter(kit: Kit): void {
  const [cx, cz] = C.counter.at;
  const { width, depth, height } = C.counter;
  const top = Y + height;
  kit.hall.box([cx, Y + height / 2 - 0.03, cz], [width, height - 0.06, depth - 0.1], P.green);
  const panels = 6;
  for (let k = 0; k < panels; k++) {
    const x = cx - width / 2 + (width * (k + 0.5)) / panels;
    const front = cz + depth / 2 - 0.045;
    kit.hall.box([x, Y + 0.42, front], [width / panels - 0.12, 0.5, 0.025], P.panel);
    kit.hall.box([x, Y + 0.42, front + 0.009], [width / panels - 0.24, 0.38, 0.02], P.green);
  }
  kit.hall.box([cx, Y + 0.05, cz + depth / 2 - 0.06], [width, 0.1, 0.06], P.darkOak);
  kit.hallMetal.box([cx, Y + 0.14, cz + depth / 2 + 0.04], [width - 0.1, 0.025, 0.025], P.brass);
  kit.hallPlanks.box([cx, top - 0.03, cz], [width + 0.1, 0.06, depth + 0.08], P.top);
  contact(kit, cx, cz, width, depth, 0.32);
  kit.hallPlanks.box([cx, Y + C.step / 2, cz - 0.88], [width, C.step, 0.62], P.oak);
  pastryCase(kit, cx - 0.15, cz + 0.02, top);
  dryOne(kit, cx + C.dryOne, cz + 0.04, top);
  urn(kit, cx + 1.45, cz - 0.02, top);
  till(kit, cx - 1.62, cz, top);
  /* Cups waiting, stacked by the urn. */
  for (let k = 0; k < 5; k++) {
    for (let s = 0; s < (k === 2 ? 3 : 2); s++)
      turned(
        kit.hall,
        [
          [0.03, 0],
          [0.045, 0.02],
          [0.05, 0.07],
          [0.045, 0.07],
          [0.04, 0.02],
        ],
        [cx + 1.05 + (k % 2) * 0.1, top + s * 0.045, cz - 0.24 + k * 0.05],
        k % 2 === 0 ? P.china : P.mint,
        12,
      );
  }
  /* A shelf across the foot of the windows: jars against the snow. */
  const shelf = Y + C.backWindows.sill + 0.02;
  const back = BACK + 0.2;
  kit.hallPlanks.box([cx, shelf - 0.02, back], [4.5, 0.04, 0.28], P.oak);
  for (let k = 0; k < 17; k++) {
    const x = cx - 2.2 + k * 0.255;
    const tall = 0.15 + ((k * 7) % 5) * 0.035;
    const holds = [P.crust, P.cocoa, P.mustard, P.sage, P.cream][k % 5] ?? P.cream;
    disc(kit.hall, 0.066, tall * 0.8, [x, shelf + tall * 0.4, back], holds, 14);
    const jar = new CylinderGeometry(0.075, 0.075, tall, 14, 1, true);
    kit.glass.add(jar.translate(x, shelf + tall / 2, back));
    disc(kit.hall, 0.06, 0.035, [x, shelf + tall + 0.017, back], k % 3 === 0 ? P.red : P.oak, 14);
  }
}

/** The menu, chalked on a board that stands where the queue would. */
function menuBoard(kit: Kit): void {
  const [x, z] = C.menu.at;
  const turn = C.menu.turn;
  const out = (d: number): readonly [number, number] => [
    x + Math.sin(turn) * d,
    z + Math.cos(turn) * d,
  ];
  const [fx, fz] = out(0.03);
  const [sx, sz] = out(0.052);
  kit.hall.box([x, Y + 0.56, z], [0.8, 0.92, 0.04], P.oak, turn);
  kit.signs.quad([fx, Y + 0.56, fz], 0.7, 0.8, turn, SIGN_UV.menu);
  kit.hall.box([sx, Y + 0.13, sz], [0.8, 0.03, 0.05], P.oak, turn);
  for (const s of [-1, 1] as const) {
    const lx = x + Math.cos(turn) * s * 0.37;
    const lz = z - Math.sin(turn) * s * 0.37;
    kit.hall.box([lx, Y + 0.06, lz], [0.05, 0.12, 0.05], P.oak, turn);
    rod(
      kit.hall,
      [lx, Y + 0.95, lz],
      [lx - Math.sin(turn) * 0.34, Y, lz - Math.cos(turn) * 0.34],
      0.018,
      P.oak,
      6,
    );
  }
  contact(kit, x, z - 0.12, 0.7, 0.3, 0.16);
}

/** A striped runner, and the wet feet that ignored it. */
function floor(kit: Kit): void {
  const { x, from, to, width } = C.runner;
  const long = from - to;
  const band = (at: number, w: number, d: number, up: number, colour: Color): void => {
    kit.hall.box([x, Y + 0.005 + up / 2, at], [w, 0.01 + up, d], colour);
  };
  band((from + to) / 2, width, long, 0, P.runner);
  for (const s of [-1, 1] as const)
    for (const [inset, wide] of [
      [0.05, 0.035],
      [0.12, 0.012],
    ] as const)
      kit.hall.box(
        [x + s * (width / 2 - inset), Y + 0.007, (from + to) / 2],
        [wide, 0.012, long - 0.1],
        P.wheat,
      );
  /* Three narrow stripes, and three again a stride on. */
  for (let z = from - 0.3; z > to + 0.3; z -= 0.95)
    [P.wheat, P.panel, P.wheat].forEach((colour, k) => {
      band(z - k * 0.075, width - 0.3, k === 1 ? 0.05 : 0.02, 0.004, colour);
    });
  C.trail.forEach((a, i) => {
    const b = C.trail[i + 1];
    if (b === undefined) return;
    const steps = Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.3);
    for (let k = 0; k < steps; k++) {
      const side = k % 2 === 0 ? 0.08 : -0.08;
      const px = a[0] + ((b[0] - a[0]) * k) / steps + side;
      const pz = a[1] + ((b[1] - a[1]) * k) / steps;
      const wet = new CircleGeometry(0.07, 10).scale(1, 1.35, 1).rotateX(-Math.PI / 2);
      kit.glass.add(wet.translate(px, Y + 0.018, pz));
    }
  });
  /* What the boots let go of. */
  for (const [px, pz, r] of [
    [0.55, -1.25, 0.34],
    [1.3, -8.3, 0.24],
    [2.6, -8.2, 0.22],
  ] as const) {
    const pool = new CircleGeometry(r, 20).scale(1.3, 0.8, 1).rotateX(-Math.PI / 2);
    kit.glass.add(pool.translate(px, Y + 0.02, pz));
  }
}

/** Tub number four. It hangs where everyone can learn from it. */
function retiredTub(kit: Kit): void {
  const [x, z] = C.tub.at;
  const y = Y + C.tub.hangs;
  const tub = tubGeometry('mint');
  tub.rotateY(Math.PI / 2 + 0.25);
  tub.translate(x, y, z);
  adopt(kit.hall, tub);
  for (const s of [-1, 1] as const)
    for (const f of [-0.35, 0.35])
      rod(
        kit.hall,
        [x + s * 0.62, y + 0.62, z + f],
        [x + s * 0.62, Y + 4.3, z + f * 0.4],
        0.013,
        P.pale,
        5,
      );
  kit.signs.quad([x - 0.1, y + 0.33, z + 0.57], 0.86, 0.29, 0.06, SIGN_UV.tub);
}

export function addCafe(kit: Kit, winter: boolean): void {
  shell(kit);
  floor(kit);
  counter(kit);
  menuBoard(kit);
  addStove(kit);
  addWetThings(kit, winter);
  GREEN_CAFE_TABLES.forEach((t, n) => {
    table(kit, n);
    pendant(kit, t.at[0], t.at[1]);
  });
  for (const [x, z] of C.lamps) pendant(kit, x, z);
  retiredTub(kit);
}
