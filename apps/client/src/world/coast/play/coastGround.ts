/**
 * Walking at Gull Point: where a raccoon can go and how high the ground is
 * under him. The halt's platform and its ramp, the road and the promenade,
 * the steps through the railing and the beach down to the water's edge.
 * The line is crossed at the level crossing only, the seawall at the steps
 * only, and everything that stands on the sand or round the bar is walked
 * round. Pure, so it is tested.
 */

import { COAST_BEACH, COAST_LAYOUT } from '@roomate/content';
import type { Bounds, Obstacles } from '@roomate/sim';
import type { CameraBlocker } from '@roomate/world';
import { BAR_FURNITURE } from '../beach/BeachBar.tsx';
import { ICE_CREAM, beachDetails } from '../beach/beachDetails.ts';
import { BAR_DECK_Y, beachLayout, sandY } from '../beach/beachLayout.ts';

const L = COAST_LAYOUT;
const B = COAST_BEACH;
const P = L.platform;
const EDGE = L.seawall.edgeZ;
const PROMENADE_Y = 0.15;
/** The ramp down from the platform's east end, metres long. */
const RAMP = 8;
/** How far out from the wall each flight of steps runs (`BeachSteps.tsx`). */
const STEPS_RUN = 2;
const STEP_HALF = B.walkwayWidth / 2 + 0.3;
/** The bar's deck (`BeachBar.tsx`): wider and deeper than the kiosk. */
const DECK = {
  minX: B.bar.x - B.bar.width / 2 - 0.8,
  maxX: B.bar.x + B.bar.width / 2 + 0.8,
  minZ: B.bar.z - B.bar.depth / 2 - 1.8,
  maxZ: B.bar.z + B.bar.depth / 2 + 0.6,
};

const inside = (x: number, z: number, b: Bounds): boolean =>
  x >= b.minX && x <= b.maxX && z >= b.minZ && z <= b.maxZ;

/** The ground's height under a point, world metres. */
export function coastGroundY(x: number, z: number): number {
  if (z >= P.edgeZ && z <= P.backZ) {
    if (x >= P.fromX && x <= P.toX) return P.height;
    if (x > P.toX && x < P.toX + RAMP) return P.height * (1 - (x - P.toX) / RAMP);
  }
  if (z >= EDGE) return z <= L.seawall.topZ ? PROMENADE_Y : 0.02;
  if (inside(x, z, DECK)) return BAR_DECK_Y;
  const sand = sandY(x, z);
  const step = B.stepsX.find((s) => Math.abs(x - s) <= STEP_HALF);
  if (step !== undefined && z > EDGE - STEPS_RUN) {
    const foot = sandY(step, EDGE - STEPS_RUN);
    return Math.max(sand, PROMENADE_Y + (foot - PROMENADE_Y) * ((EDGE - z) / STEPS_RUN));
  }
  return sand;
}

const box = (minX: number, maxX: number, minZ: number, maxZ: number): Bounds => ({
  minX,
  maxX,
  minZ,
  maxZ,
});

/**
 * What a raccoon walks round, and the edges of where he can go. The same on
 * every device: it takes no graphics tier, so nothing solid can depend on one.
 */
export function coastObstacles(): Obstacles {
  const boxes: Bounds[] = [];
  const arena = box(B.busy.fromX, B.busy.toX + 14, B.waterlineZ + 0.6, P.backZ - 0.2);

  /* The seawall's edge, open at each flight of steps. */
  const cuts = [...B.stepsX].sort((a, b) => a - b);
  let from = arena.minX - 1;
  for (const x of cuts) {
    boxes.push(box(from, x - STEP_HALF, EDGE - 0.2, EDGE + 0.2));
    from = x + STEP_HALF;
  }
  boxes.push(box(from, arena.maxX + 1, EDGE - 0.2, EDGE + 0.2));

  /* The fence and the line, open at the level crossing. */
  const road = L.crossing.roadWidth / 2;
  boxes.push(box(arena.minX - 1, L.crossing.centreX - road, -2.6, P.edgeZ - 0.05));
  boxes.push(box(L.crossing.centreX + road, arena.maxX + 1, -2.6, P.edgeZ - 0.05));
  /* The shrubs on the land side west of the halt and east of the crossing;
     between the ramp's foot and the crossing is the pavement. */
  boxes.push(box(arena.minX - 1, P.fromX, P.edgeZ - 0.05, arena.maxZ + 1));
  boxes.push(box(L.crossing.centreX + road, arena.maxX + 1, P.edgeZ - 0.05, arena.maxZ + 1));

  /* The bar's kiosk, the tower's legs and the ice-cream cart. */
  const bar = B.bar;
  boxes.push(
    box(bar.x - bar.width / 2, bar.x + bar.width / 2, bar.z - bar.depth / 2, bar.z + bar.depth / 2),
  );
  const t = B.lifeguard;
  boxes.push(box(t.x - 1.2, t.x + 1.2, t.z - 1.2, t.z + 1.2));
  boxes.push(box(ICE_CREAM.x - 0.85, ICE_CREAM.x + 0.85, ICE_CREAM.z - 0.5, ICE_CREAM.z + 0.5));

  /* The umbrellas' poles and the loungers under them. */
  const layout = beachLayout();
  for (const u of layout.umbrellas) boxes.push(box(u.x - 0.15, u.x + 0.15, u.z - 0.15, u.z + 0.15));
  for (const l of layout.loungers) boxes.push(box(l.x - 0.36, l.x + 0.36, l.z - 0.95, l.z + 0.95));

  /* The bar's tables, stools and crates, the deck chairs by it and the boards against its wall. */
  for (const f of BAR_FURNITURE) {
    boxes.push(box(f.x - f.halfX, f.x + f.halfX, f.z - f.halfZ, f.z + f.halfZ));
  }
  const details = beachDetails(layout);
  for (const c of details.deckChairs) boxes.push(box(c.x - 0.33, c.x + 0.33, c.z - 0.5, c.z + 0.5));
  for (const s of details.surfboards) boxes.push(box(s.x - 0.2, s.x + 0.2, s.z - 0.26, s.z + 0.26));
  return { boxes, arena };
}

/**
 * What the lens keeps out of at Gull Point: the beach bar's kiosk, which
 * stands on the sand at head height. Given it, the camera takes the quarter
 * that still sees him rather than a frame of slatted wall.
 */
export function coastCameraBlockers(): CameraBlocker[] {
  return [
    {
      minX: B.bar.x - B.bar.width / 2,
      maxX: B.bar.x + B.bar.width / 2,
      minZ: B.bar.z - B.bar.depth / 2,
      maxZ: B.bar.z + B.bar.depth / 2,
      top: BAR_DECK_Y + 3.2,
    },
  ];
}
