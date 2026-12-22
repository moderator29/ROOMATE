/**
 * The purse's rules with the clock passed in: what a press costs or pays,
 * and everything a hostile or a clumsy client can do about it.
 */

import { describe, expect, it } from 'vitest';
import {
  CHORES,
  CLOCK,
  DAY_CHORE_TARGET,
  MARKET_ROW_MARKET,
  PURSE,
  PURSE_SERVER,
  VENUES,
  WEAR_SLOTS,
  buyable,
  coins,
  onSale,
} from '@roomate/content';
import {
  ledgerBalances,
  priceAt,
  priceOf,
  STARTER_PURSE_RULES,
  type PurseRules,
} from '@roomate/sim';
import { PURSE_WEAR_SLOTS, type PurseIntent } from '@roomate/shared';
import {
  balanceOf,
  decideClaimLocal,
  decideIntent,
  decideJarPay,
  jarPaymentsOf,
  decideSeenChore,
  decideSeenDay,
  decideTakeOff,
  decideWear,
  entriesOf,
  ledgerSum,
  openRecord,
  purseSimDay,
  viewOf,
  wornOf,
  type PurseRecord,
} from './ledger.js';
import { parseRecord } from './store.js';

const NOW = Date.parse('2026-12-22T10:00:00Z');

function price(itemId: string): number {
  const item = buyable(itemId);
  if (item === undefined) throw new Error(`the catalogue has no ${itemId}`);
  return item.priceMinor;
}

const NOODLES = 'instant-noodles';
const CAP = 'flat-cap';
const HEADPHONES = 'good-headphones';

/** Rules with round numbers, so a test reads as arithmetic. */
const RULES: PurseRules = {
  spend: {
    fare: (ask) => ({ ok: true, amountMinor: coins(10) * ask.count, label: 'Fare' }),
    broken: () => ({ ok: true, amountMinor: -500, label: 'A rule gone wrong' }),
    fraction: () => ({ ok: true, amountMinor: 0.5, label: 'Half a minor unit' }),
  },
  earn: {
    chore: () => ({ ok: true, amountMinor: coins(45), label: 'Chore' }),
    daily: (ask) => ({
      ok: true,
      amountMinor: coins(60),
      label: 'Daily',
      onceKey: `daily:${ask.dayKey}`,
    }),
  },
};

function spend(intentId: string, type: string, id = type, count?: number): PurseIntent {
  return {
    intentId,
    kind: 'spend',
    what: { type, id, ...(count === undefined ? {} : { count }) },
  };
}

const buy = (intentId: string, itemId: string, count?: number): PurseIntent =>
  spend(intentId, 'item', itemId, count);

function earn(intentId: string, type: string, id = type): PurseIntent {
  return { intentId, kind: 'earn', what: { type, id } };
}

/** Apply a decision the way the service does, and insist it wrote. */
function after(record: PurseRecord, intent: PurseIntent, now = NOW): PurseRecord {
  const decision = decideIntent(record, intent, RULES, now);
  if (decision.next === undefined) throw new Error('expected a write');
  return decision.next;
}

const fresh = (): PurseRecord => openRecord('u_test-player', NOW);

/** A purse with the claim's cap in it, for buying more than 320 Coin of things. */
function rich(): PurseRecord {
  const claimed = decideClaimLocal(
    fresh(),
    { intentId: 'claim-rich', statedMinor: PURSE_SERVER.claimCapMinor },
    NOW,
    true,
  ).next;
  if (claimed === undefined) throw new Error('expected a write');
  return claimed;
}

/** A purse that already owns these, the way the one-time claim leaves it. */
function owning(itemIds: readonly string[]): PurseRecord {
  const claimed = decideClaimLocal(
    fresh(),
    {
      intentId: 'claim-owning',
      statedMinor: PURSE.start,
      owned: itemIds.map((itemId) => ({ itemId, count: 1 })),
    },
    NOW,
    true,
  ).next;
  if (claimed === undefined) throw new Error('expected a write');
  return claimed;
}

/** Everything that must be true of a record whatever was done to it. */
function sound(record: PurseRecord): void {
  const wallet = record.till.holdings.wallet;
  expect(record.marks).toHaveLength(wallet.ledger.length);
  expect(ledgerBalances(wallet)).toBe(true);
  expect(ledgerSum(record)).toBe(wallet.balanceMinor);
  expect(wallet.balanceMinor).toBeGreaterThanOrEqual(0);
}

describe('a new purse', () => {
  it('opens with the starting balance as its first ledger line', () => {
    const record = fresh();
    expect(balanceOf(record)).toBe(PURSE.start);
    expect(entriesOf(record)).toMatchObject([{ kind: 'open', amountMinor: PURSE.start }]);
    sound(record);
  });
});

