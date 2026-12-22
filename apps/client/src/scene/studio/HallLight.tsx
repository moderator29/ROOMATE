/**
 * The hall's lights on him, and the lamp that throws the one shadow.
 *
 * The whole hall goes up and down on one number: the lamp dips as one raccoon
 * goes and comes back as the next lands (`hallCues.ts`), and everything lit
 * by it, him among them, goes with it.
 */

import { useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { Light, Object3D, type Group } from 'three';
import { CHARACTER_LIGHT, STAGE_HOME, type CharacterId } from '@roomate/content';
import { CALM } from './calm.ts';
import { lampAt, type HallCues } from './hallCues.ts';
import { lampLevel } from './moveInMaterial.ts';
import { StudioLights } from './StudioLights.tsx';

const { light, onHim, lightFor, face, alive } = STAGE_HOME;

/** A thing for a spotlight to point at, already in its place. */
function useTarget(at: readonly [number, number, number]): Object3D {
  const [target] = useState(() => {
    const thing = new Object3D();
    thing.position.set(...at);
    thing.updateMatrixWorld();
    return thing;
  });
  return target;
}

export interface HallLightProps {
  readonly characterId: CharacterId;
  readonly cues: HallCues;
}

export function HallLight({ characterId, cues }: HallLightProps): React.JSX.Element {
  const exposure = CHARACTER_LIGHT.grade.exposure[characterId] ?? 1;
  const his = lightFor[characterId] ?? { all: 1, face: 0 };
  const lights = useRef<Group>(null);
  const past = useTarget([0, 0.45, 0.1]);
  const head = useTarget(face.at);
  useFrame((state) => {
    const level = CALM ? 1 : lampAt(state.clock.elapsedTime, cues, alive.dip);
    lampLevel.value = level;
    lights.current?.traverse((child) => {
      if (!(child instanceof Light)) return;
      const known: unknown = child.userData['full'];
      const full = typeof known === 'number' ? known : child.intensity;
      child.userData['full'] = full;
      child.intensity = full * level;
    });
  });
  return (
    /* A new raccoon is lit afresh: each light remembers its full strength. */
    <group ref={lights} key={characterId}>
      <StudioLights rig={onHim} exposure={exposure} front={his.all} />
      <spotLight
        position={face.from}
        target={head}
        color={face.colour}
        intensity={his.face}
        angle={face.angle}
        penumbra={1}
        decay={0}
      />
      <spotLight
        position={light.from}
        target={past}
        color={light.colour}
        intensity={light.onRaccoon}
        angle={light.angle}
        penumbra={0.4}
        decay={0}
        castShadow
        shadow-mapSize={[light.shadowMap, light.shadowMap]}
        shadow-bias={-0.0006}
        shadow-normalBias={0.012}
        shadow-camera-near={0.8}
        shadow-camera-far={11}
      />
    </group>
  );
}
