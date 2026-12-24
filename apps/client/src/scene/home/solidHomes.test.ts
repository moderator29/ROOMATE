import { describe, expect, it } from 'vitest';
import { INTERIORS, sightWays, type InteriorDef, type InteriorObjectDef } from '@roomate/content';
import { doorways } from '../autoDoors.ts';
import { roomsSeen } from './roomsSeen.ts';

const SOLID = Object.entries(INTERIORS).filter(([, home]) => home.solidRooms === true);
const GLASS: ReadonlySet<InteriorObjectDef['kind']> = new Set([
  'glazing',
  'window',
  'curtain-wall',
  'sliding-door',
]);

const roomAt = (home: InteriorDef, x: number, z: number): string | undefined =>
  home.rooms.find((r) => x > r.x[0] && x < r.x[1] && z > r.z[0] && z < r.z[1])?.id;

/** Whether one could look through this into another room. */
function joinsRooms(
  home: InteriorDef,
  { x, z, width, depth, rotation }: InteriorObjectDef,
): boolean {
  const turn = (rotation * Math.PI) / 180 + (width >= depth ? 0 : Math.PI / 2);
  const [nx, nz] = [Math.sin(turn) * 0.4, Math.cos(turn) * 0.4];
  const [a, b] = [roomAt(home, x + nx, z + nz), roomAt(home, x - nx, z - nz)];
  return a !== undefined && b !== undefined && a !== b;
}

describe.each(SOLID)('%s, which says its rooms are solid', (_, home) => {
  const ways = sightWays(home);
  const doors = doorways(home.walls, home.objects);

  it('has a leaf hung in every way it calls a door', () => {
    for (const { door } of ways)
      if (door !== null) expect(doors.map(({ id }) => id)).toContain(door);
  });

  it('has no glass between two rooms', () => {
    const glass = home.objects.filter((o) => GLASS.has(o.kind) && joinsRooms(home, o));
    expect(glass.map(({ id }) => id)).toEqual([]);
  });

  it('always draws the room the lens is in, and his', () => {
    for (const lens of home.rooms)
      for (const his of home.rooms) {
        const middle = (r: typeof lens): readonly [number, number] => [
          (r.x[0] + r.x[1]) / 2,
          (r.z[0] + r.z[1]) / 2,
        ];
        const seen = roomsSeen(home, ways, () => true, middle(lens), middle(his));
        expect(seen).toContain(lens.id);
        expect(seen).toContain(his.id);
      }
  });
});
