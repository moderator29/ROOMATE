/**
 * His paws are on what he carries: how far the nearest of his paw's skin is
 * from the stool, read off the drawn skeleton over a whole run.
 */

import { AnimationMixer, Group, Matrix4, Vector3, type Bone, type SkinnedMesh } from 'three';
import { describe, expect, it } from 'vitest';
import { PORTER, getCharacter, type CharacterId } from '@roomate/content';
import { PORTER_RULES, handStep, newHand, startRun, tickRun } from '@roomate/sim';
import { authoredClips } from '../../scene/clips/authorClips.ts';
import { loadFile } from '../../scene/clips/posedBody.testkit.ts';
import { applyNormalisation, measureNormalisation } from '../../scene/normaliseCharacter.ts';
import { ease } from '../kit/index.ts';
import { Carry, STOOL } from './carry.ts';

const DT = 1 / 60;

interface Paw {
  readonly mesh: SkinnedMesh;
  readonly skin: readonly number[];
}

/** The skin that is mostly a hand's: every third point of it. */
function pawOf(root: Group, side: 'Left' | 'Right'): Paw {
  let paw: Paw | null = null;
  root.traverse((child) => {
    const mesh = child as SkinnedMesh;
    if (paw !== null || !mesh.isSkinnedMesh) return;
    const mine = mesh.skeleton.bones.map((bone: Bone) => bone.name.includes(`${side}Hand`));
    const index = mesh.geometry.getAttribute('skinIndex');
    const weight = mesh.geometry.getAttribute('skinWeight');
    const skin: number[] = [];
    for (let i = 0; i < index.count; i += 1) {
      let share = 0;
      for (let k = 0; k < 4; k += 1) {
        if (mine[index.getComponent(i, k)] === true) share += weight.getComponent(i, k);
      }
      if (share > 0.6) skin.push(i);
    }
    if (skin.length > 0) paw = { mesh, skin: skin.filter((_, i) => i % 3 === 0) };
  });
  if (paw === null) throw new Error(`no ${side} paw`);
  return paw;
}

/** One leg of the stool, as a box in its own space, and the way into it. */
function legSpace(side: 1 | -1, x: number, y: number, lean: number): Matrix4 {
  const { topOut, footOut, footDown } = STOOL.leg;
  const down = footDown - STOOL.seat.thick;
  const own = new Matrix4()
    .makeRotationZ(side * Math.atan2(footOut - topOut, down))
    .setPosition((side * (topOut + footOut)) / 2, -(footDown + STOOL.seat.thick) / 2, 0);
  return new Matrix4().makeRotationZ(-lean).setPosition(x, y, 0).multiply(own).invert();
}

const p = new Vector3();

function gap(paw: Paw, into: Matrix4): number {
  const { topOut, footOut, footDown, thick, depth } = STOOL.leg;
  const long = Math.hypot(footOut - topOut, footDown - STOOL.seat.thick);
  let least = Infinity;
  for (const i of paw.skin) {
    paw.mesh.getVertexPosition(i, p).applyMatrix4(paw.mesh.matrixWorld).applyMatrix4(into);
    least = Math.min(
      least,
      Math.hypot(
        Math.max(0, Math.abs(p.x) - thick / 2),
        Math.max(0, Math.abs(p.y) - long / 2),
        Math.max(0, Math.abs(p.z) - depth / 2),
      ),
    );
  }
  return least * 100;
}

/** Centimetres from the nearer and the further paw to the stool, every fourth tick with a load up. */
async function overARun(who: CharacterId): Promise<{ near: number[]; far: number[] }> {
  const gltf = await loadFile(getCharacter(who).model ?? '');
  const wrapper = new Group();
  wrapper.add(gltf.scene);
  const g = new Group();
  g.add(wrapper);
  const mixer = new AnimationMixer(gltf.scene);
  const idle = [...gltf.animations, ...authoredClips(gltf.scene, gltf.animations)].find(
    (clip) => clip.name === 'idle',
  );
  if (idle === undefined) throw new Error('no idle');
  mixer.clipAction(idle).play();
  /* One moment of the idle: in the game his stance holds him still through it. */
  mixer.setTime(0);
  g.updateMatrixWorld(true);
  applyNormalisation(wrapper, measureNormalisation(wrapper));
  const paws = [pawOf(g, 'Left'), pawOf(g, 'Right')] as const;

  const run = startRun(PORTER_RULES, 7);
  const hand = newHand();
  const carry = new Carry();
  const near: number[] = [];
  const far: number[] = [];
  let facing = 0;
  let bounce = 0;
  let held = 0;
  for (let tick = 0; !PORTER_RULES.done(run.state); tick += 1) {
    const next = run.state.throws[run.state.next];
    if (next !== undefined && run.state.phaseTick > next.tick + 20) {
      hand.x = handStep((next.landsAt + ((tick >> 7) % 3) * 0.05 - 0.05) / PORTER.reach) / 100;
    }
    tickRun(run, hand);
    const { state } = run;
    bounce = state.held.length > held ? 1 : bounce * Math.exp(-9 * DT);
    held = state.held.length;
    const pace = Math.abs(state.speed) < 0.12 ? 0 : Math.abs(state.speed);
    facing = ease(facing, Math.sign(state.speed) * Math.min(1, pace / 1.2) * 0.75, 12, DT);
    wrapper.rotation.y = facing;
    const free = state.phase !== 'van' && state.phaseTick > 70;
    carry.pose(g, state, { facing, bounce, time: tick * DT }, free, DT);
    if (state.phase !== 'van' || state.held.length === 0 || tick % 4 !== 0) continue;
    g.updateMatrixWorld(true);
    const y = STOOL.sits + carry.crown;
    const left = gap(paws[0], legSpace(1, state.x, y, state.lean));
    const right = gap(paws[1], legSpace(-1, state.x, y, state.lean));
    near.push(Math.min(left, right));
    far.push(Math.max(left, right));
  }
  return { near, far };
}

const mean = (all: readonly number[]): number => all.reduce((a, b) => a + b, 0) / all.length;

describe('his paws, while he carries', () => {
  it.each<CharacterId>(['boss', 'freeloader', 'cook', 'gymbro'])(
    '%s always has one on the stool, and nearly always both',
    async (who) => {
      const { near, far } = await overARun(who);
      expect(near.length).toBeGreaterThan(300);
      const both = far.filter((one) => one < 1).length / far.length;
      console.info(
        who,
        near.length,
        mean(near).toFixed(2),
        Math.max(...near).toFixed(2),
        mean(far).toFixed(2),
        Math.max(...far).toFixed(2),
        both.toFixed(2),
      );
      expect(Math.max(...near)).toBeLessThan(1);
      expect(both).toBeGreaterThan(0.8);
    },
    120_000,
  );
});
