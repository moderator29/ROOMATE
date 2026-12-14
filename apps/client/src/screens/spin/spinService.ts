import { SPIN_ENTRANTS, type CharacterId } from '@roomate/content';
import { characterIdSchema } from '@roomate/shared';
import { drawFrom, drawPreimage } from '@roomate/sim';

/**
 * The character spin, as the screens see it (docs/design/SPIN.md §3).
 *
 * The draw is the server's: it commits to a hashed secret before the spin,
 * the player's device adds its own seed, and the secret is revealed after.
 * Lane 6 owns the server rule and the route; these screens only call this
 * interface and check the answer on the device. Until the route exists the
 * default service says so, and the screen shows a friendly closed state
 * with a retry, never an invented result.
 */

/** Where this account stands: never spun, or dealt someone already. */
export type SpinStanding =
  { readonly kind: 'unspun' } | { readonly kind: 'spun'; readonly characterId: CharacterId };

/** The server's promise, made before the spin. */
export interface SpinCommit {
  readonly ticket: string;
  /** sha256 of the secret, hex. */
  readonly commitment: string;
  readonly accountId: string;
}

/** The answer, with everything a device needs to check it. */
export interface SpinResult {
  readonly characterId: CharacterId;
  readonly secret: string;
  readonly clientSeed: string;
  readonly commitment: string;
  readonly accountId: string;
}

export interface SpinService {
  readonly standing: () => Promise<SpinStanding>;
  readonly commit: () => Promise<SpinCommit>;
  readonly reveal: (ticket: string, clientSeed: string) => Promise<SpinResult>;
}

/** Thrown when the spin cannot be reached: offline, or not open yet. */
export class SpinUnavailable extends Error {
  public constructor() {
    super('The spin is not reachable.');
    this.name = 'SpinUnavailable';
  }
}

/**
 * The production service. Lane 6's server route replaces the body of these
 * three calls; until then every call is refused, honestly.
 */
export const serverSpin: SpinService = {
  standing: () => Promise.reject(new SpinUnavailable()),
  commit: () => Promise.reject(new SpinUnavailable()),
  reveal: () => Promise.reject(new SpinUnavailable()),
};

function toHex(bytes: ArrayBuffer | Uint8Array): string {
  const view = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  return Array.from(view, (byte) => byte.toString(16).padStart(2, '0')).join('');
}

export async function sha256Hex(text: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return toHex(digest);
}

/** The device's own contribution to the draw: 16 random bytes, hex. */
export function newClientSeed(): string {
  return toHex(crypto.getRandomValues(new Uint8Array(16)));
}

/**
 * Check a result on this device: the secret matches the promise made before
 * the spin, and the published odds land on the character named.
 */
export async function verifySpin(result: SpinResult): Promise<boolean> {
  const promised = await sha256Hex(result.secret);
  if (promised !== result.commitment) return false;
  const digest = await sha256Hex(drawPreimage(result.secret, result.clientSeed, result.accountId));
  const landed = characterIdSchema.safeParse(drawFrom(SPIN_ENTRANTS, digest));
  return landed.success && landed.data === result.characterId;
}

/**
 * A development stand-in for the server, for the screenshot pass only
 * (`?spinwith` in a dev build). It runs the real draw with a fixed secret,
 * so the reveal and the proof are exercised end to end; it never ships.
 */
export function devSpin(): SpinService {
  const secret = 'a3f19c22d7b04e6e8f5a1b2c3d4e5f60a3f19c22d7b04e6e8f5a1b2c3d4e5f60';
  const accountId = 'dev-account';
  return {
    standing: () => Promise.resolve({ kind: 'unspun' }),
    commit: async () => ({ ticket: 'dev', commitment: await sha256Hex(secret), accountId }),
    reveal: async (_ticket, clientSeed) => {
      const digest = await sha256Hex(drawPreimage(secret, clientSeed, accountId));
      const characterId = characterIdSchema.parse(drawFrom(SPIN_ENTRANTS, digest));
      return { characterId, secret, clientSeed, commitment: await sha256Hex(secret), accountId };
    },
  };
}
