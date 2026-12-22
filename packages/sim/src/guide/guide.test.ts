/**
 * The guide's rules on a small made-up place: two blocks either side of a
 * road, one crossing, a yard with no way in and a pond.
 */

import { describe, expect, test } from 'vitest';
import {
  GUIDE_FOLLOW,
  GUIDE_MARKER,
  GUIDE_TURN,
  GUIDE_WALK,
  MOVEMENT,
  type RoadNetwork,
} from '@roomate/content';
import { secondsUntilWalk, signalAt } from '../road/signal.js';
import { apartM, guideSolids, type GuideArea, type GuidePoint } from './area.js';
import { driveRoute } from './drive.js';
import { follow, nextStep, startFollowing, turnCall } from './follow.js';
import { squareAt } from './ground.js';
import { crossingSays } from './crossing.js';
import { driveNet } from './lanes.js';
import { hiddenByHim, markerLook, markerSpot, shareOfView } from './marker.js';
import { planTrip } from './trip.js';
import { stepsOf } from './turns.js';
import { footRoute, joinSquare, lineIsClear, nearestOpen, walkGuide } from './walk.js';

const box = (minX: number, maxX: number, minZ: number, maxZ: number) => ({
  minX,
  maxX,
  minZ,
  maxZ,
});

/** A crossroads: a long road east to west and a short one south, both 11.6 m wide. */
const ROADS: RoadNetwork = {
  id: 'test-roads',
  seed: 'test',
  nodes: [
    { id: 'west', x: -90, z: 0, control: 'end' },
    { id: 'mid', x: 0, z: 0, control: 'signals' },
    { id: 'east', x: 90, z: 0, control: 'end' },
    { id: 'south', x: 0, z: 70, control: 'end' },
  ],
  segments: [
    { id: 'w', classId: 'commercial', from: 'west', to: 'mid', via: [], crossings: [] },
    { id: 'e', classId: 'commercial', from: 'mid', to: 'east', via: [], crossings: [] },
    { id: 's', classId: 'commercial', from: 'mid', to: 'south', via: [], crossings: [] },
  ],
};

const AREA: GuideArea = {
  id: 'test',
  solid: {
    arena: box(-80, 80, -40, 80),
    boxes: [
      box(-60, -15, 12, 40),
      box(15, 60, 12, 40),
      /* A yard walled on every side. */
      box(-50, -30, -30, -29),
      box(-50, -30, -16, -15),
      box(-50, -49, -30, -15),
      box(-31, -30, -30, -15),
    ],
  },
  noGo: [{ why: 'water', bounds: box(20, 50, -34, -16) }],
  roads: ROADS,
  crossings: [{ a: { x: -40, z: 6.5 }, b: { x: -40, z: -6.5 }, junction: null }],
  parked: [{ x: 30, z: 4.6 }],
  landmarks: [{ name: 'The Corner', x: -13, z: 11 }],
  streetNames: new Map([['s', 'South Street']]),
};

const guide = walkGuide(AREA);
const net = driveNet(AREA);

function must<T>(value: T | null | undefined): T {
  if (value === null || value === undefined) throw new Error('missing');
  return value;
}

function clear(points: readonly GuidePoint[]): boolean {
  return points.every((point, k) => {
    const next = points[k + 1];
    return next === undefined || lineIsClear(guideSolids(AREA), point, next);
  });
}

describe('on foot', () => {
  test('crosses at the paint although straight over is shorter', () => {
    const route = must(footRoute(guide, { x: -20, z: 9 }, { x: -20, z: -9 }));
    expect(clear(route.points)).toBe(true);
    expect(route.metres).toBeGreaterThan(40);
    for (let k = 1; k < route.points.length; k += 1) {
      const a = must(route.points[k - 1]);
      const b = must(route.points[k]);
      for (let t = 0; t <= 1; t += 0.02) {
        const at = { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t };
        const cost = must(guide.ground.cost[squareAt(guide.ground, at)]);
        expect(cost).toBeLessThan(GUIDE_WALK.cost.carriageway);
      }
    }
    const steps = stepsOf(AREA, route, 'The Bench');
    const cross = must(steps.find((step) => step.say === 'cross'));
    /* 20 m along the pavement to the paint: said there, not 6 m on in the middle of the road. */
    expect(cross.along).toBeGreaterThan(16);
    expect(cross.along).toBeLessThan(23);
    expect(steps.at(-1)).toMatchObject({ say: 'arrive', by: 'The Bench' });
  });

  test('goes round water and never into a yard with no way in', () => {
    const round = must(footRoute(guide, { x: 35, z: -10 }, { x: 35, z: -37 }));
    expect(clear(round.points)).toBe(true);
    expect(round.metres).toBeGreaterThan(40);
    expect(footRoute(guide, { x: 0, z: -20 }, { x: -40, z: -22 })).toBeNull();
    expect(joinSquare(guide, { x: 35, z: -25 })).toBeNull();
  });

  test('a pin on a roof becomes the open ground beside it', () => {
    const at = must(nearestOpen(guide, { x: 58, z: 30 }));
    expect(at.x).toBeGreaterThan(60 + MOVEMENT.radius);
    expect(apartM(at, { x: 58, z: 30 })).toBeLessThan(4);
  });

  test('starts from a raccoon leaning on a wall', () => {
    const route = must(footRoute(guide, { x: -15 + MOVEMENT.radius, z: 20 }, { x: 10, z: 60 }));
    expect(route.points[0]).toEqual({ x: -15 + MOVEMENT.radius, z: 20 });
    expect(clear(route.points)).toBe(true);
  });

  test('the same question has the same answer', () => {
    const ask = () => footRoute(walkGuide(AREA), { x: -70, z: 60 }, { x: 70, z: -30 });
    expect(ask()).toEqual(ask());
  });
});

