import { describe, expect, it } from 'vitest';
import {
  Bone,
  BoxGeometry,
  Group,
  MeshStandardMaterial,
  ShaderChunk,
  Skeleton,
  SkinnedMesh,
  Vector2,
  Vector3,
  Vector4,
  type WebGLProgramParametersWithUniforms,
  type WebGLRenderer,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { FUR_LIFE } from '@roomate/content';
import {
  FurDriver,
  followFur,
  injectFur,
  shadeInside,
  installFur,
  layTail,
  markFur,
  type FurUniforms,
} from './furLife.ts';
import { bendPoint } from './tailBend.ts';

/** A stand-in raccoon, 1.3 tall, facing +z: a body, a tail out behind the hips, two ears on top. */
function standIn(): ReturnType<typeof mergeGeometries> {
  const body = new BoxGeometry(0.5, 1.2, 0.4, 2, 24, 2).translate(0, 0.6, 0);
  const tail = new BoxGeometry(0.1, 0.1, 0.4, 1, 1, 4).translate(0, 0.45, -0.4);
  const earL = new BoxGeometry(0.06, 0.1, 0.04).translate(-0.15, 1.25, 0);
  const earR = new BoxGeometry(0.06, 0.1, 0.04).translate(0.15, 1.25, 0);
  return mergeGeometries([body, tail, earL, earR].map((g) => g.toNonIndexed()));
}

/** The stand-in on two bones, in a material of its own. */
function skinned(): { root: Group; mesh: SkinnedMesh; material: MeshStandardMaterial } {
  const hips = new Bone();
  hips.name = 'mixamorigHips';
  hips.position.set(0, 0.45, 0);
  const head = new Bone();
  head.name = 'mixamorigHead';
  head.position.set(0, 0.55, 0);
  hips.add(head);
  const geometry = standIn();
  if (geometry === null) throw new Error('stand-in did not merge');
  const material = new MeshStandardMaterial();
  const mesh = new SkinnedMesh(geometry, material);
  mesh.add(hips);
  mesh.updateMatrixWorld(true);
  mesh.bind(new Skeleton([hips, head]));
  const root = new Group().add(mesh);
  return { root, mesh, material };
}

describe('a raccoon’s tail and ears', () => {
  it('finds the tail behind the hips and the ears either side of the head', () => {
    const geometry = standIn();
    const shape = markFur(geometry, new Vector3(0, 0.45, 0), new Vector3(0, 1.0, 0));
    expect(shape.pivot).not.toBeNull();
    expect(shape.hasEars).toBe(true);
    const fur = geometry.getAttribute('roomateFur');
    const position = geometry.getAttribute('position');
    let tailTip = 0;
    let frontTail = 0;
    let left = 0;
    let right = 0;
    for (let i = 0; i < position.count; i += 1) {
      const z = position.getZ(i);
      const y = position.getY(i);
      if (z < -0.55) tailTip = Math.max(tailTip, fur.getX(i));
      if (z > 0.1) frontTail = Math.max(frontTail, fur.getX(i));
      if (y > 1.28 && position.getX(i) < -0.1) left = Math.min(left, fur.getY(i));
      if (y > 1.28 && position.getX(i) > 0.1) right = Math.max(right, fur.getY(i));
    }
    expect(tailTip).toBeGreaterThan(0.9);
    expect(frontTail).toBe(0);
    expect(left).toBeLessThan(-0.5);
    expect(right).toBeGreaterThan(0.5);
  });

  it('leaves a body with no tail alone', () => {
    const body = new BoxGeometry(0.5, 1.2, 0.4, 2, 24, 2).translate(0, 0.6, 0);
    expect(markFur(body, new Vector3(0, 0.45, 0), null).pivot).toBeNull();
  });

  it('sways, flicks now and then, and twitches each ear, within its limits', () => {
    const uniforms: FurUniforms = {
      roomateFurTail: { value: 0 },
      roomateFurTip: { value: 0 },
      roomateFurLift: { value: 0 },
      roomateFurRoom: { value: { minus: FUR_LIFE.room.most, plus: FUR_LIFE.room.most } },
      roomateFurTuck: { value: 0 },
      roomateTailRoot: { value: new Vector3() },
      roomateTailAlong: { value: new Vector3() },
      roomateTailTurn: { value: new Vector3() },
      roomateTailBend: { value: new Vector4() },
      roomateTailClimbs: { value: new Vector2() },
      roomateTailPress: { value: new Vector3(1, 1, 1) },
      roomateTailClimb: { value: new Vector3() },
      roomateFurEarL: { value: 0 },
      roomateFurEarR: { value: 0 },
      roomateFurPivot: { value: new Vector3() },
      roomateFurEarY: { value: 0 },
      roomateFurEarX: { value: 0 },
      roomateBellyAt: { value: new Vector3() },
      roomateBellyReach: { value: new Vector3(1, 1, 1) },
      roomateBellyBy: { value: new Vector3() },
    };
    const driver = new FurDriver(7);
    let widest = 0;
    let twitched = 0;
    const trace: number[] = [];
    for (let i = 0; i < 60 * 20; i += 1) {
      driver.step(uniforms, 1 / 60, 0);
      widest = Math.max(widest, Math.abs(uniforms.roomateFurTail.value));
      twitched = Math.max(twitched, uniforms.roomateFurEarL.value, uniforms.roomateFurEarR.value);
      trace.push(uniforms.roomateFurTail.value);
    }
    expect(widest).toBeGreaterThan(FUR_LIFE.sway);
    expect(widest).toBeLessThanOrEqual(FUR_LIFE.sway + FUR_LIFE.flick + 1e-6);
    expect(twitched).toBeGreaterThan(FUR_LIFE.twitch * 0.5);
    const again = new FurDriver(7);
    const replay: number[] = [];
    for (let i = 0; i < 60 * 20; i += 1) {
      again.step(uniforms, 1 / 60, 0);
      replay.push(uniforms.roomateFurTail.value);
    }
    expect(replay).toEqual(trace);
  });

  it('leaves the tail behind on a turn, and it swings past before it settles', () => {
    const uniforms = installFur(skinned().root) as FurUniforms;
    const plain = installFur(skinned().root) as FurUniforms;
    const driver = new FurDriver(5);
    const calm = new FurDriver(5);
    const run = (turn: number, seconds: number): number[] => {
      const out: number[] = [];
      for (let i = 0; i < seconds * 60; i += 1) {
        driver.step(uniforms, 1 / 60, 0, false, { turn, speed: 0, phase: 0, pricks: 0, belly: 0 });
        calm.step(plain, 1 / 60, 0, false, { turn: 0, speed: 0, phase: 0, pricks: 0, belly: 0 });
        /* The same sway and flicks on both, so the difference is the turn's own. */
        out.push(uniforms.roomateFurTail.value - plain.roomateFurTail.value);
      }
      return out;
    };
    expect(Math.min(...run(6, 0.4))).toBeLessThan(-0.35);
    const after = run(0, 2);
    expect(Math.max(...after)).toBeGreaterThan(0.1);
    expect(Math.abs(after.at(-1) ?? 1)).toBeLessThan(0.02);
    expect(Math.abs(uniforms.roomateFurTip.value)).toBeLessThan(0.05);
  });

  it('hangs a big belly on him that gets there after he does, and none on anybody else', () => {
    const walk = (belly: number): { by: Vector3[]; stopped: Vector3[]; tall: number } => {
      const uniforms = installFur(skinned().root) as FurUniforms;
      const driver = new FurDriver(5);
      const step = (speed: number, phase: number): Vector3 => {
        driver.step(uniforms, 1 / 60, 1, false, { turn: 0, speed, phase, pricks: 0, belly });
        return uniforms.roomateBellyBy.value.clone();
      };
      const by = Array.from({ length: 240 }, (_, i) => step(2.2, (i / 60) * 0.8)).slice(120);
      const stopped = Array.from({ length: 180 }, () => step(0, 0));
      return { by, stopped, tall: uniforms.roomateBellyReach.value.y / FUR_LIFE.belly.reach[1] };
    };
    const { by, stopped, tall } = walk(1);
    /* Side to side and up and down enough to see, and never off him. */
    expect(Math.max(...by.map((at) => at.x)) / tall).toBeGreaterThan(0.015);
    expect(Math.max(...by.map((at) => at.y)) / tall).toBeGreaterThan(0.015);
    for (const at of [...by, ...stopped]) expect(at.length() / tall).toBeLessThan(0.09);
    /* He has stopped and it has not: on past him, then back to rest. */
    expect(Math.max(...stopped.map((at) => at.z)) / tall).toBeGreaterThan(0.004);
    expect((stopped.at(-1) as Vector3).length() / tall).toBeLessThan(0.002);
    for (const at of walk(0).by) expect(at.length()).toBe(0);
  });

  it('is not thrown by one very long frame, a tab come back to', () => {
    const uniforms = installFur(skinned().root) as FurUniforms;
    const driver = new FurDriver(5);
    const { most, tipReach } = FUR_LIFE.trail;
    driver.step(uniforms, 30, 1, false, { turn: 40, speed: 3.6, phase: 0.3, pricks: 0, belly: 0 });
    for (let i = 0; i < 120; i += 1) {
      expect(Math.abs(uniforms.roomateFurTail.value)).toBeLessThan(2 * most);
      expect(Math.abs(uniforms.roomateFurTip.value)).toBeLessThan(2 * most * tipReach);
      expect(Math.abs(uniforms.roomateFurLift.value)).toBeLessThan(2 * most);
      driver.step(uniforms, 1 / 60, 1, false, {
        turn: 0,
        speed: 3.6,
        phase: 0.3,
        pricks: 0,
        belly: 0,
      });
    }
  });

  it('goes into a shader once, however many times the rig installs it', () => {
    /* Found filming Film 3: a sunburn change installed it twice and the shader would not compile. */
    const uniforms = (tail: number): FurUniforms => ({
      roomateFurTail: { value: tail },
      roomateFurTip: { value: 0 },
      roomateFurLift: { value: 0 },
      roomateFurRoom: { value: { minus: FUR_LIFE.room.most, plus: FUR_LIFE.room.most } },
      roomateFurTuck: { value: 0 },
      roomateTailRoot: { value: new Vector3() },
      roomateTailAlong: { value: new Vector3() },
      roomateTailTurn: { value: new Vector3() },
      roomateTailBend: { value: new Vector4() },
      roomateTailClimbs: { value: new Vector2() },
      roomateTailPress: { value: new Vector3(1, 1, 1) },
      roomateTailClimb: { value: new Vector3() },
      roomateFurEarL: { value: 0 },
      roomateFurEarR: { value: 0 },
      roomateFurPivot: { value: new Vector3() },
      roomateFurEarY: { value: 1 },
      roomateFurEarX: { value: 0 },
      roomateBellyAt: { value: new Vector3() },
      roomateBellyReach: { value: new Vector3(1, 1, 1) },
      roomateBellyBy: { value: new Vector3() },
    });
    const shader = {
      uniforms: {} as Record<string, unknown>,
      vertexShader: '#include <common>\nvoid main() {\n#include <begin_vertex>\n}',
    };
    const second = uniforms(2);
    injectFur(shader, uniforms(1));
    injectFur(shader, second);
    expect(shader.vertexShader.split('uniform float roomateFurTail;').length - 1).toBe(1);
    expect(shader.vertexShader.split('float tailW').length - 1).toBe(1);
    expect(shader.uniforms['roomateFurTail']).toBe(second.roomateFurTail);
  });

  it('shades the inside of his sleeves, once however often it is asked', () => {
    const shader = { fragmentShader: 'void main() {\n#include <map_fragment>\n}' };
    shadeInside(shader);
    shadeInside(shader);
    expect(shader.fragmentShader.split('!gl_FrontFacing').length - 1).toBe(1);
    expect(shader.fragmentShader.indexOf('!gl_FrontFacing')).toBeGreaterThan(
      shader.fragmentShader.indexOf('#include <map_fragment>'),
    );
  });

  it('compiles once on a material installed twice (a crowd slot re-mounted)', () => {
    const { root, material } = skinned();
    const first = installFur(root);
    const second = installFur(root);
    expect(first).not.toBeNull();
    expect(second).not.toBeNull();
    const shader: WebGLProgramParametersWithUniforms = {
      uniforms: {},
      vertexShader: `#include <common>\nvoid main() {\n#include <begin_vertex>\n}`,
      fragmentShader: ShaderChunk.common,
    } as unknown as WebGLProgramParametersWithUniforms;
    material.onBeforeCompile(shader, {} as WebGLRenderer);
    expect(shader.vertexShader.split('attribute vec2 roomateFur;').length).toBe(2);
    expect(shader.uniforms['roomateFurTail']).toBe(second?.roomateFurTail);
  });

  it('lies down along his legs when he does, and curls round again when he sits up', () => {
    const { root, mesh } = skinned();
    const fur = installFur(root);
    if (fur === null) throw new Error('the stand-in has no tail');
    const { bend, laid, height } = markFur(mesh.geometry, new Vector3(), null);
    /* The tip, taken round the corner: down past his root, and hardly behind it. */
    const tip = bendPoint(laid.root.clone().addScaledVector(laid.along, 0.4), laid).sub(laid.root);
    expect(tip.y).toBeLessThan(-0.25);
    expect(tip.z).toBeGreaterThan(-2 * FUR_LIFE.laid.press * height);
    layTail(fur, 1, 0);
    expect(fur.roomateTailTurn.value).toBe(bend.turn);
    expect(fur.roomateFurTuck.value).toBe(1);
    /* Nothing of one curl is left when the other begins. */
    layTail(fur, 1, 0.5);
    expect(fur.roomateFurTuck.value).toBeCloseTo(0, 5);
    layTail(fur, 1, 1);
    expect(fur.roomateTailTurn.value).toBe(laid.turn);
    expect(fur.roomateFurTuck.value).toBe(1);
  });

  it('is worn by his far levels too, folding with him when he sits', () => {
    const near = skinned();
    const far = skinned();
    const lead = installFur(near.root);
    followFur(far.mesh, near.material);
    const shader = {
      uniforms: {},
      vertexShader: `#include <common>\nvoid main() {\n#include <begin_vertex>\n}`,
      fragmentShader: ShaderChunk.common,
    } as unknown as WebGLProgramParametersWithUniforms;
    far.material.onBeforeCompile(shader, {} as WebGLRenderer);
    expect(lead).not.toBeNull();
    expect(shader.uniforms['roomateFurTuck']).toBe(lead?.roomateFurTuck);
    expect(shader.vertexShader).toContain('bentTail(fromRoot, roomateFurTuck)');
    expect(far.mesh.geometry.getAttribute('roomateFur').count).toBeGreaterThan(0);
  });
});
