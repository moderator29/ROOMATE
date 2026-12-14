/**
 * The road harness's test streets: a signalled crossroads of the main road
 * and a shopping street, a curved residential street, and a mid-block
 * zebra. Each is the kit's own data shape, so what the harness shoots is
 * exactly what a district would hand the kit.
 *
 * `context` lists the harness's stand-in surroundings (massing boxes,
 * lawns and hedges) so a shot ends in a street rather than in fog. They are
 * a harness prop, not the city: Lane 10 builds the buildings and Lane 2 the
 * gardens.
 */

import { carriagewayWidth, KERB, ROAD_CLASSES, type RoadNetwork } from '@roomate/content';

export type RoadView = 'junction' | 'crossing' | 'residential' | 'estate';

export interface Massing {
  readonly x: number;
  readonly z: number;
  readonly w: number;
  readonly d: number;
  readonly h: number;
  /** Façade style of the stand-in. */
  readonly style: 'stone' | 'glass' | 'brick' | 'duplex';
}

export interface Lawn {
  readonly x: number;
  readonly z: number;
  readonly w: number;
  readonly d: number;
  /** A clipped hedge along the lawn's road side, as the reference street has. */
  readonly hedge: 'x-' | 'x+' | 'z-' | 'z+' | null;
}

export interface HarnessScene {
  readonly network: RoadNetwork;
  readonly camera: {
    readonly at: readonly [number, number, number];
    readonly look: readonly [number, number, number];
  };
  readonly massing: readonly Massing[];
  readonly lawns: readonly Lawn[];
}

/** Half the carriageway, the kerb and the footway: where a building line starts. */
const frontage = (id: keyof typeof ROAD_CLASSES): number =>
  carriagewayWidth(id) / 2 + KERB.width + ROAD_CLASSES[id].verge + ROAD_CLASSES[id].pavement;

function block(
  x0: number,
  x1: number,
  z0: number,
  z1: number,
  seed: number,
  styles: readonly Massing['style'][],
): Massing[] {
  /* Lots of 9 to 18 m along whichever side is longer, heights 4 to 12 storeys. */
  const out: Massing[] = [];
  const alongX = Math.abs(x1 - x0) >= Math.abs(z1 - z0);
  const from = alongX ? Math.min(x0, x1) : Math.min(z0, z1);
  const to = alongX ? Math.max(x0, x1) : Math.max(z0, z1);
  const depth = alongX ? Math.abs(z1 - z0) : Math.abs(x1 - x0);
  let at = from;
  let k = seed;
  while (at < to - 4) {
    k = (k * 9301 + 49297) % 233280;
    const w = Math.min(to - at, 9 + (k % 10));
    const storeys = 4 + (k % 9);
    const style = styles[k % styles.length] ?? 'stone';
    const c = at + w / 2;
    out.push(
      alongX
        ? { x: c, z: (z0 + z1) / 2, w: w - 0.2, d: depth, h: storeys * 3.5 + 1.0, style }
        : { x: (x0 + x1) / 2, z: c, w: depth, d: w - 0.2, h: storeys * 3.5 + 1.0, style },
    );
    at += w;
  }
  return out;
}

function junctionScene(): HarnessScene {
  const mz = frontage('main');
  const cx = frontage('commercial');
  const deep = 22;
  const styles: Massing['style'][] = ['stone', 'brick', 'glass', 'stone'];
  return {
    network: {
      id: 'harness-junction',
      seed: 'harness-junction',
      nodes: [
        { id: 'jn-centre', x: 0, z: 0, control: 'signals', box: true },
        { id: 'jn-west', x: -170, z: 0, control: 'end' },
        { id: 'jn-east', x: 170, z: 0, control: 'end' },
        { id: 'jn-north', x: 0, z: -150, control: 'end' },
        { id: 'jn-south', x: 0, z: 150, control: 'end' },
      ],
      segments: [
        { id: 'ring-w', classId: 'main', from: 'jn-centre', to: 'jn-west', via: [], crossings: [] },
        { id: 'ring-e', classId: 'main', from: 'jn-centre', to: 'jn-east', via: [], crossings: [] },
        {
          id: 'row-n',
          classId: 'commercial',
          from: 'jn-centre',
          to: 'jn-north',
          via: [],
          crossings: [{ along: 70, kind: 'zebra' }],
          zones: [{ from: 30, to: 46, side: 'right', kind: 'loading' }],
        },
        {
          id: 'row-s',
          classId: 'commercial',
          from: 'jn-centre',
          to: 'jn-south',
          via: [],
          crossings: [],
        },
      ],
    },
    camera: { at: [-8.5, 2.4, 24], look: [6, 1.2, -6] },
    massing: [
      ...block(-170, -cx, -mz - deep, -mz, 3, styles),
      ...block(cx, 170, -mz - deep, -mz, 7, styles),
      ...block(-170, -cx, mz, mz + deep, 11, styles),
      ...block(cx, 170, mz, mz + deep, 17, styles),
      ...block(-cx - deep, -cx, -150, -mz - deep, 23, styles),
      ...block(cx, cx + deep, -150, -mz - deep, 29, styles),
      ...block(-cx - deep, -cx, mz + deep, 150, 31, styles),
      ...block(cx, cx + deep, mz + deep, 150, 37, styles),
    ],
    lawns: [],
  };
}

