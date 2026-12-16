import { describe, expect, it } from 'vitest';
import { COLLECTIONS_PAGE } from './collections.ts';
import { DOCS } from './docs.ts';
import { FAQ_PAGE } from '../pages/pageMeta.ts';

const heads = [...Object.values(DOCS), FAQ_PAGE, COLLECTIONS_PAGE];

describe('last updated lines', () => {
  it('say the same day as their machine-readable date', () => {
    for (const head of heads) {
      const day = new Date(`${head.updatedIso}T12:00:00Z`).toLocaleDateString('en-GB', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
        timeZone: 'UTC',
      });
      expect(head.updated).toBe(day);
    }
  });
});