describe('buying from the catalogue', () => {
  it('takes the catalogue price and gives the thing in the same write, with a receipt', () => {
    const decision = decideIntent(fresh(), buy('press-0001', NOODLES, 2), RULES, NOW);
    const paid = price(NOODLES) * 2;
    expect(decision.answer).toMatchObject({
      ok: true,
      replayed: false,
      balanceMinor: PURSE.start - paid,
      owned: { [NOODLES]: 2 },
      entry: { kind: 'spend', type: 'item', id: NOODLES, count: 2, amountMinor: -paid },
      receipt: { intentId: 'press-0001', itemId: NOODLES, count: 2, paidMinor: paid },
    });
    expect(decision.next?.version).toBe(2);
    if (decision.next !== undefined) sound(decision.next);
  });

  it('answers a repeated press with the first answer and writes nothing', () => {
    const bought = after(fresh(), buy('press-0001', NOODLES));
    const again = decideIntent(bought, buy('press-0001', NOODLES), RULES, NOW + 5000);
    expect(again.next).toBeUndefined();
    expect(again.answer).toMatchObject({
      ok: true,
      replayed: true,
      balanceMinor: balanceOf(bought),
      receipt: { intentId: 'press-0001' },
    });
  });

  it('refuses an id reused for a different thing rather than replaying the wrong receipt', () => {
    const bought = after(fresh(), buy('press-0001', NOODLES));
    for (const other of [
      buy('press-0001', 'good-coffee'),
      buy('press-0001', NOODLES, 2),
      earn('press-0001', 'chore'),
      spend('press-0001', 'fare'),
    ]) {
      const decision = decideIntent(bought, other, RULES, NOW);
      expect(decision.next).toBeUndefined();
      expect(decision.answer).toMatchObject({ ok: false, code: 'mismatch' });
    }
  });

  it('refuses what the purse cannot afford, says by how much, and changes nothing', () => {
    const count = Math.floor(PURSE.start / price(NOODLES)) + 1;
    const refused = decideIntent(fresh(), buy('press-0001', NOODLES, count), RULES, NOW);
    expect(refused.next).toBeUndefined();
    expect(refused.answer).toEqual({
      ok: false,
      code: 'short',
      balanceMinor: PURSE.start,
      shortByMinor: price(NOODLES) * count - PURSE.start,
    });
  });

  it('refuses a thing nobody sells, and a thing in the catalogue that is not on sale', () => {
    expect(decideIntent(fresh(), buy('press-0001', 'yacht'), RULES, NOW).answer).toMatchObject({
      ok: false,
      code: 'unknown',
    });
    // The cap is in the catalogue and has no model yet, so no shop sells it.
    expect(buyable(CAP)).toBeDefined();
    expect(onSale(CAP)).toBe(false);
    const refused = decideIntent(rich(), buy('press-0002', CAP), RULES, NOW);
    expect(refused.next).toBeUndefined();
    expect(refused.answer).toMatchObject({ ok: false, code: 'unknown' });
  });
});

describe('buying at a venue', () => {
  it("charges the venue's own price, the one the shelf shows, and refuses a venue nobody runs", () => {
    const venue = VENUES.find((candidate) => candidate.priceMultiplier !== 1);
    if (venue === undefined) throw new Error('no venue with a price of its own');
    const shown = priceOf(NOODLES, venue.priceMultiplier);
    expect(shown).not.toBe(price(NOODLES));
    const at = (intentId: string, venueId: unknown): PurseIntent => ({
      intentId,
      kind: 'spend',
      what: { type: 'item', id: NOODLES, params: { venueId: venueId as string } },
    });
    const bought = decideIntent(fresh(), at('press-0001', venue.id), RULES, NOW);
    expect(bought.answer).toMatchObject({
      ok: true,
      balanceMinor: PURSE.start - (shown ?? 0),
      receipt: { unitPriceMinor: shown },
    });
    for (const venueId of ['the-moon', 7, true]) {
      const refused = decideIntent(fresh(), at('press-0002', venueId), RULES, NOW);
      expect(refused.next).toBeUndefined();
      expect(refused.answer).toMatchObject({ ok: false, code: 'unknown' });
    }
  });

  it('prices a market stall through the same function, and refuses two sellers at once', () => {
    const stall = MARKET_ROW_MARKET.stalls[0];
    if (stall === undefined) throw new Error('the market has no stalls');
    const shown = priceAt(NOODLES, { kind: 'stall', id: stall.id });
    const bought = decideIntent(
      fresh(),
      {
        intentId: 'press-0001',
        kind: 'spend',
        what: { type: 'item', id: NOODLES, params: { stallId: stall.id } },
      },
      RULES,
      NOW,
    );
    expect(bought.answer).toMatchObject({ ok: true, receipt: { unitPriceMinor: shown } });
    const both = decideIntent(
      fresh(),
      {
        intentId: 'press-0002',
        kind: 'spend',
        what: { type: 'item', id: NOODLES, params: { stallId: stall.id, venueId: 'x' } },
      },
      RULES,
      NOW,
    );
    expect(both.answer).toMatchObject({ ok: false, code: 'unknown' });
  });
});

