import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import record from '../site/media/pictureRecord.json' with { type: 'json' };
import { PLACE_STILLS, stillSource } from './pictures.ts';

const PUBLIC = fileURLToPath(new URL('../../public', import.meta.url));

describe('pictures on a place card', () => {
  it('are the game as it was, never a retouched one', () => {
    const known: Readonly<Record<string, readonly unknown[]>> = record;
    for (const still of PLACE_STILLS) expect(known[`stills/${still}`]?.[0], still).toBe('graded');
  });

  it('are files we have', () => {
    for (const still of PLACE_STILLS)
      expect(existsSync(`${PUBLIC}${stillSource(still)}`), still).toBe(true);
  });
});
