/**
 * One tool of the kitchen between lying down and being used: a paw goes to
 * it, has it, works with it, puts it down and lets it go. It is one thing
 * all the while: drawn in his paw while he has it, where it lies while not.
 */

import { MathUtils, Mesh, type BufferGeometry, type Material } from 'three';
import type { HeldThing } from '@roomate/content';
import type { LedPaw } from '../../scene/handheld/ledPaws.ts';
import { between, newHold, type PawHold } from './cookHands.ts';

/** Seconds a paw takes to get to it, and how much it has come up to meet the paw by then. */
const REACH_SECONDS = 0.18;
const MET = 0.35;
/** A second's worth of how quickly it is brought to its work and put down again. */
const BRING = 11;

export class HeldTool {
  /** Where it lies. */
  readonly laid = newHold();
  /** Where it works. Both are the caller's to set each frame. */
  readonly work = newHold();
  /** The one that lies there; the caller puts it in the scene. */
  readonly lying: Mesh;
  readonly #now: PawHold = newHold();
  readonly #inPaw: Mesh;
  readonly #has: LedPaw;
  readonly #reaches: LedPaw;
  readonly #point: HeldThing['work'];
  #share = 0;
  #reached = 0;

  constructor(thing: HeldThing, shape: BufferGeometry, material: Material) {
    this.lying = new Mesh(shape, material);
    this.#inPaw = new Mesh(shape, material);
    for (const mesh of [this.lying, this.#inPaw]) mesh.castShadow = true;
    this.#has = { thing, ...this.#now, shape: this.#inPaw };
    this.#reaches = { thing, ...this.#now, reaching: true };
    this.#point = thing.work;
  }

  /** Whether a paw is busy with it: another job has to wait. */
  get busy(): boolean {
    return this.#reached > 0;
  }

  /** One frame. What the paw is led with, or null when it has let go. */
  step(wanted: boolean, delta: number): LedPaw | null {
    if (wanted && this.#reached < 1) {
      this.#reached = Math.min(1, this.#reached + delta / REACH_SECONDS);
      this.#share = MET * this.#reached;
    } else if (wanted) {
      this.#share = MathUtils.damp(this.#share, 1, BRING, delta);
      if (this.#share > 0.995) this.#share = 1;
    } else {
      this.#share = MathUtils.damp(this.#share, 0, BRING, delta);
      if (this.#share < 0.05) this.#reached = 0;
    }
    between(this.#now, this.laid, this.work, this.#share);
    const has = this.#reached >= 1;
    this.lying.visible = !has;
    if (!has) {
      const [x, y, z] = this.#point;
      this.lying.quaternion.copy(this.#now.turn);
      this.lying.position.set(-x, -y, -z).applyQuaternion(this.#now.turn).add(this.#now.at);
    }
    if (this.#reached === 0) return null;
    return has ? this.#has : this.#reaches;
  }
}