describe('other spending', () => {
  it('takes what the rule names and gives nothing to own', () => {
    const record = after(fresh(), spend('press-0001', 'fare', 'route-7', 3));
    expect(balanceOf(record)).toBe(PURSE.start - coins(30));
    expect(viewOf(record).owned).toEqual({});
    sound(record);
  });

  it('refuses a type with no rule', () => {
    expect(decideIntent(fresh(), spend('press-0001', 'yacht'), RULES, NOW).answer).toMatchObject({
      ok: false,
      code: 'unknown',
    });
  });

  it('will not let a broken rule mint coins or write a fraction of one', () => {
    for (const type of ['broken', 'fraction']) {
      const decision = decideIntent(fresh(), spend('press-0001', type), RULES, NOW);
      expect(decision.next).toBeUndefined();
      expect(decision.answer).toMatchObject({ ok: false, code: 'invalid' });
    }
  });

  it('cannot be spent as an earning, or earned as a spend', () => {
    expect(decideIntent(fresh(), earn('press-0001', 'fare'), RULES, NOW).answer).toMatchObject({
      code: 'unknown',
    });
    expect(decideIntent(fresh(), spend('press-0001', 'chore'), RULES, NOW).answer).toMatchObject({
      code: 'unknown',
    });
    // Nothing can be earned by naming a catalogue item.
    expect(
      decideIntent(fresh(), earn('press-0002', 'item', NOODLES), RULES, NOW).answer,
    ).toMatchObject({
      code: 'unknown',
    });
  });
});

describe('earning', () => {
  it('pays what the rule names', () => {
    const record = after(fresh(), earn('press-0001', 'chore'));
    expect(balanceOf(record)).toBe(PURSE.start + coins(45));
    sound(record);
  });

  it('pays a once-only earning once, however many presses ask', () => {
    const paid = after(fresh(), earn('press-0001', 'daily'));
    const second = decideIntent(paid, earn('press-0002', 'daily'), RULES, NOW + 60_000);
    expect(second.next).toBeUndefined();
    expect(second.answer).toMatchObject({ ok: false, code: 'done-already' });
    // Tomorrow is another key.
    const tomorrow = decideIntent(paid, earn('press-0003', 'daily'), RULES, NOW + 86_400_000);
    expect(tomorrow.answer.ok).toBe(true);
  });

  it('stops paying past the hourly ceiling, and pays again an hour on', () => {
    let record = fresh();
    let paid = 0;
    for (let i = 0; i < 100; i += 1) {
      const decision = decideIntent(record, earn(`press-${String(1000 + i)}`, 'chore'), RULES, NOW);
      if (decision.next === undefined) {
        expect(decision.answer).toMatchObject({ ok: false, code: 'limit' });
        break;
      }
      record = decision.next;
      paid += coins(45);
    }
    expect(paid).toBeLessThanOrEqual(PURSE_SERVER.earnPerHourMinor);
    expect(paid).toBeGreaterThan(PURSE_SERVER.earnPerHourMinor - coins(45));
    expect(balanceOf(record)).toBe(PURSE.start + paid);
    const later = decideIntent(record, earn('press-late', 'chore'), RULES, NOW + 3_600_001);
    expect(later.answer.ok).toBe(true);
  });
});

describe('the ledger', () => {
  it('always adds up, every line carries the balance after it, and it pages', () => {
    let record = fresh();
    record = after(record, earn('press-0001', 'chore'));
    record = after(record, buy('press-0002', NOODLES));
    record = after(record, spend('press-0003', 'fare', 'route-7', 3));
    sound(record);
    let running = 0;
    for (const entry of entriesOf(record)) {
      running += entry.amountMinor;
      expect(entry.balanceMinor).toBe(running);
    }
    const view = viewOf(record);
    expect(view.entries.map((entry) => entry.intentId)).toEqual([
      'press-0003',
      'press-0002',
      'press-0001',
      'open-u_test-player',
    ]);
    expect(view.entriesTotal).toBe(4);
    expect(view.lines).toMatchObject([{ itemId: NOODLES, count: 1, place: 'carried' }]);
    // The page before the newest two.
    expect(viewOf(record, 2, 2).entries.map((entry) => entry.intentId)).toEqual([
      'press-0001',
      'open-u_test-player',
    ]);
    expect(viewOf(record, 4).entries).toEqual([]);
  });
});

