/**
 * The seats and tables somebody wiped the snow off, a finger over the wood
 * the snow lies on: whoever wants to sit finds a dry place, and nobody sits
 * in a drift.
 */

import { useEffect, useMemo } from 'react';
import { CylinderGeometry } from 'three';
import { GLASSWHARF_PLAZA } from '@roomate/content';
import { winterAsked } from '../winter/season.ts';
import { boxAt, mergeTinted, type Tinted } from './tinted.ts';

const WOOD = '#a8693c';
const TOP = '#b9763f';
const OVER_M = 0.014;
/** The slats of a seat, from the back to the front, as shares of its depth. */
const SLATS = [-0.21, 0.03, 0.27];

function wiped(): Tinted[] {
  return GLASSWHARF_PLAZA.objects.flatMap(
    ({ kind, x, z, width, depth, height, rotation, restAt }): Tinted[] => {
      if (kind === 'cafe-table') {
        const top = new CylinderGeometry(width * 0.47, width * 0.47, OVER_M, 20);
        return [[top.translate(x, height + OVER_M / 2, z), TOP]];
      }
      const seat = restAt?.[0]?.surfaceY;
      if (seat === undefined) return [];
      const turn = (rotation * Math.PI) / 180;
      return SLATS.map((share): Tinted => [
        boxAt([width - 0.16, OVER_M, depth * 0.21], [0, seat + OVER_M / 2, depth * share])
          .rotateY(turn)
          .translate(x, 0, z),
        WOOD,
      ]);
    },
  );
}

export function DryPlaces(): React.JSX.Element | null {
  const geometry = useMemo(() => mergeTinted(wiped()), []);
  useEffect(
    () => () => {
      geometry.dispose();
    },
    [geometry],
  );
  return winterAsked() ? (
    <mesh geometry={geometry} receiveShadow userData-roomateNoSnow>
      <meshStandardMaterial vertexColors roughness={0.7} />
    </mesh>
  ) : null;
}
