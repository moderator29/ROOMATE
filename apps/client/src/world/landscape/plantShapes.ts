/**
 * Each species, built: its full near geometry and its lighter mid geometry.
 *
 * Built once per species, at the species' middle size, from the numbers in
 * `packages/content/src/landscape/species.ts`; every planted record is an
 * instance of it, scaled to its own height and spread, turned and leaned.
 * The far tier is a baked card (`impostors.ts`), not a third mesh.
 *
 * The shapes follow `docs/design/LANDSCAPE.md` §2: a broad crown made of
 * leaf clusters on visible limbs, conifers in whorls of drooping sprays,
 * palms with a ringed, curving stem and arching fronds, hedges clipped
 * square with leaves standing proud of a dense core.
 */

import { Color, type BufferGeometry } from 'three';
import { speciesOf, type SpeciesDef, type SpeciesId } from '@roomate/content';
import { PlantBuilder, sequence, type Vec3 } from './plantBuilder.ts';

export type BuiltTier = 'near' | 'mid';

export interface BuiltSpecies {
  readonly near: BufferGeometry;
  readonly mid: BufferGeometry;
  /** The size it was built at: instances scale from these. */
  readonly height: number;
  readonly spread: number;
}

const mid = (range: readonly [number, number]): number => (range[0] + range[1]) / 2;

/**
 * One cluster's leaf colour: the species' palette entry, moved a little in
 * value and hue per cluster, so a crown has the light and dark masses of
 * real foliage instead of one flat green.
 */
function leafColour(species: SpeciesDef, index: number): Color {
  const base = new Color(species.leaf[index % species.leaf.length] ?? '#5f8a3c');
  const vary = sequence(`${species.id}:leaf:${index}`);
  const hsl = { h: 0, s: 0, l: 0 };
  base.getHSL(hsl);
  return base.setHSL(
    hsl.h + (vary() - 0.5) * 0.035,
    Math.min(1, hsl.s * (0.9 + vary() * 0.2)),
    Math.min(1, hsl.l * (0.86 + vary() * 0.26)),
  );
}

const norm = (v: Vec3): Vec3 => {
  const l = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
};

const cross = (a: Vec3, b: Vec3): Vec3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];

const scale = (v: Vec3, s: number): Vec3 => [v[0] * s, v[1] * s, v[2] * s];

/** Two perpendicular unit vectors across a direction. */
function across(direction: Vec3, twist: number): { right: Vec3; up: Vec3 } {
  const d = norm(direction);
  const helper: Vec3 = Math.abs(d[1]) > 0.92 ? [1, 0, 0] : [0, 1, 0];
  const a = norm(cross(d, helper));
  const b = norm(cross(d, a));
  return {
    right: norm([
      a[0] * Math.cos(twist) + b[0] * Math.sin(twist),
      a[1] * Math.cos(twist) + b[1] * Math.sin(twist),
      a[2] * Math.cos(twist) + b[2] * Math.sin(twist),
    ]),
    up: d,
  };
}

