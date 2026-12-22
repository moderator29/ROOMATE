import { describe, expect, it } from 'vitest';
import { SCENE_BUDGETS } from '../../packages/content/src/perf/budgets.ts';
import { overBudget } from './frameCheck.ts';

const indoors = SCENE_BUDGETS.mid.interior;
const frame = (calls: number, triangles: number, steady = true) => ({
  tier: 'mid' as const,
  steady,
  callSpread: { low: 0, middle: calls, high: calls * 9 },
  triangleSpread: { low: 0, middle: triangles, high: triangles * 9 },
});

describe('overBudget', () => {
  it('passes a place at its budget, whatever its worst frame did', () => {
    expect(overBudget(frame(indoors.drawCalls, indoors.triangles), 'interior')).toEqual([]);
  });

  it('names each number that is over, and by how much', () => {
    const over = overBudget(frame(indoors.drawCalls + 5, indoors.triangles + 7), 'interior');
    expect(over).toHaveLength(2);
    expect(over[0]).toContain('draw calls, 5 over');
    expect(over[1]).toContain('triangles, 7 over');
  });

  it('will not pass a place that was still arriving', () => {
    expect(overBudget(frame(1, 1, false), 'outdoor')).toHaveLength(1);
  });
});
