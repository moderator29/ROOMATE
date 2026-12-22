/** What the loft's pieces share: their colours, their surfaces and a seeded hand to stock a shelf. */

import { BufferGeometry, Float32BufferAttribute } from 'three';
import { cushion, type CushionForm } from '../../softForms.ts';
import { lathe, type Part, type PartExtra, type Vec3 } from '../../shapes.tsx';

/** Timber and iron, one deep velvet, three warm accents. */
export const C = {
  walnut: '#6e4a31',
  walnutDark: '#4c3222',
  oak: '#a87c50',
  iron: '#262627',
  brass: '#b98d45',
  gilt: '#c79a4a',
  slate: '#4a4d50',
  soot: '#1c1917',
  velvet: '#2c6468',
  velvetDark: '#214e52',
  ochre: '#cf9439',
  rust: '#b3512f',
  cream: '#e9dcc3',
  linen: '#d2b483',
  plum: '#6b3a4c',
  back: '#2f4338',
  paper: '#efe6d3',
  file: '#5e7488',
  leaf: '#4f7a45',
  leafDark: '#3a5f38',
  glaze: '#3f6b57',
} as const;

export const TIMBER: PartExtra = { surface: 'timber' };
export const GLOSS: PartExtra = { surface: 'gloss' };
export const CLOTH: PartExtra = { surface: 'cloth' };

/** A part drawn from a geometry of its own. */
export const made = (
  colour: string,
  at: Vec3,
  geometry: BufferGeometry,
  extra: PartExtra = {},
): Part => ({ shape: { form: 'made', geometry }, colour, at, ...extra });

export const stuffed = (
  colour: string,
  at: Vec3,
  size: Vec3,
  form: CushionForm = {},
  turn?: Vec3,
): Part => made(colour, at, cushion(size, form), turn === undefined ? CLOTH : { ...CLOTH, turn });

/** A stable run of values in 0..1, so a shelf is stocked the same every time. */
export function stock(seed: number): () => number {
  let s = Math.imul(seed + 1, 2_654_435_761) >>> 0;
  return () => {
    s = (Math.imul(s, 1_664_525) + 1_013_904_223) >>> 0;
    return ((s >>> 8) % 65_536) / 65_536;
  };
}

/**
 * One leaf, folded along its rib and seen from both sides: eight triangles,
 * where an eased box is over fifty. A unit long, lying along x.
 */
const LEAF = ((): BufferGeometry => {
  const tip = [0.5, 0, 0];
  const foot = [-0.5, 0, 0];
  const left = [-0.05, 0.12, 0.34];
  const right = [-0.05, 0.12, -0.34];
  const rib = [0, 0.03, 0];
  const top = [foot, left, rib, left, tip, rib, tip, right, rib, right, foot, rib];
  const both = [...top, ...[...top].reverse()].flat();
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(both, 3));
  geometry.setAttribute(
    'uv',
    new Float32BufferAttribute(new Array((both.length / 3) * 2).fill(0), 2),
  );
  geometry.computeVertexNormals();
  return geometry;
})();

export const leaf = (colour: string, at: Vec3, long: number, turn: Vec3): Part =>
  made(colour, at, LEAF, { surface: 'leaf', scale: [long, long, long], turn });

/** A closed book as it is seen on a shelf: spine, top and both boards, no back and no foot. A unit cube. */
const BOOK = ((): BufferGeometry => {
  const faces = [
    [
      [-1, -1, 1],
      [1, -1, 1],
      [1, 1, 1],
      [-1, 1, 1],
    ],
    [
      [-1, 1, 1],
      [1, 1, 1],
      [1, 1, -1],
      [-1, 1, -1],
    ],
    [
      [1, -1, 1],
      [1, -1, -1],
      [1, 1, -1],
      [1, 1, 1],
    ],
    [
      [-1, -1, -1],
      [-1, -1, 1],
      [-1, 1, 1],
      [-1, 1, -1],
    ],
  ];
  const corners = faces.flatMap(([a = [], b = [], c = [], d = []]) => [a, b, c, a, c, d].flat());
  const geometry = new BufferGeometry();
  geometry.setAttribute(
    'position',
    new Float32BufferAttribute(
      corners.map((v) => v / 2),
      3,
    ),
  );
  geometry.setAttribute(
    'uv',
    new Float32BufferAttribute(new Array((corners.length / 3) * 2).fill(0), 2),
  );
  geometry.computeVertexNormals();
  return geometry;
})();

export const book = (colour: string, at: Vec3, size: Vec3, lean: number): Part =>
  made(colour, at, BOOK, { scale: size, turn: [0, 0, lean] });

/** A small round thing: a knob, a bulb, an ember. A third of a ball's triangles, and no eye can tell. */
export const bead = (colour: string, at: Vec3, r: number, extra: PartExtra = {}): Part =>
  lathe(
    colour,
    [at[0], at[1] - r, at[2]],
    [
      [0.0005, 0],
      [r * 0.87, r * 0.5],
      [r * 0.87, r * 1.5],
      [0.0005, r * 2],
    ],
    { sides: 6, ...extra },
  );
