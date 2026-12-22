/**
 * On wheels: in the car, and on a bicycle, on the shipped models.
 *
 * The founder's films had tails hanging under the car (17 December). The
 * trip's own test asks where the seats are; this asks where the fur is, in
 * every clip that plays in a seat of the car. The bicycle's arithmetic was
 * only ever checked on three loose bones, so here it is on the riders.
 */

import { describe, expect, it } from 'vitest';
import { AnimationMixer, SkinnedMesh, Vector3, type Object3D, type Quaternion } from 'three';
import { clone as cloneSkeleton } from 'three/examples/jsm/utils/SkeletonUtils.js';
import {
  AUTHORED_CLIP_DEFS,
  CHARACTERS,
  CYCLING,
  HERO_CAR,
  HERO_SEATS,
  RIDE_POSE,
  carSeatRow,
} from '@roomate/content';
import { RIDERS } from '../../world/life/crowdBake.ts';
import { seatRest } from '../../world/vehicles/hero/ride.ts';
import { resolveLifeRig, type LifeRig } from '../motionLife.ts';
import { tuckedPositions } from '../furLife.ts';
import { applyRide, hipOf, legLengthOf } from '../ridePose.ts';
import { loadBody, loadFile } from './posedBody.testkit.ts';

const CAST = CHARACTERS.flatMap((c) => (c.model === null ? [] : [{ id: c.id, model: c.model }]));
/** From the cabin floor down to the car's underside: fur past this shows beneath the car. */
const PAN_M = 0.19;
/** How far off the pedal or the grip a paw may be, in his own leg lengths. */
const TOUCH = 0.07;

const CAR_CLIPS = {
  front: ['drive', 'car-seated', 'car-belt', 'car-unbelt'],
  rear: ['car-seated-rear', 'car-belt-rear', 'car-unbelt-rear'],
} as const;

describe.each(CAST)('$id in the car', ({ model }) => {
  it('keeps his feet and his tail inside it, over its floor and between its sides', async () => {
    const body = await loadBody(model);
    const wrong = new Set<string>();
    for (const seat of HERO_SEATS) {
      const { origin } = seatRest(seat);
      /* His tail may press against the door's lining. */
      const side = 0.86 * HERO_CAR.fit;
      for (const clip of CAR_CLIPS[carSeatRow(seat) === 'front' ? 'front' : 'rear']) {
        if (clip === 'drive' && seat !== 'driver') continue;
        for (let k = 0; k < 5; k += 1) {
          const { points } = body.pose(clip, (AUTHORED_CLIP_DEFS[clip].seconds * k) / 5);
          let low = 0;
          let out = 0;
          points.forEach((p, i) => {
            low = Math.min(low, p.y);
            if ((body.tail[i] ?? 0) > 0.3) out = Math.max(out, Math.abs(p.x + origin.x) - side);
          });
          if (low < -PAN_M) wrong.add(`${seat} ${clip}: ${low.toFixed(2)} under the floor`);
          if (out > 0) wrong.add(`${seat} ${clip}: tail ${out.toFixed(2)} out of the side`);
        }
      }
    }
    expect([...wrong].slice(0, 12)).toEqual([]);
  }, 120_000);
});

describe.each(RIDERS)('%s on a bicycle', (id) => {
  const place = (bone: Object3D | undefined): Vector3 => {
    if (bone === undefined) throw new Error('a bone is missing');
    return bone.getWorldPosition(new Vector3());
  };

  async function rider(): Promise<{ root: Object3D; rig: LifeRig; reset: () => void }> {
    const url = CAST.find((c) => (c.id as string) === id)?.model;
    if (url === undefined) throw new Error(`${id} has no model`);
    const gltf = await loadFile(url);
    const root = cloneSkeleton(gltf.scene);
    const idle = gltf.animations.find(({ name }) => name === 'idle');
    if (idle === undefined) throw new Error(`${id} has no idle`);
    const mixer = new AnimationMixer(root);
    mixer.clipAction(idle).play();
    mixer.setTime(0);
    const still = new Map<Object3D, Quaternion>();
    root.traverse((bone) => still.set(bone, bone.quaternion.clone()));
    return {
      root,
      rig: resolveLifeRig(root),
      reset: () => {
        for (const [bone, turn] of still) bone.quaternion.copy(turn);
        root.updateMatrixWorld(true);
      },
    };
  }

  it('has both feet on the pedals and both paws on the bars all the way round', async () => {
    const { root, rig, reset } = await rider();
    const wrong: string[] = [];
    for (let f = 0; f < CYCLING.rideFrames; f += 1) {
      const crank = (f / CYCLING.rideFrames) * Math.PI * 2;
      reset();
      const leg = legLengthOf(rig);
      const over = Math.min(...rig.foot.map((foot) => place(foot).y)) / leg;
      applyRide(rig, crank);
      root.updateMatrixWorld(true);
      const hip = hipOf(rig, new Vector3());
      for (const index of [0, 1] as const) {
        const angle = crank + (index === 0 ? 0 : Math.PI);
        const foot = place(rig.foot[index]).sub(hip).divideScalar(leg);
        const down = -RIDE_POSE.crankDown + over + Math.cos(angle) * RIDE_POSE.crankRadius;
        const ahead = RIDE_POSE.crankForward + Math.sin(angle) * RIDE_POSE.crankRadius;
        const off = Math.hypot(foot.y - down, foot.z - ahead);
        if (off > TOUCH) wrong.push(`foot ${String(index)} at ${String(f)}: ${off.toFixed(2)} off`);
        const hand = place(rig.fore[index]?.children.find(({ name }) => name.includes('Hand')))
          .sub(hip)
          .divideScalar(leg);
        const reach = Math.hypot(hand.y - RIDE_POSE.gripUp, hand.z - RIDE_POSE.gripForward);
        if (reach > TOUCH)
          wrong.push(`paw ${String(index)} at ${String(f)}: ${reach.toFixed(2)} off`);
      }
    }
    expect(wrong.slice(0, 8)).toEqual([]);
  }, 120_000);

  it.each([
    ['riding', false],
    ['stopped, a foot down', true],
  ])(
    'keeps all of him, tail too, off the road: %s',
    async (_, footDown) => {
      const { root, rig, reset } = await rider();
      reset();
      const leg = legLengthOf(rig);
      const drop = applyRide(rig, Math.PI * 0.2, footDown) * leg;
      root.updateMatrixWorld(true);
      const road =
        drop + hipOf(rig, new Vector3()).y - (RIDE_POSE.crankDown + RIDE_POSE.bbHeight) * leg;
      let low = Infinity;
      const v = new Vector3();
      root.traverse((node) => {
        if (!(node instanceof SkinnedMesh)) return;
        const mesh = node as SkinnedMesh;
        /* As the street bakes him: tail up, as on any seat (`crowdBake.ts`). */
        const tucked = tuckedPositions(mesh);
        if (tucked !== null) mesh.geometry.setAttribute('position', tucked);
        for (let i = 0; i < mesh.geometry.getAttribute('position').count; i += 1) {
          mesh.getVertexPosition(i, v);
          low = Math.min(low, v.applyMatrix4(mesh.matrixWorld).y);
        }
      });
      const off = (low - road) / leg;
      expect(off, 'leg lengths off the road').toBeGreaterThan(-0.05);
      if (footDown) expect(off, 'his foot on it').toBeLessThan(0.05);
    },
    120_000,
  );
});
