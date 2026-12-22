import { describe, expect, it } from 'vitest';
import { BRANDS, MALL_UNITS, brandById, mallTenantById } from '@roomate/content';
import { openWallet } from '../economy/wallet.js';
import { emptyInventory } from '../items/owned.js';
import { NOT_SOLD_HERE, brandShelfPrice, buyInUnit, unitLines } from './browse.js';

const AT = { day: 1, minuteOfDay: 12 * 60 };

function holdings(coins: number): {
  wallet: ReturnType<typeof openWallet>;
  inventory: ReturnType<typeof emptyInventory>;
} {
  return { wallet: openWallet('shopper', coins * 100, AT), inventory: emptyInventory() };
}

describe('browsing a unit', () => {
  it('gives every let shop unit something to buy, priced in whole Coins', () => {
    for (const unit of MALL_UNITS) {
      if (unit.brandId === null) continue;
      const brand = mallTenantById(unit.brandId);
      if (brand === undefined) throw new Error(unit.id);
      const lines = unitLines(brand);
      if (brand.menu === undefined && brand.shelves === undefined) continue;
      /* A unit that sells only clothes has a bare rail until clothes are fitted. */
      if (brand.menu !== undefined) expect(lines.length, unit.id).toBeGreaterThan(0);
      for (const line of lines) {
        expect(Number.isInteger(line.priceMinor / 100)).toBe(true);
        expect(line.priceMinor).toBeGreaterThanOrEqual(100);
      }
    }
  });

  it('never rounds a shelf price to nothing', () => {
    const brand = BRANDS.find((entry) => entry.shelves !== undefined);
    if (brand === undefined) throw new Error('no shelf brand');
    expect(brandShelfPrice(brand, 1)).toBe(100);
  });
});

describe('buying in a unit', () => {
  const brand = brandById('aisle-nine');
  const menuBrand = brandById('crumbcoat');
  if (brand === undefined || menuBrand === undefined) throw new Error('brands missing');

  it('debits the wallet by exactly the shown price and puts the thing in the bag', () => {
    const line = unitLines(brand)[0];
    if (line === undefined) throw new Error('empty');
    const before = holdings(500);
    const result = buyInUnit(before, brand, line.id, AT);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.paidMinor).toBe(line.priceMinor);
    expect(result.holdings.wallet.balanceMinor).toBe(before.wallet.balanceMinor - line.priceMinor);
    expect(result.holdings.inventory.items.length).toBeGreaterThan(0);
  });

  it('sells a menu line at its board price', () => {
    const line = unitLines(menuBrand).find((entry) => entry.kind === 'menu');
    if (line === undefined) throw new Error('no menu');
    const result = buyInUnit(holdings(500), menuBrand, line.id, AT);
    expect(result.ok && result.paidMinor).toBe(line.priceMinor);
  });

  it("refuses another brand's line and moves no money", () => {
    const other = unitLines(menuBrand)[0];
    if (other === undefined) throw new Error('no line');
    const result = buyInUnit(holdings(500), brand, other.id, AT);
    expect(result).toEqual({ ok: false, reason: NOT_SOLD_HERE });
  });

  it('refuses when the purse is short, and moves no money', () => {
    const line = unitLines(brand)[0];
    if (line === undefined) throw new Error('empty');
    const result = buyInUnit(holdings(0), brand, line.id, AT);
    expect(result.ok).toBe(false);
  });
});
