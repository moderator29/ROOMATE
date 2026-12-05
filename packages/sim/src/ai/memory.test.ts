import { describe, expect, it } from 'vitest';
import { AI } from '@roomate/content';
import {
  addGrievance,
  adjustRelationship,
  grievanceCount,
  hasGrievance,
  relationshipWith,
} from './memory.js';
import type { Grievance } from './types.js';

const dishes = (day: number, objectId = 'sink'): Grievance => ({
  aboutId: 'local',
  kind: 'left-dishes',
  objectId,
  day,
});

describe('grievances', () => {
  it('forgets anything older than the decay window', () => {
    const held = [dishes(1), dishes(2)];
    expect(grievanceCount(held, 'local', 2)).toBe(2);
    expect(grievanceCount(held, 'local', 1 + AI.grievanceDecayDays)).toBe(1);
    expect(grievanceCount(held, 'local', 2 + AI.grievanceDecayDays)).toBe(0);
  });

  it('never holds more than the cap about one person', () => {
    let held: readonly Grievance[] = [];
    for (let i = 0; i < AI.grievancesPerPerson + 4; i += 1) held = addGrievance(held, dishes(1));
    expect(held.length).toBe(AI.grievancesPerPerson);
  });

  it('knows whether it is already annoyed about this', () => {
    const held = addGrievance([], dishes(3));
    expect(hasGrievance(held, 'local', 'sink', 3)).toBe(true);
    expect(hasGrievance(held, 'local', 'bin-bag', 3)).toBe(false);
    expect(hasGrievance(held, 'boss', 'sink', 3)).toBe(false);
  });
});

describe('relationships', () => {
  it('starts neutral and clamps at the ends', () => {
    expect(relationshipWith([], 'local').warmth).toBe(0);
    const warm = adjustRelationship([], 'local', { warmth: 400 });
    expect(relationshipWith(warm, 'local').warmth).toBe(100);
    const cold = adjustRelationship(warm, 'local', { warmth: -400, trust: -5 });
    expect(relationshipWith(cold, 'local').warmth).toBe(-100);
    expect(relationshipWith(cold, 'local').trust).toBe(-5);
  });
});
