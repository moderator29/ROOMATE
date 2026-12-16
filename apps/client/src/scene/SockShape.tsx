/**
 * A sock that reads as cloth: a soft leg, a heel where it bends, a rounded
 * toe and a striped cuff, a little squashed and twisted the way a worn sock
 * lies. One shape for the sock on the floor and the sock in the paw, so the
 * thing picked up is the thing that was lying there.
 *
 * Its own frame: the cuff's opening at the origin, the leg running down -y
 * to the heel, the foot from the heel along +z. On the floor it is laid on
 * its side (`SockOnFloor`); in a paw it hangs from the cuff.
 */

import {
  CylinderGeometry,
  LatheGeometry,
  MeshStandardMaterial,
  SphereGeometry,
  Vector2,
} from 'three';
import { TOOL_LOOK } from '@roomate/content';

const C = TOOL_LOOK.colours;
const LEG = 0.12;
const FOOT = 0.09;
const R = 0.026;

/** A soft tube with rounded ends, turned on a lathe: `length` between the ends' centres. */
function softTube(radius: number, length: number): LatheGeometry {
  const half = length / 2;
  const steps = 6;
  const profile: Vector2[] = [];
  for (let i = 0; i <= steps; i += 1) {
    const a = -Math.PI / 2 + (i / steps) * (Math.PI / 2);
    profile.push(new Vector2(Math.cos(a) * radius, -half + Math.sin(a) * radius));
  }
  for (let i = 0; i <= steps; i += 1) {
    const a = (i / steps) * (Math.PI / 2);
    profile.push(new Vector2(Math.cos(a) * radius, half + Math.sin(a) * radius));
  }
  return new LatheGeometry(profile, 12);
}

const leg = softTube(R, LEG);
const foot = softTube(R * 0.95, FOOT);
const heel = new SphereGeometry(R * 1.12, 12, 10);
const cuff = new CylinderGeometry(R * 1.08, R * 1.02, 0.022, 14, 1, true);

const cloth = new MeshStandardMaterial({ color: C.sock, roughness: 1, metalness: 0 });
const stripe = new MeshStandardMaterial({ color: C.sockStripe, roughness: 1, metalness: 0 });

/** The sock in its own frame (see the header). */
export function SockShape(): React.JSX.Element {
  return (
    <group>
      <mesh
        geometry={leg}
        material={cloth}
        position={[0, -LEG / 2 - R * 0.4, 0]}
        scale={[1, 1, 0.78]}
        castShadow
      />
      <mesh
        geometry={cuff}
        material={stripe}
        position={[0, -0.02, 0]}
        scale={[1, 1, 0.8]}
        castShadow
      />
      <mesh
        geometry={heel}
        material={cloth}
        position={[0, -LEG - R * 0.5, 0.004]}
        scale={[1, 0.92, 0.84]}
        castShadow
      />
      <mesh
        geometry={foot}
        material={cloth}
        position={[0, -LEG - R * 0.75, FOOT / 2 + R * 0.4]}
        rotation={[Math.PI / 2 - 0.12, 0, 0]}
        scale={[1, 1, 0.74]}
        castShadow
      />
    </group>
  );
}

/** Laid on the floor on its side, flattened as cloth lies: cuff at -x, the foot turned to +z. */
export function SockOnFloor(): React.JSX.Element {
  return (
    <group rotation={[0, 0, Math.PI / 2]} position={[-0.08, R * 0.62, 0]} scale={[0.62, 1, 1]}>
      <SockShape />
    </group>
  );
}
