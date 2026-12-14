/**
 * Per-player and per-address limits, and the token budgets.
 *
 * Fixed windows (one minute, one UTC day) counted in memory. On Vercel each
 * running instance keeps its own counts, so a busy day spread over several
 * instances can let a little more through than the numbers say. When the
 * admin database is set up, `supabasePlayerLimits` (`supabase.ts`) counts
 * each player in one shared row instead and uses these only when the
 * database cannot be asked. The account's own spend limit is the hard
 * backstop (`docs/DEPLOY.md`, "Nosy").
 */

const MINUTE_MS = 60_000;
const DAY_MS = 86_400_000;
/** Keys kept before the oldest are dropped, so a flood of new ids cannot fill memory. */
const MAX_KEYS = 20_000;

export type Clock = () => number;

interface Window {
  start: number;
  count: number;
}

/** A count per key inside a fixed window. */
class WindowCounts {
  private readonly windows = new Map<string, Window>();

  constructor(private readonly length: number) {}

  private current(key: string, now: number): Window {
    const start = Math.floor(now / this.length) * this.length;
    const found = this.windows.get(key);
    if (found !== undefined && found.start === start) return found;
    if (this.windows.size >= MAX_KEYS) {
      const oldest = this.windows.keys().next();
      if (oldest.done !== true) this.windows.delete(oldest.value);
    }
    const fresh = { start, count: 0 };
    this.windows.delete(key);
    this.windows.set(key, fresh);
    return fresh;
  }

  count(key: string, now: number): number {
    return this.current(key, now).count;
  }

  add(key: string, now: number, amount: number): void {
    this.current(key, now).count += amount;
  }

  /** Seconds until this key's window turns over. */
  retryAfter(key: string, now: number): number {
    const start = this.current(key, now).start;
    return Math.max(1, Math.ceil((start + this.length - now) / 1000));
  }
}

export interface RateVerdict {
  readonly ok: boolean;
  /** Seconds to wait, when not ok. */
  readonly retryAfter: number;
}

/** Requests per minute and per day, for one kind of key. */
export class RateLimit {
  private readonly minute = new WindowCounts(MINUTE_MS);
  private readonly day = new WindowCounts(DAY_MS);

  constructor(
    private readonly perMinute: number,
    private readonly perDay: number,
    private readonly now: Clock,
  ) {}

  /** Counts one request when it is allowed; refuses it without counting otherwise. */
  take(key: string): RateVerdict {
    const now = this.now();
    if (this.minute.count(key, now) >= this.perMinute) {
      return { ok: false, retryAfter: this.minute.retryAfter(key, now) };
    }
    if (this.day.count(key, now) >= this.perDay) {
      return { ok: false, retryAfter: this.day.retryAfter(key, now) };
    }
    this.minute.add(key, now, 1);
    this.day.add(key, now, 1);
    return { ok: true, retryAfter: 0 };
  }
}

const EVERYONE = '*';

/** Model tokens a day, per player and for everyone together. */
export class TokenBudget {
  private readonly day = new WindowCounts(DAY_MS);

  constructor(
    private readonly perPlayer: number,
    private readonly forAll: number,
    private readonly now: Clock,
  ) {}

  /** Whether one more model question may start. */
  allows(player: string): boolean {
    const now = this.now();
    return (
      this.day.count(`p:${player}`, now) < this.perPlayer &&
      this.day.count(EVERYONE, now) < this.forAll
    );
  }

  spend(player: string, tokens: number): void {
    const now = this.now();
    this.day.add(`p:${player}`, now, tokens);
    this.day.add(EVERYONE, now, tokens);
  }
}

/** Whether one player may ask the model now. */
export type PlayerVerdict = 'ok' | 'rate-limited' | 'budget';

/** A player's model allowance: questions a minute and a day, and tokens a day. */
export interface PlayerLimits {
  /** Takes one model question when allowed; counts nothing otherwise. */
  take(player: string): Promise<PlayerVerdict>;
  /** Tokens one question used, once it is answered. */
  spend(player: string, tokens: number): void;
}

/** The allowance counted in this instance's memory. */
export function memoryPlayerLimits(
  limits: {
    readonly perMinute: number;
    readonly perDay: number;
    readonly tokensPerPlayer: number;
    readonly tokensForAll: number;
  },
  now: Clock,
): PlayerLimits {
  const rate = new RateLimit(limits.perMinute, limits.perDay, now);
  const tokens = new TokenBudget(limits.tokensPerPlayer, limits.tokensForAll, now);
  return {
    take: (player) => {
      if (!tokens.allows(player)) return Promise.resolve('budget');
      return Promise.resolve(rate.take(player).ok ? 'ok' : 'rate-limited');
    },
    spend: (player, used) => tokens.spend(player, used),
  };
}
