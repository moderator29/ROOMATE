import { describe, expect, it } from 'vitest';
import { ELBOW_ROOM } from '@roomate/content';
import type { CrowdPerson } from '@roomate/sim';
import { createElbowRoom } from './elbowRoom.ts';

const DT = 1 / 30;
const OPEN = { blocks: [] };
const FAR = { x: 8, z: 0 };

const person = (
  id: string,
  x: number,
  z: number,
  more: Partial<CrowdPerson> = {},
): CrowdPerson => ({
  id,
  index: 0,
  tier: 'near',
  x,
  z,
  facing: 0,
  speed: 0,
  activity: 'standing',
  look: { fur: '#000000', outfit: '#000000' } as unknown as CrowdPerson['look'],
  workwear: null,
  seatY: null,
  reason: null,
  ...more,
});

/** Walks everybody straight on at their own pace, and gives the nearest any two came and where they ended. */
function walk(
  start: readonly CrowdPerson[],
  seconds: number,
  player = FAR,
  ground: Parameters<typeof createElbowRoom>[0] = OPEN,
): { readonly nearest: number; readonly end: readonly CrowdPerson[]; readonly jump: number } {
  const elbows = createElbowRoom(ground);
  let nearest = Infinity;
  let jump = 0;
  let end: CrowdPerson[] = [];
  for (let t = 0; t <= seconds; t += DT) {
    const now = start.map((p) => ({
      ...p,
      x: p.x + Math.sin(p.facing) * p.speed * t,
      z: p.z + Math.cos(p.facing) * p.speed * t,
    }));
    elbows.step(now, player, [], DT);
    now.forEach((a, i) => {
      const was = end[i];
      if (was !== undefined) jump = Math.max(jump, Math.hypot(a.x - was.x, a.z - was.z) / DT);
      for (const b of now.slice(i + 1))
        nearest = Math.min(nearest, Math.hypot(a.x - b.x, a.z - b.z));
    });
    end = now;
  }
  return { nearest, end, jump };
}

const walker = (id: string, x: number, z: number, facing: number): CrowdPerson =>
  person(id, x, z, { facing, speed: 1.2, activity: 'walking' });

describe('elbow room on the pavement', () => {
  it('has two who walk at each other pass with room, neither of them jumping', () => {
    const { nearest, jump } = walk([walker('a', 0, -4, 0), walker('b', 0, 4, Math.PI)], 5);
    expect(nearest).toBeGreaterThan(0.45);
    expect(jump).toBeLessThan(1.2 + ELBOW_ROOM.stepMps + 0.01);
  });

  it('has a walker go round one who stands, who stays where they were', () => {
    const { nearest, end } = walk([walker('a', 0, -4, 0), person('b', 0, 0)], 5);
    expect(nearest).toBeGreaterThan(0.45);
    expect(end[1]).toMatchObject({ x: 0, z: 0 });
  });

  it('parts two who were put on one spot', () => {
    const { end } = walk([person('a', 0, 0), person('b', 0, 0)], 3);
    const [a, b] = end;
    expect(Math.hypot((a?.x ?? 0) - (b?.x ?? 0), (a?.z ?? 0) - (b?.z ?? 0))).toBeGreaterThan(0.5);
  });

  it('never moves whoever is sitting, being served or behind a counter', () => {
    const held = [
      person('sitter', 0, 0, { activity: 'sitting', seatY: 0.4 }),
      person('queue:door-1:0', 0.1, 0),
      person('keeper-1', 0.2, 0),
    ];
    expect(walk(held, 1).end).toEqual(held);
  });

  it('keeps them off the player, who never gives way', () => {
    const { end } = walk([person('a', 0.1, 0)], 3, { x: 0, z: 0 });
    expect(Math.hypot(end[0]?.x ?? 0, end[0]?.z ?? 0)).toBeGreaterThan(0.6);
  });

  it('gives a walker their own way back when nobody is near', () => {
    const { end } = walk([walker('a', 0, -4, 0), person('b', 0.1, 0)], 12);
    expect(Math.abs(end[0]?.x ?? 1)).toBeLessThan(0.02);
  });

  /* Past the edge his step aside was thrown away, and he was back on his line in one frame. */
  it('walks somebody back to their own way who leaves the player’s sight stepped aside', () => {
    const edge = ELBOW_ROOM.withinM;
    const player = { x: 0, z: 0 };
    const pair = [walker('a', 0, edge - 2, 0), walker('b', 0, edge + 1.2, Math.PI)];
    const { jump, end } = walk(pair, 9, player);
    expect(jump).toBeLessThan(1.2 + ELBOW_ROOM.stepMps + 0.01);
    expect(Math.abs(end[0]?.x ?? 1), 'and is on it again').toBeLessThan(0.02);
  });

  it('leaves the far end of the street alone', () => {
    const pair = [person('a', 0, 0), person('b', 0, 0)];
    expect(walk(pair, 1, { x: ELBOW_ROOM.withinM + 1, z: 0 }).end).toEqual(pair);
  });
});
