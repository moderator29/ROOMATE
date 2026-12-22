/**
 * A sock that reads as cloth: a soft leg, a heel where it bends, a rounded
 * toe, stripes all the way down and a hole worn through it, a little squashed
 * and twisted the way a worn sock lies. Large for him, so it can be read as a
 * sock from an upright phone's length away. One shape for the sock on the floor and the sock in the paw, so the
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
/** How much larger than those it is drawn. */
const GROWN = 1.6;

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
const cuff = new CylinderGeometry(R * 1.08, R * 1.04, 0.022, 14, 1, true);
const band = new CylinderGeometry(R * 1.035, R * 1.035, 0.014, 14, 1, true);
/** Down the leg from the cuff, and along the foot from its middle. */
const LEG_BANDS = [-0.054, -0.084, -0.114] as const;
const FOOT_BANDS = [-0.022, 0.008] as const;
/** Worn right through: one dark shape, a little wider than the sock, seen from either side. */
const hole = new SphereGeometry(R, 12, 10);

const cloth = new MeshStandardMaterial({ color: C.sock, roughness: 1, metalness: 0 });
const stripe = new MeshStandardMaterial({ color: C.sockStripe, roughness: 1, metalness: 0 });
const worn = new MeshStandardMaterial({ color: C.sockHole, roughness: 1, metalness: 0 });

/** The sock in its own frame (see the header). */
export function SockShape(): React.JSX.Element {
  return (
    <group scale={GROWN}>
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
      {LEG_BANDS.map((y) => (
        <mesh key={y} geometry={band} material={stripe} position={[0, y, 0]} scale={[1, 1, 0.79]} />
      ))}
      <group
        position={[0, -LEG - R * 0.75, FOOT / 2 + R * 0.4]}
        rotation={[Math.PI / 2 - 0.12, 0, 0]}
        scale={[1, 1, 0.74]}
      >
        <mesh geometry={foot} material={cloth} castShadow />
        {FOOT_BANDS.map((y) => (
          <mesh key={y} geometry={band} material={stripe} position={[0, y, 0]} />
        ))}
        <mesh geometry={hole} material={worn} position={[0, 0.046, 0]} scale={[1.02, 0.52, 0.5]} />
      </group>
    </group>
  );
}

/** Laid on the floor on its side, flattened as cloth lies: cuff at -x, the foot turned to +z. */
export function SockOnFloor(): React.JSX.Element {
  return (
    <group
      rotation={[0, 0, Math.PI / 2]}
      position={[-0.08 * GROWN, R * GROWN * 0.62, 0]}
      scale={[0.62, 1, 1]}
    >
      <SockShape />
    </group>
  );
}
