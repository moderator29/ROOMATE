/**
 * The switches that make the server's purse the one play spends and earns.
 *
 * All of them wait for one thing: that no Coin is moved by the device any
 * more. Turning on a part of it while a shop or a prize still pays on the
 * device leaves a player with two purses. So a live server reads them only
 * once every path in `COIN_PATHS` is closed; until then they are off
 * whatever the environment says, and the server says why. Off production
 * they can be tried one at a time.
 */

import { openCoinPaths } from '@roomate/shared';

const VARIABLES = {
  /** Takes the one-time claim of a browser's old save. */
  claimOpen: 'PURSE_CLAIM_OPEN',
  /** The room pays the chores it watches. */
  serverChores: 'PURSE_SERVER_CHORES',
  /** The room's jar, cleanliness, rent and day bonus are the flat's. */
  serverHousehold: 'PURSE_SERVER_HOUSEHOLD',
  /** The server settles everything else a player is paid or charged for. */
  serverCoins: 'PURSE_SERVER_COINS',
  /** Coin may move between players. */
  sendCoin: 'PURSE_SEND_COIN',
} as const;

export type MoneySwitches = Readonly<Record<keyof typeof VARIABLES, boolean>>;

export interface MoneyDecision {
  readonly switches: MoneySwitches;
  /** Variables that were set and are not followed, to be said out loud at the start. */
  readonly held: readonly string[];
}

export function moneySwitches(
  env: Readonly<Record<string, string | undefined>>,
  production: boolean,
  openPaths: number = openCoinPaths().length,
): MoneyDecision {
  const asked = (name: keyof typeof VARIABLES): boolean => env[VARIABLES[name]] === '1';
  const mayTurnOn = !production || openPaths === 0;
  const on = (name: keyof typeof VARIABLES): boolean => mayTurnOn && asked(name);
  return {
    switches: {
      claimOpen: on('claimOpen'),
      serverChores: on('serverChores'),
      serverHousehold: on('serverHousehold'),
      serverCoins: on('serverCoins'),
      sendCoin: on('sendCoin'),
    },
    held: mayTurnOn
      ? []
      : (Object.keys(VARIABLES) as (keyof typeof VARIABLES)[])
          .filter(asked)
          .map((name) => VARIABLES[name]),
  };
}
