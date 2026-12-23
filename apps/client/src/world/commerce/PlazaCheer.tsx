/**
 * What the plaza is dressed in for the season: strings of warm bulbs from
 * the kiosk's mast out to the trees, and the raccoon somebody made of snow.
 */

import { useEffect, useMemo } from 'react';
import { DoubleSide } from 'three';
import {
  GLASSWHARF_PLAZA,
  KERB_SNOW,
  PLAZA_FESTOONS,
  PLAZA_KIOSK,
  PLAZA_MAST,
  SNOW_RACCOON,
  SNOW_RACCOON_SIGN,
} from '@roomate/content';
import { stillCaster } from '../../render/stillCasters.ts';
import { boardsGeometry, boardsTexture } from '../rooms/boards.ts';
import { Festoons } from '../city/Festoons.tsx';
import { snowRaccoon } from './snowRaccoon.ts';

/** He stands where the plaza's data has him, and nowhere once it has thawed. */
const HERE = GLASSWHARF_PLAZA.objects.some(({ id }) => id === 'gw-snow-raccoon');

function SnowRaccoon(): React.JSX.Element {
  const built = useMemo(() => {
    const words = [SNOW_RACCOON_SIGN];
    return {
      ...snowRaccoon(),
      sign: boardsGeometry(words, SNOW_RACCOON_SIGN.y),
      words: boardsTexture(words, SNOW_RACCOON_SIGN.ground),
    };
  }, []);
  useEffect(
    () => () => {
      built.sign.dispose();
      built.words.dispose();
      built.snow.dispose();
      built.worn.dispose();
    },
    [built],
  );
  return (
    <>
      <mesh geometry={built.sign} userData-roomateNoSnow>
        <meshStandardMaterial map={built.words} roughness={0.85} />
      </mesh>
      <group
        position={[SNOW_RACCOON.x, 0, SNOW_RACCOON.z]}
        rotation={[0, (SNOW_RACCOON.facing * Math.PI) / 180, 0]}
      >
        <mesh
          ref={stillCaster}
          geometry={built.snow}
          castShadow
          receiveShadow
          userData-roomateNoSnow
        >
          <meshStandardMaterial vertexColors roughness={0.9} emissive={KERB_SNOW.glow} />
        </mesh>
        <mesh
          ref={stillCaster}
          geometry={built.worn}
          castShadow
          receiveShadow
          userData-roomateNoSnow
        >
          <meshStandardMaterial vertexColors roughness={0.45} side={DoubleSide} />
        </mesh>
      </group>
    </>
  );
}

export function PlazaCheer({ night }: { readonly night: boolean }): React.JSX.Element {
  const foot = PLAZA_KIOSK.height + 0.08;
  return (
    <>
      <mesh position={[PLAZA_MAST.x, (PLAZA_MAST.high + foot) / 2, PLAZA_MAST.z]}>
        <cylinderGeometry args={[0.03, 0.045, PLAZA_MAST.high - foot, 8]} />
        <meshStandardMaterial color="#3a3f42" metalness={0.5} roughness={0.4} />
      </mesh>
      <Festoons night={night ? 1 : 0} runs={PLAZA_FESTOONS} />
      {HERE ? <SnowRaccoon /> : null}
    </>
  );
}
