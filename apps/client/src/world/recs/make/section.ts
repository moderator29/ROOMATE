/**
 * A street section built along a length (W-18).
 *
 * The street runs along X, centred on the origin; its strips lie across Z.
 * The carriageway is at height zero and raised strips stand a kerb above it.
 * Everything the roads board asks for is here and comes from the section's
 * own data: strips with their surfaces, kerb stones with real height, a
 * gutter, drains on a rhythm, manholes, lane and edge lines, parking bays,
 * zebra crossings with dropped kerbs and tactile paving, and furniture on a
 * rhythm (lamps with their light, trees, benches, bins, bollards, hoops).
 */

import { SECTION_KERB, type LightSlot, type StreetSectionDef } from '@roomate/content';
import { layoutSection, rhythm, spread, type PlacedStrip } from '@roomate/sim';
import { box, drum, mass, place, standing, steady, type Part } from '../kit/parts.ts';
import { lightSlot } from './lights.ts';
import { hedge, matureTree, palmTree, pineTree, youngTree } from './planting.ts';

export interface SectionBuild {
  readonly parts: Part[];
  readonly lights: LightSlot[];
  readonly width: number;
}

export interface SectionOptions {
  /** Where zebra crossings sit along the street, metres from its middle. */
  readonly crossingsAt?: readonly number[];
  /** Gaps in the verge and the kerb for driveways: centre and width, per side (-1 north, 1 south). */
  readonly driveways?: readonly {
    readonly x: number;
    readonly width: number;
    readonly side: 1 | -1;
  }[];
}

const KERB = SECTION_KERB.height;
const STONE = SECTION_KERB.stone;
/** Half the width of a crossing along the street, and of the notch cut for its dropped kerb. */
const CROSSING_HALF = 1.6;
/** How far the foundation of every strip goes down, so no edge shows daylight. */
const FOOT = 0.4;

function segments(
  length: number,
  gaps: readonly { x: number; half: number }[],
): [number, number][] {
  const sorted = [...gaps].sort((a, b) => a.x - b.x);
  const out: [number, number][] = [];
  let cursor = -length / 2;
  for (const gap of sorted) {
    if (gap.x - gap.half > cursor) out.push([cursor, gap.x - gap.half]);
    cursor = Math.max(cursor, gap.x + gap.half);
  }
  if (cursor < length / 2) out.push([cursor, length / 2]);
  return out;
}

function bench(x: number, base: number, z: number, rotY: number, back: boolean): Part[] {
  const parts: Part[] = [
    standing('stonePale', -0.75, 0, 0, 0.14, 0.42, 0.46),
    standing('stonePale', 0.75, 0, 0, 0.14, 0.42, 0.46),
    standing('timber', 0, 0.42, 0, 1.9, 0.07, 0.5),
  ];
  if (back) parts.push(standing('timber', 0, 0.62, -0.23, 1.9, 0.34, 0.05, { tiltX: -0.12 }));
  return place(parts, x, base, z, rotY);
}

function bin(x: number, base: number, z: number): Part[] {
  return [
    drum('metalDark', x, base, z, 0.46, 0.86),
    drum('steel', x, base + 0.86, z, 0.5, 0.05),
    drum('metalDark', x, base + 0.91, z, 0.3, 0.02),
  ];
}

function bollard(x: number, base: number, z: number): Part[] {
  return [drum('steel', x, base, z, 0.16, 0.92), drum('metalDark', x, base + 0.72, z, 0.17, 0.06)];
}

function hoop(x: number, base: number, z: number): Part[] {
  return [
    drum('steel', x - 0.38, base, z, 0.05, 0.8),
    drum('steel', x + 0.38, base, z, 0.05, 0.8),
    box('steel', x, base + 0.8, z, 0.81, 0.05, 0.05),
  ];
}

