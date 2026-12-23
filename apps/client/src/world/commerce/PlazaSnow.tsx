/** The plaza under snow (`plazaSnow.ts`): two draws, the snow in the Row's own skin and the prints across it. */

import { useEffect, useMemo } from 'react';
import { Color, DoubleSide, MeshStandardMaterial } from 'three';
import { KERB_SNOW, PLAZA_SNOW } from '@roomate/content';
import { PawPrints } from '../winter/PawPrints.tsx';
import { trail } from '../winter/pawPrints.ts';
import { addSnowGrain } from '../winter/snowGrain.ts';
import { plazaSnow } from './plazaSnow.ts';

/** Over the sheet at its highest. */
const PRINT_Y = PLAZA_SNOW.lie + PLAZA_SNOW.roll + 0.003;

const PRINTS = PLAZA_SNOW.trails.flatMap((corners, i) => trail(corners, i + 11));

export function PlazaSnow(): React.JSX.Element {
  const { snow, skin } = useMemo(() => {
    const made = new MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.9,
      side: DoubleSide,
      emissive: new Color(KERB_SNOW.glow),
    });
    /* Already snow, as the Row's banks are: the lying-snow cover leaves it be. */
    made.userData.roomateSnow = true;
    made.onBeforeCompile = addSnowGrain;
    made.customProgramCacheKey = () => 'roomate-snow-grain';
    return {
      snow: plazaSnow(),
      skin: made,
    };
  }, []);
  useEffect(
    () => () => {
      snow.dispose();
      skin.dispose();
    },
    [snow, skin],
  );
  return (
    <>
      <mesh geometry={snow} material={skin} receiveShadow userData-roomateNoSnow />
      <PawPrints prints={PRINTS} y={PRINT_Y} />
    </>
  );
}
