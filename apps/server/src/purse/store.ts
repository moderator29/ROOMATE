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

import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { z } from 'zod';
import { purseEntrySchema } from '@roomate/shared';
import type { PurseRecord } from './ledger.js';

export interface PurseStore {
  read(playerId: string): Promise<PurseRecord | null>;
  /**
   * Write `next` if the stored version is `expected` (null: there must be no
   * record yet). False means somebody else wrote first: read again and decide
   * again.
   */
  write(next: PurseRecord, expected: number | null): Promise<boolean>;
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
}

const recordSchema = z.object({
  playerId: z.string(),
  version: z.number().int().positive(),
  balanceMinor: z.number().int().nonnegative(),
  owned: z.record(z.string(), z.number().int().positive()),
  entries: z.array(purseEntrySchema),
  onceKeys: z.array(z.string()),
  claimedLocal: z.boolean(),
  secretHash: z.string().optional(),
});

/** A player id as a file name: ids are minted here and hold nothing else. */
const SAFE_ID = /^[a-z]_[A-Za-z0-9_-]{8,64}$/;

/**
 * Purses as files, one per player, in one directory.
 *
 * For one server process: the version check is made in this process, so two
 * processes sharing a directory are not safe and must use Postgres. A write
 * goes to a temporary file and is renamed over the old one, so a crash
 * mid-write leaves the old record whole rather than half a new one.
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
    return recordSchema.parse(JSON.parse(text));
  }

  write(next: PurseRecord, expected: number | null): Promise<boolean> {
    const path = this.#path(next.playerId);
    const after = (this.#queue.get(next.playerId) ?? Promise.resolve()).then(async () => {
      const stored = await this.read(next.playerId);
      if ((stored?.version ?? null) !== expected) return false;
      await mkdir(this.#dir, { recursive: true });
      const temporary = `${path}.${String(process.pid)}.tmp`;
      await writeFile(temporary, JSON.stringify(next), 'utf8');
      await rename(temporary, path);
      return true;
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
