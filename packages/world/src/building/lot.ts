/**
 * The ground around a building: lawn, a concrete driveway with its joints,
 * a path of slabs to the door, clipped hedges, low walls, a young staked
 * tree and bollard lights. Image 2's front gardens, as data.
 *
 * The street, the pavement and the kerb are Lane 2's; the lot starts at the
 * back of the pavement and sits a few centimetres proud of the ground.
 */

import type { KitTier, LotDef, LotPatch } from '@roomate/content';
import { PartSink } from './sink.js';
import type { LocalRecords } from './records.js';

function patch(sink: PartSink, item: LotPatch, tier: KitTier): void {
  const { x, z, width, depth } = item;
  const x1 = x + width;
  const z1 = z + depth;
  switch (item.surface) {
    case 'lawn':
      sink.span('lawn', x, x1, 0, 0.035, z, z1);
      return;
    case 'gravel':
      sink.span('concrete-grey', x, x1, 0, 0.035, z, z1);
      return;
    case 'deck':
      sink.span('deck-timber', x, x1, 0, 0.14, z, z1);
      return;
    case 'driveway': {
      sink.span('concrete-pale', x, x1, 0, 0.05, z, z1);
      if (tier !== 'near') return;
      /* Saw-cut joints every three metres along its length, and one down the middle. */
      for (let jz = z + 3; jz < z1 - 0.5; jz += 3) {
        sink.span('concrete-dark', x, x1, 0.05, 0.053, jz - 0.012, jz + 0.012);
      }
      if (width > 4)
        sink.span('concrete-dark', (x + x1) / 2 - 0.012, (x + x1) / 2 + 0.012, 0.05, 0.053, z, z1);
      return;
    }
    case 'paving': {
      if (tier !== 'near') {
        sink.span('concrete-pale', x, x1, 0, 0.06, z, z1);
        return;
      }
      /* Large slabs with open joints, laid across the path. */
      const along = depth >= width;
      const run = along ? depth : width;
      const slab = 0.9;
      const gap = 0.04;
      for (let s = 0; s + 0.2 < run; s += slab + gap) {
        const e = Math.min(run, s + slab);
        if (along) sink.span('concrete-pale', x, x1, 0, 0.06, z + s, z + e);
        else sink.span('concrete-pale', x + s, x + e, 0, 0.06, z, z1);
      }
      return;
    }
    case 'bed':
      sink.span('mulch', x, x1, 0, 0.06, z, z1);
      if (tier === 'near') {
        sink.span('concrete-dark', x - 0.04, x1 + 0.04, 0, 0.1, z - 0.04, z);
        sink.span('concrete-dark', x - 0.04, x1 + 0.04, 0, 0.1, z1, z1 + 0.04);
      }
      return;
    case 'pool': {
      const rim = 0.35;
      sink.span('stone-pale', x, x1, 0, 0.12, z, z + rim);
      sink.span('stone-pale', x, x1, 0, 0.12, z1 - rim, z1);
      sink.span('stone-pale', x, x + rim, 0, 0.12, z + rim, z1 - rim);
      sink.span('stone-pale', x1 - rim, x1, 0, 0.12, z + rim, z1 - rim);
      sink.quad(
        'water',
        (x + x1) / 2,
        0.06,
        (z + z1) / 2,
        width - rim * 2,
        depth - rim * 2,
        0,
        -Math.PI / 2,
      );
      return;
    }
  }
}

/** Clumps round a near tree's crown. */
const CLUMPS = 7;

/** A fixed 0..1 scatter from three numbers: the same tree always grows the same way. */
function hash(a: number, b: number, c: number): number {
  const v = Math.sin(a * 12.9898 + b * 78.233 + c * 37.719) * 43758.5453;
  return v - Math.floor(v);
}

