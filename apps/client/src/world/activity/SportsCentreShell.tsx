/**
 * STAND-IN SHELL for the sports centre: floor, walls, glazing, ceiling, the
 * pool tank and its water, and a strip of park outside the glass.
 *
 * Lane 27 owns the real building and grounds. This exists so the gym and the
 * pool can be run and judged before that lands, and it reads only the
 * stand-in layout's numbers (`SPORTS_CENTRE_STAND_IN`), so the real place
 * replaces it whole. It follows the clubhouse reference: timber cladding,
 * dark frames, big glazing onto lawns and trees, a pale deck round a teal
 * pool.
 */

import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import {
  Color,
  Euler,
  Matrix4,
  MeshStandardMaterial,
  Quaternion,
  Vector3,
  type InstancedMesh,
  type Material,
} from 'three';
import type { StandInLayout } from '@roomate/content';
import {
  CENTRE_COLOURS,
  claddingMaterial,
  concreteMaterial,
  deckMaterial,
  finishMaterial,
  fixtureMaterial,
  glassMaterial,
  gymFloorMaterial,
  laneMarkMaterial,
  lawnMaterial,
  mirrorMaterial,
  poolTileMaterial,
  ropeMaterial,
  waterMaterial,
} from './materials.ts';
import { facade } from './surfaces.ts';
import { MergeStatic } from './MergeStatic.tsx';

interface ShellProps {
  readonly layout: StandInLayout;
  readonly night: boolean;
}

/** A box given by its min and max corners, which is how a building is measured. */
function Slab({
  from,
  to,
  material,
  shadow = true,
}: {
  readonly from: readonly [number, number, number];
  readonly to: readonly [number, number, number];
  readonly material: Material;
  readonly shadow?: boolean;
}): React.JSX.Element {
  const size: [number, number, number] = [to[0] - from[0], to[1] - from[1], to[2] - from[2]];
  const at: [number, number, number] = [
    (from[0] + to[0]) / 2,
    (from[1] + to[1]) / 2,
    (from[2] + to[2]) / 2,
  ];
  return (
    <mesh position={at} material={material} castShadow={shadow} receiveShadow>
      <boxGeometry args={size} />
    </mesh>
  );
}

function PoolTank({ layout, night }: ShellProps): React.JSX.Element {
  const { pool } = layout;
  const water = useMemo(() => waterMaterial(), []);
  /* Lit from under the water at night: the pool glows, the hall around it does not. */
  useEffect(() => {
    water.emissive.set(night ? '#1aa6c0' : '#000000');
    water.emissiveIntensity = night ? 0.55 : 0;
  }, [water, night]);
  useFrame((_, delta) => {
    const map = water.normalMap;
    if (map === null) return;
    map.offset.x = (map.offset.x + delta * 0.015) % 1;
    map.offset.y = (map.offset.y + delta * 0.008) % 1;
  });
  const laneWidth = (pool.maxZ - pool.minZ) / pool.lanes;
  const tile = poolTileMaterial();
  const floor = -pool.depth;
  return (
    <group>
      {/* The tank: floor and four walls in pool tile, with a lip of deck round it. */}
      <Slab
        from={[pool.minX, floor - 0.1, pool.minZ]}
        to={[pool.maxX, floor, pool.maxZ]}
        material={tile}
      />
      <Slab
        from={[pool.minX - 0.1, floor, pool.minZ]}
        to={[pool.minX, 0, pool.maxZ]}
        material={tile}
      />
      <Slab
        from={[pool.maxX, floor, pool.minZ]}
        to={[pool.maxX + 0.1, 0, pool.maxZ]}
        material={tile}
      />
      <Slab
        from={[pool.minX, floor, pool.minZ - 0.1]}
        to={[pool.maxX, 0, pool.minZ]}
        material={tile}
      />
      <Slab
        from={[pool.minX, floor, pool.maxZ]}
        to={[pool.maxX, 0, pool.maxZ + 0.1]}
        material={tile}
      />
      {/* Lane lines on the floor, with their T at each end. */}
      {Array.from({ length: pool.lanes }, (_, i) => {
        const z = pool.minZ + laneWidth * (i + 0.5);
        return (
          <group key={`line-${String(i)}`}>
            <Slab
              from={[pool.minX + 1.2, floor + 0.002, z - 0.12]}
              to={[pool.maxX - 1.2, floor + 0.006, z + 0.12]}
              material={laneMarkMaterial()}
              shadow={false}
            />
            <Slab
              from={[pool.minX + 1.2, floor + 0.002, z - 0.45]}
              to={[pool.minX + 1.44, floor + 0.006, z + 0.45]}
              material={laneMarkMaterial()}
              shadow={false}
            />
            <Slab
              from={[pool.maxX - 1.44, floor + 0.002, z - 0.45]}
              to={[pool.maxX - 1.2, floor + 0.006, z + 0.45]}
              material={laneMarkMaterial()}
              shadow={false}
            />
          </group>
        );
      })}
      {/* Lane ropes floating between the lanes. */}
      {Array.from({ length: pool.lanes - 1 }, (_, i) => {
        const z = pool.minZ + laneWidth * (i + 1);
        return (
          <mesh
            key={`rope-${String(i)}`}
            position={[(pool.minX + pool.maxX) / 2, pool.waterline + 0.02, z]}
            rotation={[0, 0, Math.PI / 2]}
            material={i % 2 === 0 ? ropeMaterial() : finishMaterial('accent')}
          >
            <cylinderGeometry args={[0.05, 0.05, pool.maxX - pool.minX, 8]} />
          </mesh>
        );
      })}
      <mesh
        position={[(pool.minX + pool.maxX) / 2, pool.waterline, (pool.minZ + pool.maxZ) / 2]}
        rotation={[-Math.PI / 2, 0, 0]}
        material={water}
        renderOrder={2}
      >
        <planeGeometry args={[pool.maxX - pool.minX, pool.maxZ - pool.minZ, 1, 1]} />
      </mesh>
    </group>
  );
}

