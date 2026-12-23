/**
 * The bare walls beside the fronts on the plaza's west side, dressed: a
 * stone foot, a ledge a storey up, windows with sills, and a painted sign of
 * the quarter's own brands. Data here, drawn a kind at a time.
 */

import { useMemo } from 'react';
import { brandById, type Brand } from '@roomate/content';
import { SignFace } from './SignFace.tsx';

/** A stretch of wall in its own frame: x along it from its middle, front towards +z. */
interface Stretch {
  readonly id: string;
  readonly x: number;
  readonly z: number;
  readonly turn: number;
  readonly width: number;
  /** Windows by their middle along it. */
  readonly windows: readonly number[];
  /** The brand painted on it, where, and how wide. */
  readonly painted?: { readonly brand: string; readonly at: number; readonly width: number };
}

const STRETCHES: readonly Stretch[] = [
  {
    id: 'north',
    x: 3.95,
    z: 0.16,
    turn: 0,
    width: 7.6,
    windows: [-2.6, 2.6],
    painted: { brand: 'grindshift', at: 0, width: 2.9 },
  },
  {
    id: 'west-north',
    x: 0.16,
    z: 5,
    turn: Math.PI / 2,
    width: 9.6,
    windows: [-3.6, 3.6],
    painted: { brand: 'well-kept', at: 0, width: 4.6 },
  },
  { id: 'west-south', x: 0.16, z: 30.5, turn: Math.PI / 2, width: 2.8, windows: [0] },
];

const FRAME = '#4b4f50';
const STONE = '#a79d8e';
const HIGH = 4.55;

export function PlazaWalls({
  brands,
  night,
}: {
  readonly brands: readonly Brand[];
  readonly night: boolean;
}): React.JSX.Element {
  const painted = useMemo(
    () => STRETCHES.map((s) => (s.painted === undefined ? undefined : brandById(s.painted.brand))),
    [],
  );
  return (
    <>
      {STRETCHES.map((s, n) => {
        const brand = painted[n];
        return (
          <group key={s.id} position={[s.x, 0, s.z]} rotation={[0, s.turn, 0]}>
            <mesh position={[0, HIGH / 2, -0.02]} receiveShadow>
              <boxGeometry args={[s.width, HIGH, 0.08]} />
              <meshStandardMaterial color="#b59a80" roughness={0.9} />
            </mesh>
            <mesh position={[0, 0.3, 0.04]} receiveShadow>
              <boxGeometry args={[s.width, 0.6, 0.12]} />
              <meshStandardMaterial color={STONE} roughness={0.85} />
            </mesh>
            {[3.25, HIGH].map((y) => (
              <mesh key={y} position={[0, y, 0.09]} castShadow>
                <boxGeometry args={[s.width, 0.14, 0.26]} />
                <meshStandardMaterial color={STONE} roughness={0.85} />
              </mesh>
            ))}
            {s.windows.map((x) => (
              <group key={x} position={[x, 1.95, 0.03]}>
                <mesh>
                  <boxGeometry args={[1.5, 1.8, 0.08]} />
                  <meshStandardMaterial color={FRAME} roughness={0.5} />
                </mesh>
                {[-0.36, 0.36].map((side) => (
                  <mesh key={side} position={[side, 0, 0.045]}>
                    <planeGeometry args={[0.62, 1.62]} />
                    {night ? (
                      <meshBasicMaterial color="#e2ae6c" />
                    ) : (
                      <meshStandardMaterial color="#40535c" roughness={0.1} metalness={0.3} />
                    )}
                  </mesh>
                ))}
                <mesh position={[0, -0.97, 0.1]} castShadow>
                  <boxGeometry args={[1.7, 0.1, 0.24]} />
                  <meshStandardMaterial color={STONE} roughness={0.85} />
                </mesh>
              </group>
            ))}
            {brand === undefined || s.painted === undefined ? null : (
              <>
                <mesh position={[s.painted.at, 1.95, 0.03]}>
                  <boxGeometry args={[s.painted.width + 0.2, s.painted.width / 4 + 0.7, 0.05]} />
                  <meshStandardMaterial color={brand.palette.secondary} roughness={0.9} />
                </mesh>
                <SignFace
                  brand={brand}
                  brands={brands}
                  night={night}
                  width={s.painted.width}
                  position={[s.painted.at, 1.95, 0.062]}
                />
              </>
            )}
          </group>
        );
      })}
    </>
  );
}
