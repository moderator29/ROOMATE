/**
 * A maker's badge: its mark, cut from the polygons in `makers.ts` as a thin
 * solid, centred on the origin, facing +Z with +Y up, `sizeM` across.
 * Which surface it takes (chrome, dark chrome, or a lit insert) is the
 * maker's `badge` finish, read by `badgeSlot`.
 */

import { type BufferGeometry, ExtrudeGeometry, Path, Shape, ShapeGeometry, Vector2 } from 'three';
import type { BadgeFinish, VehicleMaker } from '@roomate/content';
import type { Slot } from '../materials.ts';

export function badgeGeometry(maker: VehicleMaker, sizeM: number, solid: boolean): BufferGeometry {
  const at = ([u, v]: readonly [number, number]): Vector2 =>
    new Vector2((u - 0.5) * sizeM, (v - 0.5) * sizeM);
  const shapes = maker.mark.map((m) => {
    const shape = new Shape(m.outer.map(at));
    for (const hole of m.holes ?? []) shape.holes.push(new Path(hole.map(at)));
    return shape;
  });
  return solid
    ? new ExtrudeGeometry(shapes, { depth: Math.max(0.002, sizeM * 0.05), bevelEnabled: false })
    : new ShapeGeometry(shapes);
}

const FINISH_SLOT: Readonly<Record<BadgeFinish, Slot>> = {
  chrome: 'chrome',
  dark: 'pillar',
  lit: 'badgeLit',
};

export function badgeSlot(finish: BadgeFinish): Slot {
  return FINISH_SLOT[finish];
}
