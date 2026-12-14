/**
 * The rule that stops a picture frame hanging in mid-air.
 *
 * Asserted against the flat's own data as well as against made-up walls,
 * because the thing that went wrong was never the geometry: it was that a
 * prop's wall and the prop itself were decided in two different places.
 */

import { describe, expect, it } from 'vitest';
import { FLAT_3B, type InteriorObjectDef, type WallDef } from '@roomate/content';
import { hiddenOnCutWalls, WALL_MOUNTED } from './wallMounts.ts';

const SOUTH: WallDef = { id: 'wall-south', from: [0, 9], to: [12, 9], kind: 'low', thickness: 0.2 };

function object(
  over: Partial<InteriorObjectDef> & Pick<InteriorObjectDef, 'id' | 'kind'>,
): InteriorObjectDef {
  return {
    room: 'living',
    x: 6,
    z: 8.9,
    width: 0.5,
    depth: 0.06,
    height: 0.4,
    rotation: 0,
    solid: false,
    ...over,
  };
}

describe('hiddenOnCutWalls', () => {
  it('drops a picture hung on a wall that was cut away', () => {
    const picture = object({ id: 'picture-south', kind: 'picture', elevation: 1.3 });
    expect(hiddenOnCutWalls([picture], [SOUTH])).toEqual(new Set(['picture-south']));
  });

  it('keeps the same picture when its wall is not cut', () => {
    const picture = object({ id: 'picture-south', kind: 'picture', elevation: 1.3 });
    expect(hiddenOnCutWalls([picture], [])).toEqual(new Set());
  });

  it('keeps a picture on another wall entirely', () => {
    const picture = object({ id: 'picture-north', kind: 'picture', z: 0.1, elevation: 1.3 });
    expect(hiddenOnCutWalls([picture], [SOUTH]).size).toBe(0);
  });

  it('keeps the sofa standing against the cut wall', () => {
    const sofa = object({
      id: 'sofa',
      kind: 'sofa',
      width: 2,
      depth: 0.9,
      height: 0.8,
      solid: true,
    });
    expect(hiddenOnCutWalls([sofa], [SOUTH]).size).toBe(0);
  });

  it('takes what was standing on a dropped shelf with it', () => {
    const shelf = object({
      id: 'shelf-south',
      kind: 'shelf',
      width: 1.2,
      depth: 0.3,
      height: 0.05,
      elevation: 1.68,
    });
    const mug = object({
      id: 'mug-shelf',
      kind: 'mug',
      x: 6.2,
      z: 8.9,
      width: 0.1,
      depth: 0.1,
      height: 0.1,
      elevation: 1.73,
    });
    const floorMug = object({
      id: 'mug-table',
      kind: 'mug',
      x: 3,
      z: 3,
      width: 0.1,
      depth: 0.1,
      height: 0.1,
      elevation: 0.75,
    });
    const hidden = hiddenOnCutWalls([shelf, mug, floorMug], [SOUTH]);
    expect(hidden).toEqual(new Set(['shelf-south', 'mug-shelf']));
  });

  it('leaves the flat alone when nothing is cut', () => {
    expect(hiddenOnCutWalls(FLAT_3B.objects, []).size).toBe(0);
  });

  it('drops only wall fixtures of the flat when its south wall is cut', () => {
    const hidden = hiddenOnCutWalls(FLAT_3B.objects, [SOUTH]);
    const kinds = FLAT_3B.objects.filter((o) => hidden.has(o.id)).map((o) => o.kind);
    for (const kind of kinds) {
      expect(WALL_MOUNTED.has(kind) || kind === 'mug' || kind === 'books' || kind === 'plant').toBe(
        true,
      );
    }
  });
});
