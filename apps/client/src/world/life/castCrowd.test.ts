import { describe, expect, it } from 'vitest';
import { AFTER_DOOR } from '@roomate/content';
import type { CrowdPerson } from '@roomate/sim';
import { placePeople } from '../districts/people.ts';
import { drawnAs, firstFew, type Casting, type Drawn } from './castCrowd.ts';

const people: readonly CrowdPerson[] = placePeople(
  'a-test',
  Array.from({ length: 20 }, (_, i) => ({
    x: 0,
    z: 60 - i * 3,
    facing: 0,
    activity: 'standing' as const,
  })),
);
const casting: Casting = { people, roles: new Map(), cast: undefined, playerModel: 'boss' };
const him = { x: 0, z: 0 };

describe('the first few of a crowd', () => {
  it('are the nearest to him, by their models', () => {
    const { models, drawn } = firstFew(casting, him, () => true);
    const nearest = [...people].sort((a, b) => a.z - b.z).slice(0, AFTER_DOOR.nearestFirst);
    expect(models).toEqual([...new Set(nearest.map(({ id }) => drawn.get(id)?.model))]);
    expect(models.length).toBeLessThanOrEqual(AFTER_DOOR.nearestFirst);
  });

  it('are those in his picture before anybody nearer behind him', () => {
    const { models, drawn } = firstFew(casting, him, ({ z }) => z >= 40);
    const far = people.filter(({ z }) => z >= 40).slice(-AFTER_DOOR.nearestFirst);
    expect(new Set(models)).toEqual(new Set(far.map(({ id }) => drawn.get(id)?.model)));
  });

  it('are the raccoons they would have been had all come at once', () => {
    const { drawn } = firstFew(casting, him, () => true);
    const together = new Map<string, Drawn>();
    for (const person of people) drawnAs(person, casting, together);
    for (const { id } of people) expect(drawn.get(id)?.model).toBe(together.get(id)?.model);
    expect([...drawn.values()].map(({ model }) => model)).not.toContain('boss');
  });
});
