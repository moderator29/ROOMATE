/**
 * What goes past the window between stations: the line itself, the masts
 * and their wires, a fence, trees and the city's blocks either side, in the
 * sun. The train stands still in the scene, so all of it slides by `runM`
 * (`trainRideAt`): near things fly past and the far blocks drift, which is
 * the parallax a real window has.
 *
 * Each moving layer is one tile repeated end to end, so it can be wrapped
 * by its own length without a seam. Where the station is in sight, nothing
 * of the lineside is drawn over it: every piece inside the station's
 * footprint, as far as it has slid, is hidden.
 */

import { useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import {
  BoxGeometry,
  CylinderGeometry,
  IcosahedronGeometry,
  Matrix4,
  MeshStandardMaterial,
  Quaternion,
  Vector3,
  type Group,
  type InstancedMesh,
} from 'three';
import { HERO_RAIL_TRACK, RIVERSIDE_CENTRAL } from '@roomate/content';
import { towerBoxes } from '@roomate/world';
import { CityTowers } from '../../city/CityTowers.tsx';
import { UNIT_BOX } from '../parts.tsx';
import { RAIL_TOP } from '../Platforms.tsx';
import { hash2 } from '../railTextures.ts';
import { tower } from '../stationCity.ts';
import type { StationMaterials } from '../stationMaterials.ts';
import { SHADOW_REACH } from './rideSun.ts';
import { REACH, STATION_HALF_LENGTH, STRIP_CUTS, stripLengths } from './stripLengths.ts';

const P = RIVERSIDE_CENTRAL.platforms;
const TRACK_Z = HERO_RAIL_TRACK.trackZ;
/** The other line beside ours, running the other way. */
const OTHER_Z = TRACK_Z + 4.1;
const BED = RAIL_TOP - 0.35;

/** The near layer (masts, fence posts, trees) and the blocks: tile lengths in metres. */
const NEAR_TILE = 360;
const BLOCK_TILE = 640;

interface Placed {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly sx: number;
  readonly sy: number;
  readonly sz: number;
}

/** One tile of near things: masts on the far side, fence posts, trees in the cess. */
function nearTile(): {
  masts: Placed[];
  arms: Placed[];
  posts: Placed[];
  trunks: Placed[];
  crowns: Placed[];
} {
  const out = {
    masts: [] as Placed[],
    arms: [] as Placed[],
    posts: [] as Placed[],
    trunks: [] as Placed[],
    crowns: [] as Placed[],
  };
  for (let x = 0; x < NEAR_TILE; x += 45) {
    out.masts.push({ x, y: BED + 3.4, z: OTHER_Z + 2.6, sx: 0.22, sy: 6.8, sz: 0.22 });
    out.arms.push({
      x,
      y: BED + 6.4,
      z: (TRACK_Z + OTHER_Z) / 2 + 1.1,
      sx: 0.12,
      sy: 0.12,
      sz: 6.4,
    });
  }
  for (let x = 0; x < NEAR_TILE; x += 3) {
    for (const z of [TRACK_Z - 5.2, OTHER_Z + 5.6]) {
      out.posts.push({ x, y: BED + 0.7, z, sx: 0.08, sy: 1.4, sz: 0.08 });
    }
  }
  let i = 0;
  for (let x = 4; x < NEAR_TILE; x += 7 + hash2(i, 3, 41) * 14) {
    for (const side of [-1, 1] as const) {
      if (hash2(i, side + 5, 41) < 0.25) continue;
      const out1 = 13 + hash2(i, side + 9, 41) * 24;
      const z = side < 0 ? TRACK_Z - out1 : OTHER_Z + out1;
      const tall = 4.5 + hash2(i, side + 13, 41) * 5;
      const wide = 2.4 + hash2(i, side + 17, 41) * 2.2;
      out.trunks.push({ x, y: BED + tall * 0.3, z, sx: 0.32, sy: tall * 0.6, sz: 0.32 });
      /* Three overlapping masses, not one ball: a crown with a silhouette. */
      out.crowns.push({ x, y: BED + tall * 0.72, z, sx: wide, sy: wide * 1.05, sz: wide });
      out.crowns.push({
        x: x + wide * 0.32,
        y: BED + tall * 0.62,
        z: z + wide * 0.2,
        sx: wide * 0.72,
        sy: wide * 0.68,
        sz: wide * 0.72,
      });
      out.crowns.push({
        x: x - wide * 0.3,
        y: BED + tall * 0.86,
        z: z - wide * 0.18,
        sx: wide * 0.66,
        sy: wide * 0.7,
        sz: wide * 0.66,
      });
    }
    i += 1;
  }
  return out;
}

/** One tile of blocks either side, in the station quarter's own facades. */
function blockTile(): ReturnType<typeof towerBoxes>[number][] {
  const out: ReturnType<typeof towerBoxes>[number][] = [];
  let i = 400;
  for (const side of [-1, 1] as const) {
    let x = 0;
    while (x < BLOCK_TILE) {
      const w = 20 + Math.round(hash2(i, 1, 9) * 22);
      const gap = 4 + hash2(i, 4, 9) * 30;
      const back = 48 + hash2(i, 5, 9) * 40;
      const z = side < 0 ? TRACK_Z - back : OTHER_Z + back;
      out.push(
        ...towerBoxes(
          tower(
            {
              x: x + w / 2,
              z,
              w,
              d: 18 + hash2(i, 6, 9) * 10,
              storeys: 4 + Math.round(hash2(i, 2, 9) * 9),
              street: false,
            },
            i,
          ),
        ),
      );
      x += w + gap;
      i += 1;
    }
  }
  return out;
}

const MATRIX = new Matrix4();
const TURN = new Quaternion();
const AT = new Vector3();
const SIZE = new Vector3();

/**
 * Lays a tile's pieces out in copies along the line, wrapped by `run`, hiding
 * any over the station. Those that can shade something come first, and the
 * sun is only shown those (`shadedByNear`).
 */
export function layOut(
  mesh: InstancedMesh | null,
  pieces: readonly Placed[],
  tile: number,
  run: number,
  hide: (x: number) => boolean,
): void {
  if (mesh === null) return;
  const copies = Math.ceil((2 * REACH) / tile) + 1;
  const slide = -(((run % tile) + tile) % tile);
  let n = 0;
  for (const close of [true, false]) {
    for (let c = 0; c < copies; c += 1) {
      const base = -REACH + c * tile + slide;
      for (const p of pieces) {
        const x = base + p.x;
        if (x < -REACH || x > REACH || Math.abs(x) <= SHADOW_REACH !== close || hide(x)) continue;
        MATRIX.compose(AT.set(x, p.y, p.z), TURN, SIZE.set(p.sx, p.sy, p.sz));
        mesh.setMatrixAt(n, MATRIX);
        n += 1;
      }
    }
    if (close) mesh.userData['shading'] = n;
  }
  mesh.count = n;
  mesh.instanceMatrix.needsUpdate = true;
}

/** Into the sun's picture go only the pieces that can shade something; into his go all of them. */
export function shadedByNear(mesh: InstancedMesh | null): void {
  if (mesh === null) return;
  let all = 0;
  mesh.onBeforeShadow = (): void => {
    all = mesh.count;
    mesh.count = Number(mesh.userData['shading'] ?? all);
  };
  mesh.onAfterShadow = (): void => {
    mesh.count = all;
  };
}

function capacity(pieces: readonly Placed[], tile: number): number {
  return pieces.length * (Math.ceil((2 * REACH) / tile) + 1);
}

export interface LinesideFrame {
  /** Metres run: the scenery slides by this. */
  readonly runM: number;
  /** Where the station's middle is along the line, or null with no station in sight. */
  readonly stationX: number | null;
}

/** Each length runs a little into the next, metres, and has no ends: they showed as dots across the grass. */
const LAP = 0.02;
export const OPEN_ENDED = new BoxGeometry(1, 1, 1);
/* A box's first two sides are the ones that face along it, two triangles each. */
OPEN_ENDED.setIndex([...(OPEN_ENDED.index?.array ?? [])].slice(12));

/** A strip along the line, cut away where the station stands. */
function Strip({
  y,
  z,
  height,
  depth,
  material,
  frame,
}: {
  readonly y: number;
  readonly z: number;
  readonly height: number;
  readonly depth: number;
  readonly material: MeshStandardMaterial;
  readonly frame: { readonly current: LinesideFrame };
}): React.JSX.Element {
  const ref = useRef<InstancedMesh>(null);
  const was = useRef<number | null | undefined>(undefined);
  useFrame(() => {
    const mesh = ref.current;
    const { stationX } = frame.current;
    if (mesh === null || was.current === stationX) return;
    was.current = stationX;
    const lengths = stripLengths(stationX);
    lengths.forEach(([from, to], i) => {
      AT.set((from + to) / 2, y, z);
      mesh.setMatrixAt(i, MATRIX.compose(AT, TURN, SIZE.set(to - from + LAP, height, depth)));
    });
    mesh.count = lengths.length;
    mesh.instanceMatrix.needsUpdate = true;
  });
  return (
    <instancedMesh
      ref={ref}
      args={[OPEN_ENDED, material, STRIP_CUTS.length + 1]}
      frustumCulled={false}
      receiveShadow
    />
  );
}

export function Lineside({
  frame,
  materials: m,
  hour,
}: {
  readonly frame: { readonly current: LinesideFrame };
  readonly materials: StationMaterials;
  readonly hour: number;
}): React.JSX.Element {
  const near = useMemo(nearTile, []);
  const blocks = useMemo(blockTile, []);
  const crown = useMemo(() => new IcosahedronGeometry(0.5, 3), []);
  const trunk = useMemo(() => new CylinderGeometry(0.5, 0.5, 1, 6), []);
  const paint = useMemo(
    () => ({
      grass: new MeshStandardMaterial({ color: '#7f9c55', roughness: 0.95 }),
      ballast: new MeshStandardMaterial({ color: '#7a756c', roughness: 1 }),
      rail: new MeshStandardMaterial({ color: '#9a9ca0', roughness: 0.35, metalness: 0.7 }),
      wire: new MeshStandardMaterial({ color: '#2e3134', roughness: 0.6 }),
      leaf: new MeshStandardMaterial({ color: '#5f8a43', roughness: 0.9 }),
    }),
    [],
  );
  useLayoutEffect(
    () => () => {
      crown.dispose();
      trunk.dispose();
      for (const material of Object.values(paint)) material.dispose();
    },
    [crown, trunk, paint],
  );

  const meshes = {
    masts: useRef<InstancedMesh>(null),
    arms: useRef<InstancedMesh>(null),
    posts: useRef<InstancedMesh>(null),
    trunks: useRef<InstancedMesh>(null),
    crowns: useRef<InstancedMesh>(null),
    sleepers: useRef<InstancedMesh>(null),
  };
  const sleepers = useMemo<Placed[]>(
    () =>
      [TRACK_Z, OTHER_Z].flatMap((z) =>
        Array.from({ length: 10 }, (_, i) => ({
          x: i * 0.65,
          y: RAIL_TOP - 0.22,
          z,
          sx: 0.26,
          sy: 0.16,
          sz: 2.6,
        })),
      ),
    [],
  );
  const towers = useRef<Group>(null);

  const { masts, trunks, crowns } = meshes;
  useLayoutEffect(() => {
    for (const shading of [masts, trunks, crowns]) shadedByNear(shading.current);
  }, [masts, trunks, crowns]);

  useFrame(() => {
    const { runM, stationX } = frame.current;
    const hide = (x: number): boolean =>
      stationX !== null && Math.abs(x - stationX) < STATION_HALF_LENGTH;
    layOut(meshes.masts.current, near.masts, NEAR_TILE, runM, hide);
    layOut(meshes.arms.current, near.arms, NEAR_TILE, runM, hide);
    layOut(meshes.posts.current, near.posts, NEAR_TILE, runM, hide);
    layOut(meshes.trunks.current, near.trunks, NEAR_TILE, runM, hide);
    layOut(meshes.crowns.current, near.crowns, NEAR_TILE, runM, hide);
    layOut(meshes.sleepers.current, sleepers, 6.5, runM, hide);
    const g = towers.current;
    if (g !== null) {
      /* The blocks are three tiles; they only show with the station out of sight. */
      g.visible = stationX === null;
      g.position.x = -BLOCK_TILE * 1.5 - (((runM % BLOCK_TILE) + BLOCK_TILE) % BLOCK_TILE);
    }
  });

  const tiles = useMemo(
    () =>
      [0, 1, 2, 3].flatMap((c) =>
        blocks.map((box) => ({
          ...box,
          minX: box.minX + c * BLOCK_TILE,
          maxX: box.maxX + c * BLOCK_TILE,
        })),
      ),
    [blocks],
  );

  return (
    <group>
      <Strip
        y={BED - 0.6}
        z={TRACK_Z}
        height={1}
        depth={1600}
        material={paint.grass}
        frame={frame}
      />
      <Strip
        y={BED + 0.1}
        z={(TRACK_Z + OTHER_Z) / 2}
        height={0.32}
        depth={8.6}
        material={paint.ballast}
        frame={frame}
      />
      {[TRACK_Z, OTHER_Z].flatMap((z) =>
        [-1, 1].map((side) => (
          <Strip
            key={`${z}:${side}`}
            y={RAIL_TOP - 0.075}
            z={z + (side * (P.gauge + 0.07)) / 2}
            height={0.15}
            depth={0.07}
            material={paint.rail}
            frame={frame}
          />
        )),
      )}
      {/* The contact wire over our line, and the fence rails either side. */}
      <Strip
        y={BED + 5.9}
        z={TRACK_Z}
        height={0.03}
        depth={0.03}
        material={paint.wire}
        frame={frame}
      />
      <Strip
        y={BED + 5.9}
        z={OTHER_Z}
        height={0.03}
        depth={0.03}
        material={paint.wire}
        frame={frame}
      />
      {[TRACK_Z - 5.2, OTHER_Z + 5.6].map((z) => (
        <Strip
          key={`fence${z}`}
          y={BED + 1.25}
          z={z}
          height={0.06}
          depth={0.05}
          material={m.steel}
          frame={frame}
        />
      ))}
      <instancedMesh
        ref={meshes.sleepers}
        args={[UNIT_BOX, m.sleeper, capacity(sleepers, 6.5)]}
        frustumCulled={false}
        receiveShadow
      />
      <instancedMesh
        ref={meshes.masts}
        args={[UNIT_BOX, m.steel, capacity(near.masts, NEAR_TILE)]}
        frustumCulled={false}
        castShadow
      />
      <instancedMesh
        ref={meshes.arms}
        args={[UNIT_BOX, m.steel, capacity(near.arms, NEAR_TILE)]}
        frustumCulled={false}
      />
      <instancedMesh
        ref={meshes.posts}
        args={[UNIT_BOX, m.steel, capacity(near.posts, NEAR_TILE)]}
        frustumCulled={false}
      />
      <instancedMesh
        ref={meshes.trunks}
        args={[trunk, m.bark, capacity(near.trunks, NEAR_TILE)]}
        frustumCulled={false}
        castShadow
      />
      <instancedMesh
        ref={meshes.crowns}
        args={[crown, paint.leaf, capacity(near.crowns, NEAR_TILE)]}
        frustumCulled={false}
        castShadow
      />
      <group ref={towers}>
        <CityTowers
          boxes={tiles}
          night={hour >= 19 || hour < 6 ? 1 : 0}
          shadows={false}
          hour={hour}
        />
      </group>
    </group>
  );
}
