/**
 * Dev only: two raccoons walking at each other down the flat's corridor, for
 * judging how they pass.
 *
 * `?passing=<character>,<character>[&stand]`: `stand` has the second one
 * standing still. The clock is the page's (`window.roomateStep`), so a
 * picture is the same frame every time.
 */

import { Suspense, useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { FLAT_3B, MOVEMENT, type CharacterId } from '@roomate/content';
import { Apartment } from '../scene/Apartment.tsx';
import { CharacterRig, type Motion } from '../scene/CharacterRig.tsx';
import { MakeWay } from '../scene/MakeWay.tsx';
import { StudioLights } from '../scene/studio/StudioLights.tsx';
import { Stepper } from './Stepper.tsx';

/** The middle of the corridor, and how far from where they meet each starts. */
const CORRIDOR_Z = 5.5;
const MEET_X = 7;
const RUN_UP_M = 3;

function Framing(): null {
  const camera = useThree((state) => state.camera);
  useEffect(() => {
    camera.position.set(MEET_X - 3.6, 1.75, CORRIDOR_Z);
    camera.lookAt(MEET_X, 0.6, CORRIDOR_Z);
  }, [camera]);
  return null;
}

function Walker({ who, way, speed }: { who: CharacterId; way: 1 | -1; speed: number }) {
  const motion = useRef<Motion>({
    x: speed === 0 ? MEET_X : MEET_X - way * RUN_UP_M,
    z: CORRIDOR_Z,
    facing: (way * Math.PI) / 2,
    speed,
    action: null,
  });
  useFrame((_, delta) => {
    motion.current.x += way * speed * delta;
  }, -2);
  return <CharacterRig characterId={who} motion={motion} makesWay />;
}

export function PassingSheet({ query }: { readonly query: URLSearchParams }): React.JSX.Element {
  const [first = 'freeloader', second = 'gymbro'] = (query.get('passing') ?? '')
    .split(',')
    .filter((id) => id !== '') as CharacterId[];
  const focus = useRef<[number, number, number]>([MEET_X, 0, CORRIDOR_Z]);
  const stands = useMemo(() => query.has('stand'), [query]);
  return (
    <div style={{ position: 'fixed', inset: 0, background: '#cfc7ba' }}>
      <Canvas camera={{ fov: 50, near: 0.1, far: 60 }} shadows="percentage" frameloop="never">
        <color attach="background" args={['#cfc7ba']} />
        <StudioLights />
        <Framing />
        <Stepper />
        <Suspense fallback={null}>
          <Apartment apartment={FLAT_3B} focusRef={focus} />
          <MakeWay interior={FLAT_3B} />
          <Walker who={first} way={1} speed={MOVEMENT.walkSpeed} />
          <Walker who={second} way={-1} speed={stands ? 0 : MOVEMENT.walkSpeed} />
        </Suspense>
      </Canvas>
    </div>
  );
}
