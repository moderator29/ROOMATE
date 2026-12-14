/**
 * What stands on Glasswharf Plaza that is not a brand's front: the podium's
 * gallery and parapet, the mall doors, the Forkyard totem and the flush
 * water grid. Positions come from `commerce/glasswharf.ts`.
 */

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Object3D, type InstancedMesh } from 'three';
import {
  FORKYARD_TENANTS,
  GLASSWHARF_DOORS,
  WATER_GRID,
  brandById,
  type Brand,
} from '@roomate/content';
import { directoryTexture } from './brandTextures.ts';

const STONE = '#d9d3c7';
const STONE_DARK = '#8f8a80';
const GLASS = '#a9c6d1';
const NIGHT_ROOM = '#ffd9a0';

/** The gallery slab over the L0 fronts, its glass balustrade, and the parapet line. */
export function Podium({
  width,
  night,
}: {
  readonly width: number;
  readonly night: boolean;
}): React.JSX.Element {
  return (
    <group>
      {/* The gallery slab, a storey up, running the whole frontage. */}
      <mesh position={[width / 2, 4.6, 2.6]}>
        <boxGeometry args={[width, 0.3, 5.2]} />
        <meshStandardMaterial color={STONE} roughness={0.8} />
      </mesh>
      {/* The slab's lit soffit strip, by night. */}
      <mesh position={[width / 2, 4.44, 5.15]}>
        <boxGeometry args={[width, 0.03, 0.08]} />
        {night ? (
          <meshBasicMaterial color={NIGHT_ROOM} toneMapped={false} />
        ) : (
          <meshStandardMaterial color={STONE_DARK} />
        )}
      </mesh>
      {/* Glass balustrade on the gallery edge. */}
      <mesh position={[width / 2, 5.3, 5.15]}>
        <boxGeometry args={[width, 1.1, 0.04]} />
        <meshStandardMaterial color={GLASS} transparent opacity={0.3} depthWrite={false} />
      </mesh>
      <mesh position={[width / 2, 5.87, 5.15]}>
        <boxGeometry args={[width, 0.05, 0.08]} />
        <meshStandardMaterial color="#c3c8cd" metalness={0.6} roughness={0.3} />
      </mesh>
      {/* The podium's face above the ground-floor wall, behind every front. */}
      <mesh position={[width / 2, 5.9, -0.02]}>
        <boxGeometry args={[width, 7.0, 0.2]} />
        <meshStandardMaterial color={STONE} roughness={0.85} />
      </mesh>
      {/* The upper wall and parapet behind the gallery fronts. */}
      <mesh position={[width / 2, 9.6, 0.2]}>
        <boxGeometry args={[width, 1.2, 0.4]} />
        <meshStandardMaterial color={STONE} roughness={0.8} />
      </mesh>
    </group>
  );
}

/** The mall's own doors: a glass box with a revolving drum and the complex's name. */
export function MallDoors({ night }: { readonly night: boolean }): React.JSX.Element {
  const x = GLASSWHARF_DOORS.from + GLASSWHARF_DOORS.width / 2;
  const w = GLASSWHARF_DOORS.width;
  return (
    <group position={[x, 0, 0]}>
      <mesh position={[0, 2.2, 2.4]}>
        <boxGeometry args={[w - 0.2, 4.4, 4.8]} />
        {night ? (
          <meshBasicMaterial color={NIGHT_ROOM} toneMapped={false} />
        ) : (
          <meshStandardMaterial color="#f2ece2" roughness={0.6} />
        )}
      </mesh>
      <mesh position={[0, 1.6, 5.02]}>
        <boxGeometry args={[w - 0.4, 3.2, 0.04]} />
        <meshStandardMaterial color={GLASS} transparent opacity={0.35} depthWrite={false} />
      </mesh>
      {/* The revolving drum. */}
      <mesh position={[0, 1.2, 5.2]}>
        <cylinderGeometry args={[1.1, 1.1, 2.4, 24, 1, true]} />
        <meshStandardMaterial color={GLASS} transparent opacity={0.4} side={2} depthWrite={false} />
      </mesh>
      <mesh position={[0, 2.45, 5.2]}>
        <cylinderGeometry args={[1.15, 1.15, 0.1, 24]} />
        <meshStandardMaterial color="#c3c8cd" metalness={0.6} roughness={0.3} />
      </mesh>
      {/* The canopy over the doors. */}
      <mesh position={[0, 3.55, 5.6]}>
        <boxGeometry args={[w, 0.16, 1.6]} />
        <meshStandardMaterial color="#2f3438" metalness={0.4} roughness={0.4} />
      </mesh>
    </group>
  );
}

