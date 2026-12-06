import { describe, expect, it } from 'vitest';
import { travelTarget, type PlaceFacts, type TravelLanding } from './arrival.js';

/** A toy world: a district, two blocks, a building with a floor and a flat. */
const OFFSET: Readonly<Record<string, { x: number; z: number }>> = {
  district: { x: 0, z: 0 },
  'block-b': { x: 36, z: -16 },
  hall: { x: 2, z: 1 },
  'block-a': { x: -40, z: 20 },
  'number-14': { x: 0, z: 0 },
  f3: { x: 0, z: 0 },
  'flat-3b': { x: -5.5, z: -4 },
};

const ARRIVAL: Readonly<Record<string, TravelLanding>> = {
  district: { x: -40, z: 32, facing: 3.14 },
  hall: { x: 0, z: 9, facing: 0 },
  'flat-3b': { x: 1, z: 2.7, facing: 1.57 },
  f3: { x: 9, z: 3, facing: 0 },
};

function factsWith(drawable: readonly string[]): PlaceFacts {
  return {
    offsetOf: (id) => OFFSET[id] ?? null,
    arrivalOf: (id) => ARRIVAL[id] ?? null,
    isDrawable: (id) => drawable.includes(id),
  };
}

describe('where a journey lands', () => {
  it('puts the player inside a place the game can draw', () => {
    const target = travelTarget(
      ['district', 'block-a', 'number-14', 'f3', 'flat-3b'],
      factsWith(['district', 'f3', 'flat-3b']),
    );
    expect(target).toEqual({
      place: 'flat-3b',
      landing: { x: 1, z: 2.7, facing: 1.57 },
      inside: true,
    });
  });

  it('leaves the player at the door of a place with no interior', () => {
    // The hall has no interior, so the street outside it answers: its own
    // doorstep, shifted by the block and the lot it stands on.
    const target = travelTarget(['district', 'block-b', 'hall'], factsWith(['district']));
    expect(target?.place).toBe('district');
    expect(target?.inside).toBe(false);
    expect(target?.landing).toEqual({ x: 36 + 2 + 0, z: -16 + 1 + 9, facing: 0 });
  });

  it('falls back to the nearest drawable place, not the outermost', () => {
    const target = travelTarget(
      ['district', 'block-a', 'number-14', 'f3', 'flat-3b'],
      factsWith(['district', 'f3']),
    );
    expect(target?.place).toBe('f3');
    expect(target?.landing).toEqual({ x: 1 - 5.5, z: 2.7 - 4, facing: 1.57 });
  });

  it('uses the origin when a place has no arrival of its own', () => {
    const target = travelTarget(['district', 'block-b'], factsWith(['block-b']));
    expect(target).toEqual({ place: 'block-b', landing: { x: 0, z: 0, facing: 0 }, inside: true });
  });

  it('has nothing to offer when nothing in the chain can be drawn', () => {
    expect(travelTarget(['district', 'block-b', 'hall'], factsWith([]))).toBeNull();
    expect(travelTarget([], factsWith(['district']))).toBeNull();
  });
});
