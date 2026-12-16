/**
 * A three-point belt done up across a rider (`HERO_CAR.belt`): from the
 * pillar over his shoulder, across his chest to the buckle at his inner
 * hip, and the lap strap from his outer hip over his thighs to the same
 * buckle. Drawn in the car's riders frame, so it rides every bump with him.
 * The outer side is the door side: a right-hand seat is the mirror.
 */

import { useMemo } from 'react';
import { Quaternion, Vector3 } from 'three';
import { HERO_CAR, type HeroSeat } from '@roomate/content';

const B = HERO_CAR.belt;

type Triple = readonly [number, number, number];

/** One flat strap between two points: middle, length and turn. */
function strap(a: Vector3, b: Vector3): { at: Vector3; length: number; turn: Quaternion } {
  const along = b.clone().sub(a);
  const length = along.length();
  return {
    at: a.clone().add(b).multiplyScalar(0.5),
    length,
    turn: new Quaternion().setFromUnitVectors(new Vector3(1, 0, 0), along.normalize()),
  };
}

export function CarBelt({ seat }: { readonly seat: HeroSeat }): React.JSX.Element {
  const straps = useMemo(() => {
    const s = HERO_CAR.seats[seat];
    const f = HERO_CAR.fit;
    const outer = s.door.endsWith('l') ? 1 : -1;
    const hip = new Vector3(s.x * f, s.y * f + HERO_CAR.hipOverCushionM, s.z * f);
    const at = (p: Triple): Vector3 => new Vector3(p[0] * outer, p[1], p[2]).add(hip);
    const runs: readonly (readonly Triple[])[] = [
      [B.shoulder, B.chest, B.buckle],
      [B.lap, B.lapMiddle, B.buckle],
    ];
    return {
      pieces: runs.flatMap((run) => run.slice(1).map((p, i) => strap(at(run[i] ?? p), at(p)))),
      buckle: at(B.buckle),
    };
  }, [seat]);
  return (
    <group>
      {straps.pieces.map((p, i) => (
        <mesh key={i} position={p.at} quaternion={p.turn}>
          <boxGeometry args={[p.length, B.thickM, B.widthM]} />
          <meshStandardMaterial color={B.colour} roughness={0.85} />
        </mesh>
      ))}
      <mesh position={straps.buckle}>
        <boxGeometry args={[0.05, 0.035, 0.07]} />
        <meshStandardMaterial color={B.metal} metalness={0.8} roughness={0.3} />
      </mesh>
    </group>
  );
}