describe('the one-time claim of a browser balance', () => {
  it('puts what the browser held in place of the starting balance', () => {
    const decision = decideClaimLocal(
      fresh(),
      { intentId: 'claim-0001', statedMinor: coins(900) },
      NOW,
      true,
    );
    expect(decision.next?.claimedLocal).toBe(true);
    expect(decision.answer).toMatchObject({ ok: true, balanceMinor: coins(900) });
    if (decision.next !== undefined) sound(decision.next);
    // A player who had spent down to less than the start is not topped up.
    const less = decideClaimLocal(
      fresh(),
      { intentId: 'claim-0001', statedMinor: coins(15) },
      NOW,
      true,
    );
    expect(less.answer.balanceMinor).toBe(coins(15));
    if (less.next !== undefined) sound(less.next);
  });

  it('grants no more than the cap, and writes down what was stated', () => {
    const decision = decideClaimLocal(
      fresh(),
      { intentId: 'claim-0001', statedMinor: coins(9_999_999) },
      NOW,
      true,
    );
    expect(decision.answer.balanceMinor).toBe(PURSE_SERVER.claimCapMinor);
    const entry = decision.next === undefined ? undefined : entriesOf(decision.next).at(-1);
    expect(entry).toMatchObject({ kind: 'claim-local' });
    expect(entry?.label).toContain(String(coins(9_999_999)));
    expect(entry?.label).toContain(String(PURSE_SERVER.claimCapMinor));
  });

  it('cannot be made twice, and a repeat of the same press writes nothing', () => {
    const claimed = decideClaimLocal(
      fresh(),
      { intentId: 'claim-0001', statedMinor: coins(900) },
      NOW,
      true,
    ).next;
    if (claimed === undefined) throw new Error('expected a write');
    const repeat = decideClaimLocal(
      claimed,
      { intentId: 'claim-0001', statedMinor: coins(5000) },
      NOW,
      true,
    );
    expect(repeat.next).toBeUndefined();
    expect(repeat.answer).toMatchObject({ ok: true, replayed: true, balanceMinor: coins(900) });
    const second = decideClaimLocal(
      claimed,
      { intentId: 'claim-0002', statedMinor: coins(5000) },
      NOW,
      true,
    );
    expect(second.next).toBeUndefined();
    expect(second.answer).toEqual({ ok: false, code: 'claimed', balanceMinor: coins(900) });
  });

  it('is used up even when the browser held exactly the starting balance', () => {
    const same = decideClaimLocal(
      fresh(),
      { intentId: 'claim-0001', statedMinor: PURSE.start },
      NOW,
      true,
    );
    expect(same.answer).toMatchObject({ ok: true, balanceMinor: PURSE.start });
    expect(same.next?.claimedLocal).toBe(true);
    if (same.next === undefined) return;
    sound(same.next);
    expect(
      decideClaimLocal(same.next, { intentId: 'claim-0002', statedMinor: coins(5000) }, NOW, true)
        .answer,
    ).toMatchObject({
      ok: false,
      code: 'claimed',
    });
  });

  it('keeps what was earned and spent on the server before the claim', () => {
    const earned = after(fresh(), earn('press-0001', 'chore'));
    const claimed = decideClaimLocal(
      earned,
      { intentId: 'claim-0001', statedMinor: coins(1000) },
      NOW,
      true,
    );
    expect(claimed.answer.balanceMinor).toBe(coins(1000) + coins(45));
    // Never below nothing, however little the browser says it held.
    const spent = after(fresh(), spend('press-0001', 'fare', 'route-7', 31));
    const emptied = decideClaimLocal(spent, { intentId: 'claim-0001', statedMinor: 0 }, NOW, true);
    expect(emptied.answer.balanceMinor).toBe(0);
    if (emptied.next !== undefined) sound(emptied.next);
  });
});

