import { afterEach, describe, expect, it, vi } from 'vitest';
import { MILEPOSTS } from '@roomate/content';
import { counted } from '../screens/den/counters.ts';
import { wiredDen } from '../screens/den/denBindings.ts';
import { ROUTES } from './router.ts';
import { canSendCoin, openRoute } from './sendCoin.ts';

afterEach(() => {
  vi.unstubAllEnvs();
});

/** Every row the Den would draw, by id. */
function denRows(): readonly string[] {
  return wiredDen({ nosy: true }).flatMap((section) => section.rows.map((row) => row.id));
}

describe('sending Coin, shut', () => {
  it('is shut unless the build says exactly 1', () => {
    for (const value of ['', '0', 'false', 'off', 'true']) {
      vi.stubEnv('VITE_SEND_COIN', value);
      expect(canSendCoin(), value).toBe(false);
    }
    vi.stubEnv('VITE_SEND_COIN', '1');
    expect(canSendCoin()).toBe(true);
  });

  it('sends the two sending screens to the Jar and moves no other route', () => {
    vi.stubEnv('VITE_SEND_COIN', '');
    for (const route of ROUTES) {
      expect(openRoute(route), route).toBe(route === 'send' || route === 'ask' ? 'jar' : route);
    }
  });

  it('leaves no setting and no milepost that only a send could answer', () => {
    vi.stubEnv('VITE_SEND_COIN', '');
    expect(denRows()).not.toContain('whoCanSend');
    expect(denRows()).not.toContain('whoCanAsk');
    expect(counted(MILEPOSTS).map((stop) => stop.id)).not.toContain('first-send');
  });
});

describe('sending Coin, open', () => {
  it('gives every one of them back', () => {
    vi.stubEnv('VITE_SEND_COIN', '1');
    for (const route of ROUTES) expect(openRoute(route), route).toBe(route);
    expect(denRows()).toContain('whoCanSend');
    expect(denRows()).toContain('whoCanAsk');
    expect(counted(MILEPOSTS).map((stop) => stop.id)).toContain('first-send');
  });
});
