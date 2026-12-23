/**
 * A room's dress as geometry (`RoomDressDef`): everything solid in one mesh
 * in its own colours, everything that shines in a second, and the light the
 * lamps lay on the floor in a third.
 */

import {
  BoxGeometry,
  BufferAttribute,
  type BufferGeometry,
  CircleGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  SphereGeometry,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { LampsDef, RoomDressDef } from '@roomate/content';

export interface DressGeometry {
  readonly solid: BufferGeometry | null;
  readonly glow: BufferGeometry | null;
  readonly pools: BufferGeometry | null;
}

/** The floor a room's dress is cut to. */
interface Floor {
  readonly width: number;
  readonly depth: number;
}

const CORD = '#2a2c2f';
const CORD_M = 0.018;
const LEAVES = ['#4d7a45', '#5f8f50', '#3f6b3c'] as const;
const TROUGH = '#6b5038';
const WOOD = '#8a6442';
const DAY = '#dcebf2';
/** Clear of the ceiling and the floor, so neither fights with what lies on it. */
const CLEAR_M = 0.012;

function painted(geometry: BufferGeometry, colour: string): BufferGeometry {
  const plain = geometry.index === null ? geometry : geometry.toNonIndexed();
  if (plain !== geometry) geometry.dispose();
  const { r, g, b } = new Color(colour);
  const count = plain.getAttribute('position').count;
  const colours = new Float32Array(count * 3);
  for (let i = 0; i < count; i += 1) colours.set([r, g, b], i * 3);
  plain.setAttribute('color', new BufferAttribute(colours, 3));
  plain.deleteAttribute('uv');
  return plain;
}

const box = (
  colour: string,
  [x, y, z]: readonly [number, number, number],
  [w, h, d]: readonly [number, number, number],
): BufferGeometry => painted(new BoxGeometry(w, h, d).translate(x, y, z), colour);

/** A stable share, 0 to 1, from a number: the same leaves every time. */
function share(i: number): number {
  const h = Math.sin(i * 78.233 + 12.9898) * 43758.5453;
  return h - Math.floor(h);
}

/** Light on the floor: full in the middle and nothing at the rim. */
function pool(x: number, z: number, radius: number, light: string): BufferGeometry {
  const disc = painted(
    new CircleGeometry(radius, 20).rotateX(-Math.PI / 2).translate(x, CLEAR_M * 2, z),
    light,
  );
  const at = disc.getAttribute('position');
  const colour = disc.getAttribute('color');
  for (let i = 0; i < at.count; i += 1)
    if (Math.hypot(at.getX(i) - x, at.getZ(i) - z) > radius / 2) colour.setXYZ(i, 0, 0, 0);
  return disc;
}

function beams({ beams: def, ceiling }: RoomDressDef, floor: Floor): BufferGeometry[] {
  if (def === undefined) return [];
  const [long, across] =
    def.along === 'x' ? [floor.width, floor.depth] : [floor.depth, floor.width];
  const count = Math.max(1, Math.floor(across / def.every));
  const lay = (
    at: number,
    y: number,
    middle: number,
    length: number,
    wide: number,
    deep: number,
  ): BufferGeometry =>
    def.along === 'x'
      ? box(def.colour, [middle, y, at], [length, deep, wide])
      : box(def.colour, [at, y, middle], [wide, deep, length]);
  return Array.from({ length: count }, (_, i) => (across * (i + 0.5)) / count).flatMap((at) => {
    if (def.truss !== true)
      return [lay(at, ceiling - def.deep / 2 - CLEAR_M, long / 2, long, def.wide, def.deep)];
    const bar = def.wide * 0.6;
    const struts = Math.max(2, Math.round(long / (def.deep * 1.6)));
    return [
      lay(at, ceiling - bar / 2 - CLEAR_M, long / 2, long, def.wide, bar),
      lay(at, ceiling - def.deep + bar / 2, long / 2, long, def.wide, bar),
      ...Array.from({ length: struts }, (_, n) => {
        const middle = (long * (n + 0.5)) / struts;
        const lean = (n % 2 === 0 ? 1 : -1) * Math.PI * 0.22;
        const strut = new BoxGeometry(bar * 0.7, def.deep * 1.05, bar * 0.7);
        if (def.along === 'x') strut.rotateZ(lean).translate(middle, ceiling - def.deep / 2, at);
        else strut.rotateX(lean).translate(at, ceiling - def.deep / 2, middle);
        return painted(strut, def.colour);
      }),
    ];
  });
}

function pipes({ pipes: defs = [], ceiling }: RoomDressDef, floor: Floor): BufferGeometry[] {
  return defs.flatMap(({ along, at, y, radius, colour }) => {
    const long = along === 'x' ? floor.width : floor.depth;
    const tube = new CylinderGeometry(radius, radius, long, 10, 1, true);
    if (along === 'x') tube.rotateZ(Math.PI / 2).translate(long / 2, y, at);
    else tube.rotateX(Math.PI / 2).translate(at, y, long / 2);
    const hangers = Math.max(2, Math.round(long / 3));
    return [
      painted(tube, colour),
      ...Array.from({ length: hangers }, (_, i) => {
        const middle = (long * (i + 0.5)) / hangers;
        const drop = Math.max(0.01, ceiling - y);
        return box(CORD, along === 'x' ? [middle, y + drop / 2, at] : [at, y + drop / 2, middle], [
          0.03,
          drop,
          0.03,
        ]);
      }),
    ];
  });
}

/** One lamp's shade and its light, with the light's own lowest point at nought. */
function lamp({ shape, radius: r, shade, light }: LampsDef): {
  readonly solid: BufferGeometry[];
  readonly glow: BufferGeometry[];
  readonly tall: number;
} {
  if (shape === 'globe')
    return {
      solid: [
        painted(
          new CylinderGeometry(r * 0.25, r * 0.3, r * 0.3, 8).translate(0, r * 2.05, 0),
          shade,
        ),
      ],
      glow: [painted(new SphereGeometry(r, 10, 7).translate(0, r, 0), light)],
      tall: r * 2.2,
    };
  if (shape === 'tube')
    return {
      solid: [box(shade, [0, 0.09, 0], [r * 2, 0.07, 0.14])],
      glow: [box(light, [0, 0.03, 0], [r * 1.92, 0.05, 0.09])],
      tall: 0.12,
    };
  const high = shape === 'cone' ? r * 1.15 : r * 0.8;
  const cover =
    shape === 'cone'
      ? new ConeGeometry(r, high, 12, 1, true)
      : new SphereGeometry(r, 12, 4, 0, Math.PI * 2, 0, Math.PI / 2)
          .scale(1, high / r, 1)
          .translate(0, -high / 2, 0);
  /* The inside of the shade is seen from below: a disc of light closes it. */
  return {
    solid: [painted(cover.translate(0, high / 2 + 0.02, 0), shade)],
    glow: [
      painted(new CircleGeometry(r * 0.9, 12).rotateX(Math.PI / 2).translate(0, 0.03, 0), light),
    ],
    tall: high,
  };
}

function plants({ plants: defs = [], ceiling }: RoomDressDef): BufferGeometry[] {
  return defs.flatMap(({ x, z, y, long, along }, which) => {
    const at = (o: number, up: number, off = 0): readonly [number, number, number] =>
      along === 'x' ? [x + o, y + up, z + off] : [x + off, y + up, z + o];
    const trails = Math.round(long * 5);
    return [
      box(TROUGH, at(0, 0.1), along === 'x' ? [long, 0.18, 0.24] : [0.24, 0.18, long]),
      ...[-0.42, 0.42].map((end) =>
        box(CORD, at(end * long, (ceiling - y) / 2 + 0.1), [CORD_M, ceiling - y - 0.1, CORD_M]),
      ),
      ...Array.from({ length: trails }, (_, i) => {
        const seed = which * 100 + i;
        const o = ((i + 0.5) / trails - 0.5) * long;
        const off = (share(seed + 3) - 0.5) * 0.22;
        /* A trailing stem: leaves turn about, smaller towards its end. */
        const leaves = 3 + Math.floor(share(seed) * 5);
        return Array.from({ length: leaves }, (_, n) => {
          const size = 0.075 * (1 - n / (leaves * 1.8));
          const leaf = new SphereGeometry(size, 6, 4)
            .scale(1, 0.75, 0.3)
            .rotateZ((n % 2 === 0 ? 1 : -1) * 0.7)
            .rotateY(share(seed + n * 7) * Math.PI);
          const [px, py, pz] = at(o + (n % 2 === 0 ? 0.035 : -0.035), 0.2 - n * 0.085, off);
          return painted(leaf.translate(px, py, pz), LEAVES[(i + n) % LEAVES.length] ?? LEAVES[0]);
        });
      }).flat(),
    ];
  });
}

function banners({ banners: defs = [], ceiling }: RoomDressDef): BufferGeometry[] {
  return defs.flatMap(({ x, z, top, width, drop, facing, colour, stripe }) =>
    [
      box(CORD, [0, top + 0.02, 0], [width + 0.16, 0.04, 0.04]),
      box(CORD, [-width / 2, (ceiling + top) / 2, 0], [CORD_M, ceiling - top, CORD_M]),
      box(CORD, [width / 2, (ceiling + top) / 2, 0], [CORD_M, ceiling - top, CORD_M]),
      box(colour, [0, top - drop / 2, 0], [width, drop, 0.02]),
      box(stripe, [0, top - drop + 0.14, 0], [width, 0.12, 0.026]),
    ].map((part) => part.rotateY((facing * Math.PI) / 180).translate(x, 0, z)),
  );
}

function mats({ mats: defs = [] }: RoomDressDef): BufferGeometry[] {
  return defs.flatMap(({ x, z, width, depth, edge, field, stripe }) => {
    /* Narrower than a border on both sides: a painted line. */
    if (Math.min(width, depth) < 0.5) return [box(edge, [x, 0.008, z], [width, 0.01, depth])];
    const bands = stripe === undefined ? 0 : Math.round(depth / 0.45);
    return [
      box(edge, [x, 0.006, z], [width, 0.012, depth]),
      box(field, [x, 0.009, z], [width - 0.24, 0.014, depth - 0.24]),
      ...Array.from({ length: bands }, (_, i) =>
        box(
          stripe ?? field,
          [x, 0.011, z + ((i + 0.5) / bands - 0.5) * (depth - 0.4)],
          [width - 0.44, 0.014, 0.1],
        ),
      ),
    ];
  });
}

const FRUIT = ['#d9662b', '#5f8f50', '#c23b3b', '#e0b44a'] as const;

function tubs({ tubs: defs = [] }: RoomDressDef): BufferGeometry[] {
  return defs.flatMap(({ kind, x, z, colour }, which) => {
    if (kind === 'umbrellas')
      return [
        painted(new CylinderGeometry(0.2, 0.17, 0.5, 14, 1, true).translate(x, 0.25, z), colour),
        painted(new CylinderGeometry(0.17, 0.17, 0.02, 14).translate(x, 0.02, z), colour),
        ...(['#b8452f', '#2f5f78', '#26282b', '#d9a441'] as const).flatMap((cloth, i) => {
          const lean = (i - 1.5) * 0.1;
          const [ox, oz] = [(i - 1.5) * 0.07, (i % 2 === 0 ? 1 : -1) * 0.05];
          return [
            painted(
              new ConeGeometry(0.05, 0.62, 8)
                .rotateX(Math.PI)
                .rotateZ(-lean)
                .translate(x + ox, 0.42, z + oz),
              cloth,
            ),
            painted(
              new CylinderGeometry(0.014, 0.014, 0.16, 6)
                .rotateZ(-lean)
                .translate(x + ox * 1.6, 0.8, z + oz),
              WOOD,
            ),
          ];
        }),
      ];
    if (kind === 'luggage')
      return [
        ...[
          { w: 0.62, h: 0.7, d: 0.28, ox: 0, oz: 0, tone: colour },
          { w: 0.46, h: 0.5, d: 0.24, ox: 0.5, oz: 0.16, tone: '#b8653f' },
        ].flatMap(({ w, h, d, ox, oz, tone }) => [
          box(tone, [x + ox, h / 2 + 0.05, z + oz], [w, h, d]),
          box(CORD, [x + ox, h * 0.35, z + oz], [w + 0.012, 0.03, d + 0.012]),
          box(CORD, [x + ox, h * 0.75, z + oz], [w + 0.012, 0.03, d + 0.012]),
          box(CORD, [x + ox, h + 0.1, z + oz], [w * 0.36, 0.03, 0.03]),
        ]),
        painted(
          new SphereGeometry(0.17, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2)
            .scale(1, 0.7, 1)
            .translate(x - 0.05, 0.76, z),
          '#5a4636',
        ),
      ];
    if (kind === 'trays')
      return [
        box('#3b474e', [x, 0.32, z], [0.66, 0.64, 0.48]),
        ...Array.from({ length: 7 }, (_, i) =>
          box(
            i % 2 === 0 ? colour : '#e8dcc4',
            [
              x + (share(i + which) - 0.5) * 0.04,
              0.66 + i * 0.035,
              z + (share(i * 3) - 0.5) * 0.03,
            ],
            [0.56, 0.02, 0.4],
          ),
        ),
      ];
    if (kind === 'cones')
      return [-0.35, 0.35].flatMap((o) => [
        box('#2a2c2f', [x + o, 0.02, z - o], [0.34, 0.04, 0.34]),
        painted(new ConeGeometry(0.13, 0.5, 10).translate(x + o, 0.29, z - o), colour),
        painted(
          new CylinderGeometry(0.075, 0.095, 0.09, 10).translate(x + o, 0.3, z - o),
          '#f4f1ea',
        ),
      ]);
    const piles = [0, 0.34];
    const top = 0.68;
    return [
      ...piles.map((up, i) =>
        box(colour, [x + i * 0.05, up + 0.16, z], [0.78 - i * 0.06, 0.3, 0.54]),
      ),
      ...Array.from({ length: 15 }, (_, i) =>
        painted(
          new SphereGeometry(0.085, 7, 5).translate(
            x + ((i % 5) / 4 - 0.5) * 0.56 + 0.03,
            top + share(which * 20 + i) * 0.03,
            z + (Math.floor(i / 5) - 1) * 0.16,
          ),
          FRUIT[(which + Math.floor(i / 5)) % FRUIT.length] ?? FRUIT[0],
        ),
      ),
    ];
  });
}

function merged(parts: BufferGeometry[]): BufferGeometry | null {
  if (parts.length === 0) return null;
  const whole = mergeGeometries(parts);
  for (const part of parts) part.dispose();
  return whole;
}

export function dressGeometry(def: RoomDressDef, floor: Floor): DressGeometry {
  const solid = [
    ...beams(def, floor),
    ...pipes(def, floor),
    ...plants(def),
    ...banners(def),
    ...mats(def),
    ...tubs(def),
  ];
  const glow: BufferGeometry[] = [];
  const pools: BufferGeometry[] = [];
  for (const lamps of def.lamps ?? [])
    for (const [x, z] of lamps.at) {
      const one = lamp(lamps);
      const cord = def.ceiling - lamps.y - one.tall;
      for (const part of one.solid) solid.push(part.translate(x, lamps.y, z));
      for (const part of one.glow) glow.push(part.translate(x, lamps.y, z));
      if (cord > 0)
        solid.push(box(CORD, [x, lamps.y + one.tall + cord / 2, z], [CORD_M, cord, CORD_M]));
      pools.push(pool(x, z, 0.8 + lamps.y * 0.42, lamps.light));
    }
  for (const { x, z, width, depth } of def.skylights ?? []) {
    const y = def.ceiling - CLEAR_M;
    glow.push(box(DAY, [x, y, z], [width, 0.01, depth]));
    const bars = Math.max(1, Math.round(width / 0.9));
    for (let i = 0; i <= bars; i += 1)
      solid.push(box(CORD, [x - width / 2 + (width * i) / bars, y - 0.03, z], [0.05, 0.06, depth]));
    for (const side of [-1, 1])
      solid.push(box(CORD, [x, y - 0.03, z + (side * depth) / 2], [width + 0.05, 0.06, 0.06]));
  }
  return { solid: merged(solid), glow: merged(glow), pools: merged(pools) };
}
