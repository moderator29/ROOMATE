/**
 * The adapter (ROADS.md §12): a generated district's streets as a road
 * network the kit can draw.
 *
 * A district's streets are a grid of `StreetSegment`s, each running the
 * district's whole length. The kit wants junctions and the roads between
 * them, so every crossing of two streets becomes a node and each street is
 * cut at its nodes. The street's section comes from the district's kind
 * (`ROAD_SECTION_OF_DISTRICT`), so the kerb stands where the district's own
 * pavement edge already was and nothing built on the blocks moves.
 *
 * Junction control: every interior crossroads is signalled (the founder,
 * 16 December: "make traffic light work clean and real", which one set of
 * lights in the middle of the district never showed from most streets).
 * Each runs its own offset (`signalAt`), so they never change in step. The
 * one nearest the district's middle keeps its yellow box. The edge
 * junctions, where the streets run out of the district, give way.
 * Every stretch between junctions long enough for one has a zebra at its
 * middle.
 *
 * Run-outs (15 December): every street that meets the district's edge goes
 * on past it for `TRAFFIC.runOutM`, as a plain stretch with no crossing, to
 * a road end out in the city. The traffic's lanes run on with it and wrap
 * out there, past where a vehicle is drawn (`transit/lanes.ts`), so a car
 * leaving the district drives away down a road rather than vanishing at the
 * edge or crossing open ground. The district's own junctions keep their
 * control; the edge's bends and T's become plain give-way crossings.
 * Pure: tested in `districtNetwork.test.ts`.
 */

import {
  carriagewayWidth,
  ROAD_CLASSES,
  ROAD_SECTION_OF_DISTRICT,
  TRAFFIC,
  type RoadNetwork,
  type RoadNode,
  type RoadSegment,
} from '@roomate/content';
import type { DistrictLayout } from '@roomate/world';

/** A stretch this long gets a zebra at its middle. */
const ZEBRA_FROM = 40;

/** The run-outs are straight and plain: sampled this coarsely, they cost a tenth as much. */
const RUN_OUT_SAMPLE_M = 10;

export function districtRoadNetwork(layout: DistrictLayout): RoadNetwork {
  const classId = ROAD_SECTION_OF_DISTRICT[layout.def.kind];
  const alongZ = layout.streets.filter((s) => s.axis === 'z');
  const alongX = layout.streets.filter((s) => s.axis === 'x');
  const xs = alongZ.map((s) => s.from.x).sort((a, b) => a - b);
  const zs = alongX.map((s) => s.from.z).sort((a, b) => a - b);
  const id = (i: number, j: number): string => `${layout.def.id}-x${i}z${j}`;
  const midX = (layout.bounds.minX + layout.bounds.maxX) / 2;
  const midZ = (layout.bounds.minZ + layout.bounds.maxZ) / 2;

  let boxed = '';
  let best = Infinity;
  xs.forEach((x, i) =>
    zs.forEach((z, j) => {
      const interior = i > 0 && i < xs.length - 1 && j > 0 && j < zs.length - 1;
      const d = Math.hypot(x - midX, z - midZ);
      if (interior && d < best) {
        best = d;
        boxed = id(i, j);
      }
    }),
  );

  const nodes: RoadNode[] = [];
  xs.forEach((x, i) =>
    zs.forEach((z, j) => {
      const interior = i > 0 && i < xs.length - 1 && j > 0 && j < zs.length - 1;
      const control: RoadNode['control'] = interior ? 'signals' : 'give-way';
      nodes.push({ id: id(i, j), x, z, control, ...(id(i, j) === boxed ? { box: true } : {}) });
    }),
  );

  /* A stretch starts where its corner kerbs end: half the crossing street and the radius. */
  const mouth = carriagewayWidth(classId) / 2 + ROAD_CLASSES[classId].cornerRadius;
  const segments: RoadSegment[] = [];
  const stretch = (from: string, to: string, length: number, name: string): RoadSegment => ({
    id: name,
    classId,
    from,
    to,
    via: [],
    crossings: length >= ZEBRA_FROM ? [{ along: length / 2 - mouth, kind: 'zebra' }] : [],
  });
  xs.forEach((_, i) => {
    for (let j = 0; j + 1 < zs.length; j += 1) {
      const length = (zs[j + 1] ?? 0) - (zs[j] ?? 0);
      segments.push(stretch(id(i, j), id(i, j + 1), length, `${layout.def.id}-n${i}-${j}`));
    }
  });
  zs.forEach((_, j) => {
    for (let i = 0; i + 1 < xs.length; i += 1) {
      const length = (xs[i + 1] ?? 0) - (xs[i] ?? 0);
      segments.push(stretch(id(i, j), id(i + 1, j), length, `${layout.def.id}-e${j}-${i}`));
    }
  });

  /* The run-outs: each edge junction's street carried on past the edge. */
  const { minX, maxX, minZ, maxZ } = layout.bounds;
  const out = TRAFFIC.runOutM;
  const runOut = (from: string, x: number, z: number, name: string): void => {
    nodes.push({ id: `${name}-end`, x, z, control: 'end' });
    segments.push({
      id: name,
      classId,
      from,
      to: `${name}-end`,
      via: [],
      crossings: [],
      sampleM: RUN_OUT_SAMPLE_M,
      furniture: 'lamps',
    });
  };
  xs.forEach((x, i) => {
    runOut(id(i, 0), x, minZ - out, `${layout.def.id}-out-n${i}-s`);
    runOut(id(i, zs.length - 1), x, maxZ + out, `${layout.def.id}-out-n${i}-n`);
  });
  zs.forEach((z, j) => {
    runOut(id(0, j), minX - out, z, `${layout.def.id}-out-e${j}-w`);
    runOut(id(xs.length - 1, j), maxX + out, z, `${layout.def.id}-out-e${j}-e`);
  });

  return { id: `${layout.def.id}-roads`, seed: layout.def.seed, nodes, segments };
}
