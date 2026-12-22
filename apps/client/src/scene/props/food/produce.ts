/**
 * Vegetables and fruit, whole, as they come home from the shop. The cooking
 * game cuts up the same things (`games/cooking/cuts.ts`).
 */

import {
  BufferAttribute,
  CatmullRomCurve3,
  Color,
  TorusGeometry,
  Vector3,
  type BufferGeometry,
} from 'three';
import {
  bevelled,
  dice,
  faces,
  sheet,
  strand,
  tinted,
  turned,
  turnedOver,
  type At,
  type Outline,
} from './form.ts';
import { gloss, matte, type FoodMaker, type Piece } from './piece.ts';

/** `t` runs along it from 0 to 1, `a` round it in radians. */
type Along<T> = (t: number, a: number) => T;

/** Something grown rather than made: a soft shape along a bent line, thick and coloured from point to point. */
function grown(
  line: readonly At[],
  thick: Along<number>,
  tone: Along<string>,
  around: number,
  along: number,
): BufferGeometry {
  const curve = new CatmullRomCurve3(line.map((p) => new Vector3(...p)));
  const { normals, binormals } = curve.computeFrenetFrames(along, false);
  const colours: number[] = [];
  const colour = new Color();
  const [spot, middle] = [new Vector3(), new Vector3()];
  const shape = sheet(around, along, (u, v) => {
    const [a, step] = [u * Math.PI * 2, Math.round(v * along)];
    const [n, b] = [normals[step], binormals[step]];
    curve.getPointAt(v, middle);
    const r = thick(v, a);
    if (n !== undefined && b !== undefined) {
      spot
        .copy(middle)
        .addScaledVector(n, Math.cos(a) * r)
        .addScaledVector(b, Math.sin(a) * r);
    }
    colours.push(...colour.set(tone(v, a)).toArray());
    return [spot.x, spot.y, spot.z];
  });
  shape.setAttribute('color', new BufferAttribute(new Float32Array(colours), 3));
  return sealed(shape, around, along);
}

/** The seam up the side is shaded as one skin and not as an edge. */
function sealed(shape: BufferGeometry, around: number, along: number): BufferGeometry {
  const out = shape.getAttribute('normal');
  const n = new Vector3();
  for (let row = 0; row <= along; row += 1) {
    const [i, j] = [row * (around + 1), row * (around + 1) + around];
    n.set(out.getX(i) + out.getX(j), out.getY(i) + out.getY(j), out.getZ(i) + out.getZ(j));
    n.normalize();
    out.setXYZ(i, n.x, n.y, n.z);
    out.setXYZ(j, n.x, n.y, n.z);
  }
  return shape;
}

/** Round at both ends, and full between: how thick something is along itself. */
const blunt = (t: number, head: number, tail: number): number =>
  Math.sqrt(Math.max(0, 1 - Math.max(0, 1 - t / head) ** 2)) *
  Math.sqrt(Math.max(0, 1 - Math.max(0, 1 - (1 - t) / tail) ** 2));

/** A leaf seen from either side: two folds of it, from its stalk to its tip. */
export function leaf(from: Vector3, to: Vector3, wide: Vector3): readonly (readonly At[])[] {
  const mid = from.clone().lerp(to, 0.45);
  const at = (v: Vector3): At => [v.x, v.y, v.z];
  const [l, r] = [mid.clone().add(wide), mid.clone().sub(wide)];
  return [
    [at(from), at(l), at(to), at(r)],
    [at(r), at(to), at(l), at(from)],
  ];
}

const CARROT = ['#e8681a', '#d4560c', '#f18a3a'] as const;

