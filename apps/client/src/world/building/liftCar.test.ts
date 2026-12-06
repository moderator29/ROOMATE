import { describe, expect, it } from 'vitest';
import {
  GROUND_FLOOR,
  HOME_FLOOR,
  LIFT_COPY,
  NUMBER_14_STOPS,
  TOP_FLOOR,
  portalsAt,
} from '@roomate/content';
import { liftRows } from './liftCar.ts';

/** Every portal hanging on the lift of a floor, which is what the panel gets. */
const liftPortalsAt = (place: string) =>
  portalsAt(place).filter((portal) => portal.kind === 'lift');

describe('the lift panel from the third floor', () => {
  const rows = liftRows(HOME_FLOOR, liftPortalsAt(HOME_FLOOR));

  it('shows every floor of the building, top first', () => {
    expect(rows.map((row) => row.stop.plate)).toEqual(['5', '4', '3', '2', '1', 'G']);
  });

  it('marks the floor the raccoon is standing on, and offers no ride to it', () => {
    const here = rows.filter((row) => row.state === 'here');
    expect(here.map((row) => row.stop.place)).toEqual([HOME_FLOOR]);
    expect(here[0]?.portal).toBeNull();
    expect(here[0]?.line).toBe(LIFT_COPY.here);
  });

  it('opens exactly the two floors the car reaches from here', () => {
    const open = rows.filter((row) => row.state === 'open');
    expect(open.map((row) => row.stop.place)).toEqual([TOP_FLOOR, GROUND_FLOOR]);
    for (const row of open) {
      expect(row.portal?.kind).toBe('lift');
      expect(row.portal?.to).toBe(row.stop.place);
      expect(row.portal?.seconds ?? 0).toBeGreaterThan(0.2);
    }
  });

  it('never leaves a button without an answer', () => {
    for (const row of rows) {
      if (row.state === 'open') expect(row.portal).not.toBeNull();
      else expect(row.line, `${row.stop.name} refuses without a reason`).toBeTruthy();
    }
  });

  it('says why each of the three unbuilt floors is shut, in its own words', () => {
    const shut = rows.filter((row) => row.state === 'shut');
    expect(shut.map((row) => row.stop.plate)).toEqual(['4', '2', '1']);
    expect(new Set(shut.map((row) => row.line)).size).toBe(3);
  });
});

describe('the lift panel from the other floors it serves', () => {
  it('always marks one floor as the one you are on', () => {
    for (const place of [GROUND_FLOOR, HOME_FLOOR, TOP_FLOOR]) {
      const rows = liftRows(place, liftPortalsAt(place));
      expect(rows.filter((row) => row.state === 'here').length).toBe(1);
      expect(rows.filter((row) => row.state === 'open').length).toBe(2);
    }
  });

  it('shuts every floor when the car cannot be called at all', () => {
    // Standing nowhere near the lift: the plate still reads honestly rather
    // than showing a short list of buttons that happen to work.
    const rows = liftRows(HOME_FLOOR, []);
    expect(rows.filter((row) => row.state === 'open').length).toBe(0);
    const stranded = rows.filter((row) => row.stop.place !== null && row.state === 'shut');
    expect(stranded.length).toBe(2);
    for (const row of stranded) expect(row.line).toBe(LIFT_COPY.notStopping);
  });

  it('keeps the plate the same length wherever it is read', () => {
    expect(liftRows(GROUND_FLOOR, []).length).toBe(NUMBER_14_STOPS.length);
  });
});
