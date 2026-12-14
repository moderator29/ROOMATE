/**
 * What stands on the horizon: our own island and a few boats.
 *
 * The founder's frames have a real island with a lighthouse on it; that
 * silhouette is a landmark and is never copied. Ours is a long twin-humped
 * headland with a sheer cliff at one end and a low wooded saddle, no tower.
 * Both are drawn in the haze's colour, a little darker than the horizon,
 * so they read as distance and never as a cut-out.
 */

import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import {
  BufferGeometry,
  Color,
  DoubleSide,
  Float32BufferAttribute,
  MeshBasicMaterial,
  Vector2,
  type Group,
} from 'three';
import { SEA_HORIZON } from '@roomate/content';
import { seaSkyAt } from './seaSkyState.ts';
import type { Shore } from './shoreGlsl.ts';

const DEG = Math.PI / 180;

/** The island's profile: height (0 to 1) along its length (0 to 1). Our own shape. */
export function islandProfile(t: number): number {
  const cliff = t < 0.08 ? Math.pow(t / 0.08, 0.35) : 1; // a sheer west face
  const humpA = Math.exp(-(((t - 0.22) / 0.13) ** 2));
  const humpB = 0.72 * Math.exp(-(((t - 0.62) / 0.16) ** 2));
  const saddle = 0.34 * Math.exp(-(((t - 0.42) / 0.12) ** 2));
  const tail = 0.18 * Math.exp(-(((t - 0.86) / 0.1) ** 2));
  const trees = 0.025 * Math.sin(t * 220) * Math.sin(t * 57);
  const shape = Math.max(humpA, humpB, saddle, tail) + trees;
  const ends = t > 0.97 ? (1 - t) / 0.03 : 1;
  return Math.max(0, shape * cliff * ends);
}

function islandGeometry(length: number, height: number): BufferGeometry {
  const steps = 120;
  const positions: number[] = [];
  const index: number[] = [];
  for (let i = 0; i <= steps; i += 1) {
    const t = i / steps;
    const x = (t - 0.5) * length;
    positions.push(x, -2, 0, x, islandProfile(t) * height, 0);
    if (i < steps) {
      const a = i * 2;
      index.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.setIndex(index);
  return geometry;
}

/** A small boat: a hull, and a sail if it has one. Metres, at its own scale. */
function boatGeometry(sail: boolean): BufferGeometry {
  const p = [-4, 0, 0, 4, 0, 0, 3, 1.2, 0, -3.4, 1.2, 0];
  const i = [0, 1, 2, 0, 2, 3];
  if (sail) {
    p.push(-0.2, 1.2, 0, 2.4, 1.2, 0, -0.1, 9, 0);
    i.push(4, 5, 6);
  } else {
    p.push(-1.5, 1.2, 0, 1.5, 1.2, 0, 1.5, 3, 0, -1.5, 3, 0);
    i.push(4, 5, 6, 4, 6, 7);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(p, 3));
  geometry.setIndex(i);
  return geometry;
}

export interface HorizonProps {
  readonly hours: number;
  readonly shore: Shore;
  readonly level?: number;
}

export function Horizon({ hours, shore, level = 0 }: HorizonProps): React.JSX.Element {
  const island = useMemo(
    () => islandGeometry(SEA_HORIZON.islandLength, SEA_HORIZON.islandHeight),
    [],
  );
  const boats = useMemo(() => SEA_HORIZON.boats.map((b) => boatGeometry(b.sail)), []);
  const islandMaterial = useMemo(
    () => new MeshBasicMaterial({ side: DoubleSide, fog: false }),
    [],
  );
  const hullMaterial = useMemo(() => new MeshBasicMaterial({ side: DoubleSide, fog: false }), []);
  const sailMaterial = useMemo(() => new MeshBasicMaterial({ side: DoubleSide, fog: false }), []);
  const fleet = useRef<Group>(null);

  useEffect(() => {
    const sky = seaSkyAt(hours);
    const rock = new Color(SEA_HORIZON.islandRock).multiplyScalar(0.4 + sky.fill * 0.6);
    islandMaterial.color.copy(rock.lerp(sky.horizon, SEA_HORIZON.islandHaze * sky.haze));
    hullMaterial.color.copy(new Color('#2a2c30').lerp(sky.horizon, 0.45));
    // A sail catches the low sun; at night it is only a pale shape.
    sailMaterial.color.copy(
      new Color('#f4efe4').multiplyScalar(0.35 + sky.fill * 0.7).lerp(sky.horizon, 0.3),
    );
  }, [hours, islandMaterial, hullMaterial, sailMaterial]);

  useEffect(
    () => () => {
      island.dispose();
      boats.forEach((b) => b.dispose());
      islandMaterial.dispose();
      hullMaterial.dispose();
      sailMaterial.dispose();
    },
    [island, boats, islandMaterial, hullMaterial, sailMaterial],
  );

  useFrame(({ clock }) => {
    fleet.current?.children.forEach((boat, i) => {
      boat.rotation.z = Math.sin(clock.elapsedTime * 0.6 + i * 2) * 0.03;
      boat.position.y = level + Math.sin(clock.elapsedTime * 0.8 + i) * 0.15;
    });
  });

  const sea = new Vector2(shore.seaward[0], shore.seaward[1]).normalize();
  const place = (distance: number, bearing: number): [number, number, number] => {
    const dir = sea.clone().rotateAround(new Vector2(0, 0), bearing * DEG);
    return [shore.origin[0] + dir.x * distance, level, shore.origin[1] + dir.y * distance];
  };
  const facing = Math.atan2(sea.x, sea.y);
  const islandAt = place(SEA_HORIZON.islandDistance, SEA_HORIZON.islandBearing);

  return (
    <group>
      <mesh
        geometry={island}
        material={islandMaterial}
        position={islandAt}
        rotation={[0, facing, 0]}
        renderOrder={-5}
      />
      <group ref={fleet}>
        {SEA_HORIZON.boats.map((boat, i) => {
          const g = boats[i];
          return g ? (
            <mesh
              key={`${boat.distance}`}
              geometry={g}
              material={boat.sail ? sailMaterial : hullMaterial}
              position={place(boat.distance, boat.bearing)}
              rotation={[0, facing + 0.3 * i, 0]}
            />
          ) : null;
        })}
      </group>
    </group>
  );
}
