import { describe, expect, it } from 'vitest';
import { FLAT_3B, type InteractionVerb } from '@roomate/content';
import { buildObstacles, interactSpot, stepMovement, type MoverState } from '@roomate/sim';
import { createLocalGame } from './localGame.ts';

const OBSTACLES = buildObstacles(FLAT_3B);
const HALL = { x: 2, z: 2.6 };

/** The flat's own walk, driven as `FlatGame` drives it: read the steer, step the mover, hand it back. */
function walkUp(
  objectId: string,
  verb: InteractionVerb,
  stepped: number,
  held: (second: number) => boolean = () => false,
) {
  const game = createLocalGame({ spawn: HALL, playerId: 'boss', seed: 'walk-up' });
  game.interact(objectId, verb);
  let mover: MoverState = { ...HALL, facing: 0, speed: 0 };
  let seconds = 0;
  for (; seconds < 60; seconds += stepped) {
    const steer = game.autoWalk();
    if (steer === null) break;
    const his = !held(seconds);
    mover = stepMovement(mover, his ? steer : { x: 0, z: 0, run: false }, stepped, OBSTACLES);
    game.onMove(mover, his ? stepped : 0);
  }
  const object = FLAT_3B.objects.find((one) => one.id === objectId);
  if (object === undefined) throw new Error(`no ${objectId}`);
  const spot = interactSpot(object);
  return { seconds, short: Math.hypot(mover.x - spot.x, mover.z - spot.z) };
}

describe('the walk up to a thing the player asked for', () => {
  it.each([
    ['toilet', 'toilet'],
    ['cooker', 'prepare'],
  ] as const)('reaches the %s from the hall', (id, verb) => {
    for (const fps of [60, 30, 15]) {
      const { seconds, short } = walkUp(id, verb, 1 / fps);
      expect(seconds, `${String(fps)} fps`).toBeLessThan(20);
      expect(short).toBeLessThan(0.4);
    }
  });

  it('waits out a scene that holds him, and then goes on', () => {
    const { seconds, short } = walkUp('cooker', 'prepare', 1 / 30, (s) => s > 1 && s < 21);
    expect(seconds).toBeGreaterThan(21);
    expect(short).toBeLessThan(0.4);
  });
});
