/** The kitchen rule (`docs/design/LOFT-3B-PLAN.md`), held: seen, reached, and a stool's way clear. */

import { describe, expect, it } from 'vitest';
import { LOFT_3B, LOFT_CUT } from './loft-3b.js';
import { LOFT_KITCHEN, STOOL_BAY } from './loftKitchen.js';

const by = (id: string) => {
  const found = LOFT_KITCHEN.find((o) => o.id === `loft-${id}`);
  if (found === undefined) throw new Error(`no ${id} in the kitchen`);
  return found;
};
/** An object's box on the floor, turned with it. */
const box = (o: (typeof LOFT_KITCHEN)[number]) => {
  const turn = (o.rotation * Math.PI) / 180;
  const w = Math.abs(o.width * Math.cos(turn)) + Math.abs(o.depth * Math.sin(turn));
  const d = Math.abs(o.width * Math.sin(turn)) + Math.abs(o.depth * Math.cos(turn));
  return { x: [o.x - w / 2, o.x + w / 2], z: [o.z - d / 2, o.z + d / 2] } as const;
};

describe('the loft’s kitchen', () => {
  const cooker = by('cooker');
  const stands = cooker.interactAt ?? { x: 0, z: 0 };

  it('shows the cooker from the resting camera with nothing counter-high in the way', () => {
    /* Where the lens rests for him at the cooker, held either way (`CAMERA_INDOOR`). */
    for (const out of [3.17, 4.17]) {
      const lens = { x: stands.x + out, z: stands.z + out };
      for (const o of LOFT_KITCHEN) {
        if ((o.elevation ?? 0) > 1.4 || (o.elevation ?? 0) + o.height <= 0.3) continue;
        const { x, z } = box(o);
        for (let t = 0.12; t <= 1; t += 0.01) {
          const px = cooker.x + (lens.x - cooker.x) * t;
          const pz = cooker.z + (lens.z - cooker.z) * t;
          const inside = px > x[0] && px < x[1] && pz > z[0] && pz < z[1];
          expect(inside, `${o.id} stands before the cooker`).toBe(false);
        }
      }
    }
  });

  it('has every top at the raccoon’s height, and stools that put his elbows on it', () => {
    for (const o of LOFT_KITCHEN) {
      if (['counter', 'sink', 'cooker'].includes(o.kind))
        expect(o.height, o.id).toBe(LOFT_CUT.worktop);
      if (o.kind === 'bar-stool') expect(o.height, o.id).toBe(LOFT_CUT.islandStool);
    }
  });

  it('keeps what a paw must touch within 0.08 m of the front edge', () => {
    const front = box(cooker).z[1];
    for (const id of ['kettle', 'coffee', 'dish-rack', 'dirty-stack']) {
      expect(front - box(by(id)).z[1], id).toBeLessThanOrEqual(0.08 + 1e-9);
      expect(front - box(by(id)).z[1], id).toBeGreaterThan(0);
    }
  });

  it('has a bay for the step stool, and floor to pull it out onto at the cooker and the sink', () => {
    const bay = by('stool-bay');
    expect(bay.x).toBe(STOOL_BAY.x);
    const front = box(bay).z[1];
    for (const place of [bay, cooker, by('sink')]) {
      const [left, right] = box(place).x;
      const inTheWay = LOFT_KITCHEN.filter((o) => {
        if ((o.elevation ?? 0) > 0.05 || o.height < 0.06 || o.id.includes('flour')) return false;
        const { x, z } = box(o);
        return x[1] > left && x[0] < right && z[1] > front + 0.01 && z[0] < front + 0.8;
      });
      expect(
        inTheWay.map((o) => o.id),
        place.id,
      ).toEqual([]);
    }
  });

  it('leaves two bodies’ width between the run and the island', () => {
    expect(box(by('island')).z[0] - box(cooker).z[1]).toBeGreaterThanOrEqual(1.2);
  });

  it('stands everything inside its own room', () => {
    const room = LOFT_3B.rooms.find((r) => r.id === 'loft-kitchen');
    if (room === undefined) throw new Error('no kitchen');
    for (const o of LOFT_KITCHEN) {
      const { x, z } = box(o);
      expect(x[0], o.id).toBeGreaterThanOrEqual(room.x[0]);
      expect(x[1], o.id).toBeLessThanOrEqual(room.x[1]);
      expect(z[0], o.id).toBeGreaterThanOrEqual(room.z[0]);
      expect(z[1], o.id).toBeLessThanOrEqual(room.z[1]);
    }
  });
});