function lampParts(
  kind: StreetSectionDef['furniture']['lamp'],
  x: number,
  base: number,
  z: number,
  towardRoad: number,
  floor: number,
  lights: LightSlot[],
): Part[] {
  switch (kind) {
    case 'column-tall': {
      lights.push(lightSlot('lamp-head', x, base + 8.7, z + towardRoad * 1.6, floor));
      return [
        drum('metalDark', x, base, z, 0.3, 0.9),
        drum('metalDark', x, base, z, 0.16, 8.8),
        box('metalDark', x, base + 8.8, z + towardRoad * 0.9, 0.1, 0.1, 1.9),
        box('metalDark', x, base + 8.74, z + towardRoad * 1.6, 0.34, 0.1, 0.7),
      ];
    }
    case 'column-warm': {
      lights.push(lightSlot('lamp-head', x, base + 5.1, z, base));
      return [
        drum('metalDark', x, base, z, 0.26, 0.7),
        drum('metalDark', x, base, z, 0.12, 5.1),
        drum('metalDark', x, base + 5.4, z, 0.6, 0.06),
        drum('glowLamp', x, base + 5.12, z, 0.34, 0.28),
      ];
    }
    case 'lantern-post': {
      lights.push(lightSlot('lamp-head', x, base + 3.5, z, base));
      return [
        drum('metalDark', x, base, z, 0.3, 0.5),
        drum('metalDark', x, base, z, 0.11, 3.5),
        box('metalDark', x, base + 3.98, z, 0.42, 0.06, 0.42),
        box('glowLamp', x, base + 3.72, z, 0.28, 0.46, 0.28),
        box('metalDark', x, base + 3.47, z, 0.34, 0.05, 0.34),
      ];
    }
    case 'bollard-light': {
      lights.push(lightSlot('step-light', x, base + 0.78, z, base));
      return [
        drum('metalDark', x, base, z, 0.16, 0.7),
        drum('glowWarm', x, base + 0.7, z, 0.15, 0.12),
        drum('metalDark', x, base + 0.82, z, 0.18, 0.05),
      ];
    }
    case 'none':
      return [];
  }
}

function treeParts(
  kind: StreetSectionDef['furniture']['tree'],
  x: number,
  base: number,
  z: number,
): Part[] {
  switch (kind) {
    case 'street-young':
      return youngTree(x, base, z);
    case 'plane-mature':
      return matureTree(x, base, z);
    case 'palm':
      return palmTree(x, base, z, 7 + steady(x, z));
    case 'pine':
      return pineTree(x, base, z);
    case 'hedgerow':
    case 'none':
      return [];
  }
}

/** A tree in a raised stone planter with a timber seat edge: the pedestrian street's tree. */
function raisedPlanterTree(x: number, base: number, z: number): Part[] {
  return [
    standing('stonePale', x, base, z, 2.4, 0.46, 2.4),
    standing('timber', x, base + 0.46, z, 2.5, 0.05, 2.5),
    standing('soil', x, base + 0.5, z, 1.7, 0.04, 1.7),
    mass('hedge', x - 0.5, base + 0.72, z + 0.45, 0.6, 0.4, 0.6),
    mass('bloom', x + 0.5, base + 0.7, z - 0.4, 0.5, 0.34, 0.5),
    mass('leafDark', x + 0.45, base + 0.7, z + 0.5, 0.55, 0.36, 0.55),
    ...youngTree(x, base + 0.5, z).filter((part) => part.tag !== 'tree-pit'),
  ];
}

