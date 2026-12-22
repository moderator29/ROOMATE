/**
 * The road's pedestrian crossings, as somebody on foot needs them: the two
 * kerbs a zebra joins, and the junction whose walking figure governs it.
 *
 * Read off the road kit's own layout, so a raccoon waits at the dropped kerb
 * the kit drew and walks the zebra the kit painted. A crossing at a
 * signalled junction carries its junction's id (`signalAt`'s walk phase); a
 * mid-block zebra carries none, and there the traffic gives way to whoever
 * is on it (`transit/yield.ts`). Pure: tested in `pedCrossings.test.ts`.
 */

import { add, rightOf, sampleAt, scale, type P2 } from './geometry2d.ts';
import type { RoadLayout } from './layout.ts';

export interface PedCrossing {
  readonly id: string;
  /** Where a person waits on one kerb, a pace back on the footway, and on the other. */
  readonly a: P2;
  readonly b: P2;
  /** The signalled junction whose walking figure says go, or null for a plain zebra. */
  readonly nodeId: string | null;
}

/** How far back from the kerb edge, onto the footway, a person waits. */
export const KERB_WAIT_M = 0.45;

export function pedCrossings(layout: RoadLayout): readonly PedCrossing[] {
  const out: PedCrossing[] = [];
  const nodes = new Map(layout.network.nodes.map((n) => [n.id, n] as const));
  for (const seg of layout.segments) {
    const def = layout.network.segments.find((s) => s.id === seg.id);
    if (def === undefined) continue;
    seg.crossings.forEach((crossing, index) => {
      const mid = (crossing.from + crossing.to) / 2;
      const { at, dir } = sampleAt(seg.centre, seg.s, mid);
      const across = rightOf(dir);
      const reach = seg.halfWidth + KERB_WAIT_M;
      /* At a signalled end, the junction it sits at governs it. */
      const fromNode = nodes.get(def.from);
      const toNode = nodes.get(def.to);
      const nearFrom = mid < seg.length / 2;
      const end = nearFrom ? fromNode : toNode;
      const atEnd = Math.min(mid, seg.length - mid) < crossing.to - crossing.from + 2;
      const nodeId = atEnd && end?.control === 'signals' ? end.id : null;
      out.push({
        id: `${seg.id}:${String(index)}`,
        a: add(at, scale(across, reach)),
        b: add(at, scale(across, -reach)),
        nodeId,
      });
    });
  }
  return out;
}
