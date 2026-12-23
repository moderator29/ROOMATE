/**
 * The player's stay at the Mend: on the list, called, in a bed, discharged,
 * paid.
 *
 * Every rule is in `packages/sim/src/hospital/care.ts`; this keeps the one
 * stay the player has, saves it so a reload does not lose a place in the
 * queue, and moves the coins through the wallet when the bill is paid. The
 * stay is marked paid only after the wallet took the money: a receipt is
 * never shown for a charge that did not happen.
 */

import { create } from 'zustand';
import { z } from 'zod';
import { MEND_COPY, type MedicineDef } from '@roomate/content';
import {
  admit,
  bedLapsed,
  createRng,
  dischargeStay,
  leaveMend,
  rebaseStay,
  settleStay,
  takeBed,
  type MendStay,
  type Needs,
  type RngState,
  type WalletClock,
} from '@roomate/sim';
import { useProfile } from './profile.ts';
import { spendThroughJar } from './spendThroughJar.ts';

const STORAGE_KEY = 'roomate.mend.v1';

const lineSchema = z.object({
  id: z.enum(['desk-fee', 'bed', 'medicine']),
  label: z.string().max(80),
  amountMinor: z.number().int().min(0),
});

const staySchema = z.object({
  tier: z.enum(['seen-now', 'wait-your-turn']),
  queuedAt: z.number().int().min(0),
  calledAt: z.number().int().min(0),
  bedAt: z.number().int().min(0).nullable(),
  medicineId: z.string().max(40).nullable(),
  bill: z.array(lineSchema).max(4),
  paid: z.boolean(),
  /* Not in a save from before a bill could be carried out of the door. */
  treated: z.boolean().default(false),
});

const savedSchema = z.object({
  stay: staySchema.nullable(),
  rng: z.object({ seed: z.number().int().min(0) }),
});

interface Saved {
  readonly stay: MendStay | null;
  readonly rng: RngState;
}

const FRESH: Saved = { stay: null, rng: createRng(0x6d656e64) };

export function parseMend(stored: unknown): Saved {
  const result = savedSchema.safeParse(stored);
  return result.success ? { stay: result.data.stay, rng: result.data.rng } : FRESH;
}

function read(): Saved {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw === null ? FRESH : parseMend(JSON.parse(raw) as unknown);
  } catch {
    /* Storage refused or a half-written key: no stay, never a crash. */
    return FRESH;
  }
}

function write(saved: Saved): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(saved));
  } catch {
    /* Nothing worth saying in front of a player. */
  }
}

export type MendAnswer =
  { readonly ok: true; readonly line: string } | { readonly ok: false; readonly line: string };

export interface PaidAnswer {
  readonly ok: true;
  readonly paidMinor: number;
  readonly coveredMinor: number;
  readonly medicine: MedicineDef | null;
}

export interface MendStore {
  readonly stay: MendStay | null;
  readonly rng: RngState;
  /** Put the player's name on the list at this tier. */
  readonly join: (tierId: string, now: WalletClock, needs: Needs) => MendAnswer;
  /** Lie down in bed one, once called. */
  readonly lieDown: (nowMinute: number) => MendAnswer;
  /** Pay the bill at the desk, through the wallet. */
  readonly pay: (nowMinute: number, at: WalletClock) => PaidAnswer | MendAnswer;
  /** The clock moved: a called player who never came loses the bed. */
  readonly tick: (nowMinute: number) => MendStay | null;
  /** Walking out of the door. Says whether the door lets them; an open bill stays open. */
  readonly leave: (nowMinute: number) => MendAnswer;
  readonly reset: () => void;
}

export const useMend = create<MendStore>((set, get) => {
  const keep = (next: Saved): void => {
    write(next);
    set({ stay: next.stay, rng: next.rng });
  };

  return {
    ...read(),

    join: (tierId, now, needs) => {
      const done = admit({
        tierId,
        now,
        needs,
        purseMinor: useProfile.getState().coinsMinor,
        rng: get().rng,
        current: get().stay,
      });
      if (!done.ok) return { ok: false, line: MEND_COPY.refusal[done.reason] };
      keep({ stay: done.stay, rng: done.rng });
      return { ok: true, line: MEND_COPY.waiting };
    },

    lieDown: (nowMinute) => {
      const stay = get().stay;
      if (stay === null) return { ok: false, line: MEND_COPY.refusal['not-called'] };
      const done = takeBed(stay, nowMinute);
      if (!done.ok) return { ok: false, line: MEND_COPY.refusal[done.reason] };
      keep({ stay: done.stay, rng: get().rng });
      return { ok: true, line: MEND_COPY.treating };
    },

    pay: (nowMinute, at) => {
      const stay = get().stay;
      if (stay === null) return { ok: false, line: MEND_COPY.refusal['nothing-owed'] };
      const profile = useProfile.getState();
      const done = settleStay(stay, nowMinute, profile.coinsMinor);
      if (!done.ok) return { ok: false, line: MEND_COPY.refusal[done.reason] };
      if (done.chargeMinor > 0) {
        /* Through the Jar: the purse, the wallet and the Trail move together, or nothing does. */
        const spent = spendThroughJar(done.chargeMinor, MEND_COPY.bill.treatment, at);
        if (!spent.ok) return { ok: false, line: spent.reason };
      }
      keep({ stay: done.stay, rng: get().rng });
      return {
        ok: true,
        paidMinor: done.chargeMinor,
        coveredMinor: done.coveredMinor,
        medicine: done.medicine,
      };
    },

    tick: (nowMinute) => {
      const held = get().stay;
      if (held === null) return null;
      /* A reload starts the clock over; the stay keeps its place in it. */
      const moved = rebaseStay(held, nowMinute);
      if (moved !== null) keep({ stay: moved, rng: get().rng });
      const stay = moved ?? held;
      const over = dischargeStay(stay, nowMinute);
      if (over !== null) keep({ stay: over, rng: get().rng });
      const lapsed = bedLapsed(stay, nowMinute);
      if (lapsed === null) return null;
      keep({ stay: lapsed, rng: get().rng });
      return lapsed;
    },

    leave: (nowMinute) => {
      const stay = get().stay;
      const way = leaveMend(stay, nowMinute);
      if (way === 'bill-open') {
        const over = stay === null ? null : dischargeStay(stay, nowMinute);
        if (over !== null) keep({ stay: over, rng: get().rng });
        return { ok: true, line: MEND_COPY.billWaits };
      }
      if (way === 'in-bed') return { ok: false, line: MEND_COPY.inBedDoor };
      if (way === 'gives-up-place') {
        keep({ stay: null, rng: get().rng });
        return { ok: true, line: MEND_COPY.leftList };
      }
      /* Paid and gone: the stay is over, and the next one starts clean. */
      if (get().stay !== null) keep({ stay: null, rng: get().rng });
      return { ok: true, line: '' };
    },

    reset: () => {
      try {
        window.localStorage.removeItem(STORAGE_KEY);
      } catch {
        /* Storage refused. The record below is still cleared. */
      }
      set({ stay: FRESH.stay, rng: FRESH.rng });
    },
  };
});
