import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { FLAT_SAVE_KEY } from './siteAccount.ts';

describe('the site reads the same flat save the game writes', () => {
  it('uses the key in state/flatSave.ts', () => {
    const source = readFileSync(
      fileURLToPath(new URL('../../state/flatSave.ts', import.meta.url)),
      'utf8',
    );
    expect(source).toContain(`const STORAGE_KEY = '${FLAT_SAVE_KEY}';`);
  });
});
