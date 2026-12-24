/**
 * The interior kit's floors: real, lit, textured surfaces with a sheen.
 *
 * Every room on the kit is laid in the material its style gives its floor
 * kind (`interior/styles.ts`), from the generated maps in
 * `floorTextures.ts`. Rooms laid in the same material share one mesh and
 * one draw call. The UVs are world metres, so a board is the same size in a
 * cupboard and in a hall, and two rooms in oak meet without a seam.
 */

import { useEffect, useMemo } from 'react';
import { useThree } from '@react-three/fiber';
import { BufferAttribute, BufferGeometry, MeshStandardMaterial } from 'three';
import type { PbrSetId } from '@roomate/content';
import { useAnisotropy, usePbrSet } from '../render/foundation/hooks.ts';
import { wearPbr } from '../render/foundation/pbr.ts';
import {
  FLOOR_SURFACES,
  INTERIOR_TEXTURES,
  floorSurfaceOf,
  type FloorSurface,
  type InteriorRoomDef,
  type InteriorStyle,
} from '@roomate/content';
import { DRAWN } from './drawOrder.ts';
import { floorMap, floorSpan } from './floorTextures.ts';
import { dressInterior } from './interiorTextures.ts';
import { createRoomEnvironment } from './lighting/roomEnvironment.ts';

/** How much of the room a polished floor gives back. A sheen, not a mirror. */
const REFLECTION = 0.3;
/** Rough enough that a bulb a metre off spreads into the floor instead of showing in it. */
const LAMPLIT_ROUGHNESS = 0.68;
/** The same for a surface whose roughness is a picture: how many times over it is read. */
const LAMPLIT_SCALE = 4;
/** Just over the slab, under every decal that lies on the floor. */
const FLOOR_Y = 0.001;

/** One flat quad per room, with UVs in the material's own span of metres. */
function floorGeometry(
  rooms: readonly InteriorRoomDef[],
  span: number,
  alongX: boolean,
): BufferGeometry {
  const positions = new Float32Array(rooms.length * 12);
  const uvs = new Float32Array(rooms.length * 8);
  const normals = new Float32Array(rooms.length * 12);
  const index: number[] = [];
  rooms.forEach((room, r) => {
    const corners: readonly (readonly [number, number])[] = [
      [room.x[0], room.z[0]],
      [room.x[1], room.z[0]],
      [room.x[1], room.z[1]],
      [room.x[0], room.z[1]],
    ];
    corners.forEach(([x, z], c) => {
      positions.set([x, FLOOR_Y, z], r * 12 + c * 3);
      normals.set([0, 1, 0], r * 12 + c * 3);
      // Boards run east to west, as the flat's always have: along x. The
      // generated map draws its boards up the image, a real set across it.
      uvs.set(alongX ? [x / span, z / span] : [z / span, x / span], r * 8 + c * 2);
    });
    const o = r * 4;
    index.push(o, o + 2, o + 1, o, o + 3, o + 2);
  });
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new BufferAttribute(normals, 3));
  geometry.setAttribute('uv', new BufferAttribute(uvs, 2));
  geometry.setIndex(index);
  return geometry;
}

/** The rooms with their floors run on past the outer walls on the lens's two sides, `by` metres. */
export function runOn(rooms: readonly InteriorRoomDef[], by: number): readonly InteriorRoomDef[] {
  const east = Math.max(...rooms.map((room) => room.x[1]));
  const south = Math.max(...rooms.map((room) => room.z[1]));
  return rooms.map((room) => ({
    ...room,
    x: [room.x[0], room.x[1] === east ? east + by : room.x[1]],
    z: [room.z[0], room.z[1] === south ? south + by : room.z[1]],
  }));
}

export interface InteriorFloorsProps {
  /** Metres the floors run on past the south and east walls, which the low camera stands beyond. */
  readonly past?: number;
  readonly rooms: readonly InteriorRoomDef[];
  readonly style: InteriorStyle;
  /**
   * Lit by lamps in the room (`InteriorDef.light`): stone and tile give back
   * a sheen, not a hard white spark under every bulb.
   */
  readonly lamplit?: boolean;
}

export function InteriorFloors({
  rooms,
  style,
  lamplit = false,
  past = 0,
}: InteriorFloorsProps): React.JSX.Element {
  const gl = useThree((state) => state.gl);
  /* Never disposed here: one picture is kept per renderer, and the raccoons and the furniture wear it too. */
  const environment = useMemo(() => createRoomEnvironment(gl), [gl]);

  const meshes = useMemo(() => {
    const bySurface = new Map<FloorSurface, InteriorRoomDef[]>();
    for (const room of runOn(rooms, past)) {
      const surface = floorSurfaceOf(style, room);
      bySurface.set(surface, [...(bySurface.get(surface) ?? []), room]);
    }
    return [...bySurface].map(([surface, laid]) => {
      const def = FLOOR_SURFACES[surface];
      const material = new MeshStandardMaterial({
        map: floorMap(surface),
        roughness: lamplit ? Math.max(LAMPLIT_ROUGHNESS, def.roughness) : def.roughness,
        metalness: 0,
        envMap: environment,
        envMapIntensity: REFLECTION * (1 - def.roughness),
      });
      if (def.pbr !== undefined && def.set === undefined) dressInterior(material, def.pbr);
      /* A baked set tiles itself (`wearPbr`), so its UVs are plain metres. */
      const span =
        def.set !== undefined
          ? 1
          : def.pbr === undefined
            ? floorSpan(def)
            : INTERIOR_TEXTURES[def.pbr].metres;
      return {
        surface,
        set: def.set,
        geometry: floorGeometry(laid, span, def.pbr !== undefined || def.set !== undefined),
        material,
      };
    });
  }, [rooms, style, environment, lamplit, past]);

  useEffect(
    () => () =>
      meshes.forEach((mesh) => {
        mesh.geometry.dispose();
        mesh.material.dispose();
      }),
    [meshes],
  );

  return (
    <group>
      {meshes.map((mesh) => (
        <mesh
          key={mesh.surface}
          geometry={mesh.geometry}
          material={mesh.material}
          renderOrder={DRAWN.floor}
          receiveShadow
        >
          {mesh.set === undefined ? null : (
            <WearSet material={mesh.material} set={mesh.set} lamplit={lamplit} />
          )}
        </mesh>
      ))}
    </group>
  );
}

/**
 * Puts a baked PBR set on a floor once its maps arrive. Until then the floor
 * keeps its generated pattern: plainer for a moment, never blank.
 */
function WearSet({
  material,
  set,
  lamplit,
}: {
  readonly material: MeshStandardMaterial;
  readonly set: PbrSetId;
  readonly lamplit: boolean;
}): null {
  const maps = usePbrSet(set);
  const anisotropy = useAnisotropy();
  useEffect(() => {
    if (maps === null) return;
    wearPbr(material, set, maps, { metres: [1, 1], anisotropy });
    if (lamplit) material.roughness = LAMPLIT_SCALE;
  }, [material, set, maps, anisotropy, lamplit]);
  return null;
}