export function buildSection(
  section: StreetSectionDef,
  length: number,
  options: SectionOptions = {},
): SectionBuild {
  const layout = layoutSection(section);
  const parts: Part[] = [];
  const lights: LightSlot[] = [];
  const crossings = section.crossings ? (options.crossingsAt ?? [0]) : [];
  const driveways = options.driveways ?? [];
  const furniture = section.furniture;

  const levelOf = (strip: PlacedStrip): number => (strip.raised ? KERB : 0);

  /* The strips themselves. A raised strip beside the road is notched at each crossing. */
  layout.strips.forEach((strip, index) => {
    const top = levelOf(strip);
    const before = layout.strips[index - 1];
    const after = layout.strips[index + 1];
    const roadBefore = strip.raised && before !== undefined && !before.raised;
    const roadAfter = strip.raised && after !== undefined && !after.raised;
    const band = Math.min(1.1, strip.width / 2);
    const sideOf = strip.centre < 0 ? -1 : 1;
    const drives = driveways.filter((drive) => drive.side === sideOf);
    let from = strip.from;
    let to = strip.to;
    for (const [isEdge, edgeAt, sign] of [
      [roadBefore, strip.from, 1],
      [roadAfter, strip.to, -1],
    ] as const) {
      if (!isEdge) continue;
      const z = edgeAt + (sign * band) / 2;
      const gaps = crossings.map((x) => ({ x, half: CROSSING_HALF }));
      for (const [a, b] of segments(length, gaps)) {
        parts.push(box(strip.surface, (a + b) / 2, top - FOOT / 2, z, b - a, FOOT, band));
      }
      for (const x of crossings) {
        /* The dropped kerb: tactile paving ramping from the footway down to the road. */
        const drop = KERB - 0.02;
        parts.push(
          box('tactile', x, top - drop / 2 - 0.01, z, CROSSING_HALF * 2, 0.04, band + 0.02, {
            tiltX: -sign * Math.atan(drop / band),
            tag: 'tactile',
          }),
          box('concrete', x, -FOOT / 2 - 0.02, z, CROSSING_HALF * 2, FOOT, band),
        );
      }
      if (sign === 1) from += band;
      else to -= band;
    }
    if (to - from > 0.01) {
      /* A verge is broken by each driveway, which is paved through it. */
      const cut = strip.kind === 'verge' ? drives.map((d) => ({ x: d.x, half: d.width / 2 })) : [];
      for (const [a, b] of segments(length, cut)) {
        parts.push(
          box(strip.surface, (a + b) / 2, top - FOOT / 2, (from + to) / 2, b - a, FOOT, to - from, {
            tag: `strip:${strip.kind}`,
          }),
        );
      }
      for (const gap of cut) {
        parts.push(
          box('concrete', gap.x, top - FOOT / 2, (from + to) / 2, gap.half * 2, FOOT, to - from),
        );
      }
    }
  });

  /* Kerbs: an edge stone standing proud of the road, a gutter beside it, drains on a rhythm. */
  for (const kerb of layout.kerbs) {
    const stoneZ = kerb.at + (kerb.raisedSide * STONE) / 2;
    const gutterZ = kerb.at - kerb.raisedSide * 0.16;
    const sideOf = kerb.at < 0 ? -1 : 1;
    const outer = Math.abs(kerb.at) > layout.width / 4;
    const gaps = [
      ...crossings.map((x) => ({ x, half: CROSSING_HALF })),
      ...(outer
        ? driveways.filter((d) => d.side === sideOf).map((d) => ({ x: d.x, half: d.width / 2 }))
        : []),
    ];
    for (const [a, b] of segments(length, gaps)) {
      parts.push(
        box('kerbStone', (a + b) / 2, (KERB + 0.01) / 2 - 0.1, stoneZ, b - a, KERB + 0.21, STONE, {
          tag: 'kerb',
        }),
      );
    }
    for (const gap of gaps) {
      parts.push(
        box('kerbStone', gap.x, -0.09, stoneZ, gap.half * 2, 0.22, STONE, { tag: 'dropped-kerb' }),
      );
    }
    parts.push(
      box('concrete', 0, 0.004, gutterZ, length, 0.008, 0.3, { tint: '#8f8d86', tag: 'gutter' }),
    );
    for (const x of rhythm(length, SECTION_KERB.drainEvery, 0.3)) {
      if (gaps.some((gap) => Math.abs(gap.x - x) < gap.half + 0.4)) continue;
      parts.push(box('ironDark', x, 0.012, gutterZ, 0.6, 0.012, 0.3, { tag: 'drain' }));
    }
  }

  /* Paint, worn: lane lines, edge lines, parking bays, stop lines and zebras. */
  const worn = (x: number, z: number): string => (steady(x, z) > 0.8 ? '#bdbbb3' : '#e2e0d8');
  for (const strip of layout.strips) {
    if (strip.kind === 'carriageway') {
      const lanes = strip.width >= 6.5 ? 2 : 1;
      const style = section.centreLine;
      if (lanes === 2 && style !== 'none') {
        const period = SECTION_KERB.dash + SECTION_KERB.dashGap;
        for (const x of rhythm(length, period)) {
          if (crossings.some((c) => Math.abs(c - x) < 5.5)) continue;
          parts.push(
            box('paintWhite', x, 0.006, strip.centre, SECTION_KERB.dash, 0.012, 0.13, {
              tint: worn(x, strip.centre),
              tag: 'lane-line',
            }),
          );
        }
      }
      for (const edge of [strip.from + 0.5, strip.to - 0.5]) {
        if (!section.crossings) continue;
        for (const [a, b] of segments(
          length,
          crossings.map((x) => ({ x, half: 4.5 })),
        )) {
          parts.push(
            box('paintWhite', (a + b) / 2, 0.006, edge, b - a, 0.012, 0.1, { tint: '#cfcdc5' }),
          );
        }
      }
      for (const x of crossings) {
        const stripe = SECTION_KERB.zebraStripe;
        const period = stripe + SECTION_KERB.zebraGap;
        const count = Math.floor((strip.width - 0.6) / period);
        for (let i = 0; i < count; i += 1) {
          const z = strip.from + 0.3 + stripe / 2 + i * period;
          parts.push(
            box('paintWhite', x, 0.007, z, CROSSING_HALF * 2 - 0.2, 0.014, stripe, {
              tint: worn(x + i, z),
              tag: 'zebra',
            }),
          );
        }
        for (const side of [-1, 1]) {
          parts.push(
            box(
              'paintWhite',
              x + side * (CROSSING_HALF + 1.4),
              0.007,
              strip.centre,
              0.3,
              0.014,
              strip.width - 0.8,
              { tag: 'stop-line' },
            ),
          );
        }
      }
      for (const x of rhythm(length, 46, 0.2)) {
        if (crossings.some((c) => Math.abs(c - x) < 6)) continue;
        parts.push(
          drum('ironDark', x, 0.002, strip.centre + strip.width * 0.2, 0.72, 0.014, {
            tag: 'manhole',
          }),
        );
      }
      /* Patches: the road has been dug up and mended. */
      for (const x of rhythm(length, 31, 0.7)) {
        parts.push(
          box(
            'asphaltDark',
            x,
            0.003,
            strip.centre - strip.width * 0.18,
            2.6 + steady(x, 1),
            0.006,
            1.4,
            { tint: '#3d3f43', tag: 'patch' },
          ),
        );
      }
    }
    if (strip.kind === 'parking') {
      for (const x of rhythm(length, 5.6)) {
        parts.push(
          box('paintWhite', x - 2.8, 0.006, strip.centre, 0.1, 0.012, strip.width, {
            tint: '#cfcdc5',
            tag: 'bay-line',
          }),
        );
      }
    }
    if (strip.kind === 'cycle') {
      const top = levelOf(strip);
      const inner = Math.abs(strip.from) > Math.abs(strip.to) ? strip.from : strip.to;
      parts.push(box('paintWhite', 0, top + 0.004, inner, length, 0.008, 0.1, { tint: '#e2e0d8' }));
      for (const x of rhythm(length, 18, 0.4)) {
        /* A plain pictogram: a rider is two wheels and a bar. Numerals and words are never painted. */
        parts.push(
          drum('paintWhite', x - 0.45, top + 0.002, strip.centre, 0.5, 0.01),
          drum('paintWhite', x + 0.45, top + 0.002, strip.centre, 0.5, 0.01),
          box('paintWhite', x, top + 0.005, strip.centre, 0.9, 0.01, 0.08),
        );
      }
    }
  }

  /* Furniture, each kind in the strip it belongs to. */
  const footways = layout.strips.filter((strip) => strip.kind === 'pavement');
  const verges = layout.strips.filter((strip) => strip.kind === 'verge' || strip.kind === 'median');
  const treeStrips = verges.length > 0 ? verges : footways;
  const clearOfDrive = (x: number, strip: PlacedStrip, margin: number): boolean =>
    !driveways.some(
      (d) => d.side === (strip.centre < 0 ? -1 : 1) && Math.abs(d.x - x) < d.width / 2 + margin,
    ) && !crossings.some((c) => Math.abs(c - x) < CROSSING_HALF + margin);

  treeStrips.forEach((strip, index) => {
    const isMedian = strip.kind === 'median';
    for (const x of rhythm(length, furniture.treeEvery, index % 2 === 0 ? 0.5 : 0.95)) {
      if (!isMedian && !clearOfDrive(x, strip, 1.6)) continue;
      const base = levelOf(strip);
      /* On a footway the tree stands a metre in from the kerb, clear of the walking line. */
      const roadSide = Math.abs(strip.from) < Math.abs(strip.to) ? strip.from : strip.to;
      const z =
        strip.kind === 'pavement'
          ? roadSide + Math.sign(strip.centre - roadSide) * 1.1
          : strip.centre;
      if (!section.vehicles && strip.kind === 'pavement')
        parts.push(...raisedPlanterTree(x, base, z));
      else parts.push(...treeParts(furniture.tree, x, base, z));
      if (isMedian)
        parts.push(
          ...hedge(x + furniture.treeEvery / 2, base, z, furniture.treeEvery - 4, 0.6, 1.4),
        );
    }
  });

  const outer = [footways[0], footways[footways.length - 1]].filter(
    (strip): strip is PlacedStrip => strip !== undefined,
  );
  const lampStrips =
    outer.length > 0
      ? outer
      : [layout.strips[0], layout.strips[layout.strips.length - 1]].filter(
          (s): s is PlacedStrip => s !== undefined,
        );
  lampStrips.forEach((strip, index) => {
    const base = levelOf(strip);
    const toward = strip.centre < 0 ? 1 : -1;
    const roadSide = toward === 1 ? strip.to : strip.from;
    const z = roadSide - toward * 0.55;
    for (const x of rhythm(length, furniture.lampEvery, index === 0 ? 0.25 : 0.75)) {
      if (!clearOfDrive(x, strip, 0.8)) continue;
      parts.push(...lampParts(furniture.lamp, x, base, z, toward, 0, lights));
    }
    for (const x of spread(length, furniture.benchesPer100, index === 0 ? 0.35 : 0.65)) {
      if (!clearOfDrive(x, strip, 1.4)) continue;
      const back = toward === 1 ? strip.from + 0.7 : strip.to - 0.7;
      parts.push(
        ...bench(
          x,
          base,
          section.vehicles ? back : strip.centre,
          toward === 1 ? 0 : Math.PI,
          section.vehicles,
        ),
      );
    }
    for (const x of spread(length, furniture.binsPer100, index === 0 ? 0.6 : 0.15)) {
      if (!clearOfDrive(x, strip, 0.8)) continue;
      parts.push(...bin(x, base, z - toward * 0.2));
    }
    for (const x of spread(length, furniture.hoopsPer100, index === 0 ? 0.85 : 0.4)) {
      if (!clearOfDrive(x, strip, 0.8)) continue;
      parts.push(...hoop(x, base, z - toward * 0.1));
    }
  });

  if (furniture.bollardEvery > 0) {
    for (const end of [-1, 1]) {
      for (const z of rhythm(layout.width - 1, furniture.bollardEvery)) {
        parts.push(...bollard(end * (length / 2 - 0.8), KERB, z));
      }
    }
  }

  /* A lane with no kerb has a hedgerow and a post-and-rail fence instead of one. */
  if (layout.kerbs.length === 0 && section.vehicles) {
    for (const side of [-1, 1]) {
      const z = side * (layout.width / 2 - 0.9);
      parts.push(...hedge(0, 0, z, length, 1.3, 1.1));
      for (const x of rhythm(length, 2.4))
        parts.push(standing('timberDark', x, 0, z - side * 0.9, 0.12, 1.05, 0.12));
      for (const y of [0.5, 0.9])
        parts.push(box('timberDark', 0, y, z - side * 0.9, length, 0.09, 0.05));
    }
  }

  return { parts, lights, width: layout.width };
}

