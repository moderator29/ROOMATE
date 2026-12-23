/**
 * The soft dark under each foot and under a chair, for a shot indoors: a
 * room lit from everywhere throws no shadow, and without one a raccoon
 * floats. It is as small as the foot, lies on the floor straight under the
 * foot's own bones in every frame, and fades as the foot leaves the floor: a
 * wide patch at his mark read as a shadow he hovered over. The
 * photographer's stage only.
 */

import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Bone, type Group, type Object3D, Vector3 } from 'three';
import { contactShade } from '../world/theGreen/greenMaterials.ts';
import type { StageChair, StillActor } from '../stills/stillStage.ts';

/** Over the floor by this much, metres: the train's floor lies 27 mm over the platform. */
const OVER_FLOOR = 0.03;
/** How wide and long the dark under one foot is, and under a chair. */
const FOOT_WIDE = 0.3;
const FOOT_LONG = 0.42;
const UNDER_CHAIR = 0.62;
const DARK = 0.85;
/** The ankle stands this high on a planted foot; this much higher, and there is no dark left. */
const ANKLE = 0.12;
const GONE = 0.14;

const FEET = [
  { ankle: /left_?foot$/i, toe: /left_?toe_?base$/i },
  { ankle: /right_?foot$/i, toe: /right_?toe_?base$/i },
] as const;

interface Foot {
  readonly ankle: Bone;
  readonly toe: Bone;
}

function boneOf(body: Object3D, name: RegExp): Bone | null {
  const bones: Bone[] = [];
  body.traverse((node) => {
    if (node instanceof Bone && name.test(node.name)) bones.push(node as Bone);
  });
  return bones[0] ?? null;
}

function footOf(body: Object3D | undefined, side: 0 | 1): Foot | null {
  if (body === undefined) return null;
  const ankle = boneOf(body, FEET[side].ankle);
  const toe = boneOf(body, FEET[side].toe);
  return ankle === null || toe === null ? null : { ankle, toe };
}

function FootShade({
  who,
  side,
  floor,
}: {
  readonly who: string;
  readonly side: 0 | 1;
  readonly floor: number;
}): React.JSX.Element {
  const scene = useThree((state) => state.scene);
  const patch = useRef<Group>(null);
  const foot = useRef<Foot | null>(null);
  const material = useMemo(contactShade, []);
  const [ankleAt, toeAt] = useMemo(() => [new Vector3(), new Vector3()] as const, []);
  useEffect(
    () => () => {
      material.dispose();
    },
    [material],
  );
  useFrame(() => {
    if (patch.current === null) return;
    foot.current ??= footOf(scene.getObjectByName(`still-${who}`), side);
    patch.current.visible = foot.current !== null;
    if (foot.current === null) return;
    const { ankle, toe } = foot.current;
    ankle.updateWorldMatrix(true, false);
    toe.updateWorldMatrix(true, false);
    ankleAt.setFromMatrixPosition(ankle.matrixWorld);
    toeAt.setFromMatrixPosition(toe.matrixWorld);
    patch.current.position.set(
      (ankleAt.x + toeAt.x) / 2,
      floor + OVER_FLOOR,
      (ankleAt.z + toeAt.z) / 2,
    );
    patch.current.rotation.y = Math.atan2(toeAt.x - ankleAt.x, toeAt.z - ankleAt.z);
    const lifted = Math.max(0, ankleAt.y - floor - ANKLE) / GONE;
    material.opacity = DARK * Math.max(0, 1 - lifted);
  });
  return (
    <group ref={patch} visible={false}>
      <mesh material={material} rotation-x={-Math.PI / 2}>
        <planeGeometry args={[FOOT_WIDE, FOOT_LONG]} />
      </mesh>
    </group>
  );
}

export function ContactShade({
  cast,
  chair,
}: {
  readonly cast: readonly StillActor[];
  readonly chair: StageChair | undefined;
}): React.JSX.Element {
  const underChair = useMemo(contactShade, []);
  return (
    <>
      {cast
        .filter((one) => one.on === undefined)
        .flatMap(({ id, y }) =>
          ([0, 1] as const).map((side) => (
            <FootShade key={`${id}-${String(side)}`} who={id} side={side} floor={y ?? 0} />
          )),
        )}
      {chair === undefined || chair.on !== undefined ? null : (
        <mesh
          material={underChair}
          position={[chair.at[0], chair.at[1] + OVER_FLOOR, chair.at[2]]}
          rotation-x={-Math.PI / 2}
        >
          <planeGeometry args={[UNDER_CHAIR, UNDER_CHAIR]} />
        </mesh>
      )}
    </>
  );
}
