import { describe, expect, it } from 'vitest';
import { openCoinPaths } from '@roomate/shared';
import { moneySwitches } from './moneySwitches.js';

const ALL = {
  PURSE_CLAIM_OPEN: '1',
  PURSE_SERVER_CHORES: '1',
  PURSE_SERVER_HOUSEHOLD: '1',
  PURSE_SERVER_COINS: '1',
  PURSE_SEND_COIN: '1',
};
const every = (on: boolean) => ({
  claimOpen: on,
  serverChores: on,
  serverHousehold: on,
  serverCoins: on,
  sendCoin: on,
});

describe('the money switches', () => {
  it('are off with nothing set, and take only a 1', () => {
    expect(moneySwitches({}, false).switches).toEqual(every(false));
    expect(moneySwitches({ PURSE_SEND_COIN: 'true' }, false).switches).toEqual(every(false));
  });

  it('cannot be turned on for players while one path still pays on the device', () => {
    const live = moneySwitches(ALL, true, 1);
    expect(live.switches).toEqual(every(false));
    expect([...live.held].sort()).toEqual(Object.keys(ALL).sort());
  });

  it('can, once every path is closed', () => {
    expect(moneySwitches(ALL, true, 0)).toEqual({ switches: every(true), held: [] });
  });

  it('can be tried one at a time on a developer’s machine', () => {
    expect(moneySwitches({ PURSE_SERVER_COINS: '1' }, false, 5).switches).toEqual({
      ...every(false),
      serverCoins: true,
    });
  });

  it('reads the list itself when it is not told', () => {
    expect(moneySwitches(ALL, true).switches).toEqual(every(openCoinPaths().length === 0));
  });
});