/** Five carrots with their tops on, tied where the leaves start. */
export const carrots: FoodMaker = (fine) => {
  const roll = dice(17);
  /* Where each lies: along from the band, up, across, and how it points. */
  const laid: readonly (readonly [number, number, number, number])[] = [
    [0, 0.0205, -0.043, -0.12],
    [0.006, 0.0215, -0.002, 0.03],
    [-0.004, 0.0205, 0.04, 0.16],
    [0.004, 0.0535, -0.022, -0.05],
    [-0.008, 0.0525, 0.019, 0.1],
  ];
  const roots: BufferGeometry[] = [];
  const green: BufferGeometry[] = [];
  const leaves: (readonly At[])[] = [];
  for (const [x, y, z, yaw] of laid) {
    const [long, fat, bend] = [0.165 + roll() * 0.03, 0.02 + roll() * 0.0025, roll() * 0.012];
    const on = (d: number, up = 0): At => [
      x - 0.02 + Math.cos(yaw) * d,
      y + up,
      z * 0.8 + Math.sin(yaw) * d,
    ];
    const seed = roll() * 9;
    roots.push(
      grown(
        [on(0), on(long * 0.35, 0.001), on(long * 0.7, -0.001), on(long, -bend)],
        (t) =>
          fat *
          blunt(t, 0.09, 0.05) *
          (1 - t * 0.68) *
          (fine ? 1 + Math.sin(t * 46 + seed) * 0.018 : 1),
        (t, a) => {
          const ring = Math.sin(t * 60 + seed) + Math.sin(a * 2 + t * 23 + seed) * 0.7;
          return t < 0.03
            ? '#8a8a35'
            : ring > 1.25
              ? CARROT[1]
              : ring < -1.3
                ? CARROT[2]
                : CARROT[0];
        },
        fine ? 10 : 5,
        fine ? 10 : 3,
      ),
    );
    for (let i = 0; i < (fine ? 3 : 1); i += 1) {
      const [side, lift, reach] = [
        (i - 1) * 0.4 + roll() * 0.3,
        roll() * 0.035,
        0.1 + roll() * 0.03,
      ];
      const tip = on(-reach, Math.max(-y + 0.008, lift - 0.01));
      const line: readonly At[] = [
        on(0.004),
        on(-0.035, 0.003),
        [tip[0], tip[1], tip[2] + side * 0.06],
      ];
      if (fine) green.push(strand(line, 0.0026, 3, 3));
      const curve = new CatmullRomCurve3(line.map((p) => new Vector3(...p)));
      /* The fronds: pairs of small leaves, longest in the middle, one at the tip. */
      const pairs = fine ? 4 : 1;
      for (let k = 0; k < pairs; k += 1) {
        const t = fine ? 0.42 + (k / pairs) * 0.55 : 0.5;
        const root = curve.getPointAt(t);
        const ahead = curve.getTangentAt(t);
        for (const hand of [-1, 1]) {
          const span = (fine ? 0.02 + Math.sin(((k + 1) / 6) * Math.PI) * 0.014 : 0.05) * hand;
          const out = new Vector3(-ahead.z, 0.25 + roll() * 0.3, ahead.x).normalize();
          const end = root.clone().addScaledVector(out, span).addScaledVector(ahead, 0.022);
          end.y = Math.max(0.003, root.y + Math.abs(span) * 0.35);
          leaves.push(...leaf(root, end, ahead.clone().multiplyScalar(fine ? 0.0075 : 0.02)));
        }
      }
    }
  }
  const band = new TorusGeometry(1, 0.11, fine ? 5 : 3, fine ? 18 : 6);
  band
    .scale(0.021, 0.027, 0.03)
    .rotateY(Math.PI / 2)
    .translate(-0.052, 0.036, 0);
  return [
    ...roots.map((shape) => matte('#ffffff', shape)),
    ...green.map((shape) => matte('#6fa03a', shape)),
    matte(
      '#ffffff',
      tinted(faces(leaves), (p) => (p.x < -0.1 ? '#4f9a35' : '#3c8029')),
    ),
    ...(fine ? [matte('#3b6fb5', band)] : []),
  ];
};

