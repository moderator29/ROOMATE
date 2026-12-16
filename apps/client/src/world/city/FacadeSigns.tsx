/**
 * The signs that climb the street wall: blades off the wall and upstairs
 * trades across the floors (`facadeSignPlan.ts`), every one in one merged
 * mesh on one painted atlas, so a street full of them is a single draw.
 *
 * Lit like the facades by day; after dark their own faces glow, which is
 * what makes a shopping street read as busy from the far end.
 */

import { useEffect, useMemo } from 'react';
import { BufferAttribute, BufferGeometry, MeshStandardMaterial, type Texture } from 'three';
import { FACADE_SIGNS } from '@roomate/content';
import type { FacadeSign } from './facadeSignPlan.ts';
import { cellRect, edgeRect, paintFacadeSigns, type AtlasRect } from './facadeSignTextures.ts';
import { brandEdgeRect, brandRect, paintBrands } from './brandTextures.ts';

type Vec = readonly [number, number, number];

/** Arms a blade hangs from: this thick, this far in from its top and bottom. */
const ARM = 0.05;
const ARM_IN = 0.22;

class Builder {
  readonly position: number[] = [];
  readonly normal: number[] = [];
  readonly uv: number[] = [];
  readonly index: number[] = [];

  /** One quad from four corners, counter-clockwise seen from its front. */
  quad(corners: readonly [Vec, Vec, Vec, Vec], normal: Vec, uv: AtlasRect, flip = false): void {
    const start = this.position.length / 3;
    const us = flip ? [uv.u1, uv.u0, uv.u0, uv.u1] : [uv.u0, uv.u1, uv.u1, uv.u0];
    const vs = [uv.v0, uv.v0, uv.v1, uv.v1];
    corners.forEach((corner, i) => {
      this.position.push(...corner);
      this.normal.push(...normal);
      this.uv.push(us[i] ?? 0, vs[i] ?? 0);
    });
    this.index.push(start, start + 1, start + 2, start, start + 2, start + 3);
  }

  /**
   * A box turned `rotationY` about its centre: local x across the face,
   * y up, z out of the face. The +z face shows `front`, the -z face
   * `back` (unmirrored, so a blade reads from both sides), the rest `edge`.
   */
  box(
    centre: Vec,
    rotationY: number,
    size: Vec,
    front: AtlasRect,
    back: AtlasRect,
    edge: AtlasRect,
  ): void {
    const cos = Math.cos(rotationY);
    const sin = Math.sin(rotationY);
    const [hx, hy, hz] = [size[0] / 2, size[1] / 2, size[2] / 2];
    const p = (x: number, y: number, z: number): Vec => [
      centre[0] + x * cos + z * sin,
      centre[1] + y,
      centre[2] - x * sin + z * cos,
    ];
    const n = (x: number, z: number): Vec => [x * cos + z * sin, 0, -x * sin + z * cos];
    this.quad([p(-hx, -hy, hz), p(hx, -hy, hz), p(hx, hy, hz), p(-hx, hy, hz)], n(0, 1), front);
    this.quad([p(hx, -hy, -hz), p(-hx, -hy, -hz), p(-hx, hy, -hz), p(hx, hy, -hz)], n(0, -1), back);
    this.quad([p(hx, -hy, hz), p(hx, -hy, -hz), p(hx, hy, -hz), p(hx, hy, hz)], n(1, 0), edge);
    this.quad([p(-hx, -hy, -hz), p(-hx, -hy, hz), p(-hx, hy, hz), p(-hx, hy, -hz)], n(-1, 0), edge);
    this.quad([p(-hx, hy, hz), p(hx, hy, hz), p(hx, hy, -hz), p(-hx, hy, -hz)], [0, 1, 0], edge);
    this.quad(
      [p(-hx, -hy, -hz), p(hx, -hy, -hz), p(hx, -hy, hz), p(-hx, -hy, hz)],
      [0, -1, 0],
      edge,
    );
  }

  geometry(): BufferGeometry {
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new BufferAttribute(new Float32Array(this.position), 3));
    geometry.setAttribute('normal', new BufferAttribute(new Float32Array(this.normal), 3));
    geometry.setAttribute('uv', new BufferAttribute(new Float32Array(this.uv), 2));
    geometry.setIndex(this.index);
    geometry.computeBoundingSphere();
    return geometry;
  }
}

/**
 * An awning: a slope from the wall out and down, and a valance hanging
 * from its front edge, the cloth seen from above and from the pavement.
 */
