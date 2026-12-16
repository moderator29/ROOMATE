import { describe, expect, it } from 'vitest';
import { CROWD_FACES, EXPRESSIONS } from '@roomate/content';
import { crowdFace, crowdFaceCue, crowdTalk, type CrowdFaceInput } from './crowdFace.ts';

const base: CrowdFaceInput = { id: 'p-1', activity: 'walking', talk: null, pastime: null };

describe('crowd faces', () => {
  it('leaves a walker with nothing on to their own idle face', () => {
    expect(crowdFaceCue(base)).toBeNull();
    expect(crowdFace(base, 10)).toBeNull();
  });

  it('puts a laugh in a conversation before anything else', () => {
    const laughing = { ...base, activity: 'sitting', talk: 'laugh', pastime: 'coffee' } as const;
    expect(crowdFaceCue(laughing)).toBe('laugh');
    expect(CROWD_FACES.byCue.laugh).toContain(crowdFace(laughing, 0));
  });

  it('reads diners, queues and phones', () => {
    expect(crowdFaceCue({ ...base, activity: 'sitting' })).toBe('sitting');
    expect(crowdFaceCue({ ...base, activity: 'queuing' })).toBe('queuing');
    expect(crowdFaceCue({ ...base, pastime: 'phone' })).toBe('phone');
    expect(crowdFaceCue({ ...base, activity: 'talking' })).toBe('listen');
    expect(crowdFaceCue({ ...base, pastime: 'sweeping' })).toBeNull();
  });

  it('moves on through the list over time, and differs between people', () => {
    const diner = { ...base, activity: 'sitting' } as const;
    const seen = new Set<string | null>();
    for (let s = 0; s < CROWD_FACES.holdSeconds * 8; s += CROWD_FACES.holdSeconds)
      seen.add(crowdFace(diner, s));
    expect(seen.size).toBeGreaterThan(1);
    const starts = new Set(
      Array.from({ length: 12 }, (_, i) => crowdFace({ ...diner, id: `p-${String(i)}` }, 0)),
    );
    expect(starts.size).toBeGreaterThan(1);
  });

  it('holds one face for the whole hold', () => {
    const diner = { ...base, activity: 'sitting' } as const;
    expect(crowdFace(diner, 0.1)).toBe(crowdFace(diner, CROWD_FACES.holdSeconds - 0.1));
  });

  it('only ever names real expressions', () => {
    for (const list of Object.values(CROWD_FACES.byCue))
      for (const face of list) expect(EXPRESSIONS).toContain(face);
  });

  it('flaps only a speaker, within the level', () => {
    expect(crowdTalk({ ...base, talk: 'listen' }, 1)).toBe(0);
    for (let s = 0; s < 2; s += 0.05) {
      const level = crowdTalk({ ...base, talk: 'speak' }, s);
      expect(level).toBeGreaterThanOrEqual(0);
      expect(level).toBeLessThanOrEqual(CROWD_FACES.talk.level);
    }
  });
});
