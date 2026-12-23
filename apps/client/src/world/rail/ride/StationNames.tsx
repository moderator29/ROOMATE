/**
 * The running-in boards along platform 3: the station's name, big enough to
 * read through the window as the train comes in. The same platform is the
 * one he leaves from and, renamed, the one he arrives at, so the name is
 * what tells him where he is.
 */

import { useEffect, useMemo } from 'react';
import { MeshStandardMaterial } from 'three';
import { RIVERSIDE_CENTRAL, TRAIN_RIDE } from '@roomate/content';
import { UNIT_BOX } from '../parts.tsx';
import { nameBoardTexture } from '../signTextures.ts';
import type { StationMaterials } from '../stationMaterials.ts';

const P = RIVERSIDE_CENTRAL.platforms;
/** Along the platform: one just east of his door, seen through it, and the rest spaced out west of his way off. */
const BOARDS_X = [-42, -16, TRAIN_RIDE.places.doorway[0] + 4.4, 42, 60] as const;
/** Back from the edge, behind the line he waits on: a post there stood between him and the lens. */
const EDGE_Z = P.islands[0] + P.width / 2 - 3.2;
const WIDTH = 3.2;
/** How far a board's two posts stand either side of its middle. */
const POST_AT = WIDTH / 2 - 0.1;
/** Where every post stands, in the station's frame. */
export const NAME_POSTS = BOARDS_X.flatMap((x) =>
  [-1, 1].map((side) => ({ x: x + side * POST_AT, z: EDGE_Z })),
);
const HEIGHT = 0.6;
const LIFT = 2.35;

export function StationNames({
  name,
  materials: m,
}: {
  readonly name: string;
  readonly materials: StationMaterials;
}): React.JSX.Element {
  const face = useMemo(() => {
    const map = nameBoardTexture(name, RIVERSIDE_CENTRAL.colours.signBlue);
    return new MeshStandardMaterial({
      map,
      roughness: 0.55,
      color: map === null ? '#1f3f66' : '#ffffff',
    });
  }, [name]);
  useEffect(
    () => () => {
      face.map?.dispose();
      face.dispose();
    },
    [face],
  );
  return (
    <group>
      {BOARDS_X.map((x) => (
        <group key={x} position={[x, 0, EDGE_Z]}>
          {[-1, 1].map((side) => (
            <mesh
              key={side}
              geometry={UNIT_BOX}
              material={m.darkMetal}
              position={[side * POST_AT, (LIFT + HEIGHT / 2) / 2, 0]}
              scale={[0.07, LIFT + HEIGHT / 2, 0.07]}
              castShadow
            />
          ))}
          <mesh
            geometry={UNIT_BOX}
            material={m.darkMetal}
            position={[0, LIFT, 0]}
            scale={[WIDTH + 0.08, HEIGHT + 0.08, 0.06]}
          />
          {/* Facing the train on track 0 (toward +z), and the far side too. */}
          <mesh position={[0, LIFT, 0.035]}>
            <planeGeometry args={[WIDTH, HEIGHT]} />
            <primitive object={face} attach="material" />
          </mesh>
          <mesh position={[0, LIFT, -0.035]} rotation={[0, Math.PI, 0]}>
            <planeGeometry args={[WIDTH, HEIGHT]} />
            <primitive object={face} attach="material" />
          </mesh>
        </group>
      ))}
    </group>
  );
}