/** Three onions in papery skins, one leaning on the others. */
export const onions: FoodMaker = (fine) => {
  const skin: Outline = fine
    ? [
        [0.001, 0.002],
        [0.012, 0],
        [0.031, 0.011],
        [0.043, 0.03],
        [0.043, 0.046],
        [0.034, 0.063],
        [0.019, 0.074],
        [0.008, 0.082],
        [0.0065, 0.093],
        [0.009, 0.101],
      ]
    : [
        [0, 0],
        [0.036, 0.018],
        [0.041, 0.044],
        [0.014, 0.075],
        [0, 0.098],
      ];
  const spots: readonly (readonly [At, At])[] = [
    [
      [-0.047, 0, 0.012],
      [0.05, 0, 0.12],
    ],
    [
      [0.045, 0, 0.022],
      [0.08, 1, -0.1],
    ],
    [
      [0.006, 0.034, -0.052],
      [-1.0, 0.3, 0.25],
    ],
  ];
  return spots.flatMap(([at, lean], i): Piece[] => {
    const set = (shape: BufferGeometry): BufferGeometry =>
      shape
        .rotateX(lean[0])
        .rotateZ(lean[2])
        .rotateY(lean[1])
        .translate(...at);
    const around = fine ? 22 : 7;
    const body = tinted(turned(skin, around), (p) => {
      /* Papery streaks from root to neck, and one patch where a skin has come off. */
      const a = Math.atan2(p.z, p.x);
      const streak = Math.sin(a * 11 + i * 2) + Math.sin(a * 5 + i);
      if (p.y > 0.078) return '#b98a45';
      if (i !== 2 && Math.abs(a - 1.2) < 0.55 && p.y > 0.02) return '#f6ecd2';
      return streak > 0.9 ? '#d39a4c' : streak < -0.8 ? '#e9c27e' : '#dfae62';
    });
    if (!fine) return [gloss('#ffffff', set(body))];
    const beard = Array.from({ length: 6 }, (_, k): At[] => {
      const a = (k / 6) * Math.PI * 2;
      return [
        [Math.cos(a) * 0.004, 0.004, Math.sin(a) * 0.004],
        [Math.cos(a) * 0.012, 0.0005, Math.sin(a) * 0.012],
        [Math.cos(a) * 0.017, 0.004, Math.sin(a) * 0.017],
      ];
    });
    return [
      gloss('#ffffff', set(body)),
      ...beard.map((line) => matte('#c9b183', set(strand(line, 0.0009, 2, 3)))),
    ];
  });
};

/** A card punnet of mushrooms, one on its back showing its gills. */
export const mushrooms: FoodMaker = (fine) => {
  const cap: Outline = fine
    ? [
        [0.009, 0.014],
        [0.024, 0.009],
        [0.0285, 0.012],
        [0.0275, 0.022],
        [0.019, 0.032],
        [0.008, 0.0365],
        [0, 0.037],
      ]
    : [
        [0, 0.01],
        [0.028, 0.013],
        [0.019, 0.032],
        [0, 0.037],
      ];
  const stem: Outline = [
    [0, -0.012],
    [0.011, -0.012],
    [0.0085, 0],
    [0.0095, 0.014],
  ];
  const roll = dice(23);
  const spots: At[] = [];
  for (let row = 0; row < 3; row += 1) {
    for (let k = 0; k < 4 - (row % 2); k += 1) {
      spots.push([
        (k - 1.5 + (row % 2) * 0.5) * 0.05 + (roll() - 0.5) * 0.008,
        0.045 + roll() * 0.012 + (row === 1 ? 0.012 : 0),
        (row - 1) * 0.045 + (roll() - 0.5) * 0.006,
      ]);
    }
  }
  const heads = spots
    .filter((_, i) => fine || i % 3 !== 1)
    .flatMap((at, i): Piece[] => {
      const over = fine ? i === 5 || i === 9 : false;
      const tan = i % 3 === 1;
      const [grow, lx, lz] = [0.92 + roll() * 0.2, (roll() - 0.5) * 0.6, (roll() - 0.5) * 0.6];
      const set = (shape: BufferGeometry): BufferGeometry =>
        shape
          .scale(grow, grow, grow)
          .rotateX(over ? 2.4 : lx + (at[2] > 0.03 ? 0.3 : 0))
          .rotateZ(lz)
          .translate(at[0], at[1] + (over ? 0.03 : 0), at[2]);
      const top = tinted(turned(cap, fine ? 13 : 6), (p) =>
        p.y < 0.0145 && Math.hypot(p.x, p.z) < 0.026
          ? '#a8876a'
          : p.y > 0.031
            ? tan
              ? '#c99a68'
              : '#fff6e6'
            : tan
              ? '#b5814f'
              : '#ecdcc0',
      );
      return [
        matte('#ffffff', set(top)),
        ...(over ? [matte('#f3e8d4', set(turned(stem, 9)))] : []),
      ];
    });
  /* The punnet: four leaning sides and a floor, thin as card. */
  const [w, d, h] = [0.104, 0.074, 0.052];
  const wall = (v: number): number => 0.86 + v * 0.14;
  const box = sheet(fine ? 4 : 4, 1, (u, v) => {
    const corner = Math.round(u * 4) % 4;
    const [x, z] = [
      [1, 1],
      [1, -1],
      [-1, -1],
      [-1, 1],
    ][corner] ?? [1, 1];
    return [(x ?? 1) * w * wall(v), v * h, (z ?? 1) * d * wall(v)];
  });
  const rim = fine
    ? [
        bevelled([w * 2 + 0.008, 0.005, 0.008], 0.002, [0, h, d], false),
        bevelled([w * 2 + 0.008, 0.005, 0.008], 0.002, [0, h, -d], false),
        bevelled([0.008, 0.005, d * 2], 0.002, [w, h, 0], false),
        bevelled([0.008, 0.005, d * 2], 0.002, [-w, h, 0], false),
      ]
    : [];
  return [
    ...heads,
    ...[box, turnedOver(box)].map((shape) => matte('#4e7f9e', shape.toNonIndexed())),
    ...rim.map((shape) => matte('#6b9ab6', shape)),
    matte('#3d6781', bevelled([w * 1.72, 0.004, d * 1.72], 0.001, [0, 0.003, 0], false)),
  ];
};

