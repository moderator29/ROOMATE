import { describe, expect, it } from 'vitest';
import { AIRPORT_COPY, FLIGHTS, clockLabel } from '@roomate/content';
import { flightsFrom, gateBoard } from '@roomate/sim';
import {
  ARRIVAL_COLUMNS,
  BOARD_ROWS,
  DEPARTURE_COLUMNS,
  arrivalRows,
  departureRows,
  gateScreen,
} from './boardRows.ts';

const noon = 1440 + 12 * 60;

describe('the departures board', () => {
  it('shows the next flights, soonest first, never more rows than it holds', () => {
    const rows = departureRows(noon);
    expect(rows.length).toBeGreaterThan(0);
    expect(rows.length).toBeLessThanOrEqual(BOARD_ROWS);
    expect(rows.every((row) => /^\d\d:\d\d$/.test(row.cells[0] ?? ''))).toBe(true);
  });

  it('carries the partner airlines between ROOMATE flights, in time order', () => {
    const rows = departureRows(noon);
    expect(rows.some((row) => /^(Owlwing|Corala) /.test(row.cells[2] ?? ''))).toBe(true);
    expect(rows.some((row) => (row.cells[2] ?? '').startsWith('ROOMATE '))).toBe(true);
    const times = rows.map((row) => row.cells[0] ?? '');
    expect([...times].sort()).toEqual(times);
  });

  it('reads the same at the same minute, on every client', () => {
    expect(departureRows(noon)).toEqual(departureRows(noon));
  });

  it('fits every cell in its column', () => {
    for (let minute = 1440; minute < 2880; minute += 60) {
      for (const row of departureRows(minute)) {
        row.cells.forEach((cell, i) => {
          expect(cell.length, cell).toBeLessThanOrEqual(DEPARTURE_COLUMNS[i]?.chars ?? 0);
        });
      }
      for (const row of arrivalRows(minute)) {
        row.cells.forEach((cell, i) => {
          expect(cell.length, cell).toBeLessThanOrEqual(ARRIVAL_COLUMNS[i]?.chars ?? 0);
        });
      }
    }
  });

  it("marks the player's booked flight, and only it", () => {
    const first = departureRows(noon)[1];
    expect(first).toBeDefined();
    const rows = departureRows(noon, first?.key ?? null);
    expect(rows.filter((row) => row.mine).map((row) => row.key)).toEqual([first?.key]);
  });

  it('moves a flight from boarding to departed as the minutes pass', () => {
    const flight = flightsFrom('riverside-intl', 2, FLIGHTS.scheduleSeed)[2];
    expect(flight).toBeDefined();
    if (flight === undefined) return;
    const status = (minute: number): string | undefined =>
      departureRows(minute).find((row) => row.key === flight.flightId)?.cells[4];
    expect(status(flight.departsAt - FLIGHTS.boardingOpensSimMinutes + 1)).toBe(
      AIRPORT_COPY.board.boarding,
    );
    expect(status(flight.departsAt + 1)).toBe(AIRPORT_COPY.board.departed);
  });
});

describe('the arrivals board', () => {
  it('lists landings with the belt their bags come out on', () => {
    const rows = arrivalRows(noon);
    expect(rows.length).toBeGreaterThan(0);
    for (const row of rows) expect(['1', '2', '3']).toContain(row.cells[3]);
  });
});

describe('the gate screen', () => {
  it("names the gate's next flight, gold for the player's own", () => {
    const screen = gateScreen('1', noon);
    expect(screen.flight).not.toBe('');
    const row = departureRows(noon).find((r) => r.cells[3] === '1');
    expect(gateScreen('1', noon, row?.key ?? null).mine).toBe(true);
  });

  it('keeps a late flight on its late time once it boards', () => {
    let late = 0;
    for (let now = 1440; now < 4 * 1440; now += 5) {
      const row = gateBoard('1', now, FLIGHTS.scheduleSeed);
      if (row === null) continue;
      expect(gateScreen('1', now).time).toBe(clockLabel(row.expectedAt));
      if (row.status === 'boarding' && row.expectedAt !== row.scheduledAt) late += 1;
    }
    expect(late).toBeGreaterThan(0);
  });
});
