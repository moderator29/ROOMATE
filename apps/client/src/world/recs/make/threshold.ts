/**
 * The glass threshold drawn (W-03): a head and a sill track, panes in slim
 * dark frames, the open ones slid behind their neighbours or swung out, a
 * terrace floor at the room's own level, the rail at its edge and a filled
 * trough down each side.
 */

import { THRESHOLD, type PlanterSlot, type ThresholdDef } from '@roomate/content';
import { terraceBounds, thresholdGeometry, thresholdPlanterSlots } from '@roomate/sim';
import { box, place, standing, type Part } from '../kit/parts.ts';
import { glassRail } from './house.ts';
import { fillPlanterSlot } from './planting.ts';

export interface ThresholdBuild {
  readonly parts: Part[];
  readonly planters: PlanterSlot[];
}

export function thresholdParts(def: ThresholdDef, floor: number): ThresholdBuild {
  const geometry = thresholdGeometry(def);
  const parts: Part[] = [];
  const frame = THRESHOLD.frame;
  const angle = Math.atan2(-geometry.dir[1], geometry.dir[0]);
  const midX = (def.from[0] + def.to[0]) / 2;
  const midZ = (def.from[1] + def.to[1]) / 2;
  const [ox, oz] = geometry.out;

  /* Head, sill track and the two jambs. */
  parts.push(
    ...place(
      [
        box('metalDark', 0, def.height + frame / 2, 0, geometry.length + frame * 2, frame, 0.16, {
          tag: 'threshold-head',
        }),
        box('metalDark', 0, 0.012, 0, geometry.length, 0.024, 0.16, { tag: 'threshold-track' }),
        standing('metalDark', -geometry.length / 2 - frame / 2, 0, 0, frame, def.height, 0.16),
        standing('metalDark', geometry.length / 2 + frame / 2, 0, 0, frame, def.height, 0.16),
      ],
      midX,
      floor,
      midZ,
      angle,
    ),
  );

  const pane = (width: number, tag: string): Part[] => [
    standing('glass', 0, 0.04, 0, width - 0.1, def.height - 0.08, 0.02, { tag }),
    standing('metalDark', -width / 2 + 0.025, 0, 0, 0.05, def.height, 0.045),
    standing('metalDark', width / 2 - 0.025, 0, 0, 0.05, def.height, 0.045),
    box('metalDark', 0, 0.025, 0, width, 0.05, 0.045),
    box('metalDark', 0, def.height - 0.025, 0, width, 0.05, 0.045),
    /* A pull, at hand height for a raccoon. */
    standing('steel', width / 2 - 0.1, 0.62, -0.035, 0.025, 0.3, 0.03),
  ];

  for (const one of geometry.panes) {
    if (!one.open) {
      parts.push(...place(pane(one.width, 'pane-closed'), one.x, floor, one.z, angle));
      continue;
    }
    if (def.style === 'sliding') {
      /* Slid along the track to stand behind the nearest closed pane, on the inner rail. */
      const closed = geometry.panes.filter((other) => !other.open);
      const park = closed.reduce<typeof one | null>(
        (best, other) =>
          best === null || Math.abs(other.index - one.index) < Math.abs(best.index - one.index)
            ? other
            : best,
        null,
      );
      if (park === null) continue;
      const lane = 0.05 * (1 + (Math.abs(one.index - park.index) - 1));
      parts.push(
        ...place(
          pane(one.width, 'pane-stacked'),
          park.x - ox * lane,
          floor,
          park.z - oz * lane,
          angle,
        ),
      );
    } else {
      /* Swung out through a right angle about its outer edge. */
      const hingeSign = one.index < def.panes / 2 ? -1 : 1;
      const hx = one.x + geometry.dir[0] * hingeSign * (one.width / 2);
      const hz = one.z + geometry.dir[1] * hingeSign * (one.width / 2);
      parts.push(
        ...place(
          pane(one.width, 'leaf-open'),
          hx + ox * (one.width / 2),
          floor,
          hz + oz * (one.width / 2),
          angle + Math.PI / 2,
        ),
      );
    }
  }

  const planters: PlanterSlot[] = [];
  const terrace = def.terrace;
  const bounds = terraceBounds(def);
  if (terrace !== null && bounds !== null) {
    const cx = (bounds.minX + bounds.maxX) / 2;
    const cz = (bounds.minZ + bounds.maxZ) / 2;
    const w = bounds.maxX - bounds.minX;
    const d = bounds.maxZ - bounds.minZ;
    parts.push(
      /* The floor carries straight on from the room: no step at the track. */
      box(terrace.surface, cx, floor - 0.06, cz, w, 0.12, d, { tag: 'terrace-floor' }),
      box('renderWhite', cx, floor - 0.27, cz, w + 0.1, 0.3, d + 0.1, { tag: 'terrace-slab' }),
    );
    const far = { x: midX + ox * terrace.depth, z: midZ + oz * terrace.depth };
    const sideLength = terrace.depth;
    const sides = [def.from, def.to].map((end) => ({
      x: end[0] + ox * (terrace.depth / 2),
      z: end[1] + oz * (terrace.depth / 2),
    }));
    if (terrace.edge === 'glass-rail') {
      parts.push(
        ...glassRail(far.x, floor, far.z, geometry.length, angle).map((p) => ({
          ...p,
          y: p.y + (terrace.edgeHeight - 1.1) / 2,
          h: p.tag === 'glass-rail' ? terrace.edgeHeight - 0.1 : p.h,
        })),
      );
      for (const side of sides)
        parts.push(...glassRail(side.x, floor, side.z, sideLength, angle + Math.PI / 2));
    } else if (terrace.edge === 'steel-rail') {
      const rail = (x: number, z: number, length: number, turn: number): Part[] => {
        const bars: Part[] = [
          standing('metalDark', 0, terrace.edgeHeight - 0.04, 0, length, 0.05, 0.06),
          standing('metalDark', 0, 0.08, 0, length, 0.03, 0.03),
        ];
        for (let at = -length / 2; at <= length / 2 + 0.001; at += 0.12)
          bars.push(standing('metalDark', at, 0, 0, 0.018, terrace.edgeHeight, 0.018));
        return place(bars, x, floor, z, turn);
      };
      parts.push(...rail(far.x, far.z, geometry.length, angle));
      for (const side of sides)
        parts.push(...rail(side.x, side.z, sideLength, angle + Math.PI / 2));
    } else if (terrace.edge === 'planter') {
      planters.push({
        kind: 'slab-edge',
        x: far.x - ox * 0.25,
        y: floor + terrace.edgeHeight,
        z: far.z - oz * 0.25,
        length: geometry.length,
        width: 0.5,
        rotY: angle,
      });
      parts.push(
        ...place(
          [standing('renderWhite', 0, 0, 0, geometry.length, terrace.edgeHeight - 0.45, 0.5)],
          far.x - ox * 0.25,
          floor,
          far.z - oz * 0.25,
          angle,
        ),
      );
    }
    planters.push(...thresholdPlanterSlots(def, floor));
    if (terrace.planters !== null)
      for (const slot of planters) parts.push(...fillPlanterSlot(slot, terrace.planters));
  }
  return { parts, planters };
}
