import { describe, expect, it } from 'vitest';
import { FACADE_TRADES, STREET_WALL } from '@roomate/content';
import { MARKET_ROW_WALL } from '../marketRow.ts';
import { facadeSigns } from './facadeSignPlan.ts';

const signs = facadeSigns(MARKET_ROW_WALL.fascias);

describe('the signs that climb the street wall', () => {
  it('names every shop with its own brand, never the same as its near neighbours', () => {
    const fascias = signs.flatMap((sign) =>
      sign.cell.kind === 'brand' && sign.cell.part === 'fascia' ? [sign.cell.brand] : [],
    );
    expect(fascias.length).toBe(MARKET_ROW_WALL.fascias.length);
    for (let i = 0; i < fascias.length; i += 1) {
      expect(fascias.slice(Math.max(0, i - 10), i)).not.toContain(fascias[i]);
    }
  });

  it('hangs a blade or an upstairs sign over most shops', () => {
    const signed = new Set(signs.map((sign) => sign.buildingId));
    expect(signed.size).toBeGreaterThan(MARKET_ROW_WALL.fascias.length * 0.8);
    expect(signs.some((sign) => sign.cell.kind === 'blade')).toBe(true);
    expect(signs.some((sign) => sign.cell.kind === 'upstairs')).toBe(true);
  });

  it('keeps the fascia and awning at the shop, and every other sign above its canopy', () => {
    for (const sign of signs) {
      const atTheShop =
        sign.cell.kind === 'brand' && (sign.cell.part === 'fascia' || sign.cell.part === 'awning');
      if (atTheShop) expect(sign.y).toBeLessThan(STREET_WALL.podium);
      else expect(sign.y - sign.height / 2).toBeGreaterThan(STREET_WALL.podium);
    }
  });

  it('numbers the upstairs signs by level and never repeats the blade trade on one front', () => {
    for (const sign of signs) {
      if (sign.cell.kind !== 'upstairs') continue;
      const { level, trade } = sign.cell;
      expect([2, 3]).toContain(level);
      expect(trade).toBeLessThan(FACADE_TRADES.length);
      const blade = signs.find(
        (other) => other.buildingId === sign.buildingId && other.cell.kind === 'blade',
      );
      if (blade?.cell.kind === 'blade') expect(blade.cell.trade).not.toBe(trade);
    }
  });

  it('never repeats a trade among neighbouring signs', () => {
    const trades = signs.flatMap((sign) =>
      sign.cell.kind === 'blade' || sign.cell.kind === 'upstairs' ? [sign.cell.trade] : [],
    );
    for (let i = 0; i < trades.length; i += 1) {
      const window = trades.slice(Math.max(0, i - 6), i);
      expect(window).not.toContain(trades[i]);
    }
  });

  it('keeps every trade word short enough to stack on a blade', () => {
    for (const trade of FACADE_TRADES) expect(trade.word.length).toBeLessThanOrEqual(8);
  });

  it('hangs the same street every time', () => {
    expect(facadeSigns(MARKET_ROW_WALL.fascias)).toEqual(signs);
  });
});