/** A broadleaf: trunk, limbs, and a crown of leaf clusters over an ellipsoid. */
function broadleaf(species: SpeciesDef, tier: BuiltTier): BufferGeometry {
  const height = mid(species.height);
  const spread = mid(species.spread);
  const b = new PlantBuilder(height, species.wind);
  const next = sequence(`${species.id}:${tier}`);
  const bark = new Color(species.bark);
  const stem = height * species.clearStem;
  const crownHalf = (height - stem) / 2;
  const centre: Vec3 = [0, stem + crownHalf, 0];
  const radius = species.trunkRadius;
  const bend = (next() - 0.5) * 0.25;
  const near = tier === 'near';

  b.tube(
    [
      [0, 0, 0],
      [bend * 0.3, stem * 0.5, 0],
      [bend, stem * 1.05, bend * 0.4],
      [bend * 0.8, stem + crownHalf * 0.9, bend * 0.3],
    ],
    [radius * 1.25, radius, radius * 0.8, radius * 0.35],
    near ? 8 : 5,
    bark,
  );

  /* Limbs from the top of the clear stem to the crown's shell, so the
     bark shows through the gaps the way it does in the duplex reference. */
  const limbs = near ? 5 : 3;
  for (let i = 0; i < limbs; i += 1) {
    const a = (i / limbs) * Math.PI * 2 + next() * 0.6;
    const out = spread * (0.28 + next() * 0.12);
    const rise = crownHalf * (0.55 + next() * 0.5);
    const start: Vec3 = [bend, stem * (0.95 + next() * 0.1), bend * 0.4];
    b.tube(
      [
        start,
        [
          start[0] + Math.cos(a) * out * 0.45,
          start[1] + rise * 0.45,
          start[2] + Math.sin(a) * out * 0.45,
        ],
        [start[0] + Math.cos(a) * out, start[1] + rise, start[2] + Math.sin(a) * out],
      ],
      [radius * 0.55, radius * 0.35, radius * 0.12],
      near ? 5 : 4,
      bark,
    );
  }

  /* Leaf clusters on a Fibonacci shell, outer ones larger, a few inside so
     the crown has depth and no hole shows the sky straight through. */
  const count = near ? 104 : 30;
  const size = spread * (near ? 0.3 : 0.5);
  const golden = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < count; i += 1) {
    const y = 1 - (2 * (i + 0.5)) / count;
    const ring = Math.sqrt(1 - y * y);
    const theta = golden * i + next() * 0.4;
    const depth = 0.62 + next() * 0.38;
    const dir: Vec3 = [Math.cos(theta) * ring, y * 0.95, Math.sin(theta) * ring];
    const at: Vec3 = [
      centre[0] + dir[0] * (spread / 2) * depth,
      centre[1] + dir[1] * crownHalf * depth,
      centre[2] + dir[2] * (spread / 2) * depth,
    ];
    if (at[1] < stem * 0.92) continue;
    const facing: Vec3 = norm([
      dir[0] + (next() - 0.5) * 0.8,
      dir[1] * 0.5 + 0.2,
      dir[2] + (next() - 0.5) * 0.8,
    ]);
    const frame = across(facing, next() * Math.PI * 2);
    const s = size * (0.75 + next() * 0.5) * (0.7 + depth * 0.3);
    const normal = norm([dir[0], dir[1] + 0.45, dir[2]]);
    const upVec = scale(norm(cross(frame.right, facing)), s);
    b.card(
      [at[0] - upVec[0] / 2, at[1] - upVec[1] / 2, at[2] - upVec[2] / 2],
      upVec,
      scale(frame.right, s),
      'broadleaf',
      leafColour(species, i),
      normal,
    );
    if (species.flower !== undefined && i % 6 === 0) {
      b.card(
        [
          at[0] + dir[0] * 0.15 - upVec[0] * 0.35,
          at[1] - upVec[1] * 0.35,
          at[2] + dir[2] * 0.15 - upVec[2] * 0.35,
        ],
        scale(upVec, 0.55),
        scale(frame.right, s * 0.55),
        'blossom',
        new Color(species.flower),
        normal,
      );
    }
  }
  return b.build();
}

/**
 * A broadleaf in winter: the same trunk and limbs, no leaves, the limbs
 * forking into branches and twigs, and a line of snow along the top of the
 * limbs and branches (15 December, the founder's aerial: "black lollipop
 * blobs" for trees in a snowed city). Deterministic per species and tier.
 */
