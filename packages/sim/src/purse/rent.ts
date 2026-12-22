/**
 * Splitting what the rent jar cannot cover between the flatmates who are
 * home.
 *
 * Even shares first. A flatmate who cannot cover an even share pays all
 * they have, and what is left is split evenly again between the others:
 * somebody always ends up covering for the one who is short, which is the
 * oldest argument a shared flat has. When everybody together cannot cover
 * it, nobody pays anything: half a rent is still a missed rent, and taking
 * it would only empty the purses of the ones who tried.
 *
 * Pure, in whole minor units, and independent of the order the payers are
 * given in except to settle who pays the odd minor unit.
 */

export interface RentPayer {
  readonly id: string;
  readonly balanceMinor: number;
}

export interface RentShare {
  readonly id: string;
  /** What this payer pays. May be nothing, for one with an empty purse. */
  readonly amountMinor: number;
}

export interface RentSplit {
  readonly shares: readonly RentShare[];
  /** What an even split asks of each payer, rounded up. */
  readonly fairMinor: number;
}

/** Null when there is nothing to split, nobody to split it, or not enough between them. */
export function splitRent(shortfallMinor: number, payers: readonly RentPayer[]): RentSplit | null {
  if (!Number.isSafeInteger(shortfallMinor) || shortfallMinor <= 0 || payers.length === 0) {
    return null;
  }
  const purses = payers.map((payer) => ({
    id: payer.id,
    has: Number.isSafeInteger(payer.balanceMinor) ? Math.max(0, payer.balanceMinor) : 0,
  }));
  const together = purses.reduce((sum, purse) => sum + purse.has, 0);
  if (together < shortfallMinor) return null;

  // Poorest first: each pays an even share of what is left, or all they have.
  const order = purses
    .map((purse, index) => ({ ...purse, index }))
    .sort((a, b) => a.has - b.has || a.index - b.index);
  const paid = new Map<string, number>();
  let left = shortfallMinor;
  order.forEach((purse, position) => {
    const even = Math.ceil(left / (order.length - position));
    const pays = Math.min(purse.has, even, left);
    paid.set(purse.id, pays);
    left -= pays;
  });

  return {
    shares: purses.map((purse) => ({ id: purse.id, amountMinor: paid.get(purse.id) ?? 0 })),
    fairMinor: Math.ceil(shortfallMinor / payers.length),
  };
}
