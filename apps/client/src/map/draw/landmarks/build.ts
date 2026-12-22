/**
 * The few shapes a landmark is built from: real solids, in their own units, x
 * east, y up and z south, foot on the ground at the origin.
 *
 * A model is a list of parts in the order they stand on one another; each part
 * is a handful of flat faces. `paintModel.ts` puts them through the map's own
 * view, under the map's own sun.
 */

export type V3 = readonly [x: number, y: number, z: number];

/**
 * How a face takes the winter and the night.
 * - `roof`: snow lies on it inside its rim.
 * - `round`: part of a curve: snow lies only along the very top.
 * - `slope`: a hillside: white all over in winter but where it is sheer.
 * - `bare`: nothing settles on it.
 * - `glow`: a window or a lamp, lit after dark.
 */
export type Skin = 'wall' | 'roof' | 'round' | 'slope' | 'bare' | 'glow';

export interface Face {
  readonly points: readonly V3[];
  readonly normal: V3;
  readonly colour: string;
  readonly skin: Skin;
}

export interface Part {
  readonly faces: readonly Face[];
  /** Lies on the part before it and casts nothing: a window, a stripe. */
  readonly trim?: boolean;
}

export interface Light {
  readonly at: V3;
  readonly colour: string;
  readonly reach: number;
}

/** When a moving thing is drawn: seconds the map has been open, and since it was tapped. */
export interface Moment {
  readonly seconds: number;
  readonly tapped: number | null;
}

/** Parts that move by themselves, or when somebody taps them. */
export interface Moving {
  readonly parts: readonly Part[];
  /** Lamps that shine on them, over and above the model's own. */
  readonly lights?: readonly Light[];
  /** Where each point of it is at that moment; null while it is not there at all. */
  readonly pose: (moment: Moment) => ((point: V3) => V3) | null;
}

export interface Model {
  readonly parts: readonly Part[];
  readonly lights: readonly Light[];
  /** Stands on the parts, and is painted after them. */
  readonly moving?: readonly Moving[];
}

/** Nothing has moved yet: how a landmark stands in a picture that is painted once. */
export const AT_REST: Moment = { seconds: 0, tapped: null };

