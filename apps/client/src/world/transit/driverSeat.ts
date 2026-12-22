/**
 * Who may take the wheel: the driver's seat as a thing one raccoon holds.
 *
 * On the server a driven car is a hold on its driver's seat and nothing more
 * (`docs/team/SCALE-PLAN.md` section 11): ask for it, sit in it once the
 * answer is yes, let it go on getting out. While it is held, the pose the
 * client already sends is the car's, checked against that car's top speed.
 *
 * This is the client's end of that. It is given a `DriverSeat` to ask, and
 * until it is given one it says yes to everybody, which is right for a
 * street with one player in it. Joining it to the room is one line where
 * the hold client is made:
 *
 *   bindDriverSeat(seatFromHolds(holds));
 */

import { tt } from '@roomate/content';
import { useDriving, type DrivableVehicle } from '../../state/driving.ts';

export interface DriverSeat {
  /** True once it is his. */
  claim(carId: string): Promise<boolean>;
  release(carId: string): void;
  /** Told when the room takes the seat back; returns how to stop being told. */
  onEnded(listener: (carId: string) => void): () => void;
}

/** The little of the room's hold client this uses (`net/holds.ts`). */
export interface SeatHolds {
  claim(objectId: string, verb: 'drive'): Promise<{ readonly ok: boolean } | null>;
  release(objectId?: string): void;
  onHoldEnded(listener: (ended: { readonly objectId: string }) => void): () => void;
}

/** The room's holds, as a driver's seat. No room at all (`null`) is a street to himself. */
export function seatFromHolds(holds: SeatHolds): DriverSeat {
  return {
    claim: async (carId) => {
      const answer = await holds.claim(carId, 'drive');
      return answer === null || answer.ok;
    },
    release: (carId) => {
      holds.release(carId);
    },
    onEnded: (listener) =>
      holds.onHoldEnded((ended) => {
        listener(ended.objectId);
      }),
  };
}

const ALONE: DriverSeat = {
  claim: () => Promise.resolve(true),
  release: () => undefined,
  onEnded: () => () => undefined,
};

let seat: DriverSeat = ALONE;
let stopListening = seat.onEnded(ended);

function ended(carId: string): void {
  /* The room gave the seat up for him: he is out, where the car stands. */
  if (useDriving.getState().riding?.vehicleId === carId) useDriving.getState().stepOut();
}

export function bindDriverSeat(next: DriverSeat | null): void {
  stopListening();
  seat = next ?? ALONE;
  stopListening = seat.onEnded(ended);
}

/** The car he has asked for and not yet been answered about. */
let asking: string | null = null;

/** Get in: ask for the seat, and climb in on a yes. The press is answered either way. */
export async function takeTheWheel(vehicle: DrivableVehicle): Promise<void> {
  if (asking !== null || useDriving.getState().riding !== null) return;
  asking = vehicle.vehicleId;
  let mine = false;
  try {
    mine = await seat.claim(vehicle.vehicleId);
  } catch {
    mine = false;
  } finally {
    asking = null;
  }
  const now = useDriving.getState();
  if (!mine) {
    now.refuse(tt('drive.taken'));
    return;
  }
  /* The answer came after he walked off: hand the seat back, climb into nothing. */
  if (now.riding !== null || now.nearby?.vehicleId !== vehicle.vehicleId) {
    seat.release(vehicle.vehicleId);
    return;
  }
  now.getIn(vehicle);
}

/** Out, however the drive ended. */
export function leaveTheWheel(vehicleId: string): void {
  seat.release(vehicleId);
}
