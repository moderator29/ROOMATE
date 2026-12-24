/**
 * The Kerb's own state: where you stand, what you agreed to, and the ride.
 *
 * Every rule is in `packages/sim/src/transit` and every coin moves through
 * `economy/wallet.ts`'s `debit`, inside `boardRide`. This store holds no
 * arithmetic of its own: it keeps the quote the player was shown, hands
 * that same quote to the simulation when they get in, and mirrors what the
 * wallet lost onto the purse the rest of the app reads — the pattern the
 * shop already uses, so the Jar's Trail picks the fare up as one line.
 *
 * A ride costs every minute the quote shows, the wait and the way, by the same
 * hand that spends a journey begun in Go (`map/spendJourney.ts`), once, when he
 * is there. Until then the clock stands still (`map/onTheWay.ts`), so he never
 * pays for the seconds he watches as well.
 *
 * **The fare is never carried from the screen.** The screen shows
 * `quote.fareMinor` and `board` debits `quote.fareMinor`; there is no path
 * where a number typed, held or passed in becomes a price.
 */

import { create } from 'zustand';
import { HOME_KERB, type ServiceId } from '@roomate/content';
import {
  advanceRide,
  boardRide,
  canTakeRide,
  hailRide,
  journeyMinutes,
  openWallet,
  skipRide,
  type FareQuote,
  type RideState,
  type TransitRefusal,
  type WalletClock,
} from '@roomate/sim';
import { spendJourney } from '../../map/spendJourney.ts';
import { useProfile } from '../../state/profile.ts';

/** What the Kerb is doing, as one word the screen can switch on. */
export type KerbPhase = 'choosing' | 'quoted' | 'waiting' | 'boarding' | 'riding' | 'arrived';

export interface KerbStore {
  /** The kerb the player is standing at. */
  readonly atId: string;
  readonly destinationId: string | null;
  /** The price the player has been shown. The only one that can be charged. */
  readonly quote: FareQuote | null;
  readonly ride: RideState | null;
  readonly refusal: TransitRefusal | null;
  /** What the last ride actually cost, for the arrival card. */
  readonly paidMinor: number;

  readonly choose: (destinationId: string | null) => void;
  /** Put a quote on the table. Nothing is agreed and nothing moves. */
  readonly offer: (quote: FareQuote, balanceMinor: number) => void;
  readonly refuse: (reason: TransitRefusal) => void;
  /** Agree to the quote on the table and wait at the kerb. */
  readonly agree: () => void;
  readonly tick: (seconds: number) => void;
  /** Get in and pay the agreed fare. The one place coins move. */
  readonly board: (note: string, at: WalletClock) => { readonly ok: boolean };
  readonly skip: () => void;
  /** Give up before getting in. Nothing was charged. */
  readonly giveUp: () => void;
  /**
   * The screen is gone and nobody counts any more. A car he had not got into
   * drives on without him; one he paid for gets him there. Nothing is left
   * half done, and nothing holds the clock.
   */
  readonly leave: () => void;
  /** Step off, and stand at the kerb you arrived at. */
  readonly land: () => void;
  readonly reset: () => void;
}

export function phaseOf(store: Pick<KerbStore, 'quote' | 'ride'>): KerbPhase {
  if (store.ride !== null) return store.ride.phase;
  return store.quote === null ? 'choosing' : 'quoted';
}

/** The wallet the simulation takes, built from the purse the app reads. */
function walletNow(): ReturnType<typeof openWallet> {
  const profile = useProfile.getState();
  return openWallet(profile.name === '' ? 'player' : profile.name, profile.coinsMinor);
}

/** The ride's next moment. The minutes are lived once, on the step that gets him there. */
function moveOn(was: RideState, next: RideState): void {
  if (next === was) return;
  useKerb.setState({ ride: next });
  if (next.phase === 'arrived') spendJourney(journeyMinutes(next.quote));
}

export const useKerb = create<KerbStore>((set, get) => ({
  atId: HOME_KERB.id,
  destinationId: null,
  quote: null,
  ride: null,
  refusal: null,
  paidMinor: 0,

  choose: (destinationId) => {
    if (get().ride !== null) return;
    set({ destinationId, quote: null, refusal: null });
  },

  offer: (quote, balanceMinor) => {
    const allowed = canTakeRide(balanceMinor, quote);
    if (!allowed.ok) {
      set({ quote: null, refusal: allowed.reason });
      return;
    }
    set({ quote, refusal: null });
  },

  refuse: (reason) => {
    set({ quote: null, refusal: reason });
  },

  agree: () => {
    const quote = get().quote;
    if (quote === null || get().ride !== null) return;
    set({ ride: hailRide(quote), refusal: null });
  },

  tick: (seconds) => {
    const ride = get().ride;
    if (ride === null) return;
    moveOn(ride, advanceRide(ride, seconds));
  },

  board: (note, at) => {
    const ride = get().ride;
    if (ride === null) return { ok: false };
    const done = boardRide(ride, walletNow(), note, at);
    if (!done.ok) {
      set({ refusal: done.reason });
      return { ok: false };
    }
    /*
     * What the wallet lost, mirrored onto the purse — never a figure worked
     * out here. `useJarInStep` writes it into the Trail as one line.
     */
    if (done.state.paidMinor > 0) useProfile.getState().addCoins(-done.state.paidMinor);
    set({ ride: done.state, paidMinor: done.state.paidMinor, refusal: null });
    return { ok: true };
  },

  skip: () => {
    const ride = get().ride;
    if (ride === null) return;
    moveOn(ride, skipRide(ride));
  },

  giveUp: () => {
    const ride = get().ride;
    if (ride === null) return;
    if (ride.phase === 'riding' || ride.phase === 'arrived') return;
    set({ ride: null, quote: null, refusal: null });
  },

  leave: () => {
    get().giveUp();
    get().skip();
    get().land();
  },

  land: () => {
    const ride = get().ride;
    const destination = get().destinationId;
    if (ride === null || ride.phase !== 'arrived' || destination === null) return;
    set({ atId: destination, destinationId: null, quote: null, ride: null, refusal: null });
  },

  reset: () => {
    set({
      atId: HOME_KERB.id,
      destinationId: null,
      quote: null,
      ride: null,
      refusal: null,
      paidMinor: 0,
    });
  },
}));

/** Which service the quote on the table is for, if there is one. */
export function serviceOf(quote: FareQuote | null): ServiceId | null {
  return quote?.service ?? null;
}
