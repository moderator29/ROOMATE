/**
 * Which way in the world a held thumb means, while the camera comes round.
 *
 * Out of doors and in, the camera turns while the raccoon walks. A stick read
 * against the camera every frame then walked a direction that turned with it,
 * which turned the raccoon, which turned the camera: held straight down the
 * screen, he spun on the spot. So a direction is read when it is pressed, and
 * a thumb that keeps still keeps him on his line in the world, whatever the
 * camera does.
 *
 * But then the picture has turned under the thumb, and the thumb no longer
 * stands where he is going. Moved a little, it means what the player sees:
 *
 * - It comes to stand about where he goes on the screen now: he goes where it
 *   points, and the two have met again.
 * - Or it is somewhere else on the stick altogether, at the bottom, say, with
 *   him running up the screen. Then the way it moved is what counts: to the
 *   left is to the left and up is up, from wherever it is.
 * - A swing that is clearly a new direction, and a new press, are read in full.
 *
 * A turn the player makes with his own hand is the exception: he is looking
 * at the screen as he drags it, and "up" has to stay up the screen. The line
 * follows his drag degree for degree.
 */
import { STICK_HOLD } from '@roomate/content';

const DEG = Math.PI / 180;
const wrap = (degrees: number): number => ((((degrees + 180) % 360) + 360) % 360) - 180;

export class HeldThumb {
  /** His line, in degrees in the world; null with nothing pressed. */
  #line: number | null = null;
  /** The line he comes to from there, after a new direction. */
  #ahead = 0;
  /** Where the thumb pointed when it was last read in full, and where it was when it last counted as moved. */
  #read = 0;
  #x = 0;
  #z = 0;
  #turn = 0;

  release(): void {
    this.#line = null;
  }

  /**
   * His line for a push of (`x`, `z`) on the glass, in degrees, with the
   * picture taken from `yaw`. `at` is `once` for keys: they are a new
   * direction or none, and nothing is gathered on the way to it.
   */
  lineOf(x: number, z: number, yaw: number, handTurn: number, at: 'once' | 'eased'): number {
    const points = Math.atan2(x, z) / DEG;
    if (this.#line === null) {
      this.#line = points + yaw;
      this.#ahead = this.#line;
      this.#take(x, z);
      this.#read = points;
      this.#turn = handTurn;
      return this.#line;
    }
    const dragged = handTurn - this.#turn;
    this.#turn = handTurn;
    this.#line += dragged;
    this.#ahead += dragged;
    if (Math.abs(wrap(points - this.#read)) > STICK_HOLD.anew) {
      this.#ahead = points + yaw;
      this.#read = points;
      this.#take(x, z);
      if (at === 'once') this.#line = this.#ahead;
    } else if (Math.hypot(x - this.#x, z - this.#z) > STICK_HOLD.slip) {
      this.#ahead = this.#moved(x, z, points, yaw);
      this.#take(x, z);
    }
    const left = wrap(this.#ahead - this.#line);
    const step = STICK_HOLD.turnsBy;
    this.#line += Math.abs(left) <= step ? left : Math.sign(left) * step;
    return this.#line;
  }

  #take(x: number, z: number): void {
    this.#x = x;
    this.#z = z;
  }

  /** The line after a small move of the thumb, as it looks on the screen. */
  #moved(x: number, z: number, points: number, yaw: number): number {
    const goes = this.#ahead - yaw;
    if (Math.abs(wrap(points - goes)) <= STICK_HOLD.meets) {
      this.#read = points;
      return points + yaw;
    }
    /* As if the thumb stood where he goes, and were moved from there. */
    const push = Math.max(Math.hypot(x, z), 0.5);
    const stoodX = Math.sin(goes * DEG) * push + x - this.#x;
    const stoodZ = Math.cos(goes * DEG) * push + z - this.#z;
    return Math.atan2(stoodX, stoodZ) / DEG + yaw;
  }
}
