/**
 * Everybody in the crowd has his feet on the ground when he sits.
 *
 * On 24 December the cook on the coast halt's bench hung a hand over the
 * paving: his seat was a raccoon's height and his legs were still too short
 * for it, and only the player went on to his toes. Every model is sat here
 * as `CrowdNear` sits it, on the shipped body.
 */

import { describe, expect, it } from 'vitest';
import { AnimationMixer, Group, SkinnedMesh, Vector3 } from 'three';
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { CROWD_MODEL_IDS, FIGURE_HEIGHT_M, REST } from '@roomate/content';
import { makeCitizens } from '@roomate/sim';
import { loadFile } from '../../scene/clips/posedBody.testkit.ts';
import { applySit, resolveLifeRig } from '../../scene/motionLife.ts';
import { bendLegs, findLegs } from '../../scene/seatedLegs.ts';
import { findBone } from '../../scene/studio/idlePose.ts';
import { nearUrl } from './crowdCasting.ts';
import { measureModel } from './crowdBake.ts';
import { perchM, solesAt } from './perch.ts';

const { cushionM, kneeM } = REST.seat.cut;
/** Nobody sees this much air under a foot. */
const AIR_M = 0.02;
/** The shortest legs of all, on the shortest man in town, are allowed twice that. */
const SHORTEST = { id: 'shopkeeper', airM: 0.04 };
const SUNK_M = 0.02;

/** How tall the town's people are, metres, read off the people themselves. */
const people = makeCitizens(
  'on the bench',
  { ways: [], stations: [{ id: 'home', kind: 'home', x: 0, z: 0, facing: 0, way: 0, at: 0 }] },
  600,
);
const heightsOf = (young: boolean): readonly number[] => {
  const all = people
    .filter(({ look }) => (look.kind.young === true) === young)
    .map(({ look }) => look.height * FIGURE_HEIGHT_M);
  const [low, high] = [Math.min(...all), Math.max(...all)];
  return [low, (low + high) / 2, high];
};
const [grown, small] = [heightsOf(false), heightsOf(true)];

describe('a passer-by on a bench', () => {
  it.each(CROWD_MODEL_IDS)(
    '%s has his feet down and his legs over the edge, short or tall',
    async (id) => {
      const gltf = await loadFile(nearUrl(id));
      const measure = measureModel(gltf);
      const wrong: string[] = [];
      for (const heightM of [...small, ...grown]) {
        const scene = clone(gltf.scene);
        const group = new Group().add(scene);
        scene.scale.setScalar(1 / measure.height);
        scene.position.copy(measure.centre).multiplyScalar(-1 / measure.height);
        group.scale.setScalar(heightM);
        const forward = perchM(measure.leg, heightM, cushionM);
        group.position.set(0, cushionM - measure.seat * heightM, forward - measure.ahead * heightM);
        const mixer = new AnimationMixer(scene);
        const idle = gltf.animations.find(({ name }) => name === 'idle');
        if (idle !== undefined) mixer.clipAction(idle).play();
        mixer.setTime(0);
        group.updateMatrixWorld(true);
        applySit(resolveLifeRig(scene), 1);
        group.updateMatrixWorld(true);
        const legs = findLegs((name) => findBone(scene, name));
        bendLegs(
          legs,
          new Vector3(0, 0, 1),
          1,
          measure.ankle * heightM,
          solesAt(measure.leg.soles, heightM),
          REST.seat.feet.reach.perched,
        );
        group.updateMatrixWorld(true);

        let low = Infinity;
        scene.traverse((node) => {
          if (!(node instanceof SkinnedMesh)) return;
          const mesh = node as SkinnedMesh;
          const feet = new Set(
            mesh.skeleton.bones.flatMap(({ name }, i) => (/Foot|Toe/.test(name) ? [i] : [])),
          );
          const joints = mesh.geometry.getAttribute('skinIndex');
          const weights = mesh.geometry.getAttribute('skinWeight');
          const at = new Vector3();
          for (let i = 0; i < joints.count; i += 1) {
            let held = 0;
            for (let k = 0; k < 4; k += 1)
              if (feet.has(joints.getComponent(i, k))) held += weights.getComponent(i, k);
            if (held > 0.5)
              low = Math.min(low, mesh.getVertexPosition(i, at).applyMatrix4(mesh.matrixWorld).y);
          }
        });
        const tall = `${heightM.toFixed(2)} m tall`;
        /* A child's legs swing. */
        const most = id === SHORTEST.id ? SHORTEST.airM : AIR_M;
        if (grown.includes(heightM) && low > most) wrong.push(`${tall}: ${low.toFixed(3)} of air`);
        if (low < -SUNK_M) wrong.push(`${tall}: ${(-low).toFixed(3)} in the ground`);
        /* The bone in the middle of his thigh, where the seat ends. */
        for (const { thigh, shin } of legs) {
          const [hip, knee] = [thigh, shin].map((bone) => bone.getWorldPosition(new Vector3()));
          if (hip === undefined || knee === undefined) continue;
          if (knee.z < kneeM) wrong.push(`${tall}: a knee short of the edge`);
          const along = (kneeM - hip.z) / (knee.z - hip.z);
          if (along > 0 && hip.y + (knee.y - hip.y) * along < cushionM)
            wrong.push(`${tall}: a thigh through the seat`);
        }
      }
      expect([...new Set(wrong)]).toEqual([]);
    },
    30_000,
  );
});