describe('at the wheel', () => {
  test('keeps right, turns at the junction and parks on its own side', () => {
    /* Heading east on the south half of the road, going down the south road. */
    const route = must(
      driveRoute(must(net), { x: -60, z: 1.7, facing: Math.PI / 2 }, { x: -9, z: 45 }),
    );
    expect(route.turns.map((turn) => turn.way)).toEqual(['right']);
    /* In the bay, its flank just inside the line and the snow side left free. */
    expect(route.park.x).toBeCloseTo(-(3.4 + 0.1 + 1.85 / 2));
    expect(route.park.facing).toBeCloseTo(0);
    expect(stepsOf(AREA, route, 'The Shed').map((step) => step.say)).toEqual(['right', 'park']);
    expect(must(stepsOf(AREA, route, null)[0])).toMatchObject({
      by: 'The Corner',
      onto: 'South Street',
    });
  });

  test('turns round when the car points the other way', () => {
    const route = must(
      driveRoute(must(net), { x: -30, z: -1.7, facing: -Math.PI / 2 }, { x: 60, z: 9 }),
    );
    expect(must(route.turns[0]).way).toBe('back');
    /* It is what is said at the start, and stops being said once he is on his way. */
    const steps = stepsOf(AREA, route, 'The Shed');
    expect(must(nextStep(steps, 0)).step.say).toBe('back');
    expect(must(nextStep(steps, 12)).step.say).not.toBe('back');
  });

  test('does not park on another car, on the crossing or in a junction', () => {
    for (const lane of must(net).lanes) {
      for (const bay of lane.bays) {
        expect(apartM(bay, { x: 30, z: 4.6 })).toBeGreaterThanOrEqual(6.5);
        if (Math.abs(bay.z) < 6) expect(Math.abs(bay.x + 40)).toBeGreaterThanOrEqual(6);
        expect(Math.max(Math.abs(bay.x), Math.abs(bay.z))).toBeGreaterThan(9);
      }
    }
  });

  test('a one-way street is only driven its own way', () => {
    const oneWay: GuideArea = {
      ...AREA,
      roads: {
        ...ROADS,
        segments: ROADS.segments.map((s) => (s.id === 's' ? { ...s, classId: 'side' } : s)),
      },
    };
    const lanes = must(driveNet(oneWay)).lanes.filter((lane) => lane.segment === 's');
    expect(lanes.map((lane) => lane.from)).toEqual(['mid']);
  });

  test('a road out of the world stops before the edge', () => {
    for (const lane of must(net).lanes) {
      for (const point of lane.points) expect(Math.abs(point.x)).toBeLessThanOrEqual(75.01);
    }
  });
});

