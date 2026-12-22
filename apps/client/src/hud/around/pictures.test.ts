import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { FLAT_3B } from '@roomate/content';
import { interactionsForKind } from '@roomate/sim';
import { PICTURED, pictureOf } from './pictures.ts';

const PUBLIC = fileURLToPath(new URL('../../../public', import.meta.url));

describe('the pictures of the things around him', () => {
  it('has the file for every kind it promises', () => {
    for (const kind of PICTURED)
      expect(existsSync(`${PUBLIC}${pictureOf(kind) ?? '/none'}`)).toBe(true);
  });

  it('covers everything in the flat with something to do, bar the socket', () => {
    const bare = FLAT_3B.objects
      .filter((object) => interactionsForKind(object.kind).length > 0)
      .filter((object) => pictureOf(object.kind) === null)
      .map((object) => object.kind);
    expect([...new Set(bare)].filter((kind) => kind !== 'socket')).toEqual([]);
  });
});
