import { describe, expect, it } from 'vitest';
import { ARRIVALS_SHOW, BAGGAGE_BELTS, DEPARTURES_SHOW, FLIGHTS } from '@roomate/content';
import {
  arrivalBoardStatus,
  arrivalsBoard,
  beltFor,
  departureBoardStatus,
  departuresBoard,
  gateBoard,
  partnerDeparturesBoard,
} from './boards.js';
import { airfieldAt } from './airfield.js';
import { flightsFrom, type FlightDeparture } from './schedule.js';

const SEED = FLIGHTS.scheduleSeed;
const DAY2 = 1440;

function flight(departsAt: number, delayMinutes = 0): FlightDeparture {
  return {
    flightId: 'test-d2-0',
    routeId: 'riverside-saltmere',
    carrier: 'bandit',
    label: 'ROOMATE 200',
    from: 'riverside-intl',
    to: 'saltmere-coast',
    toName: 'Saltmere',
    scheduledAt: departsAt - delayMinutes,
    delayMinutes,
    departsAt,
    arrivesAt: departsAt + 70,
    gate: '1',
  };
}

describe('a departure row through its day', () => {
  const f = flight(1000);

  it('walks from on time to departed as the clock runs', () => {
    expect(departureBoardStatus(f, 1000 - FLIGHTS.checkInOpensSimMinutes - 1)).toBe('on-time');
    expect(departureBoardStatus(f, 1000 - FLIGHTS.checkInOpensSimMinutes + 1)).toBe('check-in');
    expect(
      departureBoardStatus(
        f,
        1000 - FLIGHTS.boardingOpensSimMinutes - DEPARTURES_SHOW.goToGateFor + 1,
      ),
    ).toBe('go-to-gate');
    expect(departureBoardStatus(f, 1000 - FLIGHTS.boardingOpensSimMinutes + 1)).toBe('boarding');
    expect(
      departureBoardStatus(
        f,
        1000 - FLIGHTS.gateClosesSimMinutes - DEPARTURES_SHOW.finalCallFor + 1,
      ),
    ).toBe('final-call');
    expect(departureBoardStatus(f, 1000 - FLIGHTS.gateClosesSimMinutes + 1)).toBe('gate-closed');
    expect(departureBoardStatus(f, 1000)).toBe('departed');
  });

  it('says delayed, once the delay is known, until check-in closes', () => {
    const late = flight(1000, 25);
    expect(departureBoardStatus(late, 700)).toBe('on-time');
    expect(departureBoardStatus(late, 1000 - DEPARTURES_SHOW.delayKnownWithin)).toBe('delayed');
    /* Check-in opens before the delay is known; then the delay replaces it. */
    expect(departureBoardStatus(late, 1000 - FLIGHTS.checkInOpensSimMinutes + 1)).toBe('check-in');
    expect(departureBoardStatus(late, 1000 - FLIGHTS.boardingOpensSimMinutes + 1)).toBe('boarding');
  });

  it('never goes backwards', () => {
    const order = [
      'on-time',
      'check-in',
      'go-to-gate',
      'boarding',
      'final-call',
      'gate-closed',
      'departed',
    ];
    let last = 0;
    for (let now = 600; now <= 1010; now += 0.5) {
      const at = order.indexOf(departureBoardStatus(f, now));
      expect(at).toBeGreaterThanOrEqual(last);
      last = at;
    }
  });
});

describe('an arrival row through its day', () => {
  const f = flight(1000);

  it('lands, puts its bags on a belt, and arrives', () => {
    expect(arrivalBoardStatus(f, f.arrivesAt - ARRIVALS_SHOW.approachFrom - 1)).toBe('on-time');
    expect(arrivalBoardStatus(f, f.arrivesAt - 1)).toBe('approach');
    expect(arrivalBoardStatus(f, f.arrivesAt)).toBe('landed');
    expect(arrivalBoardStatus(f, f.arrivesAt + ARRIVALS_SHOW.bagsAfter)).toBe('baggage');
    expect(
      arrivalBoardStatus(f, f.arrivesAt + ARRIVALS_SHOW.bagsAfter + ARRIVALS_SHOW.bagsFor),
    ).toBe('arrived');
  });

  it('gives each flight one belt, the same everywhere', () => {
    expect(BAGGAGE_BELTS).toContain(beltFor('saltmere-riverside-d2-0'));
    expect(beltFor('saltmere-riverside-d2-0')).toBe(beltFor('saltmere-riverside-d2-0'));
  });
});

