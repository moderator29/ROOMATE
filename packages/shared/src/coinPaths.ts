/**
 * Every way Coin moves in play, and which of them the server settles.
 *
 * A money switch turns one purse on the server into the purse. While any
 * path here still moves coins on the device, that would be two purses, so a
 * live server will not turn one on (`moneySwitches` in `apps/server`). A
 * path is closed when `onDevice` is empty: no file is left that moves its
 * coins outside `state/earn.ts`, which asks the server first.
 *
 * `tools/guards/coinPaths.test.ts` reads the client and fails when a file
 * moves coins and is not on this list, or is on it and no longer does.
 */

export interface CoinPath {
  readonly id: string;
  /** What moves, in words. */
  readonly what: string;
  /** Client files that still move its coins by themselves, under `apps/client/src`. */
  readonly onDevice: readonly string[];
}

export const COIN_PATHS: readonly CoinPath[] = [
  { id: 'work', what: 'Shift wages, odd jobs and the Roster', onDevice: [] },
  { id: 'chores', what: 'The day’s chore wages and bonus', onDevice: [] },
  {
    id: 'selling',
    what: 'Selling things and vehicles',
    onDevice: ['state/things.ts', 'state/garage.ts'],
  },
  { id: 'jar', what: 'Paying into the rent jar', onDevice: ['game/localGame.ts'] },
  { id: 'housemates', what: 'Coin to a housemate the game plays', onDevice: ['state/jar.ts'] },
  { id: 'vehicles', what: 'Buying vehicles', onDevice: ['state/garage.ts'] },
  {
    id: 'fares',
    what: 'Tickets, fares and flights',
    onDevice: [
      'world/nightlife/tickets/ticketStore.ts',
      'world/nightlife/tickets/nightOutStore.ts',
      'state/flight.ts',
      'map/travelStore.ts',
      'screens/transit/useKerb.ts',
    ],
  },
  {
    id: 'counters',
    what: 'Shops, counters, bars, rooms and meals',
    onDevice: [
      'state/things.ts',
      'state/counterOrder.ts',
      'state/stay.ts',
      'world/nightlife/tickets/nightOutStore.ts',
      'game/localGame.ts',
    ],
  },
  {
    id: 'bills',
    what: 'Life bills and the hospital',
    onDevice: ['screens/life/lifeStore.ts', 'state/mend.ts'],
  },
  {
    id: 'rewards',
    what: 'Activity prizes and refunds, story, life events and first visits',
    onDevice: [
      'state/activity.ts',
      'story/missions/runner.ts',
      'screens/life/lifeStore.ts',
      'state/discoveries.ts',
    ],
  },
];

/** The paths whose coins still move on the device. */
export function openCoinPaths(): readonly CoinPath[] {
  return COIN_PATHS.filter((path) => path.onDevice.length > 0);
}
