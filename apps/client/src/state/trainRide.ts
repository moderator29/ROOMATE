/**
 * The train journey in play: from the moment a ticket is paid for on a
 * rail way (`hud/WayOut.tsx`, the Go sheet) until he steps off at the far
 * platform, the game shows the ride (`world/rail/ride/TrainRide.tsx`) in
 * place of the place he left.
 *
 * The ride is the journey's playback: once the carriage is on screen its
 * clock spends the journey (`useTravel.tick`), so the arrival lands exactly
 * as he steps out, and the sim clock still moves by every minute the
 * journey was priced at. "Skip to stop" settles the journey at once. Nothing
 * here moves a coin: the fare was paid when he chose the way.
 */

import { create } from 'zustand';
import { TRAIN_RIDE } from '@roomate/content';
import { trainRideSeconds } from '@roomate/sim';
import { useTravel } from '../map/travelStore.ts';

/** The ways that ride the train. */
const RAIL_KINDS: readonly string[] = ['metro', 'glide', 'intercity'];

export function ridesTheTrain(kind: string): boolean {
  return RAIL_KINDS.includes(kind);
}

export interface TrainRiding {
  readonly fromName: string;
  readonly toName: string;
  /** The way's own name, on the chip: "Metro". */
  readonly label: string;
  readonly cruiseSeconds: number;
}

export interface TrainRideStore {
  readonly riding: TrainRiding | null;
  /** Seconds into the ride, once the carriage is on screen. */
  readonly seconds: number;
  /** A rail journey has just been paid for: the ride starts. */
  readonly begin: (riding: Omit<TrainRiding, 'cruiseSeconds'>) => void;
  /** One drawn frame: the ride and the journey move on together. */
  readonly advance: (deltaSeconds: number) => void;
  /** Straight to the far platform: the journey is settled at once. */
  readonly skip: () => void;
  readonly end: () => void;
}

/** The longest frame the ride will spend in one go (a tab coming back). */
const LONGEST_FRAME_S = 0.25;

export const useTrainRide = create<TrainRideStore>((set, get) => ({
  riding: null,
  seconds: 0,

  begin: (riding) => {
    const cruiseSeconds = TRAIN_RIDE.cruiseSeconds;
    set({ riding: { ...riding, cruiseSeconds }, seconds: 0 });
    /* The journey's playback is the ride itself, second for second. */
    useTravel.setState({ playbackSeconds: trainRideSeconds(cruiseSeconds) });
  },

  advance: (deltaSeconds) => {
    if (get().riding === null) return;
    const step = Math.min(LONGEST_FRAME_S, Math.max(0, deltaSeconds));
    set({ seconds: get().seconds + step });
    useTravel.getState().tick(step);
  },

  skip: () => {
    if (get().riding === null) return;
    useTravel.getState().settle();
  },

  end: () => {
    set({ riding: null, seconds: 0 });
  },
}));

/* The ride ends where the journey does: landed, or put away. */
useTravel.subscribe((s) => {
  if (useTrainRide.getState().riding === null) return;
  if (s.journey === null || s.journey.phase === 'arrived') useTrainRide.getState().end();
});
