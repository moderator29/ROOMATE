/**
 * What stands on Glasswharf Plaza that is not a brand's front: the podium's
 * gallery and parapet, the mall doors, the Forkyard totem and the flush
 * water grid. Positions come from `commerce/glasswharf.ts`.
 */

import { useEffect, useMemo, useRef } from 'react';
import { Pane } from './Pane.tsx';
import { useFrame } from '@react-three/fiber';
import { Object3D, RingGeometry, type InstancedMesh } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { FORKYARD_TENANTS, WATER_GRID, brandById, type Brand } from '@roomate/content';
import { directoryTexture } from './brandTextures.ts';
import { MAP_TALL, plazaMapTexture } from './plazaMap.ts';
import { waterStone, wetSlabs } from './waterGround.ts';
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

/** The Forkyard totem: a stone blade with the eight counters' marks down its face. */
export interface TotemProps {
  readonly x: number;
  readonly z: number;
  readonly height: number;
  readonly width: number;
  readonly night: boolean;
}

/** How deep the blade is: enough for a map on its side. */
const DEEP = 0.78;

export function ForkyardTotem({ x, z, height, width, night }: TotemProps): React.JSX.Element {
  const brands = useMemo(
    () => FORKYARD_TENANTS.map((id) => brandById(id)).filter((b): b is Brand => b !== undefined),
    [],
  );
  const face = useMemo(() => directoryTexture('Forkyard', brands, '#2c3a33'), [brands]);
  const plan = useMemo(plazaMapTexture, []);
  /* The face keeps the directory's own 1:4, centred on the blade. */
  const faceW = width - 0.2;
  const faceH = Math.min(height - 0.4, faceW * 4);
  return (
    <group position={[x, 0, z]}>
      {/* The body, a foot under it and a cap over it, and a line of light up each edge. */}
      <mesh position={[0, height / 2, 0]}>
        <boxGeometry args={[width, height, DEEP]} />
        <meshStandardMaterial color="#3d5147" roughness={0.6} />
      </mesh>
      {[0.09, height + 0.05].map((y) => (
        <mesh key={y} position={[0, y, 0]}>
          <boxGeometry args={[width + 0.12, y < 1 ? 0.18 : 0.1, DEEP + 0.12]} />
          <meshStandardMaterial color="#26332d" roughness={0.6} />
        </mesh>
      ))}
      {[-1, 1].flatMap((sx) =>
        [-1, 1].map((sz) => (
          <mesh
            key={`${String(sx)}${String(sz)}`}
            position={[(sx * width) / 2, height / 2 + 0.06, (sz * DEEP) / 2]}
          >
            <boxGeometry args={[0.05, height - 0.3, 0.05]} />
            <meshBasicMaterial color={night ? '#ffd9a0' : '#f2dcb4'} toneMapped={false} />
          </mesh>
        )),
      )}
      {/* Where he is, on both sides: the plaza as it lies. */}
      {[-1, 1].map((side) => (
        <mesh
          key={side}
          position={[side * (width / 2 + 0.006), 1.75, 0]}
          rotation={[0, (side * Math.PI) / 2, 0]}
        >
          <planeGeometry args={[DEEP - 0.12, (DEEP - 0.12) * MAP_TALL]} />
          {night ? (
            <meshBasicMaterial map={plan} toneMapped={false} />
          ) : (
            <meshStandardMaterial map={plan} roughness={0.5} />
          )}
        </mesh>
      ))}
      <mesh position={[0, height - 0.2 - faceH / 2, DEEP / 2 + 0.006]}>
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
        /* Highest in the middle, falling away to the sides. */
        share:
          1 -
          0.4 *
            Math.max(
              Math.abs((i % columns) - (columns - 1) / 2) / ((columns - 1) / 2),
              (Math.abs(Math.floor(i / columns) - (rows - 1) / 2) - 0.5) / ((rows - 1) / 2 - 0.5),
            ),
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
      dummy.position.set(cell.x, top * 0.42, cell.z);
      dummy.scale.set(1, top * 0.84, 1);
      dummy.updateMatrix();
      core.setMatrixAt(c, dummy.matrix);
      const open = SPLASH_M * (0.5 + 0.5 * ((t * 1.7 + c * 0.37) % 1)) * (0.4 + top);
      dummy.position.set(cell.x, 0.037, cell.z);
      dummy.scale.set(open, 1, open);
      dummy.updateMatrix();
      splash.setMatrixAt(c, dummy.matrix);
    });
    drop.instanceMatrix.needsUpdate = true;
    core.instanceMatrix.needsUpdate = true;
    splash.instanceMatrix.needsUpdate = true;
  });
  const stone = useMemo(waterStone, []);
  const slabs = useMemo(wetSlabs, []);
  const nozzles = useMemo(
    () =>
      mergeGeometries(
        cells.map((cell) =>
          new RingGeometry(0.035, 0.09, 16).rotateX(-Math.PI / 2).translate(cell.x, 0.034, cell.z),
        ),
      ),
    [cells],
  );
  useEffect(
    () => () => {
      stone.dispose();
      slabs.dispose();
      nozzles.dispose();
    },
    [stone, slabs, nozzles],
  );
  const wet = night ? '#9fdcf2' : '#cfe3ef';
  return (
    <group>
      {/* Dark slabs under a skin of water that holds the sky, let into a wide stone edge. */}
      <mesh geometry={stone} position={[x, 0, z]} receiveShadow userData-roomateNoSnow>
        <meshStandardMaterial vertexColors roughness={0.7} />
      </mesh>
      <mesh geometry={slabs} position={[x, 0, z]} receiveShadow>
        <meshStandardMaterial vertexColors roughness={0.12} metalness={0.1} />
      </mesh>
      <mesh geometry={nozzles}>
        {night ? (
          <meshBasicMaterial color="#7fe0ff" toneMapped={false} />
        ) : (
          <meshStandardMaterial color="#565d62" metalness={0.7} roughness={0.35} />
        )}
      </mesh>
      <instancedMesh
        ref={drops}
        args={[undefined, undefined, cells.length * WATER_JETS.dropsEach]}
        frustumCulled={false}
      >
        <sphereGeometry args={[1, 5, 4]} />
        <meshStandardMaterial
          color={wet}
          emissive={night ? '#4fb9dc' : '#000000'}
          transparent
          opacity={0.6}
          roughness={0.08}
          depthWrite={false}
        />
      </instancedMesh>
      <instancedMesh ref={cores} args={[undefined, undefined, cells.length]} frustumCulled={false}>
        <cylinderGeometry args={[0.014, 0.04, 1, 8, 1, true]} />
        <meshStandardMaterial
          color={wet}
          emissive={night ? '#4fb9dc' : '#000000'}
          transparent
          opacity={0.5}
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
