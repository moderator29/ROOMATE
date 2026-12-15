/**
 * Plants as parts: trees with trunks and built-up crowns, palms with fronds,
 * pines in tiers, and the small things that fill a planter.
 *
 * `docs/research/QUALITY-BOARD.md` §6: "Trees with real crowns and trunks.
 * Never single balls." A crown here is a cluster of uneven leaf masses in two
 * greens; nothing is one sphere on a stick. These are stand-ins of the right
 * shape and size until Lane 28's library arrives, and they are called through
 * one function per kind so that swap is one file.
 */

import {
  PLANTER_BOX,
  PLANTER_FILLS,
  type RecsClimateBand,
  type PlantKind,
  type PlanterSlot,
} from '@roomate/content';
import { box, cone, drum, mass, place, standing, steady, type Part } from '../kit/parts.ts';

const TAU = Math.PI * 2;

/** A crown: uneven masses round a centre, darker underneath, lighter on top. */
function crown(
  x: number,
  y: number,
  z: number,
  radius: number,
  height: number,
  lobes: number,
): Part[] {
  const parts: Part[] = [mass('leafDark', x, y, z, radius * 1.5, height * 0.9, radius * 1.5)];
  for (let i = 0; i < lobes; i += 1) {
    const angle = (i / lobes) * TAU + steady(x + i, z) * 0.9;
    const out = radius * (0.45 + 0.35 * steady(x, z + i));
    const size = radius * (0.85 + 0.5 * steady(i + x, i + z));
    const lift = (steady(z + i * 3, x) - 0.35) * height * 0.6;
    parts.push(
      mass(
        i % 3 === 0 ? 'leafDark' : 'leaf',
        x + Math.cos(angle) * out,
        y + lift,
        z + Math.sin(angle) * out,
        size,
        size * 0.8,
        size,
      ),
    );
  }
  return parts;
}

/** A young street tree with its stake, in a mulched pit with an edge. */
export function youngTree(x: number, base: number, z: number): Part[] {
  const lean = (steady(x, z) - 0.5) * 0.05;
  return [
    standing('ironDark', x, base, z, 1.3, 0.03, 1.3, { tag: 'tree-pit' }),
    standing('mulch', x, base + 0.02, z, 1, 0.03, 1),
    drum('trunk', x, base, z, 0.16, 2.7, { tiltZ: lean }),
    drum('timberDark', x + 0.32, base, z, 0.06, 1.6),
    box('timberDark', x + 0.16, base + 1.35, z, 0.34, 0.04, 0.04),
    ...crown(x, base + 3.5, z, 1.25, 1.9, 5),
  ];
}

/** A big old tree: a thick trunk, three limbs and a wide, layered crown. */
export function matureTree(x: number, base: number, z: number): Part[] {
  const parts: Part[] = [drum('trunk', x, base, z, 0.62, 4.4), drum('trunk', x, base, z, 0.9, 0.5)];
  for (let i = 0; i < 3; i += 1) {
    const angle = (i / 3) * TAU + steady(x, z) * 2;
    parts.push(
      drum('trunk', x + Math.cos(angle) * 0.9, base + 3.9, z + Math.sin(angle) * 0.9, 0.3, 2.6, {
        tiltZ: -Math.cos(angle) * 0.7,
        tiltX: Math.sin(angle) * 0.7,
      }),
    );
  }
  parts.push(...crown(x, base + 6.6, z, 3.3, 3.6, 9), ...crown(x, base + 8.2, z, 2, 2.2, 5));
  return parts;
}

