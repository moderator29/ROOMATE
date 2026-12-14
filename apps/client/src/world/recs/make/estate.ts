/**
 * Kingswell, for the gate and the clubhouse to be judged in (W-12): Crest
 * Loop's villas behind the gate, the estate road ending in its arrival loop,
 * and the clubhouse beyond it.
 */

import {
  estateDef,
  type EstateDef,
  type EstateGateDef,
  type LightSlot,
  type PoolDef,
} from '@roomate/content';
import { gateAskPoint, type ReviewBlocker, type ReviewCamera, type ReviewDoor } from '@roomate/sim';
import { box, type Part } from '../kit/parts.ts';
import { buildClubhouse, type ClubhouseBuild } from './clubhouse.ts';
import { buildStreet } from './street.ts';

/** The gate across Crest Loop: the estate is beyond +x. */
export const LAB_GATE: EstateGateDef = {
  id: 'kingswell-gate',
  estate: 'kingswell',
  x: -60,
  z: 0.8,
  rotation: 90,
  roadWidth: 6.4,
  gatehouseSide: 1,
  visitorBays: 3,
  portal: { to: 'lab/estate/clubhouse', label: 'Go in', seconds: 2 },
};

export interface EstateBuild {
  readonly gate: EstateGateDef;
  readonly estate: EstateDef;
  readonly parts: Part[];
  readonly lights: LightSlot[];
  readonly pool: PoolDef;
  readonly club: ClubhouseBuild;
  readonly door: ReviewDoor;
  readonly interior: ReviewCamera;
  readonly blockers: ReviewBlocker[];
  readonly ask: { x: number; z: number; facing: number };
}

export function buildEstate(): EstateBuild {
  const estate = estateDef(LAB_GATE.estate);
  if (estate === undefined) throw new Error('Kingswell is not in the estate list.');
  const street = buildStreet('hillcrest');
  const club = buildClubhouse(124, 0.8);
  const parts: Part[] = [
    ...street.parts,
    ...club.parts,
    /* The road carries on from the loop to the clubhouse forecourt. */
    box('asphaltDark', 113, -0.18, 0.8, 16, 0.4, 6, { tag: 'club-drive' }),
  ];
  return {
    gate: LAB_GATE,
    estate,
    parts,
    lights: [...street.lights, ...club.lights],
    pool: club.pool,
    club,
    /* The review frames stand outside, on the town side, and look at the gate. */
    door: { x: LAB_GATE.x - 2.2, z: LAB_GATE.z, outX: -1, outZ: 0 },
    interior: { position: [107, 2.6, -11], aim: [131, 2.4, 6] },
    blockers: [
      ...street.blockers,
      {
        minX: LAB_GATE.x - 0.4,
        maxX: LAB_GATE.x + 0.4,
        minZ: LAB_GATE.z + 3.6,
        maxZ: LAB_GATE.z + 34,
      },
      {
        minX: LAB_GATE.x - 0.4,
        maxX: LAB_GATE.x + 0.4,
        minZ: LAB_GATE.z - 34,
        maxZ: LAB_GATE.z - 3.6,
      },
      {
        minX: LAB_GATE.x - 5,
        maxX: LAB_GATE.x - 0.4,
        minZ: LAB_GATE.z + 3.6,
        maxZ: LAB_GATE.z + 7.8,
      },
    ],
    ask: gateAskPoint(LAB_GATE),
  };
}
