import { afterEach, describe, expect, it, vi } from 'vitest';
import { t } from '@roomate/content';
import { purseSource } from './purse.ts';

describe('one purse (DECISIONS, 16 December)', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('plays on the game purse unless purse B is switched on', () => {
    expect(purseSource()).toBe('game');
    vi.stubEnv('VITE_PURSE', 'true');
    expect(purseSource()).toBe('game');
  });

  it('moves play onto the account wallet only under purse B', () => {
    vi.stubEnv('VITE_PURSE', 'account');
    expect(purseSource()).toBe('account');
  });

  it('labels the server wallet as account coins', () => {
    expect(t('wallet.heading')).toBe('Account coins');
  });

  it('names whose coins pay for a ticket (UI-361)', () => {
    expect(t('phone.tonight.pay', { amount: '32' })).toBe('Pay 32 of yours');
  });
});
