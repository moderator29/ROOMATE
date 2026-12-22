/**
 * A showroom's own parts: the brand wall, the bays and what stands on them.
 *
 * The bays are Cloud D Lane 30's to fill (`commerce/dealerships.ts`). Until
 * their models land, each bay carries the game's own fleet model of the
 * first kind it names, in the brand's colours, so the floor is a showroom
 * and never a row of empty plinths. A turntable turns slowly; a spot pool
 * lights every bay.
 */

import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { plinthSize, type Brand, type Showroom } from '@roomate/content';
import { VehicleFleetMesh, useFleetHandle } from '../vehicle/VehicleFleet.tsx';
import { markTexture } from './brandTextures.ts';
import { finishOf, yaw } from './finish.ts';
import { SignFace } from './SignFace.tsx';

/** Degrees a turntable turns each second: slow enough to read the car. */
const TURN_DEG_PER_S = 9;

export interface ShowroomPartsProps {
  readonly showroom: Showroom;
  readonly brand: Brand;
  readonly night: boolean;
}

export function ShowroomParts({ showroom, brand, night }: ShowroomPartsProps): React.JSX.Element {
  const brands = useMemo(() => [brand], [brand]);
  const mark = useMemo(() => markTexture(brand, 512), [brand]);
  const frame = finishOf(brand);
  const fleet = useFleetHandle();
  const turn = useRef(0);
  const { x: wallX, y: wallY, size } = showroom.wallMark;
  /* The body colour each bay's stand-in wears: the brand's own, never a random one. */
  const colours = [
    brand.palette.primary,
    brand.palette.secondary,
    brand.palette.accent,
    brand.palette.paper,
  ];

  const write = (degrees: number): void => {
    fleet.current?.write(
      showroom.bays.map((bay, i) => ({
        x: bay.x,
        z: bay.z,
        facing: yaw(bay.facing + (bay.turntable ? degrees : 0)),
        kindId: bay.kinds[0] ?? 'compact',
        colour: colours[i % colours.length] ?? brand.palette.primary,
        spin: 0,
        steer: 0,
      })),
      0,
      showroom.bays.length,
    );
  };

  useEffect(() => {
    write(0);
  });

  useFrame((_, delta) => {
    turn.current = (turn.current + delta * TURN_DEG_PER_S) % 360;
    write(turn.current);
  });

  return (
    <group>
      {/* The brand wall: a panel in the finish, the mark, the name, lit by night. */}
      <mesh position={[wallX, 1.7, 0.3]}>
        <boxGeometry args={[size * 5.2, 3.0, 0.12]} />
        <meshStandardMaterial
          color={frame.colour}
          roughness={frame.roughness}
          metalness={frame.metalness}
        />
      </mesh>
      <mesh position={[wallX - size * 1.6, wallY, 0.37]}>
        <planeGeometry args={[size, size]} />
        {night ? (
          <meshBasicMaterial map={mark} toneMapped={false} />
        ) : (
          <meshStandardMaterial map={mark} roughness={0.5} />
        )}
      </mesh>
      <SignFace
        brand={brand}
        brands={brands}
        night={night}
        width={size * 3.2}
        position={[wallX + size * 0.55, wallY, 0.37]}
      />
      {/* The bays: a plinth each, a turntable ring where it turns, a spot pool on it. */}
      {showroom.bays.map((bay) => {
        const side = plinthSize(bay.size);
        return (
          <group key={bay.id} position={[bay.x, 0, bay.z]}>
            <mesh position={[0, 0.06, 0]}>
              <cylinderGeometry args={[side / 2, side / 2 + 0.05, 0.12, 40]} />
              <meshStandardMaterial color="#e9ecef" roughness={0.25} metalness={0.1} />
            </mesh>
            {bay.turntable ? (
              <mesh position={[0, 0.125, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                <ringGeometry args={[side / 2 - 0.12, side / 2 - 0.05, 48]} />
                <meshBasicMaterial color={brand.palette.accent} toneMapped={false} />
              </mesh>
            ) : null}
            <mesh position={[0, 0.13, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <circleGeometry args={[side / 2 - 0.2, 40]} />
              <meshBasicMaterial
                color="#fff6e0"
                transparent
                opacity={night ? 0.28 : 0.16}
                toneMapped={false}
                depthWrite={false}
              />
            </mesh>
          </group>
        );
      })}
      <group position={[0, 0.12, 0]}>
        <VehicleFleetMesh
          capacity={showroom.bays.length}
          handle={fleet}
          prepare={showroom.bays.flatMap((bay) => bay.kinds.slice(0, 1))}
          sky={night ? 'night' : 'day'}
        />
      </group>
    </group>
  );
}
