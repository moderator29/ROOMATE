/**
 * His toes stay out of the floor. At a push-off the heel is up and the ball
 * of the foot is down, and stiff toes went as much as four centimetres into
 * the ground at a run (23 December, the landing's shop run).
 */

import { expect, it } from 'vitest';
import { Vector3 } from 'three';
import { CHARACTERS, GAIT_FEEL, MOVEMENT, STAND_IN_MODEL } from '@roomate/content';
import { loadFile } from '../clips/posedBody.testkit.ts';
import { toesAhead } from '../footPlant.ts';
import { createWalker, heldAt } from './walkHarness.testkit.ts';

it.each(CHARACTERS.map((c) => c.id))('%s bends his toes at the push-off', async (id) => {
  const character = CHARACTERS.find((c) => c.id === id);
  if (character === undefined) throw new Error(id);
  const gltf = await loadFile(character.model ?? STAND_IN_MODEL);
  const bone = (name: string) => {
    const found = gltf.scene.getObjectByName(`mixamorig${name}`);
    if (found === undefined) throw new Error(`${id} has no ${name}`);
    return found;
  };
  const feet = (['Left', 'Right'] as const).map((side) => {
    const [foot, toe] = [bone(`${side}Foot`), bone(`${side}ToeBase`)];
    const points = toesAhead(gltf.scene, bone(`${side}UpLeg`), foot, toe);
    if (points === null) throw new Error(`${id}'s toes point nowhere`);
    return { foot, toe, points };
  });
  const walker = createWalker(gltf, character);
  const [heel, ball, tip] = [new Vector3(), new Vector3(), new Vector3()];
  let deepest = 0;
  for (const speed of [1, MOVEMENT.walkSpeed, MOVEMENT.runSpeed]) {
    walker.walk(() => heldAt(speed), 1);
    for (let i = 0; i < 60; i += 1) {
      walker.walk(() => heldAt(speed), 1 / 60);
      for (const { foot, toe, points } of feet) {
        foot.getWorldPosition(heel);
        toe.getWorldPosition(ball);
        const reach = heel.distanceTo(ball) * GAIT_FEEL.lock.toes;
        tip.copy(points).transformDirection(toe.matrixWorld).multiplyScalar(reach).add(ball);
        deepest = Math.min(deepest, tip.y - walker.floorY);
      }
    }
  }
  expect(deepest).toBeGreaterThan(-0.01);
});