function awning(build: Builder, sign: FacadeSign, cloth: AtlasRect): void {
  const cos = Math.cos(sign.rotationY);
  const sin = Math.sin(sign.rotationY);
  const p = (u: number, out: number, y: number): Vec => [
    sign.x + u * cos + out * sin,
    y,
    sign.z - u * sin + out * cos,
  ];
  const hw = sign.width / 2;
  const top = sign.y;
  const edge = top - sign.height;
  const hem = edge - FACADE_SIGNS.awning.valance;
  const split = cloth.v0 + (cloth.v1 - cloth.v0) * 0.32;
  const slope: AtlasRect = { ...cloth, v0: split };
  const valance: AtlasRect = { ...cloth, v1: split };
  /* The slope's normal leans out and up. */
  const len = Math.hypot(sign.thick, sign.height);
  const ny = sign.thick / len;
  const nOut = sign.height / len;
  const up: Vec = [nOut * sin, ny, nOut * cos];
  const down: Vec = [-up[0], -up[1], -up[2]];
  const outward: Vec = [sin, 0, cos];
  const inward: Vec = [-sin, 0, -cos];
  build.quad(
    [p(-hw, sign.thick, edge), p(hw, sign.thick, edge), p(hw, 0, top), p(-hw, 0, top)],
    up,
    slope,
  );
  /* Its underside, the cloth seen from below, a little darker by the light alone. */
  build.quad(
    [p(hw, sign.thick, edge), p(-hw, sign.thick, edge), p(-hw, 0, top), p(hw, 0, top)],
    down,
    slope,
    true,
  );
  build.quad(
    [
      p(-hw, sign.thick, hem),
      p(hw, sign.thick, hem),
      p(hw, sign.thick, edge),
      p(-hw, sign.thick, edge),
    ],
    outward,
    valance,
  );
  build.quad(
    [
      p(hw, sign.thick, hem),
      p(-hw, sign.thick, hem),
      p(-hw, sign.thick, edge),
      p(hw, sign.thick, edge),
    ],
    inward,
    valance,
    true,
  );
}

/** Where a sign's face and edges are, in whichever atlas it is painted in. */
interface Faces {
  readonly face: AtlasRect;
  readonly edge: AtlasRect;
}

function tradeFaces(cell: FacadeSign['cell']): Faces {
  return cell.kind === 'brand'
    ? { face: brandRect(cell.part, cell.brand), edge: brandEdgeRect(cell.brand) }
    : { face: cellRect(cell), edge: edgeRect() };
}

/** Every sign, its arms and edges, as one geometry. */
export function facadeSignGeometry(signs: readonly FacadeSign[]): BufferGeometry {
  const build = new Builder();
  for (const sign of signs) {
    const { face, edge } = tradeFaces(sign.cell);
    if (sign.awning) {
      awning(build, sign, face);
      continue;
    }
    const centre: Vec = [sign.x, sign.y, sign.z];
    build.box(
      centre,
      sign.rotationY,
      [sign.width, sign.height, sign.thick],
      face,
      sign.twoSided ? face : edge,
      edge,
    );
    if (!sign.twoSided) continue;
    /* Two arms back to the wall, along the blade's own width. */
    const cos = Math.cos(sign.rotationY);
    const sin = Math.sin(sign.rotationY);
    /* Turned a quarter from the wall, the blade's local +x points back at it. */
    const towardWall = sign.width / 2 + FACADE_SIGNS.blade.gap / 2;
    for (const y of [sign.height / 2 - ARM_IN, -sign.height / 2 + ARM_IN]) {
      build.box(
        [sign.x + towardWall * cos, sign.y + y, sign.z - towardWall * sin],
        sign.rotationY,
        [FACADE_SIGNS.blade.gap + 0.02, ARM, ARM],
        edge,
        edge,
        edge,
      );
    }
  }
  return build.geometry();
}

interface FacadeSignsProps {
  readonly signs: readonly FacadeSign[];
  /** 0 by day to 1 at full night. */
  readonly night: number;
}

function useSignMaterial(paint: () => Texture, night: number): MeshStandardMaterial {
  const map = useMemo(paint, [paint]);
  const material = useMemo(
    () => new MeshStandardMaterial({ map, emissiveMap: map, roughness: 0.55, metalness: 0.05 }),
    [map],
  );
  /* A little of their own light by day, so a sign in shade still reads; full after dark. */
  const lit = Math.min(1, Math.max(0, night));
  material.emissive.setScalar(0.22 + lit * (FACADE_SIGNS.nightGain - 0.22));
  useEffect(
    () => () => {
      material.dispose();
      map.dispose();
    },
    [material, map],
  );
  return material;
}

function useGeometry(signs: readonly FacadeSign[]): BufferGeometry {
  const geometry = useMemo(() => facadeSignGeometry(signs), [signs]);
  useEffect(
    () => () => {
      geometry.dispose();
    },
    [geometry],
  );
  return geometry;
}

/** The street's signs: the shops' own brands in one draw, the upstairs trades in another. */
export function FacadeSigns({ signs, night }: FacadeSignsProps): React.JSX.Element {
  const branded = useMemo(() => signs.filter((sign) => sign.cell.kind === 'brand'), [signs]);
  const trades = useMemo(() => signs.filter((sign) => sign.cell.kind !== 'brand'), [signs]);
  const brandGeometry = useGeometry(branded);
  const tradeGeometry = useGeometry(trades);
  const brandMaterial = useSignMaterial(paintBrands, night);
  const tradeMaterial = useSignMaterial(paintFacadeSigns, night);
  return (
    <>
      <mesh geometry={brandGeometry} material={brandMaterial} />
      <mesh geometry={tradeGeometry} material={tradeMaterial} />
    </>
  );
}
