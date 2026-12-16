import { describe, expect, it } from 'vitest';
import { AIRPORT, GROCER, HOME_UNIT, MARKET_BUILDING, WAY_CHOICE, coins } from '@roomate/content';
import { discover, taxiFareMinor, planJourneys } from '@roomate/sim';
import { REGISTRY, STREETS, WALK_KPH, playerPoint, recordOf } from './registry.ts';
import { waysTo } from './ways.ts';

const HOME = playerPoint(HOME_UNIT, null);
const AFTERNOON = 14 * 60;
const NOW = 1440 + AFTERNOON;

function record(id: string) {
  const found = recordOf(id);
  if (found === null) throw new Error(`no record ${id}`);
  return found;
}

describe('the ways to a place', () => {
  it('walks the same metres and minutes the place panel shows', () => {
    const hall = record(MARKET_BUILDING);
    const walk = waysTo(hall, HOME, NOW, AFTERNOON, coins(500)).find((way) => way.kind === 'walk');
    const panel = discover(REGISTRY, { from: HOME, city: null }, STREETS, WALK_KPH).find(
      (entry) => entry.record.id === MARKET_BUILDING,
    );
    expect(walk).toBeDefined();
    expect(walk?.metres).toBeCloseTo(panel?.metres ?? -1, 6);
    expect(walk?.minutes).toBeCloseTo(panel?.walkMinutes ?? -1, 6);
  });

  it('prices the taxi on the one fare table, over the same street distance', () => {
    const hall = record(MARKET_BUILDING);
    const ways = waysTo(hall, HOME, NOW, AFTERNOON, coins(500));
    const walk = ways.find((way) => way.kind === 'walk');
    const taxi = ways.find((way) => way.kind === 'taxi');
    expect(taxi?.available).toBe(true);
    expect(taxi?.fareMinor).toBe(taxiFareMinor(walk?.metres ?? 0, AFTERNOON));
    expect(taxi?.minutes ?? 0).toBeGreaterThan(0);
  });

  it('refuses a taxi it cannot afford, in words, and keeps walking free', () => {
    const ways = waysTo(record(MARKET_BUILDING), HOME, NOW, AFTERNOON, coins(1));
    expect(ways.find((way) => way.kind === 'taxi')?.available).toBe(false);
    expect(ways.find((way) => way.kind === 'taxi')?.reason).toBeTruthy();
    const walk = ways.find((way) => way.kind === 'walk');
    expect(walk?.available).toBe(true);
    expect(walk?.fareMinor).toBe(0);
  });

  it('offers public transport only where the planner returns it', () => {
    const near = waysTo(record(GROCER), HOME, NOW, AFTERNOON, coins(500));
    const plannedNear = planJourneys(HOME, record(GROCER).door ?? record(GROCER).point, NOW).filter(
      (option) => option.mode !== 'walk',
    );
    expect(near.filter((way) => way.id.startsWith('ride-')).length).toBe(plannedNear.length);
    const airport = record(AIRPORT);
    const far = waysTo(airport, HOME, NOW, AFTERNOON, coins(500));
    const plannedFar = planJourneys(HOME, airport.door ?? airport.point, NOW).filter(
      (option) => option.mode !== 'walk',
    );
    expect(far.filter((way) => way.id.startsWith('ride-')).length).toBe(plannedFar.length);
  });

  it('marks one way as the practical choice', () => {
    const ways = waysTo(record(MARKET_BUILDING), HOME, NOW, AFTERNOON, coins(500));
    expect(ways.filter((way) => way.recommended)).toHaveLength(1);
  });

  it('never sends him on a long walk when a ride is there', () => {
    const ways = waysTo(record(AIRPORT), HOME, NOW, AFTERNOON, coins(500));
    const walk = ways.find((way) => way.kind === 'walk');
    const pick = ways.find((way) => way.recommended);
    expect(walk?.minutes ?? 0).toBeGreaterThan(WAY_CHOICE.walkMostMinutes);
    expect(pick?.kind).not.toBe('walk');
    expect(ways.filter((way) => way.recommended)).toHaveLength(1);
  });

  it('still walks to the hall next door', () => {
    const ways = waysTo(record(MARKET_BUILDING), HOME, NOW, AFTERNOON, coins(500));
    expect(ways.find((way) => way.recommended)?.kind).toBe('walk');
  });
});
