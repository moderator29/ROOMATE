import { describe, expect, it } from 'vitest';
import { INTERIORS, KNOCK_REACH_M, PORTALS, neighbourAtDoor } from '@roomate/content';
import { buildObstacles, stepMovement, type MoverState } from '@roomate/sim';
import { knockInput, knockSpot, startKnock, stepKnock } from './playerKnock.ts';

const STILL = { x: 0, z: 0, run: false };
const DOORS = PORTALS.filter((portal) => neighbourAtDoor(portal.objectId) !== null).flatMap(
  (portal) => {
    const interior = INTERIORS[portal.from];
    const door = interior?.objects.find((object) => object.id === portal.objectId);
    return interior === undefined || door === undefined ? [] : [{ id: door.id, interior, door }];
  },
);

describe('the player knocking', () => {
  it('is at a door somebody lives behind', () => {
    expect(DOORS.length).toBeGreaterThan(0);
  });

  it.each(DOORS)('walks up to $id, squares to it and knocks before the answer', (at) => {
    const { door, interior } = at;
    const from = door.interactAt;
    const spot = knockSpot(door, 'freeloader');
    if (from === undefined || spot === null) throw new Error('nowhere to stand');
    const obstacles = buildObstacles(interior);
    const heard: string[] = [];
    startKnock(
      spot,
      () => heard.push('rap'),
      () => heard.push('answer'),
    );
    let body: MoverState = { x: from.x, z: from.z, facing: spot.facing + 2, speed: 0 };
    let knocked: MoverState | null = null;
    for (let t = 0; t < 5 && !heard.includes('answer'); t += 1 / 60) {
      body = stepMovement(body, knockInput(body, STILL) ?? STILL, 1 / 60, obstacles);
      const held = stepKnock(body, 1 / 60);
      if (held !== null) body = held;
      if (heard.length === 1 && knocked === null) knocked = body;
    }
    expect(heard).toEqual(['rap', 'answer']);
    if (knocked === null) throw new Error('never knocked');
    const off = Math.hypot(knocked.x - door.x, knocked.z - door.z);
    expect(off - Math.min(door.width, door.depth) / 2).toBeCloseTo(
      KNOCK_REACH_M.freeloader ?? 0,
      1,
    );
    expect(Math.cos(knocked.facing - spot.facing)).toBeGreaterThan(0.999);
  });

  it('is called off by the stick', () => {
    startKnock(
      { x: 0, z: 0, facing: 0 },
      () => undefined,
      () => undefined,
    );
    const at = { x: 1, z: 0, facing: 0, speed: 0 };
    expect(knockInput(at, { x: 1, z: 0, run: false })).toBeNull();
    expect(stepKnock(at, 1)).toBeNull();
  });
});