/** The arrival loop at the end of an estate road: a turning circle round a planted island. */
export function buildArrivalLoop(x: number, z: number, lights: LightSlot[]): Part[] {
  const parts: Part[] = [
    drum('asphaltDark', x, -FOOT, z, 26, FOOT, { tag: 'arrival-loop' }),
    drum('setts', x, -FOOT + 0.004, z, 27.2, FOOT),
    drum('kerbStone', x, -0.1, z, 9.6, KERB + 0.22, { tag: 'loop-island' }),
    drum('lawn', x, 0, z, 9, KERB + 0.14),
    drum('mulch', x, 0.02, z, 5, KERB + 0.14),
    ...palmTree(x, KERB + 0.1, z, 8.6),
    ...palmTree(x + 1.9, KERB + 0.1, z + 1.1, 6.6),
    ...palmTree(x - 1.6, KERB + 0.1, z + 1.5, 7.2),
  ];
  for (let i = 0; i < 8; i += 1) {
    const angle = (i / 8) * Math.PI * 2;
    parts.push(
      mass(
        i % 2 === 0 ? 'leafBroad' : 'bloom',
        x + Math.cos(angle) * 3.3,
        KERB + 0.42,
        z + Math.sin(angle) * 3.3,
        1,
        0.6,
        1,
      ),
    );
  }
  for (let i = 0; i < 3; i += 1) {
    const angle = (i / 3) * Math.PI * 2 + 0.4;
    lights.push(
      lightSlot(
        'tree-uplight',
        x + Math.cos(angle) * 1.2,
        KERB + 0.34,
        z + Math.sin(angle) * 1.2,
        KERB + 0.28,
      ),
    );
  }
  return parts;
}
