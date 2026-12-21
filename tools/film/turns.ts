/**
 * Turns on a shared render lock. A film page takes minutes to reach a frame
 * in the middle of a set, so the page is kept open and the machine is
 * shared instead: the lock is held only while the page is worked, and
 * between turns the page sits still (its clock only moves when stepped).
 * `flock` holds the file for as long as its child reads our end of a pipe,
 * so a renderer that dies lets go of it.
 */

import { spawn, type ChildProcess } from 'node:child_process';
import { once } from 'node:events';

export interface TurnRules {
  readonly lock: string;
  /** A turn is given up at the first chance after this many seconds. */
  readonly seconds: number;
  /** A turn that has somehow run this long ends the whole renderer. */
  readonly hardSeconds: number;
  /** Seconds off the lock after every turn. */
  readonly rest: number;
}

export class Turns {
  private readonly rules: TurnRules;
  private holder: ChildProcess | null = null;
  private since = 0;
  private restedAt = 0;
  private guard: NodeJS.Timeout | undefined;

  constructor(rules: TurnRules) {
    this.rules = rules;
  }

  /** Waits out the rest, then for the lock. Nothing to do if it is held already. */
  async take(): Promise<void> {
    if (this.holder !== null) return;
    const wait = this.restedAt - Date.now();
    if (wait > 0) await new Promise((done) => setTimeout(done, wait));
    const child = spawn('flock', [this.rules.lock, 'sh', '-c', 'echo held; cat > /dev/null'], {
      stdio: ['pipe', 'pipe', 'inherit'],
    });
    this.holder = child;
    const ended = once(child, 'exit').then(() => {
      throw new Error('The render lock was lost before it was held.');
    });
    /* Only the race below reads it: a normal exit later is not an error. */
    ended.catch(() => undefined);
    await Promise.race([once(child.stdout, 'data'), ended]);
    this.since = Date.now();
    this.guard = setTimeout(() => {
      console.log(`turn over ${String(this.rules.hardSeconds)} s: stopping`);
      process.exit(9);
    }, this.rules.hardSeconds * 1000);
  }

  spent(): boolean {
    return this.holder !== null && Date.now() - this.since > this.rules.seconds * 1000;
  }

  /** Lets go of the lock and starts the rest. */
  async give(): Promise<void> {
    const child = this.holder;
    if (child === null) return;
    clearTimeout(this.guard);
    const gone = once(child, 'exit');
    child.stdin?.end();
    await gone;
    this.holder = null;
    this.restedAt = Date.now() + this.rules.rest * 1000;
    console.log(
      `${new Date().toISOString().slice(11, 19)} turn of ${((Date.now() - this.since) / 1000).toFixed(0)} s given up`,
    );
  }

  /** Between two pieces of work: if the turn is spent, rest and take another. */
  async breathe(): Promise<void> {
    if (!this.spent()) return;
    await this.give();
    await this.take();
  }
}
