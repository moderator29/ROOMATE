/**
 * Building blocks whose textures tile at real size: a box whose every face's
 * UVs are scaled to its own metres, so one shared material reads at the
 * same grain on a 2 m kerb and a 400 m road.
 */

import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import {
  BoxGeometry,
  CylinderGeometry,
  Matrix4,
  Quaternion,
  Vector3,
  type BufferAttribute,
  type InstancedMesh,
  type Material,
} from 'three';

/** A box of the given size with UVs in tiles of `tile` metres on every face. */
export function tiledBoxGeometry(
  w: number,
  h: number,
  d: number,
  tile: number,
  tileV = tile,
): BoxGeometry {
  const g = new BoxGeometry(w, h, d);
  const uv = g.getAttribute('uv') as BufferAttribute;
  /* Face order of BoxGeometry: +x, -x, +y, -y, +z, -z; four vertices each. */
  const faces: [number, number][] = [
    [d, h],
    [d, h],
    [w, d],
    [w, d],
    [w, h],
    [w, h],
  ];
  for (let f = 0; f < 6; f += 1) {
    const [fu, fv] = faces[f] ?? [1, 1];
    for (let k = 0; k < 4; k += 1) {
      const i = f * 4 + k;
      uv.setXY(i, (uv.getX(i) * fu) / tile, (uv.getY(i) * fv) / tileV);
    }
  }
  uv.needsUpdate = true;
  return g;
}

interface TiledProps {
  /** Centre of the box. */
  readonly at: readonly [number, number, number];
  readonly size: readonly [number, number, number];
  readonly tile: number;
  readonly tileV?: number;
  readonly material: Material;
  readonly turn?: number;
  readonly castShadow?: boolean;
}

/** One tiled box. */
export function Tiled({
  at,
  size,
  tile,
  tileV,
  material,
  turn = 0,
  castShadow = false,
}: TiledProps): React.JSX.Element {
  const [w, h, d] = size;
  const geometry = useMemo(() => tiledBoxGeometry(w, h, d, tile, tileV), [w, h, d, tile, tileV]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return (
    <mesh
      geometry={geometry}
      position={[at[0], at[1], at[2]]}
      rotation={[0, turn, 0]}
      material={material}
      receiveShadow
      castShadow={castShadow}
    />
  );
}

/** A straight run between two points, `thickness` square: a wire, a brace, a rail of a fence. */
export interface Segment {
  readonly from: readonly [number, number, number];
  readonly to: readonly [number, number, number];
  readonly thickness: number;
}

interface SegmentsProps {
  readonly segments: readonly Segment[];
  readonly material: Material;
  readonly round?: boolean;
  readonly castShadow?: boolean;
}

const X_AXIS = new Vector3(1, 0, 0);
const UNIT = new BoxGeometry(1, 1, 1);
const ROD = new CylinderGeometry(0.5, 0.5, 1, 6).rotateZ(Math.PI / 2);

/** Every segment in one instanced mesh. */
export function Segments({
  segments,
  material,
  round = false,
  castShadow = false,
}: SegmentsProps): React.JSX.Element | null {
  const ref = useRef<InstancedMesh>(null);
  useLayoutEffect(() => {
    const mesh = ref.current;
    if (mesh === null) return;
    const a = new Vector3();
    const b = new Vector3();
    const dir = new Vector3();
    const q = new Quaternion();
    const s = new Vector3();
    const m = new Matrix4();
    segments.forEach((seg, i) => {
      a.set(...seg.from);
      b.set(...seg.to);
      dir.subVectors(b, a);
      const length = dir.length();
      q.setFromUnitVectors(X_AXIS, dir.normalize());
      s.set(length, seg.thickness, seg.thickness);
      m.compose(a.add(b).multiplyScalar(0.5), q, s);
      mesh.setMatrixAt(i, m);
    });
    mesh.count = segments.length;
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [segments]);
  if (segments.length === 0) return null;
  return (
    <instancedMesh
      ref={ref}
      args={[round ? ROD : UNIT, material, segments.length]}
      castShadow={castShadow}
      receiveShadow={false}
      frustumCulled={false}
    />
  );
}
