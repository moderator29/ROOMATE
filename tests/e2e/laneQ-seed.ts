/**
 * The seeded save the life specs share.
 *
 * A raccoon with a week's wages in the purse, so a night out and a clinic
 * bill are both affordable and the specs test the rules rather than an
 * empty jar. Seeded only when the save is not already there: these specs
 * reload the page to move the sim clock on, and a seed that ran again on
 * every navigation would put the Spell back where it started.
 */

import type { Page } from '@playwright/test';

/** One Coin in minor units, as `packages/content/src/money.ts` defines it. */
const COIN = 100;
const c = (whole: number): number => whole * COIN;

/** A worked week, so nothing in these specs is refused for want of coins. */
export const PURSE = c(1845);

export async function seedLife(page: Page): Promise<void> {
  const jar = {
    ledger: [
      {
        id: 1,
        kind: 'earn',
        amountMinor: PURSE,
        balanceAfter: PURSE,
        day: 1,
        minuteOfDay: 0,
        counterparty: '',
        note: 'Opening balance',
      },
    ],
    potMinor: 0,
    goals: [],
    nextGoalId: 1,
    requests: [],
    nextRequestId: 1,
    stashMoves: [],
    papers: [{ id: 'resident-card', issuedDay: 1 }],
  };
  const profile = {
    name: 'Scrapper',
    handle: 'scrapper',
    characterId: 'boss',
    personality: 'chill',
    created: true,
    coinsMinor: PURSE,
    xp: 0,
    stats: { daysSurvived: 1, choresDone: 0, rentPaid: 0, snacksStolen: 0 },
    build: { height: 1.06, girth: 1.08 },
    welcome: {
      done: [
        'hello',
        'account',
        'character',
        'world',
        'household',
        'move',
        'interact',
        'needs',
        'quest',
        'interface',
        'freeplay',
      ],
      skipped: false,
    },
  };
  await page.addInitScript(
    `if (window.localStorage.getItem('roomate.profile.v2') === null) {` +
      `window.localStorage.setItem('roomate.profile.v2', ${JSON.stringify(JSON.stringify(profile))});` +
      `window.localStorage.setItem('roomate.jar.v1', ${JSON.stringify(JSON.stringify(jar))});` +
      `window.localStorage.removeItem('roomate.life.v1');` +
      `}`,
  );
}

/** What the life store has stored right now. */
export async function storedLife(page: Page): Promise<{
  readonly bonds: Record<string, number>;
  readonly spell: { readonly stageId: string } | null;
}> {
  return page.evaluate(() => {
    const raw = window.localStorage.getItem('roomate.life.v1');
    return raw === null
      ? { bonds: {}, spell: null }
      : (JSON.parse(raw) as { bonds: Record<string, number>; spell: { stageId: string } | null });
  });
}

/** What is in the purse right now, in minor units. */
export async function storedCoins(page: Page): Promise<number> {
  return page.evaluate(() => {
    const raw = window.localStorage.getItem('roomate.profile.v2');
    if (raw === null) return 0;
    return (JSON.parse(raw) as { coinsMinor: number }).coinsMinor;
  });
}
