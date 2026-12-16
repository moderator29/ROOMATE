import { describe, expect, it } from 'vitest';
import {
  biggestSpend,
  contacts,
  dailyBurn,
  daysOfRunway,
  filterLedger,
  groupByDay,
  isIncoming,
  isKnownContact,
  ledgerSince,
  newestFirst,
  searchLedger,
  sentOnDay,
  spendByKind,
  spentOnDay,
  totals,
} from './history.js';
import { credit, debit, openWallet, transfer, type Wallet } from './wallet.js';
import { deposit, openSavings } from './banking.js';

/** A wallet with a week of life in it, built only through the wallet's own API. */
function lived(): Wallet {
  let wallet = openWallet('pebble', 100_000, { day: 1, minuteOfDay: 480 });
  const steps: readonly [number, number, 'in' | 'out', string][] = [
    [1, 540, 'in', 'Swept the stairs'],
    [1, 700, 'out', 'Instant noodles'],
    [2, 480, 'out', 'Bus fare'],
    [2, 900, 'in', 'Fixed the tap'],
    [3, 300, 'out', 'A very good lamp'],
  ];
  const amounts = [4_500, 3_500, 1_200, 6_000, 42_000];
  steps.forEach(([day, minuteOfDay, way, note], i) => {
    const amount = amounts[i] ?? 0;
    const move =
      way === 'in'
        ? credit(wallet, amount, 'earn', note, { day, minuteOfDay })
        : debit(wallet, amount, 'spend', note, { day, minuteOfDay });
    if (!move.ok) throw new Error(`step ${i} refused: ${move.reason}`);
    wallet = move.wallet;
  });
  return wallet;
}

describe('which way the money went', () => {
  it('counts earnings, money received and refunds as coming in', () => {
    expect(isIncoming('earn')).toBe(true);
    expect(isIncoming('transfer-in')).toBe(true);
    expect(isIncoming('refund')).toBe(true);
  });

  it('counts spending, rent, bills and money sent as going out', () => {
    expect(isIncoming('spend')).toBe(false);
    expect(isIncoming('rent')).toBe(false);
    expect(isIncoming('bill')).toBe(false);
    expect(isIncoming('transfer-out')).toBe(false);
  });
});

describe('the three tabs', () => {
  const ledger = lived().ledger;

  it('shows everything on All', () => {
    expect(filterLedger(ledger, 'all')).toHaveLength(ledger.length);
  });

  it('splits In and Out with nothing lost between them', () => {
    const inside = filterLedger(ledger, 'in').length;
    const outside = filterLedger(ledger, 'out').length;
    expect(inside + outside).toBe(ledger.length);
  });

  it('PUTS EACH LINE ON THE RIGHT SIDE, not merely on one side', () => {
    // A count that only adds up passes for an inverted `isIncoming` too.
    for (const txn of filterLedger(ledger, 'in')) {
      expect(isIncoming(txn.kind), `${txn.note} is not money coming in`).toBe(true);
    }
    for (const txn of filterLedger(ledger, 'out')) {
      expect(isIncoming(txn.kind), `${txn.note} is not money going out`).toBe(false);
    }
  });
});

describe('the totals strip', () => {
  it('adds up what came in and what went out', () => {
    const t = totals(lived().ledger);
    // The float the wallet opened with is a ledger entry like any other.
    expect(t.inMinor).toBe(110_500);
    expect(t.outMinor).toBe(46_700);
    expect(t.netMinor).toBe(63_800);
    expect(t.count).toBe(6);
  });

  it('AGREES WITH THE BALANCE', () => {
    // If the strip and the balance can disagree, the screen is lying about
    // the player's money, which is the one thing it may never do.
    const wallet = lived();
    expect(totals(wallet.ledger).netMinor).toBe(wallet.balanceMinor);
  });

  it('is all zero for a wallet nothing has happened to', () => {
    expect(totals([])).toEqual({ inMinor: 0, outMinor: 0, netMinor: 0, count: 0 });
  });
});