/** The deck round the pool: four slabs that leave the tank open. */
function Deck({ layout }: { readonly layout: StandInLayout }): React.JSX.Element {
  const { hall, pool, partitionX } = layout;
  const halfW = hall.width / 2;
  const halfD = hall.depth / 2;
  const m = deckMaterial();
  return (
    <group>
      <Slab from={[partitionX, -0.1, -halfD]} to={[pool.minX, 0, halfD]} material={m} />
      <Slab from={[pool.maxX, -0.1, -halfD]} to={[halfW, 0, halfD]} material={m} />
      <Slab from={[pool.minX, -0.1, -halfD]} to={[pool.maxX, 0, pool.minZ]} material={m} />
      <Slab from={[pool.minX, -0.1, pool.maxZ]} to={[pool.maxX, 0, halfD]} material={m} />
    </group>
  );
}

/** The street front: mullions every three metres, glass between, a door gap at the lobby. */
function Glazing({ layout }: { readonly layout: StandInLayout }): React.JSX.Element {
  const { hall } = layout;
  const halfW = hall.width / 2;
  const z = hall.depth / 2;
  const frame = finishMaterial('frame');
  const mullions = [];
  for (let x = -halfW; x <= halfW + 0.01; x += 3) {
    mullions.push(
      <Slab
        key={`m-${x.toFixed(1)}`}
        from={[x - 0.06, 0, z - 0.06]}
        to={[x + 0.06, hall.height, z + 0.06]}
        material={frame}
      />,
    );
  }
  return (
    <group>
      {mullions}
      <Slab from={[-halfW, 0, z - 0.07]} to={[halfW, 0.25, z + 0.07]} material={frame} />
      <Slab from={[-halfW, 2.9, z - 0.05]} to={[halfW, 3.0, z + 0.05]} material={frame} />
      <Slab
        from={[-halfW, hall.height - 0.3, z - 0.08]}
        to={[halfW, hall.height, z + 0.08]}
        material={frame}
      />
      <mesh position={[0, hall.height / 2, z]} material={glassMaterial()} renderOrder={3}>
        <planeGeometry args={[hall.width, hall.height]} />
      </mesh>
    </group>
  );
}

