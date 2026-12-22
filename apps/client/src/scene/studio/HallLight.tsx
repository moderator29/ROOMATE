/**
 * The hall's lights on him, and the lamp that throws the one shadow.
 *
 * Each raccoon takes his own amount of the light (`STAGE_HOME.lightFor`), and
 * two of them may be crossing the hall at once, so the lights ease from one
 * raccoon's amounts to the next's as they change over; nobody is seen to be
 * switched on.
 */

import { useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import {
  MathUtils,
  Object3D,
  type DirectionalLight,
  type HemisphereLight,
  type SpotLight,
} from 'three';
import { CHARACTER_LIGHT, STAGE_HOME, type CharacterId } from '@roomate/content';

const { light, onHim, lightFor, face, arriving } = STAGE_HOME;
const { ambient, key, rim, kicker } = onHim;

/** How quickly the lights follow a change of raccoon, in reciprocal seconds. */
const FOLLOW = 9;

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

/** The strength of each light for one raccoon. */
function amountsFor(id: CharacterId): readonly [number, number, number, number, number] {
  /*
   * A bake that is exposed down gets the two edge lights turned up by as much,
   * so a dark raccoon is cut out of the room as clearly as a pale one.
   */
  const exposure = CHARACTER_LIGHT.grade.exposure[id] ?? 1;
  const his = lightFor[id] ?? { all: 1, face: 0 };
  return [
    ambient.intensity * his.all,
    key.intensity * his.all,
    rim.intensity / exposure,
    kicker.intensity / exposure,
    his.face,
  ];
}

export function HallLight({
  characterId,
}: {
  readonly characterId: CharacterId;
}): React.JSX.Element {
  const sky = useRef<HemisphereLight>(null);
  const front = useRef<DirectionalLight>(null);
  const edge = useRef<DirectionalLight>(null);
  const cool = useRef<DirectionalLight>(null);
  const soft = useRef<SpotLight>(null);
  /* Where they start; after that the loop below moves them. */
  const [first] = useState(() => amountsFor(characterId));
  const past = useTarget([0, 0.45, 0.1]);
  const head = useTarget(face.at);
  const doorway = useTarget(arriving.at);
  useFrame((_, delta) => {
    const want = amountsFor(characterId);
    [sky, front, edge, cool, soft].forEach((one, i) => {
      const it = one.current;
      if (it !== null) it.intensity = MathUtils.damp(it.intensity, want[i] ?? 0, FOLLOW, delta);
    });
  });
  return (
    <>
      <hemisphereLight ref={sky} args={[ambient.sky, ambient.ground, first[0]]} />
      <directionalLight
        ref={front}
        position={key.position}
        color={key.colour}
        args={[undefined, first[1]]}
      />
      <directionalLight
        ref={edge}
        position={rim.position}
        color={rim.colour}
        args={[undefined, first[2]]}
      />
      <directionalLight
        ref={cool}
        position={kicker.position}
        color={kicker.colour}
        args={[undefined, first[3]]}
      />
      <spotLight
        ref={soft}
        args={[undefined, first[4]]}
        position={face.from}
        target={head}
        color={face.colour}
        angle={face.angle}
        penumbra={1}
        decay={0}
      />
      <spotLight
        position={arriving.from}
        target={doorway}
        color={arriving.colour}
        intensity={arriving.strength}
        angle={arriving.angle}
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
    </>
  );
}
