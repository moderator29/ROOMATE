/**
 * The architecture harness's street: asphalt, kerbs, pavements and a few
 * lamp posts, so the buildings are shot standing on something.
 *
 * Harness only. The game's streets are Lane 2's.
 */

import { useLayoutEffect, useMemo, useRef } from 'react';
import { BoxGeometry, Color, Matrix4, PlaneGeometry, type InstancedMesh } from 'three';
import { paintRoadSurface, roadMaterials } from '../../road/roadMaterials.ts';

/** The cross-section, metres from the north building line. */
export const STREET = {
  pavement: 3,
  carriageway: 8,
  width: 14,
  /** How far the street runs either way. */
  length: 760,
  kerb: 0.14,
} as const;

/** The ground plane past the lots; the road kit's paving runs out to it. */
const GROUND_SIZE = 3200;

/** The road kit's maps tile in metres, so every surface's UVs are metres. */
function inMetres<T extends PlaneGeometry | BoxGeometry>(geometry: T, u: number, v: number): T {
  const uv = geometry.getAttribute('uv');
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * u, uv.getY(i) * v);
  uv.needsUpdate = true;
  return geometry;
}

export function StreetGround({ night }: { night: number }): React.JSX.Element {
  const { pavement, carriageway, width, length, kerb } = STREET;
  const glow = useMemo(() => new Color('#ffd9a0').multiplyScalar(0.25 + night * 3), [night]);
  const dashes = useMemo(() => {
    const out: number[] = [];
    for (let x = -length / 2; x < length / 2; x += 9) out.push(x);
    return out;
  }, [length]);
  const lamps = useMemo(() => {
    const out: number[] = [];
    for (let x = -360; x <= 360; x += 26) out.push(x);
    return out;
  }, []);
  const road = pavement + carriageway / 2;
  const surfaces = useMemo(() => {
    paintRoadSurface('asphalt');
    paintRoadSurface('paving');
    return roadMaterials();
  }, []);
  const geometry = useMemo(
    () => ({
      ground: inMetres(new PlaneGeometry(GROUND_SIZE, GROUND_SIZE), GROUND_SIZE, GROUND_SIZE),
      carriageway: inMetres(new PlaneGeometry(length, carriageway), length, carriageway),
      pavement: inMetres(new BoxGeometry(length, kerb, pavement), length, pavement),
      kerb: inMetres(new BoxGeometry(length, kerb + 0.01, 0.3), length, 0.3),
    }),
    [length, carriageway, kerb, pavement],
  );
  const dashMesh = useRef<InstancedMesh>(null);
  useLayoutEffect(() => {
    const mesh = dashMesh.current;
    if (mesh === null) return;
    const matrix = new Matrix4();
    dashes.forEach((x, i) => mesh.setMatrixAt(i, matrix.makeTranslation(x, 0.004, road)));
    mesh.instanceMatrix.needsUpdate = true;
  }, [dashes, road]);

  return (
    <group name="harness-street">
      <mesh
        rotation-x={-Math.PI / 2}
        position={[0, -0.01, 0]}
        geometry={geometry.ground}
        material={surfaces.paving}
        receiveShadow
      />
      <mesh
        rotation-x={-Math.PI / 2}
        position={[0, 0.002, road]}
        geometry={geometry.carriageway}
        material={surfaces.asphalt}
        receiveShadow
      />
      <instancedMesh ref={dashMesh} args={[undefined, undefined, dashes.length]}>
        <boxGeometry args={[3, 0.01, 0.14]} />
        <meshStandardMaterial color="#d9d6cc" roughness={0.7} />
      </instancedMesh>
      {[pavement / 2, width - pavement / 2].map((z) => (
        <mesh
          key={z}
          position={[0, kerb / 2, z]}
          geometry={geometry.pavement}
          material={surfaces.paving}
          receiveShadow
          castShadow
        />
      ))}
      {[pavement - 0.15, width - pavement + 0.15].map((z) => (
        <mesh
          key={z}
          position={[0, kerb / 2 + 0.004, z]}
          geometry={geometry.kerb}
          material={surfaces.kerb}
          receiveShadow
        />
      ))}
      {lamps.map((x) => (
        <group key={x} position={[x, kerb, pavement - 0.6]}>
          <mesh position={[0, 3.2, 0]} castShadow>
            <cylinderGeometry args={[0.06, 0.08, 6.4, 8]} />
            <meshStandardMaterial color="#2b2d30" roughness={0.5} metalness={0.6} />
          </mesh>
          <mesh position={[0, 6.35, 0.5]} castShadow>
            <boxGeometry args={[0.24, 0.1, 1.2]} />
            <meshStandardMaterial color="#2b2d30" roughness={0.5} metalness={0.6} />
          </mesh>
          <mesh position={[0, 6.29, 0.85]} rotation-x={Math.PI / 2}>
            <planeGeometry args={[0.18, 0.5]} />
            <meshBasicMaterial color={glow} toneMapped={false} />
          </mesh>
          {night > 0.05 ? (
            <pointLight
              position={[0, 6, 0.9]}
              intensity={night * 30}
              distance={18}
              decay={2}
              color="#ffcf84"
            />
          ) : null}
        </group>
      ))}
    </group>
  );
}
