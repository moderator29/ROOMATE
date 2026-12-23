import { describe, expect, it } from 'vitest';
import { CLOCK, FLAT_3B, MOVEMENT, STAGE_ROOM, headRoom, type CharacterId } from '@roomate/content';
import { createClock, tickClock } from '../clock/clock.js';
import { createRng } from '../core/rng.js';
import { stepMovement, type MoverState } from '../core/movement.js';
import { createHousehold } from '../economy/household.js';
import { findInteraction } from '../interact/catalogue.js';
import { restFrameFor } from '../interact/rest.js';
import { isWalkable } from '../world/collision.js';
import { buildObstacles } from '../world/obstacles.js';
import { createAgents, stepAgents } from './agents.js';
import type { StagedBody } from './keepApart.js';
import { findPath, navGridFor } from './navigate.js';
import { NO_WAY, makeWay, type WayState } from './makeWay.js';
import type { Agent } from './types.js';

const OBSTACLES = buildObstacles(FLAT_3B);
const free = (x: number, z: number): boolean => isWalkable(x, z, STAGE_ROOM.squeezeM, OBSTACLES);
const DT = 1 / 30;
/** Two ears against each other in passing, metres: the corridor is no wider. */
const BRUSH_M = 2 * STAGE_ROOM.earM + 0.01;

function circles(b: StagedBody, x: number, z: number): (readonly [number, number, number])[] {
  const [s, c] = [Math.sin(b.facing), Math.cos(b.facing)];
  const { aheadM: a, besideM: l, radiusM } = b.head;
  return [
    [x, z, STAGE_ROOM.trunkM],
    [x + s * a + c * l, z + c * a - s * l, radiusM],
  ];
}

/** How far the two worst-placed bodies are inside each other, metres. */
function deepest(bodies: readonly StagedBody[], way: WayState | null): number {
  let worst = 0;
  const drawn = bodies.map((b) => {
    const aside = (b.held ? undefined : way?.get(b.id)?.aside) ?? { x: 0, z: 0 };
    return circles(b, b.x + aside.x, b.z + aside.z);
  });
  for (let i = 0; i < drawn.length; i += 1) {
    if (
      bodies
        .slice(i + 1)
        .every((b) => Math.hypot(b.x - (bodies[i]?.x ?? 0), b.z - (bodies[i]?.z ?? 0)) > 3)
    )
      continue;
    for (let j = i + 1; j < drawn.length; j += 1) {
      for (const [ax, az, ar] of drawn[i] ?? [])
        for (const [bx, bz, br] of drawn[j] ?? [])
          worst = Math.max(worst, ar + br - Math.hypot(ax - bx, az - bz));
    }
  }
  return worst;
}

const body = (id: CharacterId, x: number, z: number, facing: number, held = false): StagedBody => ({
  id,
  x,
  z,
  facing,
  head: headRoom(id, held ? null : 'walk', held),
  held,
});

interface Run {
  readonly before: number;
  readonly after: number;
  readonly fastest: number;
}

/** Plays bodies over time, and says how deep they were in each other with and without the rule. */
function play(at: (t: number) => readonly StagedBody[], seconds: number): Run {
  let way = NO_WAY;
  let [before, after, fastest] = [0, 0, 0];
  for (let t = 0; t <= seconds; t += DT) {
    const bodies = at(t);
    const last = way;
    way = makeWay(way, bodies, DT, free);
    before = Math.max(before, deepest(bodies, null));
    after = Math.max(after, deepest(bodies, way));
    for (const [id, { aside }] of way) {
      const was = last.get(id)?.aside;
      if (was) fastest = Math.max(fastest, Math.hypot(aside.x - was.x, aside.z - was.z) / DT);
    }
  }
  return { before, after, fastest };
}

const EAST = Math.PI / 2;
const speed = MOVEMENT.walkSpeed;

describe('bodies on the move in live play', () => {
  it.each([
    ['freeloader', 'gymbro'],
    ['billpayer', 'nightowl'],
    ['bosslady', 'freeloader'],
  ] as const)('%s and %s cross in the corridor', (a, b) => {
    const run = play(
      (t) => [body(a, 3 + speed * t, 5.5, EAST), body(b, 10 - speed * t, 5.5, -EAST)],
      3,
    );
    expect(run.before).toBeGreaterThan(0.4);
    expect(run.after).toBeLessThan(BRUSH_M);
    expect(run.fastest).toBeLessThanOrEqual(STAGE_ROOM.stepSpeed + 1e-6);
  });

  it('one walks past another who is sitting, and the one sitting does not move', () => {
    const run = play(
      (t) => [
        body('billpayer', 1 + speed * t, 1.7, EAST),
        body('nightowl', 3, 1.65, Math.PI, true),
      ],
      2,
    );
    expect(run.before).toBeGreaterThan(0.4);
    expect(run.after).toBeLessThan(BRUSH_M);
  });

  it('the player walks at a roommate who is standing', () => {
    const run = play(
      (t) => [
        body('boss', Math.min(3.2, 0.6 + speed * t), 2.2, EAST),
        { ...body('gymbro', 2.2, 2.2, -EAST), head: headRoom('gymbro', null, false) },
      ],
      3,
    );
    expect(run.before).toBeGreaterThan(0.4);
    expect(run.after).toBeLessThan(BRUSH_M);
  });
});

