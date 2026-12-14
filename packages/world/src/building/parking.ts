/**
 * A multi-level car park's insides: decks cut for their ramps, the ramps
 * themselves with their side walls, a grid of columns, marked bays with
 * wheel stops, and strip lights under every deck.
 *
 * The decks are open to the street through `opening` bays, so all of this
 * is seen from the pavement, and every bay is a parking slot Lane 12 can put
 * a car in.
 */

import {
  PARKING_BAY,
  STOREY_HEIGHT,
  storeysHeight,
  type BuildingDesign,
  type KitTier,
  type RampDef,
  type VolumeDef,
} from '@roomate/content';
import { type PartSink } from './sink.js';
import type { LocalRecords, LocalRect } from './records.js';

const DECK = 0.25;

/** A rectangle with holes cut out, as the rectangles that remain. */
export function subtract(rect: LocalRect, holes: readonly LocalRect[]): LocalRect[] {
  let pieces: LocalRect[] = [rect];
  for (const hole of holes) {
    const next: LocalRect[] = [];
    for (const p of pieces) {
      const ix0 = Math.max(p.x0, hole.x0);
      const ix1 = Math.min(p.x1, hole.x1);
      const iz0 = Math.max(p.z0, hole.z0);
      const iz1 = Math.min(p.z1, hole.z1);
      if (ix0 >= ix1 || iz0 >= iz1) {
        next.push(p);
        continue;
      }
      if (p.z0 < iz0) next.push({ x0: p.x0, x1: p.x1, z0: p.z0, z1: iz0 });
      if (iz1 < p.z1) next.push({ x0: p.x0, x1: p.x1, z0: iz1, z1: p.z1 });
      if (p.x0 < ix0) next.push({ x0: p.x0, x1: ix0, z0: iz0, z1: iz1 });
      if (ix1 < p.x1) next.push({ x0: ix1, x1: p.x1, z0: iz0, z1: iz1 });
    }
    pieces = next;
  }
  return pieces;
}

function rampRect(ramp: RampDef): LocalRect {
  const alongZ = ramp.climbs === '+z' || ramp.climbs === '-z';
  return alongZ
    ? { x0: ramp.x, x1: ramp.x + ramp.width, z0: ramp.z, z1: ramp.z + ramp.length }
    : { x0: ramp.x, x1: ramp.x + ramp.length, z0: ramp.z, z1: ramp.z + ramp.width };
}

/** Height of the floor of a level: 0 is the ground deck. */
function levelY(volume: VolumeDef, level: number): number {
  return volume.base + storeysHeight(volume.storeys.slice(0, level));
}

function emitRamp(sink: PartSink, volume: VolumeDef, ramp: RampDef, tier: KitTier): void {
  const rect = rampRect(ramp);
  const low = levelY(volume, ramp.fromLevel);
  const rise = STOREY_HEIGHT.parking;
  const run = ramp.length;
  const slope = Math.atan2(rise, run);
  const turn = { '+z': 0, '-z': Math.PI, '+x': Math.PI / 2, '-x': -Math.PI / 2 }[ramp.climbs];
  const cx = (rect.x0 + rect.x1) / 2;
  const cz = (rect.z0 + rect.z1) / 2;
  const cy = low + rise / 2;
  const length = Math.hypot(rise, run);
  /* Tilted about its own X so its far end climbs: the slab, then its two side walls. */
  sink.box('concrete-pale', cx, cy - DECK / 2, cz, ramp.width, DECK, length, turn, -slope);
  const across = { x: Math.cos(turn), z: -Math.sin(turn) };
  for (const side of [-1, 1]) {
    const o = side * (ramp.width / 2 - 0.1);
    sink.box(
      'concrete-grey',
      cx + across.x * o,
      cy + 0.45,
      cz + across.z * o,
      0.2,
      0.9,
      length,
      turn,
      -slope,
    );
  }
  if (tier === 'near') {
    sink.box('paint-yellow', cx, cy + 0.006, cz, 0.12, 0.012, length * 0.96, turn, -slope);
  }
}

