/**
 * Where the airfield's paving and paint go, as plain data, read off the same
 * plan the aircraft move on (`content/flight/airfield.ts`): the taxiways the
 * sim's paths follow, a lead-in line from the taxilane to every stand's stop
 * bar, and the runway's markings to the standard pattern (threshold bars,
 * the designators, touchdown-zone bars, aiming points and a dashed centre
 * line). Turned into meshes by `AirfieldGround.tsx`.
 */

import { AIRFIELD, AIRFRAMES, STANDS } from '@roomate/content';
import { roundCorners, type Point } from '@roomate/sim';

const R = AIRFIELD.runway;

export interface Ribbon {
  readonly points: readonly Point[];
  readonly width: number;
}

/** A rectangle on the ground: centre, size across x and along z. */
export interface Patch {
  readonly x: number;
  readonly z: number;
  readonly width: number;
  readonly depth: number;
}

/** The east end of the taxilane and taxiways: past the last stand. */
const FAR_EAST = Math.max(...STANDS.map((s) => s.x)) + 60;

const round = (points: readonly Point[]): Point[] => roundCorners(points, AIRFIELD.cornerRadius);

/** The routes the aircraft follow, centre lines only. */
export function taxiRoutes(): Point[][] {
  return [
    /* The apron taxilane behind every tail. */
    [
      { x: AIRFIELD.laneExitX, z: AIRFIELD.laneZ },
      { x: FAR_EAST, z: AIRFIELD.laneZ },
    ],
    /* The inner taxiway, arrivals east-bound, with the rapid exit off the runway. */
    round([
      { x: R.exitX, z: R.z },
      { x: R.exitX + 90, z: R.z + 60 },
      { x: R.exitX + 140, z: AIRFIELD.innerZ },
      { x: FAR_EAST, z: AIRFIELD.innerZ },
    ]),
    /* Out from the taxilane, along the outer taxiway, onto the runway. */
    round([
      { x: AIRFIELD.laneExitX + AIRFIELD.cornerRadius * 2, z: AIRFIELD.laneZ },
      { x: AIRFIELD.laneExitX, z: AIRFIELD.laneZ },
      { x: AIRFIELD.laneExitX, z: AIRFIELD.outerZ },
      { x: R.lineUpX - 40, z: AIRFIELD.outerZ },
      { x: R.lineUpX - 40, z: R.z },
      { x: R.lineUpX + 20, z: R.z },
    ]),
  ];
}

/** Each stand's lead-in: from the inner taxiway, across the taxilane, to the stop bar. */
export function leadIns(): Point[][] {
  return STANDS.map((stand) => [
    { x: stand.x, z: AIRFIELD.innerZ },
    { x: stand.x, z: stand.noseZ - 1 },
  ]);
}

/** The stop bar across each stand's line, where the nose wheel stops. */
export function stopBars(): Patch[] {
  return STANDS.map((stand) => {
    const frame = AIRFRAMES[stand.airframe];
    /* The nose wheel stands a little back from the nose. */
    const wheel = stand.noseZ - frame.length * 0.12;
    return { x: stand.x, z: wheel, width: 4, depth: 0.35 };
  });
}

/** The asphalt taxiways: wider than the line they carry, with shoulders. */
export function taxiwayPaving(): Ribbon[] {
  return [
    { points: taxiRoutes()[1] ?? [], width: 23 },
    { points: taxiRoutes()[2] ?? [], width: 23 },
    {
      points: [
        { x: AIRFIELD.laneExitX, z: AIRFIELD.laneZ },
        { x: AIRFIELD.laneExitX, z: AIRFIELD.innerZ },
      ],
      width: 23,
    },
  ];
}

/** The runway's white paint, as rectangles. */
export function runwayPaint(): Patch[] {
  const out: Patch[] = [];
  const half = R.width / 2;
  /* Edge lines. */
  const length = R.toX - R.fromX;
  for (const side of [-1, 1]) {
    out.push({ x: (R.fromX + R.toX) / 2, z: R.z + side * (half - 0.5), width: length, depth: 0.9 });
  }
  /* Threshold bars at both ends: eight a side of the centre line. */
  for (const [end, dir] of [
    [R.fromX, 1],
    [R.toX, -1],
  ] as const) {
    for (let k = 0; k < 8; k += 1) {
      const offset = 3 + k * 2.4;
      for (const side of [-1, 1]) {
        out.push({ x: end + dir * 31, z: R.z + side * offset, width: 30, depth: 1.8 });
      }
    }
    /* Aiming point: two broad blocks 400 m in. */
    for (const side of [-1, 1]) {
      out.push({ x: end + dir * 430, z: R.z + side * 9, width: 50, depth: 6 });
    }
    /* Touchdown-zone bars in pairs, then singles. */
    for (const [at, count] of [
      [150, 3],
      [300, 2],
      [600, 2],
      [750, 1],
      [900, 1],
    ] as const) {
      for (let k = 0; k < count; k += 1) {
        for (const side of [-1, 1]) {
          out.push({
            x: end + dir * (at + 11),
            z: R.z + side * (5 + k * 3),
            width: 22,
            depth: 1.8,
          });
        }
      }
    }
  }
  /* The centre line: 30 m dashes, 20 m gaps, between the designators. */
  for (let x = R.fromX + 140; x < R.toX - 140; x += 50) {
    out.push({ x: x + 15, z: R.z, width: 30, depth: 0.9 });
  }
  return out;
}

/** Where the runway's two designators are painted, and which way each reads. */
export function runwayDesignators(): {
  readonly text: string;
  readonly x: number;
  readonly z: number;
  readonly turn: number;
}[] {
  return [
    { text: '09', x: R.fromX + 90, z: R.z, turn: -Math.PI / 2 },
    { text: '27', x: R.toX - 90, z: R.z, turn: Math.PI / 2 },
  ];
}

/** Lights along the runway edges and the taxiway edges. */
export function fieldLights(): {
  readonly runway: Point[];
  readonly ends: Point[];
  readonly taxi: Point[];
} {
  const runway: Point[] = [];
  const ends: Point[] = [];
  const taxi: Point[] = [];
  const half = R.width / 2 + 1.5;
  for (let x = R.fromX; x <= R.toX; x += 60) {
    runway.push({ x, z: R.z - half }, { x, z: R.z + half });
  }
  for (let z = R.z - half; z <= R.z + half; z += 3) {
    ends.push({ x: R.fromX - 1, z }, { x: R.toX + 1, z });
  }
  for (const ribbon of taxiwayPaving()) {
    const pts = ribbon.points;
    for (let i = 1; i < pts.length; i += 1) {
      const a = pts[i - 1];
      const b = pts[i];
      if (a === undefined || b === undefined) continue;
      const len = Math.hypot(b.x - a.x, b.z - a.z);
      const nx = -(b.z - a.z) / (len || 1);
      const nz = (b.x - a.x) / (len || 1);
      for (let d = 0; d < len; d += 30) {
        const t = d / (len || 1);
        const x = a.x + (b.x - a.x) * t;
        const z = a.z + (b.z - a.z) * t;
        taxi.push({ x: x + nx * 12.5, z: z + nz * 12.5 }, { x: x - nx * 12.5, z: z - nz * 12.5 });
      }
    }
  }
  return { runway, ends, taxi };
}
