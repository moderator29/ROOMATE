import { describe, expect, it } from 'vitest';
import { MEND_ROUNDS, THE_MEND } from '@roomate/content';
import { roundsLength, roundsPlan, roundsPose } from './rounds.ts';

describe('rounds', () => {
  const plan = roundsPlan(MEND_ROUNDS.lobby);

  it('starts standing at the first stop, busy, facing the way the stop says', () => {
    const pose = roundsPose(plan, MEND_ROUNDS.lobby.pace, 0);
    const first = MEND_ROUNDS.lobby.stops[0];
    expect(pose.x).toBeCloseTo(first.x, 6);
    expect(pose.z).toBeCloseTo(first.z, 6);
    expect(pose.speed).toBe(0);
    expect(pose.busy).toBe(true);
    expect(pose.facing).toBeCloseTo((first.facing * Math.PI) / 180, 6);
  });

  it('walks at its pace between stops and wraps round to the start', () => {
    const pause = MEND_ROUNDS.lobby.stops[0].pause;
    const walking = roundsPose(plan, MEND_ROUNDS.lobby.pace, pause + 0.5);
    expect(walking.speed).toBe(MEND_ROUNDS.lobby.pace);
    const total = roundsLength(plan);
    const again = roundsPose(plan, MEND_ROUNDS.lobby.pace, total + 0.25);
    const once = roundsPose(plan, MEND_ROUNDS.lobby.pace, 0.25);
    expect(again).toEqual(once);
  });

  it('never steps outside the building, on any round', () => {
    for (const def of Object.values(MEND_ROUNDS)) {
      const roundPlan = roundsPlan(def);
      const total = roundsLength(roundPlan);
      for (let t = 0; t < total; t += 0.5) {
        const pose = roundsPose(roundPlan, def.pace, t);
        expect(pose.x).toBeGreaterThan(0.3);
        expect(pose.x).toBeLessThan(THE_MEND.width - 0.3);
        expect(pose.z).toBeGreaterThan(0.3);
        expect(pose.z).toBeLessThan(THE_MEND.depth - 0.3);
      }
    }
  });

  it('never walks through anything solid', () => {
    const solids = THE_MEND.objects.filter((o) => o.solid && o.kind !== 'staff');
    for (const def of Object.values(MEND_ROUNDS)) {
      const roundPlan = roundsPlan(def);
      const total = roundsLength(roundPlan);
      for (let t = 0; t < total; t += 0.25) {
        const pose = roundsPose(roundPlan, def.pace, t);
        for (const o of solids) {
          const turned = Math.abs(Math.sin((o.rotation * Math.PI) / 180)) > 0.5;
          const halfX = (turned ? o.depth : o.width) / 2 + 0.15;
          const halfZ = (turned ? o.width : o.depth) / 2 + 0.15;
          const inside = Math.abs(pose.x - o.x) < halfX && Math.abs(pose.z - o.z) < halfZ;
          expect(inside, `${def.id} at ${t}s inside ${o.id}`).toBe(false);
        }
      }
    }
  });
});
