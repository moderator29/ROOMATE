/**
 * The ground of the title scene: the road down to the sea, the track across
 * it on ballast and sleepers, the yellow crossing deck, the promenade, the
 * seawall and its railing, a short platform with a timber canopy to the
 * right, and an island of our own on the horizon.
 *
 * World axes: x along the shore, -z out to sea. The track runs along x at
 * z = 0; the road runs along z at x = 0.
 */

import { useLayoutEffect, useMemo, useRef } from 'react';
import { Matrix4, RepeatWrapping, type InstancedMesh, type Texture } from 'three';
import { SEAFRONT_COLOURS as C } from '@roomate/content';
import { asphaltTexture, deckTexture, tactileTexture } from './textures.ts';

/** The water's edge, in world z: the foot of the seawall. */
export const SHORE_Z = -7.2;
/** Half the gauge of the track, in metres. */
export const RAIL_HALF_GAUGE = 0.53;
const ROAD_HALF = 3.6;
const TRACK_SPAN = 240;

function repeated(texture: Texture, x: number, y: number): Texture {
  const copy = texture.clone();
  copy.wrapS = RepeatWrapping;
  copy.wrapT = RepeatWrapping;
  copy.repeat.set(x, y);
  copy.needsUpdate = true;
  return copy;
}

interface RowProps {
  readonly count: number;
  readonly step: number;
  readonly from: number;
  readonly y: number;
  readonly z: number;
  readonly size: readonly [number, number, number];
  readonly colour: string;
  readonly skip?: (x: number) => boolean;
}

/** One instanced row of identical boxes along x. */
function Row({ count, step, from, y, z, size, colour, skip }: RowProps): React.JSX.Element {
  const ref = useRef<InstancedMesh>(null);
  const xs = useMemo(() => {
    const out: number[] = [];
    for (let i = 0; i < count; i += 1) {
      const x = from + i * step;
      if (skip?.(x) !== true) out.push(x);
    }
    return out;
  }, [count, step, from, skip]);
  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const m = new Matrix4();
    xs.forEach((x, i) => {
      m.makeTranslation(x, y, z);
      mesh.setMatrixAt(i, m);
    });
    mesh.instanceMatrix.needsUpdate = true;
  }, [xs, y, z]);
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, xs.length]} castShadow receiveShadow>
      <boxGeometry args={[size[0], size[1], size[2]]} />
      <meshStandardMaterial color={colour} roughness={0.85} />
    </instancedMesh>
  );
}

const onDeck = (x: number): boolean => Math.abs(x) < ROAD_HALF + 0.2;

