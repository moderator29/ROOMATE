/**
 * The living room's printed surfaces: the tufted rug, the jute mats, the
 * portrait over the fire, the kitchen's runner and the note on the ladder, cut from one sheet of
 * our own (`tools/textures/bake-home.ts`), so they all cost one draw and one
 * download.
 *
 * A rug has a thickness. Its field stands a pile's height off the boards and
 * its edge rolls down to them, a little uneven, the way cut wool is; the
 * foot of that edge is in its own shade.
 */

import { useEffect, useMemo, useState } from 'react';
import {
  BufferAttribute,
  BufferGeometry,
  Matrix4,
  MeshStandardMaterial,
  NoColorSpace,
  SRGBColorSpace,
  type Texture,
  TextureLoader,
  Vector3,
} from 'three';
import type { InteriorObjectDef } from '@roomate/content';
import { useAnisotropy } from '../../render/foundation/hooks.ts';
import { PORTRAIT } from '../props/kinds/loft/hearth.ts';

const SHEET_URL = '/assets/backdrops/loft-living-prints.webp';
/** How the wool and the jute lie, for the light. */
const RELIEF_URL = '/assets/backdrops/loft-living-prints-normal.webp';
/** The sheet and the pictures on it, in its own pixels (`RUG_SHEET` in the baker). */
const SHEET = { width: 1408, height: 2048 } as const;
interface Picture {
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
}
const RUG: Picture = { left: 0, top: 0, width: 1408, height: 972 };
/** A length of the same wool, cut for a passage. */
const RUNNER: Picture = { left: 0, top: 270, width: 1408, height: 430 };
/** The kitchen's striped cotton. */
const FLATWEAVE: Picture = { left: 0, top: 1636, width: 1408, height: 408 };
const FACE: Picture = { left: 0, top: 984, width: 384, height: 480 };
const MAT: Picture = { left: 396, top: 984, width: 640, height: 640 };
const NOTE: Picture = { left: 1048, top: 984, width: 352, height: 440 };

/** A pile's height, how far its edge rolls out, and how uneven that edge is. Metres. */
interface Pile {
  readonly tall: number;
  readonly roll: number;
  readonly stray: number;
}
const WOOL: Pile = { tall: 0.0215, roll: 0.02, stray: 0.0045 };
const JUTE: Pile = { tall: 0.012, roll: 0.007, stray: 0.0015 };
/** Metres of edge to a segment. */
const STEP = 0.07;

interface Laid {
  readonly picture: Picture;
  /** From a unit square, middle at the origin, facing +z, to where it lies. */
  readonly matrix: Matrix4;
  readonly pile?: Pile;
}

/** What is on the floor by name; anything else is the big rug. */
const LAID: Readonly<Record<string, { readonly picture: Picture; readonly pile: Pile }>> = {
  'loft/mat': { picture: MAT, pile: JUTE },
  'loft/runner': { picture: RUNNER, pile: WOOL },
  'loft/flatweave': { picture: FLATWEAVE, pile: JUTE },
};

function laidOn(object: InteriorObjectDef): Laid | null {
  if (object.look !== 'loft') return null;
  const stand = new Matrix4()
    .makeRotationY((object.rotation * Math.PI) / 180)
    .setPosition(object.x, object.elevation ?? 0, object.z);
  const upright = (y: number, z: number, tilt: number, w: number, h: number): Matrix4 =>
    stand.multiply(
      new Matrix4()
        .makeRotationZ(tilt)
        .setPosition(0, y, z)
        .scale(new Vector3(w, h, 1)),
    );
  if (object.kind === 'rug') {
    const flat = new Matrix4()
      .makeRotationX(-Math.PI / 2)
      .scale(new Vector3(object.width, object.depth, 1));
    return {
      ...(LAID[object.kit ?? ''] ?? { picture: RUG, pile: WOOL }),
      matrix: stand.multiply(flat),
    };
  }
  if (object.kind === 'fireplace') {
    const { y, tilt, width, height } = PORTRAIT;
    return {
      picture: FACE,
      matrix: upright(y, object.depth / 2 + 0.012, tilt, width + 0.02, height + 0.02),
    };
  }
  if (object.kit === 'loft/ladder-note') {
    return {
      picture: NOTE,
      matrix: upright(object.height / 2, 0.006, 0.05, object.width, object.height),
    };
  }
  return null;
}

/** The same small wander every time, for a point along an edge. */
const stray = (n: number): number => Math.sin(n * 12.9898) * Math.sin(n * 4.1414 + 1.3);

