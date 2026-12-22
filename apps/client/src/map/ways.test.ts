import { describe, expect, it, vi } from 'vitest';
import {
  AIRPORT,
  GROCER,
  HAIL_FARE,
  HOME_KERB,
  HOME_UNIT,
  KERB_DESTINATIONS,
  MARKET_BUILDING,
  SEED_DISTRICT,
  TRANSIT_COPY,
  clockLabel,
  coins,
} from '@roomate/content';
import { cityPointOf, discover, flagRuns, taxiFareMinor, planJourneys } from '@roomate/sim';
import { REGISTRY, STREETS, WALK_KPH, playerPoint, recordOf } from './registry.ts';
import { kerbPoint } from '../screens/transit/rides.ts';
import { useProfile } from '../state/profile.ts';
import { TRIP_BEAT_SECONDS, useTrip } from '../state/trip.ts';
import { usePlace } from '../world/place/placeStore.ts';
import { waysTo } from './ways.ts';

const KERBS = [HOME_KERB.id, ...KERB_DESTINATIONS.map((kerb) => kerb.id)];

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

  it('says when the first taxi runs, by the own hours, on every minute they do not', () => {
    const from = record(AIRPORT).point;
    const first = clockLabel(HAIL_FARE.servesFromMinute);
    for (let minute = 0; minute < 1440; minute += 10) {
      const taxi = waysTo(record(HOME_UNIT), from, 1440 + minute, minute, coins(500)).find(
        (way) => way.kind === 'taxi',
      );
      expect(taxi?.available, clockLabel(minute)).toBe(flagRuns(minute));
      if (!flagRuns(minute)) expect(taxi?.reason, clockLabel(minute)).toContain(first);
    }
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

  it('says nothing of walking to the airport, and picks the ride', () => {
    const ways = waysTo(record(AIRPORT), HOME, NOW, AFTERNOON, coins(500));
    const walk = ways.find((way) => way.kind === 'walk');
    const pick = ways.find((way) => way.recommended);
    expect(walk).toBeUndefined();
    expect(pick).toBeDefined();
    expect(ways.filter((way) => way.recommended)).toHaveLength(1);
  });

  it('still walks to the hall next door', () => {
    const ways = waysTo(record(MARKET_BUILDING), HOME, NOW, AFTERNOON, coins(500));
    expect(ways.find((way) => way.recommended)?.kind).toBe('walk');
  });
});

describe('getting home with nothing in the jar', () => {
  const home = record(HOME_UNIT);
  const places = REGISTRY.records.filter(
    (entry) => entry.stage === 'open' && entry.city === home.city && entry.id !== home.id,
  );

  it('can be done from every open place in the city, at any hour', () => {
    expect(places.some((entry) => entry.id === AIRPORT)).toBe(true);
    for (const place of places)
      for (const minute of [3 * 60, AFTERNOON]) {
        const ways = waysTo(home, place.door ?? place.point, 1440 + minute, minute, 0);
        const first = ways[0];
        expect(first?.available, place.id).toBe(true);
        expect(first?.fareMinor, place.id).toBe(0);
        expect(first?.recommended, place.id).toBe(true);
        expect(first?.minutes ?? 0, place.id).toBeGreaterThan(0);
      }
  });

  it('is the long walk only where no street goes, last on the list, and never a line to follow', () => {
    const terminal = record(AIRPORT).point;
    const rich = waysTo(home, terminal, NOW, AFTERNOON, coins(500));
    expect(rich.at(-1)?.kind).toBe('longwalk');
    expect(rich.at(-1)?.route).toHaveLength(0);
    expect(rich[0]?.kind).not.toBe('longwalk');
    expect(rich.some((way) => way.kind === 'walk')).toBe(false);
    const hall = record(MARKET_BUILDING);
    const near = waysTo(home, hall.door ?? hall.point, NOW, AFTERNOON, 0);
    expect(near.some((way) => way.kind === 'longwalk')).toBe(false);
  });

  it('is offered homewards only', () => {
    const far = waysTo(record(AIRPORT), HOME, NOW, AFTERNOON, 0);
    expect(far.some((way) => way.kind === 'longwalk')).toBe(false);
  });

  it('flies back from Gull Point for nothing: the return was paid at the desk', () => {
    vi.useFakeTimers();
    useProfile.setState({ coinsMinor: 0 });
    useTrip.setState({ away: 'gull-point', beat: null });
    useTrip.getState().flyHome();
    vi.advanceTimersByTime(TRIP_BEAT_SECONDS * 1000);
    vi.useRealTimers();
    expect(useTrip.getState().away).toBeNull();
    expect(usePlace.getState().place).toBe(SEED_DISTRICT);
    expect(useProfile.getState().coinsMinor).toBe(0);
  });

  it('is what the kerb promises when it refuses a fare, from every kerb', () => {
    expect(TRANSIT_COPY['kerb.refuse.short']).toContain('The map walks you home free');
    const origin = cityPointOf(REGISTRY.places, SEED_DISTRICT);
    for (const kerb of KERBS.map((id) => kerbPoint(id))) {
      const at = { x: origin.x + kerb.x, z: origin.z + kerb.z };
      const free = waysTo(home, at, NOW, AFTERNOON, 0).filter((way) => way.available);
      expect(free[0]?.fareMinor, `${String(at.x)},${String(at.z)}`).toBe(0);
    }
  });
});
