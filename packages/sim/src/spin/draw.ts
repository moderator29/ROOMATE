/**
 * The draw that decides which raccoon you are, and that nobody can rig.
 *
 * The founder's requirement, in his own words: make it "never able to rig".
 * That is not a promise you can keep by being careful — it is a property you
 * either build or do not. So the draw is a **commit and reveal**, and this
 * file is the part of it that both sides compute identically.
 *
 * How the whole thing runs:
 *
 * 1. Before the player spins, the server draws a secret and sends only
 *    `hash(secret)`. The player now holds a fingerprint of an answer that
 *    already exists and can no longer be changed.
 * 2. The player's own device contributes `clientSeed`. Neither side alone
 *    decides the outcome.
 * 3. The outcome is `drawFrom(entrants, hash(preimage(...)))` — this file.
 * 4. The server reveals the secret. Anyone can check `hash(secret)` against
 *    the commitment they were given first, rebuild the preimage with
 *    `drawPreimage`, hash it, and recompute the same character.
 *
 * Four things follow, and they are the point:
 *
 * - the server cannot change the answer after seeing the spin: it committed;
 * - it cannot tailor the answer to one player: the player's seed is in it;
 * - the player cannot grind for a better answer: the commitment is per draw;
 * - anyone can check the arithmetic themselves.
 *
 * **No randomness is drawn here.** `mulberry32` in `core/rng.ts` is the
 * simulation's generator and is deliberately not used: its state is 32 bits,
 * so a determined person could search all four billion seeds for one giving
 * the character they wanted. A draw that decides who you are for the life of
 * an account is worth a full-width digest, so the entropy arrives from
 * outside as a 256-bit hash and this file only spends it.
 *
 * Hashing itself is not here because it cannot be: the server has Node's
 * crypto and the browser has Web Crypto, and both are asynchronous, while
 * `packages/sim` is pure and synchronous by rule. What lives here is the
 * exact preimage both sides must agree on, and the exact way a digest turns
 * into a name. Those are the two places a disagreement could hide.
 */

/** One possible outcome, and how heavily it is weighted against the others. */
export interface Entrant {
  readonly id: string;
  /** A positive whole number. Shares of the total, not a percentage. */
  readonly weight: number;
}

/**
 * The exact text that gets hashed, built the same way on both sides.
 *
 * The three parts are joined with a character that cannot appear in any of
 * them, so no combination of values can be rearranged into another. Without
 * that, a long account id and a short secret could collide with a short id
 * and a long secret, and two different draws would share an outcome.
 */
export function drawPreimage(secretHex: string, clientSeedHex: string, accountId: string): string {
  if (accountId.includes(':')) {
    throw new Error('An account id may not contain a colon: it separates the parts of the draw.');
  }
  return `${normaliseHex(secretHex, 'secret')}:${normaliseHex(clientSeedHex, 'client seed')}:${accountId}`;
}

/**
 * Which entrant a digest lands on.
 *
 * The digest is read as one large number and reduced across the total
 * weight, then the table is walked in order. Order therefore matters and
 * must be stable: the same entrants in a different order give a different
 * answer for the same digest, which is why `CHARACTER_ODDS` is a fixed list
 * and not something assembled from an object's keys.
 */
export function drawFrom(entrants: readonly Entrant[], digestHex: string): string {
  if (entrants.length === 0) throw new Error('A draw needs at least one entrant.');

  let total = 0n;
  for (const entrant of entrants) {
    if (!Number.isInteger(entrant.weight) || entrant.weight <= 0) {
      throw new Error(
        `"${entrant.id}" has weight ${String(entrant.weight)}: it must be a whole number above zero.`,
      );
    }
    total += BigInt(entrant.weight);
  }

  const digest = BigInt(`0x${normaliseHex(digestHex, 'digest')}`);
  let landed = digest % total;
  for (const entrant of entrants) {
    const weight = BigInt(entrant.weight);
    if (landed < weight) return entrant.id;
    landed -= weight;
  }

  /*
   * Unreachable: `landed` starts below the total and every step removes
   * exactly one entrant's share, so the walk always lands inside the table.
   * Throwing rather than returning the last entrant means that if the
   * arithmetic above is ever changed and this becomes reachable, it fails
   * loudly instead of quietly biasing the draw towards whoever is last.
   */
  throw new Error('The draw fell off the end of the table.');
}

/** How likely each entrant is, as a share of one, for showing the player. */
export function oddsOf(entrants: readonly Entrant[]): ReadonlyMap<string, number> {
  const total = entrants.reduce((sum, entrant) => sum + entrant.weight, 0);
  if (total <= 0) throw new Error('A draw needs a positive total weight.');
  return new Map(entrants.map((entrant) => [entrant.id, entrant.weight / total]));
}

/** Lower-cased hex with no `0x`, rejecting anything that is not hex. */
function normaliseHex(value: string, what: string): string {
  const bare = value.startsWith('0x') || value.startsWith('0X') ? value.slice(2) : value;
  if (bare.length === 0 || !/^[0-9a-fA-F]+$/.test(bare)) {
    throw new Error(`The ${what} must be hexadecimal.`);
  }
  return bare.toLowerCase();
}
