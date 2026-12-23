/**
 * Tuesday, drawn: the Freeloader's cat (`docs/design/PET.md`).
 *
 * A real cat on four legs, on Meshy's quadruped rig, sized beside the
 * raccoons the way a house cat is beside people. The clip it plays is
 * named by the caller (`CAT_LOOK.clip` maps each behaviour to one) and
 * blends into the next, so a cat that stands up from a loaf to walk to its
 * bowl flows instead of popping.
 */

import { useEffect, useMemo } from 'react';
import { useAnimations, useGLTF } from '@react-three/drei';
import { Box3, Mesh, Vector3, type Group } from 'three';
import { clone as cloneSkeleton } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { CAT_LOOK, type CatClip } from '@roomate/content';
import { throwsShadow } from './sunBody.ts';

const MODEL = '/assets/pets/tuesday.glb';

export interface CatRigProps {
  readonly clip: CatClip;
  readonly position: readonly [number, number, number];
  /** Radians, 0 is +Z, as the movers report facing. */
  readonly facing: number;
}

export function CatRig({ clip, position, facing }: CatRigProps): React.JSX.Element {
  const { scene, animations } = useGLTF(MODEL);
  /* Each cat its own skeleton, measured once: its feet on the floor, its ears at `heightM`. */
  const { body, scale, lift } = useMemo(() => {
    const copy = cloneSkeleton(scene) as Group;
    copy.traverse((o) => {
      if (o instanceof Mesh) {
        throwsShadow(o as Mesh);
        o.receiveShadow = true;
      }
    });
    const box = new Box3().setFromObject(copy);
    const size = box.getSize(new Vector3());
    const s = size.y > 0 ? CAT_LOOK.heightM / size.y : 1;
    return { body: copy, scale: s, lift: -box.min.y * s };
  }, [scene]);
  const { actions } = useAnimations(animations, body);

  useEffect(() => {
    const action = actions[clip] ?? actions['idle'];
    if (!action) return;
    action.reset().fadeIn(CAT_LOOK.blendSeconds).play();
    return () => {
      action.fadeOut(CAT_LOOK.blendSeconds);
    };
  }, [actions, clip]);

  return (
    <group position={[position[0], position[1], position[2]]} rotation={[0, facing, 0]}>
      <group position={[0, lift, 0]} scale={scale}>
        <primitive object={body} />
      </group>
    </group>
  );
}