export function Shore(): React.JSX.Element {
  const asphalt = useMemo(() => asphaltTexture(), []);
  const deck = useMemo(() => deckTexture(), []);
  const tactile = useMemo(() => tactileTexture(), []);
  const roadMap = useMemo(() => repeated(asphalt, 2, 6), [asphalt]);
  const promenadeMap = useMemo(() => repeated(asphalt, 40, 1), [asphalt]);
  const pavementMap = useMemo(() => repeated(asphaltTexture(C.pavement), 30, 2), []);
  const tactileMap = useMemo(() => repeated(tactile, 40, 1), [tactile]);

  return (
    <group>
      {/* The road down to the crossing, and the promenade road along the wall. */}
      <mesh rotation-x={-Math.PI / 2} position={[0, 0, 8.65]} receiveShadow>
        <planeGeometry args={[ROAD_HALF * 2, 14.7]} />
        <meshStandardMaterial map={roadMap} roughness={0.92} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.002, -4.1]} receiveShadow>
        <planeGeometry args={[TRACK_SPAN, 4.4]} />
        <meshStandardMaterial map={promenadeMap} roughness={0.92} />
      </mesh>
      {/* Pavements either side of the road, with kerbs. */}
      {[-1, 1].map((side) => (
        <group key={side}>
          <mesh
            rotation-x={-Math.PI / 2}
            position={[side * (ROAD_HALF + 30), 0.12, 9]}
            receiveShadow
          >
            <planeGeometry args={[60, 14]} />
            <meshStandardMaterial map={pavementMap} roughness={0.95} />
          </mesh>
          <mesh position={[side * (ROAD_HALF + 0.08), 0.06, 9]} receiveShadow castShadow>
            <boxGeometry args={[0.16, 0.13, 14]} />
            <meshStandardMaterial color={C.kerb} roughness={0.8} />
          </mesh>
        </group>
      ))}
      {/* Painted lines: stop lines before the deck, the road's centre, the edge. */}
      <mesh rotation-x={-Math.PI / 2} position={[ROAD_HALF / 2, 0.004, 3.4]}>
        <planeGeometry args={[ROAD_HALF - 0.3, 0.35]} />
        <meshStandardMaterial color={C.asphaltLine} roughness={0.7} />
      </mesh>
      {[5.2, 8.2, 11.2, 14.2].map((z) => (
        <mesh key={z} rotation-x={-Math.PI / 2} position={[0, 0.004, z]}>
          <planeGeometry args={[0.14, 1.6]} />
          <meshStandardMaterial color={C.asphaltLine} roughness={0.7} />
        </mesh>
      ))}
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.006, -5.9]}>
        <planeGeometry args={[TRACK_SPAN, 0.12]} />
        <meshStandardMaterial color={C.asphaltLine} roughness={0.7} />
      </mesh>
      {[-14, -8, -2, 4, 10, 16, 22].map((x) => (
        <mesh key={x} rotation-x={-Math.PI / 2} position={[x, 0.006, -4.1]}>
          <planeGeometry args={[3, 0.12]} />
          <meshStandardMaterial color={C.asphaltLine} roughness={0.7} />
        </mesh>
      ))}

      {/* Ballast and the track across the scene. */}
      <mesh position={[0, -0.05, 0]} receiveShadow>
        <boxGeometry args={[TRACK_SPAN, 0.14, 3.0]} />
        <meshStandardMaterial color={C.ballast} roughness={1} />
      </mesh>
      <Row
        count={300}
        step={0.8}
        from={-120}
        y={0.05}
        z={0}
        size={[0.22, 0.1, 2.0]}
        colour={C.sleeper}
        skip={onDeck}
      />
      {[-RAIL_HALF_GAUGE, RAIL_HALF_GAUGE].map((z) => (
        <mesh key={z} position={[0, 0.15, z]} castShadow receiveShadow>
          <boxGeometry args={[TRACK_SPAN, 0.1, 0.07]} />
          <meshStandardMaterial color={C.rail} metalness={0.85} roughness={0.32} />
        </mesh>
      ))}
      {/* The crossing deck, flush with the rail heads. */}
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.16, 0]} receiveShadow>
        <planeGeometry args={[ROAD_HALF * 2, 2.6]} />
        <meshStandardMaterial map={deck} roughness={0.75} />
      </mesh>

      {/* The seawall, its cap, and the railing along it. */}
      <mesh position={[0, -0.4, SHORE_Z + 0.6]} receiveShadow>
        <boxGeometry args={[TRACK_SPAN, 1.2, 1.2]} />
        <meshStandardMaterial color={C.seawall} roughness={0.9} />
      </mesh>
      <mesh position={[0, 0.28, SHORE_Z + 0.95]} castShadow receiveShadow>
        <boxGeometry args={[TRACK_SPAN, 0.12, 0.5]} />
        <meshStandardMaterial color={C.kerb} roughness={0.8} />
      </mesh>
      <Row
        count={120}
        step={2}
        from={-120}
        y={0.78}
        z={SHORE_Z + 0.95}
        size={[0.07, 0.9, 0.07]}
        colour={C.railing}
      />
      {[0.82, 1.22].map((y) => (
        <mesh key={y} position={[0, y, SHORE_Z + 0.95]}>
          <boxGeometry args={[TRACK_SPAN, 0.05, 0.05]} />
          <meshStandardMaterial color={C.railing} metalness={0.4} roughness={0.4} />
        </mesh>
      ))}

      {/* The platform to the right: deck, tactile strip, timber canopy. */}
      <group position={[16, 0, 2.6]}>
        <mesh position={[0, 0.45, 0.5]} castShadow receiveShadow>
          <boxGeometry args={[20, 0.9, 3]} />
          <meshStandardMaterial color={C.platform} roughness={0.85} />
        </mesh>
        <mesh rotation-x={-Math.PI / 2} position={[0, 0.905, -0.75]}>
          <planeGeometry args={[20, 0.4]} />
          <meshStandardMaterial map={tactileMap} roughness={0.7} />
        </mesh>
        {[-8, -4, 0, 4, 8].map((x) => (
          <mesh key={x} position={[x, 2.3, 1.4]} castShadow>
            <boxGeometry args={[0.22, 2.8, 0.22]} />
            <meshStandardMaterial color={C.canopy} roughness={0.7} />
          </mesh>
        ))}
        <mesh position={[0, 3.78, 0.7]} rotation-x={0.08} castShadow>
          <boxGeometry args={[20.4, 0.16, 3.3]} />
          <meshStandardMaterial color={C.canopy} roughness={0.75} />
        </mesh>
        {[-6, -2, 2, 6].map((x) => (
          <mesh key={x} position={[x, 3.55, 0.7]}>
            <boxGeometry args={[0.6, 0.06, 0.18]} />
            <meshStandardMaterial
              color={C.tramLamp}
              emissive={C.tramLamp}
              emissiveIntensity={1.4}
            />
          </mesh>
        ))}
      </group>

      {/* Our island on the horizon: two humps and a light on the far one. */}
      <group position={[70, -0.8, -430]}>
        <mesh scale={[60, 13, 22]}>
          <sphereGeometry args={[1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
          <meshStandardMaterial color={C.island} roughness={1} />
        </mesh>
        <mesh position={[48, 0, 4]} scale={[34, 8, 16]}>
          <sphereGeometry args={[1, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2]} />
          <meshStandardMaterial color={C.islandTrees} roughness={1} />
        </mesh>
        <mesh position={[-22, 16, 0]}>
          <cylinderGeometry args={[1.2, 1.6, 9, 8]} />
          <meshStandardMaterial color={C.railing} roughness={0.8} />
        </mesh>
      </group>
    </group>
  );
}