/** The Forkyard totem: a stone blade with the eight counters' marks down its face. */
export interface TotemProps {
  readonly x: number;
  readonly z: number;
  readonly height: number;
  readonly width: number;
  readonly night: boolean;
}

export function ForkyardTotem({ x, z, height, width, night }: TotemProps): React.JSX.Element {
  const brands = useMemo(
    () => FORKYARD_TENANTS.map((id) => brandById(id)).filter((b): b is Brand => b !== undefined),
    [],
  );
  const face = useMemo(() => directoryTexture('Forkyard', brands, '#2c3a33'), [brands]);
  /* The face keeps the directory's own 1:4, centred on the blade. */
  const faceW = width - 0.2;
  const faceH = Math.min(height - 0.4, faceW * 4);
  return (
    <group position={[x, 0, z]}>
      <mesh position={[0, height / 2, 0]}>
        <boxGeometry args={[width, height, 0.45]} />
        <meshStandardMaterial color="#3a3a3c" roughness={0.6} />
      </mesh>
      <mesh position={[0, height - 0.2 - faceH / 2, 0.23]}>
        <planeGeometry args={[faceW, faceH]} />
        {night ? (
          <meshBasicMaterial map={face} toneMapped={false} />
        ) : (
          <meshStandardMaterial map={face} roughness={0.5} />
        )}
      </mesh>
    </group>
  );
}

/**
 * The flush water grid: jets rise in a wave and fall quiet, on the slabs
 * rather than in a basin, so it is walkable when it is off. Lit from below
 * after dark.
 */
export function WaterGrid({ night }: { readonly night: boolean }): React.JSX.Element {
  const { x, z, columns, rows, pitch } = WATER_GRID;
  const count = columns * rows;
  const jets = useRef<InstancedMesh>(null);
  const dummy = useMemo(() => new Object3D(), []);
  const cells = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => ({
        x: x + ((i % columns) - (columns - 1) / 2) * pitch,
        z: z + (Math.floor(i / columns) - (rows - 1) / 2) * pitch,
        phase: (i % columns) * 0.7,
      })),
    [count, x, z, columns, rows, pitch],
  );
  useFrame(({ clock }) => {
    const mesh = jets.current;
    if (mesh === null) return;
    const t = clock.elapsedTime;
    cells.forEach((cell, i) => {
      /* A wave down the grid, then a quiet beat: water on stone, not a fountain show. */
      const wave = Math.max(0, Math.sin(t * 1.4 - cell.phase));
      const rise = 0.15 + wave * 1.4;
      dummy.position.set(cell.x, rise / 2, cell.z);
      dummy.scale.set(1, rise, 1);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  });
  return (
    <group>
      {/* The wet slab the jets stand in. */}
      <mesh position={[x, 0.012, z]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[columns * pitch + 0.6, rows * pitch + 0.6]} />
        <meshStandardMaterial color="#9fb0b6" roughness={0.12} metalness={0.25} />
      </mesh>
      {cells.map((cell, i) => (
        <mesh key={i} position={[cell.x, 0.02, cell.z]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.12, 12]} />
          {night ? (
            <meshBasicMaterial color="#7fe0ff" toneMapped={false} />
          ) : (
            <meshStandardMaterial color="#6d7479" metalness={0.7} roughness={0.3} />
          )}
        </mesh>
      ))}
      <instancedMesh ref={jets} args={[undefined, undefined, count]}>
        <cylinderGeometry args={[0.045, 0.07, 1, 8]} />
        {night ? (
          <meshBasicMaterial color="#bdeeff" transparent opacity={0.75} toneMapped={false} />
        ) : (
          <meshStandardMaterial color="#e6f6fb" transparent opacity={0.7} roughness={0.1} />
        )}
      </instancedMesh>
      {/* The rill along its south edge, lit from below by night. */}
      <mesh position={[x, 0.015, z + (rows * pitch) / 2 + 0.6]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[columns * pitch + 2, 0.24]} />
        {night ? (
          <meshBasicMaterial color="#7fe0ff" toneMapped={false} />
        ) : (
          <meshStandardMaterial color="#7f9aa3" roughness={0.1} metalness={0.3} />
        )}
      </mesh>
    </group>
  );
}
