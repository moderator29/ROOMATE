/**
 * What to say next: the bends of a route that are worth a word.
 *
 * On foot a turn is a bend in the line, and where the line steps off a kerb
 * is worth saying too. At the wheel a turn is a junction, which `drive.ts`
 * already knows. Either way a place standing at the corner is named with it,
 * because "left at Green Crate" is a direction and "left in 40 m" is a sum.
 */

import { GUIDE_TURN } from '@roomate/content';
import { lengthOf, apartM, type GuideArea, type GuidePoint } from './area.js';
import type { DriveRoute, TurnWay } from './drive.js';
import { headingBetween } from './lanes.js';
import type { FootRoute } from './walk.js';

export type GuideRoute = FootRoute | DriveRoute;

export interface GuideStep {
  readonly say: Exclude<TurnWay, 'straight'> | 'cross' | 'park' | 'arrive';
  /** Metres along the route. */
  readonly along: number;
  readonly at: GuidePoint;
  /** A place at the corner, when one is near enough to steer by. */
  readonly by: string | null;
  /** The street turned into, when it has a name. */
  readonly onto: string | null;
  /** At a crossing, the junction whose lights rule it. Null at a zebra, and everywhere else. */
  readonly junction: string | null;
}

function placeBy(area: GuideArea, at: GuidePoint): string | null {
  let name: string | null = null;
  let least: number = GUIDE_TURN.landmarkM;
  for (const mark of area.landmarks) {
    const metres = apartM(at, mark);
    if (metres >= least) continue;
    least = metres;
    name = mark.name;
  }
  return name;
}

/** Where two straight lines cross, as a share of the first, or null. */
function meets(a: GuidePoint, b: GuidePoint, c: GuidePoint, d: GuidePoint): number | null {
  const rx = b.x - a.x;
  const rz = b.z - a.z;
  const sx = d.x - c.x;
  const sz = d.z - c.z;
  const cross = rx * sz - rz * sx;
  if (Math.abs(cross) < 1e-9) return null;
  const t = ((c.x - a.x) * sz - (c.z - a.z) * sx) / cross;
  const u = ((c.x - a.x) * rz - (c.z - a.z) * rx) / cross;
  return t >= 0 && t <= 1 && u >= 0 && u <= 1 ? t : null;
}

interface CrossingLine {
  /** The middle of the road there, as a line up and down it. */
  readonly from: GuidePoint;
  readonly to: GuidePoint;
  /** Kerb to middle, metres. */
  readonly half: number;
  readonly junction: string | null;
}

function crossingLines(area: GuideArea): readonly CrossingLine[] {
  return area.crossings.map(({ a, b, junction }) => {
    const dir = headingBetween(a, b);
    const mid = { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 };
    const reach = 2.2;
    return {
      from: { x: mid.x - dir.z * reach, z: mid.z + dir.x * reach },
      to: { x: mid.x + dir.z * reach, z: mid.z - dir.x * reach },
      half: apartM(a, b) / 2,
      junction,
    };
  });
}

function footSteps(area: GuideArea, route: FootRoute): readonly GuideStep[] {
  const { points } = route;
  const steps: GuideStep[] = [];
  const crossings = crossingLines(area);
  let walked = 0;
  for (let k = 1; k < points.length; k += 1) {
    const a = points[k - 1];
    const b = points[k];
    if (a === undefined || b === undefined) continue;
    const span = apartM(a, b);
    for (const { from: c, to: d, half, junction } of crossings) {
      const t = meets(a, b, c, d);
      if (t === null) continue;
      const at = { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t };
      /* Said at the kerb, where it is any use, and not in the middle of the road. */
      steps.push({
        say: 'cross',
        along: Math.max(0, walked + span * t - half),
        at,
        by: null,
        onto: null,
        junction,
      });
    }
    walked += span;
    /* The bend here, taking in every small bend close behind it. */
    let far = k;
    let bent = 0;
    while (
      far + 2 < points.length &&
      bent + apartM(points[far] ?? b, points[far + 1] ?? b) < GUIDE_TURN.mergeM
    ) {
      bent += apartM(points[far] ?? b, points[far + 1] ?? b);
      far += 1;
    }
    const from = points[far];
    const next = points[far + 1];
    if (from === undefined || next === undefined) continue;
    const comes = headingBetween(a, b);
    const goes = headingBetween(from, next);
    const angle = Math.acos(Math.min(1, Math.max(-1, comes.x * goes.x + comes.z * goes.z)));
    if (angle >= GUIDE_TURN.leastRad) {
      const right = -comes.z * goes.x + comes.x * goes.z > 0;
      const say = angle >= GUIDE_TURN.backRad ? 'back' : right ? 'right' : 'left';
      steps.push({ say, along: walked, at: b, by: placeBy(area, b), onto: null, junction: null });
      walked += bent;
      k = far;
    }
  }
  return steps;
}

/** Every step of a route in order, ending with parking or arriving. */
export function stepsOf(
  area: GuideArea,
  route: GuideRoute,
  to: string | null,
): readonly GuideStep[] {
  const end = route.points[route.points.length - 1] ?? { x: 0, z: 0 };
  const along = lengthOf(route.points);
  const last: GuideStep = {
    say: route.kind === 'drive' ? 'park' : 'arrive',
    along,
    at: end,
    by: to,
    onto: null,
    junction: null,
  };
  const steps =
    route.kind === 'foot'
      ? /* The door is in sight by then: a step round a counter is not a turn to announce. */
        footSteps(area, route).filter(
          (step) => step.say === 'cross' || step.along < along - GUIDE_TURN.lastM,
        )
      : route.turns.flatMap((turn): readonly GuideStep[] =>
          turn.way === 'straight'
            ? []
            : [
                {
                  say: turn.way,
                  along: turn.along,
                  at: turn.at,
                  by: placeBy(area, turn.at),
                  onto: area.streetNames.get(turn.onto) ?? null,
                  junction: null,
                },
              ],
        );
  return [...[...steps].sort((a, b) => a.along - b.along), last];
}
