import { READ_AGAIN_MINUTES, READ_BACK, INTERACTIONS } from '@roomate/content';
import { createRng, type Interactable } from '@roomate/sim';
import { describe, expect, it } from 'vitest';
import { readLine, unread } from './readBack.ts';

const post = INTERACTIONS.find((one) => one.id === 'check-post');
if (post === undefined) throw new Error('no post');
const other = { ...post, id: 'something-else' };
const thing = (interactions: Interactable['interactions']): Interactable => ({
  objectId: 'board',
  kind: 'sideboard',
  room: 'hall',
  distance: 1,
  interactions,
  incidental: false,
});

describe('things that are read', () => {
  it('names only interactions there are, in lines of twelve words or fewer', () => {
    for (const [id, lines] of Object.entries(READ_BACK)) {
      expect(
        INTERACTIONS.find((one) => one.id === id),
        id,
      ).toBeDefined();
      for (const line of lines ?? []) expect(line.split(' ').length, line).toBeLessThanOrEqual(12);
    }
  });

  it('says something when it is read, and nothing for a thing with no words on it', () => {
    expect(READ_BACK['check-post']).toContain(readLine(createRng(3), 'check-post')?.line);
    expect(readLine(createRng(3), 'something-else')).toBeNull();
  });

  it('is not offered again until there may be something new', () => {
    const read = new Map([['check-post', 100]]);
    expect(unread([thing([post])], read, 101)).toEqual([]);
    expect(unread([thing([post, other])], read, 101)[0]?.interactions).toEqual([other]);
    expect(unread([thing([post])], read, 100 + READ_AGAIN_MINUTES)).toHaveLength(1);
  });
});
