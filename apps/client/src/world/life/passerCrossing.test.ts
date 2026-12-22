/**
 * Passers-by at the lights on Market Row: they wait at the kerb facing the
 * far side, step out only on the walking figure, never on the flash or the
 * red, finish once they are on the road, and arrive on the far pavement.
 */

import { describe, expect, it } from 'vitest';
import { MARKET_ROW, MARKET_ROW_MARKET } from '@roomate/content';
import { signalAt, signalSeconds, type CrowdPerson } from '@roomate/sim';
import { crowdGroundFor } from '@roomate/world';
import { MARKET_ROW_LAYOUT } from '../marketRow.ts';
import { districtRoadNetwork } from '../road/districtNetwork.ts';
import { layoutRoads } from '../road/layout.ts';
import { pedCrossings, type PedCrossing } from '../road/pedCrossings.ts';
import { createPassers } from './passers.ts';

const crossings = pedCrossings(layoutRoads(districtRoadNetwork(MARKET_ROW_LAYOUT)));
const ground = crowdGroundFor(MARKET_ROW_LAYOUT, MARKET_ROW_MARKET);
const DT = 1 / 20;
const BRIGHT = { density: 1, pace: 1 };

/** How far along a crossing from kerb `a` to kerb `b` a point is, 0 to 1, and how far off its line. */
function onCrossing(c: PedCrossing, p: { readonly x: number; readonly z: number }) {
  const dx = c.b.x - c.a.x;
  const dz = c.b.z - c.a.z;
  const len = Math.hypot(dx, dz);
  const t = ((p.x - c.a.x) * dx + (p.z - c.a.z) * dz) / (len * len);
  const off = Math.abs((p.x - c.a.x) * dz - (p.z - c.a.z) * dx) / len;
  return { t, off, len };
}

/** The signalled crossing a person is out on the road of, if any. */
function onRoad(p: CrowdPerson): PedCrossing | null {
  for (const c of crossings) {
    if (c.nodeId === null) continue;
    const { t, off, len } = onCrossing(c, p);
    const margin = 1.6 / len;
    if (t > margin && t < 1 - margin && off < 2.2) return c;
  }
  return null;
}

describe('passers-by at the lights', () => {
  /* Beside the middle junction, at the evening rush. */
  const viewer = { x: 8, z: -18 };
  const passers = createPassers(MARKET_ROW.seed, ground, crossings);
  const startMinute = 17 * 60;
  const first = new Map<string, { crossing: string; walk: string }>();
  const waited = new Set<string>();
  let waitingFrames = 0;
  /* The most people of different groups stood on one spot at a kerb at once. */
  let piled = 0;
  const reached = new Set<string>();
  /* Who was waiting at a kerb last frame, and the moment each stepped off it. */
  const atKerb = new Set<string>();
  const stepOff: { id: string; walk: string }[] = [];
  for (let t = 0; t < 240; t += DT) {
    const clock = signalSeconds(1, startMinute) + t;
    passers.step({
      dt: DT,
      hour: 17,
      viewer,
      vehicles: [],
      cast: [],
      weather: BRIGHT,
      snow: false,
      signalClock: clock,
    });
    const nowAtKerb = new Set<string>();
    for (const p of passers.people) {
      if (p.reason === 'crossing') {
        waitingFrames += 1;
        waited.add(p.id);
        nowAtKerb.add(p.id);
      } else if (atKerb.has(p.id)) {
        /* Stepped off: at lights, it must be on the walking figure. */
        const c = crossings
          .filter((x) => x.nodeId !== null)
          .map((x) => ({
            x,
            d: Math.min(Math.hypot(x.a.x - p.x, x.a.z - p.z), Math.hypot(x.b.x - p.x, x.b.z - p.z)),
          }))
          .sort((m, n) => m.d - n.d)[0];
        if (c !== undefined && c.d < 3 && c.x.nodeId !== null) {
          stepOff.push({ id: p.id, walk: signalAt(c.x.nodeId, clock).walk });
        }
      }
      const c = onRoad(p);
      if (c === null) {
        if (first.has(p.id)) reached.add(p.id);
        continue;
      }
      if (!first.has(p.id) && c.nodeId !== null) {
        first.set(p.id, { crossing: c.id, walk: signalAt(c.nodeId, clock).walk });
      }
    }
    const stood = passers.people.filter((p) => p.reason === 'crossing');
    const groupOf = (p: CrowdPerson): string => p.id.split(':').slice(0, 3).join(':');
    for (const p of stood) {
      const on = stood.filter(
        (q) => groupOf(q) !== groupOf(p) && Math.hypot(q.x - p.x, q.z - p.z) < 0.5,
      );
      piled = Math.max(piled, on.length);
    }
    atKerb.clear();
    for (const id of nowAtKerb) atKerb.add(id);
  }

  it('waits at the kerb', () => {
    expect(waited.size).toBeGreaterThan(2);
    expect(waitingFrames).toBeGreaterThan(50);
  });

  it('never waits where another group already stands', () => {
    expect(piled).toBe(0);
  });

  it('steps off the kerb at the lights only on the walking figure', () => {
    expect(stepOff.length).toBeGreaterThan(2);
    for (const step of stepOff) expect(step.walk, step.id).toBe('walk');
  });

  it('is never out on the road at the lights before the walk has begun', () => {
    expect(first.size).toBeGreaterThan(2);
    for (const [id, step] of first) expect(step.walk, `${id} on ${step.crossing}`).not.toBe('wait');
  });

  it('finishes the crossing, off the road the other side', () => {
    expect(reached.size).toBeGreaterThan(1);
  });
});
