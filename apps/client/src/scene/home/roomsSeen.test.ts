import { describe, expect, it } from 'vitest';
import { AUTO_DOOR, FLAT_3B, sightWays } from '@roomate/content';
import { doorways, leafAt, type Doorway } from '../autoDoors.ts';
import { solidBox, type SolidBox } from '../camera/clearance.ts';
import { isShut, roomsSeen } from './roomsSeen.ts';

const doors = doorways(FLAT_3B.walls, FLAT_3B.objects);
const ways = sightWays(FLAT_3B);
const named = (id: string): Doorway => {
  const door = doors.find((one) => one.id === id);
  if (door === undefined) throw new Error(`No ${id} in flat 3B.`);
  return door;
};
/** Every leaf as `AutoDoors` hangs it, turned this far, in radians. */
const hungAt =
  (turn: number) =>
  (id: string): SolidBox | undefined => {
    const [door = '', index = '0'] = id.split('#');
    const leaf = leafAt(named(door), Number(index));
    return solidBox(leaf.x, leaf.z, 0.02, leaf.length / 2, leaf.heading + turn, 0, 2);
  };
const FAR = [{ x: 100, z: 100 }];
const all = (): boolean => true;
const none = (): boolean => false;
const spot = [7.2, 5.5] as const;

describe('the rooms of flat 3B behind its doors', () => {
  it('know their doors by the names they are hung by', () => {
    for (const { door } of ways) if (door !== null) expect(named(door)).toBeDefined();
    expect(ways.filter(({ door }) => door !== null).length).toBe(10);
  });

  it('are left out from the corridor while every door is shut', () => {
    expect([...(roomsSeen(FLAT_3B, ways, all, spot, spot) ?? [])].sort()).toEqual([
      'corridor',
      'laundry',
    ]);
  });

  it('are all there with every door open, one straight look after another', () => {
    const seen = roomsSeen(FLAT_3B, ways, none, spot, spot);
    for (const room of ['living', 'kitchen', 'bedroom-b', 'balcony']) expect(seen).toContain(room);
  });

  it('are one space where no wall stands between them', () => {
    const eye = [5, 3] as const;
    const seen = roomsSeen(FLAT_3B, ways, all, eye, eye);
    for (const room of ['hall', 'living', 'kitchen', 'study'])
      expect(seen).toContain(room);
    expect(seen).not.toContain('bedroom-a');
    expect(seen).not.toContain('dressing');
  });

  it('are all drawn when the lens stands in none of them', () => {
    expect(roomsSeen(FLAT_3B, ways, all, [-3, 2], [1, 2])).toBeNull();
  });

  it('are drawn round him and round the lens when they are in different rooms', () => {
    const seen = roomsSeen(FLAT_3B, ways, all, [2.4, 5.5], [2.4, 7]);
    expect(seen).toContain('corridor');
    expect(seen).toContain('bedroom-a');
  });
});

describe('a door that is about to open', () => {
  it('hides nothing from before the moment anybody can make it move', () => {
    for (const door of doors) {
      const shut = hungAt(0);
      expect(isShut(door, shut, FAR), door.id).toBe(true);
      for (let turn = 0; turn < Math.PI * 2; turn += 0.4) {
        const at = AUTO_DOOR.reach + 0.05;
        const body = { x: door.x + Math.sin(turn) * at, z: door.z + Math.cos(turn) * at };
        expect(isShut(door, shut, [body]), door.id).toBe(false);
        expect(isShut(door, shut, [...FAR, body]), `${door.id}, somebody else`).toBe(false);
      }
    }
  });

  it('hides nothing from the first degree of its turn until it is shut again', () => {
    for (const door of doors)
      for (const degrees of [-95, -30, -1, 1, 30, 95])
        expect(isShut(door, hungAt((degrees * Math.PI) / 180), FAR), door.id).toBe(false);
  });

  it('hides nothing where its leaf is not hung yet', () => {
    for (const door of doors) expect(isShut(door, () => undefined, FAR)).toBe(false);
  });
});
