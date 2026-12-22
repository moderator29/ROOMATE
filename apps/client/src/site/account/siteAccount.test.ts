import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { PLAYABLE_CHARACTERS } from '@roomate/content';
import { characterIdSchema } from '@roomate/shared';
import { describe, expect, it } from 'vitest';
import { FLAT_SAVE_KEY, SIGNED_IN_KEY } from './siteAccount.ts';

describe('the site reads the same flat save the game writes', () => {
  it('uses the key in state/flatSave.ts', () => {
    const source = readFileSync(
      fileURLToPath(new URL('../../state/flatSave.ts', import.meta.url)),
      'utf8',
    );
    expect(source).toContain(`const STORAGE_KEY = '${FLAT_SAVE_KEY}';`);
  });

  it('uses the signed-in mark in auth/activity.ts', () => {
    const source = readFileSync(
      fileURLToPath(new URL('../../auth/activity.ts', import.meta.url)),
      'utf8',
    );
    expect(source).toContain(`const KEY = '${SIGNED_IN_KEY}';`);
  });
});

describe('a raccoon picked on the landing page', () => {
  it('can be kept on the account for every playable raccoon', () => {
    for (const character of PLAYABLE_CHARACTERS) {
      expect(characterIdSchema.safeParse(character.id).success, character.id).toBe(true);
    }
  });
});
