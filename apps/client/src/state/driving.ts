/**
 * Which vehicle the player is in, and which one they are standing next to.
 *
 * The mode, and nothing else. The drive itself — where the car is, how fast,
 * how far the wheels are over — is stepped sixty times a second by
 * `DriveSeat` and lives in a ref beside the scene, because a React store
 * written every frame is a re-render every frame. What belongs here is the
 * handful of facts that change when a player gets in or out: the prompt
 * reads them, the scene reads them, and each of those happens a few times
 * in a session rather than a few times a frame.
 *
 * It owns no rule. Whether a raccoon is close enough to a door is
 * `canEnter` in `packages/sim/src/transit/driving.ts`; which vehicles exist
 * is the garage's record. This only remembers the answer.
 */

import { create } from 'zustand';
import type { VehicleKindId } from '@roomate/content';

/** A vehicle the player owns, as the street drew it. */
export interface DrivableVehicle {
  /** The garage record's own id. */
  readonly vehicleId: string;
  readonly kindId: VehicleKindId;
  readonly colour: string;
  /** Its name as a player reads it: "Hatchback". */
  readonly label: string;
  /** Where it was left: metres and radians. */
  readonly x: number;
  readonly z: number;
  readonly facing: number;
}

/** Where a vehicle was left, in district metres. */
export interface LeftPose {
  readonly x: number;
  readonly z: number;
  readonly facing: number;
}

export interface DrivingStore {
  /** The vehicle in reach of the player's paw, or null. */
  readonly nearby: DrivableVehicle | null;
  /**
   * Where each vehicle was parked, by garage id, for the ones that have been
   * driven somewhere.
   *
   * A car you drove to the far end of the Row and got out of is at the far
   * end of the Row. Without this the street would draw it back at the kerb
   * outside Number 14 the moment the player let go of it, which is the kind
   * of thing `docs/FEEL.md` §10 is about: it would look like the drive never
   * happened. It lasts as long as the session does — the garage record owns
   * `keptAt: 'home-kerb'` and nothing finer, so a reload still finds the car
   * at its own kerb.
   */
  readonly left: Readonly<Record<string, LeftPose>>;
  /** The vehicle the player is sitting in, or null when they are on foot. */
  readonly riding: DrivableVehicle | null;
  /** True while the brake pedal is held down. */
  readonly braking: boolean;
  /**
   * Why the player cannot get out yet, or null. One short line, written
   * here because it is a fact about the drive rather than about the screen.
   */
  readonly refusal: string | null;
  readonly setNearby: (vehicle: DrivableVehicle | null) => void;
  /** Remember where one was parked. Called once, when the player gets out. */
  readonly park: (vehicleId: string, pose: LeftPose) => void;
  readonly getIn: (vehicle: DrivableVehicle) => void;
  /** Leave the vehicle where it stands. Refused while it is still rolling. */
  readonly getOut: (parked: boolean) => void;
  readonly setBraking: (braking: boolean) => void;
  readonly clearRefusal: () => void;
  readonly reset: () => void;
}

export const useDriving = create<DrivingStore>((set, get) => ({
  nearby: null,
  left: {},
  riding: null,
  braking: false,
  refusal: null,

  setNearby: (vehicle) => {
    const held = get().nearby;
    if (held?.vehicleId === vehicle?.vehicleId) return;
    set({ nearby: vehicle });
  },

  park: (vehicleId, pose) => {
    set({ left: { ...get().left, [vehicleId]: pose } });
  },

  getIn: (vehicle) => {
    if (get().riding !== null) return;
    set({ riding: vehicle, braking: false, refusal: null, nearby: null });
  },

  getOut: (parked) => {
    if (get().riding === null) return;
    if (!parked) {
      set({ refusal: 'Stop first. Then get out.' });
      return;
    }
    set({ riding: null, braking: false, refusal: null });
  },

  setBraking: (braking) => {
    if (get().braking === braking) return;
    set({ braking });
  },

  clearRefusal: () => {
    if (get().refusal === null) return;
    set({ refusal: null });
  },

  reset: () => {
    set({ nearby: null, riding: null, braking: false, refusal: null, left: {} });
  },
}));
