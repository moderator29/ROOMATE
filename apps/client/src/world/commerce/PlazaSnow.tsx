/** The plaza under snow (`plazaSnow.ts`): two draws, the snow in the Row's own skin and the prints across it. */

import { useEffect, useMemo } from 'react';
import { Color, DoubleSide, MeshStandardMaterial } from 'three';
import { KERB_SNOW, PLAZA_SNOW, WINTER } from '@roomate/content';
import { pawPrintGeometry, trail } from '../winter/pawPrints.ts';
import { addSnowGrain } from '../winter/snowGrain.ts';
import { plazaSnow } from './plazaSnow.ts';

/** Over the sheet at its highest. */
const PRINT_Y = PLAZA_SNOW.lie + PLAZA_SNOW.roll + 0.003;

export function PlazaSnow(): React.JSX.Element {
  const { snow, prints, skin } = useMemo(() => {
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
      prints: pawPrintGeometry(
        PLAZA_SNOW.trails.flatMap((corners, i) => trail(corners, i + 11)),
        PRINT_Y,
      ),
      skin: made,
    };
  }, []);
  useEffect(
    () => () => {
      snow.dispose();
      prints.dispose();
      skin.dispose();
    },
    [snow, prints, skin],
  );
  return (
    <>
      <mesh geometry={snow} material={skin} receiveShadow userData-roomateNoSnow />
      <mesh geometry={prints} receiveShadow userData-roomateNoSnow>
        <meshStandardMaterial
          color={WINTER.printColour}
          roughness={1}
          transparent
          opacity={0.62}
          depthWrite={false}
          polygonOffset
          polygonOffsetFactor={-2}
          polygonOffsetUnits={-2}
        />
      </mesh>
    </>
  );
}
