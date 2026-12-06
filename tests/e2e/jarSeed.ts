/**
 * The seeded save the money specs share.
 *
 * A player who has lived here two hundred days: a ledger that adds up,
 * somebody they deal with, a request each way, coins put by, and a paper
 * that has run out. Kept out of the spec files because Playwright will not
 * let one spec import another.
 */

import type { Page } from '@playwright/test';

/** One Coin, in minor units, as `packages/content/src/money.ts` defines it. */
const COIN = 100;
const c = (whole: number): number => whole * COIN;

/**
 * A ledger that adds up. `balanceAfter` is the running total, which is what
 * `ledgerBalances` checks and what the Jar's catch-up compares against: get
 * it wrong and the screen writes a correcting line before the test starts.
 */
const LEDGER = [
  {
    id: 1,
    kind: 'earn',
    amountMinor: c(900),
    balanceAfter: c(900),
    day: 1,
    minuteOfDay: 480,
    counterparty: '',
    note: 'Opening balance',
  },
  {
    id: 2,
    kind: 'earn',
    amountMinor: c(45),
    balanceAfter: c(945),
    day: 197,
    minuteOfDay: 610,
    counterparty: '',
    note: 'Washed up, eventually',
  },
  {
    id: 3,
    kind: 'spend',
    amountMinor: c(12),
    balanceAfter: c(933),
    day: 197,
    minuteOfDay: 745,
    counterparty: '',
    note: 'Instant noodles',
  },
  {
    id: 4,
    kind: 'transfer-out',
    amountMinor: c(25),
    balanceAfter: c(908),
    day: 198,
    minuteOfDay: 1140,
    counterparty: 'tinroof',
    note: 'The pizza',
  },
  {
    id: 5,
    kind: 'transfer-in',
    amountMinor: c(15),
    balanceAfter: c(923),
    day: 198,
    minuteOfDay: 1190,
    counterparty: 'tinroof',
    note: 'Taxi share',
  },
  {
    id: 6,
    kind: 'rent',
    amountMinor: c(90),
    balanceAfter: c(833),
    day: 199,
    minuteOfDay: 540,
    counterparty: '',
    note: 'Rent, week one',
  },
  {
    id: 7,
    kind: 'spend',
    amountMinor: c(34),
    balanceAfter: c(799),
    day: 200,
    minuteOfDay: 1020,
    counterparty: '',
    note: 'Market haul',
  },
] as const;

/** What the ledger ends on. The purse has to agree, or the Jar writes a line. */
const BALANCE = c(799);

const JAR = {
  ledger: LEDGER,
  potMinor: c(60),
  goals: [],
  nextGoalId: 1,
  requests: [
    {
      id: 1,
      from: 'pebble',
      to: 'scrapper',
      amountMinor: c(40),
      note: 'The taxi, Tuesday',
      day: 200,
      minuteOfDay: 1100,
      status: 'pending',
    },
    {
      id: 2,
      from: 'scrapper',
      to: 'tinroof',
      amountMinor: c(18),
      note: 'Your half of the bulb',
      day: 200,
      minuteOfDay: 1130,
      status: 'pending',
    },
  ],
  nextRequestId: 3,
  // Day two hundred, which is where the ledger leaves the player.
  papers: [
    // Never lapses.
    { id: 'resident-card', issuedDay: 1 },
    // Ninety days from day one hundred and fifty: forty left, comfortable.
    { id: 'work-permit', issuedDay: 150 },
    // Thirty days from day one hundred and eighty: ten left, so the Jar
    // should be nudging about it.
    { id: 'transit-pass', issuedDay: 180 },
    // A hundred and eighty days from day one: ran out nineteen days ago.
    { id: 'health-card', issuedDay: 1 },
  ],
};

const PROFILE = {
  name: 'Scrapper',
  handle: 'scrapper',
  characterId: 'boss',
  personality: 'chill',
  created: true,
  coinsMinor: BALANCE,
  level: 1,
  xp: 320,
  stats: { daysSurvived: 200, choresDone: 6, rentPaid: 1, snacksStolen: 0 },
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

/**
 * Written as a source string rather than a function so this spec needs no
 * DOM types: the tests package compiles against node types only.
 */
export async function seed(page: Page): Promise<void> {
  const profile = JSON.stringify(JSON.stringify(PROFILE));
  const jar = JSON.stringify(JSON.stringify(JAR));
  await page.addInitScript(
    `window.localStorage.setItem('roomate.profile.v2', ${profile});` +
      `window.localStorage.setItem('roomate.jar.v1', ${jar});`,
  );
}
