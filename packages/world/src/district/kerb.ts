/**
 * The kerb outside your own front door.
 *
 * A vehicle you own stands at the kerb outside Number 14 — that is the
 * answer in `docs/VEHICLE-CONTRACT.md` §8, and the founder's journey depends
 * on it: "see the owned vehicle recorded in the garage, retrieve the
 * vehicle, enter and drive it". Retrieving it is a walk to somewhere, so the
 * somewhere has to be a real spot on a real street rather than a line on a
 * receipt.
 *
 * Nothing here is typed in. The building knows where its own door is, the
 * district knows how wide its pavement is, and the row is laid out along the
 * same gutter line the generator parks its own dressing cars on, so an owned
 * vehicle stands in the street rather than beside it. Pure and ordered: the
 * same garage gives the same row on every device, in the same order, so a
 * reload does not shuffle the cars outside the door.
 */

import { OWNED_KERB } from '@roomate/content';
import { facingRadians } from './kit.js';
import type { DistrictLayout } from './types.js';

/** One place at the kerb: where a vehicle stands and which way it points. */
export interface KerbSpot {
  readonly x: number;
  readonly z: number;
  /** Radians about Y, along the kerb — a car parks along a pavement. */
  readonly facing: number;
}

/**
 * Up to `count` places at the kerb outside a named building, nearest the
 * door first.
 *
 * Empty when the district has no such building, which is what a layout
 * generated from a different district would give: a caller draws nothing
 * rather than putting a car at the origin.
 */
export function kerbSpots(
  layout: DistrictLayout,
  landmarkId: string,
  count: number,
): readonly KerbSpot[] {
  if (count <= 0) return [];
  const building = layout.buildings.find((candidate) => candidate.landmarkId === landmarkId);
  if (building === undefined) return [];
  const lot = layout.lots.find((candidate) => candidate.id === building.lotId);
  const block = layout.blocks.find((candidate) => candidate.id === lot?.blockId);
  if (block === undefined) return [];

  /*
   * `entrance.facing` is the way somebody at the door looks: back at the
   * building. The street is the other way, so everything is measured along
   * the opposite vector — the same convention the shopfront counters use.
   */
  const inward = facingRadians(building.entrance.facing);
  const out = { x: -Math.sin(inward), z: -Math.cos(inward) };
  const along = { x: -out.z, z: out.x };
  const past = layout.def.grid.pavement + OWNED_KERB.pastKerbM;

  /* The gutter line on this side of the block, and the door's place along it. */
  const line =
    Math.abs(out.x) > Math.abs(out.z)
      ? {
          x: out.x > 0 ? block.x + block.width + past : block.x - past,
          z: building.entrance.z,
        }
      : {
          x: building.entrance.x,
          z: out.z > 0 ? block.z + block.depth + past : block.z - past,
        };

  const across = layout.def.grid.streetWidth - 2 * past;
  const { firstAlongM, secondAlongM, farAlongM } = OWNED_KERB;

  const spots: KerbSpot[] = [];
  for (const [i, metres] of [firstAlongM, secondAlongM, farAlongM].slice(0, count).entries()) {
    /* The third is across the road, facing as that side runs. */
    const far = i > 1;
    const over = far ? across : 0;
    spots.push({
      x: line.x + along.x * metres + out.x * over,
      z: line.z + along.z * metres + out.z * over,
      /* Along the kerb, nose the way the row runs. */
      facing: far ? Math.atan2(-along.x, -along.z) : Math.atan2(along.x, along.z),
    });
  }
  return spots;
}
