/**
 * Splitting a cost between players.
 *
 * Three raccoons share a flat, so most of what they spend is shared: rent,
 * the bill, a taxi, a crate of something. A wallet that can only send a whole
 * amount to one player makes every shared cost an argument conducted in
 * arithmetic.
 *
 * The whole file exists for one problem: **a split rarely divides.** A
 * thousand and one coins between three is not three equal shares, and a
 * screen that rounds each share and shows the total is a screen that has
 * quietly lost a coin. So:
 *
 * - Shares are whole minor units, and they always add back to the total.
 * - The remainder goes to the first players in the list, one coin each.
 *   Someone has to carry it, and the person who put the split together is a
 *   fairer place for it than nowhere.
 *
 * Nothing is random and nothing reads a clock.
 */

/** One player's share of a cost. */
export interface Share {
  readonly username: string;
  readonly amountMinor: number;
}

export interface SplitRefusal {
  readonly ok: false;
  readonly reason: string;
}

export interface SplitMade {
  readonly ok: true;
  readonly shares: readonly Share[];
  /** Always equal to the amount asked for. The screen may show it. */
  readonly totalMinor: number;
}

export type SplitResult = SplitMade | SplitRefusal;

export const SPLIT_REFUSAL = {
  notPositive: 'Enter an amount above zero.',
  notWhole: 'That is not an amount of money.',
  nobody: 'Nobody to split it with.',
  tooThin: 'That is too little to split that many ways.',
  badWeights: 'Those shares do not add up to anything.',
} as const;

function badAmount(amountMinor: number): SplitRefusal | null {
  if (!Number.isFinite(amountMinor) || !Number.isInteger(amountMinor)) {
    return { ok: false, reason: SPLIT_REFUSAL.notWhole };
  }
  if (amountMinor <= 0) return { ok: false, reason: SPLIT_REFUSAL.notPositive };
  return null;
}

/**
 * Split a cost evenly.
 *
 * The leftover coins go one each to the players at the front of the list, so
 * the shares differ by at most one and the total is exact.
 */
export function splitEven(amountMinor: number, usernames: readonly string[]): SplitResult {
  const bad = badAmount(amountMinor);
  if (bad) return bad;
  if (usernames.length === 0) return { ok: false, reason: SPLIT_REFUSAL.nobody };
  if (amountMinor < usernames.length) return { ok: false, reason: SPLIT_REFUSAL.tooThin };

  const base = Math.floor(amountMinor / usernames.length);
  const over = amountMinor - base * usernames.length;
  const shares = usernames.map((username, i) => ({
    username,
    amountMinor: base + (i < over ? 1 : 0),
  }));
  return { ok: true, shares, totalMinor: amountMinor };
}

/**
 * Split a cost by weight: two shares for whoever ate twice.
 *
 * Weights are relative and need not add to anything in particular. The
 * largest remainder gets the leftover coins, which is the method that keeps
 * the biggest share from looking short.
 */
export function splitByWeight(
  amountMinor: number,
  weights: readonly { readonly username: string; readonly weight: number }[],
): SplitResult {
  const bad = badAmount(amountMinor);
  if (bad) return bad;
  if (weights.length === 0) return { ok: false, reason: SPLIT_REFUSAL.nobody };
  if (weights.some((w) => !Number.isFinite(w.weight) || w.weight < 0)) {
    return { ok: false, reason: SPLIT_REFUSAL.badWeights };
  }
  const total = weights.reduce((sum, w) => sum + w.weight, 0);
  if (total <= 0) return { ok: false, reason: SPLIT_REFUSAL.badWeights };

  const exact = weights.map((w) => (amountMinor * w.weight) / total);
  const floors = exact.map((value) => Math.floor(value));
  let left = amountMinor - floors.reduce((sum, value) => sum + value, 0);

  // Biggest fractional part first, so the leftover lands where it is least
  // noticeable. Ties go to whoever is earlier in the list, which keeps the
  // result the same on every device.
  const order = exact
    .map((value, i) => ({ i, part: value - (floors[i] ?? 0) }))
    .sort((a, b) => b.part - a.part || a.i - b.i);

  const amounts = [...floors];
  for (const { i } of order) {
    if (left <= 0) break;
    amounts[i] = (amounts[i] ?? 0) + 1;
    left -= 1;
  }

  return {
    ok: true,
    shares: weights.map((w, i) => ({ username: w.username, amountMinor: amounts[i] ?? 0 })),
    totalMinor: amountMinor,
  };
}

/** What one player owes out of a split, or nothing if they are not in it. */
export function shareOf(shares: readonly Share[], username: string): number {
  return shares.find((share) => share.username === username)?.amountMinor ?? 0;
}

/** Whether a set of shares still adds up to what was split. */
export function sharesAddUp(shares: readonly Share[], totalMinor: number): boolean {
  return shares.reduce((sum, share) => sum + share.amountMinor, 0) === totalMinor;
}