describe('following', () => {
  const route = must(footRoute(guide, { x: -70, z: 9 }, { x: 70, z: 9 }));

  test('counts down along the way and arrives', () => {
    let held = startFollowing(route);
    let before = held.leftM;
    for (let k = 1; k < route.points.length; k += 1) {
      const a = must(route.points[k - 1]);
      const b = must(route.points[k]);
      for (let t = 0.05; t <= 1.001; t += 0.05) {
        held = follow(route, held, { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t }, 0.5);
        expect(held.leftM).toBeLessThanOrEqual(before + 1e-9);
        before = held.leftM;
      }
    }
    expect(held.status).toBe('arrived');
  });

  test('a step aside is forgiven, walking off is not', () => {
    const start = follow(route, startFollowing(route), { x: -65, z: 9 }, 0.1);
    const aside = follow(route, start, { x: -70 - GUIDE_FOLLOW.foot.offM - 2, z: 5 }, 0.5);
    expect(aside.status).toBe('following');
    expect(aside.along).toBe(start.along);
    expect(follow(route, aside, { x: -70, z: 9 }, 0.5).offFor).toBe(0);
    expect(follow(route, aside, { x: -78, z: -20 }, 1).status).toBe('left');
  });

  test('a car going by its bay has not parked: it stops there, or it has left the way', () => {
    const drive = must(
      driveRoute(must(net), { x: -40, z: 0, facing: Math.PI / 2 }, { x: 40, z: 9 }),
    );
    const bay = must(drive.points.at(-1));
    const held = { ...startFollowing(drive), along: drive.metres - 1 };
    expect(follow(drive, held, bay, 0.1, true).status).toBe('following');
    expect(follow(drive, held, bay, 0.1, false).status).toBe('arrived');
    const past = { x: bay.x + GUIDE_FOLLOW.drive.offM + 6, z: bay.z };
    expect(follow(drive, held, past, GUIDE_FOLLOW.drive.offSeconds, true).status).toBe('left');
  });

  test('a turn is said in time to act on it, at any speed', () => {
    /* 5, 30 and 50 km/h, and faster than any street here allows. */
    for (const speed of [1.4, 8.3, 13.9, 25]) {
      const heard: string[] = [];
      let soonAt = 0;
      for (let left = 200; left >= 0; left -= 0.5) {
        const call = turnCall(left, speed);
        if (call !== heard.at(-1)) heard.push(call);
        if (call === 'soon' && soonAt === 0) soonAt = left;
      }
      expect(heard).toEqual(['later', 'soon', 'here']);
      expect(soonAt).toBeGreaterThanOrEqual(60);
      expect(soonAt / speed).toBeGreaterThan(4.5);
    }
    expect(turnCall(100, 13.9)).toBe('soon');
    expect(turnCall(100, 8.3)).toBe('later');
    expect(turnCall(13, 8.3)).toBe('here');
    expect(turnCall(13, 0)).toBe('soon');
  });

  test('says the next step, not the one just done', () => {
    const steps = stepsOf(AREA, route, 'There');
    const first = must(steps[0]);
    expect(must(nextStep(steps, first.along - 5)).step).toBe(first);
    expect(must(nextStep(steps, first.along)).step).not.toBe(steps.length > 1 ? first : null);
    expect(must(nextStep(steps, route.metres + 10)).inM).toBe(0);
  });

  test('the last metres are the door’s own: no turn is said there, only that he is here', () => {
    const plan = walkGuide(AREA);
    const walked = must(footRoute(plan, { x: 20, z: -8 }, { x: 40, z: -8 }));
    /** Straight on, then a bend with so many metres left. */
    const bendingAt = (leftM: number) => {
      const points = [
        { x: 0, z: -8 },
        { x: 20, z: -8 },
        { x: 20, z: -8 - leftM },
      ];
      return stepsOf(AREA, { ...walked, points, metres: 20 + leftM }, 'The Late Shelf');
    };
    const says = (leftM: number) =>
      bendingAt(leftM)
        .filter((step) => step.say !== 'cross')
        .map((step) => step.say);
    expect(says(GUIDE_TURN.lastM + 3)).toEqual(['left', 'arrive']);
    expect(says(GUIDE_TURN.lastM - 2)).toEqual(['arrive']);
    /* So from six metres out the next thing said is the place, all the way in. */
    const steps = bendingAt(GUIDE_TURN.lastM - 2);
    for (let left = GUIDE_TURN.lastM; left >= 0; left -= 0.5) {
      const next = must(nextStep(steps, 20 + GUIDE_TURN.lastM - 2 - left));
      expect(next.step.say).toBe('arrive');
      expect(next.step.by).toBe('The Late Shelf');
    }
  });
});

describe('a whole trip', () => {
  const planOf = (id: string) => (id === 'test' ? { walk: guide, drive: net } : null);
  const at = { x: -70, z: 9 };

  test('by car is a drive and then the walk from it', () => {
    const legs = must(
      planTrip(planOf, {
        from: { area: 'test', at },
        car: { x: -60, z: 1.7, facing: Math.PI / 2 },
        to: { area: 'test', at: { x: -9, z: 45 } },
        landing: { area: 'test', at },
      }),
    );
    expect(legs.map((leg) => leg.kind)).toEqual(['drive', 'foot']);
  });

  test('to another place is a ride, never a line across open country', () => {
    const legs = must(
      planTrip(planOf, {
        from: { area: 'elsewhere', at: { x: 0, z: 0 } },
        car: null,
        to: { area: 'test', at: { x: 70, z: 9 } },
        landing: { area: 'test', at },
      }),
    );
    expect(legs.map((leg) => leg.kind)).toEqual(['ride', 'foot']);
  });
});

