/**
 * Shared furniture forms for the kit's recipes: a frame of four soft-edged
 * rails, a bar handle, a row of books, a turned bowl. Each one is a real
 * construction (rails meet, handles stand off on posts, books have a page
 * block and a cover), so recipes read as made objects rather than boxes.
 */

import { filleted, lathe, place, slab, sweep, type Part, type Vec3 } from '../mesh.ts';

/** A picture or mirror frame: four rails of `rail` x `depth` round an opening. */
export function frame(
  width: number,
  height: number,
  rail: number,
  depth: number,
  material: string,
): Part[] {
  const r = Math.min(rail, depth) * 0.25;
  return [
    place(slab([width, rail, depth], r, material, 1, 'x'), [0, height / 2 - rail / 2, 0]),
    place(slab([width, rail, depth], r, material, 1, 'x'), [0, -height / 2 + rail / 2, 0]),
    place(slab([rail, height - rail * 2, depth], r, material, 1, 'y'), [
      width / 2 - rail / 2,
      0,
      0,
    ]),
    place(slab([rail, height - rail * 2, depth], r, material, 1, 'y'), [
      -width / 2 + rail / 2,
      0,
      0,
    ]),
  ];
}

/** A bar handle standing off a front on two posts, centred at `at`, running along x (or y). */
export function barHandle(length: number, at: Vec3, material: string, vertical = false): Part[] {
  const stand = 0.028;
  const radius = 0.006;
  const path: Vec3[] = filleted(
    vertical
      ? [
          [0, -length / 2, 0],
          [0, -length / 2, stand],
          [0, length / 2, stand],
          [0, length / 2, 0],
        ]
      : [
          [-length / 2, 0, 0],
          [-length / 2, 0, stand],
          [length / 2, 0, stand],
          [length / 2, 0, 0],
        ],
    0.012,
    3,
  );
  return [place(sweep(path, radius, material, 8), at)];
}

const BOOK_COLOURS = [
  'terracotta',
  'oatmeal',
  'ink-blue',
  'sage',
  'cream',
  'clay',
  'charcoal',
  'ochre',
  'deep-sage',
  'warm-white',
  'taupe',
  'soft-blue',
];

/**
 * A row of books standing on a shelf, spines to +z: each book its own cover
 * colour, height and thickness (a seeded sequence, so a rebuild matches).
 */
export function bookRow(
  width: number,
  height: number,
  depth: number,
  seed: number,
  at: Vec3,
): Part[] {
  const out: Part[] = [];
  let x = -width / 2;
  let i = 0;
  while (x < width / 2 - 0.02) {
    const n = (seed * 7 + i * 13) % 17;
    const t = 0.018 + (n % 5) * 0.006;
    const h = height * (0.78 + ((n * 3) % 7) * 0.035);
    const colour = BOOK_COLOURS[(seed + i * 5) % BOOK_COLOURS.length] ?? 'cream';
    if (x + t > width / 2) break;
    out.push(
      place(slab([t, h, depth * (0.85 + (n % 3) * 0.05)], 0.003, `p:${colour}`, 1), [
        at[0] + x + t / 2,
        at[1] + h / 2,
        at[2],
      ]),
    );
    x += t + 0.0015;
    i += 1;
  }
  return out;
}

/** A turned bowl or tray: outer wall, rounded rim, inner wall, flat floor. */
export function bowl(
  radius: number,
  height: number,
  wall: number,
  material: string,
  sides = 28,
): Part {
  const r = radius;
  const h = height;
  return lathe(
    [
      [0, 0],
      [r * 0.55, 0],
      [r * 0.8, h * 0.12],
      [r * 0.96, h * 0.55],
      [r, h * 0.95],
      [r - wall * 0.5, h],
      [r - wall, h * 0.94],
      [r * 0.92 - wall, h * 0.5],
      [r * 0.7 - wall, h * 0.2],
      [r * 0.5, wall * 1.2],
      [0, wall * 1.2],
    ],
    sides,
    material,
  );
}

/** A slim bottle: body, shoulder, neck and cap, two materials. */
export function bottle(
  radius: number,
  height: number,
  body: string,
  cap: string,
  options: { neck?: number; capHeight?: number; sides?: number } = {},
): Part[] {
  const neck = options.neck ?? radius * 0.38;
  const capHeight = options.capHeight ?? height * 0.12;
  const shoulder = height - capHeight - height * 0.1;
  const sides = options.sides ?? 18;
  return [
    lathe(
      [
        [0, 0],
        [radius * 0.9, 0],
        [radius, radius * 0.12],
        [radius, shoulder - radius * 0.4],
        [radius * 0.82, shoulder],
        [neck, shoulder + height * 0.06],
        [neck, height - capHeight],
        [0, height - capHeight],
      ],
      sides,
      body,
    ),
    lathe(
      [
        [0, height - capHeight],
        [neck * 1.12, height - capHeight],
        [neck * 1.12, height - capHeight * 0.15],
        [neck * 0.95, height],
        [0, height],
      ],
      sides,
      cap,
    ),
  ];
}