function bare(species: SpeciesDef, tier: BuiltTier): BufferGeometry {
  const height = mid(species.height);
  const spread = mid(species.spread);
  const b = new PlantBuilder(height, species.wind);
  const next = sequence(`${species.id}:${tier}:bare`);
  const bark = new Color(species.bark).multiplyScalar(0.85);
  const snow = new Color('#f2f5f8');
  const stem = height * species.clearStem;
  const crown = height - stem;
  const radius = species.trunkRadius;
  const near = tier === 'near';
  b.tube(
    [
      [0, 0, 0],
      [0, stem * 0.6, 0],
      [0, stem * 1.05, 0],
      [0, stem + crown * 0.75, 0],
    ],
    [radius * 1.25, radius, radius * 0.8, radius * 0.25],
    near ? 8 : 5,
    bark,
  );
  /** A branch, and the snow lying along its upper side. */
  const branch = (
    from: Vec3,
    to: Vec3,
    r0: number,
    r1: number,
    sides: number,
    snowy: boolean,
  ): void => {
    const midPt: Vec3 = [
      (from[0] + to[0]) / 2,
      (from[1] + to[1]) / 2 + (to[1] - from[1]) * 0.08,
      (from[2] + to[2]) / 2,
    ];
    b.tube([from, midPt, to], [r0, (r0 + r1) / 2, r1], sides, bark);
    if (!snowy) return;
    const lift = (p: Vec3, r: number): Vec3 => [p[0], p[1] + r * 0.75, p[2]];
    b.tube(
      [lift(from, r0), lift(midPt, (r0 + r1) / 2), lift(to, r1)],
      [r0 * 0.6, r0 * 0.45, r1 * 0.5],
      4,
      snow,
    );
  };
  const limbs = near ? 6 : 4;
  for (let i = 0; i < limbs; i += 1) {
    const a = (i / limbs) * Math.PI * 2 + next() * 0.5;
    const start: Vec3 = [0, stem * (0.95 + next() * 0.15), 0];
    const out = spread * (0.3 + next() * 0.12);
    const rise = crown * (0.45 + next() * 0.35);
    const end: Vec3 = [Math.cos(a) * out, start[1] + rise, Math.sin(a) * out];
    branch(start, end, radius * 0.5, radius * 0.18, near ? 5 : 4, true);
    const forks = near ? 3 : 2;
    for (let j = 0; j < forks; j += 1) {
      const t = 0.45 + next() * 0.5;
      const from: Vec3 = [
        start[0] + (end[0] - start[0]) * t,
        start[1] + (end[1] - start[1]) * t,
        start[2] + (end[2] - start[2]) * t,
      ];
      const fa = a + (next() - 0.5) * 1.6;
      const len = spread * (0.14 + next() * 0.12);
      const to: Vec3 = [
        from[0] + Math.cos(fa) * len,
        from[1] + crown * (0.12 + next() * 0.22),
        from[2] + Math.sin(fa) * len,
      ];
      branch(from, to, radius * 0.16, radius * 0.06, near ? 4 : 3, near);
      if (!near) continue;
      for (let k = 0; k < 2; k += 1) {
        const ta = fa + (next() - 0.5) * 1.8;
        const tl = len * (0.4 + next() * 0.3);
        branch(
          to,
          [
            to[0] + Math.cos(ta) * tl,
            to[1] + crown * (0.06 + next() * 0.1),
            to[2] + Math.sin(ta) * tl,
          ],
          radius * 0.06,
          radius * 0.025,
          3,
          false,
        );
      }
    }
  }
  return b.build();
}

/**
 * A mature avenue tree, the leafy suburb reference's: a thick, flared trunk
 * that forks into a few heavy limbs, each carrying its own clump of
 * foliage, and the clumps crowding into one broad dome that shades the
 * road. Each clump is a shell of leaf cards over a darker core, lit from
 * above: the crown has bright tops, shadowed undersides and gaps between
 * masses, never one even ball.
 */
