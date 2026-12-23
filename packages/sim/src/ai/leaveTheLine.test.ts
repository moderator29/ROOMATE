import { describe, expect, it } from 'vitest';
import { CAMERA, CAMERA_INDOOR, CLOCK, FLAT_3B, MOVEMENT, STEP_ASIDE } from '@roomate/content';
import { createClock, tickClock } from '../clock/clock.js';
import { createRng, nextRandom } from '../core/rng.js';
import { createHousehold } from '../economy/household.js';
import { buildObstacles } from '../world/obstacles.js';
import { createAgents, stepAgents, type AgentsState } from './agents.js';
import {
  NOBODY_LEAVING,
  hidesFromLens,
  looksIdle,
  leaveTheLine,
  type LineInput,
  type Lens,
} from './leaveTheLine.js';

const FLOOR = buildObstacles(FLAT_3B);
const STEP = 0.1;
const PLAYER = { x: 4.75, z: 3 };

/** The room's lens for a player standing here, `arm` metres off along the floor. */
function lensFor(player: { x: number; z: number }, arm = 5.2): Lens {
  const yaw = (CAMERA.yaw * Math.PI) / 180;
  const y = CAMERA_INDOOR.aimHeight + arm * Math.tan((CAMERA_INDOOR.pitch * Math.PI) / 180);
  return { x: player.x + Math.sin(yaw) * arm, y, z: player.z + Math.cos(yaw) * arm };
}
const LENS = lensFor(PLAYER);

const input = (over: Partial<LineInput> = {}): LineInput => ({
  player: PLAYER,
  lens: LENS,
  obstacles: FLOOR,
  apartment: FLAT_3B,
  dtSeconds: STEP,
  held: false,
  talking: () => false,
  ...over,
});

/** One flatmate, this far along the line from the player to the lens. */
function inFront(metres: number): AgentsState {
  const made = createAgents(FLAT_3B, createRng(1), 'freeloader');
  const [agent] = made.agents;
  if (agent === undefined) throw new Error('Nobody lives here.');
  const arm = Math.hypot(LENS.x - PLAYER.x, LENS.z - PLAYER.z);
  const x = PLAYER.x + ((LENS.x - PLAYER.x) * metres) / arm;
  const z = PLAYER.z + ((LENS.z - PLAYER.z) * metres) / arm;
  return { ...made, agents: [{ ...agent, mover: { x, z, facing: 0, speed: 0 } }] };
}

/** Plays it for some seconds and says where he was each step. */
function play(state: AgentsState, seconds: number, over: Partial<LineInput> = {}) {
  let now = state;
  let leaving = NOBODY_LEAVING;
  const trail = [state.agents[0]?.mover ?? { x: 0, z: 0 }];
  for (let i = 0; i < seconds / STEP; i += 1) {
    ({ leaving, state: now } = leaveTheLine(leaving, now, input(over)));
    const at = now.agents[0]?.mover;
    if (at !== undefined) trail.push(at);
  }
  return trail;
}