export function emitLot(target: PartSink, records: LocalRecords, lot: LotDef, tier: KitTier): void {
  /* The far tier draws no lot, but its records (colliders, slots, ways in) are the same at every tier. */
  const sink = tier === 'far' ? new PartSink() : target;
  for (const item of lot.patches) {
    patch(sink, item, tier);
    /* A drive or a path that reaches the street edge is a way in from the road. */
    if (
      (item.surface === 'driveway' || item.surface === 'paving') &&
      item.z + item.depth > -0.8 &&
      item.depth > 1.5
    ) {
      records.access.push({
        a0: item.x,
        a1: item.x + item.width,
        kind: item.surface === 'driveway' ? 'drive' : 'path',
      });
    }
    if (item.surface === 'bed') {
      records.planting.push({
        x0: item.x,
        x1: item.x + item.width,
        z0: item.z,
        z1: item.z + item.depth,
        y: 0.06,
        kind: 'bed',
      });
    }
    if (item.surface === 'pool') {
      records.solid.push({
        x0: item.x,
        x1: item.x + item.width,
        z0: item.z,
        z1: item.z + item.depth,
      });
    }
  }
  for (const hedge of lot.hedges) {
    const { x, z, width, depth, height } = hedge;
    sink.span('hedge', x, x + width, 0, height, z, z + depth);
    records.solid.push({ x0: x, x1: x + width, z0: z, z1: z + depth });
    records.planting.push({ x0: x, x1: x + width, z0: z, z1: z + depth, y: 0, kind: 'hedge' });
  }
  for (const item of lot.walls) {
    const { x, z, width, depth, height } = item;
    const lift = item.lift ?? 0;
    sink.span(item.finish, x, x + width, lift, lift + height, z, z + depth);
    if (lift < 0.5) records.solid.push({ x0: x, x1: x + width, z0: z, z1: z + depth });
    if (item.piers !== undefined && item.piers > 0.5) {
      /* Piers stand proud of the panels on both faces and a little above them. */
      const finish = item.pierFinish ?? 'render-white';
      const along = width >= depth;
      const run = along ? width : depth;
      const count = Math.max(1, Math.round(run / item.piers));
      for (let i = 0; i <= count; i += 1) {
        const t = (i / count) * run;
        const px = along ? x + t : x + width / 2;
        const pz = along ? z + depth / 2 : z + t;
        const thick = (along ? depth : width) + 0.12;
        sink.box(
          finish,
          px,
          lift + (height + 0.18) / 2,
          pz,
          along ? 0.42 : thick,
          height + 0.18,
          along ? thick : 0.42,
        );
        if (tier === 'near')
          sink.box(
            'metal-black',
            px,
            lift + height + 0.2,
            pz,
            along ? 0.48 : thick + 0.06,
            0.04,
            along ? thick + 0.06 : 0.48,
          );
      }
      /* A white plinth under the green panels. */
      const pad = 0.03;
      if (tier === 'near') {
        sink.span(
          finish,
          x - (along ? 0 : pad),
          x + width + (along ? 0 : pad),
          lift,
          lift + 0.3,
          z - (along ? pad : 0),
          z + depth + (along ? pad : 0),
        );
      }
    }
  }
  for (const tree of lot.trees) {
    const h = tree.height;
    const crown = h * 0.2;
    sink.cylinder('bark', tree.x, h * 0.3, tree.z, 0.07 + h * 0.008, h * 0.6);
    records.planting.push({
      x0: tree.x - 0.6,
      x1: tree.x + 0.6,
      z0: tree.z - 0.6,
      z1: tree.z + 0.6,
      y: 0,
      kind: 'tree',
    });
    records.solid.push({ x0: tree.x - 0.2, x1: tree.x + 0.2, z0: tree.z - 0.2, z1: tree.z + 0.2 });
    const cy = h - crown * 1.1;
    if (tier === 'near') {
      /* A loose crown of clumps, light and dark, so it reads as leaves and not a ball. */
      sink.blob('foliage-dark', tree.x, cy, tree.z, crown * 0.8, crown * 0.9, crown * 0.8);
      for (let i = 0; i < CLUMPS; i += 1) {
        const angle = (i / CLUMPS) * Math.PI * 2 + hash(tree.x, tree.z, i) * 0.9;
        const lift = (hash(tree.z, tree.x, i + 7) - 0.4) * 1.3;
        const reach = crown * (0.6 + hash(tree.x, i, tree.z) * 0.3);
        const size = crown * (0.42 + hash(i, tree.z, tree.x) * 0.22);
        sink.blob(
          i % 3 === 0 ? 'foliage-dark' : 'foliage',
          tree.x + Math.cos(angle) * reach,
          cy + lift * crown * 0.7,
          tree.z + Math.sin(angle) * reach,
          size,
          size * 0.85,
          size,
        );
      }
      sink.blob(
        'foliage',
        tree.x + crown * 0.1,
        cy + crown * 0.75,
        tree.z - crown * 0.1,
        crown * 0.5,
        crown * 0.42,
        crown * 0.5,
      );
      /* A young street tree is staked. */
      sink.cylinder('timber-ash', tree.x - 0.28, 0.8, tree.z, 0.03, 1.6);
      sink.cylinder('timber-ash', tree.x + 0.28, 0.8, tree.z, 0.03, 1.6);
      sink.box('timber-ash', tree.x, 1.35, tree.z, 0.6, 0.04, 0.04);
    } else {
      sink.blob('foliage', tree.x, cy, tree.z, crown * 1.3, crown * 1.4, crown * 1.3);
    }
  }
  if (tier !== 'near') return;
  for (const light of lot.lights) {
    sink.cylinder('metal-black', light.x, 0.38, light.z, 0.08, 0.76);
    sink.cylinder('lamp', light.x, 0.8, light.z, 0.065, 0.08);
    sink.cylinder('metal-black', light.x, 0.86, light.z, 0.09, 0.04);
  }
}
