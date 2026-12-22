/** The dark a home's rooms stand in (`homeStage.ts`): one flat colour, one draw, two at most. */

import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { type Mesh, MeshBasicMaterial } from 'three';
import { lensBeyond, stageGeometry, type Side, type StageRoom } from './homeStage.ts';

export function HomeStage({
  room,
  seesOut,
  colour,
}: {
  readonly room: StageRoom;
  readonly seesOut: ReadonlySet<Side>;
  readonly colour: string;
}): React.JSX.Element {
  const { always, beyond } = useMemo(() => stageGeometry(room, seesOut), [room, seesOut]);
  useEffect(
    () => () => {
      always.dispose();
      for (const geometry of beyond.values()) geometry.dispose();
    },
    [always, beyond],
  );
  const material = useMemo(() => new MeshBasicMaterial({ color: colour, fog: false }), [colour]);
  useEffect(() => () => material.dispose(), [material]);
  const aprons = useRef(new Map<Side, Mesh>());
  useFrame(({ camera }) => {
    for (const [side, mesh] of aprons.current)
      mesh.visible = lensBeyond(side, room, camera.position.x, camera.position.z);
  });
  return (
    <>
      <mesh name="home-stage" geometry={always} material={material} />
      {[...beyond].map(([side, geometry]) => (
        <mesh
          key={side}
          name={`home-stage-${side}`}
          geometry={geometry}
          material={material}
          visible={false}
          ref={(mesh) => {
            if (mesh === null) aprons.current.delete(side);
            else aprons.current.set(side, mesh);
          }}
        />
      ))}
    </>
  );
}
