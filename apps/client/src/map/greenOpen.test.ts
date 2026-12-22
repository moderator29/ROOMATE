/** The Green is open: drawn as the park that is there, with a way there and a way back. */
import { describe, expect, it } from 'vitest';
import {
  GREEN_PLAN,
  GREEN_SHORE,
  HOME_UNIT,
  SEED_DISTRICT,
  THE_GREEN,
  TOWER_QUAY,
  coins,
} from '@roomate/content';
import { closedWords } from './closed.ts';
import { cityDrawing } from './draw/city.ts';
import { inRing } from './draw/shapes.ts';
import { isGround } from './entry.ts';
import { greenOrigin } from './greenGate.ts';
import { REGISTRY, playerPoint, recordOf } from './registry.ts';
import { waysTo } from './ways.ts';

const HOURS = [8 * 60, 14 * 60, 23 * 60];
const waysFor = (to: string, from: string, minute: number) => {
  const record = recordOf(to);
  if (record === null) throw new Error(`no record ${to}`);
  const local = from === THE_GREEN ? GREEN_PLAN.arrival : null;
  return waysTo(record, playerPoint(from, local), 1440 + minute, minute, coins(500)).filter(
    (way) => way.available,
  );
};

describe('The Green on the map', () => {
  it('is open, without mist or hammer, and Tower Quay is still shut', () => {
    const { districts } = cityDrawing();
    expect(closedWords(THE_GREEN)).toBeNull();
    expect(districts.find(({ place }) => place === THE_GREEN)?.state).toBe('open');
    expect(isGround(THE_GREEN)).toBe(true);
    expect(districts.find(({ place }) => place === TOWER_QUAY)?.state).toBe('planned');
    expect(isGround(TOWER_QUAY)).toBe(false);
  });

  it('can be reached and left, morning and late, for every open place', () => {
    const open = REGISTRY.records.filter(
      (record) =>
        record.source === 'place' && record.stage === 'open' && record.place !== THE_GREEN,
    );
    expect(open.length).toBeGreaterThan(10);
    for (const minute of HOURS) {
      for (const from of [HOME_UNIT, SEED_DISTRICT])
        expect(
          waysFor(THE_GREEN, from, minute).length,
          `${from} at ${String(minute)}`,
        ).toBeGreaterThan(0);
      for (const record of open)
        expect(
          waysFor(record.id, THE_GREEN, minute).length,
          `${record.id} at ${String(minute)}`,
        ).toBeGreaterThan(0);
    }
  });

  it('puts him on the drawn lawn, not in the drawn lake, and nobody else has built there', () => {
    const { areas, solids, roads } = cityDrawing();
    const at = playerPoint(THE_GREEN, GREEN_PLAN.arrival);
    const ringOf = (id: string) => areas.find((area) => area.id === id)?.ring ?? [];
    expect(inRing(ringOf('the-green/lawn'), at.x, at.z)).toBe(true);
    expect(inRing(ringOf('the-green/lake'), at.x, at.z)).toBe(false);
    const lawn = ringOf('the-green/lawn');
    for (const solid of solids.filter(({ district }) => district !== 'the-green'))
      expect(inRing(lawn, solid.x, solid.z), solid.id).toBe(false);
    const origin = greenOrigin();
    const lake = GREEN_SHORE.map(({ x, z }) => ({ x: origin.x + x, z: origin.z + z }));
    for (const road of roads.filter(({ rank }) => rank !== 'path'))
      for (const point of road.points) expect(inRing(lake, point.x, point.z), road.id).toBe(false);
  });
});