/** A sack rolled down over potatoes, and one that got out. */
export const potatoes: FoodMaker = (fine) => {
  const roll = dice(31);
  const spots: readonly (readonly [At, number])[] = [
    [[-0.045, 0.165, 0.03], 0.3],
    [[0.04, 0.17, 0.035], -0.5],
    [[0.045, 0.172, -0.035], 0.9],
    [[-0.035, 0.175, -0.035], 1.7],
    [[0.002, 0.2, 0.002], 0.1],
    [[0.135, 0.032, 0.06], 0.5],
  ];
  const lumps = spots.slice(fine ? 0 : 1).map(([at, yaw]) => {
    const [seed, long] = [roll() * 9, 0.044 + roll() * 0.008];
    const point = (d: number, y = 0): At => [
      at[0] + Math.cos(yaw) * d,
      at[1] + y,
      at[2] + Math.sin(yaw) * d,
    ];
    return grown(
      [point(-long), point(-long * 0.3, 0.003), point(long * 0.4, 0.001), point(long)],
      (t, a) =>
        0.0305 *
        blunt(t, 0.5, 0.42) *
        (1 + Math.sin(a * 2 + seed) * 0.07 + Math.sin(a * 3 + t * 7 + seed) * 0.045),
      (t, a) => {
        /* Dust, and the odd eye. */
        const mark = Math.sin(a * 3 + seed) * Math.sin(t * 13 + seed * 2);
        return mark > 0.82 ? '#8a6234' : mark < -0.55 ? '#d8b27a' : '#c79a5c';
      },
      fine ? 11 : 6,
      fine ? 9 : 3,
    );
  });
  const wall = (v: number): readonly [number, number] => {
    if (v < 0.76) {
      return [0.1 + Math.sin(Math.min(1, v * 1.7) * Math.PI) * 0.016 - v * 0.012, v * 0.2];
    }
    const t = (v - 0.76) / 0.24;
    return [0.091 + Math.sin(t * Math.PI) * 0.016, 0.152 + Math.sin(t * Math.PI * 0.95) * 0.018];
  };
  const [round, up] = fine ? [22, 9] : [8, 2];
  const sack = tinted(
    sealed(
      turnedOver(
        sheet(round, up, (u, v) => {
          const a = u * Math.PI * 2;
          const [r, y] = wall(v);
          const slump = fine
            ? Math.sin(a * 6 + y * 12) * 0.005 * (0.4 + v) + Math.sin(a * 2 + 1) * 0.005 * (1 - v)
            : 0;
          return [Math.sin(a) * (r + slump), y, Math.cos(a) * (r + slump) * 0.84];
        }),
      ),
      round,
      up,
    ),
    (p) =>
      p.y > 0.152
        ? '#fff6e2'
        : Math.sin(Math.atan2(p.x, p.z) * 6 + p.y * 12) > 0.3
          ? '#fff1d6'
          : '#eadcbd',
  );
  return [
    ...lumps.map((shape) => matte('#ffffff', shape)),
    matte('#e2c795', sack),
    matte('#b7955f', turnedOver(sack)),
  ];
};