function printGeometry(laid: readonly Laid[]): BufferGeometry {
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const colours: number[] = [];
  const p = new Vector3();
  const n = new Vector3();
  for (const { picture, matrix, pile } of laid) {
    const put = (
      u: number,
      v: number,
      lift: number,
      facing: readonly [number, number, number],
      lit: number,
    ): void => {
      p.set(u - 0.5, v - 0.5, lift).applyMatrix4(matrix);
      n.set(...facing).transformDirection(matrix);
      positions.push(p.x, p.y, p.z);
      normals.push(n.x, n.y, n.z);
      const inU = Math.min(0.997, Math.max(0.003, u));
      const inV = Math.min(0.997, Math.max(0.003, v));
      uvs.push(
        (picture.left + inU * picture.width) / SHEET.width,
        1 - (picture.top + (1 - inV) * picture.height) / SHEET.height,
      );
      colours.push(lit, lit, lit);
    };
    const tall = pile?.tall ?? 0;
    for (const [u, v] of [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 0],
      [1, 1],
      [0, 1],
    ] as const) {
      put(u, v, tall, [0, 0, 1], 1);
    }
    if (pile === undefined) continue;
    /* Its own size on the floor, in metres, off the matrix it is laid with. */
    const across = new Vector3().setFromMatrixColumn(matrix, 0).length();
    const down = new Vector3().setFromMatrixColumn(matrix, 1).length();
    /* Round the four sides: from a corner, along, and the way out of the rug. */
    const sides = [
      { from: [0, 0], along: [1, 0], out: [0, -1], long: across },
      { from: [1, 0], along: [0, 1], out: [1, 0], long: down },
      { from: [1, 1], along: [-1, 0], out: [0, 1], long: across },
      { from: [0, 1], along: [0, -1], out: [-1, 0], long: down },
    ] as const;
    sides.forEach(({ from, along, out, long }, side) => {
      const count = Math.max(1, Math.round(long / STEP));
      const corner = (i: number, ring: 0 | 1 | 2): void => {
        const t = i / count;
        /* The corners meet: only what is between them strays. */
        const end = i === 0 || i === count;
        const reach =
          ring === 0
            ? 0
            : (ring === 1 ? pile.roll * 0.72 : pile.roll) +
              (end ? 0 : stray(i * 1.7 + side * 31) * pile.stray);
        /* A corner reaches both ways, so two sides share the same point there. */
        const slide = i === 0 ? -reach : i === count ? reach : 0;
        put(
          from[0] + along[0] * (t + slide / long) + (out[0] * reach) / across,
          from[1] + along[1] * (t + slide / long) + (out[1] * reach) / down,
          ring === 0 ? tall : ring === 1 ? tall * 0.58 : 0.001,
          ring === 0 ? [0, 0, 1] : [out[0] * across, out[1] * down, ring === 1 ? 0.7 : 0.1],
          ring === 0 ? 1 : ring === 1 ? 0.86 : 0.34,
        );
      };
      for (let i = 0; i < count; i += 1) {
        for (const ring of [0, 1] as const) {
          const next = ring === 0 ? 1 : 2;
          corner(i, ring);
          corner(i, next);
          corner(i + 1, next);
          corner(i, ring);
          corner(i + 1, next);
          corner(i + 1, ring);
        }
      }
    });
  }
  const geometry = new BufferGeometry();
  const attribute = (from: number[], size: number): BufferAttribute =>
    new BufferAttribute(new Float32Array(from), size);
  geometry.setAttribute('position', attribute(positions, 3));
  geometry.setAttribute('normal', attribute(normals, 3));
  geometry.setAttribute('uv', attribute(uvs, 2));
  geometry.setAttribute('color', attribute(colours, 3));
  return geometry;
}

interface Sheets {
  readonly map: Texture;
  readonly normalMap: Texture;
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
  const [sheets, setSheets] = useState<Sheets | null>(null);
  const wanted = laid.length > 0;
  useEffect(() => {
    if (!wanted) return undefined;
    let live = true;
    const loader = new TextureLoader();
    const held: Texture[] = [];
    void Promise.all([loader.loadAsync(SHEET_URL), loader.loadAsync(RELIEF_URL)])
      .then(([map, normalMap]) => {
        held.push(map, normalMap);
        if (!live) {
          for (const texture of held) texture.dispose();
          return;
        }
        map.colorSpace = SRGBColorSpace;
        normalMap.colorSpace = NoColorSpace;
        map.anisotropy = anisotropy;
        normalMap.anisotropy = anisotropy;
        setSheets({ map, normalMap });
      })
      /* A sheet that never came leaves bare boards, which is a room all the same. */
      .catch(() => undefined);
    return () => {
      live = false;
      for (const texture of held) texture.dispose();
      setSheets(null);
    };
  }, [wanted, anisotropy]);
  const material = useMemo(
    () => new MeshStandardMaterial({ roughness: 0.96, metalness: 0, vertexColors: true }),
    [],
  );
  useEffect(() => () => material.dispose(), [material]);
  useEffect(() => {
    material.map = sheets?.map ?? null;
    material.normalMap = sheets?.normalMap ?? null;
    material.needsUpdate = true;
  }, [material, sheets]);
  if (sheets === null || !wanted) return null;
  return <mesh name="loft-prints" geometry={geometry} material={material} receiveShadow />;
}
