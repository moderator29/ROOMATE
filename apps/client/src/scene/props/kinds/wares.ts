/**
 * Three things that lie about every home: a mug, a pair of slippers and the
 * washing. Each is drawn many times over in one room, so its triangles are
 * counted: about three hundred, eight hundred and a thousand.
 */

import { BufferAttribute, type BufferGeometry, Color, type Vector3 } from 'three';
import { PROPS, type InteriorObjectDef } from '@roomate/content';
import { dice, pushed, sheet, strand, tinted, turned, turnedOver } from '../food/form.ts';
import { cylinder, type Part } from '../shapes.tsx';
import { made } from './plumbing.ts';

/** The same thing in the same colour every time, whatever else is in the room. */
function pick(id: string, colours: readonly string[]): string {
  let sum = 0;
  for (const letter of id) sum = (sum * 31 + letter.charCodeAt(0)) % 9973;
  return colours[sum % colours.length] ?? PROPS.linenBlue;
}

/** A mug: a real hollow with tea in it, a glaze dipped over the foot, a handle to hook a paw through. */
export function mug(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  const r = Math.min(w, d * 1.25) * 0.42;
  const dip = pick(o.id, [PROPS.linenBlue, PROPS.buntingA, PROPS.buntingB, PROPS.steel]);
  const cup = turned(
    [
      [0, 0],
      [r * 0.8, 0],
      [r * 0.88, h * 0.05],
      [r * 0.97, h * 0.4],
      [r * 0.97, h * 0.42],
      [r, h * 0.95],
      [r * 0.96, h],
      [r * 0.88, h * 0.95],
      [r * 0.86, h * 0.7],
      [0, h * 0.7],
    ],
    16,
  );
  return [
    made(
      PROPS.applianceWhite,
      tinted(cup, (at) => (at.y < h * 0.41 && Math.hypot(at.x, at.z) > r * 0.5 ? dip : '#ffffff')),
    ),
    cylinder(PROPS.woodPale, [0, h * 0.8, 0], [r * 0.87, r * 0.87, 0.004]),
    made(
      PROPS.applianceWhite,
      strand(
        [
          [r * 0.94, h * 0.82, 0],
          [r * 1.45, h * 0.8, 0],
          [r * 1.55, h * 0.45, 0],
          [r * 0.94, h * 0.24, 0],
        ],
        Math.max(0.006, h * 0.07),
        8,
        6,
      ),
    ),
  ];
}

/** Half the width of a sole at `t`, heel 1 to toe -1: broad at the toes, narrow under the arch. */
const sole = (t: number): number =>
  Math.sqrt(Math.max(0, 1 - t * t)) * (1 - 0.16 * Math.exp(-(((t - 0.25) / 0.3) ** 2)) - 0.08 * t);

/** One slipper, its toes towards -z: a cork sole, a soft upper and a fleece cuff where the paw goes in. */
function slipper(wide: number, long: number, tall: number, colour: string): Part[] {
  const [half, reach] = [wide / 2, long / 2];
  const thick = tall * 0.3;
  const shaped = (at: Vector3): void => {
    const [out, t] = [Math.hypot(at.x, at.z), at.z];
    const side = out === 0 ? 0 : sole(Math.max(-1, Math.min(1, t / Math.max(out, 0.001)))) * out;
    at.x = Math.sign(at.x) * side * half;
    at.z = t * reach;
  };
  const foot = pushed(
    turned(
      [
        [0, 0],
        [0.96, 0],
        [1, thick * 0.5],
        [0.96, thick],
        [0, thick * 0.94],
      ],
      18,
    ),
    shaped,
  );
  /* The upper: an arch over the toes, from nothing at the tip to its full height at the opening. */
  const opening = 0.12;
  const upper = (u: number, v: number, inset: number): readonly [number, number, number] => {
    const t = -0.98 + v * (opening + 0.98);
    const angle = Math.PI * (1 - u);
    const rise =
      (tall - thick * 0.6) * Math.sin(Math.min(1, v * 1.15 + 0.12) * (Math.PI / 2)) - inset;
    return [
      Math.cos(angle) * (sole(t) * half * 1.02 - inset),
      thick * 0.6 + Math.sin(angle) ** 0.8 * rise,
      t * reach + Math.sin(angle) * 0.05 * reach * v,
    ];
  };
  const outside = sheet(9, 6, (u, v) => upper(u, 1 - v, 0));
  const inside = turnedOver(sheet(7, 3, (u, v) => upper(u, 1 - v * 0.6, 0.006)));
  const cuff = strand(
    Array.from({ length: 7 }, (_, i) => upper(i / 6, 1, 0)),
    tall * 0.11,
    10,
    5,
  );
  return [
    made(PROPS.woodPale, foot),
    made(colour, outside),
    made(PROPS.charcoal, inside),
    made(PROPS.applianceWhite, cuff),
  ];
}

/** A pair of slippers, one of them never quite straight. */
export function slippers(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  const colour = pick(o.id, [PROPS.linenBlue, PROPS.buntingA, PROPS.linenBlue, PROPS.buntingB]);
  return [-1, 1].flatMap((side) =>
    slipper(w * 0.42, d * 0.96, h, colour).map((part) => ({
      ...part,
      at: [(side * w) / 4, 0, side * d * 0.02] as const,
      turn: [0, side > 0 ? 0.2 : -0.06, 0] as const,
    })),
  );
}

