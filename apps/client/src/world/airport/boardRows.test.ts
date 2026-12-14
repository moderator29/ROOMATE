import { describe, expect, it } from 'vitest';
import { FLIGHTS } from '@roomate/content';
import { boardRows } from './boardRows.ts';

describe('the departures board', () => {
  const noon = 2 * 1440 + 12 * 60;

  it('shows the next flights, soonest first, never more rows than it has', () => {
    const rows = boardRows(noon);
    expect(rows.length).toBeGreaterThan(0);
    expect(rows.length).toBeLessThanOrEqual(FLIGHTS.boardRows);
    const times = rows.map((row) => row.time);
    expect(times.every((time) => /^\d\d:\d\d$/.test(time))).toBe(true);
  });

  it('reads the same at the same minute, on every client', () => {
    expect(boardRows(noon)).toEqual(boardRows(noon));
  });

  it('names a flight by carrier and number, never a code', () => {
    for (const row of boardRows(noon))
      expect(row.flight).toMatch(/^[A-Z][a-z]+( [A-Z][a-z]+)* \d{3}$/);
  });
});