describe('the claim carries the wardrobe', () => {
  const claim = {
    intentId: 'claim-0001',
    statedMinor: coins(400),
    owned: [
      { itemId: CAP, count: 1, worn: true },
      { itemId: CAP, count: 5 },
      { itemId: HEADPHONES, count: 1, worn: true },
      { itemId: NOODLES, count: 500 },
      { itemId: 'solid-gold-yacht', count: 1 },
    ],
  };

  it('keeps what the catalogue sells, one of a thing owned once, and what was worn', () => {
    const done = decideClaimLocal(
      fresh(),
      {
        ...claim,
        owned: claim.owned.map((line) => ({ ...line, count: Math.min(line.count, 99) })),
      },
      NOW,
      true,
    );
    if (done.next === undefined) throw new Error('expected a write');
    const view = viewOf(done.next);
    // One cap however many were stated; noodles held to the most a line may carry; no yacht.
    expect(view.owned).toEqual({
      [CAP]: 1,
      [HEADPHONES]: 1,
      [NOODLES]: PURSE_SERVER.claimCountPerLine,
    });
    // Two things for one head: the first is worn, the second is carried.
    expect(view.worn).toEqual({ head: CAP });
    expect(view.balanceMinor).toBe(coins(400));
    expect(entriesOf(done.next).at(-1)?.label).toContain('things 3 of 5');
    // Carried over, not bought: nothing was paid for any of it.
    expect(view.lines.every((line) => line.paidMinor === 0)).toBe(true);
    sound(done.next);
  });

  it('is refused, and not used up, while the server has it switched off', () => {
    const shut = decideClaimLocal(
      fresh(),
      { intentId: 'claim-0001', statedMinor: coins(400) },
      NOW,
      false,
    );
    expect(shut.next).toBeUndefined();
    expect(shut.answer).toEqual({ ok: false, code: 'not-open', balanceMinor: PURSE.start });
    const later = decideClaimLocal(
      fresh(),
      { intentId: 'claim-0001', statedMinor: coins(400) },
      NOW,
      true,
    );
    expect(later.answer).toMatchObject({ ok: true, balanceMinor: coins(400) });
  });
});

describe('work the server pays for', () => {
  const SIM_DAY = CLOCK.secondsPerSimHour * 24 * 1000;
  const shift = (
    runId: string,
    id = 'hall-porter',
    params?: Record<string, number>,
  ): PurseIntent => ({
    intentId: runId,
    kind: 'earn',
    what: { type: 'shift', id, ...(params === undefined ? {} : { params }) },
  });
  const work = (record: PurseRecord, intent: PurseIntent, now = NOW) =>
    decideIntent(record, intent, STARTER_PURSE_RULES, now);
  const worked = (record: PurseRecord, intent: PurseIntent, now = NOW): PurseRecord => {
    const decision = work(record, intent, now);
    if (decision.next === undefined) throw new Error('expected a write');
    return decision.next;
  };

  it('pays one run once, with the wage on its card whatever score came with it', () => {
    const paid = worked(fresh(), shift('run-00000001', 'hall-porter', { score: 1_000_000 }));
    expect(balanceOf(paid)).toBe(PURSE.start + coins(210));
    sound(paid);
    const again = work(paid, shift('run-00000001'), NOW + 5000);
    expect(again.next).toBeUndefined();
    expect(again.answer).toMatchObject({ ok: true, replayed: true, balanceMinor: balanceOf(paid) });
    // The same run handed in for a better job is not that run.
    expect(work(paid, shift('run-00000001', 'night-counter')).answer).toMatchObject({
      ok: false,
      code: 'mismatch',
    });
  });

  it('holds a day to two by its own clock, so a device that says it is tomorrow gets nothing', () => {
    let record = worked(fresh(), shift('run-00000001'));
    record = worked(record, shift('run-00000002', 'crate-sort'));
    const claim = shift('run-00000003', 'night-counter', { day: 9 });
    expect(work(record, claim, NOW + 60_000).answer).toMatchObject({ ok: false, code: 'limit' });
    expect(work(record, claim, NOW + SIM_DAY - 1).answer).toMatchObject({ code: 'limit' });
    expect(work(record, claim, NOW + SIM_DAY).answer).toMatchObject({ ok: true });
  });

  it('counts rungs from what it has settled itself', () => {
    let record = fresh();
    for (let day = 0; day < 5; day += 1) {
      record = worked(record, shift(`run-0000000${String(day)}`), NOW + day * SIM_DAY);
    }
    const sixth = work(record, shift('run-00000009'), NOW + 5 * SIM_DAY).answer;
    expect(sixth).toMatchObject({ ok: true, entry: { amountMinor: coins(225) } });
  });
});