/** The weave, over and under: a colour for each whole cell, by the middle of its triangle. */
function weave(
  shape: BufferGeometry,
  tone: (x: number, y: number, z: number) => string,
): BufferGeometry {
  const cut = shape.toNonIndexed();
  const spots = cut.getAttribute('position');
  const data = new Float32Array(spots.count * 3);
  const colour = new Color();
  const mean = (i: number, get: (at: number) => number): number =>
    (get(i) + get(i + 1) + get(i + 2)) / 3;
  for (let i = 0; i < spots.count; i += 3) {
    colour.set(
      tone(
        mean(i, (n) => spots.getX(n)),
        mean(i, (n) => spots.getY(n)),
        mean(i, (n) => spots.getZ(n)),
      ),
    );
    for (let k = 0; k < 3; k += 1) colour.toArray(data, (i + k) * 3);
  }
  cut.setAttribute('color', new BufferAttribute(data, 3));
  return cut;
}

/** A heap of one piece of washing: a dome with folds in it. */
function washing(colour: string, seed: number, wide: number, deep: number, tall: number): Part {
  const roll = dice(seed);
  const [a, b, c] = [roll() * 6, roll() * 6, 2 + Math.floor(roll() * 3)];
  const heap = pushed(
    turned(
      [
        [1, 0],
        [0.94, 0.45],
        [0.66, 0.85],
        [0.3, 1],
        [0, 1],
      ],
      14,
    ),
    (at) => {
      const round = Math.atan2(at.z, at.x);
      const out = Math.hypot(at.x, at.z);
      const fold = 1 + 0.14 * Math.sin(round * c + a) * out + 0.07 * Math.sin(round * 5 + b) * out;
      at.set(
        (at.x * fold * wide) / 2,
        at.y * tall * (1 + 0.16 * Math.sin(round * 2 + b) * out),
        (at.z * fold * deep) / 2,
      );
    },
  );
  return made(colour, heap);
}

/**
 * A laundry basket: a cream woven tub, oval, flaring to a rolled rim with a
 * rope handle at each end, washing heaped over the edge and one sleeve that
 * has nearly got out. Round, never a box: on 16 December the founder's frame
 * read the old rounded box as a crate.
 */
export function basket(o: InteriorObjectDef): Part[] {
  const { width: w, depth: d, height: h } = o;
  const r = w / 2;
  const flat = d / w;
  /* The tub's radius at a height up it: it flares from the foot to the rim. */
  const at = (share: number): number => r * (0.82 + 0.15 * share);
  const bands = 7;
  const around = 20;
  const wall = turned(
    [
      [0, 0],
      ...Array.from({ length: bands + 1 }, (_, i): readonly [number, number] => [
        at(i / bands) + (i % 2 === 0 ? 0 : r * 0.022),
        (h * i) / bands,
      ]),
    ],
    around,
  );
  const woven = weave(wall, (x, y, z) => {
    const cell =
      Math.floor((Math.atan2(z, x) / (Math.PI * 2) + 1) * around) + Math.floor((y / h) * bands);
    return cell % 2 === 0 ? '#ffffff' : '#e4dac6';
  });
  const rim = 0.016;
  const edge = turned(
    [
      [at(1) - rim, h - rim],
      [at(1) + rim, h - rim],
      [at(1) + rim * 1.25, h],
      [at(1) + rim * 0.6, h + rim * 0.8],
      [at(1) - rim, h + rim * 0.5],
      [at(1) - rim, h - rim],
    ],
    around,
  );
  const piece = (part: Part, x: number, y: number, z: number): Part => ({ ...part, at: [x, y, z] });
  const sleeve = sheet(3, 5, (u, v) => {
    const out = r * (0.62 + 0.5 * Math.min(1, (1 - v) * 1.6));
    const drop = Math.max(0, 1 - v - 0.45) * h * 0.95;
    return [
      (0.5 - u) * w * 0.2 + w * 0.12,
      h + 0.034 + 0.012 * Math.sin(v * 9) - drop,
      out * flat * 1.06 + 0.004,
    ];
  });
  return [
    made(PROPS.applianceWhite, woven.scale(1, 1, flat)),
    made(PROPS.applianceShade, edge.scale(1, 1, flat)),
    ...[-1, 1].map((side) =>
      made(
        PROPS.woodPale,
        strand(
          [
            [side * at(0.86), h * 0.84, -d * 0.13],
            [side * (at(1) + 0.03), h * 0.98, -d * 0.09],
            [side * (at(1) + 0.03), h * 0.98, d * 0.09],
            [side * at(0.86), h * 0.84, d * 0.13],
          ],
          0.009,
          8,
          5,
        ),
      ),
    ),
    piece(washing(PROPS.linenBlue, 7, w * 0.9, d * 0.88, 0.075), 0, h - 0.012, 0),
    piece(washing(PROPS.buntingA, 23, w * 0.5, d * 0.62, 0.075), w * 0.15, h + 0.035, d * 0.04),
    piece(washing(PROPS.buntingB, 41, w * 0.4, d * 0.5, 0.06), -w * 0.17, h + 0.04, -d * 0.07),
    made(PROPS.buntingA, sleeve),
    made(PROPS.buntingA, turnedOver(sleeve)),
  ];
}
