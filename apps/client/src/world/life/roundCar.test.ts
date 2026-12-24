import { describe, expect, it } from 'vitest';
import { TRAFFIC, vehicleKind } from '@roomate/content';
import { corridorGap, type CrowdPerson } from '@roomate/sim';
import { createRoundCar, type AskingCar } from './roundCar.ts';

const kind = vehicleKind('hatchback');
const car = (way: 1 | -1 | 0): AskingCar => ({
  ...{ x: 0, z: 0, facing: Math.PI / 2, length: kind.length, width: kind.width },
  way,
  speedMps: 1,
});
const person = (id: string, x: number, z: number, more: Partial<CrowdPerson> = {}): CrowdPerson =>
  ({ id, x, z, facing: 0, speed: 0, activity: 'walking', reason: null, ...more }) as CrowdPerson;
const DT = 1 / 30;

/** The street after this long, everybody else standing where they were. */
function after(seconds: number, way: 1 | -1 | 0, people: readonly CrowdPerson[]): CrowdPerson[] {
  const round = createRoundCar();
  let now = [...people];
  for (let t = 0; t < seconds; t += DT) {
    now = [...people];
    round.step(now, car(way), DT);
  }
  return now;
}
const gap = (people: readonly CrowdPerson[], speedMps: number): number =>
  corridorGap({ ...car(1), speedMps }, people);

describe('walkers in front of the car he drives', () => {
  const crossing = [person('a', 4.2, 0.2), person('b', 4.6, -0.7), person('c', 5.5, 1.1)];

  it('are out of its way within three seconds, so it can go', () => {
    expect(gap(crossing, 1)).toBeLessThan(TRAFFIC.stopGapM + 2);
    expect(gap(after(3, 1, crossing), 1)).toBe(Number.POSITIVE_INFINITY);
  });

  it('make way behind it only when it backs up', () => {
    const behind = [person('a', -4, 0.3)];
    expect(gap(after(3, 1, behind), -1)).toBeLessThan(5);
    expect(gap(after(3, -1, behind), -1)).toBe(Number.POSITIVE_INFINITY);
  });

  it('are left alone by a car that is asking for nothing, and are never thrown', () => {
    expect(after(3, 0, crossing)).toEqual(crossing);
    const [first] = after(DT, 1, crossing);
    expect(Math.hypot((first?.x ?? 9) - 4.2, (first?.z ?? 9) - 0.2)).toBeLessThan(0.2);
  });

  it('do not include anybody sat down', () => {
    const sat = [person('a', 4.2, 0.2, { activity: 'sitting' })];
    expect(after(3, 1, sat)).toEqual(sat);
  });
});
