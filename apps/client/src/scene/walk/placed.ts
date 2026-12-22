/**
 * Whether he walked here or was put here.
 *
 * Coming through a door, a taxi, a respawn, a correction from the server and
 * a crowd body used again all move a raccoon to a new place between two
 * frames. Whatever remembers where he was (his planted feet, his lean, the
 * height he stands at) has to let go of it then, or a leg is stretched back
 * to the old place. A long frame at a run is not that, and nor is a small
 * correction: those are walked.
 */

import { GAIT_FEEL } from '@roomate/content';

export class PlaceWatch {
  private x = Number.NaN;
  private z = 0;
  private lastDelta = 0;
  /** How fast he was going over the world, a train under him and all, metres a second. */
  private vx = 0;
  private vz = 0;

  /** One frame, once: true on the first, and whenever he is further on than he could have run. */
  step(x: number, z: number, delta: number): boolean {
    /*
     * The longer of this frame and the last: a body can be read a frame after
     * it was moved, and a long frame's ground must not be judged by a short
     * one's clock.
     */
    const seconds = Math.max(delta, this.lastDelta);
    const { fastest, slackM } = GAIT_FEEL.placed;
    const walkable = fastest * seconds + slackM;
    const dx = x - this.x;
    const dz = z - this.z;
    const first = Number.isNaN(dx);
    /* A train under his feet takes him further than he could run, but no frame of it is a jump from the last. */
    const jumped = Math.hypot(dx - this.vx * delta, dz - this.vz * delta);
    const placed = first || (Math.hypot(dx, dz) > walkable && jumped > walkable);
    if (first) this.vx = this.vz = 0;
    else if (delta > 0) {
      this.vx = dx / delta;
      this.vz = dz / delta;
    }
    this.x = x;
    this.z = z;
    this.lastDelta = delta;
    return placed;
  }
}
