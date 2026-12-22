/**
 * A second home for tests: the present flat slid along until not one spot
 * on its floor is on the old one's. Whatever still reads the old flat's
 * numbers puts a body outside it.
 */

import { FLAT_3B, type ApartmentDef } from '@roomate/content';

const SLID = 20;

const slid = <T extends { readonly x: number }>(at: T): T => ({ ...at, x: at.x + SLID });
const slidPair = ([x, z]: readonly [number, number]): readonly [number, number] => [x + SLID, z];

export const ANNEXE: ApartmentDef = {
  ...FLAT_3B,
  id: 'annexe-3b',
  name: 'The Annexe',
  width: FLAT_3B.width + SLID,
  rooms: FLAT_3B.rooms.map((room) => ({ ...room, x: [room.x[0] + SLID, room.x[1] + SLID] })),
  walls: FLAT_3B.walls.map((wall) => ({
    ...wall,
    from: slidPair(wall.from),
    to: slidPair(wall.to),
  })),
  objects: FLAT_3B.objects.map((object) => ({
    ...slid(object),
    ...(object.interactAt === undefined ? {} : { interactAt: slid(object.interactAt) }),
    ...(object.restAt === undefined ? {} : { restAt: object.restAt.map(slid) }),
  })),
  spawnPoints: FLAT_3B.spawnPoints.map(slid),
};
