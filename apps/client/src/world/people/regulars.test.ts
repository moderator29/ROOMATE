import { describe, expect, it } from 'vitest';
import {
  MARKET_HALL_CROWD,
  ROOM_LIFE,
  type PlaceCrowdDef,
  type RoomLifeDef,
} from '@roomate/content';
import { regularsOf } from './regulars.ts';

/** The rooms whose people this renderer draws. */
const hasCrowd = (life: RoomLifeDef): life is RoomLifeDef & { crowd: PlaceCrowdDef } =>
  life.crowd !== undefined;

describe('the people who stay where they are, drawn with the crowd', () => {
  it('are all of them, each where he was put and as who he was cast', () => {
    const { people, models } = regularsOf(MARKET_HALL_CROWD, 'freeloader');
    const { posted, visitors } = MARKET_HALL_CROWD;
    expect(people).toHaveLength(posted.length + visitors.length);
    expect(new Set(people.map(({ id }) => id)).size).toBe(people.length);
    for (const post of posted) {
      const him = people.find(({ id }) => id === post.id);
      expect([him?.x, him?.z, him?.floorY]).toEqual([post.x, post.z, post.floorY]);
      expect(models.get(post.id)).toBeDefined();
    }
    expect(people.filter(({ seatY }) => seatY !== null).length).toBeGreaterThan(2);
  });

  it('are never the player’s own twin', () => {
    for (const { crowd } of Object.values(ROOM_LIFE).filter(hasCrowd))
      for (const player of ['cook', 'server', 'student', 'nurse'] as const)
        expect([...regularsOf(crowd, player).models.values()]).not.toContain(player);
  });

  it('only a place with a passing crowd asks to have them drawn with it', () => {
    for (const { crowd } of Object.values(ROOM_LIFE).filter(hasCrowd))
      if (crowd.together === true) expect(crowd.bustle).toBeDefined();
  });
});
