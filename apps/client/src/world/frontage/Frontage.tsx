/**
 * The film streets' frontage, drawn (`plan.ts` places it): the gallery's
 * café tables, chairs and chalkboards as instanced models, and the pieces
 * built in code (parasols, heaters, crates, planters, lockers, bikes) as one
 * merged mesh with a second for what glows. A dozen draw calls for the lot.
 */

import { Suspense, useEffect, useMemo } from 'react';
import { MeshBasicMaterial, MeshStandardMaterial } from 'three';
import { FRONTAGE, type MallDressingPiece } from '@roomate/content';
import { PieceInstances } from '../mall/MallDressing.tsx';
import { frontageGeometry } from './frontageParts.ts';
import type { FrontagePlan } from './plan.ts';
import { stillCaster } from '../../render/stillCasters.ts';

const TERRACE = 'ph-outdoor-table-chair-set-01';
const BOARD = 'ph-standing-chalkboard-01';

export function Frontage({
  plan,
  winter,
}: {
  readonly plan: FrontagePlan;
  readonly winter: boolean;
}): React.JSX.Element {
  const models = useMemo(
    (): readonly MallDressingPiece[] => [
      {
        asset: TERRACE,
        part: 'outdoor_table_chair_set_01_table',
        level: 1,
        shadow: true,
        places: plan.tables,
      },
      {
        asset: TERRACE,
        part: 'outdoor_table_chair_set_01_chair_01',
        level: 1,
        shadow: true,
        places: plan.chairs,
      },
      { asset: BOARD, part: 'standing_chalkboard_01', level: 1, shadow: true, places: plan.boards },
    ],
    [plan],
  );
  const built = useMemo(
    () => frontageGeometry(plan.built, FRONTAGE.surfaceY, winter),
    [plan, winter],
  );
  const solid = useMemo(
    () => new MeshStandardMaterial({ vertexColors: true, roughness: 0.72, metalness: 0.05 }),
    [],
  );
  const glow = useMemo(() => new MeshBasicMaterial({ vertexColors: true, toneMapped: false }), []);
  useEffect(
    () => () => {
      built.solid?.dispose();
      built.glow?.dispose();
    },
    [built],
  );
  useEffect(
    () => () => {
      solid.dispose();
      glow.dispose();
    },
    [solid, glow],
  );
  return (
    <group>
      {models.map((piece) => (
        <Suspense key={piece.part} fallback={null}>
          <PieceInstances piece={piece} />
        </Suspense>
      ))}
      {built.solid === null ? null : (
        <mesh ref={stillCaster} geometry={built.solid} material={solid} castShadow receiveShadow />
      )}
      {built.glow === null ? null : <mesh geometry={built.glow} material={glow} />}
    </group>
  );
}
