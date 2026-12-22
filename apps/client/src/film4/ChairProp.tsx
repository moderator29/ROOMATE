/**
 * The chair The World follows (`docs/films/world/shots.md`): the old school
 * chair from the long table in Loft 3B (`loft/chair-school`), in a red that
 * can be found from the air. A film's own prop, on the photographer's stage
 * only: nothing in a shipped bundle reaches it.
 */

import { useEffect, useMemo } from 'react';
import { LOFT_3B } from '@roomate/content';
import { oddChair } from '../scene/props/kinds/loft/corners.ts';
import { materialFor } from '../scene/props/materials.ts';
import { composeMatrix, mergeParts, placeParts } from '../scene/props/shapes.tsx';
import type { StageChair } from '../stills/stillStage.ts';

/** The seat and back as painted for the film; the iron legs keep their own colour. */
const FILM_RED = '#d63a24';
const AS_IN_THE_LOFT = '#b3512f';
const DEG = Math.PI / 180;

export function ChairProp({ chair }: { readonly chair: StageChair }): React.JSX.Element | null {
  const meshes = useMemo(() => {
    const piece = LOFT_3B.objects.find((one) => one.kit === 'loft/chair-school');
    if (piece === undefined) throw new Error('the loft has lost its school chair');
    const parts = oddChair(piece).map((part) =>
      part.colour === AS_IN_THE_LOFT ? { ...part, colour: FILM_RED } : part,
    );
    return mergeParts(placeParts(parts, composeMatrix([0, 0, 0], [0, 0, 0])));
  }, []);
  useEffect(
    () => () => {
      for (const mesh of meshes) mesh.geometry.dispose();
    },
    [meshes],
  );
  return (
    <group
      name="film-chair"
      position={[...chair.at]}
      rotation={[(chair.tilt ?? 0) * DEG, chair.turn * DEG, (chair.roll ?? 0) * DEG, 'YXZ']}
    >
      {meshes.map((mesh) => (
        <mesh
          key={mesh.key}
          geometry={mesh.geometry}
          material={materialFor(mesh.surface, mesh.colour, mesh.opacity)}
          castShadow
          receiveShadow
        />
      ))}
    </group>
  );
}