const minus = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a: V3, b: V3): V3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
export const dot = (a: V3, b: V3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = (a: V3): V3 => {
  const long = Math.hypot(...a) || 1;
  return [a[0] / long, a[1] / long, a[2] / long];
};
const along = (from: V3, way: V3, by: number): V3 => [
  from[0] + way[0] * by,
  from[1] + way[1] * by,
  from[2] + way[2] * by,
];

export function middleOf(points: readonly V3[]): V3 {
  const n = Math.max(1, points.length);
  const sum = points.reduce<V3>((s, q) => [s[0] + q[0], s[1] + q[1], s[2] + q[2]], [0, 0, 0]);
  return [sum[0] / n, sum[1] / n, sum[2] / n];
}

/** A face, its normal turned to point away from `inside`. */
export function face(points: readonly V3[], inside: V3, colour: string, skin: Skin = 'wall'): Face {
  const [a, b, c] = points;
  if (a === undefined || b === undefined || c === undefined)
    return { points, normal: [0, 1, 0], colour, skin };
  const normal = unit(cross(minus(b, a), minus(c, a)));
  return dot(normal, minus(middleOf(points), inside)) < 0
    ? { points, normal: [-normal[0], -normal[1], -normal[2]], colour, skin }
    : { points, normal, colour, skin };
}

export interface BoxOf {
  /** The middle of its foot. */
  readonly at: V3;
  readonly size: V3;
  readonly wall: string;
  readonly roof?: string;
  /** Radians it is turned on the ground. */
  readonly turn?: number;
  /** Its top is this share of its foot. */
  readonly taper?: number;
  /** How far its top stands off its foot, east and south: a wall that has given up. */
  readonly lean?: readonly [x: number, z: number];
  readonly skin?: Skin;
  readonly top?: Skin;
}

export function box(of: BoxOf): Part {
  const { at, size, wall, roof, turn = 0, taper = 1, lean = [0, 0], skin = 'wall' } = of;
  const [w, h, d] = size;
  const cos = Math.cos(turn);
  const sin = Math.sin(turn);
  const corner = (x: number, y: number, z: number): V3 => [
    at[0] + x * cos + z * sin + (lean[0] * y) / h,
    at[1] + y,
    at[2] - x * sin + z * cos + (lean[1] * y) / h,
  ];
  const ring = (y: number, by: number): readonly [V3, V3, V3, V3] => [
    corner((-w / 2) * by, y, (d / 2) * by),
    corner((w / 2) * by, y, (d / 2) * by),
    corner((w / 2) * by, y, (-d / 2) * by),
    corner((-w / 2) * by, y, (-d / 2) * by),
  ];
  const [a, b, c, e] = ring(0, 1);
  const [f, g, i, j] = ring(h, taper);
  const inside = corner(0, h / 2, 0);
  return {
    faces: [
      face([a, b, g, f], inside, wall, skin),
      face([b, c, i, g], inside, wall, skin),
      face([c, e, j, i], inside, wall, skin),
      face([e, a, f, j], inside, wall, skin),
      face([f, g, i, j], inside, roof ?? wall, of.top ?? 'roof'),
    ],
  };
}

/** A pitched roof over a foot of `size`, its ridge running east or south. */
export function pitched(
  at: V3,
  [w, h, d]: V3,
  colour: string,
  gable: string,
  ridge: 'east' | 'south',
): Part {
  const y = at[1];
  const spot = (x: number, up: number, z: number): V3 => [at[0] + x, y + up, at[2] + z];
  const [a, b, c, e] = [
    spot(-w / 2, 0, d / 2),
    spot(w / 2, 0, d / 2),
    spot(w / 2, 0, -d / 2),
    spot(-w / 2, 0, -d / 2),
  ];
  const inside = spot(0, h * 0.3, 0);
  if (ridge === 'east') {
    const [l, r] = [spot(-w / 2, h, 0), spot(w / 2, h, 0)];
    return {
      faces: [
        face([e, c, r, l], inside, colour, 'roof'),
        face([b, c, r], inside, gable),
        face([a, e, l], inside, gable),
        face([a, b, r, l], inside, colour, 'roof'),
      ],
    };
  }
  const [near, far] = [spot(0, h, d / 2), spot(0, h, -d / 2)];
  return {
    faces: [
      face([a, e, far, near], inside, colour, 'roof'),
      face([b, c, far, near], inside, colour, 'roof'),
      face([a, b, near], inside, gable),
      face([c, e, far], inside, gable),
    ],
  };
}

type Ring = readonly [along: number, radius: number, colour: string];

/** A shape turned on an axis: a hill, a drum, a post, a carrot. */
export function turned(
  from: V3,
  way: V3,
  rings: readonly Ring[],
  options: { readonly sides?: number; readonly skin?: Skin; readonly cap?: Skin } = {},
): Part {
  const { sides = 12, skin = 'wall', cap = 'roof' } = options;
  const axis = unit(way);
  const side = unit(cross(Math.abs(axis[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], axis));
  const up = cross(axis, side);
  const loops = rings.map(([by, radius]) => {
    const middle = along(from, axis, by);
    return Array.from({ length: sides }, (_, k): V3 => {
      const turn = ((k + 0.5) / sides) * Math.PI * 2;
      return along(along(middle, side, Math.cos(turn) * radius), up, Math.sin(turn) * radius);
    });
  });
  const faces: Face[] = [];
  rings.slice(1).forEach(([b], r) => {
    const near = loops[r] ?? [];
    const far = loops[r + 1] ?? [];
    const [a, , colour] = rings[r] ?? [0, 0, '#ffffff'];
    const inside = along(from, axis, (a + b) / 2);
    for (let k = 0; k < sides; k += 1) {
      const next = (k + 1) % sides;
      const quad = [near[k], near[next], far[next], far[k]].filter((q) => q !== undefined);
      faces.push(face(quad, inside, colour, skin));
    }
  });
  const last = rings[rings.length - 1];
  const end = loops[loops.length - 1];
  if (last !== undefined && end !== undefined && last[1] > 0.2)
    faces.push(face(end, along(from, axis, last[0] - 1), last[2], cap));
  return { faces };
}

/** An egg, long along `way`: a body, a head, a round hedge. */
export function ball(
  middle: V3,
  way: V3,
  long: number,
  round: number,
  colour: string,
  options: { readonly skin?: Skin; readonly sides?: number } = {},
): Part {
  const { skin = 'round', sides = 12 } = options;
  const steps = 7;
  const rings = Array.from({ length: steps + 1 }, (_, k): Ring => {
    const turn = (k / steps) * Math.PI;
    return [-Math.cos(turn) * long, Math.max(0.01, Math.sin(turn) * round), colour];
  });
  return turned(middle, way, rings, { sides, skin, cap: skin });
}

/** A flat thing with an outline and a thickness: a wing, a sail, a shirt on a line. */
export function plate(
  outline: readonly V3[],
  thick: V3,
  colour: string,
  skin: Skin = 'bare',
): Part {
  const back = outline.map((q): V3 => [q[0] + thick[0], q[1] + thick[1], q[2] + thick[2]]);
  const inside = middleOf([...outline, ...back]);
  return {
    faces: [
      face(back, inside, colour, skin),
      face(outline, inside, colour, skin),
      ...outline.map((a, k) => {
        const n = (k + 1) % outline.length;
        const quad = [a, outline[n], back[n], back[k]].filter((q) => q !== undefined);
        return face(quad, inside, colour, skin);
      }),
    ],
  };
}

/** Panes on the south and east walls of a box, leaning with it. */
export function panes(
  of: Pick<BoxOf, 'at' | 'size' | 'lean'>,
  columns: readonly [south: number, east: number],
  rows: number,
  colour: string,
  skin: Skin = 'glow',
): Part {
  const { at, size, lean = [0, 0] } = of;
  const [w, h, d] = size;
  const inside: V3 = [at[0], at[1] + h / 2, at[2]];
  const faces: Face[] = [];
  const spot = (x: number, up: number, z: number): V3 => [
    at[0] + x + (lean[0] * up) / h,
    at[1] + up,
    at[2] + z + (lean[1] * up) / h,
  ];
  const wall = (count: number, long: number, put: (u: number, up: number) => V3): void => {
    for (let c = 0; c < count; c += 1)
      for (let r = 0; r < rows; r += 1) {
        const [u0, u1] = [(long * (c + 0.2)) / count, (long * (c + 0.8)) / count];
        const [y0, y1] = [(h * (r + 0.24)) / rows, (h * (r + 0.82)) / rows];
        const [l, m] = [u0 - long / 2, u1 - long / 2];
        faces.push(face([put(l, y0), put(m, y0), put(m, y1), put(l, y1)], inside, colour, skin));
      }
  };
  wall(columns[0], w, (u, up) => spot(u, up, d / 2 + 0.05));
  wall(columns[1], d, (u, up) => spot(w / 2 + 0.05, up, u));
  return { faces, trim: true };
}
