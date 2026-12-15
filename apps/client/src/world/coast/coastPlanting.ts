/**
 * The tram town's planting (refs 02 and 16): a deep band of shrubs along the
 * landward fence, broadleaf trees in front of the blocks and in the gaps
 * between them, clipped hedges round the front gardens, and a few trees on
 * the promenade side of the junction. Fixed by `noise.ts`, so every visit is
 * the same street.
 */

import { COAST_BEACH, COAST_LAYOUT, COAST_TOWN_BLOCKS, type SpeciesId } from '@roomate/content';
import type { PlantRecord } from '@roomate/world';
import { hash2 } from '../districts/noise.ts';
import { sandY } from './beach/beachLayout.ts';

const L = COAST_LAYOUT;
const B = COAST_TOWN_BLOCKS;
const C = L.crossing;

function clearOfRoads(x: number, z: number): boolean {
  if (Math.abs(x - C.centreX) < C.roadWidth / 2 + 2.5) return false;
  /* The vending machines and the ramp at the foot of the halt. */
  if (x > L.platform.toX && x < L.platform.toX + 12 && z < 11) return false;
  return true;
}

function plant(
  out: PlantRecord[],
  species: SpeciesId,
  x: number,
  z: number,
  height: number,
  spread: number,
  y = 0,
): void {
  const i = out.length;
  out.push({
    id: `coast-${species}-${i}`,
    species,
    x,
    z,
    y,
    rotationY: hash2(i, 0.3) * Math.PI * 2,
    height,
    spread,
    lean: hash2(i, 0.9) * 0.05,
    leanToward: hash2(i, 1.7) * Math.PI * 2,
    tint: hash2(i, 2.9) * 2 - 1,
  });
}

export function coastPlanting(): PlantRecord[] {
  const out: PlantRecord[] = [];
  /* Shrubs along the landward fence, thick, as in the founder's frames. */
  for (let x = L.trackFrom + 4; x < L.trackTo - 4; x += 1.9) {
    if (x > L.platform.fromX - 3 && x < L.platform.toX + 3) continue;
    const z = 3.4 + hash2(x, 4.1) * 1.4;
    if (!clearOfRoads(x, z)) continue;
    const r = hash2(x, 5.3);
    const species: SpeciesId = r < 0.45 ? 'round-box' : r < 0.75 ? 'hydrangea' : 'laurel-hedge';
    plant(out, species, x, z, 0.9 + r * 0.9, 1.4 + r * 0.9);
  }
  /* Trees on the verge between the line and the blocks, and behind the halt. */
  for (let x = L.trackFrom + 10; x < L.trackTo - 10; x += 9 + hash2(x, 6) * 7) {
    const z = 8.2 + hash2(x, 6.6) * 3.6;
    if (!clearOfRoads(x, z)) continue;
    const r = hash2(x, 7.2);
    const species: SpeciesId = r < 0.5 ? 'street-plane' : r < 0.85 ? 'field-maple' : 'young-birch';
    plant(out, species, x, z, 6 + r * 3.5, 4.2 + r * 2);
  }
  /* Front-garden hedges at the foot of the first row. */
  for (let x = L.trackFrom + 26; x < L.trackTo - 26; x += 7) {
    const z = B.frontZ - 2.6;
    if (!clearOfRoads(x, z)) continue;
    out.push({
      id: `coast-hedge-${out.length}`,
      species: 'box-hedge',
      x,
      z,
      y: 0,
      rotationY: 0,
      height: 1.1,
      spread: 0.8,
      length: 6.2,
      lean: 0,
      leanToward: 0,
      tint: hash2(x, 8.8) * 2 - 1,
    });
  }
  /* Trees in the lane between the rows. */
  for (let x = L.trackFrom + 18; x < L.trackTo - 18; x += 14) {
    const z = B.frontZ + B.depth + 6 + hash2(x, 9.4) * 5;
    if (!clearOfRoads(x, z)) continue;
    plant(out, hash2(x, 9.9) > 0.5 ? 'field-maple' : 'street-plane', x, z, 7 + hash2(x, 1) * 3, 5);
  }
  /* The fields behind the town, split by hedgerows with trees along them,
     so the land reads as farmed up to the foot of the hills. */
  const fieldsFrom = B.backRowZ + B.depth + 8;
  for (let x = L.trackFrom + 30; x < L.trackTo - 20; x += 48 + hash2(x, 2.2) * 24) {
    if (!clearOfRoads(x, fieldsFrom)) continue;
    out.push({
      id: `coast-hedgerow-${out.length}`,
      species: 'laurel-hedge',
      x,
      z: fieldsFrom + 30,
      y: 0,
      rotationY: Math.PI / 2,
      height: 1.6,
      spread: 1.4,
      length: 60,
      lean: 0,
      leanToward: 0,
      tint: hash2(x, 3.1) * 2 - 1,
    });
    for (let z = fieldsFrom + 4; z < fieldsFrom + 60; z += 11 + hash2(x, z) * 8) {
      const r = hash2(x + z, 4.8);
      const species: SpeciesId = r < 0.5 ? 'field-maple' : r < 0.8 ? 'street-plane' : 'young-birch';
      plant(out, species, x + (r - 0.5) * 3, z, 8 + r * 5, 6 + r * 3);
    }
  }
  /* Palms along the promenade over the beach, clear of the steps, and
     tufts of dune grass at the foot of the wall. */
  const promenadeZ = L.seawall.topZ - 0.6;
  const foot = sandY(0, L.seawall.edgeZ - 0.9);
  for (let x = COAST_BEACH.busy.fromX - 9; x <= COAST_BEACH.busy.toX + 30; x += 13) {
    if (COAST_BEACH.stepsX.some((s) => Math.abs(x - s) < 3.5)) continue;
    if (!clearOfRoads(x, promenadeZ)) continue;
    const r = hash2(x, 12.7);
    plant(out, 'date-palm', x, promenadeZ, 7.5 + r * 2.5, 4 + r, 0.15);
  }
  for (let x = COAST_BEACH.busy.fromX; x < COAST_BEACH.busy.toX; x += 5 + hash2(x, 13.3) * 6) {
    if (COAST_BEACH.stepsX.some((s) => Math.abs(x - s) < 2)) continue;
    if (Math.abs(x - COAST_BEACH.bar.x) < COAST_BEACH.bar.width / 2 + 1) continue;
    plant(out, 'fountain-grass', x, L.seawall.edgeZ - 0.9 - hash2(x, 14.1) * 0.6, 0.7, 0.9, foot);
  }
  return out;
}