function canopy(species: SpeciesDef, tier: BuiltTier): BufferGeometry {
  const height = mid(species.height);
  const spread = mid(species.spread);
  const b = new PlantBuilder(height, species.wind);
  const next = sequence(`${species.id}:${tier}`);
  const bark = new Color(species.bark);
  const near = tier === 'near';
  const stem = height * species.clearStem;
  const crown = height - stem;
  const radius = species.trunkRadius;
  const fork: Vec3 = [(next() - 0.5) * 0.3, stem, (next() - 0.5) * 0.3];

  b.tube(
    [[0, 0, 0], [0, 0.35, 0], [fork[0] * 0.5, stem * 0.55, fork[2] * 0.5], fork],
    [radius * 1.7, radius * 1.2, radius, radius * 0.85],
    near ? 10 : 6,
    bark,
  );

  /* The clumps: one crowning the top, the rest in a ring that reaches out
     over the road, low ones wider so the dome hangs over its own shade. */
  const ring = near ? 8 : 6;
  const clumps: { at: Vec3; r: number }[] = [
    { at: [fork[0], stem + crown * 0.72, fork[2]], r: spread * 0.27 },
  ];
  for (let i = 0; i < ring; i += 1) {
    const a = (i / ring) * Math.PI * 2 + next() * 0.5;
    const low = i % 2 === 0;
    const out = spread * (low ? 0.33 : 0.24) * (0.9 + next() * 0.2);
    const up = crown * (low ? 0.32 : 0.55) * (0.9 + next() * 0.2);
    clumps.push({
      at: [fork[0] + Math.cos(a) * out, stem + up, fork[2] + Math.sin(a) * out],
      r: spread * (low ? 0.24 : 0.22) * (0.85 + next() * 0.3),
    });
  }

  /* A heavy limb to every clump but the top one, tapering into it. */
  clumps.slice(1).forEach((clump) => {
    const reach: Vec3 = [
      fork[0] + (clump.at[0] - fork[0]) * 0.8,
      fork[1] + (clump.at[1] - fork[1]) * 0.8,
      fork[2] + (clump.at[2] - fork[2]) * 0.8,
    ];
    const bendAt: Vec3 = [
      fork[0] + (reach[0] - fork[0]) * 0.45,
      fork[1] + (reach[1] - fork[1]) * 0.6,
      fork[2] + (reach[2] - fork[2]) * 0.45,
    ];
    b.tube([fork, bendAt, reach], [radius * 0.62, radius * 0.4, radius * 0.14], near ? 6 : 4, bark);
  });

  const golden = Math.PI * (3 - Math.sqrt(5));
  const perClump = near ? 36 : 12;
  const centre: Vec3 = [fork[0], stem + crown * 0.5, fork[2]];
  clumps.forEach((clump, k) => {
    for (let i = 0; i < perClump; i += 1) {
      const y = 1 - (2 * (i + 0.5)) / perClump;
      const around = Math.sqrt(1 - y * y);
      const theta = golden * i + next() * 0.5;
      const depth = 0.5 + next() * 0.5;
      const dir: Vec3 = [Math.cos(theta) * around, y * 0.8, Math.sin(theta) * around];
      const at: Vec3 = [
        clump.at[0] + dir[0] * clump.r * depth,
        clump.at[1] + dir[1] * clump.r * depth,
        clump.at[2] + dir[2] * clump.r * depth,
      ];
      /* Light from above and outside: sunlit tops, dark undersides and cores. */
      const lift = Math.min(1, Math.max(0, (at[1] - stem) / crown));
      const outside = Math.min(
        1,
        Math.hypot(at[0] - centre[0], at[2] - centre[2]) / (spread * 0.5),
      );
      const shade =
        (0.42 + 0.4 * lift + 0.18 * outside) * (0.72 + depth * 0.28) * (y < -0.3 ? 0.8 : 1);
      const colour = leafColour(species, k * perClump + i).multiplyScalar(shade);
      const out: Vec3 = norm([
        at[0] - centre[0] + dir[0] * 0.8,
        (at[1] - centre[1]) * 0.6 + 0.5,
        at[2] - centre[2] + dir[2] * 0.8,
      ]);
      const facing: Vec3 = norm([
        dir[0] + (next() - 0.5) * 0.9,
        dir[1] * 0.5 + 0.25,
        dir[2] + (next() - 0.5) * 0.9,
      ]);
      const frame = across(facing, next() * Math.PI * 2);
      const size = clump.r * (near ? 0.78 : 1.25) * (0.8 + next() * 0.4);
      const upVec = scale(norm(cross(frame.right, facing)), size);
      b.card(
        [at[0] - upVec[0] / 2, at[1] - upVec[1] / 2, at[2] - upVec[2] / 2],
        upVec,
        scale(frame.right, size),
        'broadleaf',
        colour,
        out,
      );
    }
  });
  return b.build();
}

