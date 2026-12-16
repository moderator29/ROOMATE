import { describe, expect, it } from 'vitest';
import { FACADE_TRADES, STREET_WALL } from '@roomate/content';
import { MARKET_ROW_WALL } from '../marketRow.ts';
import { facadeSigns } from './facadeSignPlan.ts';

const signs = facadeSigns(MARKET_ROW_WALL.fascias);

describe('the signs that climb the street wall', () => {
  it('hangs a blade or an upstairs sign over most shops', () => {
    const signed = new Set(signs.map((sign) => sign.buildingId));
    expect(signed.size).toBeGreaterThan(MARKET_ROW_WALL.fascias.length * 0.8);
    expect(signs.some((sign) => sign.cell.kind === 'blade')).toBe(true);
    expect(signs.some((sign) => sign.cell.kind === 'upstairs')).toBe(true);
  });

  it('keeps every sign above the shop canopy', () => {
    for (const sign of signs) {
      expect(sign.y - sign.height / 2).toBeGreaterThan(STREET_WALL.podium);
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

  it('keeps every trade word short enough to stack on a blade', () => {
    for (const trade of FACADE_TRADES) expect(trade.word.length).toBeLessThanOrEqual(8);
  });

  it('hangs the same street every time', () => {
    expect(facadeSigns(MARKET_ROW_WALL.fascias)).toEqual(signs);
  });
});
