/**
 * Where households are kept: the same two calls as the purse's store. Read
 * a record, and write the next one only if the stored version is the one
 * that was read, so two rooms deciding for one home cannot both win.
 */

import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { lockFile } from '../purse/store.js';
import type { Runner } from '../purse/postgresStore.js';
import { isHomeId, parseHome, type HomeRecord } from './record.js';

export interface HomeStore {
  read(homeId: string): Promise<HomeRecord | null>;
  /** `expected` is the version that was read, or null for a home never saved. */
  write(next: HomeRecord, expected: number | null): Promise<boolean>;
}

/** Households in memory: a laptop, and every test. Gone on a restart. */
export class MemoryHomeStore implements HomeStore {
  readonly #homes = new Map<string, HomeRecord>();

  read(homeId: string): Promise<HomeRecord | null> {
    return Promise.resolve(this.#homes.get(homeId) ?? null);
  }

  write(next: HomeRecord, expected: number | null): Promise<boolean> {
    if ((this.#homes.get(next.homeId)?.version ?? null) !== expected) return Promise.resolve(false);
    this.#homes.set(next.homeId, next);
    return Promise.resolve(true);
  }
}

/**
 * Households as files, one per home, in one directory. Safe for more than
 * one process on one machine, by the same lock file the purse files use.
 */
export class FileHomeStore implements HomeStore {
  readonly #dir: string;

  constructor(dir: string) {
    this.#dir = dir;
  }

  #path(homeId: string): string {
    if (!isHomeId(homeId)) throw new Error('That is not a home id.');
    return join(this.#dir, `${homeId}.json`);
  }

  async read(homeId: string): Promise<HomeRecord | null> {
    let text: string;
    try {
      text = await readFile(this.#path(homeId), 'utf8');
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') return null;
      throw error;
    }
    return parseHome(JSON.parse(text));
  }

  async write(next: HomeRecord, expected: number | null): Promise<boolean> {
    const path = this.#path(next.homeId);
    await mkdir(this.#dir, { recursive: true });
    const unlock = await lockFile(`${path}.lock`);
    try {
      const stored = await this.read(next.homeId);
      if ((stored?.version ?? null) !== expected) return false;
      const temporary = `${path}.${String(process.pid)}.tmp`;
      await writeFile(temporary, JSON.stringify(next), 'utf8');
      await rename(temporary, path);
      return true;
    } finally {
      await unlock();
    }
  }
}

/**
 * Households in Postgres, for more than one machine. The version check is
 * made by the database inside `home_write`
 * (`supabase/migrations/20261222140000_roomate_homes.sql`), as the purse's
 * own least-privilege role.
 */
export class PostgresHomeStore implements HomeStore {
  readonly #db: Runner;

  constructor(db: Runner) {
    this.#db = db;
  }

  async read(homeId: string): Promise<HomeRecord | null> {
    if (!isHomeId(homeId)) throw new Error('That is not a home id.');
    const result = await this.#db.query('select public.home_read($1) as home', [homeId]);
    const row = result.rows[0] as { home: unknown } | undefined;
    return row === undefined || row.home === null ? null : parseHome(row.home);
  }

  async write(next: HomeRecord, expected: number | null): Promise<boolean> {
    if (!isHomeId(next.homeId)) throw new Error('That is not a home id.');
    const { homeId, version, ...body } = next;
    const result = await this.#db.query(
      'select public.home_write($1, $2, $3, $4::jsonb) as written',
      [homeId, expected, version, JSON.stringify(body)],
    );
    const row = result.rows[0] as { written: unknown } | undefined;
    return row?.written === true;
  }
}