/** A conifer: a straight stem and whorls of drooping needle sprays. */
function conifer(species: SpeciesDef, tier: BuiltTier): BufferGeometry {
  const height = mid(species.height);
  const spread = mid(species.spread);
  const b = new PlantBuilder(height, species.wind);
  const next = sequence(`${species.id}:${tier}`);
  const bark = new Color(species.bark);
  const near = tier === 'near';
  const stem = height * species.clearStem;
  /* A pine's crown is a rounded cap; a spruce's is a cone to the ground. */
  const capped = species.clearStem > 0.2;
  b.tube(
    [
      [0, 0, 0],
      [0.05, height * 0.5, 0],
      [0, height * 0.98, 0.03],
    ],
    [species.trunkRadius * 1.2, species.trunkRadius * 0.75, species.trunkRadius * 0.15],
    near ? 7 : 5,
    bark,
  );
  const whorls = near ? (capped ? 7 : 11) : capped ? 4 : 6;
  for (let w = 0; w < whorls; w += 1) {
    const t = (w + 0.5) / whorls;
    const y = stem + (height - stem) * t * 0.96;
    const profile = capped ? Math.sin(Math.PI * Math.min(1, 0.25 + t * 0.85)) : 1 - t * 0.92;
    const reach = (spread / 2) * Math.max(0.18, profile);
    const arms = near ? 9 : 5;
    for (let k = 0; k < arms; k += 1) {
      const a = (k / arms) * Math.PI * 2 + w * 0.9 + next() * 0.5;
      const droop = capped ? 0.1 + next() * 0.2 : -0.35 - next() * 0.2;
      const out: Vec3 = norm([Math.cos(a), droop, Math.sin(a)]);
      const side: Vec3 = norm([-Math.sin(a), 0, Math.cos(a)]);
      const length = reach * (0.85 + next() * 0.3);
      const width = length * (capped ? 0.85 : 0.75);
      b.ribbon(
        [
          [0, y, 0],
          [out[0] * length * 0.5, y + out[1] * length * 0.5 + length * 0.06, out[2] * length * 0.5],
          [out[0] * length, y + out[1] * length - length * 0.04, out[2] * length],
        ],
        side,
        [width * 0.5, width, width * 0.7],
        'needles',
        leafColour(species, w + k),
        norm([out[0], 0.6, out[2]]),
      );
    }
  }
  /* Layered skirts round the stem: crossed upright cards, one ring per
     tier, so the crown has mass from the side and not only a lattice of
     arms. A spruce reads as a dense cone; a pine as a dark cap. */
  const layers = near ? (capped ? 4 : 6) : capped ? 2 : 3;
  for (let l = 0; l < layers; l += 1) {
    const t0 = l / layers;
    const y0 = stem + (height - stem) * t0 * 0.92;
    const tall = ((height - stem) / layers) * 1.7;
    const profile = capped
      ? Math.sin(Math.PI * Math.min(1, 0.3 + (t0 + 0.5 / layers) * 0.8))
      : 1 - (t0 + 0.4 / layers) * 0.9;
    const width = spread * Math.max(0.2, profile) * 0.95;
    for (let k = 0; k < 3; k += 1) {
      const a = (k / 3) * Math.PI + l * 0.6;
      const side: Vec3 = [Math.cos(a), 0, Math.sin(a)];
      b.card(
        [0, y0, 0],
        [0, tall, 0],
        scale(side, width),
        'needles',
        leafColour(species, l + k),
        norm([side[2], 0.9, -side[0]]),
        0.4,
      );
    }
  }
  /* A leader at the top, so the tree ends in a point, not a cut. */
  if (!capped) {
    b.card(
      [0, height * 0.86, 0],
      [0, height * 0.16, 0],
      [spread * 0.18, 0, 0],
      'needles',
      leafColour(species, 0),
      [0, 1, 0],
    );
    b.card(
      [0, height * 0.86, 0],
      [0, height * 0.16, 0],
      [0, 0, spread * 0.18],
      'needles',
      leafColour(species, 1),
      [0, 1, 0],
    );
  }
  return b.build();
}