function residentialScene(): HarnessScene {
  return {
    network: {
      id: 'harness-residential',
      seed: 'harness-residential',
      nodes: [
        { id: 'res-south', x: 0, z: 90, control: 'end' },
        { id: 'res-north', x: 30, z: -150, control: 'end' },
      ],
      segments: [
        {
          id: 'larkhill-close',
          classId: 'residential',
          from: 'res-south',
          to: 'res-north',
          via: [
            { x: 0, z: 40 },
            { x: 6, z: 0 },
            { x: 22, z: -45 },
            { x: 30, z: -95 },
          ],
          crossings: [],
        },
      ],
    },
    camera: { at: [-1.2, 1.7, 44], look: [8, 1.6, 0] },
    massing: [],
    lawns: [],
  };
}

function crossingScene(): HarnessScene {
  const cx = frontage('commercial');
  const styles: Massing['style'][] = ['brick', 'stone', 'brick', 'glass'];
  return {
    network: {
      id: 'harness-crossing',
      seed: 'harness-crossing',
      nodes: [
        { id: 'cr-south', x: 0, z: 140, control: 'end' },
        { id: 'cr-north', x: 0, z: -140, control: 'end' },
      ],
      segments: [
        {
          id: 'row',
          classId: 'commercial',
          from: 'cr-south',
          to: 'cr-north',
          via: [],
          crossings: [{ along: 130, kind: 'zebra' }],
        },
      ],
    },
    camera: { at: [-3.2, 1.75, 2], look: [0.5, 1.2, -14] },
    massing: [
      ...block(-cx - 20, -cx, -140, 140, 5, styles),
      ...block(cx, cx + 20, -140, 140, 13, styles),
    ],
    lawns: [],
  };
}

/**
 * A gated estate road (the residential showcase): in through a barrier and
 * a guardhouse, a gentle curve of driveways either side, and a turning head
 * at the end.
 */
function estateScene(): HarnessScene {
  const driveways = [
    { along: 34, side: 'left' as const, width: 3.6 },
    { along: 40, side: 'right' as const, width: 4.2 },
    { along: 58, side: 'left' as const, width: 3.6 },
    { along: 66, side: 'right' as const, width: 4.2 },
    { along: 84, side: 'left' as const, width: 5.4 },
    { along: 92, side: 'right' as const, width: 3.6 },
    { along: 110, side: 'left' as const, width: 3.6 },
    { along: 118, side: 'right' as const, width: 4.2 },
  ];
  return {
    network: {
      id: 'harness-estate',
      seed: 'harness-estate',
      nodes: [
        { id: 'es-entry', x: 0, z: 70, control: 'end' },
        { id: 'es-head', x: 36, z: -82, control: 'end', head: 10 },
      ],
      segments: [
        {
          id: 'crest-drive',
          classId: 'gated',
          from: 'es-entry',
          to: 'es-head',
          via: [
            { x: 0, z: 40 },
            { x: 8, z: 0 },
            { x: 24, z: -36 },
            /* A turning head needs its last stretch straight (ROADS.md §2.3). */
            { x: 30, z: -50 },
            { x: 33, z: -66 },
          ],
          crossings: [],
          driveways,
          gate: { along: 14, side: 'right' },
        },
      ],
    },
    camera: { at: [-1.5, 2.2, 58], look: [6, 1.2, 24] },
    massing: [],
    lawns: [],
  };
}

export function harnessScene(view: RoadView): HarnessScene {
  if (view === 'residential') return residentialScene();
  if (view === 'crossing') return crossingScene();
  if (view === 'estate') return estateScene();
  return junctionScene();
}
