/**
 * The seeded save the work specs share.
 *
 * A raccoon on day one: a named profile so the shell does not send them to
 * character creation, an opening balance with a ledger that adds up to it,
 * and the two papers a shift asks to see. Kept out of the spec files because
 * Playwright will not let one spec import another.
 *
 * The day is one everywhere on purpose. The Jar takes the latest day it can
 * find — the clock, the last recap, the last ledger entry — so a ledger
 * written on day two hundred would disagree with the sim clock the work
 * harness sets, and the two would write entries on different days.
 */

import type { Page } from '@playwright/test';

/** One Coin, in minor units, as `packages/content/src/money.ts` defines it. */
const COIN = 100;
const c = (whole: number): number => whole * COIN;

/** What a new tenant opens the week with. */
export const OPENING = c(250);

interface SeedOptions {
  /** Hold the work permit. Off for the test that proves work is gated. */
  readonly permit?: boolean;
  /** Experience, so the level-gated shift can be tested either way. */
  readonly xp?: number;
}

export async function seedWork(page: Page, options: SeedOptions = {}): Promise<void> {
  const papers = [
    { id: 'resident-card', issuedDay: 1 },
    ...(options.permit === false ? [] : [{ id: 'work-permit', issuedDay: 1 }]),
  ];
  const jar = {
    ledger: [
      {
        id: 1,
        kind: 'earn',
        amountMinor: OPENING,
        balanceAfter: OPENING,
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
    papers,
  };
  const profile = {
    name: 'Scrapper',
    handle: 'scrapper',
    characterId: 'boss',
    personality: 'chill',
    created: true,
    coinsMinor: OPENING,
    xp: options.xp ?? 0,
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
    `window.localStorage.setItem('roomate.profile.v2', ${JSON.stringify(JSON.stringify(profile))});` +
      `window.localStorage.setItem('roomate.jar.v1', ${JSON.stringify(JSON.stringify(jar))});` +
      `window.localStorage.removeItem('roomate.work.v1');`,
  );
}