/** A palm: a ringed, curving stem from a spline, and arching frond cards. */
function palm(species: SpeciesDef, tier: BuiltTier): BufferGeometry {
  const height = mid(species.height);
  const spread = mid(species.spread);
  const b = new PlantBuilder(height, species.wind);
  const next = sequence(`${species.id}:${tier}`);
  const near = tier === 'near';
  const bark = new Color(species.bark);
  const fan = species.id === 'windmill-palm';
  const top = height * species.clearStem;
  const curve = (t: number): Vec3 => [
    Math.sin(t * 1.4) * height * 0.06,
    t * top,
    Math.sin(t * 2.1) * height * 0.015,
  ];

  /* The stem: rings of old leaf bases, a bump every segment. */
  const segments = near ? 14 : 6;
  const path: Vec3[] = [];
  const radii: number[] = [];
  for (let i = 0; i <= segments; i += 1) {
    const t = i / segments;
    path.push(curve(t));
    const ring = near && i % 2 === 1 ? 1.08 : 1;
    radii.push(species.trunkRadius * (1.25 - 0.4 * t) * ring);
  }
  b.tube(path, radii, near ? 8 : 5, bark);

  const crown = curve(1);
  const fronds = near ? (fan ? 16 : 18) : fan ? 9 : 10;
  for (let i = 0; i < fronds; i += 1) {
    const a = (i / fronds) * Math.PI * 2 + next() * 0.3;
    /* Young fronds stand up, old ones arch out and hang. */
    const age = (i % 3) / 2 + next() * 0.2;
    const lift = 0.9 - age * 1.1;
    const out: Vec3 = [Math.cos(a), 0, Math.sin(a)];
    const side: Vec3 = [-Math.sin(a), 0, Math.cos(a)];
    const length = (spread / 2) * (fan ? 0.9 : 1.05) * (0.85 + next() * 0.25);
    const colour = leafColour(species, i);
    if (fan) {
      /* A fan on a stiff stalk: the stalk, then the round leaf on its end. */
      const stalk = length * 0.45;
      const end: Vec3 = [
        crown[0] + out[0] * stalk,
        crown[1] + lift * stalk * 0.6,
        crown[2] + out[2] * stalk,
      ];
      b.tube([crown, end], [0.025, 0.015], 3, colour, 'bark');
      const dir = norm([out[0], lift * 0.7 + 0.15, out[2]]);
      b.card(
        end,
        scale(dir, length * 0.75),
        scale(side, length * 0.85),
        'fan',
        colour,
        norm([out[0], 0.8, out[2]]),
      );
    } else {
      const steps = near ? 5 : 3;
      const points: Vec3[] = [];
      const widths: number[] = [];
      for (let s = 0; s <= steps; s += 1) {
        const t = s / steps;
        const rise = lift * t * 0.7 - t * t * (0.55 + age * 0.4);
        points.push([
          crown[0] + out[0] * length * t,
          crown[1] + rise * length,
          crown[2] + out[2] * length * t,
        ]);
        widths.push(length * (0.18 + 0.32 * Math.sin(Math.PI * Math.min(1, t * 0.9 + 0.1))));
      }
      b.ribbon(points, side, widths, 'frond', colour, norm([out[0] * 0.5, 1, out[2] * 0.5]));
    }
  }
  /* Two or three dead fronds hang down the stem: the date palm's skirt. */
  if (near) {
    const dead = new Color(species.bark).lerp(new Color('#b59a68'), 0.5);
    for (let i = 0; i < 3; i += 1) {
      const a = next() * Math.PI * 2;
      const out: Vec3 = [Math.cos(a), 0, Math.sin(a)];
      const length = spread * 0.3;
      b.ribbon(
        [
          crown,
          [
            crown[0] + out[0] * length * 0.25,
            crown[1] - length * 0.5,
            crown[2] + out[2] * length * 0.25,
          ],
          [crown[0] + out[0] * length * 0.3, crown[1] - length, crown[2] + out[2] * length * 0.3],
        ],
        [-Math.sin(a), 0, Math.cos(a)],
        [length * 0.2, length * 0.35, length * 0.25],
        fan ? 'fan' : 'frond',
        dead,
        norm([out[0], 0.4, out[2]]),
      );
    }
  }
  return b.build();
}

/**
 * One hedge module, a metre long, a metre tall, a metre deep (instances
 * scale it to the record): a dense core boxed square, and leaf clusters
 * standing just proud of every face so the clipped surface reads as leaves.
 * A green wall is the same module with its back flat to the wall.
 */
