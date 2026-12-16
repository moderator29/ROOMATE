/**
 * The road's signalled junctions as the traffic needs them: where each one
 * is, where its painted stop line stands, and which street its poles call
 * group 0 (`SignalNode` in `packages/sim/src/transit/signals.ts`).
 *
 * The traffic used to stop a nose just short of the crossing street's
 * lanes, which on Market Row's section is ten metres past the paint: on the
 * zebra, in the box. Measured off the road kit's own layout instead, so the
 * line a driver stops on is the line the kit painted, and the heads a
 * driver reads are the ones the cars obey. Pure: tested in
 * `signalNodes.test.ts`.
 */

import { CROSSING, MARKINGS } from '@roomate/content';
import { approachGroups, type SignalNode } from '@roomate/sim';
import { distance } from './geometry2d.ts';
import type { RoadLayout } from './layout.ts';

/** Metres from a signalled arm's mouth to its stop line: the zebra, and the gap before it. */
export const STOP_FROM_MOUTH_M = CROSSING.fromMouth + MARKINGS.zebra.length + MARKINGS.stopBack;

export function signalNodesOf(layout: RoadLayout): readonly SignalNode[] {
  const out: SignalNode[] = [];
  const nodes = new Map(layout.network.nodes.map((n) => [n.id, n] as const));
  for (const junction of layout.junctions) {
    const node = nodes.get(junction.id);
    if (node?.control !== 'signals') continue;
    /* The mouth: where each arm's carriageway starts, nearest the centre. */
    let mouth = 0;
    for (const arm of junction.arms) {
      const seg = layout.segments.find((s) => s.id === arm.segmentId);
      const def = layout.network.segments.find((s) => s.id === arm.segmentId);
      if (seg === undefined || def === undefined) continue;
      const end = def.from === junction.id ? seg.centre[0] : seg.centre[seg.centre.length - 1];
      if (end !== undefined) mouth = Math.max(mouth, distance(end, junction.centre));
    }
    const groups = approachGroups(junction.arms.map((arm) => arm.heading));
    const zero = junction.arms.find((_, index) => groups[index] === 0);
    out.push({
      id: node.id,
      x: node.x,
      z: node.z,
      stopM: mouth + STOP_FROM_MOUTH_M,
      ...(zero === undefined ? {} : { groupZeroHeading: zero.heading }),
    });
  }
  return out;
}