describe('wearing', () => {
  it('carries every slot the catalogue has, in its order, and is ahead of it only by outer', () => {
    const catalogue: readonly string[] = WEAR_SLOTS;
    const shared = PURSE_WEAR_SLOTS.filter((slot) => slot !== 'outer' || catalogue.includes(slot));
    expect(shared).toEqual(catalogue);
  });

  it('puts on only what is owned, one thing to a slot, and takes it off again', () => {
    expect(decideWear(fresh(), CAP, NOW).answer).toEqual({
      ok: false,
      code: 'not-owned',
      worn: {},
    });
    expect(decideWear(fresh(), 'yacht', NOW).answer).toMatchObject({ ok: false, code: 'unknown' });
    // Noodles are owned and are not a thing anybody wears.
    const fed = after(fresh(), buy('press-0001', NOODLES));
    expect(decideWear(fed, NOODLES, NOW).answer).toMatchObject({ ok: false, code: 'unknown' });

    // Not on sale, so not bought: carried over from an old save, as a wardrobe is.
    const record = owning([CAP, HEADPHONES]);
    const on = decideWear(record, CAP, NOW);
    expect(on.answer).toEqual({ ok: true, worn: { head: CAP } });
    if (on.next === undefined) throw new Error('expected a write');
    // Asking again changes nothing and writes nothing.
    expect(decideWear(on.next, CAP, NOW).next).toBeUndefined();
    // The headphones go on the same head: the cap comes off, and is still owned.
    const swapped = decideWear(on.next, HEADPHONES, NOW);
    expect(swapped.answer).toEqual({ ok: true, worn: { head: HEADPHONES } });
    if (swapped.next === undefined) throw new Error('expected a write');
    expect(viewOf(swapped.next).owned).toMatchObject({ [CAP]: 1, [HEADPHONES]: 1 });
    sound(swapped.next);

    const off = decideTakeOff(swapped.next, 'head', NOW);
    expect(off.answer).toEqual({ ok: true, worn: {} });
    if (off.next === undefined) throw new Error('expected a write');
    expect(wornOf(off.next)).toEqual({});
    expect(decideTakeOff(off.next, 'head', NOW).answer).toMatchObject({
      ok: false,
      code: 'not-worn-there',
    });
  });
});

describe('starting over', () => {
  const DAY = 36 * 60_000;
  const FIRST = 'a1a1a1a1a1a1a1a1';
  const SECOND = 'b2b2b2b2b2b2b2b2';
  const bonus = (intentId: string, id: string, life?: string): PurseIntent => ({
    intentId,
    kind: 'earn',
    what: { type: 'day-bonus', id, ...(life === undefined ? {} : { params: { life } }) },
  });
  const ask = (record: PurseRecord, intent: PurseIntent, now: number) => {
    const decided = decideIntent(record, intent, STARTER_PURSE_RULES, now);
    return {
      said: decided.answer.ok ? 'paid' : decided.answer.code,
      record: decided.next ?? record,
    };
  };

  it('day 1 comes round again and is paid again, but not in the same day of the purse', () => {
    const once = ask(fresh(), bonus('bonus-press-1', 'day-1', FIRST), NOW);
    expect(once.said).toBe('paid');
    expect(ask(once.record, bonus('bonus-press-2', 'day-1', SECOND), NOW + 1).said).toBe('limit');
    const next = ask(once.record, bonus('bonus-press-2', 'day-1', SECOND), NOW + DAY);
    expect(next.said).toBe('paid');
    // The same life's same day is still one day, whichever device asks.
    expect(ask(next.record, bonus('bonus-press-3', 'day-1', SECOND), NOW + 2 * DAY).said).toBe(
      'done-already',
    );
    expect(ask(next.record, bonus('bonus-press-4', 'day-1', FIRST), NOW + 2 * DAY).said).toBe(
      'done-already',
    );
  });

  it('the server gives each life its number, once, when it is first paid', () => {
    let record = fresh();
    expect(record.lives).toEqual([]);
    record = ask(record, bonus('bonus-press-1', 'day-1', FIRST), NOW).record;
    // A refusal writes nothing, so a life nobody was paid for is not kept.
    record = ask(record, bonus('bonus-press-2', 'day-1', SECOND), NOW + 1).record;
    expect(record.lives).toEqual([{ number: 2, mark: FIRST, at: NOW }]);
    record = ask(record, bonus('bonus-press-3', 'day-2', FIRST), NOW + DAY).record;
    record = ask(record, bonus('bonus-press-4', 'day-1', SECOND), NOW + 2 * DAY).record;
    expect(record.lives.map((life) => [life.number, life.mark])).toEqual([
      [2, FIRST],
      [3, SECOND],
    ]);
    expect(record.onceKeys).toEqual([
      'day-bonus:life-2:day-1',
      'day-bonus:life-2:day-2',
      'day-bonus:life-3:day-1',
    ]);
  });

  it('a purse from before lives were counted keeps its days: none is paid twice', () => {
    const stored = JSON.parse(JSON.stringify(fresh())) as Record<string, unknown>;
    delete stored['lives'];
    const old = parseRecord({ ...stored, onceKeys: ['day-bonus:day-5'] });
    expect(ask(old, bonus('bonus-press-1', 'day-5'), NOW).said).toBe('done-already');
    expect(ask(old, bonus('bonus-press-2', 'day-6'), NOW).said).toBe('paid');
  });

  it('refuses a life that is not a mark, and writes nothing', () => {
    const record = fresh();
    for (const life of ['life-2', '', 'A1A1A1A1A1A1A1A1']) {
      const asked = ask(record, bonus('bonus-press-1', 'day-1', life), NOW);
      expect(asked.said).toBe('invalid');
      expect(asked.record).toBe(record);
    }
  });

  it('forgets the oldest marks and never gives a number twice', () => {
    let record = fresh();
    const mark = (n: number): string => n.toString(16).padStart(16, '0');
    for (let n = 0; n < PURSE_SERVER.livesKept + 5; n += 1) {
      record = ask(
        record,
        bonus(`bonus-press-${String(n)}`, 'day-1', mark(n)),
        NOW + n * DAY,
      ).record;
    }
    expect(record.lives).toHaveLength(PURSE_SERVER.livesKept);
    expect(record.lives.at(-1)?.number).toBe(PURSE_SERVER.livesKept + 6);
    expect(new Set(record.onceKeys).size).toBe(PURSE_SERVER.livesKept + 5);
  });
});

