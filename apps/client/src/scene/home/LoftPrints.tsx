/**
 * The living room's printed surfaces: the knotted rug's pattern and the
 * portrait over the fire, cut from one sheet of our own
 * (`tools/textures/bake-home.ts`), so both cost one draw and one download.
 */

import { useEffect, useMemo, useState } from 'react';
import {
  BufferAttribute,
  BufferGeometry,
  Matrix4,
  MeshStandardMaterial,
  SRGBColorSpace,
  type Texture,
  TextureLoader,
  Vector3,
} from 'three';
import type { InteriorObjectDef } from '@roomate/content';
import { useAnisotropy } from '../../render/foundation/hooks.ts';
import { PORTRAIT } from '../props/kinds/loft/hearth.ts';

const SHEET_URL = '/assets/backdrops/loft-living-prints.webp';
/** The sheet and the two pictures on it, in its own pixels (`RUG_SHEET` in the baker). */
const SHEET = { width: 1280, height: 1536 } as const;
const RUG = { left: 0, top: 0, width: 1280, height: 1024 } as const;
const FACE = { left: 0, top: 1040, width: 384, height: 480 } as const;

type Picture = typeof RUG | typeof FACE;

interface Laid {
  readonly picture: Picture;
  /** From a unit square, middle at the origin, facing +z, to where it lies. */
  readonly matrix: Matrix4;
}

function laidOn(object: InteriorObjectDef): Laid | null {
  const stand = new Matrix4()
    .makeRotationY((object.rotation * Math.PI) / 180)
    .setPosition(object.x, object.elevation ?? 0, object.z);
  if (object.look !== 'loft') return null;
  if (object.kind === 'rug') {
    const flat = new Matrix4()
      .makeRotationX(-Math.PI / 2)
      .setPosition(0, 0.0135, 0)
      .scale(new Vector3(object.width, object.depth, 1));
    return { picture: RUG, matrix: stand.multiply(flat) };
  }
  if (object.kind === 'fireplace') {
    const hung = new Matrix4()
      .makeRotationZ(PORTRAIT.tilt)
      .setPosition(0, PORTRAIT.y, object.depth / 2 + 0.012)
      .scale(new Vector3(PORTRAIT.width + 0.02, PORTRAIT.height + 0.02, 1));
    return { picture: FACE, matrix: stand.multiply(hung) };
  }
  return null;
}

function printGeometry(laid: readonly Laid[]): BufferGeometry {
  const positions = new Float32Array(laid.length * 18);
  const normals = new Float32Array(laid.length * 18);
  const uvs = new Float32Array(laid.length * 12);
  const p = new Vector3();
  laid.forEach(({ picture, matrix }, i) => {
    const n = new Vector3(0, 0, 1).transformDirection(matrix);
    const corners = [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 0],
      [1, 1],
      [0, 1],
    ] as const;
    corners.forEach(([u, v], c) => {
      const at = i * 6 + c;
      p.set(u - 0.5, v - 0.5, 0).applyMatrix4(matrix);
      positions.set([p.x, p.y, p.z], at * 3);
      normals.set([n.x, n.y, n.z], at * 3);
      uvs.set(
        [
          (picture.left + u * picture.width) / SHEET.width,
          1 - (picture.top + (1 - v) * picture.height) / SHEET.height,
        ],
        at * 2,
      );
    });
  });
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new BufferAttribute(normals, 3));
  geometry.setAttribute('uv', new BufferAttribute(uvs, 2));
  return geometry;
}

export function LoftPrints({
  objects,
}: {
  readonly objects: readonly InteriorObjectDef[];
}): React.JSX.Element | null {
  const laid = useMemo(() => objects.map(laidOn).filter((one) => one !== null), [objects]);
  const geometry = useMemo(() => printGeometry(laid), [laid]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  const anisotropy = useAnisotropy();
  const [sheet, setSheet] = useState<Texture | null>(null);
  const wanted = laid.length > 0;
  useEffect(() => {
    if (!wanted) return undefined;
    let live = true;
    const texture = new TextureLoader().load(SHEET_URL, (loaded) => {
      if (live) setSheet(loaded);
    });
    texture.colorSpace = SRGBColorSpace;
    texture.anisotropy = anisotropy;
    return () => {
      live = false;
      texture.dispose();
      setSheet(null);
    };
  }, [wanted, anisotropy]);
  const material = useMemo(() => new MeshStandardMaterial({ roughness: 0.94, metalness: 0 }), []);
  useEffect(() => () => material.dispose(), [material]);
  useEffect(() => {
    material.map = sheet;
    material.needsUpdate = true;
  }, [material, sheet]);
  if (sheet === null || !wanted) return null;
  return <mesh name="loft-prints" geometry={geometry} material={material} receiveShadow />;
}
