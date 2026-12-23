/** Every front's goods (`shopGoods.ts`), drawn as two batches. After dark they stand in the shop's own light. */

import { useLayoutEffect, useMemo, useRef } from 'react';
import {
  BoxGeometry,
  CircleGeometry,
  Color,
  CylinderGeometry,
  Object3D,
  type InstancedMesh,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { Good } from './shopGoods.ts';

/** Standing on their foot, a metre each way. */
const BOX = new BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
/** Seven sides and a lid: nobody sees under it. */
const ROUND = mergeGeometries([
  new CylinderGeometry(0.36, 0.5, 1, 7, 1, true).translate(0, 0.5, 0),
  new CircleGeometry(0.36, 7, Math.PI / 2).rotateX(-Math.PI / 2).translate(0, 1, 0),
]);

function Batch({
  goods,
  shape,
  night,
}: {
  readonly goods: readonly Good[];
  readonly shape: Good['shape'];
  readonly night: boolean;
}): React.JSX.Element {
  const ref = useRef<InstancedMesh>(null);
  useLayoutEffect(() => {
    const mesh = ref.current;
    if (mesh === null) return;
    const at = new Object3D();
    const colour = new Color();
    goods.forEach((good, i) => {
      at.position.set(good.x, good.y, good.z);
      at.rotation.set(0, good.turn, 0);
      at.scale.set(good.width, good.height, good.depth);
      at.updateMatrix();
      mesh.setMatrixAt(i, at.matrix);
      mesh.setColorAt(i, colour.set(good.colour));
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor !== null) mesh.instanceColor.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [goods, night]);
  return (
    <instancedMesh
      key={night ? 'night' : 'day'}
      ref={ref}
      args={[shape === 'box' ? BOX : ROUND, undefined, goods.length]}
      userData-roomateNoSnow
    >
      {night ? <meshBasicMaterial color="#d8c4a0" /> : <meshStandardMaterial roughness={0.6} />}
    </instancedMesh>
  );
}

export function ShopGoods({
  goods,
  night,
}: {
  readonly goods: readonly Good[];
  readonly night: boolean;
}): React.JSX.Element {
  const [boxes, rounds] = useMemo(
    () => [goods.filter((g) => g.shape === 'box'), goods.filter((g) => g.shape === 'round')],
    [goods],
  );
  return (
    <>
      <Batch goods={boxes} shape="box" night={night} />
      <Batch goods={rounds} shape="round" night={night} />
    </>
  );
}
