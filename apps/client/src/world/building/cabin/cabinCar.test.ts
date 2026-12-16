import { describe, expect, it } from 'vitest';
import { NUMBER_14_CAR } from '../../leisure/liftRide.ts';
import {
  blockDoors,
  buttonLit,
  cabinDisplay,
  callHere,
  createCabinCar,
  pressClose,
  pressFloor,
  stepCabin,
  type CabinCar,
} from './cabinCar.ts';

function run(car: CabinCar, seconds: number): string[] {
  const kinds: string[] = [];
  for (let t = 0; t < seconds; t += 1 / 30) {
    for (const event of stepCabin(car, 1 / 30)) kinds.push(`${event.kind}@${String(event.stop)}`);
  }
  return kinds;
}

describe('the cabin of Number 14’s lift', () => {
  it('opens for the landing button, lights 3 when pressed, rides up and goes dark on arrival', () => {
    const car = createCabinCar(NUMBER_14_CAR, 0);
    callHere(car);
    expect(run(car, 2)).toContain('doors-open@0');
    pressFloor(car, 3);
    expect(buttonLit(car, 3)).toBe(true);
    expect(cabinDisplay(car)).toBe('G');
    pressClose(car);
    const shown = new Set<string>();
    const events: string[] = [];
    for (let t = 0; t < 20; t += 1 / 30) {
      events.push(...stepCabin(car, 1 / 30).map((e) => `${e.kind}@${String(e.stop)}`));
      shown.add(cabinDisplay(car));
    }
    expect([...shown]).toEqual(['G', '1', '2', '3']);
    expect(events).toContain('chime@3');
    expect(events.at(-1)).not.toBe('doors-open@0');
    expect(events).toContain('doors-open@3');
    expect(buttonLit(car, 3)).toBe(false);
  });

  it('bounces its doors back open on a tail, and keeps the lit button lit', () => {
    const car = createCabinCar(NUMBER_14_CAR, 0);
    callHere(car);
    run(car, 2);
    pressFloor(car, 3);
    pressClose(car);
    run(car, 0.6);
    expect(car.state.doors).toBe('closing');
    blockDoors(car);
    expect(car.state.doors).toBe('opening');
    expect(buttonLit(car, 3)).toBe(true);
    expect(car.state.y).toBe(0);
  });

  it('lights every button the Freeloader presses', () => {
    const car = createCabinCar(NUMBER_14_CAR, 3);
    for (const stop of [0, 1, 2, 4, 5]) pressFloor(car, stop);
    expect([0, 1, 2, 4, 5].every((stop) => buttonLit(car, stop))).toBe(true);
  });
});
