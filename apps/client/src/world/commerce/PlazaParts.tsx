/**
 * What stands on Glasswharf Plaza that is not a brand's front: the podium's
 * gallery and parapet, the mall doors, the Forkyard totem and the flush
 * water grid. Positions come from `commerce/glasswharf.ts`.
 */

import { useMemo, useRef } from 'react';
import { Pane } from './Pane.tsx';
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
import { WATER_JETS, dropAt, jetTop, type JetCell } from './waterJets.ts';

const STONE = '#d9d3c7';
const STONE_DARK = '#8f8a80';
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
        <Pane />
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
        <Pane />
      </mesh>
      {/* The revolving drum. */}
      <mesh position={[0, 1.2, 5.2]}>
        <cylinderGeometry args={[1.1, 1.1, 2.4, 24, 1, true]} />
        <Pane />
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
      {/* What the way up is called stands on the canopy: its back and two stays. */}
      <mesh position={[0, 4.1, 6.36]}>
        <boxGeometry args={[3.72, 1.0, 0.1]} />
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

/** How many segments a splash ring has, and how wide it opens, metres. */
const SPLASH_M = 0.2;

/**
 * The flush water grid: water thrown up out of the slabs in a wave, falling
 * back in drops (`waterJets.ts`), rather than in a basin, so it is walked
 * through. Lit from below after dark.
 */
export function WaterGrid({ night }: { readonly night: boolean }): React.JSX.Element {
  const { x, z, columns, rows, pitch } = WATER_GRID;
  const cells = useMemo<readonly JetCell[]>(
    () =>
      Array.from({ length: columns * rows }, (_, i) => ({
        x: x + ((i % columns) - (columns - 1) / 2) * pitch,
        z: z + (Math.floor(i / columns) - (rows - 1) / 2) * pitch,
        phase: (i % columns) * 0.7 + Math.floor(i / columns) * 0.35,
      })),
    [x, z, columns, rows, pitch],
  );
  const drops = useRef<InstancedMesh>(null);
  const cores = useRef<InstancedMesh>(null);
  const splashes = useRef<InstancedMesh>(null);
  const dummy = useMemo(() => new Object3D(), []);
  useFrame(({ clock }) => {
    const [drop, core, splash] = [drops.current, cores.current, splashes.current];
    if (drop === null || core === null || splash === null) return;
    const t = clock.elapsedTime;
    dummy.rotation.set(0, 0, 0);
    cells.forEach((cell, c) => {
      for (let i = 0; i < WATER_JETS.dropsEach; i += 1) {
        const at = dropAt(cell, i, t);
        dummy.position.set(at.x, at.y, at.z);
        dummy.scale.set(at.size, at.size * at.stretch, at.size);
        dummy.updateMatrix();
        drop.setMatrixAt(c * WATER_JETS.dropsEach + i, dummy.matrix);
      }
      /* The rope of water at the nozzle, before it breaks up. */
      const top = jetTop(cell, t);
      dummy.position.set(cell.x, top * 0.36, cell.z);
      dummy.scale.set(1, top * 0.72, 1);
      dummy.updateMatrix();
      core.setMatrixAt(c, dummy.matrix);
      const open = SPLASH_M * (0.5 + 0.5 * ((t * 1.7 + c * 0.37) % 1)) * (0.4 + top);
      dummy.position.set(cell.x, 0.022, cell.z);
      dummy.scale.set(open, 1, open);
      dummy.updateMatrix();
      splash.setMatrixAt(c, dummy.matrix);
    });
    drop.instanceMatrix.needsUpdate = true;
    core.instanceMatrix.needsUpdate = true;
    splash.instanceMatrix.needsUpdate = true;
  });
  const wet = night ? '#9fdcf2' : '#eef8fb';
  return (
    <group>
      {/* The wet slab, darker than the dry ones round it, with a stone frame. */}
      <mesh position={[x, 0.008, z]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[columns * pitch + 0.9, rows * pitch + 0.9]} />
        <meshStandardMaterial color="#a59d90" roughness={0.8} />
      </mesh>
      <mesh position={[x, 0.012, z]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[columns * pitch + 0.6, rows * pitch + 0.6]} />
        <meshStandardMaterial color="#8d949a" roughness={0.16} metalness={0.05} />
      </mesh>
      {cells.map((cell, i) => (
        <mesh key={i} position={[cell.x, 0.018, cell.z]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.035, 0.09, 16]} />
          {night ? (
            <meshBasicMaterial color="#7fe0ff" toneMapped={false} />
          ) : (
            <meshStandardMaterial color="#565d62" metalness={0.7} roughness={0.35} />
          )}
        </mesh>
      ))}
      <instancedMesh
        ref={drops}
        args={[undefined, undefined, cells.length * WATER_JETS.dropsEach]}
        frustumCulled={false}
      >
        <icosahedronGeometry args={[1, 0]} />
        <meshStandardMaterial
          color={wet}
          emissive={night ? '#4fb9dc' : '#000000'}
          transparent
          opacity={0.72}
          roughness={0.08}
          depthWrite={false}
        />
      </instancedMesh>
      <instancedMesh ref={cores} args={[undefined, undefined, cells.length]} frustumCulled={false}>
        <cylinderGeometry args={[0.012, 0.028, 1, 8, 1, true]} />
        <meshStandardMaterial
          color={wet}
          emissive={night ? '#4fb9dc' : '#000000'}
          transparent
          opacity={0.42}
          roughness={0.05}
          depthWrite={false}
        />
      </instancedMesh>
      <instancedMesh
        ref={splashes}
        args={[undefined, undefined, cells.length]}
        frustumCulled={false}
      >
        <cylinderGeometry args={[1, 1.06, 0.006, 20, 1, true]} />
        <meshStandardMaterial color="#ffffff" transparent opacity={0.5} depthWrite={false} />
      </instancedMesh>
    </group>
  );
}
