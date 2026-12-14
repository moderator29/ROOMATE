/**
 * A sign on a plane: lit at night (brighter than white, so the bloom finds
 * it), painted by day. A soft additive glow behind it, in its letter colour, throws the
 * sign's own colour on the wall the way halo-lit letters do.
 */

import { useEffect, useMemo } from 'react';
import { AdditiveBlending, Color, DoubleSide, FrontSide, MeshBasicMaterial } from 'three';
import { haloTexture, type SignTexture } from './signs.ts';

interface SignPlaneProps {
  readonly sign: SignTexture;
  /** Width in metres; the height follows the sign's own shape. */
  readonly width: number;
  readonly position: readonly [number, number, number];
  readonly rotationY?: number;
  /** 0 is off (painted, by day), 1 is fully lit. */
  readonly lit: number;
  /** How far above white the lit sign is pushed, for the bloom. */
  readonly glow?: number;
  readonly doubleSided?: boolean;
  readonly halo?: boolean;
  /** The halo's colour: the sign's letter colour. */
  readonly haloColour?: string;
  /** Metres the sign stands proud of its position, along its own facing. */
  readonly offset?: number;
}

export function SignPlane({
  sign,
  width,
  position,
  rotationY = 0,
  lit,
  glow = 2.2,
  doubleSided = false,
  halo = false,
  haloColour = '#ffffff',
  offset = 0,
}: SignPlaneProps): React.JSX.Element {
  const height = width / sign.aspect;
  const face = useMemo(
    () =>
      new MeshBasicMaterial({
        map: sign.texture,
        transparent: true,
        depthWrite: false,
        side: doubleSided ? DoubleSide : FrontSide,
        color: new Color(1, 1, 1).multiplyScalar(lit > 0 ? 1 + (glow - 1) * lit : 0.62),
        toneMapped: lit <= 0,
      }),
    [sign, lit, glow, doubleSided],
  );
  const haloMaterial = useMemo(
    () =>
      new MeshBasicMaterial({
        map: haloTexture(),
        color: new Color(haloColour),
        transparent: true,
        opacity: 0.55 * lit,
        blending: AdditiveBlending,
        depthWrite: false,
        side: doubleSided ? DoubleSide : FrontSide,
        toneMapped: false,
      }),
    [haloColour, lit, doubleSided],
  );
  useEffect(
    () => () => {
      face.dispose();
      haloMaterial.dispose();
    },
    [face, haloMaterial],
  );
  return (
    <group position={[position[0], position[1], position[2]]} rotation={[0, rotationY, 0]}>
      <mesh material={face} position={[0, 0, offset]}>
        <planeGeometry args={[width, height]} />
      </mesh>
      {halo && lit > 0 && (
        <mesh material={haloMaterial} position={[0, 0, offset - 0.04]} scale={[1.35, 2.4, 1]}>
          <planeGeometry args={[width, height]} />
        </mesh>
      )}
    </group>
  );
}
