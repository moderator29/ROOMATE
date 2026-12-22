/**
 * The HUD's coin chip and the Jar's "yours" are one figure.
 *
 * The top bar once read the house purse while the desks charged the
 * player's own, so it said 250 beside a 1.3K ticket. The chip reads
 * `useBalance` where no server keeps the purse; these check the Jar lands on the same number after the
 * purse moves behind its back, and after it moves the purse itself.
 */

import { describe, expect, it } from 'vitest';
import { coins } from '@roomate/content';
import { useJar } from '../state/jar.ts';
import { useProfile } from '../state/profile.ts';

const AT = { day: 4, minuteOfDay: 600 };

function agree(): void {
  expect(useJar.getState().wallet.balanceMinor).toBe(useProfile.getState().coinsMinor);
}

describe("the coin chip and the Jar's yours", () => {
  it('agree once the Jar catches up with the purse', () => {
    useProfile.setState({ name: 'Scrapper', handle: 'scrapper', coinsMinor: coins(1300) });
    useJar.getState().reset();
    useJar.getState().sync(useProfile.getState().coinsMinor, AT);
    agree();
  });

  it('agree after a spend at a desk and after a wage', () => {
    useProfile.setState({ name: 'Scrapper', handle: 'scrapper', coinsMinor: coins(1300) });
    useJar.getState().reset();
    useJar.getState().sync(useProfile.getState().coinsMinor, AT);
    expect(useJar.getState().spend(coins(250), 'Ticket', AT).ok).toBe(true);
    agree();
    expect(useProfile.getState().coinsMinor).toBe(coins(1050));
    expect(useJar.getState().earn(coins(40), 'Shift', AT).ok).toBe(true);
    agree();
  });
});