/** The glass wall between gym and pool, with its door gap. */
function Partition({ layout }: { readonly layout: StandInLayout }): React.JSX.Element {
  const { hall, partitionX, partitionGap } = layout;
  const from = -hall.depth / 2;
  const to = partitionGap.fromZ;
  const length = to - from;
  const frame = finishMaterial('frame');
  return (
    <group>
      <Slab
        from={[partitionX - 0.05, 0, from]}
        to={[partitionX + 0.05, 0.12, to]}
        material={frame}
      />
      <Slab
        from={[partitionX - 0.05, 2.7, from]}
        to={[partitionX + 0.05, 2.8, to]}
        material={frame}
      />
      {Array.from({ length: Math.floor(length / 3) + 1 }, (_, i) => (
        <Slab
          key={`p-${String(i)}`}
          from={[partitionX - 0.05, 0, from + i * 3 - 0.04]}
          to={[partitionX + 0.05, 2.8, from + i * 3 + 0.04]}
          material={frame}
        />
      ))}
      <mesh
        position={[partitionX, 1.4, (from + to) / 2]}
        rotation={[0, Math.PI / 2, 0]}
        material={glassMaterial()}
        renderOrder={3}
      >
        <planeGeometry args={[length, 2.8]} />
      </mesh>
      <Slab
        from={[partitionX - 0.12, 2.8, from]}
        to={[partitionX + 0.12, hall.height, to]}
        material={concreteMaterial()}
      />
    </group>
  );
}

/** Ceiling, beams and light strips. The ceiling faces down only, so a camera above sees in. */
function Ceiling({ layout, night }: ShellProps): React.JSX.Element {
  const { hall } = layout;
  const halfW = hall.width / 2;
  const halfD = hall.depth / 2;
  const beams = [];
  for (let x = -halfW + 3; x < halfW; x += 3) {
    beams.push(
      <Slab
        key={`b-${x.toFixed(1)}`}
        from={[x - 0.12, hall.height - 0.5, -halfD]}
        to={[x + 0.12, hall.height, halfD]}
        material={claddingMaterial()}
        shadow={false}
      />,
    );
  }
  const strips = [];
  for (let x = -halfW + 1.5; x < halfW; x += 3) {
    for (const z of [-7, 0, 7]) {
      strips.push(
        <Slab
          key={`s-${x.toFixed(1)}-${String(z)}`}
          from={[x - 0.08, hall.height - 0.58, z - 1.6]}
          to={[x + 0.08, hall.height - 0.52, z + 1.6]}
          material={fixtureMaterial(night)}
          shadow={false}
        />,
      );
    }
  }
  return (
    <group>
      <mesh
        position={[0, hall.height, 0]}
        rotation={[Math.PI / 2, 0, 0]}
        material={concreteMaterial()}
      >
        <planeGeometry args={[hall.width, hall.depth]} />
      </mesh>
      {beams}
      {strips}
    </group>
  );
}

