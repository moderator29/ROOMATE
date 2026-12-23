/**
 * Turns on a shared render lock. A film page takes minutes to reach a frame
 * in the middle of a set, so the page is kept open and the machine is
 * shared instead: the lock is held only while the page is worked, and
 * between turns the page sits still (its clock only moves when stepped).
 * `flock` holds the file for as long as its child reads our end of a pipe,
 * so a renderer that dies lets go of it. The child has its own clock too: at
 * the hard limit it lets go and kills a renderer that is hung.
 */

import { spawn, type ChildProcess } from 'node:child_process';
import { once } from 'node:events';

/** Longest single wait for the lock, seconds; then the wait starts over. */
const LONGEST_WAIT = 1500;
/** What `flock` exits with when that wait ran out. */
const NOT_IN_TIME = 75;

export interface TurnRules {
  readonly lock: string;
  /** A turn is given up at the first chance after this many seconds. */
  readonly seconds: number;
  /** A turn that has somehow run this long ends the whole renderer. */
  readonly hardSeconds: number;
  /** Seconds off the lock after every turn. */
  readonly rest: number;
}

/** Every film tool's turn: under three minutes, the founder's own limit. Nobody raises it. */
export const FILM_TURN = { seconds: 170, hardSeconds: 178, rest: 5 } as const;
/** Seconds kept free before the hard stop, and how many pieces of work are looked back on. */
const MARGIN = 3;
const LOOK_BACK = 5;

/** Whether a turn this old has to end now: it is spent, or work as long as the last few pieces may not fit. */
export function turnIsOver(
  age: number,
  pieces: readonly number[],
  rules: Pick<TurnRules, 'seconds' | 'hardSeconds'>,
): boolean {
  return age > rules.seconds || age + Math.max(0, ...pieces) > rules.hardSeconds - MARGIN;
}

export class Turns {
  private readonly rules: TurnRules;
  private holder: ChildProcess | null = null;
  private since = 0;
  private breathed = 0;
  private pieces: number[] = [];
  private restedAt = 0;
  private guard: NodeJS.Timeout | undefined;

  constructor(rules: TurnRules) {
    this.rules = rules;
    /* Stopped while waiting: the wait goes too, or it would take the lock for nobody. */
    process.on('exit', () => this.holder?.kill());
    for (const signal of ['SIGTERM', 'SIGINT', 'SIGHUP'] as const)
      process.on(signal, () => process.exit(1));
  }

  /** Waits out the rest, then for the lock. Nothing to do if it is held already. */
  async take(): Promise<void> {
    if (this.holder !== null) return;
    const wait = this.restedAt - Date.now();
    if (wait > 0) await new Promise((done) => setTimeout(done, wait));
    while (!(await this.ask()));
    this.since = Date.now();
    this.breathed = this.since;
    this.guard = setTimeout(() => {
      console.log(`turn over ${String(this.rules.hardSeconds)} s: stopping`);
      process.exit(9);
    }, this.rules.hardSeconds * 1000);
  }

  /** One wait for the lock. True once it is held. */
  private async ask(): Promise<boolean> {
    const { lock, hardSeconds } = this.rules;
    const hold = `echo held; timeout -k 5 ${String(hardSeconds)} cat > /dev/null; [ $? -ne 124 ] || kill -9 ${String(process.pid)}`;
    const child = spawn(
      'flock',
      ['-w', String(LONGEST_WAIT), '-E', String(NOT_IN_TIME), lock, 'sh', '-c', hold],
      { stdio: ['pipe', 'pipe', 'inherit'] },
    );
    this.holder = child;
    const ended = once(child, 'exit').then(([code]: unknown[]) => {
      if (code === NOT_IN_TIME) return false;
      throw new Error('The render lock was lost before it was held.');
    });
    /* Only the race reads it: a normal exit later is not an error. */
    ended.catch(() => undefined);
    return Promise.race([once(child.stdout, 'data').then(() => true), ended]);
  }

  spent(): boolean {
    return this.holder !== null && Date.now() - this.since > this.rules.seconds * 1000;
  }

  /** Between two shots: a turn younger than this many seconds goes on with the next one. */
  async giveAfter(seconds: number): Promise<void> {
    if (Date.now() - this.since >= seconds * 1000) await this.give();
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

  /** Before one piece of work that may take half a minute: a turn older than this many seconds is handed on first. */
  async renew(seconds: number): Promise<void> {
    if (this.holder === null || Date.now() - this.since < seconds * 1000) return;
    await this.give();
    await this.take();
  }

  /** Between two pieces of work: if the turn is spent, rest and take another. */
  async breathe(): Promise<void> {
    if (this.holder === null) return;
    const now = Date.now();
    this.pieces = [...this.pieces.slice(1 - LOOK_BACK), (now - this.breathed) / 1000];
    this.breathed = now;
    if (!turnIsOver((now - this.since) / 1000, this.pieces, this.rules)) return;
    await this.give();
    await this.take();
  }
}
