/**
 * The electricity meter by the coat. It is always running, a little, and it
 * runs faster when somebody looks at it.
 */

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import type { Mesh } from 'three';
import { STAGE_HOME } from '@roomate/content';
import { useCalm } from './calm.ts';
import type { HallCues } from './hallCues.ts';
import { setMaterial } from './moveInMaterial.ts';

const { meter, alive } = STAGE_HOME;

export function MoveInMeter({ cues }: { readonly cues: HallCues }): React.JSX.Element {
  const [wide, tall, deep] = meter.size;
  const mark = useRef<Mesh>(null);
  const wheel = useRef({ turn: 0, speed: alive.meter.idle });
  const materials = useMemo(
    () => ({
      case: setMaterial({ colour: meter.case }),
      glass: setMaterial({ colour: meter.glass }),
      wheel: setMaterial({ colour: '#b9bfca' }),
      mark: setMaterial({ colour: meter.mark }),
    }),
    [],
  );
  const calm = useCalm();
  useFrame((_, delta) => {
    const it = mark.current;
    if (it === null || calm) return;
    const now = wheel.current;
    /* It winds up and runs down; it does not jump. */
    const want = cues.metering ? alive.meter.runs : alive.meter.idle;
    now.speed += (want - now.speed) * Math.min(1, delta * 4);
    now.turn = (now.turn + now.speed * Math.min(delta, 0.1)) % 1;
    /* The wheel is seen edge on: its red mark crosses the window, then goes round the back. */
    const angle = now.turn * Math.PI * 2;
    it.position.x = Math.sin(angle) * wide * 0.3;
    it.visible = Math.cos(angle) > 0;
    it.scale.x = Math.max(0.2, Math.cos(angle));
  });
  return (
    <group position={meter.at}>
      <mesh material={materials.case} receiveShadow>
        <boxGeometry args={[wide, tall, deep]} />
      </mesh>
      <mesh position={[0, tall * 0.13, deep / 2 + 0.002]} material={materials.glass}>
        <boxGeometry args={[wide * 0.76, tall * 0.46, 0.004]} />
      </mesh>
      <mesh position={[0, tall * 0.02, deep / 2 + 0.006]} material={materials.wheel}>
        <boxGeometry args={[wide * 0.66, 0.012, 0.004]} />
      </mesh>
      <mesh ref={mark} position={[0, tall * 0.02, deep / 2 + 0.009]} material={materials.mark}>
        <boxGeometry args={[0.02, 0.014, 0.004]} />
      </mesh>
      {[-2, -1, 0, 1, 2].map((digit) => (
        <mesh
          key={digit}
          position={[digit * wide * 0.13, tall * 0.23, deep / 2 + 0.006]}
          material={digit === 2 ? materials.mark : materials.case}
        >
          <boxGeometry args={[wide * 0.1, tall * 0.12, 0.004]} />
        </mesh>
      ))}
    </group>
  );
}