/** A palm: a ringed trunk with a slight sweep, and a head of drooping fronds. */
export function palmTree(x: number, base: number, z: number, height = 7.5): Part[] {
  const parts: Part[] = [];
  const sweep = (steady(x, z) - 0.5) * 0.9;
  const rings = 7;
  let cx = x;
  for (let i = 0; i < rings; i += 1) {
    const t = i / (rings - 1);
    cx = x + sweep * t * t;
    parts.push(
      drum('trunkPalm', cx, base + (height * i) / rings, z, 0.46 - 0.16 * t, height / rings + 0.04),
    );
  }
  const top = base + height;
  parts.push(mass('trunkPalm', cx, top - 0.1, z, 0.6, 0.6, 0.6));
  /* Fronds in two lengths: each rises from the head, then its outer half hangs. */
  const fronds = 13;
  for (let i = 0; i < fronds; i += 1) {
    const angle = (i / fronds) * TAU + steady(x + 1, z) * 0.5;
    const upright = i % 3 === 0;
    const rise = upright ? 0.75 : 0.25 + 0.2 * steady(i + x, z);
    const inner = upright ? 1.3 : 1.5;
    const outer = upright ? 1.1 : 1.5 + 0.4 * steady(z, i + x);
    const ix = Math.sin(angle);
    const iz = Math.cos(angle);
    const midR = Math.cos(rise) * inner;
    const midY = top + 0.1 + Math.sin(rise) * inner;
    const droop = upright ? 0.1 : 0.75 + 0.3 * steady(i, x + z);
    parts.push(
      box(
        'leafPalm',
        cx + ix * midR * 0.5,
        top + 0.1 + Math.sin(rise) * inner * 0.5,
        z + iz * midR * 0.5,
        0.42,
        0.04,
        inner,
        { rotY: angle, tiltX: -rise },
      ),
      box(
        'leafPalm',
        cx + ix * (midR + Math.cos(droop) * outer * 0.5),
        midY - Math.sin(droop) * outer * 0.5,
        z + iz * (midR + Math.cos(droop) * outer * 0.5),
        0.36,
        0.035,
        outer,
        {
          rotY: angle,
          tiltX: droop,
          tint: i % 2 === 0 ? '#5c8f4a' : '#4f8343',
        },
      ),
    );
  }
  return parts;
}

/** A tree for the far middle distance: the same shape in a handful of parts. */
export function farTree(x: number, base: number, z: number, pine: boolean): Part[] {
  if (pine)
    return [
      drum('trunk', x, base, z, 0.5, 5),
      cone('pine', x, base + 3, z, 5, 6),
      cone('pine', x, base + 6.5, z, 3.4, 5),
    ];
  const r = 3 + 1.6 * steady(x, z);
  return [
    drum('trunk', x, base, z, 0.6, 4.4),
    mass('leafDark', x, base + 6.2, z, r * 1.7, r * 1.25, r * 1.7),
    mass('leaf', x + r * 0.45, base + 7, z + r * 0.2, r * 1.15, r, r * 1.15),
    mass('leaf', x - r * 0.4, base + 6.6, z - r * 0.35, r * 1.1, r * 0.9, r * 1.1),
  ];
}

/** A pine: a straight trunk and tiers of dark cones. */
export function pineTree(x: number, base: number, z: number, height = 8): Part[] {
  const tall = height * (0.85 + 0.3 * steady(x, z));
  const parts: Part[] = [drum('trunk', x, base, z, 0.34, tall * 0.5)];
  const tiers = 4;
  for (let i = 0; i < tiers; i += 1) {
    const t = i / tiers;
    parts.push(
      cone('pine', x, base + tall * (0.22 + t * 0.62), z, 3.4 * (1 - t * 0.62), tall * 0.34),
    );
  }
  return parts;
}

/** A clipped hedge: a firm box with a soft, slightly uneven top. */
export function hedge(
  x: number,
  base: number,
  z: number,
  length: number,
  height: number,
  depth: number,
  rotY = 0,
): Part[] {
  const parts: Part[] = [standing('hedge', 0, 0, 0, length, height, depth)];
  const lumps = Math.max(2, Math.round(length / 0.9));
  for (let i = 0; i < lumps; i += 1) {
    const at = -length / 2 + ((i + 0.5) * length) / lumps;
    parts.push(mass('hedge', at, height - 0.05, 0, (length / lumps) * 1.15, 0.32, depth * 1.05));
  }
  return place(parts, x, base, z, rotY);
}

