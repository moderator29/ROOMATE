/**
 * Dev only: the nine of them stood in a row in the flat's living room, under
 * one camera, for judging what each is drawn like.
 *
 * `?cast[&stretched][&walk=<id>]`: `stretched` puts back the scale each was drawn at
 * until 22 December, height one way and girth the other, for the comparison.
 * `walk` has one of them alone and close, walking on the spot.
 * The clock is the page's (`window.roomateStep`).
 */

import { Suspense, useEffect, useMemo, useRef } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import {
  FLAT_3B,
  MOVEMENT,
  getCharacter,
  type ApartmentDef,
  type CharacterId,
} from '@roomate/content';
import { Apartment } from '../scene/Apartment.tsx';
import { CharacterRig, type Motion } from '../scene/CharacterRig.tsx';
import { StudioLights } from '../scene/studio/StudioLights.tsx';
import { Stepper } from './Stepper.tsx';

const NINE: readonly CharacterId[] = [
  'boss',
  'billpayer',
  'freeloader',
  'bosslady',
  'landlord',
  'cryptodegen',
  'nightowl',
  'gymbro',
  'rider',
];
/** Where the row stands, metres: along the living room, its middle and how far apart. */
const ROW = { x: 5.25, z: 1.35, apartM: 0.68 } as const;

/** The living room with its floor cleared, so all nine are seen to the feet. */
const CLEARED: ApartmentDef = {
  ...FLAT_3B,
  objects: FLAT_3B.objects.filter(
    ({ x, z, elevation = 0, kind }) =>
      kind === 'door' || kind === 'window' || x > 8 || z > 5 || elevation > 1.2,
  ),
};

function Framing({ close }: { readonly close: boolean }): null {
  const camera = useThree((state) => state.camera);
  useEffect(() => {
    camera.position.set(ROW.x, 1.05, close ? 3 : 4.85);
    camera.lookAt(ROW.x, close ? 0.75 : 0.68, ROW.z);
  }, [camera, close]);
  return null;
}

function Stood({
  who,
  x,
  stretched,
  walking = false,
}: {
  readonly who: CharacterId;
  readonly x: number;
  readonly stretched: boolean;
  readonly walking?: boolean;
}): React.JSX.Element {
  const motion = useRef<Motion>({
    x: 0,
    z: 0,
    facing: 0,
    speed: walking ? MOVEMENT.walkSpeed : 0,
    action: null,
  });
  const { height, girth } = getCharacter(who).build;
  return (
    <group position={[x, 0, ROW.z]} scale={stretched ? [girth, height, girth] : 1}>
      <CharacterRig characterId={who} motion={motion} />
    </group>
  );
}

export function CastSheet({ query }: { readonly query: URLSearchParams }): React.JSX.Element {
  const focus = useRef<[number, number, number]>([ROW.x, 0, ROW.z]);
  const stretched = useMemo(() => query.has('stretched'), [query]);
  const walker = NINE.find((who) => who === query.get('walk'));
  const row = walker === undefined ? NINE : [walker];
  return (
    <div style={{ position: 'fixed', inset: 0, background: '#cfc7ba' }}>
      <Canvas camera={{ fov: 58, near: 0.1, far: 60 }} shadows="percentage" frameloop="never">
        <color attach="background" args={['#cfc7ba']} />
        <StudioLights />
        <Framing close={walker !== undefined} />
        <Stepper />
        <Suspense fallback={null}>
          <Apartment apartment={CLEARED} focusRef={focus} />
          {row.map((who, i) => (
            <Stood
              key={who}
              who={who}
              x={ROW.x + (i - (row.length - 1) / 2) * ROW.apartM}
              stretched={stretched}
              walking={who === walker}
            />
          ))}
        </Suspense>
      </Canvas>
    </div>
  );
}
