/**
 * How he carries the lot: a stool upside down over his head, his paws round
 * the ends of its legs and the crates stacked on its seat.
 *
 * A raccoon's arms are short. His palms come up to his brow and no further,
 * so nothing that rests on his ears can be held by its underside. The stool
 * brings an edge down to where his paws are.
 *
 * His crown stays under the middle of the seat whatever the rest of him is
 * doing: he leans by putting his hips out, never by taking his head away.
 */

import { type Vector3, type Group } from 'three';
import { PERSON_HEIGHT_M } from '@roomate/content';
import type { PorterState } from '@roomate/sim';
import { createBodyWeight, leanOf, stepBodyWeight } from '../../scene/walk/bodyWeight.ts';
import { Feet, Limbs, ease, pawTargets } from '../kit/index.ts';

/** His crown off the floor, his ears just over it: what the lean turns about. */
const CROWN = 0.99 * PERSON_HEIGHT_M;

/** Metres, from the middle of the seat's top face with him stood up straight. */
export const STOOL = {
  /** The seat's top off the floor: his crown is just under it. */
  sits: CROWN + 0.05,
  seat: { width: 0.6, thick: 0.035, depth: 0.38 },
  /** Each leg is a slab, splayed out past his cheeks. */
  leg: { topOut: 0.26, footOut: 0.355, footDown: 0.385, thick: 0.03, depth: 0.27 },
} as const;

/** His share of the tower's lean. */
const WITH_IT = 0.7;
/** Radians he tips into a steady run for each metre a second. */
const LEAN_IN = 0.02;
/** How much of the street's lean he may use with a tower on his head. */
const UNDER_IT = 0.45;
/** Metres from his hips to the floor, near enough: what a crouch is a share of. */
const LEG = 0.33;
/** How far his knees give when one lands, metres. */
const GIVES = 0.04;
/** How far round the leg's end his fingers go, metres. */
const ROUND = 0.05;

/** Where the end of a stool leg is, in the world. `side` 1 is his left. */
export function legEnd(
  side: 1 | -1,
  x: number,
  crown: number,
  lean: number,
  z: number,
  out: Vector3,
  along = 0,
): Vector3 {
  const { footOut, footDown } = STOOL.leg;
  const cos = Math.cos(lean);
  const sin = Math.sin(lean);
  const lx = side * footOut;
  const ly = -footDown + along;
  return out.set(x + lx * cos + ly * sin, STOOL.sits + crown - lx * sin + ly * cos, z);
}

export class Carry {
  #limbs: Limbs | null = null;
  #feet: Feet | null = null;
  readonly #weight = createBodyWeight();
  readonly #palms = pawTargets();
  readonly #tips = pawTargets();
  #tip = 0;
  #holding = 0;
  /** How far his crown, and the load with it, is from where it is when he stands straight. */
  crown = 0;

  /**
   * Stands him under it for this frame, after his clip has played. `free`
   * lets go of everything: a clip has the whole of him.
   */
  pose(
    g: Group,
    state: PorterState,
    about: { readonly facing: number; readonly bounce: number; readonly time: number },
    free: boolean,
    delta: number,
  ): void {
    const load = state.phase === 'van' ? state.held.length : 0;
    const shake = load < 3 ? 0 : Math.sin(about.time * 34) * 0.0035 * (load - 2);
    /* The street's own weight: back on his heels to stop, down over his feet to turn round. */
    stepBodyWeight(this.#weight, delta, state.speed, Math.PI / 2);
    const push = leanOf(this.#weight, Math.PI / 2);
    this.#tip = ease(this.#tip, -state.lean * WITH_IT - state.speed * LEAN_IN, 14, delta);
    const roll = this.#tip - push.pitch * UNDER_IT + shake;
    const pitch = ease(g.rotation.x, 0.014 * load + 0.07 * about.bounce, 14, delta);
    g.rotation.set(pitch, 0, roll);
    g.position.set(state.x + CROWN * Math.sin(roll), 0, -CROWN * Math.sin(pitch));
    if (this.#limbs === null) {
      g.updateMatrixWorld(true);
      this.#limbs = Limbs.find(g);
    }
    const mine = this.#limbs;
    if (free || mine === null) {
      this.#feet = null;
      this.#holding = 0;
      this.crown = ease(this.crown, 0, 12, delta);
      return;
    }
    const { facing } = about;
    /* His feet go half way with his hips: he stands under it, not beside it. */
    const here = { x: (state.x + g.position.x) / 2, z: 0, facing, vx: state.speed, vz: 0 };
    this.#feet ??= new Feet(mine.rest, here);
    this.#feet.update(here, delta);
    g.position.y = this.#feet.bob - push.crouch * LEG - GIVES * about.bounce;
    g.updateMatrixWorld(true);
    g.position.y -= mine.drop(this.#feet);
    g.updateMatrixWorld(true);
    mine.stand(this.#feet, facing);
    this.crown = g.position.y + CROWN * (Math.cos(roll) * Math.cos(pitch) - 1);
    this.#holding = ease(this.#holding, 1, 9, delta);
    ([1, -1] as const).forEach((side, i) => {
      const [palm, tip] = [this.#palms[i === 0 ? 0 : 1], this.#tips[i === 0 ? 0 : 1]];
      /* Wherever along the leg's end his shoulder is nearest. */
      const most = STOOL.leg.depth / 2 - 0.02;
      const z = Math.max(-most, Math.min(most, mine.shoulder(i === 0 ? 0 : 1, palm).z));
      legEnd(side, state.x, this.crown, state.lean, z, palm);
      legEnd(side, state.x, this.crown, state.lean, z, tip, ROUND);
    });
    mine.grasp(this.#palms, this.#tips, this.#holding);
  }
}
