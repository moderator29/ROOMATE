/**
 * What the flight boards say, row by row, as plain text cells: the
 * departures board, the arrivals board and the screen over each gate desk.
 * The flap board paints these; the rules that make them (which status at
 * which minute, which belt, which rows stay up) are the sim's
 * (`flight/boards.ts`), so every client reads the same board at the same
 * minute.
 */

import { AIRPORT_COPY, FLIGHTS, clockLabel } from '@roomate/content';
import {
  arrivalsBoard,
  departuresBoard,
  gateBoard,
  partnerDeparturesBoard,
  type ArrivalBoardStatus,
  type DepartureBoardStatus,
} from '@roomate/sim';

/** How a row's status is lit: green for go, amber for waiting, coral for stop, dim for gone. */
export type RowTone = 'go' | 'wait' | 'stop' | 'gone';

export interface BoardRow {
  /** The flight the row is for, so a change of row can be told from a change of status. */
  readonly key: string;
  readonly cells: readonly string[];
  readonly tone: RowTone;
  /** The player's own booked flight. */
  readonly mine: boolean;
  /** Its status blinks (boarding, final call, bags on the belt). */
  readonly blink: boolean;
}

/** A board's columns: a heading and a width in characters. */
export interface BoardColumn {
  readonly title: string;
  readonly chars: number;
}

const B = AIRPORT_COPY.board;
const COL = AIRPORT_COPY.columns;

/** Rows a board holds: two pages of the board's height. */
export const BOARD_ROWS = FLIGHTS.boardRows * 2;

export const DEPARTURE_COLUMNS: readonly BoardColumn[] = [
  { title: COL.time, chars: 5 },
  { title: COL.to, chars: 13 },
  { title: COL.flight, chars: 14 },
  { title: COL.gate, chars: 4 },
  { title: COL.status, chars: 13 },
];

export const ARRIVAL_COLUMNS: readonly BoardColumn[] = [
  { title: COL.time, chars: 5 },
  { title: COL.from, chars: 13 },
  { title: COL.flight, chars: 14 },
  { title: COL.belt, chars: 4 },
  { title: COL.status, chars: 13 },
];

const DEPARTURE_TEXT: Readonly<Record<DepartureBoardStatus, string>> = {
  'on-time': B.onTime,
  delayed: B.delayed,
  'check-in': B.checkIn,
  'go-to-gate': B.goToGate,
  boarding: B.boarding,
  'final-call': B.finalCall,
  'gate-closed': B.gateClosed,
  departed: B.departed,
};

const DEPARTURE_TONE: Readonly<Record<DepartureBoardStatus, RowTone>> = {
  'on-time': 'wait',
  delayed: 'stop',
  'check-in': 'go',
  'go-to-gate': 'go',
  boarding: 'go',
  'final-call': 'stop',
  'gate-closed': 'stop',
  departed: 'gone',
};

const ARRIVAL_TEXT: Readonly<Record<ArrivalBoardStatus, string>> = {
  'on-time': B.onTime,
  delayed: B.delayed,
  approach: B.approach,
  landed: B.landed,
  baggage: B.baggage,
  arrived: B.arrived,
};

const ARRIVAL_TONE: Readonly<Record<ArrivalBoardStatus, RowTone>> = {
  'on-time': 'wait',
  delayed: 'stop',
  approach: 'go',
  landed: 'go',
  baggage: 'go',
  arrived: 'gone',
};

/** A delayed flight shows its new time beside the word. */
function withTime(text: string, delayed: boolean, expectedAt: number): string {
  return delayed ? `${text} ${clockLabel(expectedAt)}` : text;
}

/**
 * The departures board at a minute, the player's flight marked: ROOMATE's
 * flights and the partner airlines' between them, in time order.
 */
export function departureRows(now: number, mine: string | null = null): readonly BoardRow[] {
  const ours = departuresBoard(now, FLIGHTS.scheduleSeed, BOARD_ROWS).map((row) => ({
    at: row.scheduledAt,
    row: {
      key: row.flightId,
      cells: [
        clockLabel(row.scheduledAt),
        row.toName,
        row.label,
        row.gate,
        withTime(DEPARTURE_TEXT[row.status], row.status === 'delayed', row.expectedAt),
      ],
      tone: DEPARTURE_TONE[row.status],
      mine: row.flightId === mine,
      blink: row.status === 'boarding' || row.status === 'final-call',
    },
  }));
  const partners = partnerDeparturesBoard(now, BOARD_ROWS).map((row) => ({
    at: row.scheduledAt,
    row: {
      key: row.flightId,
      cells: [
        clockLabel(row.scheduledAt),
        row.toName,
        row.label,
        row.gate,
        DEPARTURE_TEXT[row.status],
      ],
      tone: DEPARTURE_TONE[row.status],
      mine: false,
      blink: row.status === 'boarding' || row.status === 'final-call',
    },
  }));
  return [...ours, ...partners]
    .sort((a, b) => a.at - b.at || a.row.key.localeCompare(b.row.key))
    .slice(0, BOARD_ROWS)
    .map((entry) => entry.row);
}

/** The arrivals board at a minute. */
export function arrivalRows(now: number): readonly BoardRow[] {
  return arrivalsBoard(now, FLIGHTS.scheduleSeed, BOARD_ROWS).map((row) => ({
    key: row.flightId,
    cells: [
      clockLabel(row.scheduledAt),
      row.fromName,
      row.label,
      row.belt,
      withTime(ARRIVAL_TEXT[row.status], row.status === 'delayed', row.expectedAt),
    ],
    tone: ARRIVAL_TONE[row.status],
    mine: false,
    blink: row.status === 'baggage',
  }));
}

/** What a gate's screen says: its next flight, or that nothing is due. */
export interface GateScreen {
  readonly gate: string;
  readonly flight: string;
  readonly to: string;
  readonly time: string;
  readonly status: string;
  readonly tone: RowTone;
  readonly mine: boolean;
}

export function gateScreen(gate: string, now: number, mine: string | null = null): GateScreen {
  const row = gateBoard(gate, now, FLIGHTS.scheduleSeed);
  if (row === null) {
    return {
      gate,
      flight: '',
      to: AIRPORT_COPY.gateScreen.none,
      time: '',
      status: '',
      tone: 'gone',
      mine: false,
    };
  }
  return {
    gate,
    flight: row.label,
    to: row.toName,
    /* When it goes, late or not, and still once it boards: the time on the passes in his queue. */
    time: clockLabel(row.expectedAt),
    status: DEPARTURE_TEXT[row.status],
    tone: DEPARTURE_TONE[row.status],
    mine: row.flightId === mine,
  };
}