function bodyOf(agent: Agent): StagedBody {
  const object = FLAT_3B.objects.find((o) => o.id === agent.targetObjectId);
  const def =
    agent.activity === 'using' && object !== undefined && agent.verb !== null
      ? findInteraction(object.kind, agent.verb)
      : undefined;
  const frame = object && def ? restFrameFor(object, def.anim, agent.seat) : undefined;
  if (frame)
    return {
      id: agent.id,
      x: frame.origin.x,
      z: frame.origin.z,
      facing: frame.facing,
      head: headRoom(agent.id, null, true),
      held: true,
    };
  const { x, z, facing } = agent.mover;
  const clip = agent.activity === 'walking' ? 'walk' : (def?.anim ?? null);
  return { id: agent.id, x, z, facing, head: headRoom(agent.id, clip, false), held: false };
}

/** The player on a round of the flat that crosses everybody's way, standing a while at each end. */
const ROUND = [
  [1.5, 5.5],
  [12, 5.5],
  [6, 5.5],
  [6, 2.4],
  [9, 2.4],
  [6, 2.4],
  [6, 5.5],
] as const;

describe('a day in the flat', () => {
  it.each([7, 8])(
    'bodies are clear of each other but for a jam in a doorway, seed %i',
    (seed) => {
      let state = createAgents(FLAT_3B, createRng(seed));
      let household = createHousehold();
      let clock = createClock(1, 6);
      let way = NO_WAY;
      let player: MoverState = { x: 1.5, z: 5.5, facing: 0, speed: 0 };
      let leg = 0;
      let path: ReturnType<typeof findPath> = [];
      let wait = 0;
      let [beforeS, afterS] = [0, 0];
      const steps = (18 * CLOCK.secondsPerSimHour) / DT;
      for (let i = 0; i < steps; i += 1) {
        const previousClock = clock;
        clock = tickClock(clock, DT);
        const goal = ROUND[leg % ROUND.length] ?? ROUND[0];
        /* Round the furniture as a player goes, and a stand at the end of each way. */
        const at = path[0] ?? { x: goal[0], z: goal[1] };
        const [dx, dz] = [at.x - player.x, at.z - player.z];
        const far = Math.hypot(dx, dz);
        if (far < 0.15) {
          if (path.length > 0) path = path.slice(1);
          else wait += DT;
          if (wait > 4) {
            [leg, wait] = [leg + 1, 0];
            const [x, z] = ROUND[leg % ROUND.length] ?? ROUND[0];
            path = findPath(navGridFor(FLAT_3B), player, { x, z });
          }
        }
        const push = far < 0.15 ? { x: 0, z: 0 } : { x: dx / far, z: dz / far };
        player = stepMovement(player, { ...push, run: false }, DT, OBSTACLES);
        const out = stepAgents(state, {
          clock,
          previousClock,
          household,
          obstacles: OBSTACLES,
          apartment: FLAT_3B,
          player: { id: 'local', x: player.x, z: player.z },
          dtSeconds: DT,
          dtMinutes: (DT / CLOCK.secondsPerSimHour) * 60,
        });
        state = out.state;
        household = out.household;
        const mine = { x: player.x, z: player.z, facing: player.facing };
        const bodies = [
          {
            id: 'local',
            ...mine,
            head: headRoom('boss', player.speed > 0.2 ? 'walk' : null, false),
            held: false,
          },
          ...state.agents.map(bodyOf),
        ];
        way = makeWay(way, bodies, DT, free);
        if (deepest(bodies, null) > BRUSH_M) beforeS += DT;
        if (deepest(bodies, way) > BRUSH_M) afterS += DT;
      }
      /*
       * What is left is three or four of them in one doorway a metre wide,
       * the player standing in it: there is no floor to give. Seconds of a day.
       */
      expect(beforeS).toBeGreaterThan(10);
      expect(afterS).toBeLessThan(5);
      expect(afterS).toBeLessThan(beforeS / 8);
    },
    120_000,
  );
});
