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
import { z } from 'zod';
import { COURTESY_CAR, type VehicleKindId } from '@roomate/content';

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
  /** The day it was left on. */
  readonly day: number;
}

const STORAGE_KEY = 'roomate.leftCars.v1';

const leftSchema = z.record(
  z.string().min(1).max(200),
  z.object({
    x: z.number().finite(),
    z: z.number().finite(),
    facing: z.number().finite(),
    day: z.number().int(),
  }),
);

/** Where every car was left, out of storage. A spoiled record is an empty one. */
export function parseLeft(stored: unknown): Readonly<Record<string, LeftPose>> {
  const result = leftSchema.safeParse(stored);
  return result.success ? result.data : {};
}

function readLeft(): Readonly<Record<string, LeftPose>> {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw === null ? {} : parseLeft(JSON.parse(raw) as unknown);
  } catch {
    /* No storage, or a half-written key: every car is at its own kerb. */
    return {};
  }
}

function writeLeft(left: Readonly<Record<string, LeftPose>>): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(left));
  } catch {
    /* Private browsing refuses storage: remembered until the page goes. */
  }
}

/** His own car stands where he left it for good; the lent one is home by morning. */
export function stillThere(vehicleId: string, pose: LeftPose, today: number): boolean {
  return vehicleId !== COURTESY_CAR.id || pose.day === today;
}

/**
 * Where he is in the car: climbing in and belting up (the stick does
 * nothing yet), at the wheel with the engine running, or getting out (belt
 * off, engine off, door, out). `DriveSeat` moves it on.
 */
export type DriveStage = 'in' | 'ready' | 'out';

/** What a car that will not go is held up by. */
export type HeldBy = 'people' | 'vehicle' | 'wall';

export interface DrivingStore {
  /** The vehicle in reach of the player's paw, or null. */
  readonly nearby: DrivableVehicle | null;
  /** Every vehicle he may drive, where it stands now. Written by the street. */
  readonly kerb: readonly DrivableVehicle[];
  /**
   * Where each vehicle was parked, by garage id, for the ones that have been
   * driven somewhere.
   *
   * A car you drove to the far end of the Row and got out of is at the far
   * end of the Row. Without this the street would draw it back at the kerb
   * outside Number 14 the moment the player let go of it, which is the kind
   * of thing `docs/FEEL.md` §10 is about: it would look like the drive never
   * happened. It is kept on this device, so a reload finds the car where
   * it was left; the lent one goes home overnight (`stillThere`).
   */
  readonly left: Readonly<Record<string, LeftPose>>;
  /** The vehicle the player is sitting in, or null when they are on foot. */
  readonly riding: DrivableVehicle | null;
  /** True while the brake pedal is held down. */
  readonly braking: boolean;
  readonly stage: DriveStage;
  /**
   * Why the player cannot get out yet, or null. One short line, written
   * here because it is a fact about the drive rather than about the screen.
   */
  readonly refusal: string | null;
  /** What he is pushing against and going nowhere, or null while the way is clear. */
  readonly heldBy: HeldBy | null;
  readonly setHeldBy: (what: HeldBy | null) => void;
  readonly setNearby: (vehicle: DrivableVehicle | null) => void;
  readonly setKerb: (kerb: readonly DrivableVehicle[]) => void;
  /** Remember where one was parked. Called once, when the player gets out. */
  readonly park: (vehicleId: string, pose: LeftPose) => void;
  readonly getIn: (vehicle: DrivableVehicle) => void;
  /** Start getting out where it stands. Refused while it is still rolling. */
  readonly getOut: (parked: boolean) => void;
  /** Moved on by the drive: belted and started, or out on the pavement. */
  readonly setStage: (stage: DriveStage) => void;
  /** Out of the vehicle now: the getting-out is done, or the street is going away. */
  readonly stepOut: () => void;
  /** Say why not, on the pavement or in the seat. */
  readonly refuse: (line: string) => void;
  readonly setBraking: (braking: boolean) => void;
  readonly clearRefusal: () => void;
  readonly reset: () => void;
}

export const useDriving = create<DrivingStore>((set, get) => ({
  nearby: null,
  kerb: [],
  left: readLeft(),
  riding: null,
  braking: false,
  stage: 'in',
  refusal: null,
  heldBy: null,

  setHeldBy: (what) => {
    if (get().heldBy === what) return;
    set({ heldBy: what });
  },

  setNearby: (vehicle) => {
    const held = get().nearby;
    if (held?.vehicleId === vehicle?.vehicleId) return;
    set({ nearby: vehicle });
  },

  setKerb: (kerb) => {
    set({ kerb });
  },

  park: (vehicleId, pose) => {
    const left = { ...get().left, [vehicleId]: pose };
    writeLeft(left);
    set({ left });
  },

  getIn: (vehicle) => {
    if (get().riding !== null) return;
    set({ riding: vehicle, braking: false, refusal: null, nearby: null, stage: 'in' });
  },

  getOut: (parked) => {
    if (get().riding === null || get().stage === 'out') return;
    if (!parked) {
      set({ refusal: 'Stop first. Then get out.' });
      return;
    }
    set({ stage: 'out', braking: false, refusal: null });
  },

  setStage: (stage) => {
    if (get().riding === null || get().stage === stage) return;
    set({ stage });
  },

  stepOut: () => {
    if (get().riding === null) return;
    set({ riding: null, braking: false, refusal: null, heldBy: null, stage: 'in' });
  },

  refuse: (line) => {
    set({ refusal: line });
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
    set({ nearby: null, riding: null, braking: false, refusal: null, left: {}, stage: 'in' });
  },
}));