describe('the bonus for a day the room saw end clean', () => {
  const SIM_DAY_MS = CLOCK.secondsPerSimHour * 24 * 1000;
  const opened = (): PurseRecord => openRecord('g_daybonus', NOW);
  const after = (record: PurseRecord, now: number): PurseRecord => {
    const decided = decideSeenDay(record, now);
    return decided.next ?? record;
  };

  it('counts the purse’s own sim days from the moment it was opened', () => {
    const record = opened();
    expect(purseSimDay(record, NOW)).toBe(1);
    expect(purseSimDay(record, NOW + SIM_DAY_MS - 1)).toBe(1);
    expect(purseSimDay(record, NOW + SIM_DAY_MS)).toBe(2);
    expect(purseSimDay(record, NOW - 5000)).toBe(1);
  });

  it('pays the economy’s day bonus as one ledger line', () => {
    const record = opened();
    const decided = decideSeenDay(record, NOW + 1000);
    expect(decided.answer).toMatchObject({
      kind: 'earn',
      type: 'day-bonus',
      amountMinor: PURSE.dayBonus,
    });
    expect(decided.next === undefined ? 0 : balanceOf(decided.next)).toBe(
      PURSE.start + PURSE.dayBonus,
    );
    if (decided.next !== undefined) expect(ledgerSum(decided.next)).toBe(balanceOf(decided.next));
  });

  it('pays once for one sim day of the purse’s life, however many flats’ days end in it', () => {
    const once = after(opened(), NOW + 1000);
    const again = decideSeenDay(once, NOW + 60_000);
    expect(again.answer).toBeNull();
    expect(again.next).toBeUndefined();
  });

  it('pays again when a sim day’s length of real time has passed', () => {
    const once = after(opened(), NOW + 1000);
    const next = decideSeenDay(once, NOW + SIM_DAY_MS + 1000);
    expect(next.answer).toMatchObject({ amountMinor: PURSE.dayBonus });
  });

  it('is held to the hourly ceiling like every other earning', () => {
    let record = opened();
    let paid = 0;
    // One bonus a sim day is far under the ceiling by itself, so fill the hour with chores first.
    const chore = (n: number): PurseIntent => ({
      intentId: `chore-fill-${String(n)}`,
      kind: 'earn',
      what: { type: 'chore', id: 'dishes' },
    });
    for (let n = 0; n < 200; n += 1) {
      const decided = decideIntent(record, chore(n), STARTER_PURSE_RULES, NOW + n);
      if (decided.next === undefined) break;
      record = decided.next;
      paid += 1;
    }
    expect(paid).toBeGreaterThan(0);
    expect(decideSeenDay(record, NOW + 500).answer).toBeNull();
  });
});

