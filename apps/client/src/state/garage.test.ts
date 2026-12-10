/**
 * The garage holds the founder's three promises about buying a vehicle, and
 * two of the three can be checked without a browser at all.
 *
 * The third — that ownership survives leaving and coming back — is half
 * here, in what a stored garage is allowed to be, and half in
 * `tests/e2e/forecourt.spec.ts`, which reloads the page and looks.
 */

import { beforeEach, describe, expect, it } from 'vitest';
import { VEHICLE_KINDS } from '@roomate/content';
import { parseGarage, useGarage } from './garage.ts';
import { useProfile } from './profile.ts';

const AT = { day: 1, minuteOfDay: 10 * 60 };

/** The cheapest thing on the forecourt, so the sums are small. */
const BIKE = VEHICLE_KINDS.find((kind) => kind.id === 'bicycle');

function openWith(coinsMinor: number): void {
  useGarage.getState().reset();
  useProfile.setState({ coinsMinor, name: 'Scrapper' });
}

describe('the garage', () => {
  beforeEach(() => {
    openWith(100_000);
  });

  it('refuses what the player cannot afford, with a sentence and the gap', () => {
    expect(BIKE).toBeDefined();
    if (BIKE === undefined) return;
    openWith(1);
    const got = useGarage.getState().buy(BIKE.id, AT, 'press-1');
    expect(got.ok).toBe(false);
    if (got.ok) return;
    expect(got.reason).toMatch(/[a-z]/);
    expect(got.shortByMinor).toBe(BIKE.priceMinor - 1);
    // And nothing moved.
    expect(useProfile.getState().coinsMinor).toBe(1);
    expect(useGarage.getState().garage.vehicles).toHaveLength(0);
  });

  it('charges once for a press that happens twice', () => {
    expect(BIKE).toBeDefined();
    if (BIKE === undefined) return;
    const before = useProfile.getState().coinsMinor;
    const first = useGarage.getState().buy(BIKE.id, AT, 'one-press');
    const again = useGarage.getState().buy(BIKE.id, AT, 'one-press');
    expect(first.ok && again.ok).toBe(true);
    if (!again.ok) return;
    expect(again.repeat).toBe(true);
    expect(useProfile.getState().coinsMinor).toBe(before - BIKE.priceMinor);
    expect(useGarage.getState().garage.vehicles).toHaveLength(1);
  });

  it('charges twice for two presses that really are two', () => {
    const [first, second] = VEHICLE_KINDS.filter((kind) => kind.priceMinor > 0);
    expect(first && second).toBeTruthy();
    if (first === undefined || second === undefined) return;
    // Deep enough pockets that the only thing being tested is the charging.
    openWith(first.priceMinor + second.priceMinor);
    const before = useProfile.getState().coinsMinor;
    expect(useGarage.getState().buy(first.id, AT, 'press-a').ok).toBe(true);
    expect(useGarage.getState().buy(second.id, AT, 'press-b').ok).toBe(true);
    expect(useProfile.getState().coinsMinor).toBe(
      before - first.priceMinor - second.priceMinor,
    );
    expect(useGarage.getState().garage.vehicles).toHaveLength(2);
  });

  it('keeps nothing from a garage that will not parse', () => {
    expect(parseGarage({ vehicles: 'a van', nextId: 0 }).vehicles).toHaveLength(0);
    expect(parseGarage(null).nextId).toBe(1);
  });

  it('reads a sound garage back as it was written', () => {
    const stored = {
      vehicles: [
        {
          id: 'v1',
          kindId: 'bicycle',
          colour: '#d9cdbc',
          boughtOnDay: 2,
          paidMinor: 30_000,
          keptAt: 'home-kerb',
          requestId: 'press-a',
        },
      ],
      nextId: 2,
    };
    expect(parseGarage(stored)).toEqual(stored);
  });
});
