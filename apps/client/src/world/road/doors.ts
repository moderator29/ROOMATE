/**
 * The doors a district's furniture line keeps clear: every building's
 * entrance, and the Deep End's steps and rope line, which are wider than a
 * door. One list, so the lamps the street draws and the lamps the banners
 * hang from are the same lamps.
 */

import { DEEP_END_FRONT, DEEP_END_LOT } from '@roomate/content';
import type { DistrictLayout } from '@roomate/world';
import type { P2 } from './geometry2d.ts';

export function districtDoors(layout: DistrictLayout): readonly P2[] {
  return layout.buildings.flatMap((b) => {
    const door = { x: b.entrance.x, z: b.entrance.z };
    if (b.id !== DEEP_END_LOT) return [door];
    /*
     * The Deep End's steps are wider than a door and its rope runs along
     * the kerb line: clear the kerb from the canopy's far side to the
     * rope's end, a door's width at a time (each clears 1.5 m either way).
     */
    const f = (b.facing * Math.PI) / 2;
    const along = { x: Math.cos(f), z: -Math.sin(f) };
    const r = DEEP_END_FRONT.rope;
    const out = [];
    for (
      let k = -DEEP_END_FRONT.canopy.widthM / 2;
      k <= r.fromM + (r.posts - 1) * r.pitchM + 1;
      k += 2.5
    )
      out.push({ x: door.x + along.x * k, z: door.z + along.z * k });
    return out;
  });
}