describe('days', () => {
  const groups = groupByDay(lived().ledger);

  it('puts the newest day first', () => {
    expect(groups.map((g) => g.day)).toEqual([3, 2, 1]);
  });

  it('keeps every entry, and only once', () => {
    expect(groups.reduce((n, g) => n + g.entries.length, 0)).toBe(6);
  });

  it('reads downwards into the past within a day too', () => {
    const dayOne = groups.find((g) => g.day === 1);
    expect(dayOne?.entries.map((e) => e.minuteOfDay)).toEqual([700, 540, 480]);
  });

  it('gives each day its own total', () => {
    expect(groups.find((g) => g.day === 2)?.totals.netMinor).toBe(4_800);
  });

  it('knows what left the wallet on one day', () => {
    expect(spentOnDay(lived().ledger, 2)).toBe(1_200);
    expect(spentOnDay(lived().ledger, 9)).toBe(0);
  });

  it('COUNTS ONLY SENDS FOR THE DAILY CAP, not rent and shopping', () => {
    // The cap is about sending coins to other players. Counting the week's
    // shopping refused a five-coin send on rent day and blamed the player.
    const wallet = lived();
    expect(spentOnDay(wallet.ledger, 3)).toBe(42_000);
    expect(sentOnDay(wallet.ledger, 3)).toBe(0);

    const sent = transfer(wallet, openWallet('tinroof'), 900, 'Taxi', { day: 3, minuteOfDay: 800 });
    if (!sent.ok) throw new Error('should have sent');
    expect(sentOnDay(sent.from.ledger, 3)).toBe(900);
  });

  it('reads the ledger backwards for a list a player scrolls', () => {
    const newest = newestFirst(lived().ledger);
    expect(newest[0]?.note).toBe('A very good lamp');
    for (let i = 1; i < newest.length; i += 1) {
      const before = newest[i - 1];
      const after = newest[i];
      if (before === undefined || after === undefined) continue;
      expect(before.day * 10_000 + before.minuteOfDay).toBeGreaterThanOrEqual(
        after.day * 10_000 + after.minuteOfDay,
      );
    }
  });
});

describe('finding a line again', () => {
  it('searches what it was for', () => {
    expect(searchLedger(lived().ledger, 'noodle')).toHaveLength(1);
  });

  it('searches who it was with', () => {
    const sent = transfer(openWallet('pebble', 9_000), openWallet('tinroof'), 500, 'Taxi');
    if (!sent.ok) throw new Error('should have sent');
    expect(searchLedger(sent.from.ledger, 'TINROOF')).toHaveLength(1);
  });

  it('returns nothing for an empty search rather than everything', () => {
    expect(searchLedger(lived().ledger, '  ')).toEqual([]);
  });

  it('takes a slice of recent days', () => {
    expect(ledgerSince(lived().ledger, 3, 2)).toHaveLength(3);
  });
});

describe('who the player deals with', () => {
  it('gathers both directions under one name', () => {
    const sent = transfer(openWallet('pebble', 9_000), openWallet('tinroof'), 500, 'Taxi');
    if (!sent.ok) throw new Error('should have sent');
    const back = transfer(sent.to, sent.from, 200, 'Change');
    if (!back.ok) throw new Error('should have sent back');

    const list = contacts(back.to.ledger);
    expect(list).toHaveLength(1);
    expect(list[0]?.username).toBe('tinroof');
    expect(list[0]?.sentMinor).toBe(500);
    expect(list[0]?.receivedMinor).toBe(200);
    expect(list[0]?.times).toBe(2);
  });

  it('leaves out lines with nobody on them', () => {
    expect(contacts(lived().ledger)).toEqual([]);
  });

  it('knows a stranger from someone the player has dealt with', () => {
    const sent = transfer(openWallet('pebble', 9_000), openWallet('tinroof'), 500, 'Taxi');
    if (!sent.ok) throw new Error('should have sent');
    expect(isKnownContact(sent.from.ledger, 'tinroof')).toBe(true);
    expect(isKnownContact(sent.from.ledger, 'hatch')).toBe(false);
  });
});

describe('the few insights worth showing', () => {
  it('names the dearest thing that left the wallet', () => {
    expect(biggestSpend(lived().ledger)?.note).toBe('A very good lamp');
  });

  it('has nothing to name when nothing was spent', () => {
    expect(biggestSpend([])).toBeUndefined();
  });

  it('sorts spending by kind, dearest kind first', () => {
    const byKind = spendByKind(lived().ledger);
    expect(byKind[0]?.kind).toBe('spend');
    expect(byKind[0]?.amountMinor).toBe(46_700);
  });

  it('works out the daily rate, never rounding it up', () => {
    expect(dailyBurn(lived().ledger, 3, 3)).toBe(Math.floor(46_700 / 3));
  });

  it('never counts coins put in the Stash as spent: saving does not shorten the runway', () => {
    const saved = deposit(lived(), openSavings('pebble'), 20_000, { day: 3, minuteOfDay: 600 });
    if (!saved.ok) throw new Error(saved.reason);
    expect(dailyBurn(saved.wallet.ledger, 3, 3)).toBe(Math.floor(46_700 / 3));
    expect(spentOnDay(saved.wallet.ledger, 3)).toBe(42_000);
  });

  it('turns a rate into days of runway', () => {
    expect(daysOfRunway(10_000, 2_500)).toBe(4);
    expect(daysOfRunway(10_000, 3_000)).toBe(3);
  });

  it('says a wallet lasts forever when nothing is going out', () => {
    expect(daysOfRunway(10_000, 0)).toBe(Number.POSITIVE_INFINITY);
  });
});
