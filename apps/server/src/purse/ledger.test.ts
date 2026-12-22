/**
 * The purse's rules with the clock passed in: what a press costs or pays,
 * and everything a hostile or a clumsy client can do about it.
 */

import { describe, expect, it } from 'vitest';
import { PURSE, PURSE_SERVER, buyable, coins } from '@roomate/content';
import { STARTER_PURSE_RULES, type PurseRules } from '@roomate/sim';
import type { PurseIntent } from '@roomate/shared';
import {
  decideClaimLocal,
  decideIntent,
  ledgerSum,
  openRecord,
  viewOf,
  type PurseRecord,
} from './ledger.js';

const NOW = Date.parse('2026-12-22T10:00:00Z');

/** Rules with round numbers, so a test reads as arithmetic. */
const RULES: PurseRules = {
  spend: {
    hat: (_ask, sight) =>
      (sight.owned['hat'] ?? 0) > 0
        ? { ok: false, code: 'owned' }
        : { ok: true, amountMinor: coins(100), label: 'Hat', grants: { hat: 1 } },
    snack: (ask) => ({
      ok: true,
      amountMinor: coins(10) * ask.count,
      label: 'Snack',
      grants: { [ask.id]: ask.count },
    }),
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

describe('a new purse', () => {
  it('opens with the starting balance as its first ledger line', () => {
    const record = fresh();
    expect(record.balanceMinor).toBe(PURSE.start);
    expect(record.entries).toHaveLength(1);
    expect(record.entries[0]).toMatchObject({ kind: 'open', amountMinor: PURSE.start });
    expect(ledgerSum(record)).toBe(record.balanceMinor);
  });
});

describe('spending', () => {
  it('takes the price the rule names, and gives the thing in the same write', () => {
    const decision = decideIntent(fresh(), spend('press-0001', 'hat'), RULES, NOW);
    expect(decision.answer).toMatchObject({
      ok: true,
      replayed: false,
      balanceMinor: PURSE.start - coins(100),
      owned: { hat: 1 },
    });
    expect(decision.next?.balanceMinor).toBe(PURSE.start - coins(100));
    expect(decision.next?.owned).toEqual({ hat: 1 });
    expect(decision.next?.version).toBe(2);
  });

  it('answers a repeated press with the first answer and writes nothing', () => {
    const bought = after(fresh(), spend('press-0001', 'hat'));
    const again = decideIntent(bought, spend('press-0001', 'hat'), RULES, NOW + 5000);
    expect(again.next).toBeUndefined();
    expect(again.answer).toMatchObject({ ok: true, replayed: true, owned: { hat: 1 } });
    expect(again.answer.balanceMinor).toBe(bought.balanceMinor);
  });

  it('refuses an id reused for a different thing rather than replaying the wrong receipt', () => {
    const bought = after(fresh(), spend('press-0001', 'hat'));
    for (const other of [
      spend('press-0001', 'snack'),
      spend('press-0001', 'hat', 'hat', 2),
      earn('press-0001', 'chore'),
    ]) {
      const decision = decideIntent(bought, other, RULES, NOW);
      expect(decision.next).toBeUndefined();
      expect(decision.answer).toMatchObject({ ok: false, code: 'mismatch' });
    }
  });

  it('refuses what the purse cannot afford, says by how much, and changes nothing', () => {
    // 320 Coin to start: three hats is one too many.
    let record = after(fresh(), spend('press-0001', 'snack', 'snack', 30));
    expect(record.balanceMinor).toBe(coins(20));
    const refused = decideIntent(record, spend('press-0002', 'hat'), RULES, NOW);
    expect(refused.next).toBeUndefined();
    expect(refused.answer).toEqual({
      ok: false,
      code: 'short',
      balanceMinor: coins(20),
      shortByMinor: coins(80),
    });
    record = after(record, spend('press-0003', 'snack', 'snack', 2));
    expect(record.balanceMinor).toBe(0);
    expect(decideIntent(record, spend('press-0004', 'snack'), RULES, NOW).answer).toMatchObject({
      code: 'short',
    });
  });

  it('refuses a type with no rule, and passes on what a rule refuses', () => {
    expect(decideIntent(fresh(), spend('press-0001', 'yacht'), RULES, NOW).answer).toMatchObject({
      ok: false,
      code: 'unknown',
    });
    const hatted = after(fresh(), spend('press-0001', 'hat'));
    expect(decideIntent(hatted, spend('press-0002', 'hat'), RULES, NOW).answer).toMatchObject({
      ok: false,
      code: 'owned',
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
    expect(decideIntent(fresh(), earn('press-0001', 'hat'), RULES, NOW).answer).toMatchObject({
      code: 'unknown',
    });
    expect(decideIntent(fresh(), spend('press-0001', 'chore'), RULES, NOW).answer).toMatchObject({
      code: 'unknown',
    });
  });
});

describe('earning', () => {
  it('pays what the rule names', () => {
    const record = after(fresh(), earn('press-0001', 'chore'));
    expect(record.balanceMinor).toBe(PURSE.start + coins(45));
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
    expect(record.balanceMinor).toBe(PURSE.start + paid);
    const later = decideIntent(record, earn('press-late', 'chore'), RULES, NOW + 3_600_001);
    expect(later.answer.ok).toBe(true);
  });
});

describe('the ledger', () => {
  it('always adds up to the balance, and every line carries the balance after it', () => {
    let record = fresh();
    record = after(record, earn('press-0001', 'chore'));
    record = after(record, spend('press-0002', 'hat'));
    record = after(record, spend('press-0003', 'snack', 'crisps', 3));
    expect(ledgerSum(record)).toBe(record.balanceMinor);
    let running = 0;
    for (const entry of record.entries) {
      running += entry.amountMinor;
      expect(entry.balanceMinor).toBe(running);
    }
    expect(record.owned).toEqual({ hat: 1, crisps: 3 });
    const view = viewOf(record);
    expect(view.entries[0]?.intentId).toBe('press-0003');
    expect(view.entries).toHaveLength(4);
  });
});

describe('the one-time claim of a browser balance', () => {
  it('puts what the browser held in place of the starting balance', () => {
    const decision = decideClaimLocal(fresh(), 'claim-0001', coins(900), NOW);
    expect(decision.next).toMatchObject({ balanceMinor: coins(900), claimedLocal: true });
    expect(decision.answer).toMatchObject({ ok: true, balanceMinor: coins(900) });
    // A player who had spent down to less than the start is not topped up.
    expect(decideClaimLocal(fresh(), 'claim-0001', coins(15), NOW).next?.balanceMinor).toBe(
      coins(15),
    );
  });

  it('grants no more than the cap, and writes down what was stated', () => {
    const decision = decideClaimLocal(fresh(), 'claim-0001', coins(9_999_999), NOW);
    expect(decision.next?.balanceMinor).toBe(PURSE_SERVER.claimCapMinor);
    const entry = decision.next?.entries.at(-1);
    expect(entry).toMatchObject({ kind: 'claim-local' });
    expect(entry?.label).toContain(String(coins(9_999_999)));
    expect(entry?.label).toContain(String(PURSE_SERVER.claimCapMinor));
  });

  it('cannot be made twice, and a repeat of the same press writes nothing', () => {
    const claimed = decideClaimLocal(fresh(), 'claim-0001', coins(900), NOW).next;
    if (claimed === undefined) throw new Error('expected a write');
    const repeat = decideClaimLocal(claimed, 'claim-0001', coins(5000), NOW);
    expect(repeat.next).toBeUndefined();
    expect(repeat.answer).toMatchObject({ ok: true, replayed: true, balanceMinor: coins(900) });
    const second = decideClaimLocal(claimed, 'claim-0002', coins(5000), NOW);
    expect(second.next).toBeUndefined();
    expect(second.answer).toEqual({ ok: false, code: 'claimed', balanceMinor: coins(900) });
  });

  it('keeps what was earned and spent on the server before the claim', () => {
    const earned = after(fresh(), earn('press-0001', 'chore'));
    const claimed = decideClaimLocal(earned, 'claim-0001', coins(1000), NOW).next;
    expect(claimed?.balanceMinor).toBe(coins(1000) + coins(45));
    expect(claimed === undefined ? 0 : ledgerSum(claimed)).toBe(claimed?.balanceMinor);
    // Never below nothing, however little the browser says it held.
    const spent = after(fresh(), spend('press-0001', 'snack', 'snack', 31));
    expect(decideClaimLocal(spent, 'claim-0001', 0, NOW).next?.balanceMinor).toBe(0);
  });
});

describe('the starter rules', () => {
  it('sell a catalogue item at the catalogue price and refuse what is not in it', () => {
    const item = buyable('instant-noodles');
    const unknown = decideIntent(
      fresh(),
      spend('press-0001', 'item', 'no-such-thing'),
      STARTER_PURSE_RULES,
      NOW,
    );
    expect(unknown.answer).toMatchObject({ ok: false, code: 'unknown' });
    if (item === undefined) return;
    const bought = decideIntent(
      fresh(),
      spend('press-0002', 'item', item.id),
      STARTER_PURSE_RULES,
      NOW,
    );
    if (item.priceMinor <= PURSE.start) {
      expect(bought.answer).toMatchObject({
        ok: true,
        balanceMinor: PURSE.start - item.priceMinor,
      });
    } else {
      expect(bought.answer).toMatchObject({ ok: false, code: 'short' });
    }
  });

  it('pay the chore wage, and the day bonus once for a day', () => {
    const chore = decideIntent(
      fresh(),
      earn('press-0001', 'chore', 'dishes'),
      STARTER_PURSE_RULES,
      NOW,
    );
    expect(chore.next?.balanceMinor).toBe(PURSE.start + PURSE.choreWage);
    const bonus = decideIntent(
      fresh(),
      earn('press-0002', 'day-bonus', 'day-12'),
      STARTER_PURSE_RULES,
      NOW,
    );
    expect(bonus.next?.balanceMinor).toBe(PURSE.start + PURSE.dayBonus);
    const again = decideIntent(
      bonus.next ?? fresh(),
      earn('press-0003', 'day-bonus', 'day-12'),
      STARTER_PURSE_RULES,
      NOW,
    );
    expect(again.answer).toMatchObject({ ok: false, code: 'done-already' });
    const nonsense = decideIntent(
      fresh(),
      earn('press-0004', 'day-bonus', 'day-0'),
      STARTER_PURSE_RULES,
      NOW,
    );
    expect(nonsense.answer).toMatchObject({ ok: false, code: 'invalid' });
  });
});
