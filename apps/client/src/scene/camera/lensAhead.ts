/**
 * Where a doorway leaves the lens nowhere good to follow to, it looks for
 * itself: every spot about him, now and in a moment, is weighed for how near
 * it is to him, whether it sees him, how far the view has to turn for it, and
 * how far it is to go. So the lens goes back through a door before him, or
 * stands aside in the room he runs into, whichever is less to watch.
 */
import { CAMERA_FOLLOW } from '@roomate/content';
import { insideAny, seesPast, type SolidBox } from './clearance.ts';
import { goesTo } from './lensRoute.ts';

interface Spot {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

export interface Choice {
  x: number;
  z: number;
  /** Whether it was chosen here the frame before. */
  held: boolean;
}

const DEG = Math.PI / 180;
const ROUND = 36;
const FAR = [0.95, 1.25, 1.6, 2, 2.5] as const;
const SPARE = 0.1;

/** How far apart two spots are, on the floor. */
const apart = (ax: number, az: number, bx: number, bz: number): number =>
  Math.sqrt((ax - bx) * (ax - bx) + (az - bz) * (az - bz));

const sees = (boxes: readonly SolidBox[], him: Spot, x: number, y: number, z: number): boolean => {
  const far = apart(x, z, him.x, him.z) || 1;
  const sx = ((z - him.z) / far) * 0.2;
  const sz = (-(x - him.x) / far) * 0.2;
  return (
    seesPast(boxes, him.x, him.y, him.z, x, y, z) &&
    (insideAny(boxes, him.x + sx, him.y, him.z + sz, 0) ||
      seesPast(boxes, him.x + sx, him.y, him.z + sz, x, y, z)) &&
    (insideAny(boxes, him.x - sx, him.y, him.z - sz, 0) ||
      seesPast(boxes, him.x - sx, him.y, him.z - sz, x, y, z))
  );
};

/** How near a straight way from one spot to another passes him. */
function passes(eye: Spot, x: number, z: number, him: Spot): number {
  const dx = x - eye.x;
  const dz = z - eye.z;
  const along = ((him.x - eye.x) * dx + (him.z - eye.z) * dz) / Math.max(dx * dx + dz * dz, 1e-6);
  const at = Math.min(1, Math.max(0, along));
  return apart(eye.x + dx * at, eye.z + dz * at, him.x, him.z);
}

/** How many of the others stand between a spot and him, or where the lens would be. */
function crossed(
  others: Iterable<{ x: number; z: number }>,
  him: Spot,
  x: number,
  z: number,
): number {
  const { wide } = CAMERA_FOLLOW.ahead;
  const long = apart(x, z, him.x, him.z) || 1;
  const ux = (him.x - x) / long;
  const uz = (him.z - z) / long;
  let count = 0;
  for (const body of others) {
    const along = (body.x - x) * ux + (body.z - z) * uz;
    const across = Math.abs((body.x - x) * uz - (body.z - z) * ux);
    if (along > -wide && along < long - 0.5 && across < wide) count += 1;
  }
  return count;
}

/** Moves `choice` to the best spot; `ideal` is where the rules would have it, and wins where it is about as good. */
export function lookAhead(
  choice: Choice,
  boxes: readonly SolidBox[],
  him: Spot,
  soon: Spot,
  eye: Spot,
  ideal: Spot,
  looks: number,
  wanted: number,
  others: Iterable<{ x: number; z: number }>,
): void {
  const { past, clear, near, hidden, turn, visible, route, person, stray, change, own, metres } =
    CAMERA_FOLLOW.ahead;
  /* What is cheap to know first: a spot that is no better by that is not looked at further. */
  const cost = (x: number, z: number, best: number): number => {
    const least = Math.min(apart(x, z, him.x, him.z), apart(x, z, soon.x, soon.z));
    const way = Math.atan2(soon.x - x, soon.z - z) / DEG;
    const off = Math.abs(((((way - looks + 180) % 360) + 360) % 360) - 180);
    let sum = near * Math.max(0, metres - least) + turn * Math.max(0, off - visible);
    /* Past him, close by, he fills the picture and the view has to swing round. */
    const by = Math.min(passes(eye, x, z, him), passes(eye, x, z, soon));
    sum += past * Math.max(0, Math.min(clear, apart(eye.x, eye.z, him.x, him.z)) - by);
    sum += stray * apart(x, z, ideal.x, ideal.z);
    if (choice.held) sum += change * apart(x, z, choice.x, choice.z);
    sum += apart(x, z, eye.x, eye.z) / CAMERA_FOLLOW.cap.hidden;
    sum += person * crossed(others, soon, x, z);
    if (sum >= best || insideAny(boxes, x, eye.y, z, SPARE)) return Math.max(sum, best);
    if (!sees(boxes, him, x, eye.y, z)) sum += hidden;
    if (sum >= best) return sum;
    if (!sees(boxes, soon, x, eye.y, z)) sum += hidden;
    if (sum >= best) return sum;
    return goesTo(boxes, eye.x, eye.y, eye.z, x, z, 0.06) ? sum : sum + route;
  };
  let [bestX, bestZ] = [ideal.x, ideal.z];
  let best = cost(bestX, bestZ, Number.POSITIVE_INFINITY) - own;
  if (best > 0)
    for (const far of FAR) {
      if (far > wanted) break;
      for (let i = 0; i < ROUND; i += 1) {
        const way = (i * 360 * DEG) / ROUND;
        const x = soon.x + Math.sin(way) * far;
        const z = soon.z + Math.cos(way) * far;
        const sum = cost(x, z, best);
        if (sum >= best) continue;
        best = sum;
        bestX = x;
        bestZ = z;
      }
    }
  choice.held = bestX !== ideal.x || bestZ !== ideal.z;
  choice.x = bestX;
  choice.z = bestZ;
}
