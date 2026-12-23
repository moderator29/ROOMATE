/**
 * The chair The World follows (`docs/films/world/shots.md`): the old school
 * chair from the long table in Loft 3B (`loft/chair-school`), in a red that
 * can be found from the air. A film's own prop, on the photographer's stage
 * only: nothing in a shipped bundle reaches it.
 */

import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Bone, Euler, type Group, Matrix4, Object3D, Quaternion, Vector3 } from 'three';
import { LOFT_3B } from '@roomate/content';
import { oddChair } from '../scene/props/kinds/loft/corners.ts';
import { materialFor } from '../scene/props/materials.ts';
import { composeMatrix, mergeParts, placeParts } from '../scene/props/shapes.tsx';
import type { StageChair } from '../stills/stillStage.ts';

/** The seat and back as painted for the film; the iron legs keep their own colour. */
const FILM_RED = '#d63a24';
const AS_IN_THE_LOFT = '#b3512f';
const DEG = Math.PI / 180;
/** On a head it lies on its back: how far under its middle its back is, metres. */
const BACK_UNDER = 0.2;
/** Frames his pose is given to settle before the chair is set on his head for good. */
const SETTLED = 8;
/** The district pages lay snow on whatever is flat; it is carried about, and stays red. */
const NO_SNOW = { roomateNoSnow: true };
const ONE = new Vector3(1, 1, 1);

/** The bone his head turns on, or null while he is still loading. */
function headOf(scene: Object3D, id: string): Bone | null {
  let head: Bone | null = null;
  scene.getObjectByName(`still-${id}`)?.traverse((node) => {
    if (node instanceof Bone && /head$/i.test(node.name)) head ??= node;
  });
  return head;
}

/** Keeps the chair on a head: hung on the bone itself, so it is never a frame behind. */
function usePerch(on: StageChair['on'], turn: number): { readonly current: Group | null } {
  const group = useRef<Group>(null);
  const scene = useThree((state) => state.scene);
  const waited = useRef(0);
  const id = on?.id;
  const up = on?.up ?? 0;
  const back = on?.back ?? 0;
  const facing = useRef(turn);
  facing.current = turn;
  useEffect(() => {
    waited.current = 0;
    const hung = group.current;
    const home = hung?.parent ?? null;
    return () => {
      if (hung === null || home === null) return;
      home.add(hung);
      hung.scale.setScalar(1);
    };
  }, [id, up, back]);
  useFrame(() => {
    const chair = group.current;
    if (id === undefined || chair === null) return;
    const head = headOf(scene, id);
    chair.visible = head !== null;
    if (head === null || chair.parent === head) return;
    waited.current += 1;
    head.updateWorldMatrix(true, false);
    const yaw = facing.current * DEG;
    const place = new Vector3().setFromMatrixPosition(head.matrixWorld);
    place.x -= Math.sin(yaw) * back;
    place.z -= Math.cos(yaw) * back;
    place.y += up + BACK_UNDER;
    /* On its back: that lies on his head like a cap, the seat stands up behind it, the legs trail. */
    const over = new Quaternion().setFromEuler(new Euler(-Math.PI / 2, yaw + Math.PI, 0, 'YXZ'));
    const world = new Matrix4().compose(place, over, ONE);
    if (waited.current < SETTLED) {
      world.decompose(chair.position, chair.quaternion, chair.scale);
      return;
    }
    head.add(chair);
    world.premultiply(head.matrixWorld.clone().invert());
    world.decompose(chair.position, chair.quaternion, chair.scale);
  });
  return group;
}

/** The chair's own lamp, straight above it: a pool a little wider than he is. */
function ChairLamp({
  at,
  lit,
}: {
  readonly at: StageChair['at'];
  readonly lit: NonNullable<StageChair['lit']>;
}): React.JSX.Element {
  const [x, y, z] = at;
  const target = useMemo(() => {
    const spot = new Object3D();
    spot.position.set(x, y, z);
    spot.updateMatrixWorld();
    return spot;
  }, [x, y, z]);
  return (
    <spotLight
      position={[x, y + lit.height, z]}
      target={target}
      color={lit.color}
      intensity={lit.power}
      angle={0.26}
      penumbra={0.5}
      distance={lit.height + 2}
      decay={1}
    />
  );
}

export function ChairProp({ chair }: { readonly chair: StageChair }): React.JSX.Element | null {
  const meshes = useMemo(() => {
    const piece = LOFT_3B.objects.find((one) => one.kit === 'loft/chair-school');
    if (piece === undefined) throw new Error('the loft has lost its school chair');
    const parts = oddChair(piece).map((part) =>
      part.colour === AS_IN_THE_LOFT ? { ...part, colour: FILM_RED } : part,
    );
    return mergeParts(placeParts(parts, composeMatrix([0, 0, 0], [0, 0, 0])));
  }, []);
  useEffect(
    () => () => {
      for (const mesh of meshes) mesh.geometry.dispose();
    },
    [meshes],
  );
  const perch = usePerch(chair.on, chair.turn);
  const put =
    chair.on === undefined
      ? {
          position: [...chair.at] as [number, number, number],
          rotation: [(chair.tilt ?? 0) * DEG, chair.turn * DEG, (chair.roll ?? 0) * DEG, 'YXZ'] as [
            number,
            number,
            number,
            'YXZ',
          ],
        }
      : {};
  return (
    <>
      {chair.lit === undefined ? null : <ChairLamp at={chair.at} lit={chair.lit} />}
      <group ref={perch} name="film-chair" {...put}>
        {meshes.map((mesh) => (
          <mesh
            key={mesh.key}
            geometry={mesh.geometry}
            material={materialFor(mesh.surface, mesh.colour, mesh.opacity)}
            castShadow
            receiveShadow
            userData={NO_SNOW}
          />
        ))}
      </group>
    </>
  );
}
