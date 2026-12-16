import { describe, expect, it } from 'vitest';
import {
  BANK_REFUSAL,
  REQUEST_LIFETIME_DAYS,
  askFor,
  cancelRequest,
  declineRequest,
  deposit,
  expireRequest,
  netWorth,
  openSavings,
  orderDue,
  ordersDue,
  payOrder,
  payRequest,
  requestsAwaiting,
  requestsToPay,
  withdraw,
  type MoneyRequest,
  type StandingOrder,
} from './banking.js';
import { openWallet } from './wallet.js';
import { totals } from './history.js';

const AT = { day: 3, minuteOfDay: 540 };

function pending(amount = 500): MoneyRequest {
  const made = askFor(1, 'pebble', 'tinroof', amount, 'Rent share', AT);
  if (!made.ok) throw new Error('should have been made');
  return made.request;
}

describe('asking for coins', () => {
  it('records who asks, who pays and what for', () => {
    const r = pending();
    expect(r.from).toBe('pebble');
    expect(r.to).toBe('tinroof');
    expect(r.status).toBe('pending');
    expect(r.note).toBe('Rent share');
  });

  it('refuses asking yourself', () => {
    const r = askFor(1, 'pebble', 'Pebble', 100, '', AT);
    expect(r.ok).toBe(false);
    if (r.ok) throw new Error('should have been refused');
    expect(r.reason).toBe(BANK_REFUSAL.toSelf);
  });

  it('refuses nonsense amounts', () => {
    expect(askFor(1, 'pebble', 'hatch', 0).ok).toBe(false);
    expect(askFor(1, 'pebble', 'hatch', -5).ok).toBe(false);
    expect(askFor(1, 'pebble', 'hatch', 2.5).ok).toBe(false);
  });
});

describe('paying a request', () => {
  it('moves the coins and marks it paid', () => {
    const r = payRequest(
      pending(500),
      openWallet('tinroof', 2_000, AT),
      openWallet('pebble', 0),
      AT,
    );
    expect(r.ok).toBe(true);
    if (!r.ok) throw new Error(r.reason);
    expect(r.payer.balanceMinor).toBe(1_500);
    expect(r.asker.balanceMinor).toBe(500);
    expect(r.request.status).toBe('paid');
  });

  it('CANNOT BE PAID TWICE', () => {
    // The invariant that costs a player real coins if it is wrong: a tap
    // that double-fires must not pay twice.
    const first = payRequest(
      pending(500),
      openWallet('tinroof', 2_000, AT),
      openWallet('pebble', 0),
      AT,
    );
    expect(first.ok).toBe(true);
    if (!first.ok) throw new Error(first.reason);

    const again = payRequest(first.request, first.payer, first.asker, AT);
    expect(again.ok).toBe(false);
    if (again.ok) throw new Error('should have been refused');
    expect(again.reason).toBe(BANK_REFUSAL.notPending);
    // And nothing moved on the second attempt.
    expect(first.payer.balanceMinor).toBe(1_500);
  });

  it('conserves money', () => {
    const payer = openWallet('tinroof', 2_000, AT);
    const asker = openWallet('pebble', 300, AT);
    const before = payer.balanceMinor + asker.balanceMinor;
    const r = payRequest(pending(500), payer, asker, AT);
    if (!r.ok) throw new Error(r.reason);
    expect(r.payer.balanceMinor + r.asker.balanceMinor).toBe(before);
  });

  it('refuses when the payer cannot afford it, leaving both untouched', () => {
    const payer = openWallet('tinroof', 100, AT);
    const asker = openWallet('pebble', 0);
    const r = payRequest(pending(500), payer, asker, AT);
    expect(r.ok).toBe(false);
    expect(payer.balanceMinor).toBe(100);
    expect(asker.balanceMinor).toBe(0);
  });

  it('refuses when the wallets are not the ones named on it', () => {
    const r = payRequest(
      pending(500),
      openWallet('nobody_here', 9_000, AT),
      openWallet('pebble', 0),
      AT,
    );
    expect(r.ok).toBe(false);
    if (r.ok) throw new Error('should have been refused');
    expect(r.reason).toBe(BANK_REFUSAL.notYours);
  });
});

describe('turning a request down and taking it back', () => {
  it('declines, and cannot then be paid', () => {
    const declined = declineRequest(pending());
    if (!declined.ok) throw new Error(declined.reason);
    expect(declined.request.status).toBe('declined');
    const after = payRequest(
      declined.request,
      openWallet('tinroof', 9_000, AT),
      openWallet('pebble', 0),
      AT,
    );
    expect(after.ok).toBe(false);
  });

  it('cancels, and cannot then be paid', () => {
    const cancelled = cancelRequest(pending());
    if (!cancelled.ok) throw new Error(cancelled.reason);
    expect(cancelled.request.status).toBe('cancelled');
    expect(
      payRequest(cancelled.request, openWallet('tinroof', 9_000, AT), openWallet('pebble', 0), AT)
        .ok,
    ).toBe(false);
  });

  it('lapses after a week, and not before', () => {
    const r = pending();
    expect(expireRequest(r, r.day + REQUEST_LIFETIME_DAYS - 1).status).toBe('pending');
    expect(expireRequest(r, r.day + REQUEST_LIFETIME_DAYS).status).toBe('expired');
  });

  it('leaves a settled request alone when it lapses', () => {
    const declined = declineRequest(pending());
    if (!declined.ok) throw new Error(declined.reason);
    expect(expireRequest(declined.request, 999).status).toBe('declined');
  });
});

