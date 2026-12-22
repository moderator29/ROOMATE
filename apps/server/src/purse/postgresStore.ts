/**
 * Purses in Postgres, for more than one server process.
 *
 * The same two calls as every other store: read a record, and write the
 * next one only if the stored version is the one that was read. Here the
 * check is made by the database, inside `purse_write`, in the transaction
 * that writes the row and its ledger lines, so two processes deciding for
 * one player at one moment cannot both win.
 *
 * The server connects as a role that can do exactly two things: execute
 * `purse_read` and `purse_write`
 * (`supabase/migrations/20261222120000_roomate_purse.sql`). It has no right
 * to the tables, and it is never the service-role key. One environment
 * variable, `PURSE_DATABASE_URL`, holds the connection string.
 */

import { Pool } from 'pg';
import { z } from 'zod';
import type { Mark, PurseRecord } from './ledger.js';
import type { ReadDaysBefore } from './service.js';
import { parseRecord, type PurseStore } from './store.js';

/** The one thing this store needs from a database: run a statement. */
export interface Runner {
  query(text: string, values: readonly unknown[]): Promise<{ rows: readonly unknown[] }>;
}

/**
 * How many of the newest ledger lines are sent with each write.
 *
 * The database keeps only the ones it does not have and refuses a write
 * that would leave a gap, so this is only a ceiling on how many lines one
 * write may add. One press adds one line, a comedy bit a handful.
 */
const LINES_SENT = 200;

const readSchema = z.object({
  playerId: z.string(),
  version: z.number().int().positive(),
  openedAt: z.number(),
  balanceMinor: z.number().int().nonnegative(),
  body: z.record(z.string(), z.unknown()),
  ledger: z.array(
    z.object({
      id: z.number().int().positive(),
      kind: z.string(),
      amountMinor: z.number().int().positive(),
      balanceAfter: z.number().int().nonnegative(),
      day: z.number().int(),
      minuteOfDay: z.number().int(),
      counterparty: z.string(),
      note: z.string(),
      intentId: z.string(),
      markType: z.string(),
      markId: z.string(),
      markCount: z.number().int().positive(),
      at: z.number(),
    }),
  ),
});

/** A record as `purse_read` returns it, put back together. */
export function recordFromRead(stored: unknown): PurseRecord {
  const read = readSchema.parse(stored);
  const { username, inventory, receipts, ...rest } = read.body;
  return parseRecord({
    ...rest,
    playerId: read.playerId,
    version: read.version,
    openedAt: read.openedAt,
    till: {
      holdings: {
        wallet: {
          username,
          balanceMinor: read.balanceMinor,
          ledger: read.ledger.map((line) => ({
            id: line.id,
            kind: line.kind,
            amountMinor: line.amountMinor,
            balanceAfter: line.balanceAfter,
            day: line.day,
            minuteOfDay: line.minuteOfDay,
            counterparty: line.counterparty,
            note: line.note,
          })),
        },
        inventory,
      },
      receipts,
    },
    marks: read.ledger.map((line): Mark => ({
      intentId: line.intentId,
      type: line.markType,
      id: line.markId,
      count: line.markCount,
      at: line.at,
    })),
  });
}

/** What `purse_write` is handed for a record: the row's body, and its newest lines. */
export function writeArguments(record: PurseRecord): {
  readonly body: Record<string, unknown>;
  readonly lines: readonly Record<string, unknown>[];
} {
  /*
   * What has a column or a table of its own is taken out, and all the rest is
   * the body. It was a list of what to keep once, and a field added to the
   * record and not to the list was written nowhere and lost without a word.
   */
  const { playerId: _id, version: _version, openedAt: _opened, till, marks, ...rest } = record;
  const wallet = till.holdings.wallet;
  const body: Record<string, unknown> = {
    ...rest,
    username: wallet.username,
    inventory: till.holdings.inventory,
    receipts: till.receipts,
  };
  const from = Math.max(0, wallet.ledger.length - LINES_SENT);
  const lines = wallet.ledger.slice(from).map((txn, offset) => {
    const mark = marks[from + offset];
    if (mark === undefined) throw new Error('A purse has a ledger line with no mark.');
    return {
      id: txn.id,
      kind: txn.kind,
      amountMinor: txn.amountMinor,
      balanceAfter: txn.balanceAfter,
      day: txn.day,
      minuteOfDay: txn.minuteOfDay,
      counterparty: txn.counterparty,
      note: txn.note,
      intentId: mark.intentId,
      markType: mark.type,
      markId: mark.id,
      markCount: mark.count,
      at: mark.at,
    };
  });
  return { body, lines };
}

export class PostgresPurseStore implements PurseStore {
  readonly #db: Runner;

  constructor(db: Runner) {
    this.#db = db;
  }

  async read(playerId: string): Promise<PurseRecord | null> {
    const result = await this.#db.query('select public.purse_read($1) as purse', [playerId]);
    const row = result.rows[0] as { purse: unknown } | undefined;
    return row === undefined || row.purse === null ? null : recordFromRead(row.purse);
  }

  async write(next: PurseRecord, expected: number | null): Promise<boolean> {
    const { body, lines } = writeArguments(next);
    const result = await this.#db.query(
      'select public.purse_write($1, $2, $3, to_timestamp($4::double precision / 1000), $5, $6::jsonb, $7::jsonb) as written',
      [
        next.playerId,
        expected,
        next.version,
        next.openedAt,
        next.till.holdings.wallet.balanceMinor,
        JSON.stringify(body),
        JSON.stringify(lines),
      ],
    );
    const row = result.rows[0] as { written: unknown } | undefined;
    return row?.written === true;
  }
}

const daysRowSchema = z.object({
  days: z.number().int().nonnegative(),
  last_day: z.number().int(),
});

/**
 * Reads an account's count of days from before the server kept one, through
 * the one function this role is given for it (`days_before`, written in
 * `supabase/pending`). While that is not there, this throws, and the count
 * goes on waiting.
 */
export function daysBeforeFrom(db: Runner): ReadDaysBefore {
  return async (profileId) => {
    const { rows } = await db.query('select days, last_day from public.days_before($1::uuid)', [
      profileId,
    ]);
    if (rows[0] === undefined) return null;
    const row = daysRowSchema.parse(rows[0]);
    return { days: row.days, lastDay: row.last_day };
  };
}

/**
 * A pool of connections from a connection string. Small on purpose: a purse
 * write is one short statement, and a database's connections are the first
 * thing a fleet of game servers runs out of.
 */
export function purseDatabase(connectionString: string): Runner & { end(): Promise<void> } {
  const pool = new Pool({ connectionString, max: 8, idleTimeoutMillis: 30_000 });
  // A dropped idle connection must not take the process down.
  pool.on('error', (error) => {
    console.error('A purse database connection failed:', error.message);
  });
  return {
    query: (text, values) => pool.query(text, [...values]),
    end: () => pool.end(),
  };
}