/** Back and side walls, the mirror wall, the clock and a timber soffit band. */
function Walls({ layout }: { readonly layout: StandInLayout }): React.JSX.Element {
  const { hall } = layout;
  const halfW = hall.width / 2;
  const halfD = hall.depth / 2;
  const clockFace = useMemo(
    () => new MeshStandardMaterial({ color: new Color(CENTRE_COLOURS.plastic), roughness: 0.3 }),
    [],
  );
  return (
    <group>
      <Slab
        from={[-halfW, 0, -halfD - 0.3]}
        to={[halfW, hall.height, -halfD]}
        material={concreteMaterial()}
      />
      <Slab
        from={[-halfW - 0.3, 0, -halfD]}
        to={[-halfW, hall.height, halfD]}
        material={claddingMaterial()}
      />
      <Slab
        from={[halfW, 0, -halfD]}
        to={[halfW + 0.3, hall.height, halfD]}
        material={claddingMaterial()}
      />
      {/* The mirror wall behind the stretch zone and the cables. */}
      <Slab
        from={[-17.6, 0.15, -halfD + 0.01]}
        to={[-1.4, 2.4, -halfD + 0.04]}
        material={mirrorMaterial()}
        shadow={false}
      />
      <Slab
        from={[-17.7, 2.4, -halfD + 0.01]}
        to={[-1.3, 2.5, -halfD + 0.06]}
        material={finishMaterial('frame')}
        shadow={false}
      />
      {/* An accent band at eye height along the pool hall, the wayfinding stripe. */}
      <Slab
        from={[0.2, 1.9, -halfD + 0.01]}
        to={[halfW, 2.05, -halfD + 0.04]}
        material={finishMaterial('accent')}
        shadow={false}
      />
      {/* The pace clock over the pool. */}
      <mesh position={[10, 3.4, -halfD + 0.06]} rotation={[Math.PI / 2, 0, 0]} material={clockFace}>
        <cylinderGeometry args={[0.55, 0.55, 0.06, 32]} />
      </mesh>
      <mesh
        position={[10, 3.4, -halfD + 0.04]}
        rotation={[Math.PI / 2, 0, 0]}
        material={finishMaterial('frame')}
      >
        <cylinderGeometry args={[0.62, 0.62, 0.04, 32]} />
      </mesh>
      {/* Speakers in the gym's corners. */}
      {[-17.4, -1.8].map((x) => (
        <Slab
          key={`spk-${String(x)}`}
          from={[x - 0.2, 4.3, -halfD + 0.02]}
          to={[x + 0.2, 4.9, -halfD + 0.34]}
          material={finishMaterial('frame')}
        />
      ))}
    </group>
  );
}

/** One tree: a trunk and a crown of overlapping lobes, so it never reads as a ball on a stick. */
const CROWN_LOBES: readonly (readonly [number, number, number, number])[] = [
  [0, 3.3, 0, 1.25],
  [0.8, 3.0, 0.3, 0.95],
  [-0.7, 3.1, -0.2, 1.0],
  [0.2, 3.9, -0.5, 0.9],
  [-0.3, 2.7, 0.7, 0.8],
];

/**
 * Every tree as instances: one draw for the trunks and one per foliage
 * shade, however many trees line the park. Placed once, never per frame.
 */
function Trees({
  trees,
  trunk,
  foliage,
}: {
  readonly trees: readonly { x: number; z: number; s: number; turn: number }[];
  readonly trunk: Material;
  readonly foliage: readonly Material[];
}): React.JSX.Element {
  const trunks = useRef<InstancedMesh>(null);
  const lobes = useRef<(InstancedMesh | null)[]>([]);
  useLayoutEffect(() => {
    const m = new Matrix4();
    const q = new Quaternion();
    const counts = foliage.map(() => 0);
    trees.forEach((t, i) => {
      const base = new Matrix4().compose(
        new Vector3(t.x, 0, t.z),
        q.setFromEuler(new Euler(0, t.turn, 0)),
        new Vector3(t.s, t.s, t.s),
      );
      trunks.current?.setMatrixAt(
        i,
        m.copy(base).multiply(new Matrix4().makeTranslation(0, 1.3, 0)),
      );
      CROWN_LOBES.forEach(([x, y, z, r], k) => {
        const shade = (i + k) % foliage.length;
        const lobe = new Matrix4().compose(
          new Vector3(x, y, z),
          new Quaternion(),
          new Vector3(r, r, r),
        );
        const slot = counts[shade] ?? 0;
        lobes.current[shade]?.setMatrixAt(slot, m.copy(base).multiply(lobe));
        counts[shade] = slot + 1;
      });
    });
    if (trunks.current !== null) trunks.current.instanceMatrix.needsUpdate = true;
    lobes.current.forEach((mesh, shade) => {
      if (mesh === null) return;
      mesh.count = counts[shade] ?? 0;
      mesh.instanceMatrix.needsUpdate = true;
    });
  }, [trees, foliage]);
  const perShade = trees.length * CROWN_LOBES.length;
  return (
    <group>
      <instancedMesh ref={trunks} args={[undefined, trunk, trees.length]} castShadow>
        <cylinderGeometry args={[0.1, 0.17, 2.6, 8]} />
      </instancedMesh>
      {foliage.map((material, shade) => (
        <instancedMesh
          key={`shade-${String(shade)}`}
          ref={(mesh) => {
            lobes.current[shade] = mesh;
          }}
          args={[undefined, material, perShade]}
          castShadow
        >
          <icosahedronGeometry args={[1, 2]} />
        </instancedMesh>
      ))}
    </group>
  );
}

