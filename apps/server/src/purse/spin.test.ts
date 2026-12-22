/**
 * The character spin, decided by the server: the promise before, the proof
 * after, and the things a client might try in between.
 */

import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { SPIN_ENTRANTS, SPIN_RULES } from '@roomate/content';
import { STARTER_PURSE_RULES, drawFrom, drawPreimage } from '@roomate/sim';
import { NO_SPINS, beginSpin, revealSpin, spinState, type SpinBook } from './spin.js';
import { Purse } from './service.js';
import { MemoryPurseStore } from './store.js';

const NOW = Date.parse('2026-12-22T10:00:00Z');
const SECRET = 'a3f19c22d7b04e6e8f5a1b2c3d4e5f60a3f19c22d7b04e6e8f5a1b2c3d4e5f60';
const OTHER = 'b'.repeat(64);
const SEED = '00112233445566778899aabbccddeeff';
const WHO = 'u_test-player';

const sha = (text: string): string => createHash('sha256').update(text).digest('hex');

function begun(book: SpinBook = NO_SPINS, secret = SECRET, now = NOW): SpinBook {
  const step = beginSpin(book, WHO, secret, now);
  if (step.next === undefined) throw new Error('expected a spin to begin');
  return step.next;
}

describe('beginning', () => {
  it('promises the secret by its hash and never shows it', () => {
    const step = beginSpin(NO_SPINS, WHO, SECRET, NOW);
    expect(step.answer).toEqual({
      ok: true,
      commit: { ordinal: 1, commit: sha(SECRET), accountId: WHO },
    });
    expect(JSON.stringify(step.answer)).not.toContain(SECRET);
    expect(JSON.stringify(spinState(begun(), WHO, NOW))).not.toContain(SECRET);
  });

  it('gives the same promise when asked again, so a promise cannot be shopped for', () => {
    const again = beginSpin(begun(), WHO, OTHER, NOW + 5000);
    expect(again.next).toBeUndefined();
    expect(again.answer).toMatchObject({ ok: true, commit: { commit: sha(SECRET) } });
  });
});

describe('revealing', () => {
  it('draws from the published odds and shows everything needed to check it', () => {
    const step = revealSpin(begun(), WHO, SEED, NOW);
    if (!step.answer.ok) throw new Error('expected a proof');
    const { proof } = step.answer;
    // What a device does to check it: the promise, then the draw.
    expect(sha(proof.secret)).toBe(proof.commit);
    expect(proof.digest).toBe(sha(drawPreimage(proof.secret, proof.clientSeed, proof.accountId)));
    expect(drawFrom(SPIN_ENTRANTS, proof.digest)).toBe(proof.characterId);
    expect(step.next).toMatchObject({ pending: null, spins: 1, lastAt: NOW });
  });

  it('refuses a reveal with no spin begun, and a second reveal of the same spin', () => {
    expect(revealSpin(NO_SPINS, WHO, SEED, NOW).answer).toEqual({ ok: false, code: 'no-spin' });
    const revealed = revealSpin(begun(), WHO, SEED, NOW).next;
    if (revealed === undefined) throw new Error('expected a write');
    // Trying other seeds after seeing the answer gets nothing.
    expect(revealSpin(revealed, WHO, 'ff'.repeat(16), NOW).answer).toEqual({
      ok: false,
      code: 'no-spin',
    });
  });

  it('makes a re-spin wait, and then allows it', () => {
    const revealed = revealSpin(begun(), WHO, SEED, NOW).next;
    if (revealed === undefined) throw new Error('expected a write');
    const wait = SPIN_RULES.respinWaitDays * 86_400_000;
    const early = beginSpin(revealed, WHO, OTHER, NOW + wait - 1);
    expect(early.next).toBeUndefined();
    expect(early.answer).toEqual({
      ok: false,
      code: 'wait',
      nextSpinAt: new Date(NOW + wait).toISOString(),
    });
    const later = beginSpin(revealed, WHO, OTHER, NOW + wait);
    expect(later.answer).toMatchObject({ ok: true, commit: { ordinal: 2, commit: sha(OTHER) } });
    // The raccoon they have stays theirs until the new one is revealed.
    expect(spinState(later.next ?? revealed, WHO, NOW + wait).characterId).toBe(
      revealed.last?.characterId,
    );
  });
});

describe('through the purse', () => {
  it('keeps the spin with the player, and deals each player their own', async () => {
    const purse = new Purse(new MemoryPurseStore(), STARTER_PURSE_RULES);
    const ada = await purse.openGuest();
    const bo = await purse.openGuest();
    expect(await purse.spinState(ada.playerId)).toMatchObject({ characterId: null, spins: 0 });
    const promise = await purse.spinBegin(ada.playerId);
    if (!promise.ok) throw new Error('expected a promise');
    const answer = await purse.spinReveal(ada.playerId, SEED);
    if (!answer.ok) throw new Error('expected a proof');
    expect(answer.proof.commit).toBe(promise.commit.commit);
    expect(answer.proof.accountId).toBe(ada.playerId);
    expect(await purse.spinState(ada.playerId)).toMatchObject({
      characterId: answer.proof.characterId,
      spins: 1,
      pending: null,
    });
    // Bo has begun nothing: Ada's spin is not his to reveal.
    expect(await purse.spinReveal(bo.playerId, SEED)).toEqual({ ok: false, code: 'no-spin' });
    // The spin costs nothing and writes no ledger line.
    expect((await purse.view(ada.playerId)).entriesTotal).toBe(1);
  });
});
