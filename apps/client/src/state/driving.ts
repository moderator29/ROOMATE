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
import { vehicleKind, type VehicleKindId } from '@roomate/content';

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

/**
 * Where he is in the car: climbing in and belting up (the stick does
 * nothing yet), at the wheel with the engine running, or getting out (belt
 * off, engine off, door, out). `DriveSeat` moves it on.
 */
export type DriveStage = 'in' | 'ready' | 'out';

export type HeldBy = 'raccoon' | 'vehicle' | 'road';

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
  /** True while the back pedal is held down: the brake, or reverse (`backs`). */
  readonly braking: boolean;
  /** True while the go pedal is held down. */
  readonly going: boolean;
  /** Whether the back pedal, pressed now, backs the car up rather than braking it. */
  readonly backs: boolean;
  /** What has kept the car standing with his foot down, once it is worth saying. */
  readonly heldBy: HeldBy | null;
  readonly stage: DriveStage;
  /**
   * Why the player cannot get out yet, or null. One short line, written
   * here because it is a fact about the drive rather than about the screen.
   */
  readonly refusal: string | null;
  readonly setNearby: (vehicle: DrivableVehicle | null) => void;
  /** Remember where one was parked. Called once, when the player gets out. */
  readonly park: (vehicleId: string, pose: LeftPose) => void;
  readonly getIn: (vehicle: DrivableVehicle) => void;
  /** Start getting out where it stands. Refused while it is still rolling. */
  readonly getOut: (parked: boolean) => void;
  /** Moved on by the drive: belted and started, or out on the pavement. */
  readonly setStage: (stage: DriveStage) => void;
  /** Out of the vehicle now: the getting-out is done, or the street is going away. */
  readonly stepOut: () => void;
  readonly setBraking: (braking: boolean) => void;
  readonly setGoing: (going: boolean) => void;
  readonly setBacks: (backs: boolean) => void;
  readonly setHeldBy: (heldBy: HeldBy | null) => void;
  readonly clearRefusal: () => void;
  readonly reset: () => void;
}

const PEDALS_UP = { braking: false, going: false, backs: true, heldBy: null };

/** Behind the glass of a car, not on a saddle in the open. */
export const inCar = ({ riding }: Pick<DrivingStore, 'riding'>): boolean =>
  riding !== null && vehicleKind(riding.kindId).wheels === 4;

export const useDriving = create<DrivingStore>((set, get) => ({
  nearby: null,
  left: {},
  riding: null,
  ...PEDALS_UP,
  stage: 'in',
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
    set({ riding: vehicle, ...PEDALS_UP, refusal: null, nearby: null, stage: 'in' });
  },

  getOut: (parked) => {
    if (get().riding === null || get().stage === 'out') return;
    if (!parked) {
      set({ refusal: 'Stop first. Then get out.' });
      return;
    }
    set({ stage: 'out', ...PEDALS_UP, refusal: null });
  },

  setStage: (stage) => {
    if (get().riding === null || get().stage === stage) return;
    set({ stage });
  },

  stepOut: () => {
    if (get().riding === null) return;
    set({ riding: null, ...PEDALS_UP, refusal: null, stage: 'in' });
  },

  setBraking: (braking) => {
    if (get().braking === braking) return;
    set({ braking });
  },

  setGoing: (going) => {
    if (get().going === going) return;
    set({ going });
  },

  setBacks: (backs) => {
    if (get().backs === backs) return;
    set({ backs });
  },

  setHeldBy: (heldBy) => {
    if (get().heldBy === heldBy) return;
    set({ heldBy });
  },

  clearRefusal: () => {
    if (get().refusal === null) return;
    set({ refusal: null });
  },

  reset: () => {
    set({ nearby: null, riding: null, ...PEDALS_UP, refusal: null, left: {}, stage: 'in' });
  },
}));
