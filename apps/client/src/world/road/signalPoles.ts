/**
 * Where the traffic signals stand at a signalled junction.
 *
 * At each end of every signalled crossing, a pole on each kerb, on the
 * furniture line, on the junction's side of the zebra: at the corner, where
 * nobody stands before a shop with a pole between him and the lens (it stood
 * on the shops' side until 22 December). The pole on the
 * approaching driver's near-side kerb is the primary: on a multi-lane
 * approach it carries a mast arm out over the lanes. Both poles carry a
 * traffic head facing the approach and a walking-figure head facing across
 * the crossing, so a pedestrian at either kerb sees the head opposite.
 *
 * Which phase a head shows is `signalAt` (`packages/sim/src/road/signal.ts`)
 * for the pole's junction and approach group: the same function Lane 12's
 * traffic obeys. Pure: tested in `signalPoles.test.ts`.
 */

import { CROSSING, DRIVE_SIDE, FURNITURE_LINE, MARKINGS } from '@roomate/content';
import { approachGroups } from '@roomate/sim';
import { add, p2, resample, rightOf, scale, type P2 } from './geometry2d.ts';
import type { RoadLayout } from './layout.ts';

/** From the zebra's near edge to the middle of the pole, metres. */
const POLE_FROM_ZEBRA_M = 0.6;

export interface SignalPole {
  readonly id: string;
  readonly nodeId: string;
  /** The approach group whose aspect the traffic head shows. */
  readonly group: 0 | 1;
  readonly at: P2;
  /** Heading (atan2 z, x) the traffic head faces: towards the approaching cars. */
  readonly faces: number;
  /** Heading the walking-figure head faces: across the crossing. */
  readonly across: number;
  readonly primary: boolean;
  /** A mast arm over the lanes: its reach from the pole, along `across`. */
  readonly mastReach: number;
}

export function signalPoles(layout: RoadLayout): readonly SignalPole[] {
  const out: SignalPole[] = [];
  const nodes = new Map(layout.network.nodes.map((n) => [n.id, n] as const));
  for (const junction of layout.junctions) {
    const node = nodes.get(junction.id);
    if (node?.control !== 'signals') continue;
    const groups = approachGroups(junction.arms.map((a) => a.heading));
    junction.arms.forEach((arm, idx) => {
      const seg = layout.segments.find((s) => s.id === arm.segmentId);
      const def = layout.network.segments.find((s) => s.id === arm.segmentId);
      if (!seg || !def) return;
      const atStart = def.from === junction.id;
      /* The crossing at this end, and the pole at its corner. */
      const crossing = seg.crossings.find((c) =>
        atStart
          ? Math.abs(c.from - CROSSING.fromMouth) < 0.01
          : Math.abs(c.to - (seg.length - CROSSING.fromMouth)) < 0.01,
      );
      if (!crossing) return;
      const s = atStart ? crossing.from - POLE_FROM_ZEBRA_M : crossing.to + POLE_FROM_ZEBRA_M;
      const { points, dirs } = resample(seg.centre, s, s + 0.01, 1);
      const centre = points[0] ?? p2(0, 0);
      const dir = dirs[0] ?? p2(1, 0);
      const right = rightOf(dir);
      /* The approaching driver faces into the junction. */
      const driverFacing = atStart ? scale(dir, -1) : dir;
      const towardsCars = scale(driverFacing, -1);
      /* Near-side kerb: the driver's left when traffic keeps left. */
      const driverLeft = scale(rightOf(driverFacing), -1);
      const nearSide = DRIVE_SIDE === 'left' ? driverLeft : rightOf(driverFacing);
      const nearSign = nearSide.x * right.x + nearSide.z * right.z > 0 ? 1 : -1;
      const inbound = atStart ? -1 : 1;
      const inboundLanes = seg.cls.bands.filter((b) => b.kind === 'running' && b.flow === inbound);
      for (const sign of [nearSign, -nearSign] as const) {
        const at = add(centre, scale(right, sign * (seg.halfWidth + FURNITURE_LINE.zoneOffset)));
        const primary = sign === nearSign;
        /* A mast reaches from the kerb to the middle of the inbound lanes. */
        let reach = 0;
        if (primary && inboundLanes.length > 1) {
          const bands = sign > 0 ? [...seg.cls.bands].reverse() : seg.cls.bands;
          let edge = 0;
          let far = 0;
          for (const band of bands) {
            if (band.kind === 'running' && band.flow === inbound) far = edge + band.width;
            if (band.kind === 'median') break;
            edge += band.width;
          }
          reach = FURNITURE_LINE.zoneOffset + far - MARKINGS.lane.width - 1.2;
        }
        const acrossDir = scale(right, -sign);
        out.push({
          id: `${junction.id}-${arm.segmentId}-${primary ? 'near' : 'far'}`,
          nodeId: junction.id,
          group: groups[idx] ?? 0,
          at,
          faces: Math.atan2(towardsCars.z, towardsCars.x),
          across: Math.atan2(acrossDir.z, acrossDir.x),
          primary,
          mastReach: Math.max(0, reach),
        });
      }
    });
  }
  return out;
}
