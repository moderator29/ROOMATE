import { SPIN_ENTRANTS, type CharacterId } from '@roomate/content';
import { characterIdSchema } from '@roomate/shared';
import { drawFrom, drawPreimage } from '@roomate/sim';
import { respinOpensAt, useDeal } from '../../state/deal.ts';

/**
 * The character spin, as the screens see it (docs/design/SPIN.md §3).
 *
 * The draw is the server's: it commits to a hashed secret before the spin,
 * the player's device adds its own seed, and the secret is revealed after.
 * Lane 6 owns the server rule and the route; these screens only call this
 * interface and check the answer on the device. Until the hosted route is
 * approved, `deviceSpin` deals on the phone with the same draw.
 */

/** Where this account stands: never spun, or dealt someone already. */
export type SpinStanding =
  | { readonly kind: 'unspun' }
  | {
      readonly kind: 'spun';
      readonly characterId: CharacterId;
      /** Device milliseconds a re-spin opens at; null when the service does not say. */
      readonly respinAt: number | null;
    };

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
  /** True when this phone dealt it (no hosted spin yet): the screen says so. */
  readonly onDevice?: boolean;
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
    standing: () => Promise.resolve({ kind: 'unspun' as const }),
    commit: async () => ({ ticket: 'dev', commitment: await sha256Hex(secret), accountId }),
    reveal: async (_ticket, clientSeed) => {
      const digest = await sha256Hex(drawPreimage(secret, clientSeed, accountId));
      const characterId = characterIdSchema.parse(drawFrom(SPIN_ENTRANTS, digest));
      return { characterId, secret, clientSeed, commitment: await sha256Hex(secret), accountId };
    },
  };
}

/** The account id a device deal is drawn for. Colon-free, as the preimage needs. */
const DEVICE_ACCOUNT = 'device';

/**
 * The deal on this device, until the hosted spin is approved (DECISIONS,
 * 16 December). The same commit and reveal as the server's: a secret is
 * drawn and promised by its hash before the player's seed is added, and the
 * real draw picks the raccoon. The result is kept with the save, and a
 * re-spin waits `SPIN_RULES.respinWaitDays`, so the deal cannot be ground
 * for a favourite. `now` is device time, injectable for tests.
 */
export function deviceSpin(now: () => number = () => Date.now()): SpinService {
  const secrets = new Map<string, string>();
  return {
    standing: () => {
      const deal = useDeal.getState().deal;
      return Promise.resolve(
        deal === null
          ? { kind: 'unspun' }
          : { kind: 'spun', characterId: deal.characterId, respinAt: respinOpensAt(deal) },
      );
    },
    commit: async () => {
      const deal = useDeal.getState().deal;
      if (deal !== null && now() < respinOpensAt(deal)) throw new SpinUnavailable();
      const secret = toHex(crypto.getRandomValues(new Uint8Array(32)));
      const commitment = await sha256Hex(secret);
      secrets.set(commitment, secret);
      return { ticket: commitment, commitment, accountId: DEVICE_ACCOUNT };
    },
    reveal: async (ticket, clientSeed) => {
      const secret = secrets.get(ticket);
      if (secret === undefined) throw new SpinUnavailable();
      secrets.delete(ticket);
      const digest = await sha256Hex(drawPreimage(secret, clientSeed, DEVICE_ACCOUNT));
      const characterId = characterIdSchema.parse(drawFrom(SPIN_ENTRANTS, digest));
      useDeal
        .getState()
        .keep({ characterId, secret, clientSeed, commitment: ticket, dealtAt: now() });
      return {
        characterId,
        secret,
        clientSeed,
        commitment: ticket,
        accountId: DEVICE_ACCOUNT,
        onDevice: true,
      };
    },
  };
}
