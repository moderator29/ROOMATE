/**
 * Easing a raccoon the simulation owns towards where the simulation has put
 * him, and working out how fast he is *actually being drawn*.
 *
 * The sim ticks far slower than the screen refreshes, so a roommate is eased
 * towards his published position rather than moved there. That left one
 * thing wrong: the gait came off the speed the *sim* reported, not the speed
 * the body was covering ground at. A path ending drops the sim's speed to
 * zero on one tick while the eased body is still a hand's breadth short, so
 * he finished every walk standing on the spot in an idle pose and sliding —
 * which is skating, the exact fault `stepMovement` fixed for the player.
 *
 * So the speed is measured off the move that was just drawn. Pure, so it can
 * be tested without a renderer, and frame-rate independent: the same second
 * of easing lands in the same place at 30 frames a second as at 60.
 */

import { MathUtils } from 'three';
import { BODY_FEEL } from '@roomate/content';

/** Where a drawn raccoon is, which heading he holds, and how fast he reads. */
export interface Drawn {
  readonly x: number;
  readonly z: number;
  /** Radians, 0 is +Z, as the sim reports it. */
  readonly facing: number;
  /** Metres a second, measured off the drawn move rather than published. */
  readonly speed: number;
}

/** Where the simulation says he is. */
export interface Published {
  readonly x: number;
  readonly z: number;
  readonly facing: number;
}

/** The shortest way round the circle, so a raccoon never spins the long way. */
export function shortestTurn(from: number, to: number): number {
  return Math.atan2(Math.sin(to - from), Math.cos(to - from));
}

/**
 * One frame of following. `delta` is the frame's own length in seconds, so a
 * dropped frame eases further rather than slowing the raccoon down.
 */
export function followStep(from: Drawn, to: Published, delta: number): Drawn {
  const x = MathUtils.damp(from.x, to.x, BODY_FEEL.followRate, delta);
  const z = MathUtils.damp(from.z, to.z, BODY_FEEL.followRate, delta);
  /* The same exponential form as the position, rather than a flat fraction
     of the gap per frame: a turn that converges differently at 30 frames a
     second and at 60 is a different character on a cheaper phone. */
  const facing =
    from.facing +
    shortestTurn(from.facing, to.facing) * (1 - Math.exp(-BODY_FEEL.followTurnRate * delta));
  const travelled = Math.hypot(x - from.x, z - from.z);
  const covering = delta > 0 ? travelled / delta : 0;
  const speed = MathUtils.damp(from.speed, covering, BODY_FEEL.drawnSpeedRate, delta);
  return { x, z, facing, speed };
}
