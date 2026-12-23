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
 * And a hand may tremble. Read afresh at every slip, on a picture that had
 * turned a little more each time, a trembling thumb carried him round with the
 * camera, a half circle in under a second. A thumb that steers is quiet between
 * one move and the next, and one that trembles never is: so the less quiet it
 * has been, the further it has to go before it counts as moved.
 *
 * A turn the player makes with his own hand is the exception: he is looking
 * at the screen as he drags it, and "up" has to stay up the screen. The line
 * follows his drag degree for degree.
 */
import { STICK_HOLD } from '@roomate/content';

const DEG = Math.PI / 180;
const bearing = (x: number, z: number): number => Math.atan2(x, z) / DEG;
const wrap = (degrees: number): number => ((((degrees + 180) % 360) + 360) % 360) - 180;

/** The most frames it listens back over. */
const HEARD = 16;

export class HeldThumb {
  /** His line, in degrees in the world; null with nothing pressed. */
  #line: number | null = null;
  /** The line he comes to from there, after a new direction. */
  #ahead = 0;
  /** Where the thumb was when it was last read. */
  #readX = 0;
  #readZ = 0;
  /** Where it was the last time, how fast it goes, and the least that has been of late: travels a second. */
  #x = 0;
  #z = 0;
  #speed = 0;
  readonly #went = new Float64Array(HEARD);
  readonly #took = new Float64Array(HEARD);
  #at = 0;
  #stir = 0;
  #turn = 0;

  release(): void {
    this.#line = null;
  }

  /**
   * His line for a push of (`x`, `z`) on the glass, in degrees, with the
   * picture taken from `yaw`, `seconds` after the last. `at` is `once` for
   * keys: they are a new direction or none, and nothing is gathered on the way.
   */
  lineOf(
    x: number,
    z: number,
    yaw: number,
    handTurn: number,
    at: 'once' | 'eased',
    seconds: number,
  ): number {
    const points = bearing(x, z);
    if (this.#line === null) {
      this.#line = points + yaw;
      this.#ahead = this.#line;
      this.#take(x, z);
      this.#x = x;
      this.#z = z;
      /* Nobody knows yet how quiet this hand is. */
      this.#speed = STICK_HOLD.unknown;
      this.#went.fill(STICK_HOLD.unknown);
      this.#took.fill(seconds);
      this.#stir = STICK_HOLD.unknown;
      this.#turn = handTurn;
      return this.#line;
    }
    const dragged = handTurn - this.#turn;
    this.#turn = handTurn;
    this.#line += dragged;
    this.#ahead += dragged;
    this.#listen(x, z, seconds);
    const off = Math.hypot(x - this.#readX, z - this.#readZ);
    if (off > STICK_HOLD.slip + STICK_HOLD.stirred * this.#stir) {
      const anew = Math.abs(wrap(points - bearing(this.#readX, this.#readZ))) > STICK_HOLD.anew;
      this.#ahead = anew ? points + yaw : this.#moved(x, z, yaw);
      this.#take(x, z);
      if (at === 'once') this.#line = this.#ahead;
    }
    const left = wrap(this.#ahead - this.#line);
    const step = STICK_HOLD.turnsBy * seconds;
    this.#line += Math.abs(left) <= step ? left : Math.sign(left) * step;
    return this.#line;
  }

  #take(x: number, z: number): void {
    this.#readX = x;
    this.#readZ = z;
  }

  /** How quiet the hand is: quiet at once when it rests, and forgotten again slowly. */
  #listen(x: number, z: number, seconds: number): void {
    const went = Math.hypot(x - this.#x, z - this.#z) / Math.max(seconds, 1e-3);
    this.#x = x;
    this.#z = z;
    /* The fastest of the last few frames: at the end of each swing a tremble stands for a moment too. */
    this.#at = (this.#at + 1) % HEARD;
    this.#went[this.#at] = went;
    this.#took[this.#at] = seconds;
    this.#speed = 0;
    let since = 0;
    for (let i = 0; i < HEARD && since < STICK_HOLD.hears - 1e-6; i += 1) {
      const one = (this.#at - i + HEARD) % HEARD;
      this.#speed = Math.max(this.#speed, this.#went[one] ?? 0);
      since += this.#took[one] ?? 0;
    }
    const forgets = 1 - Math.exp(-seconds / STICK_HOLD.forgets);
    this.#stir = Math.min(this.#speed, this.#stir + (this.#speed - this.#stir) * forgets);
  }

  /** The line after a small move of the thumb, as it looks on the screen. */
  #moved(x: number, z: number, yaw: number): number {
    const goes = this.#ahead - yaw;
    const points = bearing(x, z);
    if (Math.abs(wrap(points - goes)) <= STICK_HOLD.meets) return points + yaw;
    /* As if the thumb stood where he goes, and were moved from there. */
    const push = Math.max(Math.hypot(x, z), 0.5);
    const stoodX = Math.sin(goes * DEG) * push + x - this.#readX;
    const stoodZ = Math.cos(goes * DEG) * push + z - this.#readZ;
    return bearing(stoodX, stoodZ) + yaw;
  }
}
