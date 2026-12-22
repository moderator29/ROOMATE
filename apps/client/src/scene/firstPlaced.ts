/**
 * When a loaded raccoon is measured and put where he stands.
 *
 * A measurement taken before the mixer has posed him is of whatever pose the
 * file was left in, metres from where he stands, so it waits a few frames and
 * takes only a believable one. If none has come after `GIVE_UP_AFTER_FRAMES`
 * he is shown as last measured, for a player must not wait for ever to see
 * himself, but that is never the last word: he is measured again now and then
 * until it is believable. It was kept for good, and he stood out of sight.
 */

import type { Object3D } from 'three';
import {
  applyNormalisation,
  measureNormalisation,
  type Normalisation,
} from './normaliseCharacter.ts';

/** Frames to let the mixer pose the skeleton before measuring it. */
const AFTER_FRAMES = 3;
/** A measurement outside these is the unposed file, not the raccoon. */
const MIN_PLAUSIBLE_HEIGHT = 0.3;
const MAX_PLAUSIBLE_OFFSET = 2;
/** Take whatever we have rather than leave a player invisible for ever. */
const GIVE_UP_AFTER_FRAMES = 90;
/** Shown on a doubtful measurement, he is measured again this often: it reads his whole body. */
const DOUBT_EVERY_FRAMES = 30;

const believable = (n: Normalisation): boolean =>
  n.posed && n.measuredHeight > MIN_PLAUSIBLE_HEIGHT && n.offset.length() < MAX_PLAUSIBLE_OFFSET;

export class FirstPlaced {
  private frames = 0;
  private sure = false;
  /** Whether he has been put anywhere: until then nobody should see him. */
  placed = false;

  /** Call every frame, his skeleton posed. True on a frame that put him somewhere. */
  update(wrapper: Object3D): boolean {
    if (this.sure) return false;
    this.frames += 1;
    if (this.frames < AFTER_FRAMES) return false;
    if (this.placed && this.frames % DOUBT_EVERY_FRAMES !== 0) return false;
    const measured = measureNormalisation(wrapper);
    this.sure = believable(measured);
    if (!this.sure && this.frames <= GIVE_UP_AFTER_FRAMES) return false;
    applyNormalisation(wrapper, measured);
    this.placed = true;
    return true;
  }
}
