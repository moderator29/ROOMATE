import { STICK_HOLD as H } from '@roomate/content';

const DEG = Math.PI / 180;
const wrap = (degrees: number): number => ((((degrees + 180) % 360) + 360) % 360) - 180;

interface Heard {
  readonly at: number;
  /** Where it pointed, unwound: never a jump of a whole turn from the one before. */
  readonly points: number;
}

export class HeldThumb {
  #line: number | null = null;
  /** The bearing of the picture the thumb is read against while it rests. */
  #basis = 0;
  #steers = false;
  #heard: Heard[] = [];
  /** Where the thumb has rested on average, and how long. */
  #rest = 0;
  #since = 0;
  #shake = 0;
  #now = 0;
  #turn = 0;

  release(): void {
    this.#line = null;
  }

  lineOf(x: number, z: number, yaw: number, handTurn: number, _at: 'once' | 'eased', seconds: number): number {
    const raw = Math.atan2(x, z) / DEG;
    if (this.#line === null) {
      this.#line = raw + yaw;
      this.#basis = yaw;
      this.#steers = false;
      this.#now = 0;
      this.#turn = handTurn;
      this.#shake = H.unknown;
      this.#settle(raw);
      this.#heard = [{ at: 0, points: raw }];
      return this.#line;
    }
    this.#now += seconds;
    const dragged = handTurn - this.#turn;
    this.#turn = handTurn;
    this.#basis += dragged;
    this.#line += dragged;
    const last = this.#heard.at(-1)?.points ?? raw;
    const points = last + wrap(raw - last);
    this.#heard.push({ at: this.#now, points });
    while ((this.#heard[0]?.at ?? 0) < this.#now - H.listens - 1e-6) this.#heard.shift();
    const near = this.#mean(H.smooths);
    let ahead: number;
    if (this.#steers) {
      const then = this.#before(H.settles);
      if (then !== null && Math.abs(near - then) < this.#threshold()) {
        this.#steers = false;
        this.#basis = yaw;
        this.#settle(near);
      }
      ahead = near + yaw;
    } else {
      const off = near - this.#rest;
      if (Math.abs(off) > this.#threshold()) {
        const far = Math.abs(wrap(near + yaw - this.#rest - this.#basis)) > H.meets;
        if (far && Math.abs(off) < H.anew) this.#settle(near);
        else {
          this.#steers = true;
          this.#steerFrom = this.#now;
        }
        ahead = this.#steers ? near + yaw : near + this.#basis;
      } else {
        const age = this.#now - this.#since;
        /* The mean of where it has been, over as long as a tremble takes. */
        this.#rest += (near - this.#rest) * Math.min(1, seconds / Math.max(seconds, Math.min(age, H.rests)));
        const most = this.#furthest(this.#rest);
        if (age > H.learns) this.#shake += (most - this.#shake) * Math.min(1, seconds / H.forgets);
        this.#shake = Math.max(this.#shake, most);
        ahead = this.#rest + this.#basis;
      }
    }
    const left = wrap(ahead - this.#line);
    const step = H.turnsBy * seconds;
    this.#line += Math.abs(left) <= step ? left : Math.sign(left) * step;
    return this.#line;
  }
  #steerFrom = 0;

  #threshold(): number {
    return Math.min(H.most, Math.max(H.least, this.#shake * H.over + H.spare));
  }

  #settle(points: number): void {
    this.#rest = points;
    this.#since = this.#now;
  }

  #mean(over: number): number {
    let sum = 0;
    let n = 0;
    for (let i = this.#heard.length - 1; i >= 0; i -= 1) {
      const one = this.#heard[i];
      if (one === undefined || one.at < this.#now - over + 1e-6) break;
      sum += one.points;
      n += 1;
    }
    return n === 0 ? (this.#heard.at(-1)?.points ?? 0) : sum / n;
  }

  /** Where it pointed that long ago; null when it has not steered as long. */
  #before(ago: number): number | null {
    if (this.#now - this.#steerFrom < ago) return null;
    const at = this.#now - ago;
    for (let i = this.#heard.length - 1; i >= 0; i -= 1) {
      const one = this.#heard[i];
      if (one !== undefined && one.at <= at + 1e-6) return one.points;
    }
    return null;
  }

  #furthest(from: number): number {
    let most = 0;
    for (const { at, points } of this.#heard)
      if (at >= this.#since) most = Math.max(most, Math.abs(points - from));
    return most;
  }
}
