import { describe, expect, it } from 'vitest';
import { t } from '@roomate/content';
import { deviceSeed, spinRefusal, verifySpin, type SpinProof } from './spin.ts';

/** The reference vector shared with tools/db/spin.test.sql and the sim's server test. */
const PROOF: SpinProof = {
  spinId: 1,
  ordinal: 1,
  characterId: 'nurse',
  commit: '',
  secret: '2b659a63befe9dd13d39b9b15ae6493ecfc7af9e79dd49443aac62207eeecc0a',
  clientSeed: '00112233445566778899aabbccddeeff',
  accountId: '10000000-0000-0000-0000-0000000005b1',
  digest: '07f8e4dfe26fd4e98a46fa3b465cd2811be587280ae57349f3a5a0012a715a80',
};

async function commitOf(secret: string): Promise<string> {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(secret));
  return [...new Uint8Array(bytes)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

describe('verifySpin', () => {
  it('accepts the server reference draw', async () => {
    const commit = await commitOf(PROOF.secret);
    expect(await verifySpin({ ...PROOF, commit }, commit, PROOF.clientSeed.toUpperCase())).toBe(
      true,
    );
  });

  it('refuses a proof whose commitment is not the one shown first', async () => {
    const commit = await commitOf(PROOF.secret);
    expect(await verifySpin({ ...PROOF, commit }, '0'.repeat(64), PROOF.clientSeed)).toBe(false);
  });

  it('refuses a proof that dropped the seed this device sent', async () => {
    const commit = await commitOf(PROOF.secret);
    expect(await verifySpin({ ...PROOF, commit }, commit, 'ffffffffffffffff')).toBe(false);
  });

  it('refuses a dealt character the draw does not land on', async () => {
    const commit = await commitOf(PROOF.secret);
    expect(
      await verifySpin({ ...PROOF, commit, characterId: 'boss' }, commit, PROOF.clientSeed),
    ).toBe(false);
  });
});

describe('spin refusals and the seed', () => {
  it('names the wait, the sign-in and a dropped connection', () => {
    expect(spinRefusal({ code: '42501' }).message).toBe(t('spin.error.signedout'));
    expect(spinRefusal({ message: 'Failed to fetch' }).retryable).toBe(true);
    const wait = spinRefusal({
      code: 'P0001',
      hint: 'respin_wait',
      details: '2026-12-21T18:00:00Z',
    });
    expect(wait.retryable).toBe(false);
    expect(wait.message).not.toContain('{date}');
  });

  it('makes a 128-bit hex seed, different each time', () => {
    const a = deviceSeed();
    expect(a).toMatch(/^[0-9a-f]{32}$/);
    expect(deviceSeed()).not.toBe(a);
  });
});
