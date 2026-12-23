/**
 * Where a doorway leaves the lens nowhere good to follow to, it looks for
 * itself: every spot about him, now and in a moment, is weighed for how near
 * it is to him, whether it sees him, how far the view has to turn for it, and
 * how far it is to go. So the lens goes back through a door before him, or
 * stands aside in the room he runs into, whichever is less to watch.
 */
import { CAMERA_FOLLOW } from '@roomate/content';
import { insideAny, seesPast, type SolidBox } from './clearance.ts';
import { floodFrom, wayTo } from './lensRoute.ts';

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
/** His knees, this far under his chest, in metres. */
const LEGS = 0.65;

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

/** Somebody else in the place, on the floor, and whether they sit. */
export interface Body {
  readonly x: number;
  readonly z: number;
  readonly resting?: boolean;
}

/** What the others cost who stand between a spot and him, or where the lens would be. */
function crossed(others: Iterable<Body>, him: Spot, x: number, z: number): number {
  const { person, seated, wide, wideSeated, elbow, besides } = CAMERA_FOLLOW.ahead;
  const long = apart(x, z, him.x, him.z) || 1;
  const ux = (him.x - x) / long;
  const uz = (him.z - z) / long;
  let sum = 0;
  for (const body of others) {
    const along = (body.x - x) * ux + (body.z - z) * uz;
    const across = Math.abs((body.x - x) * uz - (body.z - z) * ux);
    if (body.resting === true) {
      /* They stay where they are: neither across him, nor with their hair at the lens. */
      if (along > -0.3 && along < long - 0.5 && across < wideSeated) sum += seated;
      const far = apart(body.x, body.z, x, z);
      if (along > -0.3 && far < elbow) sum += besides * (1 - far / elbow);
    } else if (along > -wide && along < long - 0.5 && across < wide) sum += person;
  }
  return sum;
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
  others: Iterable<Body>,
  /** How long he has stood still, in seconds. */
  still: number,
): void {
  const {
    broad,
    leaves,
    legs,
    near,
    hidden,
    turn,
    visible,
    route,
    stray,
    change,
    metres,
    rests,
    restsMost,
    restsAfter,
  } = CAMERA_FOLLOW.ahead;
  const own =
    CAMERA_FOLLOW.ahead.own + Math.min(restsMost, rests * Math.max(0, still - restsAfter));
  let flooded = false;
  /* What is cheap to know first: a spot that is no better by that is not looked at further. */
  const cost = (x: number, z: number, best: number): number => {
    /* By the time it is there he has gone on: how near he is now counts less. */
    const least = Math.min(apart(x, z, him.x, him.z) + leaves, apart(x, z, soon.x, soon.z));
    const way = Math.atan2(soon.x - x, soon.z - z) / DEG;
    const off = Math.abs(((((way - looks + 180) % 360) + 360) % 360) - 180);
    let sum = near * Math.max(0, metres - least) + turn * Math.max(0, off - visible);
    sum += stray * apart(x, z, ideal.x, ideal.z);
    if (choice.held) sum += change * apart(x, z, choice.x, choice.z);
    /* At the least; the way there really is comes last, it costs the most to know. */
    const straight = apart(x, z, eye.x, eye.z);
    sum += straight / CAMERA_FOLLOW.cap.hidden;
    sum += crossed(others, soon, x, z);
    if (sum >= best || insideAny(boxes, x, eye.y, z, SPARE)) return Math.max(sum, best);
    if (!sees(boxes, him, x, eye.y, z)) sum += hidden;
    if (sum >= best) return sum;
    if (!sees(boxes, soon, x, eye.y, z)) sum += hidden;
    if (sum >= best) return sum;
    /* Behind a counter or a parapet it has his head and no more. */
    if (!seesPast(boxes, soon.x, soon.y - LEGS, soon.z, x, eye.y, z)) sum += legs;
    if (sum >= best || sum <= own) return sum;
    if (!flooded) floodFrom(boxes, eye, him, soon, 0.06, broad);
    flooded = true;
    /* Not through him: past him in a doorway there is no way. */
    const long = wayTo(x, z);
    return long === Number.POSITIVE_INFINITY
      ? sum + route
      : sum + (long - straight) / CAMERA_FOLLOW.cap.hidden;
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
