/**
 * The beanbag: one soft bag, sat into at the front and heaped up behind.
 *
 * It is sat on as low as every other seat, which on a bag this wide left a
 * flat round of dough. What makes it a beanbag is where the beans went: out
 * from under him and up his back. So it is one skin, slumped flat on the
 * floor, dished where he sits and full behind, with its panels' seams in it.
 */

import { BufferAttribute, SphereGeometry, type BufferGeometry } from 'three';
import { PALETTE, type InteriorObjectDef } from '@roomate/content';
import type { Part } from '../shapes.tsx';
import { made } from './plumbing.ts';

const AROUND = 36;
const DOWN = 18;
/** Panels sewn round it, a seam between each two. */
const PANELS = 6;
/** Of the piece's height, where the dish is sat on (`KIND_POINTS`). */
const DISH_SHARE = 0.84;
/** How far the back of it stands over the dish, as a share of its width. */
const HEAP_SHARE = 0.34;
/** Its front is pulled in to this share of the back's reach, so his knees come over it from the middle. */
const FRONT_SHARE = 0.6;
/** How far it swells up either side of him, metres. */
const SWELL_M = 0.03;
/** How high its widest part is, as a share of the dish's height. */
const WAIST_SHARE = 0.42;

const eased = (t: number): number => {
  const k = Math.min(1, Math.max(0, t));
  return k * k * (3 - 2 * k);
};

function bag(width: number, depth: number, height: number): BufferGeometry {
  const dish = height * DISH_SHARE;
  const waist = dish * WAIST_SHARE;
  const built = new SphereGeometry(1, AROUND, DOWN);
  const position = built.getAttribute('position');
  const uv = built.getAttribute('uv');
  const colour = new Float32Array(position.count * 3);
  for (let i = 0; i < position.count; i += 1) {
    const [x, y, z] = [position.getX(i), position.getY(i), position.getZ(i)];
    const ring = Math.floor(i / (AROUND + 1));
    const seam = (i % (AROUND + 1)) % (AROUND / PANELS) === 0 && ring > 0 ? 1 : 0;
    /* The heap: across the back, falling away to each side. */
    const heap = eased((-z - 0.1) / 0.54) * eased((1.05 - Math.abs(x)) / 0.7);
    const beside = eased((Math.abs(x) - 0.35) / 0.3) * eased((0.6 - z) / 0.5);
    const top = dish + width * HEAP_SHARE * heap + SWELL_M * beside * (1 - heap);
    /* Full behind, and sloping away on each side of him, where his tail lies. */
    const full = Math.max(0, y) ** (1.3 - 0.8 * heap);
    const up = y <= 0 ? waist * (1 + y) : waist + full * (top - waist);
    const out = 1 - seam * 0.018;
    const ahead = (z * depth * (z > 0 ? FRONT_SHARE : 1)) / 2;
    position.setXYZ(i, (x * out * width) / 2, up, ahead * out);
    uv.setXY(i, (x * width) / 2, up + ahead);
    /* Darker under its waist, in the crease the dish makes, and down each seam. */
    const under = y < 0 ? 0.4 * -y : 0;
    const crease = 0.16 * heap * (1 - heap) * 4;
    const lit = (1 - under) * (1 - crease) * (1 - seam * 0.14);
    colour.set([lit, lit, lit], i * 3);
  }
  built.setAttribute('color', new BufferAttribute(colour, 3));
  built.computeVertexNormals();
  return built;
}

export function beanbag({ width, depth, height }: InteriorObjectDef): Part[] {
  return [made(PALETTE.accent, bag(width, depth, height))];
}