describe('the two lists a wallet screen shows', () => {
  it('separates what you owe from what you are waiting on', () => {
    const mine = pending();
    const theirs = askFor(2, 'tinroof', 'pebble', 200, 'Taxi', AT);
    if (!theirs.ok) throw new Error(theirs.reason);
    const all = [mine, theirs.request];
    expect(requestsToPay(all, 'tinroof')).toHaveLength(1);
    expect(requestsAwaiting(all, 'pebble')).toHaveLength(1);
  });

  it('hides anything already dealt with', () => {
    const declined = declineRequest(pending());
    if (!declined.ok) throw new Error(declined.reason);
    expect(requestsToPay([declined.request], 'tinroof')).toHaveLength(0);
  });
});

describe('savings', () => {
  it('moves coins out of reach and back again', () => {
    const put = deposit(openWallet('pebble', 1_000, AT), openSavings('pebble'), 400, AT);
    if (!put.ok) throw new Error(put.reason);
    expect(put.wallet.balanceMinor).toBe(600);
    expect(put.savings.potMinor).toBe(400);

    const back = withdraw(put.wallet, put.savings, 150, AT);
    if (!back.ok) throw new Error(back.reason);
    expect(back.wallet.balanceMinor).toBe(750);
    expect(back.savings.potMinor).toBe(250);
  });

  it('conserves money across the pot and the wallet', () => {
    const wallet = openWallet('pebble', 1_000, AT);
    const savings = openSavings('pebble');
    const before = netWorth(wallet, savings);
    const put = deposit(wallet, savings, 400, AT);
    if (!put.ok) throw new Error(put.reason);
    expect(netWorth(put.wallet, put.savings)).toBe(before);
  });

  it('is neither spending nor earning: the day reads no burn from putting coins by', () => {
    const put = deposit(openWallet('pebble', 1_000, AT), openSavings('pebble'), 400, AT);
    if (!put.ok) throw new Error(put.reason);
    const back = withdraw(put.wallet, put.savings, 150, AT);
    if (!back.ok) throw new Error(back.reason);
    const kinds = back.wallet.ledger.map((txn) => txn.kind);
    expect(kinds.slice(-2)).toEqual(['save', 'unsave']);
    const day = totals(back.wallet.ledger.slice(-2));
    expect(day.outMinor).toBe(0);
    expect(day.inMinor).toBe(0);
  });

  it('refuses to save more than is in the wallet', () => {
    const r = deposit(openWallet('pebble', 100, AT), openSavings('pebble'), 500, AT);
    expect(r.ok).toBe(false);
  });

  it('refuses to take out more than was put by', () => {
    const r = withdraw(openWallet('pebble', 1_000, AT), openSavings('pebble'), 10, AT);
    expect(r.ok).toBe(false);
    if (r.ok) throw new Error('should have been refused');
    expect(r.reason).toBe(BANK_REFUSAL.potShort);
  });
});

describe('standing orders', () => {
  const rent: StandingOrder = {
    id: 1,
    label: 'Rent',
    amountMinor: 120_000,
    everyDays: 7,
    lastPaidDay: 0,
    toUsername: '',
    active: true,
  };

  it('comes due on its interval, not before', () => {
    expect(orderDue(rent, 6)).toBe(false);
    expect(orderDue(rent, 7)).toBe(true);
  });

  it('never comes due while switched off', () => {
    expect(orderDue({ ...rent, active: false }, 99)).toBe(false);
  });

  it('collects everything due in one pass', () => {
    const subs: StandingOrder = { ...rent, id: 2, label: 'Music', amountMinor: 900, everyDays: 30 };
    expect(ordersDue([rent, subs], 7)).toHaveLength(1);
    expect(ordersDue([rent, subs], 30)).toHaveLength(2);
  });

  it('pays, and records the day it paid', () => {
    const r = payOrder(openWallet('pebble', 200_000, AT), rent, 7, AT);
    if (!r.ok) throw new Error(r.reason);
    expect(r.wallet.balanceMinor).toBe(80_000);
    expect(r.order.lastPaidDay).toBe(7);
    expect(r.wallet.ledger.at(-1)?.kind).toBe('rent');
  });

  it('LEAVES A MISSED PAYMENT MISSED when the wallet is short', () => {
    // If a failed payment still advanced lastPaidDay, rent would silently
    // forgive itself and the late fee could never fire.
    const r = payOrder(openWallet('pebble', 100, AT), rent, 7, AT);
    expect(r.ok).toBe(false);
    expect(orderDue(rent, 7)).toBe(true);
  });
});