/** Three sweet potatoes, knobbly and pointed at both ends. */
export const sweetPotatoes: FoodMaker = (fine) => {
  const laid: readonly (readonly [At, number, number])[] = [
    [[-0.008, 0.039, 0.034], 0.1, 1],
    [[0.01, 0.037, -0.036], -0.16, 0.95],
    [[0, 0.09, 0.002], 0.34, 0.86],
  ];
  return laid.map(([at, yaw, grow], i) => {
    const long = 0.112 * grow;
    const point = (d: number, y: number, side: number): At => [
      at[0] + Math.cos(yaw) * d - Math.sin(yaw) * side,
      at[1] + y,
      at[2] + Math.sin(yaw) * d + Math.cos(yaw) * side,
    ];
    return matte(
      '#ffffff',
      grown(
        [
          point(-long, 0.006, 0.01),
          point(-long * 0.55, 0.001, 0.002),
          point(long * 0.3, 0, -0.003),
          point(long, 0.008, 0.007),
        ],
        (t, a) =>
          0.036 *
          grow *
          (0.13 + 0.87 * Math.sin(Math.PI * Math.min(1, t * 1.06 + 0.02)) ** 0.72) *
          Math.min(1, blunt(t, 0.05, 0.05) + 0.02) *
          (1 + (fine ? Math.sin(a * 2 + t * 8 + i) * 0.05 + Math.sin(t * 27 + i * 3) * 0.02 : 0)),
        (t, a) => {
          const vein = Math.sin(t * 41 + Math.sin(a + i) * 2.2 + i * 2);
          return t < 0.05 || t > 0.95
            ? '#7a3a2c'
            : vein > 0.86
              ? '#762c22'
              : vein < -0.6
                ? '#ad5342'
                : '#9a4334';
        },
        fine ? 15 : 8,
        fine ? 18 : 5,
      ),
    );
  });
};

/** Six spring onions in a rubber band, white at one end and green at the other. */
export const springOnions: FoodMaker = (fine) => {
  const roll = dice(41);
  const spots: readonly (readonly [number, number])[] = [
    [0.0105, -0.024],
    [0.0105, 0],
    [0.0105, 0.024],
    [0.0275, -0.012],
    [0.0275, 0.012],
    [0.0435, 0],
  ];
  const stalks = spots.slice(fine ? 0 : 1).flatMap(([y, z], i): Piece[] => {
    const [start, fan] = [-0.15 + roll() * 0.014, z * 1.6 + (roll() - 0.5) * 0.02];
    const end: At = [0.15 + roll() * 0.02, Math.max(0.006, y * 0.5 + roll() * 0.012), z + fan];
    const line: readonly At[] = [[start, y, z * 1.12], [-0.06, y, z * 0.94], [0.04, y, z], end];
    const stalk = grown(
      line,
      (t) =>
        (t < 0.12 ? 0.0085 + Math.sin((t / 0.12) * Math.PI) * 0.0028 : 0.0085) *
        blunt(t, 0.03, 0.02) *
        (1 - Math.max(0, t - 0.55) * 0.7),
      (t) =>
        t < 0.16
          ? '#fdfbf0'
          : t < 0.32
            ? '#e6efc6'
            : t < 0.46
              ? '#a9cc74'
              : t < 0.7
                ? '#5fa046'
                : '#418a38',
      fine ? 9 : 4,
      fine ? 11 : 4,
    );
    if (!fine) return [gloss('#ffffff', stalk)];
    /* The green splits into blades, and the white still has its roots on. */
    const blades = [-1, 1].flatMap((hand) => {
      const root = new Vector3(0.062, y, z);
      const tip = new Vector3(
        end[0] - 0.012 * hand,
        y + 0.014 + roll() * 0.014,
        z + fan * 0.6 + hand * 0.022,
      );
      return leaf(root, tip, new Vector3(0, 0.003, 0.0055));
    });
    const hairs = [-1, 0, 1].map((k) =>
      strand(
        [
          [start + 0.002, y, z * 1.12],
          [start - 0.01, y + k * 0.004, z * 1.12 + k * 0.003],
          [start - 0.018, Math.max(0.001, y + k * 0.008), z * 1.12 + ((i % 3) - 1) * 0.004],
        ],
        0.0007,
        2,
        3,
      ),
    );
    return [
      gloss('#ffffff', stalk),
      matte('#4c9440', faces(blades)),
      ...hairs.map((shape) => matte('#d8cfae', shape)),
    ];
  });
  const band = (x: number): BufferGeometry => {
    const loop = new TorusGeometry(1, 0.055, 4, 18);
    return loop
      .scale(0.036, 0.0275, 0.04)
      .rotateY(Math.PI / 2)
      .translate(x, 0.0265, 0);
  };
  return [
    ...stalks,
    ...(fine ? [matte('#c8412f', band(-0.055)), matte('#c8412f', band(0.03))] : []),
  ];
};

