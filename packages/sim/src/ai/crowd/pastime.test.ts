import { describe, expect, it } from 'vitest';
import { pastimeOf } from './pastime.js';
import type { CrowdPerson } from './crowd.js';

type Shape = Pick<CrowdPerson, 'id' | 'activity' | 'reason' | 'workwear' | 'speed' | 'talk'>;

function people(make: (id: string) => Shape): Shape[] {
  return Array.from({ length: 300 }, (_, i) => make(`citizen-${String(i)}`));
}

function kinds(list: readonly Shape[]): Map<string, number> {
  const out = new Map<string, number>();
  for (const person of list) {
    const kind = pastimeOf(person) ?? 'none';
    out.set(kind, (out.get(kind) ?? 0) + 1);
  }
  return out;
}

const base = { reason: null, workwear: null, speed: 0 } as const;

describe('background people are never idle statues', () => {
  it('gives most people standing about something to do', () => {
    const waiting = kinds(
      people((id) => ({ ...base, id, activity: 'standing', reason: 'waiting' })),
    );
    expect(waiting.get('phone') ?? 0).toBeGreaterThan(100);
    expect(waiting.get('coffee') ?? 0).toBeGreaterThan(40);
    expect(waiting.get('none') ?? 0).toBeLessThan(120);
  });

  it('puts shopping in some hands on the move, and never a broom', () => {
    const walking = kinds(people((id) => ({ ...base, id, activity: 'walking', speed: 1.2 })));
    expect(walking.get('shopping') ?? 0).toBeGreaterThan(50);
    expect(walking.has('sweeping')).toBe(false);
  });

  it('has keepers sweep their step', () => {
    const keepers = kinds(
      people((id) => ({ ...base, id, activity: 'standing', workwear: 'apron' })),
    );
    expect(keepers.get('sweeping') ?? 0).toBeGreaterThan(100);
  });

  it('leaves the hands free for talking, queuing and crossing', () => {
    const talk = { id: 'a+b', members: ['a', 'b'] };
    expect(pastimeOf({ ...base, id: 'a', activity: 'talking', talk })).toBeNull();
    expect(pastimeOf({ ...base, id: 'a', activity: 'queuing' })).toBeNull();
    expect(pastimeOf({ ...base, id: 'a', activity: 'standing', reason: 'crossing' })).toBeNull();
  });

  it('is the same thing for the same person every time', () => {
    const one: Shape = { ...base, id: 'citizen-42', activity: 'standing', reason: 'waiting' };
    expect(pastimeOf(one)).toBe(pastimeOf({ ...one }));
  });
});
