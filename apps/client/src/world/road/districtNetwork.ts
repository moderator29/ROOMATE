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
 * Junction control: the interior crossroads nearest the district's middle is
 * signalled (the district card's "one signalled junction"); every other
 * interior crossroads and T gives way; the four corners are plain bends.
 * Every stretch between junctions long enough for one has a zebra at its
 * middle. Pure: tested in `districtNetwork.test.ts`.
 */

import {
  carriagewayWidth,
  ROAD_CLASSES,
  ROAD_SECTION_OF_DISTRICT,
  type RoadNetwork,
  type RoadNode,
  type RoadSegment,
} from '@roomate/content';
import type { DistrictLayout } from '@roomate/world';

/** A stretch this long gets a zebra at its middle. */
const ZEBRA_FROM = 40;

export function districtRoadNetwork(layout: DistrictLayout): RoadNetwork {
  const classId = ROAD_SECTION_OF_DISTRICT[layout.def.kind];
  const alongZ = layout.streets.filter((s) => s.axis === 'z');
  const alongX = layout.streets.filter((s) => s.axis === 'x');
  const xs = alongZ.map((s) => s.from.x).sort((a, b) => a - b);
  const zs = alongX.map((s) => s.from.z).sort((a, b) => a - b);
  const id = (i: number, j: number): string => `${layout.def.id}-x${i}z${j}`;
  const midX = (layout.bounds.minX + layout.bounds.maxX) / 2;
  const midZ = (layout.bounds.minZ + layout.bounds.maxZ) / 2;

  let signalled = '';
  let best = Infinity;
  xs.forEach((x, i) =>
    zs.forEach((z, j) => {
      const interior = i > 0 && i < xs.length - 1 && j > 0 && j < zs.length - 1;
      const d = Math.hypot(x - midX, z - midZ);
      if (interior && d < best) {
        best = d;
        signalled = id(i, j);
      }
    }),
  );

  const nodes: RoadNode[] = [];
  xs.forEach((x, i) =>
    zs.forEach((z, j) => {
      const edgeX = i === 0 || i === xs.length - 1;
      const edgeZ = j === 0 || j === zs.length - 1;
      const control: RoadNode['control'] =
        edgeX && edgeZ ? 'end' : id(i, j) === signalled ? 'signals' : 'give-way';
      nodes.push({ id: id(i, j), x, z, control, ...(control === 'signals' ? { box: true } : {}) });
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

  return { id: `${layout.def.id}-roads`, seed: layout.def.seed, nodes, segments };
}
