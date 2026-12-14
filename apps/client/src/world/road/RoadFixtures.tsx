/**
 * What is set into the road and what stands across it: gully grates in the
 * gutter, manhole covers in the lanes, and the barrier of a gated entry.
 *
 * Two instanced meshes for every grate and cover in a network, two more for
 * every barrier. The covers sit a few millimetres proud of the asphalt and
 * take the same wet response as the road, so after rain they shine like the
 * iron they are. The guardhouse beside a barrier is Lane 10's building; the
 * kit only reserves its slot (`GateRecord.house`).
 */

import { useLayoutEffect, useMemo, useRef } from 'react';
import {
  BoxGeometry,
  CanvasTexture,
  CylinderGeometry,
  type InstancedMesh,
  Matrix4,
  MeshStandardMaterial,
  Quaternion,
  SRGBColorSpace,
  Vector3,
} from 'three';
import { DRAINAGE, GATE } from '@roomate/content';
import type { GateRecord, RoadFixture } from './layout.ts';
import { roadMaterials } from './roadMaterials.ts';

const GRATE = new BoxGeometry(1, 1, 1);
const COVER = new CylinderGeometry(1, 1, 1, 28, 1);

function place(mesh: InstancedMesh | null, matrices: readonly Matrix4[]): void {
  if (!mesh) return;
  matrices.forEach((m, i) => mesh.setMatrixAt(i, m));
  mesh.instanceMatrix.needsUpdate = true;
  mesh.computeBoundingSphere();
}

export function RoadFixtures({
  fixtures,
}: {
  readonly fixtures: readonly RoadFixture[];
}): React.JSX.Element {
  const grates = useRef<InstancedMesh>(null);
  const covers = useRef<InstancedMesh>(null);
  const materials = roadMaterials();
  const { gullies, manholes } = useMemo(() => {
    const up = new Vector3(0, 1, 0);
    const lift = DRAINAGE.coverLift;
    const g = fixtures
      .filter((f) => f.kind === 'gully')
      .map((f) =>
        new Matrix4().compose(
          new Vector3(f.x, 0.003 + lift / 2, f.z),
          new Quaternion().setFromAxisAngle(up, f.rot),
          new Vector3(DRAINAGE.gully.length, lift + 0.004, DRAINAGE.gully.width),
        ),
      );
    const r = DRAINAGE.manholeRadius;
    const m = fixtures
      .filter((f) => f.kind === 'manhole')
      .map((f) =>
        new Matrix4().compose(
          new Vector3(f.x, lift / 2, f.z),
          new Quaternion().setFromAxisAngle(up, f.x * 0.37),
          new Vector3(r, lift + 0.004, r),
        ),
      );
    return { gullies: g, manholes: m };
  }, [fixtures]);

  useLayoutEffect(() => {
    place(grates.current, gullies);
    place(covers.current, manholes);
  }, [gullies, manholes]);

  return (
    <group>
      {gullies.length > 0 ? (
        <instancedMesh
          key={`g${gullies.length}`}
          ref={grates}
          args={[GRATE, materials.grate, gullies.length]}
          receiveShadow
        />
      ) : null}
      {manholes.length > 0 ? (
        <instancedMesh
          key={`m${manholes.length}`}
          ref={covers}
          args={[COVER, materials.cover, manholes.length]}
          receiveShadow
        />
      ) : null}
    </group>
  );
}

/** Red and white bands down a barrier arm, drawn once. */
function stripes(): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 8;
  const g = canvas.getContext('2d');
  if (g) {
    for (let k = 0; k < 8; k += 1) {
      g.fillStyle = k % 2 === 0 ? '#e9e6de' : '#b8352c';
      g.fillRect(k * 16, 0, 16, 8);
    }
  }
  const t = new CanvasTexture(canvas);
  t.colorSpace = SRGBColorSpace;
  return t;
}

const POST = new BoxGeometry(0.28, 1, 0.28);
POST.translate(0, 0.5, 0);
const ARM = new BoxGeometry(1, 0.08, 0.06);
ARM.translate(0.5, 0, 0);
const POST_MATERIAL = new MeshStandardMaterial({
  color: '#3d4043',
  roughness: 0.5,
  metalness: 0.5,
});

export function GateBarriers({
  gates,
}: {
  readonly gates: readonly GateRecord[];
}): React.JSX.Element {
  const posts = useRef<InstancedMesh>(null);
  const arms = useRef<InstancedMesh>(null);
  const armMaterial = useMemo(
    () => new MeshStandardMaterial({ map: stripes(), roughness: 0.45 }),
    [],
  );
  useLayoutEffect(() => {
    const up = new Vector3(0, 1, 0);
    place(
      posts.current,
      gates.map((g) =>
        new Matrix4().compose(
          new Vector3(g.post.x, 0.14, g.post.z),
          new Quaternion(),
          new Vector3(1, GATE.postHeight, 1),
        ),
      ),
    );
    place(
      arms.current,
      gates.map((g) =>
        new Matrix4().compose(
          new Vector3(g.post.x, 0.14 + GATE.armHeight, g.post.z),
          new Quaternion().setFromAxisAngle(up, -g.armHeading),
          new Vector3(g.armLength, 1, 1),
        ),
      ),
    );
  }, [gates]);
  if (gates.length === 0) return <group />;
  return (
    <group>
      <instancedMesh ref={posts} args={[POST, POST_MATERIAL, gates.length]} castShadow />
      <instancedMesh ref={arms} args={[ARM, armMaterial, gates.length]} castShadow />
    </group>
  );
}
