import { describe, expect, it } from 'vitest';
import { wrapDay, type DayFacts } from './wrap.js';
import { RENT_WARNING_DAYS } from '@roomate/content';
import { newNights, newProgress, touchNight } from './progress.js';
import { LIGHTS_OUT_KINDS, lightsOutLine, type LightsOutKind } from '@roomate/content';
import { credit, debit, openWallet, type Wallet } from '../economy/wallet.js';

const DAY = 7;

function spentAndEarned(): Wallet {
  let wallet = openWallet('pebble', 50_000);
  const earned = credit(wallet, 9_000, 'earn', 'Swept the stairs', { day: DAY, minuteOfDay: 600 });
  if (!earned.ok) throw new Error(earned.reason);
  wallet = earned.wallet;
  const spent = debit(wallet, 4_000, 'spend', 'A very good lamp', { day: DAY, minuteOfDay: 700 });
  if (!spent.ok) throw new Error(spent.reason);
  return spent.wallet;
}

function facts(over: Partial<DayFacts> = {}): DayFacts {
  const wallet = spentAndEarned();
  return {
    day: DAY,
    ledger: wallet.ledger,
    balanceMinor: wallet.balanceMinor,
    choresDone: 2,
    friendsSeen: 1,
    xpGained: 40,
    progress: newProgress(),
    nights: touchNight(newNights(), DAY),
    rentMinor: 120_000,
    rentInDays: 5,
    ...over,
  };
}

function kinds(f: DayFacts): readonly string[] {
  return wrapDay(f).lines.map((line) => line.kind);
}

describe('the card', () => {
  it('only counts today, not the whole ledger', () => {
    const card = wrapDay(facts());
    expect(card.money.inMinor).toBe(9_000);
    expect(card.money.outMinor).toBe(4_000);
  });

  it('leads with what the player did, not what it cost', () => {
    const order = kinds(facts());
    expect(order.indexOf('chores')).toBeLessThan(order.indexOf('spent'));
  });

  it('says what was put by on a day in the black', () => {
    expect(kinds(facts())).toContain('saved');
    expect(kinds(facts())).not.toContain('overspent');
  });

  it('says what was overspent on a day in the red', () => {
    const broke = facts({ choresDone: 0 });
    const card = wrapDay({
      ...broke,
      ledger: broke.ledger.filter((txn) => txn.kind !== 'earn'),
    });
    expect(card.lines.map((l) => l.kind)).toContain('overspent');
  });

  it('names the dearest thing of the day', () => {
    const biggest = wrapDay(facts()).lines.find((line) => line.kind === 'biggest');
    expect(biggest).toEqual({ kind: 'biggest', amountMinor: 4_000, note: 'A very good lamp' });
  });

  it('leaves out a line there is nothing to say about', () => {
    expect(kinds(facts({ choresDone: 0, friendsSeen: 0 }))).not.toContain('chores');
  });

  it('MENTIONS A LEVEL ONLY ON THE DAY IT WAS CROSSED', () => {
    // Keyed off "any experience gained", the card said "Level 3." every
    // night, which teaches a player to stop reading it.
    expect(kinds(facts({ xpGained: 40 }))).not.toContain('level');
    expect(kinds(facts({ xpGained: 40, levelledUp: true }))).toContain('level');
  });

  it('keeps quiet about a first night', () => {
    expect(kinds(facts())).not.toContain('nights');
  });

  it('counts the nights after the first, missed ones or not', () => {
    const nights = touchNight(touchNight(newNights(), DAY - 5), DAY);
    expect(wrapDay(facts({ nights })).lines).toContainEqual({ kind: 'nights', days: 2 });
  });
});

describe('rent, which is the only number that can end a game', () => {
  it('stays silent while rent is far off', () => {
    const quiet = kinds(facts({ rentInDays: 6 }));
    expect(quiet).not.toContain('rent-near');
    expect(quiet).not.toContain('rent-short');
  });

  it('warns when rent is close and the coins are there', () => {
    expect(kinds(facts({ rentInDays: RENT_WARNING_DAYS, balanceMinor: 500_000 }))).toContain(
      'rent-near',
    );
  });

  it('says how short the player is when they cannot pay', () => {
    const line = wrapDay(
      facts({ rentInDays: 1, balanceMinor: 100_000, rentMinor: 120_000 }),
    ).lines.find((l) => l.kind === 'rent-short');
    expect(line).toEqual({ kind: 'rent-short', amountMinor: 20_000 });
  });

  it('SAYS "RENT TODAY" RATHER THAN "RENT IN 0 DAYS"', () => {
    // Both "Rent in 0 days" and "Rent in -3 days" were reachable, on the one
    // card a player reads every single night.
    for (const days of [0, -3]) {
      const card = wrapDay(facts({ rentInDays: days, balanceMinor: 900_000 }));
      const kinds = card.lines.map((l) => l.kind);
      expect(kinds, `rentInDays ${days}`).toContain('rent-today');
      expect(kinds).not.toContain('rent-near');
    }
  });

  it('still says how short they are when rent is overdue', () => {
    const card = wrapDay(facts({ rentInDays: -1, balanceMinor: 1, rentMinor: 120_000 }));
    expect(card.lines.map((l) => l.kind)).toContain('rent-short');
  });

  it('WILL NOT CALL A DAY GOOD WHEN RENT CANNOT BE PAID', () => {
    // A profitable day that still cannot pay the rent is not a good day, and
    // a card that says it is has lied to the player about the one number
    // that can end their game.
    const card = wrapDay(facts({ rentInDays: 1, balanceMinor: 100, rentMinor: 120_000 }));
    expect(card.mood).toBe('tight');
  });

  it('calls a day good when coins were put by and work was done', () => {
    expect(wrapDay(facts()).mood).toBe('good');
  });

  it('calls a quiet day steady', () => {
    const nothing = facts({ choresDone: 0, friendsSeen: 0, xpGained: 0 });
    expect(wrapDay({ ...nothing, ledger: [] }).mood).toBe('steady');
  });
});

describe('the card can actually be read out', () => {
  it('HAS WORDS FOR EVERY LINE THE SIM CAN PRODUCE', () => {
    // The sim decides what the card says and content says it. Nothing but a
    // test keeps the two lists in step, and a line with no copy is a blank
    // row on the one screen a player sees every single day.
    const every: DayFacts = facts({
      choresDone: 3,
      friendsSeen: 2,
      xpGained: 10,
      nights: { count: 4, lastDay: DAY },
      rentInDays: 1,
      balanceMinor: 1,
      rentMinor: 120_000,
    });
    const short = wrapDay(every).lines.map((line) => line.kind);
    const flush = wrapDay(facts({ rentInDays: 1, balanceMinor: 900_000 })).lines.map((l) => l.kind);
    const poor = wrapDay({ ...facts(), ledger: facts().ledger.filter((t) => t.kind !== 'earn') });

    const seen = new Set<string>([...short, ...flush, ...poor.lines.map((l) => l.kind)]);
    expect(seen.size).toBeGreaterThan(8);
    for (const kind of seen) {
      expect(LIGHTS_OUT_KINDS, `no copy for "${kind}"`).toContain(kind);
      expect(
        lightsOutLine(kind as LightsOutKind, {
          amountMinor: 100,
          count: 1,
          days: 2,
          level: 3,
          note: 'a lamp',
        }).length,
      ).toBeGreaterThan(4);
    }
  });
});
