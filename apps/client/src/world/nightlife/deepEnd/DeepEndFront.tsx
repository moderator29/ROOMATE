/**
 * The Deep End's front on the street across from Fairlight Square
 * (`DEEP_END_FRONT`, `docs/SMALL-DETAILS.md` §16 rows 20 to 24): a dark
 * canopy over the door with a cyan neon edge and bulbs under it, a blade
 * sign out from the wall with the three-steps mark in neon, and a red rope
 * on brass posts along the pavement. One merged mesh for the solid, one for
 * what glows. The lot is the generator's own (`DEEP_END_LOT`), so the front
 * follows the building wherever the seed puts it.
 */

import { useEffect, useMemo } from 'react';
import {
  IcosahedronGeometry,
  MeshBasicMaterial,
  MeshStandardMaterial,
  QuadraticBezierCurve3,
  TubeGeometry,
  Vector3,
  type BufferGeometry,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { DEEP_END_FRONT, DEEP_END_LOT, FRONTAGE } from '@roomate/content';
import { Parts } from '../../frontage/frontageParts.ts';
import { buildingOnRow } from '../../marketRow.ts';

const SNOW = '#eef2f6';

/** The front's parts in the door's own frame: x along the wall, z out, y up, the door at x = 0. */
function frontParts(winter: boolean): Parts {
  const F = DEEP_END_FRONT;
  const p = new Parts();
  const c = F.canopy;
  /* The canopy, its neon edge and the bulbs under it. */
  p.box(c.colour, [0, c.heightM, c.depthM / 2], [c.widthM, 0.18, c.depthM]);
  p.box(F.neon, [0, c.heightM - 0.1, c.depthM], [c.widthM, 0.05, 0.05], true);
  for (const side of [-1, 1]) {
    p.box(
      F.neon,
      [(side * c.widthM) / 2, c.heightM - 0.1, c.depthM / 2],
      [0.05, 0.05, c.depthM],
      true,
    );
  }
  for (let i = 0; i < c.bulbs; i += 1) {
    const row = i % 2;
    const k = Math.floor(i / 2);
    const across = c.bulbs / 2;
    p.put(
      new IcosahedronGeometry(0.05, 1),
      F.neonWarm,
      [(k - (across - 1) / 2) * (c.widthM / across), c.heightM - 0.13, 0.4 + row * 0.7],
      [0, 0, 0],
      true,
    );
  }
  if (winter)
    p.box(SNOW, [0, c.heightM + 0.11, c.depthM / 2 - 0.05], [c.widthM - 0.1, 0.05, c.depthM - 0.2]);
  /* The blade sign, out from the wall beside the canopy, with a neon rim and the three-steps mark on both faces. */
  const b = F.blade;
  const bx = -c.widthM / 2 - 0.5;
  const by = b.heightM + b.tallM / 2;
  const bz = b.out + b.widthM / 2;
  p.box(c.colour, [bx, by, bz], [0.12, b.tallM, b.widthM]);
  p.box('#2a2f38', [bx, by, b.out / 2], [0.06, 0.08, b.out]);
  for (const face of [-1, 1]) {
    const fx = bx + face * 0.065;
    p.box(F.neonWarm, [fx, by + b.tallM / 2 - 0.05, bz], [0.02, 0.04, b.widthM - 0.06], true);
    p.box(F.neonWarm, [fx, by - b.tallM / 2 + 0.05, bz], [0.02, 0.04, b.widthM - 0.06], true);
    p.box(F.neonWarm, [fx, by, bz - b.widthM / 2 + 0.05], [0.02, b.tallM - 0.06, 0.04], true);
    p.box(F.neonWarm, [fx, by, bz + b.widthM / 2 - 0.05], [0.02, b.tallM - 0.06, 0.04], true);
    for (let s = 0; s < 3; s += 1) {
      p.box(F.neon, [fx, by - 0.45 + s * 0.3, bz - 0.15 + s * 0.12], [0.02, 0.04, 0.26], true);
      p.box(F.neon, [fx, by - 0.3 + s * 0.3, bz - 0.02 + s * 0.12 - 0.12], [0.02, 0.3, 0.04], true);
    }
  }
  /* The rope on brass posts, along the pavement from the door. */
  const r = F.rope;
  const posts: Vector3[] = [];
  for (let i = 0; i < r.posts; i += 1) {
    const x = -c.widthM / 2 + 0.3 + i * r.pitchM;
    posts.push(new Vector3(x, r.heightM, r.outM));
    p.post(r.brass, [x, 0, r.outM], 0.13, 0.04, 12);
    p.post(r.brass, [x, 0.04, r.outM], 0.03, r.heightM - 0.04, 8);
    p.put(new IcosahedronGeometry(0.05, 1), r.brass, [x, r.heightM + 0.03, r.outM]);
  }
  for (let i = 0; i + 1 < posts.length; i += 1) {
    const a = posts[i];
    const z = posts[i + 1];
    if (a === undefined || z === undefined) continue;
    const mid = a.clone().add(z).multiplyScalar(0.5);
    mid.y -= 0.16;
    p.put(
      new TubeGeometry(new QuadraticBezierCurve3(a, mid, z), 10, 0.022, 6),
      r.colour,
      [0, 0, 0],
    );
  }
  return p;
}

export function DeepEndFront({ winter }: { readonly winter: boolean }): React.JSX.Element | null {
  const lot = buildingOnRow(DEEP_END_LOT);
  const built = useMemo(() => {
    if (lot === null) return null;
    const p = frontParts(winter);
    const merge = (list: BufferGeometry[]): BufferGeometry | null =>
      list.length === 0 ? null : mergeGeometries(list);
    return { solid: merge(p.solid), glow: merge(p.glow) };
  }, [lot, winter]);
  const solid = useMemo(
    () => new MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.3 }),
    [],
  );
  const glow = useMemo(() => new MeshBasicMaterial({ vertexColors: true, toneMapped: false }), []);
  useEffect(
    () => () => {
      built?.solid?.dispose();
      built?.glow?.dispose();
      solid.dispose();
      glow.dispose();
    },
    [built, solid, glow],
  );
  if (lot === null || built === null) return null;
  const facing = (lot.facing * Math.PI) / 2;
  const out = { x: Math.sin(facing), z: Math.cos(facing) };
  /* The door on the wall: the entrance drawn back onto the front. */
  const wall = lot.depth / 2;
  const along = (lot.entrance.x - lot.x) * out.z - (lot.entrance.z - lot.z) * out.x;
  const x = lot.x + out.x * wall + out.z * along;
  const z = lot.z + out.z * wall - out.x * along;
  return (
    <group position={[x, FRONTAGE.surfaceY, z]} rotation={[0, facing, 0]}>
      {built.solid === null ? null : <mesh geometry={built.solid} material={solid} castShadow />}
      {built.glow === null ? null : <mesh geometry={built.glow} material={glow} />}
    </group>
  );
}
