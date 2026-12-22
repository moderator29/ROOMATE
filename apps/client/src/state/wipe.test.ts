/**
 * "Start again" has to mean it.
 *
 * The Den's wipe used to clear the profile alone, so a new raccoon inherited
 * the last one's Trail, their coins in the Stash, their goals, their papers
 * and — worst — their calendar: the day is the latest of the clock, the
 * finished days and the newest ledger entry, so life began again on day two
 * hundred and one and the Jar wrote a correcting line onto a dead player's
 * history to make the books add up.
 *
 * The guard that matters is the last test: a save file nothing clears is the
 * same bug again, so the keys are read off the modules rather than listed by
 * hand here.
 */

import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { beforeEach, describe, expect, it } from 'vitest';
import { coins } from '@roomate/content';
import { openWallet } from '@roomate/sim';
import { useDayRecap, type DaySummary } from './dayRecap.ts';
import { OPENING_BALANCE, reconcile, useJar } from './jar.ts';
import { useProfile } from './profile.ts';
import { useThings } from './things.ts';
import { wipeSave } from './wipe.ts';

/** Save files that belong to the player or the device, and outlive a raccoon. */
const NOT_THE_RACCOONS: ReadonlySet<string> = new Set([
  // Whether Nosy may answer, and how: a setting.
  'copilot/settings.ts',
]);

const AT = { day: 201, minuteOfDay: 540 };

/** One finished day, as the recap store stores them. */
function day200(): DaySummary {
  return {
    day: 200,
    score: 71,
    grade: 'B',
    line: 'A quiet one.',
    choresDone: 3,
    cleanliness: 64,
    balanceStart: coins(760),
    balanceEnd: coins(799),
    purseEarned: coins(39),
    rentPaid: false,
    daysUntilRent: 2,
    lowestNeed: 'energy',
    lowestNeedValue: 31,
    mates: [],
    ledger: [],
  };
}

/** A raccoon with two hundred days behind them, in every store at once. */
function livedALife(): void {
  useProfile.setState({
    name: 'Scrapper',
    handle: 'nightowl',
    coinsMinor: coins(799),
    xp: 4_000,
    stats: {
      daysSurvived: 200,
      choresDone: 90,
      rentPaid: 28,
      snacksStolen: 11,
      coinsEarnedMinor: 0,
    },
  });
  const wallet = reconcile(openWallet('nightowl'), coins(799), AT);
  useJar.setState({
    wallet,
    ledger: [...wallet.ledger],
    potMinor: coins(60),
    papers: [
      { id: 'resident-card', issuedDay: 1 },
      { id: 'work-permit', issuedDay: 40 },
    ],
    goals: [
      {
        id: 1,
        label: 'A better chair',
        targetMinor: coins(300),
        openedDay: 150,
      },
    ],
  });
  useDayRecap.setState({ history: [day200()] });
}

describe('starting again', () => {
  beforeEach(() => {
    livedALife();
  });

  it('TAKES THE COINS, THE TRAIL AND THE STASH WITH IT', () => {
    wipeSave();
    const jar = useJar.getState();
    expect(jar.ledger).toEqual([]);
    expect(jar.potMinor).toBe(0);
    expect(jar.goals).toEqual([]);
    expect(jar.wallet.balanceMinor).toBe(0);
    // Not nought: a fresh raccoon is given a starting purse, and the Jar
    // writes it down as an opening balance the first time it looks. What
    // matters is that it is the opening purse and not the dead player's 799.
    expect(useProfile.getState().coinsMinor).toBe(OPENING_BALANCE);
  });

  it('DOES NOT LEAVE THE NEW RACCOON ON THE OLD ONE’S CALENDAR', () => {
    // The day is taken from the latest of three things. Leave any of them
    // behind and a brand-new player opens their first Trail on day 201.
    wipeSave();
    expect(useDayRecap.getState().history).toEqual([]);
    const newest = useJar.getState().ledger.reduce((top, txn) => Math.max(top, txn.day), 0);
    expect(newest).toBe(0);
  });

  it('clears what they owned', () => {
    wipeSave();
    const things = useThings.getState();
    expect(things.items).toEqual([]);
    expect(things.placements).toEqual([]);
  });

  it('gives the fresh raccoon the default handle, not the dead one’s', () => {
    wipeSave();
    expect(useJar.getState().wallet.username).not.toBe('nightowl');
  });

  it('EMPTIES EVERY SAVE FILE THE GAME WRITES', () => {
    /*
     * The real guard, and the reason it reads the source rather than the
     * stores: a store added later that forgets to join `wipeSave` is this
     * bug all over again, and no amount of testing the four we know about
     * would catch the fifth. So: every module in the client that persists
     * something under a `roomate.` key must be imported here. It read this
     * folder alone once, and the work, life, larder and comedy stores, which
     * live with their screens, outlived the raccoon they belonged to.
     */
    const src = fileURLToPath(new URL('..', import.meta.url));
    const wipe = readFileSync(join(src, 'state/wipe.ts'), 'utf8');
    const persists = readdirSync(src, { recursive: true, encoding: 'utf8' })
      .map((file) => file.replaceAll('\\', '/'))
      .filter((file) => {
        if (!/\.tsx?$/.test(file) || file.includes('.test.')) return false;
        if (NOT_THE_RACCOONS.has(file)) return false;
        return /^const \w*KEY = 'roomate\.[a-z]+\.v\d+'/m.test(
          readFileSync(join(src, file), 'utf8'),
        );
      });

    expect(persists.length, 'found no save files at all, so this guard is asleep').toBeGreaterThan(
      3,
    );
    for (const file of persists) {
      const from = file.startsWith('state/') ? file.replace('state/', './') : `../${file}`;
      expect(
        wipe.includes(`'${from}'`),
        `${file} saves a player and the wipe never clears it`,
      ).toBe(true);
      /*
       * Importing it is not clearing it. The guard used to stop at the
       * import, so a store could be named here and never asked to reset —
       * which clears nothing at all. So the store's own hook has to be
       * called: every persisting module exports exactly one.
       */
      const source = readFileSync(join(src, file), 'utf8');
      const hook = /export const (use[A-Z]\w*)/.exec(source)?.[1];
      expect(hook, `${file} saves a player but exports no store to clear`).toBeDefined();
      expect(
        new RegExp(`\\b${hook ?? ''}\\.getState\\(\\)\\.\\w+\\(`).test(wipe),
        `the wipe imports ${file} but never asks ${hook ?? '?'} to clear itself`,
      ).toBe(true);
    }
  });
});