export function emitParking(
  sink: PartSink,
  records: LocalRecords,
  design: BuildingDesign,
  tier: KitTier,
): void {
  const volume = design.volumes.find((v) => v.storeys.includes('parking'));
  if (volume === undefined || tier === 'far') return;
  const ramps = design.ramps ?? [];
  const levels = volume.storeys.length;
  const outer: LocalRect = {
    x0: volume.x + 0.3,
    x1: volume.x + volume.width - 0.3,
    z0: volume.z + 0.3,
    z1: volume.z + volume.depth - 0.3,
  };
  /* Every deck from the first floor to the roof, with its ramp openings cut out. */
  for (let level = 1; level <= levels; level += 1) {
    const y = levelY(volume, level);
    const holes = ramps.filter((ramp) => ramp.fromLevel + 1 === level).map(rampRect);
    for (const piece of subtract(outer, holes)) {
      sink.span('concrete-pale', piece.x0, piece.x1, y - DECK, y, piece.z0, piece.z1);
    }
    if (tier !== 'near' || level === levels) continue;
    /* Strip lights under the deck above. */
    for (let lx = outer.x0 + 3.75; lx < outer.x1 - 1; lx += 7.5) {
      for (let lz = outer.z0 + 4; lz < outer.z1 - 1; lz += 8) {
        sink.box('lamp', lx, y - DECK - 0.04, lz, 1.2, 0.05, 0.12);
      }
    }
  }
  sink.span('concrete-grey', outer.x0, outer.x1, 0, 0.04, outer.z0, outer.z1);

  for (const ramp of ramps) {
    emitRamp(sink, volume, ramp, tier);
    records.solid.push(rampRect(ramp));
  }

  for (const grid of design.columns ?? []) {
    for (let i = 0; i < grid.countX; i += 1) {
      for (let j = 0; j < grid.countZ; j += 1) {
        const x = grid.x + i * grid.spacingX;
        const z = grid.z + j * grid.spacingZ;
        sink.span(
          'concrete-grey',
          x - grid.size / 2,
          x + grid.size / 2,
          0,
          levelY(volume, levels) - DECK,
          z - grid.size / 2,
          z + grid.size / 2,
        );
        records.solid.push({
          x0: x - grid.size / 2,
          x1: x + grid.size / 2,
          z0: z - grid.size / 2,
          z1: z + grid.size / 2,
        });
      }
    }
  }

  const { width: bw, depth: bd, line } = PARKING_BAY;
  for (const run of design.bayRuns ?? []) {
    const y = levelY(volume, run.level) + (run.level === 0 ? 0.04 : 0);
    const nose = run.nose === '+z' ? 0 : Math.PI;
    for (let i = 0; i <= run.count; i += 1) {
      if (tier === 'near' || i % 2 === 0) {
        sink.span(
          'paint-white',
          run.x + i * bw - line / 2,
          run.x + i * bw + line / 2,
          y,
          y + 0.012,
          run.z,
          run.z + bd,
        );
      }
    }
    for (let i = 0; i < run.count; i += 1) {
      const cx = run.x + (i + 0.5) * bw;
      const cz = run.z + bd / 2;
      records.parking.push({
        id: `bay-${run.level}-${run.x.toFixed(1)}-${run.z.toFixed(1)}-${i}`,
        x: cx,
        y,
        z: cz,
        rotationY: nose,
        width: bw,
        depth: bd,
        kind: 'bay',
      });
      if (tier !== 'near') continue;
      const stopZ =
        run.nose === '+z' ? run.z + bd - PARKING_BAY.wheelStop : run.z + PARKING_BAY.wheelStop;
      sink.box('concrete-grey', cx, y + 0.06, stopZ, 1.6, 0.12, 0.16);
    }
  }
}