function hedge(species: SpeciesDef, tier: BuiltTier): BufferGeometry {
  const b = new PlantBuilder(1, species.wind);
  const next = sequence(`${species.id}:${tier}`);
  const near = tier === 'near';
  const wall = species.form === 'green-wall';
  const core = new Color(species.leaf[0] ?? '#4d7536').multiplyScalar(0.78);
  /* The core sits well inside the leaves, so it only reads as shadow between them. */
  b.box([-0.5, 0, -0.34], [0.5, 0.86, 0.34], core.clone().multiplyScalar(0.7));
  const faces: readonly { n: Vec3; place: () => Vec3; right: Vec3; up: Vec3 }[] = [
    {
      n: [0, 1, 0],
      place: () => [next() - 0.5, 0.9 + next() * 0.12, (next() - 0.5) * 0.85],
      right: [0.5, 0, 0],
      up: [0, 0, 0.5],
    },
    {
      n: [0, 0, 1],
      place: () => [next() - 0.5, 0.32 + next() * 0.6, 0.36 + next() * 0.12],
      right: [0.5, 0, 0],
      up: [0, 0.5, 0],
    },
    {
      n: [0, 0, -1],
      place: () => [next() - 0.5, 0.32 + next() * 0.6, -0.36 - next() * 0.12],
      right: [-0.5, 0, 0],
      up: [0, 0.5, 0],
    },
  ];
  const perFace = near ? 24 : 7;
  for (const face of wall ? faces.slice(1, 2) : faces) {
    for (let i = 0; i < perFace; i += 1) {
      const at = face.place();
      const s = (near ? 0.5 : 0.75) * (0.75 + next() * 0.5);
      /* Sunlit on top, shadowed towards the roots: a clipped mass, not a painted box. */
      const shade = 0.62 + 0.38 * Math.min(1, at[1]);
      const turn = next() * Math.PI * 2;
      const right: Vec3 = scale(
        norm([
          face.right[0] * Math.cos(turn) + face.up[0] * Math.sin(turn),
          face.right[1] * Math.cos(turn) + face.up[1] * Math.sin(turn),
          face.right[2] * Math.cos(turn) + face.up[2] * Math.sin(turn),
        ]),
        s,
      );
      const up: Vec3 = scale(norm(cross(face.n, right)), -s);
      b.card(
        [at[0] - up[0] / 2, at[1] - up[1] / 2, at[2] - up[2] / 2],
        up,
        right,
        'broadleaf',
        leafColour(species, i).multiplyScalar(shade),
        norm([face.n[0], face.n[1] + 0.5, face.n[2]]),
        0.6,
      );
    }
  }
  return b.build();
}

/** A rounded shrub: a core and leaf clusters round it, flowers on top if it has them. */
function shrub(species: SpeciesDef, tier: BuiltTier): BufferGeometry {
  const height = mid(species.height);
  const spread = mid(species.spread);
  const b = new PlantBuilder(height, species.wind);
  const next = sequence(`${species.id}:${tier}`);
  const near = tier === 'near';
  const core = new Color(species.leaf[0] ?? '#4f7838').multiplyScalar(0.5);
  /* A small dark heart, well inside the leaves, so the ball never shows a
     square edge and never shows the sky through its middle. */
  b.tube(
    [
      [0, 0, 0],
      [0, height * 0.2, 0],
      [0, height * 0.45, 0],
      [0, height * 0.68, 0],
    ],
    [spread * 0.12, spread * 0.3, spread * 0.28, spread * 0.06],
    near ? 8 : 6,
    core,
  );
  const count = near ? 30 : 12;
  for (let i = 0; i < count; i += 1) {
    const a = next() * Math.PI * 2;
    const up = 0.15 + next() * 0.85;
    const dir: Vec3 = norm([Math.cos(a) * (1 - up * 0.5), up, Math.sin(a) * (1 - up * 0.5)]);
    const at: Vec3 = [
      dir[0] * spread * 0.36,
      height * 0.45 + dir[1] * height * 0.42,
      dir[2] * spread * 0.36,
    ];
    const frame = across(dir, next() * Math.PI * 2);
    const s = spread * (near ? 0.55 : 0.75) * (0.8 + next() * 0.3);
    const upVec = scale(norm(cross(frame.right, dir)), s);
    b.card(
      [at[0] - upVec[0] / 2, at[1] - upVec[1] / 2, at[2] - upVec[2] / 2],
      upVec,
      scale(frame.right, s),
      'broadleaf',
      leafColour(species, i),
      norm([dir[0], dir[1] + 0.4, dir[2]]),
    );
    if (species.flower !== undefined && up > 0.5 && i % 4 === 0) {
      b.card(
        [at[0], at[1] - s * 0.2, at[2]],
        scale(upVec, 0.6),
        scale(frame.right, s * 0.6),
        'blossom',
        new Color(species.flower),
        [dir[0], dir[1] + 0.6, dir[2]],
      );
    }
  }
  return b.build();
}