/** Three sweet peppers: red, yellow and green. */
export const peppers: FoodMaker = (fine) => {
  const each: readonly (readonly [At, At, string, string])[] = [
    [[-0.052, 0, 0.02], [0, 0.4, 0.06], '#d42a1c', '#a81a12'],
    [[0.05, 0, 0.028], [0.05, 1.3, -0.05], '#f5b81f', '#dc920c'],
    [[0.004, 0.002, -0.056], [-0.06, 2.2, 0.03], '#4f9a34', '#357324'],
  ];
  const [around, up] = fine ? [26, 11] : [8, 4];
  return each.flatMap(([at, lean, colour, deep], i): Piece[] => {
    const set = (shape: BufferGeometry): BufferGeometry =>
      shape
        .rotateY(lean[1])
        .rotateX(lean[0])
        .rotateZ(lean[2])
        .translate(...at);
    /* Three and a half lobes: a real one is never even. */
    const lobe = (a: number): number => Math.abs(Math.sin(a * 1.5 + i)) ** 0.7;
    const body = sealed(
      sheet(around, up, (u, v) => {
        const a = u * Math.PI * 2;
        const l = lobe(a);
        /* Under, up the side, over the shoulder and down into the dimple the stalk sits in. */
        const k = v * Math.PI;
        const side = Math.sin(k) ** 0.42;
        const r = 0.044 * side * (0.86 + 0.14 * l) * (0.9 + 0.1 * v) + (v > 0.95 ? 0 : 0.001);
        const y =
          0.048 - Math.cos(k) * 0.048 * (0.9 + 0.1 * l) - (v > 0.86 ? (v - 0.86) * 0.11 : 0);
        return [Math.sin(a) * r, Math.max(0, y + 0.004 * (1 - l) * (1 - v)), Math.cos(a) * r];
      }),
      around,
      up,
    );
    const skin = tinted(body, (p) =>
      lobe(Math.atan2(p.x, p.z)) < 0.42 || p.y > 0.091 ? deep : colour,
    );
    const stalk: readonly At[] = [
      [0, 0.078, 0],
      [0.001, 0.097, 0.001],
      [0.01, 0.114, 0.003],
    ];
    const hat = turned(
      [
        [0.0165, 0.0855],
        [0.012, 0.0905],
        [0.005, 0.0935],
      ],
      7,
    );
    return [
      gloss('#ffffff', set(skin)),
      ...(fine
        ? [matte('#5d9238', set(strand(stalk, 0.0048, 4, 6))), matte('#4a7d2c', set(hat))]
        : [matte('#5d9238', set(strand(stalk, 0.005, 1, 3)))]),
    ];
  });
};

/** A bunch of five bananas. Two are going brown. */
export const bananas: FoodMaker = (fine) => {
  const crown: At = [-0.088, 0.098, 0];
  const fingers = [-2, -1, 0, 1, 2].map((k): Piece => {
    const yaw = k * 0.2;
    const old = k === 1 || k === -2;
    /* A smile standing on its back: down from the crown, along, and up again. */
    const point = (d: number, y: number): At => [
      crown[0] + Math.cos(yaw) * d,
      y + Math.abs(k) * 0.002,
      k * 0.008 + Math.sin(yaw) * d,
    ];
    return gloss(
      '#ffffff',
      grown(
        [
          point(0, crown[1]),
          point(0.02, 0.07),
          point(0.058, 0.034),
          point(0.108, 0.0205),
          point(0.155, 0.034),
          point(0.186, 0.064),
        ],
        (t, a) => {
          const body = 0.0195 * blunt(Math.max(0, t - 0.1), 0.16, 0.13);
          const neck = 0.0062;
          const five = fine ? 1 + Math.cos(a * 5) * 0.045 : 1;
          return t === 1 ? 0 : Math.max(neck, body) * five;
        },
        (t, a) => {
          if (t > 0.955) return '#4a3620';
          if (t < 0.06) return '#8a8a3a';
          if (t < 0.17) return '#c9c04a';
          const spot = Math.sin(t * 31 + a * 2 + k) * Math.sin(a * 3 + t * 11);
          if (old && spot > 0.42) return '#7a5426';
          return Math.cos(a * 5) > 0.8 ? '#e2b322' : '#f6cc33';
        },
        fine ? 11 : 5,
        fine ? 16 : 5,
      ),
    );
  });
  const join = turned(
    [
      [0, -0.012],
      [0.013, -0.01],
      [0.015, 0],
      [0.011, 0.012],
      [0, 0.014],
    ],
    fine ? 10 : 5,
  )
    .scale(0.75, 1, 1.5)
    .rotateZ(0.5)
    .translate(...crown);
  return [...fingers, matte('#6f6230', join)];
};
