import { beforeEach, describe, expect, it } from 'vitest';
import { SPIN_RULES } from '@roomate/content';
import { useDeal } from '../../state/deal.ts';
import { useProfile } from '../../state/profile.ts';
import { deviceSpin, newClientSeed, SpinUnavailable, verifySpin } from './spinService.ts';

const DAY = 24 * 60 * 60 * 1000;

beforeEach(() => {
  useDeal.getState().reset();
});

describe('the deal on this device', () => {
  it('deals a raccoon by the real draw, keeps it, and makes it the player', async () => {
    let clock = 1_000_000;
    const spin = deviceSpin(() => clock);
    expect(await spin.standing()).toEqual({ kind: 'unspun' });
    const promise = await spin.commit();
    const result = await spin.reveal(promise.ticket, newClientSeed());
    expect(result.onDevice).toBe(true);
    expect(await verifySpin(result)).toBe(true);
    expect(useProfile.getState().characterId).toBe(result.characterId);
    const standing = await spin.standing();
    expect(standing.kind === 'spun' && standing.characterId).toBe(result.characterId);

    // No grinding: a second deal waits the re-spin days.
    await expect(spin.commit()).rejects.toBeInstanceOf(SpinUnavailable);
    clock += SPIN_RULES.respinWaitDays * DAY;
    await expect(spin.commit()).resolves.toHaveProperty('commitment');
  });

  it('refuses a reveal for a promise it never made', async () => {
    await expect(deviceSpin().reveal('feed', newClientSeed())).rejects.toBeInstanceOf(
      SpinUnavailable,
    );
  });
});
