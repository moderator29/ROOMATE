import { describe, expect, it } from 'vitest';
import { AIRPORT_CROWD, type QueueDef } from '@roomate/content';
import { leavePath, queueCycle, queuePose } from './queue.ts';
import { insideObject } from './crowdPlan.ts';

const QUEUES: readonly QueueDef[] = AIRPORT_CROWD.queues ?? [];

describe('a queue that keeps moving', () => {
  it('the airport has a check-in queue', () => {
    expect(QUEUES.length).toBeGreaterThan(0);
  });

  for (const q of QUEUES) {
    it(`${q.id}: one customer at the counter at a time, being served`, () => {
      for (let t = 0; t < queueCycle(q) * 3; t += 0.5) {
        const busy = q.people.filter((_, i) => queuePose(q, i, t).busy);
        expect(busy.length).toBeLessThanOrEqual(1);
      }
      expect(q.people.filter((_, i) => queuePose(q, i, 0).busy)).toHaveLength(1);
    });

    it(`${q.id}: nobody ever walks into anybody else`, () => {
      for (let t = 0; t < queueCycle(q) * 2; t += 0.1) {
        const at = q.people.map((_, i) => queuePose(q, i, t));
        for (let a = 0; a < at.length; a++) {
          for (let b = a + 1; b < at.length; b++) {
            const pa = at[a];
            const pb = at[b];
            if (pa === undefined || pb === undefined) continue;
            expect(
              Math.hypot(pa.x - pb.x, pa.z - pb.z),
              `t=${t.toFixed(1)} ${a}/${b}`,
            ).toBeGreaterThan(0.45);
          }
        }
      }
    });

    it(`${q.id}: the walk off and round stays out of the furniture`, () => {
      const path = leavePath(q);
      for (let i = 1; i < path.length; i++) {
        const a = path[i - 1];
        const b = path[i];
        if (a === undefined || b === undefined) continue;
        for (let k = 0; k <= 20; k++) {
          const x = a.x + ((b.x - a.x) * k) / 20;
          const z = a.z + ((b.z - a.z) * k) / 20;
          for (const o of AIRPORT_CROWD.interior.objects) {
            if (o.solid) expect(insideObject(o, x, z, 0.15), `${o.id} at ${x},${z}`).toBe(false);
          }
        }
      }
    });

    it(`${q.id}: after a full cycle everybody has moved up one place`, () => {
      const cycle = queueCycle(q);
      for (let i = 1; i < q.people.length; i++) {
        const later = queuePose(q, i, cycle);
        const was = queuePose(q, i - 1, 0);
        expect(later.x).toBeCloseTo(was.x, 5);
        expect(later.z).toBeCloseTo(was.z, 5);
      }
    });
  }
});
