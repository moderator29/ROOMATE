import { afterEach, describe, expect, it, vi } from 'vitest';
import { tt } from '@roomate/content';
import { useDriving, type DrivableVehicle } from '../../state/driving.ts';
import {
  bindDriverSeat,
  leaveTheWheel,
  seatFromHolds,
  takeTheWheel,
  type SeatHolds,
} from './driverSeat.ts';

const CAR: DrivableVehicle = {
  vehicleId: 'courtesy-1',
  kindId: 'hatchback',
  colour: '#fff',
  label: 'Hatchback',
  x: 0,
  z: 0,
  facing: 0,
};

function room(answer: { ok: boolean } | null) {
  const listeners = new Set<(ended: { objectId: string }) => void>();
  const release = vi.fn();
  const claim = vi.fn(() => Promise.resolve(answer));
  const holds: SeatHolds = {
    claim,
    release,
    onHoldEnded: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
  return {
    holds,
    claim,
    release,
    end: (objectId: string) => {
      for (const listener of listeners) listener({ objectId });
    },
  };
}

afterEach(() => {
  bindDriverSeat(null);
  useDriving.getState().reset();
});

describe('taking the wheel', () => {
  it('climbs in when the room says yes, having asked for the car by name', async () => {
    const r = room({ ok: true });
    bindDriverSeat(seatFromHolds(r.holds));
    useDriving.getState().setNearby(CAR);
    await takeTheWheel(CAR);
    expect(r.claim).toHaveBeenCalledWith('courtesy-1', 'drive');
    expect(useDriving.getState().riding).toEqual(CAR);
    leaveTheWheel(CAR.vehicleId);
    expect(r.release).toHaveBeenCalledWith('courtesy-1');
  });

  it('stays on the pavement and is told so when somebody has it', async () => {
    bindDriverSeat(seatFromHolds(room({ ok: false }).holds));
    useDriving.getState().setNearby(CAR);
    await takeTheWheel(CAR);
    expect(useDriving.getState().riding).toBeNull();
    expect(useDriving.getState().refusal).toBe(tt('drive.taken'));
  });

  it('drives with no room, and with nothing bound at all', async () => {
    bindDriverSeat(seatFromHolds(room(null).holds));
    useDriving.getState().setNearby(CAR);
    await takeTheWheel(CAR);
    expect(useDriving.getState().riding).toEqual(CAR);
    useDriving.getState().stepOut();
    bindDriverSeat(null);
    useDriving.getState().setNearby(CAR);
    await takeTheWheel(CAR);
    expect(useDriving.getState().riding).toEqual(CAR);
  });

  it('hands the seat back when he walked off before the answer', async () => {
    const r = room({ ok: true });
    bindDriverSeat(seatFromHolds(r.holds));
    useDriving.getState().setNearby(CAR);
    const asked = takeTheWheel(CAR);
    useDriving.getState().setNearby(null);
    await asked;
    expect(useDriving.getState().riding).toBeNull();
    expect(r.release).toHaveBeenCalledWith('courtesy-1');
  });

  it('puts him out when the room takes his seat back, and only his', async () => {
    const r = room({ ok: true });
    bindDriverSeat(seatFromHolds(r.holds));
    useDriving.getState().setNearby(CAR);
    await takeTheWheel(CAR);
    r.end('another-car');
    expect(useDriving.getState().riding).toEqual(CAR);
    r.end('courtesy-1');
    expect(useDriving.getState().riding).toBeNull();
  });
});
