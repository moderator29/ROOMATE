/**
 * Where purses are kept, behind the smallest interface that is safe.
 *
 * Two calls. `read` a player's record; `write` the next one only if the
 * stored version is the one the caller read. That second condition is the
 * whole of the safety: two server processes deciding for the same player at
 * the same moment cannot both win, so a balance is never written from a
 * stale read, whatever is behind the interface.
 *
 * Behind it today: memory (tests, and a server with nowhere to write) and a
 * directory of files (one process, survives a restart). Postgres comes with
 * its migration; the interface does not change for it.
 */

import { mkdir, open, readFile, rename, rm, stat, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { z } from 'zod';
import { purseLineSchema, purseReceiptSchema, spinProofSchema } from '@roomate/shared';
import { newPlayedBook } from '@roomate/sim';
import type { FlatThings, PurseRecord } from './ledger.js';

export interface PurseStore {
  read(playerId: string): Promise<PurseRecord | null>;
  /**
   * Write `next` if the stored version is `expected` (null: there must be no
   * record yet). False means somebody else wrote first: read again and decide
   * again.
   */
  write(next: PurseRecord, expected: number | null): Promise<boolean>;
  /**
   * Run `work` with this player's record held against every other writer
   * that shares the store, other processes included, where the store can do
   * that. A read, a decision and a write made inside it are one step: the
   * write cannot lose to somebody else. A store without it relies on the
   * version check alone, and its callers on reading and deciding again.
   */
  alone?<T>(playerId: string, work: () => Promise<T>): Promise<T>;
}

/** Purses in this process's memory. Gone when the process goes. */
export class MemoryPurseStore implements PurseStore {
  readonly #records = new Map<string, PurseRecord>();

  read(playerId: string): Promise<PurseRecord | null> {
    return Promise.resolve(this.#records.get(playerId) ?? null);
  }

  write(next: PurseRecord, expected: number | null): Promise<boolean> {
    const stored = this.#records.get(next.playerId);
    if ((stored?.version ?? null) !== expected) return Promise.resolve(false);
    this.#records.set(next.playerId, next);
    return Promise.resolve(true);
  }

  /** Drop a record. Only a purse that was never meant to last is dropped. */
  forget(playerId: string): void {
    this.#records.delete(playerId);
  }
}

const txnSchema = z.object({
  id: z.number().int().positive(),
  kind: z.enum([
    'earn',
    'spend',
    'transfer-out',
    'transfer-in',
    'refund',
    'rent',
    'bill',
    'save',
    'unsave',
  ]),
  amountMinor: z.number().int().positive(),
  balanceAfter: z.number().int().nonnegative(),
  day: z.number().int(),
  minuteOfDay: z.number().int(),
  counterparty: z.string(),
  note: z.string(),
});

const markSchema = z.object({
  intentId: z.string(),
  type: z.string(),
  id: z.string(),
  count: z.number().int().positive(),
  at: z.number(),
});

/**
 * What a flat sold that is not a catalogue item. These are the simulation's
 * own values, written only by this server after the simulation's own rule
 * produced them, so they are checked for being lists and read back as what
 * was written.
 */
const flatSchema = z.object({
  garage: z.object({ vehicles: z.array(z.unknown()), nextId: z.number().int().positive() }),
  tickets: z.array(z.unknown()),
  counter: z.array(z.unknown()),
  admissions: z.array(z.string()),
  stays: z.array(z.unknown()),
  barServed: z.array(z.string()),
});

const recordSchema = z.object({
  playerId: z.string(),
  version: z.number().int().positive(),
  openedAt: z.number(),
  till: z.object({
    holdings: z.object({
      wallet: z.object({
        username: z.string(),
        balanceMinor: z.number().int().nonnegative(),
        ledger: z.array(txnSchema),
      }),
      inventory: z.object({
        items: z.array(purseLineSchema),
        nextId: z.number().int().positive(),
      }),
    }),
    receipts: z.array(purseReceiptSchema),
  }),
  marks: z.array(markSchema),
  flat: flatSchema,
  onceKeys: z.array(z.string()),
  claimedLocal: z.boolean(),
  spin: z.object({
    pending: z
      .object({ ordinal: z.number().int().positive(), secret: z.string(), commit: z.string() })
      .nullable(),
    last: spinProofSchema.nullable(),
    lastAt: z.number().nullable(),
    spins: z.number().int().nonnegative(),
  }),
  owed: z.array(
    z.object({
      transferId: z.string(),
      to: z.string(),
      amountMinor: z.number().int().positive(),
      note: z.string(),
      type: z.string(),
      id: z.string(),
    }),
  ),
  /** Absent on a purse written before lives were counted. */
  lives: z
    .array(z.object({ number: z.number().int().min(2), mark: z.string(), at: z.number() }))
    .default([]),
  /** Absent on a purse written before the server counted days. */
  played: z
    .object({
      days: z.number().int().nonnegative(),
      lastDay: z.number().int(),
      minutes: z.number().int().nonnegative(),
      beatAt: z.number().nullable(),
      waiting: z.array(z.number().int()).nullable(),
      carried: z.number().int().nonnegative(),
    })
    .optional(),
  secretHash: z.string().optional(),
});

/**
 * Read a stored record back as the record it was written as.
 *
 * The coins, the things and the receipts are checked field by field. The
 * flat's extras are the one place the stored shape is taken on trust, and
 * only because nothing but this server writes them.
 */
export function parseRecord(stored: unknown): PurseRecord {
  const parsed = recordSchema.parse(stored);
  if (parsed.marks.length !== parsed.till.holdings.wallet.ledger.length) {
    throw new Error('A stored purse has a ledger and marks of different lengths.');
  }
  return {
    ...parsed,
    played: parsed.played ?? newPlayedBook(parsed.playerId.startsWith('u_')),
    flat: parsed.flat as unknown as FlatThings,
  };
}

/** A player id as a file name: ids are minted here and hold nothing else. */
const SAFE_ID = /^[a-z]_[A-Za-z0-9_-]{8,64}$/;

/** How long a lock may be held before it is taken to be a dead process's. */
const LOCK_STALE_MS = 5000;
/** How long a writer waits for a lock before giving up. */
const LOCK_WAIT_MS = 4000;

/**
 * Hold a lock file, made with the one file-system call that fails if the
 * file is already there, so two processes cannot both make it.
 *
 * A process that dies holding a lock leaves the file behind; one older than
 * `LOCK_STALE_MS` is removed, which is far longer than any write takes.
 * Returns the way to let go.
 */
export async function lockFile(path: string): Promise<() => Promise<void>> {
  const began = Date.now();
  for (;;) {
    try {
      const handle = await open(path, 'wx');
      await handle.close();
      return () => rm(path, { force: true });
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'EEXIST') throw error;
    }
    const age = await stat(path).then(
      (info) => Date.now() - info.mtimeMs,
      () => 0,
    );
    if (age > LOCK_STALE_MS) {
      await rm(path, { force: true });
      continue;
    }
    if (Date.now() - began > LOCK_WAIT_MS) throw new Error('A purse file stayed locked.');
    await new Promise((resolve) => setTimeout(resolve, 2 + Math.random() * 6));
  }
}

/**
 * Purses as files, one per player, in one directory.
 *
 * Safe for more than one process on one machine sharing the directory: the
 * version check and the write are made while holding a lock file, so two
 * processes cannot both write from the same read. It is not for machines
 * apart; that is Postgres. A write goes to a temporary file and is renamed
 * over the old one, so a crash mid-write leaves the old record whole rather
 * than half a new one.
 */
export class FilePurseStore implements PurseStore {
  readonly #dir: string;
  /** One write at a time per player, so the check and the write are one step. */
  readonly #queue = new Map<string, Promise<unknown>>();

  constructor(dir: string) {
    this.#dir = dir;
  }

  #path(playerId: string): string {
    if (!SAFE_ID.test(playerId)) throw new Error('That is not a player id.');
    return join(this.#dir, `${playerId}.json`);
  }

  async read(playerId: string): Promise<PurseRecord | null> {
    let text: string;
    try {
      text = await readFile(this.#path(playerId), 'utf8');
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') return null;
      throw error;
    }
    return parseRecord(JSON.parse(text));
  }

  /**
   * One player's turn, held with a lock file of its own, so two processes
   * over one directory take turns at a purse instead of racing for it. The
   * write inside still makes its own check under its own lock: a writer
   * that does not take turns is refused all the same.
   */
  async alone<T>(playerId: string, work: () => Promise<T>): Promise<T> {
    const path = this.#path(playerId);
    await mkdir(this.#dir, { recursive: true });
    const done = await lockFile(`${path}.turn`);
    try {
      return await work();
    } finally {
      await done();
    }
  }

  write(next: PurseRecord, expected: number | null): Promise<boolean> {
    const path = this.#path(next.playerId);
    const after = (this.#queue.get(next.playerId) ?? Promise.resolve()).then(async () => {
      await mkdir(this.#dir, { recursive: true });
      const unlock = await lockFile(`${path}.lock`);
      try {
        const stored = await this.read(next.playerId);
        if ((stored?.version ?? null) !== expected) return false;
        const temporary = `${path}.${String(process.pid)}.tmp`;
        await writeFile(temporary, JSON.stringify(next), 'utf8');
        await rename(temporary, path);
        return true;
      } finally {
        await unlock();
      }
    });
    // The queue must go on after a failed write, and must not grow for ever.
    const settled = after.catch(() => undefined);
    this.#queue.set(next.playerId, settled);
    void settled.then(() => {
      if (this.#queue.get(next.playerId) === settled) this.#queue.delete(next.playerId);
    });
    return after;
  }
}