/** One small plant standing at the origin: what a planter is filled with. */
export function smallPlant(kind: PlantKind, seed: number): Part[] {
  const jitter = steady(seed, seed * 1.7);
  switch (kind) {
    case 'box-shrub':
      return [mass('hedge', 0, 0.3, 0, 0.62, 0.62, 0.62)];
    case 'grass-tuft':
      return Array.from({ length: 5 }, (_, i) =>
        cone(
          'leaf',
          (steady(seed, i) - 0.5) * 0.3,
          0,
          (steady(i, seed) - 0.5) * 0.3,
          0.16,
          0.55 + 0.3 * steady(i + seed, 2),
          {
            tiltZ: (steady(i, seed + 4) - 0.5) * 0.7,
            tint: i % 2 === 0 ? '#8aa85a' : '#6f9a54',
          },
        ),
      );
    case 'trailing':
      return [
        mass('leaf', 0, 0.12, 0, 0.6, 0.3, 0.5),
        mass('leafDark', 0, -0.22, 0.2, 0.45, 0.6, 0.22),
      ];
    case 'fern':
      return Array.from({ length: 6 }, (_, i) =>
        box(
          'leafBroad',
          Math.sin((i / 6) * TAU) * 0.22,
          0.26,
          Math.cos((i / 6) * TAU) * 0.22,
          0.2,
          0.03,
          0.62,
          {
            rotY: (i / 6) * TAU,
            tiltX: -0.55,
          },
        ),
      );
    case 'broadleaf':
      /* A clump: a low mound of leaf and a few broad blades arching out of it. */
      return [
        mass('leafBroad', 0, 0.3, 0, 0.7, 0.55, 0.7),
        ...Array.from({ length: 5 }, (_, i) => {
          const angle = (i / 5) * TAU + jitter * 3;
          const lean = 0.5 + 0.25 * steady(seed, i);
          return box(
            'leafBroad',
            Math.sin(angle) * 0.24,
            0.62 + 0.06 * i,
            Math.cos(angle) * 0.24,
            0.3,
            0.025,
            0.8,
            {
              rotY: angle,
              tiltX: -lean,
              tint: i % 2 === 0 ? '#3d7a45' : '#4a8a4c',
            },
          );
        }),
      ];
    case 'dwarf-palm':
      return place(palmTree(0, 0, 0, 2.2), 0, 0, 0).map((part) =>
        part.surface === 'leafPalm' ? { ...part, w: part.w * 0.6, d: part.d * 0.55 } : part,
      );
    case 'flowering':
      return [
        mass('leaf', 0, 0.26, 0, 0.6, 0.5, 0.6),
        mass('bloom', 0.14, 0.46, 0.08, 0.22, 0.2, 0.22, {
          tint: jitter > 0.5 ? '#e7c15a' : '#d98f8a',
        }),
        mass('bloom', -0.16, 0.42, -0.1, 0.2, 0.18, 0.2),
        mass('bloom', 0.02, 0.5, -0.18, 0.18, 0.16, 0.18, { tint: '#f1ead8' }),
      ];
    case 'dwarf-pine':
      return [drum('trunk', 0, 0, 0, 0.08, 0.3), cone('pine', 0, 0.15, 0, 0.7, 1.1)];
    case 'small-tree':
      return [drum('trunk', 0, 0, 0, 0.12, 1.5), ...crown(0, 2.1, 0, 0.8, 1.2, 4)];
  }
}

/**
 * Fills one planter slot for a climate band: the trough, its soil and its
 * plants (W-03). The facade declared the slot; this is all the planting lane
 * has to supply.
 */
export function fillPlanterSlot(slot: PlanterSlot, band: RecsClimateBand): Part[] {
  const fill = PLANTER_FILLS[band][slot.kind];
  const wall = PLANTER_BOX.wall;
  const depth = PLANTER_BOX.depth;
  const parts: Part[] = [
    box('metalDark', 0, -depth / 2, slot.width / 2 - wall / 2, slot.length, depth, wall, {
      tag: 'planter',
    }),
    box('metalDark', 0, -depth / 2, -slot.width / 2 + wall / 2, slot.length, depth, wall),
    box('metalDark', slot.length / 2 - wall / 2, -depth / 2, 0, wall, depth, slot.width),
    box('metalDark', -slot.length / 2 + wall / 2, -depth / 2, 0, wall, depth, slot.width),
    box(
      'soil',
      0,
      -PLANTER_BOX.soilDrop - 0.05,
      0,
      slot.length - wall * 2,
      0.1,
      slot.width - wall * 2,
    ),
  ];
  const count = Math.max(1, Math.floor((slot.length - 0.3) / fill.spacing));
  for (let i = 0; i < count; i += 1) {
    const kind = fill.plants[i % fill.plants.length];
    if (kind === undefined) continue;
    const at = -((count - 1) * fill.spacing) / 2 + i * fill.spacing;
    const scale = Math.min(1, slot.width / 0.7);
    parts.push(
      ...place(smallPlant(kind, slot.x + slot.z + i), at, -PLANTER_BOX.soilDrop, 0).map((part) => ({
        ...part,
        w: part.w * scale,
        d: part.d * scale,
        tag: part.tag ?? 'planter-plant',
      })),
    );
  }
  return place(parts, slot.x, slot.y, slot.z, slot.rotY);
}

/** How many plants a slot holds in a band. Used by the test that no slot is left empty. */
export function plantsInSlot(slot: PlanterSlot, band: RecsClimateBand): number {
  return fillPlanterSlot(slot, band).filter((part) => part.tag === 'planter-plant').length;
}