/** The park outside the glass: lawn, a path, a hedge, trees and the towers beyond. */
function Outside({ layout, night }: ShellProps): React.JSX.Element {
  const front = layout.hall.depth / 2;
  const trees = useMemo(() => {
    const out: { x: number; z: number; s: number; turn: number }[] = [];
    for (let i = 0; i < 16; i += 1) {
      const x = -36 + i * 4.8 + ((i * 37) % 7) * 0.5;
      const z = front + 10 + ((i * 53) % 5) * 1.8;
      out.push({ x, z, s: 0.85 + ((i * 29) % 5) * 0.1, turn: i * 1.7 });
    }
    return out;
  }, [front]);
  const towers = useMemo(() => {
    const out: { x: number; w: number; h: number; d: number }[] = [];
    for (let i = 0; i < 12; i += 1) {
      out.push({ x: -70 + i * 13, w: 9 + (i % 3) * 3, h: 30 + ((i * 41) % 7) * 9, d: 9 });
    }
    return out;
  }, []);
  const trunk = finishMaterial('frame');
  const towerMaterial = useMemo(() => {
    const map = facade(night).clone();
    map.repeat.set(2, 6);
    map.needsUpdate = true;
    return new MeshStandardMaterial({
      map,
      roughness: 0.35,
      metalness: 0.4,
      emissiveMap: night ? map : null,
      emissive: new Color(night ? '#ffffff' : '#000000'),
      emissiveIntensity: night ? 0.9 : 0,
    });
  }, [night]);
  const foliage = useMemo(
    () => [
      new MeshStandardMaterial({ color: new Color('#4d7a44'), roughness: 0.9 }),
      new MeshStandardMaterial({ color: new Color('#5f8a4c'), roughness: 0.9 }),
      new MeshStandardMaterial({ color: new Color('#3f6a3c'), roughness: 0.9 }),
    ],
    [],
  );
  const hedge = foliage[2] ?? trunk;
  return (
    <group>
      <mesh
        position={[0, -0.05, front + 40]}
        rotation={[-Math.PI / 2, 0, 0]}
        material={lawnMaterial()}
        receiveShadow
      >
        <planeGeometry args={[200, 80]} />
      </mesh>
      <Slab
        from={[-100, -0.04, front + 0.2]}
        to={[100, 0.0, front + 4]}
        material={deckMaterial()}
      />
      <Slab from={[-60, 0, front + 4.4]} to={[-4, 0.9, front + 5.3]} material={hedge} />
      <Slab from={[4, 0, front + 4.4]} to={[60, 0.9, front + 5.3]} material={hedge} />
      <Trees trees={trees} trunk={trunk} foliage={foliage} />
      {towers.map((t, i) => (
        <mesh
          key={`tw-${String(i)}`}
          position={[t.x, t.h / 2, front + 72]}
          material={towerMaterial}
        >
          <boxGeometry args={[t.w, t.h, t.d]} />
        </mesh>
      ))}
    </group>
  );
}

export function SportsCentreShell({ layout, night }: ShellProps): React.JSX.Element {
  const { hall, partitionX } = layout;
  const halfW = hall.width / 2;
  const halfD = hall.depth / 2;
  return (
    <MergeStatic>
      <mesh
        position={[(-halfW + partitionX) / 2, 0.001, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        material={gymFloorMaterial(halfW + partitionX, hall.depth)}
        receiveShadow
      >
        <planeGeometry args={[halfW + partitionX, hall.depth]} />
      </mesh>
      <Slab
        from={[-halfW, -0.3, -halfD]}
        to={[partitionX, -0.001, halfD]}
        material={concreteMaterial()}
        shadow={false}
      />
      <Deck layout={layout} />
      <PoolTank layout={layout} night={night} />
      <Walls layout={layout} />
      <Partition layout={layout} />
      <Glazing layout={layout} />
      <Ceiling layout={layout} night={night} />
      <Outside layout={layout} night={night} />
    </MergeStatic>
  );
}
