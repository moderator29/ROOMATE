import { brandById, brandShelfStock, COUNTER_ORDER, MALL_TENANTS } from '@roomate/content';
import { describe, expect, it } from 'vitest';
import { openWallet } from '../economy/wallet.js';
import { brandShelfPrice } from '../mall/browse.js';
import { isMealReceipt, orderAtCounter, type CounterOrderInput } from './counterOrder.js';

const crumbcoat = brandById('crumbcoat');
if (crumbcoat?.menu?.[0] === undefined) throw new Error('crumbcoat has no menu');
const line = crumbcoat.menu[0];
const noon = { day: 3, minuteOfDay: 12 * 60 };

function order(overrides: Partial<CounterOrderInput> = {}): ReturnType<typeof orderAtCounter> {
  return orderAtCounter({
    wallet: openWallet('rocco', 10_000),
    receipts: [],
    brandId: 'crumbcoat',
    lineId: line.id,
    count: 1,
    requestId: 'r1',
    clock: noon,
    ...overrides,
  });
}

describe('orderAtCounter', () => {
  it('charges the menu price, read from content, never from the order', () => {
    const done = order({ count: 2 });
    if (!done.ok) throw new Error(done.reason);
    expect(done.receipt.paidMinor).toBe(line.priceMinor * 2);
    expect(done.wallet.balanceMinor).toBe(10_000 - line.priceMinor * 2);
    expect(done.txn?.note).toContain(crumbcoat.name);
  });

  it('sells one coffee for a double tap: a repeat id moves nothing', () => {
    const first = order();
    if (!first.ok) throw new Error(first.reason);
    const again = orderAtCounter({
      wallet: first.wallet,
      receipts: first.receipts,
      brandId: 'crumbcoat',
      lineId: line.id,
      count: 1,
      requestId: 'r1',
      clock: noon,
    });
    if (!again.ok) throw new Error(again.reason);
    expect(again.repeat).toBe(true);
    expect(again.wallet.balanceMinor).toBe(first.wallet.balanceMinor);
    expect(again.txn).toBeUndefined();
  });

  it('refuses a reused id for a different order rather than selling twice', () => {
    const first = order();
    if (!first.ok) throw new Error(first.reason);
    const other = order({ wallet: first.wallet, receipts: first.receipts, count: 3 });
    expect(other.ok).toBe(false);
  });

  it("sells what is on a shop's shelves at the till, at the shelf price, never the order's", () => {
    const shop = MALL_TENANTS.find((b) => brandShelfStock(b).length > 0);
    const item = shop === undefined ? undefined : brandShelfStock(shop)[0];
    if (shop === undefined || item === undefined) throw new Error('no shop with shelves');
    const done = order({ brandId: shop.id, lineId: item.id, count: 2 });
    if (!done.ok) throw new Error(done.reason);
    expect(done.receipt.paidMinor).toBe(brandShelfPrice(shop, item.price) * 2);
    expect(done.wallet.balanceMinor).toBe(10_000 - done.receipt.paidMinor);
    expect(order({ brandId: shop.id, lineId: line.id })).toMatchObject({
      ok: false,
      code: 'not-on-menu',
    });
  });

  it('refuses an unknown brand, a line from another menu, a bad count, a shut door', () => {
    expect(order({ brandId: 'nobody' })).toMatchObject({ ok: false, code: 'unknown' });
    expect(order({ lineId: 'ninth-course-tasting' })).toMatchObject({
      ok: false,
      code: 'not-on-menu',
    });
    for (const count of [0, -1, 1.5, COUNTER_ORDER.maxCount + 1]) {
      expect(order({ count })).toMatchObject({ ok: false, code: 'count' });
    }
    expect(order({ clock: { day: 3, minuteOfDay: 4 * 60 } })).toMatchObject({
      ok: false,
      code: 'closed',
    });
  });

  it('says how far short and leaves the wallet as it was', () => {
    const poor = openWallet('rocco', 5);
    const refused = order({ wallet: poor });
    expect(refused).toMatchObject({ ok: false, code: 'short', shortMinor: line.priceMinor - 5 });
  });

  it('keeps only the last receipts a till remembers', () => {
    let wallet = openWallet('rocco', 1_000_000);
    let receipts: Parameters<typeof orderAtCounter>[0]['receipts'] = [];
    for (let index = 0; index < COUNTER_ORDER.receiptsKept + 5; index += 1) {
      const done = order({ wallet, receipts, requestId: `r${index}` });
      if (!done.ok) throw new Error(done.reason);
      wallet = done.wallet;
      receipts = done.receipts;
    }
    expect(receipts).toHaveLength(COUNTER_ORDER.receiptsKept);
  });
});

describe('which receipts count as a delivery', () => {
  it('counts a meal, not a drink', () => {
    expect(isMealReceipt({ brandId: 'crumbcoat', lineId: 'crumbcoat-three-piece' })).toBe(true);
    expect(isMealReceipt({ brandId: 'crumbcoat', lineId: 'crumbcoat-fizz' })).toBe(false);
    expect(isMealReceipt({ brandId: 'nobody', lineId: 'nothing' })).toBe(false);
  });
});
