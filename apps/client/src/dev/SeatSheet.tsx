/**
 * Dev only: a raccoon on every kind of seat, side on and close, for judging
 * hips, knees and feet against the furniture that is really drawn.
 *
 * `?seats=<character>[&clip=<name>][&turn=<degrees>][&from=<n>&cols=<n>]`; `?seats=all&on=<object
 * id>` puts the cast on one seat instead. The clock is the page's
 * (`window.roomateStep`), so a picture is the same frame every time.
 */

import { Suspense, useEffect, useMemo, useRef } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import {
  AUTHORED_CLIPS,
  FACE_RIGS,
  INTERIORS,
  type AuthoredClip,
  type CharacterId,
  type InteriorObjectDef,
} from '@roomate/content';
import { restFrameFor } from '@roomate/sim';
import { CharacterRig, type Motion } from '../scene/CharacterRig.tsx';
import { Scenery } from '../scene/props/Prop.tsx';
import { StudioLights } from '../scene/studio/StudioLights.tsx';
import { Stepper } from './Stepper.tsx';

const SEATS: readonly (readonly [place: string, object: string])[] = [
  ['flat-3b', 'sofa'],
  ['flat-3b', 'chair-1'],
  ['flat-3b', 'stool-balcony'],
  ['f0', 'overnight-armchair-a'],
  ['riverside-international', 'air-gate-row-1'],
  ['glasswharf-plaza', 'gw-bench-1'],
  ['the-mend', 'mend-exam-bed'],
  ['roof', 'overnight-lounger-east-0'],
  ['roof', 'overnight-steps'],
  ['the-mend', 'mend-wheelchair'],
];

const SPACING = 1.9;
const ROW_GAP = 4;
const FOV = 20;

function Seat({
  object,
  characterId,
  clip,
}: {
  readonly object: InteriorObjectDef;
  readonly characterId: CharacterId;
  readonly clip: AuthoredClip | null;
}): React.JSX.Element | null {
  const frame = useMemo(() => restFrameFor(object, 'sit', 0), [object]);
  const motion = useRef<Motion>({
    x: frame?.head.x ?? 0,
    z: frame?.head.z ?? 0,
    facing: frame?.facing ?? 0,
    speed: 0,
    action: 'sit',
    clip,
    rest: frame ?? null,
  });
  if (frame === undefined) return null;
  return (
    <group rotation-y={Math.PI / 2 - frame.facing}>
      <group position={[-frame.head.x, 0, -frame.head.z]}>
        <Scenery objects={[object]} structure={[]} />
        <CharacterRig characterId={characterId} motion={motion} framed />
      </group>
    </group>
  );
}

function Framing({ cols, rows, turn }: Readonly<Record<'cols' | 'rows' | 'turn', number>>): null {
  const camera = useThree((state) => state.camera);
  const size = useThree((state) => state.size);
  useEffect(() => {
    const aspect = size.width / Math.max(1, size.height);
    const wide = (cols * SPACING) / aspect;
    const distance = (Math.max(wide, rows * 1.9) * 0.5) / Math.tan((FOV * Math.PI) / 360);
    camera.position.set(
      Math.sin(turn) * distance,
      0.75 + distance * 0.06,
      Math.cos(turn) * distance,
    );
    camera.lookAt(0, 0.7, 0);
  }, [camera, size, cols, rows, turn]);
  return null;
}

export function SeatSheet({ query }: { readonly query: URLSearchParams }): React.JSX.Element {
  const who = query.get('seats') ?? 'boss';
  const clip = AUTHORED_CLIPS.find((c) => c === query.get('clip')) ?? null;
  const turn = (Number(query.get('turn') ?? '0') * Math.PI) / 180;
  const from = Number(query.get('from') ?? '0');
  const cells = useMemo(() => {
    const find = (place: string, id: string): InteriorObjectDef | undefined =>
      Object.entries(INTERIORS)
        .find(([key]) => key.endsWith(place))?.[1]
        .objects.find((object) => object.id === id);
    const ids = Object.keys(FACE_RIGS) as CharacterId[];
    const seats = SEATS.flatMap(([place, id]) => find(place, id) ?? []);
    if (who === 'all') {
      const on = seats.find((object) => object.id === (query.get('on') ?? 'sofa'));
      return on === undefined ? [] : ids.map((characterId) => ({ characterId, object: on }));
    }
    const characterId = ids.find((id) => id === who) ?? 'boss';
    return seats.map((object) => ({ characterId, object }));
  }, [who, query]);
  const cols = Math.max(1, Number(query.get('cols') ?? '5'));
  const shown = cells.slice(from, from + cols);
  return (
    <div style={{ position: 'fixed', inset: 0, background: '#efe6da' }}>
      <Canvas camera={{ fov: FOV, near: 0.1, far: 80 }} shadows="percentage" frameloop="never">
        <color attach="background" args={['#efe6da']} />
        <StudioLights />
        <Framing cols={cols} rows={1} turn={turn} />
        <Stepper />
        <mesh rotation-x={-Math.PI / 2} position-y={-0.001} receiveShadow>
          <planeGeometry args={[40, 40]} />
          <meshStandardMaterial color="#e4d6c4" roughness={0.9} />
        </mesh>
        {shown.map(({ characterId, object }, i) => (
          <group
            key={`${characterId}-${object.id}`}
            position={[(i - (cols - 1) / 2) * SPACING, 0, Math.floor(i / cols) * ROW_GAP]}
          >
            <Suspense fallback={null}>
              <Seat object={object} characterId={characterId} clip={clip} />
            </Suspense>
          </group>
        ))}
      </Canvas>
    </div>
  );
}
