/**
 * Every escalator's steps, moving. One instanced mesh for all of them,
 * placed each frame from the pure step path in `@roomate/sim`, and the two
 * handrail materials scrolled at the same speed so the rubber visibly runs
 * with the steps. The fixed parts are in the shell (`escalatorModel.ts`).
 */

import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { type InstancedMesh, Matrix4, Quaternion, Vector3 } from 'three';
import { MALL_ESCALATORS, mallLevelY } from '@roomate/content';
import { escalatorHeight, escalatorStepU, handrailTravel } from '@roomate/sim';
import { MALL_ESCALATOR_PATH, stepGeometry } from './escalatorModel.ts';
import { mallMaterials } from './mallMaterials.ts';

const PATH = MALL_ESCALATOR_PATH;
const COUNT = PATH.steps * MALL_ESCALATORS.length;

const matrix = new Matrix4();
const position = new Vector3();
const turn = new Quaternion();
const turned = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), Math.PI);
const unit = new Vector3(1, 1, 1);

interface EscalatorsProps {
  /** Sim seconds: the steps are a pure function of it. */
  readonly seconds: () => number;
}

export function Escalators({ seconds }: EscalatorsProps): React.JSX.Element {
  const mesh = useRef<InstancedMesh>(null);
  const geometry = useMemo(() => stepGeometry(), []);
  const materials = mallMaterials();
  useEffect(() => () => geometry.dispose(), [geometry]);

  useFrame(() => {
    const steps = mesh.current;
    if (steps === null) return;
    const t = seconds();
    let index = 0;
    for (const def of MALL_ESCALATORS) {
      const y = mallLevelY(def.from);
      for (let i = 0; i < PATH.steps; i += 1) {
        const u = escalatorStepU(PATH, i, t, def.direction);
        position.set(def.x + u * def.heading, y + escalatorHeight(PATH, u) + 0.014, def.z);
        if (def.heading === 1) turn.identity();
        else turn.copy(turned);
        matrix.compose(position, turn, unit);
        steps.setMatrixAt(index, matrix);
        index += 1;
      }
    }
    steps.instanceMatrix.needsUpdate = true;
    const up = materials.handrailUp.map;
    const down = materials.handrailDown.map;
    if (up !== null) up.offset.x = -handrailTravel(t, 'up');
    if (down !== null) down.offset.x = -handrailTravel(t, 'down');
  });

  return (
    <instancedMesh
      ref={mesh}
      args={[geometry, materials.step, COUNT]}
      castShadow
      receiveShadow
      frustumCulled={false}
    />
  );
}
