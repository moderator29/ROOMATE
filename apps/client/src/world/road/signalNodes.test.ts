/**
 * The cars and the poles read one junction: the car stops on the painted
 * line, short of the zebra, with the head it obeys ahead of it, and the
 * street a pole calls group 0 is the street the cars call group 0.
 */

import { describe, expect, it } from 'vitest';
import { CROSSING, MARKINGS } from '@roomate/content';
import { drivableLanes, trafficJunctions } from '@roomate/sim';
import { MARKET_ROW_LAYOUT } from '../marketRow.ts';
import { lanesOfDistrict } from '../transit/lanes.ts';
import { districtRoadNetwork } from './districtNetwork.ts';
import { layoutRoads } from './layout.ts';
import { signalNodesOf } from './signalNodes.ts';
import { pedCrossings } from './pedCrossings.ts';
import { signalPoles } from './signalPoles.ts';

const roads = layoutRoads(districtRoadNetwork(MARKET_ROW_LAYOUT));
const nodes = signalNodesOf(roads);
const lanes = drivableLanes(lanesOfDistrict(MARKET_ROW_LAYOUT));
const junctions = trafficJunctions(lanes, nodes);
const poles = signalPoles(roads);
const pedCrossingsOf = () => pedCrossings(roads);

describe('signal nodes off the road kit', () => {
  it('names every signalled junction, and the traffic finds each one', () => {
    const signalled = roads.network.nodes.filter((n) => n.control === 'signals');
    expect(nodes.map((n) => n.id).sort()).toEqual(signalled.map((n) => n.id).sort());
    expect(junctions.map((j) => j.id).sort()).toEqual(signalled.map((n) => n.id).sort());
  });

  it('puts the stop line behind the zebra, and every pole at the corner the zebra leaves from', () => {
    for (const node of nodes) {
      const stop = node.stopM ?? 0;
      const zebraFar = stop - MARKINGS.stopBack;
      expect(zebraFar - MARKINGS.zebra.length - CROSSING.fromMouth).toBeGreaterThan(6);
      for (const pole of poles.filter((p) => p.nodeId === node.id)) {
        /* Along its own arm: out of the junction, and not yet at the zebra. */
        const along = Math.max(Math.abs(pole.at.x - node.x), Math.abs(pole.at.z - node.z));
        const zebraNear = zebraFar - MARKINGS.zebra.length;
        expect(along).toBeLessThan(zebraNear);
        expect(along).toBeGreaterThan(zebraNear - CROSSING.fromMouth);
      }
    }
  });

  it('agrees with the poles which street is moving', () => {
    for (const junction of junctions) {
      for (const approach of junction.approaches) {
        const lane = lanes.find((l) => l.id === approach.laneId);
        if (lane === undefined) throw new Error(approach.laneId);
        const alongX = Math.abs(lane.toX - lane.fromX) > Math.abs(lane.toZ - lane.fromZ);
        /* A pole on an arm along the same street shows this lane's group. */
        const mine = poles.filter((p) => {
          if (p.nodeId !== junction.id) return false;
          const armAlongX = Math.abs(p.at.x - junction.x) > Math.abs(p.at.z - junction.z);
          return armAlongX === alongX;
        });
        expect(mine.length).toBeGreaterThan(0);
        for (const pole of mine) expect(pole.group, pole.id).toBe(approach.axis);
      }
    }
  });
});

describe('the cycle lanes on Market Row', () => {
  it('runs a cycle lane each side, between the parked cars and the traffic', () => {
    const bands = roads.segments[0]?.cls.bands ?? [];
    const kinds = bands.map((b) => b.kind);
    expect(kinds).toEqual(['parking', 'cycle', 'running', 'running', 'cycle', 'parking']);
  });

  it('paints bicycles on them, off every zebra', () => {
    const white = roads.paint.filter((p) => p.colour === 'white');
    /* A bicycle is the one white mark of many triangles inside a couple of metres. */
    const bikes = white.filter((p) => {
      const xs = p.tris.map((t) => t.x);
      const zs = p.tris.map((t) => t.z);
      const extent = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...zs) - Math.min(...zs));
      return p.tris.length > 14 * 6 * 2 && extent < 2;
    });
    expect(bikes.length).toBeGreaterThan(40);
    const zebras = pedCrossingsOf();
    for (const bike of bikes) {
      const cx = bike.tris.reduce((sum, t) => sum + t.x, 0) / bike.tris.length;
      const cz = bike.tris.reduce((sum, t) => sum + t.z, 0) / bike.tris.length;
      for (const z of zebras) {
        const mx = (z.a.x + z.b.x) / 2;
        const mz = (z.a.z + z.b.z) / 2;
        const across = Math.hypot(z.a.x - z.b.x, z.a.z - z.b.z) / 2;
        const inX = Math.abs(cx - mx) < (Math.abs(z.a.x - z.b.x) > 1 ? across : 1.5 + 1);
        const inZ = Math.abs(cz - mz) < (Math.abs(z.a.z - z.b.z) > 1 ? across : 1.5 + 1);
        expect(inX && inZ, `bike at ${cx.toFixed(1)},${cz.toFixed(1)}`).toBe(false);
      }
    }
  });
});