/** A tuft of grass or a clump of bedding: blades from the base, flowers on top. */
function tuft(species: SpeciesDef, tier: BuiltTier): BufferGeometry {
  const height = mid(species.height);
  const spread = mid(species.spread);
  const b = new PlantBuilder(height, species.wind);
  const next = sequence(`${species.id}:${tier}`);
  const blades = tier === 'near' ? 6 : 3;
  for (let i = 0; i < blades; i += 1) {
    const a = (i / blades) * Math.PI + next() * 0.4;
    const side: Vec3 = [Math.cos(a), 0, Math.sin(a)];
    const lean = (next() - 0.5) * 0.3;
    b.card(
      [0, 0, 0],
      [-side[2] * lean, height, side[0] * lean],
      scale(side, spread),
      'grass',
      leafColour(species, i),
      [0, 1, 0],
    );
  }
  if (species.flower !== undefined) {
    const heads = tier === 'near' ? 4 : 2;
    for (let i = 0; i < heads; i += 1) {
      const a = (i / heads) * Math.PI + next();
      const side: Vec3 = [Math.cos(a), 0, Math.sin(a)];
      b.card(
        [0, height * 0.45, 0],
        [0, height * 0.6, 0],
        scale(side, spread * 0.95),
        'blossom',
        new Color(species.flower),
        [0, 1, 0],
      );
    }
  }
  return b.build();
}

/** Paddle leaves on stalks, radiating up and out. */
function tropical(species: SpeciesDef, tier: BuiltTier): BufferGeometry {
  const height = mid(species.height);
  const spread = mid(species.spread);
  const b = new PlantBuilder(height, species.wind);
  const next = sequence(`${species.id}:${tier}`);
  const leaves = tier === 'near' ? 9 : 5;
  for (let i = 0; i < leaves; i += 1) {
    const a = (i / leaves) * Math.PI * 2 + next() * 0.5;
    const tilt = 0.25 + next() * 0.45;
    const out: Vec3 = norm([Math.cos(a) * tilt, 1, Math.sin(a) * tilt]);
    const side: Vec3 = [-Math.sin(a), 0, Math.cos(a)];
    const length = height * (0.75 + next() * 0.3);
    b.card(
      [0, 0, 0],
      scale(out, length),
      scale(side, spread * 0.55),
      'paddle',
      leafColour(species, i),
      norm([out[0] * 2, 1, out[2] * 2]),
    );
  }
  return b.build();
}

function build(species: SpeciesDef, tier: BuiltTier, winter: boolean): BufferGeometry {
  if (winter && (species.form === 'broadleaf' || species.form === 'canopy'))
    return bare(species, tier);
  switch (species.form) {
    case 'broadleaf':
      return broadleaf(species, tier);
    case 'canopy':
      return canopy(species, tier);
    case 'conifer':
      return conifer(species, tier);
    case 'palm':
      return palm(species, tier);
    case 'hedge':
    case 'green-wall':
      return hedge(species, tier);
    case 'shrub':
      return shrub(species, tier);
    case 'grass':
    case 'flowers':
      return tuft(species, tier);
    case 'tropical':
      return tropical(species, tier);
  }
}

const cache = new Map<string, BuiltSpecies>();

/**
 * A species' geometry, built on first use. Hedges are built at a unit size.
 * `winter` strips the broadleaf trees to their bare, snowed limbs.
 */
export function builtSpecies(id: SpeciesId, winter = false): BuiltSpecies {
  const key = `${id}:${winter ? 'winter' : 'leaf'}`;
  const known = cache.get(key);
  if (known !== undefined) return known;
  const species = speciesOf(id);
  const linear = species.form === 'hedge' || species.form === 'green-wall';
  const built: BuiltSpecies = {
    near: build(species, 'near', winter),
    mid: build(species, 'mid', winter),
    height: linear ? 1 : mid(species.height),
    spread: linear ? 1 : mid(species.spread),
  };
  cache.set(key, built);
  return built;
}