describe('a flatmate with nothing to do, in front of a player who stands still', () => {
  it('walks a step or two clear of him, never a jump, and stays there', () => {
    const start = inFront(1.4);
    const trail = play(start, 60);
    const end = trail.at(-1) ?? PLAYER;
    expect(hidesFromLens(PLAYER, trail[0] ?? PLAYER, LENS)).toBe(true);
    expect(hidesFromLens(PLAYER, end, LENS)).toBe(false);
    trail.slice(1).forEach((at, i) => {
      const was = trail[i] ?? at;
      expect(Math.hypot(at.x - was.x, at.z - was.z)).toBeLessThanOrEqual(
        MOVEMENT.walkSpeed * STEP + 1e-6,
      );
    });
    /* There within a few seconds, and not a step after. */
    const settled = trail[Math.round(6 / STEP)] ?? PLAYER;
    expect(Math.hypot(end.x - settled.x, end.z - settled.z)).toBe(0);
    const [from = PLAYER] = trail;
    expect(Math.hypot(end.x - from.x, end.z - from.z)).toBeLessThan(2);
  });

  it('is left alone while the player has only just stopped, in a scene, or in talk', () => {
    const start = inFront(1.4);
    const stays = (trail: readonly { x: number; z: number }[]): void => {
      const end = trail.at(-1);
      expect([end?.x, end?.z]).toEqual([trail[0]?.x, trail[0]?.z]);
    };
    stays(play(start, STEP_ASIDE.stillSeconds - 2 * STEP));
    stays(play(start, 30, { held: true }));
    stays(play(start, 30, { talking: () => true }));
    const doing = (what: Partial<AgentsState['agents'][number]>) =>
      play({ ...start, agents: start.agents.map((agent) => ({ ...agent, ...what })) }, 30);
    stays(doing({ activity: 'walking' }));
    stays(doing({ activity: 'using', targetObjectId: 'sofa', verb: 'sit' }));
    stays(doing({ activity: 'using', targetObjectId: 'counter', verb: 'work' }));
  });

  it('moves too when his work is only standing by the table', () => {
    const start = inFront(1.4);
    const agents = start.agents.map((agent) => ({
      ...agent,
      activity: 'using' as const,
      targetObjectId: 'table',
      verb: 'work' as const,
    }));
    const end = play({ ...start, agents }, 10).at(-1) ?? PLAYER;
    expect(hidesFromLens(PLAYER, end, LENS)).toBe(false);
  });

  it('minds nobody whose head is under the line to the lens', () => {
    const near = inFront(4.4).agents[0]?.mover ?? PLAYER;
    expect(hidesFromLens(PLAYER, near, LENS)).toBe(false);
  });
});

/** Waking hours of a flat with a player who stands about, and how much of it he is hidden. */
function hiddenShare(seed: number, asked: boolean, arm: number): { all: number; idle: number } {
  let state = createAgents(FLAT_3B, createRng(seed), 'freeloader');
  let household = createHousehold();
  let clock = createClock(1, 8);
  let rng = createRng(seed + 100);
  let leaving = NOBODY_LEAVING;
  let player = PLAYER;
  let [stood, hidden, byIdle] = [0, 0, 0];
  const hours = 14;
  const steps = (hours * CLOCK.secondsPerSimHour) / STEP;
  for (let i = 0; i < steps; i += 1) {
    /* Every forty seconds he stands somewhere else that is clear floor. */
    if (i % 400 === 0) {
      for (let tries = 0; tries < 40; tries += 1) {
        const a = nextRandom(rng);
        const b = nextRandom(a.state);
        rng = b.state;
        const at = { x: 1 + a.value * 9.5, z: 1 + b.value * 4 };
        const { boxes } = FLOOR;
        const r = MOVEMENT.radius;
        const blocked = boxes.some(
          (box) =>
            at.x > box.minX - r &&
            at.x < box.maxX + r &&
            at.z > box.minZ - r &&
            at.z < box.maxZ + r,
        );
        if (blocked) continue;
        player = at;
        break;
      }
    }
    const previousClock = clock;
    clock = tickClock(clock, STEP);
    const out = stepAgents(state, {
      clock,
      previousClock,
      household,
      obstacles: FLOOR,
      apartment: FLAT_3B,
      player: { id: 'local', ...player },
      dtSeconds: STEP,
      dtMinutes: (STEP * 60) / CLOCK.secondsPerSimHour,
    });
    ({ state, household } = out);
    const lens = lensFor(player, arm);
    if (asked) ({ leaving, state } = leaveTheLine(leaving, state, input({ player, lens })));
    stood += 1;
    const inWay = state.agents.filter(({ mover }) => hidesFromLens(player, mover, lens));
    if (inWay.length > 0) hidden += 1;
    if (inWay.some((one) => looksIdle(one, FLAT_3B))) byIdle += 1;
  }
  return { all: hidden / stood, idle: byIdle / stood };
}

describe('simulated days', () => {
  it.each([
    ['wide', 7],
    ['upright', 5.2],
  ])(
    '%s: he is hidden by idlers for far less of the time he stands',
    (_, arm) => {
      const seeds = [1, 2];
      const mean = (asked: boolean) => {
        const days = seeds.map((seed) => hiddenShare(seed, asked, arm));
        const of = (key: 'all' | 'idle') =>
          days.reduce((sum, day) => sum + day[key], 0) / days.length;
        return { all: of('all'), idle: of('idle') };
      };
      const [before, after] = [mean(false), mean(true)];
      expect(after.idle).toBeLessThan(before.idle / 3);
      expect(after.all).toBeLessThan(before.all);
    },
    60_000,
  );
});
