/**
 * Told to sit, he gets to the seat, or says that he cannot.
 *
 * In the browser he was still "walking over" to the sofa when the tests gave
 * up (22 December). He was getting there, on a page that draws a frame a
 * second; this asks the same in seconds. The walk is the same for every
 * raccoon (`MOVEMENT.radius`), so one of them walks it.
 */
import { describe, expect, it } from 'vitest';
import { ACTION_COPY, FLAT_3B, type InteractionVerb } from '@roomate/content';
import {
  buildObstacles,
  interactSpot,
  interactionsForKind,
  stepMovement,
  type MoverState,
  type Obstacles,
} from '@roomate/sim';
import { createLocalGame } from './localGame.ts';
import { useGameStore } from './store.ts';

const FLOOR = buildObstacles(FLAT_3B);
const SPAWN = FLAT_3B.spawnPoints[0] ?? { x: 2, z: 2 };
/** The rest a thing is for: he sits on a seat and sleeps in a bed. */
const RESTS: readonly InteractionVerb[] = ['sit', 'sleep'];
const SEATS = FLAT_3B.objects.flatMap((object) => {
  const verb = interactionsForKind(object.kind).find((def) => RESTS.includes(def.verb))?.verb;
  return verb === undefined ? [] : [{ id: object.id, verb, spot: interactSpot(object) }];
});

/** Longer than the walk's own patience, in seconds. */
const FOREVER_S = 90;

/** Walks him from the door as `FlatGame` does, and says how it ended. */
function sendTo(seat: (typeof SEATS)[number], step: number, floor: Obstacles) {
  const game = createLocalGame({ spawn: SPAWN, playerId: 'boss', seed: 'to-a-seat' });
  game.interact(seat.id, seat.verb);
  let mover: MoverState = { ...SPAWN, facing: 0, speed: 0 };
  let seconds = 0;
  for (; seconds < FOREVER_S; seconds += step) {
    const steer = game.autoWalk();
    if (steer === null) break;
    mover = stepMovement(mover, steer, step, floor);
    game.onMove(mover, step);
  }
  const { action: doing, bubbles } = useGameStore.getState();
  return { seconds, doing, said: bubbles.map(({ text }) => text) };
}

describe('the walk from the door to a seat', () => {
  it('has seats to walk to', () => {
    expect(SEATS.length).toBeGreaterThan(10);
  });

  it.each(SEATS)('$id: gets there and starts, however slowly it is drawn', (seat) => {
    for (const perSecond of [60, 15, 10]) {
      const { seconds, doing } = sendTo(seat, 1 / perSecond, FLOOR);
      expect(doing?.objectId, `${String(perSecond)} a second`).toBe(seat.id);
      expect(seconds).toBeLessThan(12);
    }
  });

  it.each(SEATS)('$id: with somebody stood where he means to, never waits for ever', (seat) => {
    /* Nobody the flat knows of: his route is planned as if the floor were clear. */
    const { x, z } = seat.spot;
    const taken = { minX: x - 0.25, maxX: x + 0.25, minZ: z - 0.25, maxZ: z + 0.25 };
    const { seconds, doing, said } = sendTo(seat, 1 / 15, {
      ...FLOOR,
      boxes: [...FLOOR.boxes, taken],
    });
    expect(seconds).toBeLessThan(FOREVER_S);
    if (doing === null) expect(said).toContain(ACTION_COPY.cannotReach);
    else expect(doing.objectId).toBe(seat.id);
  });
});
