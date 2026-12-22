/**
 * What hangs in the frames: photographs of the game's own places.
 *
 * A frame used to hold three coloured bands or a print model of arches. Now
 * every picture in an interior is a snapshot from around town (the lake, the
 * station, the Row at night), cut from one small sheet of eight. All the
 * pictures of a room are one mesh with one material, so however many frames
 * a home hangs they cost a single draw and one 56 KB download, fetched after
 * the room is up. Until it arrives the frames show their paper mounts.
 *
 * The frame itself is built with the room (`props/kinds/walls.ts`); this
 * only lays the photograph on its mount.
 */

import { useEffect, useMemo, useState } from 'react';
import {
  BufferAttribute,
  BufferGeometry,
  Matrix4,
  MeshLambertMaterial,
  SRGBColorSpace,
  type Texture,
  TextureLoader,
  Vector3,
} from 'three';
import { isPhotoFrame, type InteriorObjectDef } from '@roomate/content';
import { fadeNearCamera } from './camera/wallFade.ts';
import { pictureMount } from './props/kinds/walls.ts';

const ART_URL = '/assets/backdrops/wall-art.webp';
/** The sheet: four across, two down. */
const COLUMNS = 4;
const ROWS = 2;
export const ART_COUNT = COLUMNS * ROWS;
/** A tile's own shape, width over height: a frame of another shape crops it, never stretches it. */
const TILE_ASPECT = 256 / 320;
const DEG = Math.PI / 180;

/** Which photograph a frame holds. Stable: the same wall always hangs the same one. */
export function artIndexFor(id: string): number {
  let hash = 0;
  for (let i = 0; i < id.length; i += 1) hash = (hash * 31 + id.charCodeAt(i)) % 100_003;
  return hash % ART_COUNT;
}

/** The part of a tile a frame of this shape shows, as [u0, v0, u1, v1] on the sheet. */
function tileWindow(index: number, aspect: number): readonly [number, number, number, number] {
  const column = index % COLUMNS;
  const row = Math.floor(index / COLUMNS);
  const wide = Math.min(1, aspect / TILE_ASPECT);
  const tall = Math.min(1, TILE_ASPECT / aspect);
  const u0 = (column + (1 - wide) / 2) / COLUMNS;
  const v1 = 1 - (row + (1 - tall) / 2) / ROWS;
  return [u0, v1 - tall / ROWS, u0 + wide / COLUMNS, v1];
}

function artGeometry(pictures: readonly InteriorObjectDef[]): BufferGeometry {
  const positions = new Float32Array(pictures.length * 18);
  const normals = new Float32Array(pictures.length * 18);
  const uvs = new Float32Array(pictures.length * 12);
  const world = new Matrix4();
  const point = new Vector3();
  const normal = new Vector3();
  pictures.forEach((picture, at) => {
    const mount = pictureMount(picture);
    world
      .makeRotationY(picture.rotation * DEG)
      .setPosition(picture.x, picture.elevation ?? 0, picture.z);
    const [u0, v0, u1, v1] = tileWindow(artIndexFor(picture.id), mount.width / mount.height);
    const x = mount.width / 2;
    const y = mount.height / 2;
    const corners: readonly (readonly [number, number, number, number])[] = [
      [-x, -y, u0, v0],
      [x, -y, u1, v0],
      [x, y, u1, v1],
      [-x, -y, u0, v0],
      [x, y, u1, v1],
      [-x, y, u0, v1],
    ];
    normal.set(0, 0, 1).transformDirection(world);
    corners.forEach(([cx, cy, u, v], corner) => {
      point.set(cx, mount.y + cy, mount.face).applyMatrix4(world);
      const index = at * 6 + corner;
      positions.set([point.x, point.y, point.z], index * 3);
      normals.set([normal.x, normal.y, normal.z], index * 3);
      uvs.set([u, v], index * 2);
    });
  });
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new BufferAttribute(normals, 3));
  geometry.setAttribute('uv', new BufferAttribute(uvs, 2));
  return geometry;
}

export function WallArt({
  objects,
}: {
  /** The interior's objects as drawn: a picture on a cut wall is already gone. */
  readonly objects: readonly InteriorObjectDef[];
}): React.JSX.Element | null {
  const pictures = useMemo(() => objects.filter(isPhotoFrame), [objects]);
  const geometry = useMemo(
    () => (pictures.length === 0 ? null : artGeometry(pictures)),
    [pictures],
  );
  useEffect(() => () => geometry?.dispose(), [geometry]);

  const hung = pictures.length > 0;
  const [sheet, setSheet] = useState<Texture | null>(null);
  useEffect(() => {
    if (!hung) return undefined;
    let live = true;
    const loading = new TextureLoader().load(ART_URL, (texture) => {
      if (!live) return;
      texture.colorSpace = SRGBColorSpace;
      setSheet(texture);
    });
    return () => {
      live = false;
      loading.dispose();
      setSheet(null);
    };
  }, [hung]);

  /*
   * The photographs fade with the wall they hang on (`docs/team/camera-contract.md`,
   * rule 2): the frames are merged into the wall meshes and take the shared
   * fade, so the pictures in them must, or they would hang in the air.
   */
  const material = useMemo(() => {
    const made = new MeshLambertMaterial();
    fadeNearCamera(made);
    return made;
  }, []);
  useEffect(() => () => material.dispose(), [material]);
  useEffect(() => {
    material.map = sheet;
    material.needsUpdate = true;
  }, [material, sheet]);

  if (geometry === null || sheet === null) return null;
  return <mesh name="wall-art" geometry={geometry} material={material} receiveShadow />;
}