describe('the boards over a day', () => {
  it('shows the departures due next, soonest first, never more rows than it holds', () => {
    let filled = 0;
    for (let now = DAY2; now < DAY2 + 1440; now += 7) {
      const rows = departuresBoard(now, SEED);
      expect(rows.length).toBeLessThanOrEqual(FLIGHTS.boardRows);
      if (rows.length > 0) filled += 1;
      for (let i = 1; i < rows.length; i += 1) {
        expect(rows[i]?.scheduledAt ?? 0).toBeGreaterThanOrEqual(rows[i - 1]?.scheduledAt ?? 0);
      }
    }
    /* Only the small hours, after the last flight and before the first is due, may be empty. */
    expect(filled).toBeGreaterThan((1440 / 7) * 0.7);
  });

  it('keeps a departed flight up for a few minutes, then lets it go', () => {
    const first = flightsFrom('riverside-intl', 2, SEED)[0];
    expect(first).toBeDefined();
    if (first === undefined) return;
    const just = departuresBoard(first.departsAt + 1, SEED).find(
      (r) => r.flightId === first.flightId,
    );
    expect(just?.status).toBe('departed');
    const later = departuresBoard(first.departsAt + DEPARTURES_SHOW.keepDeparted + 1, SEED);
    expect(later.some((r) => r.flightId === first.flightId)).toBe(false);
  });

  it('calls a flight departed when its aircraft is pushing back, and landed when it is on the runway', () => {
    const first = flightsFrom('riverside-intl', 2, SEED)[0];
    if (first === undefined) return;
    const row = departuresBoard(first.departsAt + 1, SEED).find(
      (r) => r.flightId === first.flightId,
    );
    const plane = airfieldAt(first.departsAt + 1, SEED).find((a) => a.id === first.flightId);
    expect(row?.status).toBe('departed');
    expect(plane?.phase).toBe('pushback');

    const arrival = arrivalsBoard(DAY2 + 600, SEED)[0];
    if (arrival === undefined) return;
    const landed = arrivalsBoard(arrival.expectedAt + 0.2, SEED).find(
      (r) => r.flightId === arrival.flightId,
    );
    const down = airfieldAt(arrival.expectedAt + 0.2, SEED).find(
      (a) => a.id === `${arrival.flightId}-in`,
    );
    expect(landed?.status).toBe('landed');
    expect(down?.phase).toBe('rollout');
  });

  it('shows arrivals from the other airports only, with a belt each', () => {
    const rows = arrivalsBoard(DAY2 + 700, SEED);
    expect(rows.length).toBeGreaterThan(0);
    for (const row of rows) {
      expect(['Saltmere', 'Whitepine']).toContain(row.fromName);
      expect(BAGGAGE_BELTS).toContain(row.belt);
    }
  });

  it('puts the next flight from each gate on its gate screen', () => {
    const now = DAY2 + 600;
    for (const gate of ['1', '2']) {
      const row = gateBoard(gate, now, SEED);
      expect(row?.gate).toBe(gate);
    }
  });

  it('uses both gates through the day', () => {
    const gates = new Set(flightsFrom('riverside-intl', 2, SEED).map((f) => f.gate));
    expect(gates).toEqual(new Set(['1', '2']));
  });
});

describe('what the boards know in advance', () => {
  it('never shows a delay more than two hours before the flight was due', () => {
    for (let now = 1440; now < 2880; now += 30) {
      for (const row of departuresBoard(now, FLIGHTS.scheduleSeed, 64)) {
        if (row.status === 'delayed') {
          expect(row.scheduledAt - now).toBeLessThanOrEqual(DEPARTURES_SHOW.delayKnownWithin);
        }
      }
    }
  });

  it('lists only flights due within its horizon, never the next day running on', () => {
    for (let now = 1440; now < 2880; now += 45) {
      for (const row of departuresBoard(now, FLIGHTS.scheduleSeed, 64)) {
        expect(row.scheduledAt - now).toBeLessThan(DEPARTURES_SHOW.horizon);
      }
      for (const row of arrivalsBoard(now, FLIGHTS.scheduleSeed, 64)) {
        expect(row.expectedAt - now).toBeLessThan(ARRIVALS_SHOW.horizon);
      }
    }
  });
});

describe('partner departures on the board', () => {
  it('lists the partner flights due soon, soonest first, on the far gates only', () => {
    const now = 1440 + 9 * 60;
    const rows = partnerDeparturesBoard(now, 6);
    expect(rows.length).toBeGreaterThan(0);
    for (let i = 1; i < rows.length; i += 1) {
      expect(rows[i]?.scheduledAt ?? 0).toBeGreaterThanOrEqual(rows[i - 1]?.scheduledAt ?? 0);
    }
    for (const row of rows) {
      expect(['1', '2']).not.toContain(row.gate);
      expect(row.label).toMatch(/^(Owlwing|Corala) \d+$/);
    }
  });

  it('moves a partner flight through its day like ours: check-in, boarding, departed', () => {
    const flightAt = 1440 + 9 * 60 + 40;
    const find = (now: number) =>
      partnerDeparturesBoard(now, 64).find((row) => row.scheduledAt === flightAt)?.status;
    expect(find(flightAt - 120)).toBe('check-in');
    expect(find(flightAt - 30)).toBe('boarding');
    expect(find(flightAt + 5)).toBe('departed');
    expect(find(flightAt + 30)).toBeUndefined();
  });
});
