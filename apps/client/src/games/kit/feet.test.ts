/**
 * How far a planted foot slides while the porter runs, read off the Boss's
 * own skeleton: under the walk and run clips, as he was drawn before, and
 * under planted feet, as he is drawn now. The thumb is a scripted average
 * player over a whole three-van run.
 */

import { AnimationMixer, Group, type AnimationAction, Vector3, type Object3D } from 'three';
import { beforeAll, describe, expect, it } from 'vitest';
import { MOVEMENT, PORTER, getCharacter } from '@roomate/content';
import { PORTER_RULES, handStep, newHand, startRun, tickRun } from '@roomate/sim';
import { authoredClips } from '../../scene/clips/authorClips.ts';
import { loadFile } from '../../scene/clips/posedBody.testkit.ts';
import { applyNormalisation, measureNormalisation } from '../../scene/normaliseCharacter.ts';
import { gaitForSpeed, type Gait } from '../../scene/gait.ts';
import { ease } from './cast.ts';
import { Feet, Limbs, type FeetBody } from './feet.ts';

const DT = 1 / 60;

/** The porter's body for every tick of a run: a thumb that sets off a third of a second after each throw. */
function run(seed: number): FeetBody[] {
  const one = startRun(PORTER_RULES, seed);
  const hand = newHand();
  const out: FeetBody[] = [];
  let facing = 0;
  while (!PORTER_RULES.done(one.state)) {
    const next = one.state.throws[one.state.next];
    if (next !== undefined && one.state.phaseTick > next.tick + 20) {
      hand.x = handStep(next.landsAt / PORTER.reach) / 100;
    }
    tickRun(one, hand);
    const { x, speed } = one.state;
    const pace = Math.abs(speed) < 0.12 ? 0 : Math.abs(speed);
    facing = ease(facing, Math.sign(speed) * Math.min(1, pace / 1.2) * 0.75, 12, DT);
    out.push({ x, z: 0, facing, vx: speed, vz: 0 });
  }
  return out;
}

interface Slide {
  readonly steps: number;
  /** Centimetres of floor a foot covers while it is down, for each step. */
  readonly each: number;
  readonly worst: number;
}

/** Adds up what each foot does on the floor while he is moving. */
class Ruler {
  readonly #was: (Vector3 | null)[] = [null, null];
  readonly #sums = [0, 0];
  readonly #all: number[] = [];

  read(which: number, at: Vector3, down: boolean, moving: boolean): void {
    const was = this.#was[which] ?? null;
    if (down && was !== null) {
      if (moving)
        this.#sums[which] = (this.#sums[which] ?? 0) + Math.hypot(at.x - was.x, at.z - was.z);
    } else if (!down && was !== null) {
      this.#all.push((this.#sums[which] ?? 0) * 100);
      this.#sums[which] = 0;
    }
    this.#was[which] = down ? at.clone() : null;
  }

  get slide(): Slide {
    const steps = this.#all.length;
    const each = this.#all.reduce((sum, one) => sum + one, 0) / Math.max(1, steps);
    return { steps, each, worst: Math.max(0, ...this.#all) };
  }
}

let root: Group;
let mixer: AnimationMixer;
const actions = new Map<string, AnimationAction>();
let ankles: readonly Object3D[];
let sole = 0;
let limbs: Limbs;
const at = new Vector3();

beforeAll(async () => {
  const gltf = await loadFile(getCharacter('boss').model ?? '');
  const wrapper = new Group();
  wrapper.add(gltf.scene);
  root = new Group();
  root.add(wrapper);
  mixer = new AnimationMixer(gltf.scene);
  const clips = [...gltf.animations, ...authoredClips(gltf.scene, gltf.animations)];
  for (const name of ['idle', 'walk', 'run']) {
    const clip = clips.find((one) => one.name === name);
    if (clip === undefined) throw new Error(`the Boss has no ${name}`);
    actions.set(name, mixer.clipAction(clip).play());
  }
  play('idle');
  mixer.setTime(0);
  root.updateMatrixWorld(true);
  applyNormalisation(wrapper, measureNormalisation(wrapper));
  root.updateMatrixWorld(true);
  const found = Limbs.find(root);
  if (found === null) throw new Error('the Boss has no legs');
  limbs = found;
  ankles = found.legs.map((leg) => leg.foot);
  sole = Math.min(...ankles.map((one) => one.getWorldPosition(at).y));
}, 60_000);

/** Under the clips, paced to his speed within the rate a clip may run at. */
function underClips(bodies: readonly FeetBody[]): Slide {
  const ruler = new Ruler();
  const [least, most] = MOVEMENT.clipRateRange;
  let gait: Gait = 'idle';
  for (const body of bodies) {
    const speed = Math.hypot(body.vx, body.vz);
    gait = gaitForSpeed(speed, gait);
    const name = gait;
    const authored = name === 'run' ? MOVEMENT.runClipSpeed : MOVEMENT.walkClipSpeed;
    play(name);
    mixer.update(DT * (name === 'idle' ? 1 : Math.min(most, Math.max(least, speed / authored))));
    root.position.set(body.x, 0, body.z);
    root.rotation.y = body.facing;
    root.updateMatrixWorld(true);
    ankles.forEach((ankle, i) => {
      ankle.getWorldPosition(at);
      ruler.read(i, at, at.y < sole + 0.03, speed > 0.3);
    });
  }
  return ruler.slide;
}

function play(name: string): void {
  for (const one of ['idle', 'walk', 'run']) {
    actions.get(one)?.setEffectiveWeight(one === name ? 1 : 0);
  }
}

/** Under planted feet, read off the bones after the legs have been bent. */
function planted(bodies: readonly FeetBody[]): Slide & { readonly missed: number } {
  const ruler = new Ruler();
  const first = bodies[0];
  if (first === undefined) throw new Error('an empty run');
  const feet = new Feet(limbs.rest, first);
  play('idle');
  let missed = 0;
  for (const body of bodies) {
    mixer.update(DT);
    feet.update(body, DT);
    root.position.set(body.x, feet.bob, body.z);
    root.rotation.y = body.facing;
    root.updateMatrixWorld(true);
    root.position.y -= limbs.drop(feet);
    root.updateMatrixWorld(true);
    limbs.stand(feet, body.facing);
    [feet.left, feet.right].forEach((spot, i) => {
      ankles[i]?.getWorldPosition(at);
      missed = Math.max(missed, Math.hypot(at.x - spot.x, at.z - spot.z) * 100);
      ruler.read(i, at, spot.y === 0, Math.hypot(body.vx, body.vz) > 0.3);
    });
  }
  return { ...ruler.slide, missed };
}

describe('the porter, running', () => {
  it('keeps a planted foot where it was put', () => {
    const bodies = run(7919);
    const before = underClips(bodies);
    const now = planted(bodies);
    if (process.env['SHOW_SLIDE'] !== undefined) console.info(JSON.stringify({ before, now }));
    expect(before.each).toBeGreaterThan(10);
    expect(now.steps).toBeGreaterThan(40);
    expect(now.each).toBeLessThan(1);
    expect(now.worst).toBeLessThan(3);
    /* And the leg really gets to where the foot was planned. */
    expect(now.missed).toBeLessThan(3);
  });
});
