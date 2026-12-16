/**
 * The busy street, proved: Market Row's crowd and its traffic stepped
 * together at the evening rush, the way `StreetScene` runs them.
 *
 * The founder, 16 December: "city vibes busy people around… streets road
 * … the flow cars moving". Busier is only allowed if it is still right:
 * nobody inside a moving vehicle, the traffic actually flowing, and
 * people waiting at the stops and crossing the road.
 */

import { describe, expect, it } from 'vitest';
import { CLOCK, CROWD, MARKET_ROW, MARKET_ROW_MARKET, VEHICLE_KINDS } from '@roomate/content';
import {
  createClock,
  createCrowd,
  seedTraffic,
  stepCrowd,
  stepTraffic,
  tickClock,
  vehiclePose,
  createTraffic,
  type CrowdPerson,
  type CrowdVehicle,
  type TrafficLane,
  type TrafficState,
} from '@roomate/sim';
import { crowdGroundFor, generateDistrict } from '@roomate/world';
import { districtRoadNetwork } from '../road/districtNetwork.ts';
import { lanesOfDistrict } from '../transit/lanes.ts';

const layout = generateDistrict(MARKET_ROW);
const ground = crowdGroundFor(layout, MARKET_ROW_MARKET);
const lanes = lanesOfDistrict(layout);
const signals = districtRoadNetwork(layout).nodes.filter((node) => node.control === 'signals');
const DT = 1 / 30;
const SECONDS = 40;

interface Rush {
  /** Closest any moving vehicle's body came to a person, metres; below zero is inside. */
  readonly clearestMovingM: number;
  readonly vehicles: number;
  readonly movedM: number;
  readonly people: number;
  readonly atStops: number;
  readonly talking: number;
}

function clearance(
  person: CrowdPerson,
  vehicle: TrafficState['vehicles'][number],
  lane: TrafficLane,
): number {
  const kind = VEHICLE_KINDS.find((k) => k.id === vehicle.kindId);
  if (kind === undefined) return Number.POSITIVE_INFINITY;
  const pose = vehiclePose(lane, vehicle);
  const fx = Math.sin(pose.facing);
  const fz = Math.cos(pose.facing);
  const dx = person.x - pose.x;
  const dz = person.z - pose.z;
  return Math.max(
    Math.abs(dx * fx + dz * fz) - kind.length / 2,
    Math.abs(dx * fz - dz * fx) - kind.width / 2,
  );
}

const laneById = new Map(lanes.map((lane) => [lane.id, lane]));

/** The fleet as the crowd steps round it, the way `CityLife` hands it over. */
function crowdVehicles(traffic: TrafficState): CrowdVehicle[] {
  return traffic.vehicles.flatMap((vehicle) => {
    const lane = laneById.get(vehicle.laneId);
    const kind = VEHICLE_KINDS.find((k) => k.id === vehicle.kindId);
    if (lane === undefined || kind === undefined) return [];
    const pose = vehiclePose(lane, vehicle);
    return [{ x: pose.x, z: pose.z, facing: pose.facing, length: kind.length, width: kind.width }];
  });
}

function rushAt(hour: number): Rush {
  const viewer = { x: 0, z: 0 };
  let clock = createClock(3, hour);
  let crowd = createCrowd(MARKET_ROW.seed, ground, clock);
  let traffic = seedTraffic(createTraffic(MARKET_ROW.seed), lanes, hour);
  const stops = ground.stations.filter((station) => station.kind === 'transport');
  let clearestMovingM = Number.POSITIVE_INFINITY;
  let movedM = 0;
  let people = 0;
  let atStops = 0;
  let talking = 0;
  let seconds = 0;
  for (let t = 0; t < SECONDS; t += DT) {
    const previousClock = clock;
    clock = tickClock(clock, DT);
    seconds += DT;
    const stepped = stepCrowd(crowd, {
      clock,
      previousClock,
      viewer,
      dtSeconds: DT,
      vehicles: crowdVehicles(traffic),
    });
    crowd = stepped.state;
    const walkers = stepped.snapshot.people;
    traffic = stepTraffic(traffic, lanes, DT, {
      hour,
      walkers,
      clockSeconds: hour * CLOCK.secondsPerSimHour + seconds,
      signals,
    });
    for (const vehicle of traffic.vehicles) {
      movedM += vehicle.speedMps * DT;
      if (vehicle.speedMps < 0.4) continue;
      const lane = laneById.get(vehicle.laneId);
      if (lane === undefined) continue;
      for (const person of walkers) {
        clearestMovingM = Math.min(clearestMovingM, clearance(person, vehicle, lane));
      }
    }
    people = Math.max(people, walkers.length);
    const waiting = walkers.filter((person) =>
      stops.some((stop) => Math.hypot(person.x - stop.x, person.z - stop.z) < 6),
    ).length;
    atStops = Math.max(atStops, waiting);
    talking = Math.max(talking, walkers.filter((person) => person.talk !== undefined).length);
  }
  return {
    clearestMovingM,
    vehicles: traffic.vehicles.length,
    movedM,
    people,
    atStops,
    talking,
  };
}

const EVENING = rushAt(18);

describe('Market Row at the evening rush', () => {
  it('has a busy pavement', () => {
    expect(EVENING.people).toBeGreaterThan(CROWD.population / 3);
  });

  it('has traffic on every hand, and it flows', () => {
    expect(EVENING.vehicles).toBeGreaterThan(30);
    /* Forty seconds of a flowing fleet: metres a vehicle a second, above a crawl. */
    expect(EVENING.movedM / EVENING.vehicles / SECONDS).toBeGreaterThan(2);
  });

  it('never drives a moving vehicle through anybody', () => {
    expect(EVENING.clearestMovingM).toBeGreaterThan(0);
  });

  it('has people waiting at the stops and talking in twos and threes', () => {
    expect(EVENING.atStops).toBeGreaterThan(0);
    expect(EVENING.talking).toBeGreaterThan(1);
  });
});

/*
 * A scene on the pavement outside Number 14 at the evening rush: three
 * roommates talking where the street story plays. The crowd used to be
 * hidden from the whole stage, which is a street that empties round the
 * cast; now it keeps walking and steps round them.
 */
describe('a scene played on the busy pavement', () => {
  const cast = [
    { x: -20, z: 18.75 },
    { x: -18.6, z: 18.9 },
    { x: -17.2, z: 18.6 },
  ];
  const viewer = { x: -18, z: 18 };
  let clock = createClock(3, 18);
  let crowd = createCrowd(MARKET_ROW.seed, ground, clock);
  let closest = Number.POSITIVE_INFINITY;
  const passing = new Set<string>();
  for (let t = 0; t < SECONDS; t += DT) {
    const previousClock = clock;
    clock = tickClock(clock, DT);
    const stepped = stepCrowd(crowd, { clock, previousClock, viewer, dtSeconds: DT, cast });
    crowd = stepped.state;
    for (const person of stepped.snapshot.people) {
      if (person.activity === 'sitting' || person.id.startsWith('keeper-')) continue;
      for (const spot of cast) {
        const d = Math.hypot(person.x - spot.x, person.z - spot.z);
        closest = Math.min(closest, d);
        if (d < 8 && person.speed > 0.3) passing.add(person.id);
      }
    }
  }

  it('never puts a passer-by inside the cast', () => {
    expect(closest).toBeGreaterThanOrEqual(CROWD.spacing.castClearMetres - 0.01);
  });

  it('keeps people walking past behind them', () => {
    expect(passing.size).toBeGreaterThan(3);
  });
});
