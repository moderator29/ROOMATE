/**
 * The city's names, lit: every shop fascia and tower crown in one draw.
 *
 * The faces come from the brand bible's own sign pipeline (`signSvg`,
 * `signAtlas`), painted into one atlas by `mall/signTextures.ts`, so the
 * marks and lettering are the bible's and nothing is redrawn. The day
 * atlas by day; the night atlas, brighter, once the lamps are up.
 */

import { useEffect, useMemo } from 'react';
import { BufferAttribute, BufferGeometry, MeshBasicMaterial, type Texture } from 'three';
import { signAtlas } from '@roomate/content';
import { paintSigns } from '../mall/signTextures.ts';
import { brandsOf, type SignQuad } from './signPlan.ts';

/** How much brighter a sign burns at full night than by day. */
const NIGHT_GAIN = 1.7;

function signGeometry(
  signs: readonly SignQuad[],
  cellOf: (id: string) => { u0: number; v0: number; u1: number; v1: number } | undefined,
): BufferGeometry {
  const position: number[] = [];
  const uv: number[] = [];
  const index: number[] = [];
  for (const sign of signs) {
    const cell = cellOf(sign.brandId);
    if (cell === undefined) continue;
    const cos = Math.cos(sign.rotationY);
    const sin = Math.sin(sign.rotationY);
    const start = position.length / 3;
    const corners: readonly (readonly [number, number, number, number])[] = [
      [-sign.width / 2, -sign.height / 2, cell.u0, cell.v0],
      [sign.width / 2, -sign.height / 2, cell.u1, cell.v0],
      [sign.width / 2, sign.height / 2, cell.u1, cell.v1],
      [-sign.width / 2, sign.height / 2, cell.u0, cell.v1],
    ];
    for (const [u, v, tu, tv] of corners) {
      position.push(sign.x + u * cos, sign.y + v, sign.z - u * sin);
      uv.push(tu, tv);
    }
    index.push(start, start + 1, start + 2, start, start + 2, start + 3);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(position), 3));
  geometry.setAttribute('uv', new BufferAttribute(new Float32Array(uv), 2));
  geometry.setIndex(index);
  geometry.computeBoundingSphere();
  return geometry;
}

interface CitySignsProps {
  readonly signs: readonly SignQuad[];
  readonly night: number;
}

export function CitySigns({ signs, night }: CitySignsProps): React.JSX.Element | null {
  const brands = useMemo(() => brandsOf(signs), [signs]);
  const atlas = useMemo(() => signAtlas(brands), [brands]);
  const geometry = useMemo(() => {
    const cells = new Map(atlas.cells.map((cell) => [cell.brandId, cell]));
    return signGeometry(signs, (id) => cells.get(id));
  }, [signs, atlas]);
  const lit = night > 0.5;
  const map = useMemo(
    (): Texture => paintSigns(brands, atlas, lit ? 'night' : 'day'),
    [brands, atlas, lit],
  );
  const material = useMemo(() => new MeshBasicMaterial({ map }), [map]);
  material.color.setScalar(1 + (NIGHT_GAIN - 1) * Math.min(1, Math.max(0, night)));

  useEffect(
    () => () => {
      geometry.dispose();
    },
    [geometry],
  );
  useEffect(
    () => () => {
      material.dispose();
      map.dispose();
    },
    [material, map],
  );

  if (brands.length === 0) return null;
  return <mesh geometry={geometry} material={material} />;
}
