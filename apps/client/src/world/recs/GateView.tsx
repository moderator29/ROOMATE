/**
 * An estate gate drawn whole (W-12): the built parts and the barrier arm,
 * which lifts. `barrier` is 0 down and 1 up: `barrierLift(seconds)` in the
 * sim gives it from the moment the guard lets someone in.
 */

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import type { Group } from 'three';
import type { EstateGateDef } from '@roomate/content';
import { gateParts } from './make/gate.ts';
import { box, drum, type Part } from './kit/parts.ts';
import { PartsView } from './kit/PartsView.tsx';

interface GateViewProps {
  readonly gate: EstateGateDef;
  /** 0 down, 1 up. */
  readonly barrier: number;
  /** 0 by day, 1 after dark. */
  readonly night: number;
}

export function GateView({ gate, barrier, night }: GateViewProps): React.JSX.Element {
  const built = useMemo(() => gateParts(gate), [gate]);
  /* The arm, built along +x from its pivot: white with terracotta bands, a counterweight behind. */
  const arm = useMemo(() => {
    const length = built.pivot.length;
    const parts: Part[] = [
      box('paintWhite', length / 2, 0, 0, length, 0.1, 0.07, { tag: 'barrier-arm' }),
    ];
    for (let at = 0.5; at < length - 0.3; at += 1.1) {
      parts.push(box('fabricTerracotta', at + 0.2, 0, 0, 0.4, 0.104, 0.074));
    }
    parts.push(
      box('metalDark', -0.35, 0, 0, 0.7, 0.2, 0.16),
      drum('glowFire', length - 0.12, -0.03, 0.05, 0.08, 0.06, { tint: '#ff5a3c' }),
    );
    return parts;
  }, [built]);

  const swing = useRef<Group>(null);
  const shown = useRef(barrier);
  useFrame((_, dt) => {
    /* Ease towards where the sim says the arm is, so a step in the number is never a jump on screen. */
    shown.current += (barrier - shown.current) * Math.min(1, dt * 8);
    if (swing.current !== null) swing.current.rotation.z = shown.current * (Math.PI / 2) * 0.94;
  });

  return (
    <group>
      <PartsView parts={built.parts} night={night} />
      <group
        position={[built.pivot.x, built.pivot.y, built.pivot.z]}
        rotation={[0, built.pivot.rotY, 0]}
      >
        <group ref={swing}>
          <PartsView parts={arm} night={night} />
        </group>
      </group>
    </group>
  );
}