describe('the wage for a chore the room watched', () => {
  const SIM_DAY_MS = CLOCK.secondsPerSimHour * 24 * 1000;
  const seen = (choreId: string) => ({ choreId, objectId: 'sink' });

  it('pays each chore once for one sim day of the purse’s life, and again the next', () => {
    let record = openRecord('g_chores', NOW);
    const first = decideSeenChore(record, seen('dishes'), NOW + 1000);
    expect(first.answer).toMatchObject({ type: 'chore', amountMinor: PURSE.choreWage });
    record = first.next ?? record;
    expect(decideSeenChore(record, seen('dishes'), NOW + 60_000).answer).toBeNull();
    expect(decideSeenChore(record, seen('bins'), NOW + 60_000).answer).not.toBeNull();
    const nextDay = decideSeenChore(record, seen('dishes'), NOW + SIM_DAY_MS + 1000);
    expect(nextDay.answer).toMatchObject({ amountMinor: PURSE.choreWage });
  });

  it('pays in one sim day exactly what the claim cap counts a day of chores as', () => {
    // The cap is worked out as DAY_CHORE_TARGET wages and one bonus a sim day.
    expect(CHORES).toHaveLength(DAY_CHORE_TARGET);
    let record = openRecord('g_fullday', NOW);
    let at = NOW;
    for (let round = 0; round < 3; round += 1) {
      for (const chore of CHORES) {
        at += 1000;
        record = decideSeenChore(record, seen(chore.id), at).next ?? record;
      }
      at += 1000;
      record = decideSeenDay(record, at).next ?? record;
    }
    expect(balanceOf(record)).toBe(
      PURSE.start + DAY_CHORE_TARGET * PURSE.choreWage + PURSE.dayBonus,
    );
    expect(ledgerSum(record)).toBe(balanceOf(record));
  });
});

describe('Coin out of a purse for a rent jar', () => {
  const HOME = 'h_g_owner-of-the-flat';
  const pay = (intentId: string, amountMinor: number, type: 'jar' | 'rent' = 'jar') => ({
    intentId,
    homeId: HOME,
    amountMinor,
    type,
    label: 'Into the rent jar',
  });

  it('is one ledger line that names the home, and the books still balance', () => {
    const record = openRecord('g_jarpayer', NOW);
    const decided = decideJarPay(record, pay('jar-0001', coins(40)), NOW + 1000);
    expect(decided.answer).toEqual({
      ok: true,
      replayed: false,
      amountMinor: coins(40),
      balanceMinor: PURSE.start - coins(40),
    });
    const next = decided.next ?? record;
    expect(ledgerSum(next)).toBe(balanceOf(next));
    expect(viewOf(next).entries[0]).toMatchObject({
      type: 'jar',
      id: HOME,
      amountMinor: -coins(40),
    });
  });

  it('answers the same press again without taking anything, and refuses the id for anything else', () => {
    const record = openRecord('g_jarpayer', NOW);
    const once = decideJarPay(record, pay('jar-0001', coins(40)), NOW + 1000).next ?? record;
    const again = decideJarPay(once, pay('jar-0001', coins(40)), NOW + 2000);
    expect(again.answer).toMatchObject({ ok: true, replayed: true });
    expect(again.next).toBeUndefined();
    expect(decideJarPay(once, pay('jar-0001', coins(41)), NOW + 2000).answer).toMatchObject({
      ok: false,
      code: 'mismatch',
    });
    expect(decideJarPay(once, pay('jar-0001', coins(40), 'rent'), NOW + 2000).answer).toMatchObject(
      {
        ok: false,
        code: 'mismatch',
      },
    );
  });

  it('refuses more than there is, nothing, a fraction and a negative', () => {
    const record = openRecord('g_jarpayer', NOW);
    expect(decideJarPay(record, pay('jar-0002', PURSE.start + 1), NOW).answer).toMatchObject({
      ok: false,
      code: 'short',
    });
    for (const amount of [0, -100, 0.5, Number.NaN]) {
      const decided = decideJarPay(record, pay('jar-0003', amount), NOW);
      expect(decided.answer).toMatchObject({ ok: false, code: 'invalid' });
      expect(decided.next).toBeUndefined();
    }
  });

  it('lists what a purse sent to one home, and nothing sent anywhere else or too long ago', () => {
    let record = openRecord('g_jarpayer', NOW);
    record = decideJarPay(record, pay('jar-old', coins(5)), NOW + 1000).next ?? record;
    record = decideJarPay(record, pay('rent-new', coins(7), 'rent'), NOW + 9000).next ?? record;
    record =
      decideJarPay(
        record,
        { ...pay('jar-other', coins(9)), homeId: 'h_g_another-flat-1' },
        NOW + 9500,
      ).next ?? record;
    expect(jarPaymentsOf(record, HOME, NOW)).toEqual([
      { intentId: 'jar-old', amountMinor: coins(5) },
      { intentId: 'rent-new', amountMinor: coins(7) },
    ]);
    expect(jarPaymentsOf(record, HOME, NOW + 5000)).toEqual([
      { intentId: 'rent-new', amountMinor: coins(7) },
    ]);
  });
});