describe('at a crossing', () => {
  test('it says cross only while the pole shows the walking figure', () => {
    let walks = 0;
    for (let second = 0; second < 120; second += 0.5) {
      const shown = signalAt('mid', second).walk;
      expect(crossingSays('mid', second)).toBe(shown === 'walk' ? 'go' : 'wait');
      if (shown === 'walk') walks += 1;
    }
    expect(walks).toBeGreaterThan(10);
    expect(crossingSays('mid', secondsUntilWalk('mid', 0) + 0.1)).toBe('go');
  });

  test('a zebra has no light, and lights nobody can read are not guessed at', () => {
    expect(crossingSays(null, null)).toBe('go');
    expect(crossingSays('mid', null)).toBe('look');
  });

  test('the step carries the junction that rules it', () => {
    const ruled = { ...AREA, crossings: AREA.crossings.map((c) => ({ ...c, junction: 'mid' })) };
    const route = must(footRoute(guide, { x: -20, z: 9 }, { x: -20, z: -9 }));
    expect(stepsOf(ruled, route, null).find((step) => step.say === 'cross')?.junction).toBe('mid');
  });
});

describe('the marker over the door', () => {
  const fov = (42 * Math.PI) / 180;
  const him = { x: 0, y: 0.8, z: 0 };

  test('never covers more than its share of the screen, at any distance or angle', () => {
    let seen = 0;
    for (let far = 0.3; far < 60; far += 0.37) {
      for (let turn = 0; turn < 6.28; turn += 0.5) {
        const at = { x: Math.sin(turn) * 9, y: 2.7, z: Math.cos(turn) * 9 };
        const lens = {
          x: at.x + Math.sin(turn * 3) * far,
          y: 2.2,
          z: at.z + Math.cos(turn * 3) * far,
        };
        const metres = Math.hypot(lens.x - at.x, lens.y - at.y, lens.z - at.z);
        const { heightM } = markerLook(lens, him, at, fov);
        expect(shareOfView(heightM, metres, fov)).toBeLessThanOrEqual(
          GUIDE_MARKER.mostShare + 1e-9,
        );
        seen += 1;
      }
    }
    expect(seen).toBeGreaterThan(1000);
  });

  test('waits at the edge on the door’s own side when the door is out of the picture', () => {
    const { side, top, bottom } = GUIDE_MARKER.edge;
    const spot = (right: number, up: number, ahead: number) =>
      markerSpot({ right, up, ahead }, fov, 390 / 844);
    expect(spot(0, 0.5, 20)).toMatchObject({ held: false, x: 0 });
    expect(spot(-9, 0, 6)).toMatchObject({ held: true, x: -side });
    expect(spot(9, 0, -6)).toMatchObject({ held: true, x: side });
    /* Right overhead it comes down into view, and all the way round it never leaves the picture. */
    expect(spot(0, 8, 2)).toMatchObject({ held: true, y: top });
    for (let turn = 0; turn < 7; turn += 0.05) {
      const { x, y } = spot(Math.sin(turn) * 9, 1, Math.cos(turn) * 9);
      expect(Math.abs(x)).toBeLessThanOrEqual(side);
      expect(y).toBeLessThanOrEqual(top);
      expect(y).toBeGreaterThanOrEqual(bottom);
    }
  });

  test('is gone by the time he is at the door', () => {
    const lens = { x: 8, y: 3, z: 8 };
    const shown = (metres: number) =>
      markerLook(lens, him, { x: -metres, y: 2.7, z: 0 }, fov).opacity;
    expect(shown(2)).toBe(0);
    expect(shown(3)).toBe(0);
    expect(shown(4)).toBeGreaterThan(0);
    expect(shown(4)).toBeLessThan(shown(5));
    expect(shown(6)).toBe(1);
  });

  test('knows which ground his own body hides', () => {
    const lens = { x: 0, y: 2.6, z: 4 };
    const mid = { x: 0, y: 0.7, z: 0 };
    const ground = (x: number, z: number) => hiddenByHim(lens, mid, { x, y: 0, z });
    expect(ground(0, -1)).toBe(true);
    /* Over his head, to one side, and in front of him he hides nothing. */
    expect(ground(0, -7)).toBe(false);
    expect(ground(1.4, -1)).toBe(false);
    expect(ground(0, 1)).toBe(false);
  });

  test('is never drawn between the lens and him', () => {
    /* The frame that swallowed the screen: he walks at the lens, the door between them. */
    const lens = { x: 0, y: 2.6, z: 12 };
    expect(markerLook(lens, him, { x: 0, y: 1.7, z: 6 }, fov).opacity).toBe(0);
    /* Well off to one side, or past him, it stays. */
    expect(markerLook(lens, him, { x: 5, y: 2.7, z: 6 }, fov).opacity).toBe(1);
    expect(markerLook(lens, him, { x: 0, y: 2.7, z: -9 }, fov).opacity).toBe(1);
  });
});
