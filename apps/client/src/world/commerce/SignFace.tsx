/**
 * One sign face, cut from its place's atlas.
 *
 * By day the face is lit by the scene like any board. After dark a sign that
 * gives light (`signage.light` other than unlit) is drawn self-lit from the
 * night atlas, which already carries its halo, neon or lightbox look, so it
 * reads across a dark hall and the renderer's bloom has something to catch.
 */

import { useEffect, useMemo } from 'react';
import { SIGN_FACE, type Brand } from '@roomate/content';
import { signCell, signSheet } from './brandTextures.ts';
import { signGlows } from './finish.ts';

export interface SignFaceProps {
  readonly brand: Brand;
  /** Every brand signed in this place, so the place shares one atlas. */
  readonly brands: readonly Brand[];
  readonly night: boolean;
  /** Width of the face in metres; the height follows the atlas cell's 4:1. */
  readonly width: number;
  readonly position: readonly [number, number, number];
}

export function SignFace({
  brand,
  brands,
  night,
  width,
  position,
}: SignFaceProps): React.JSX.Element | null {
  const sheet = useMemo(() => signSheet(brands, night ? 'night' : 'day'), [brands, night]);
  const map = useMemo(() => signCell(sheet, brand.id), [sheet, brand.id]);
  useEffect(() => () => map?.dispose(), [map]);
  if (map === null) return null;
  const height = (width * SIGN_FACE.height) / SIGN_FACE.width;
  const lit = night && signGlows(brand);
  return (
    <mesh position={[position[0], position[1], position[2]]}>
      <planeGeometry args={[width, height]} />
      {lit ? (
        <meshBasicMaterial map={map} toneMapped={false} />
      ) : (
        <meshStandardMaterial map={map} roughness={0.6} metalness={0} />
      )}
    </mesh>
  );
}
