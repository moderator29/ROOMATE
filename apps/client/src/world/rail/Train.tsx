/**
 * A four-car metro train, driven by the platform show: it runs in along the
 * platform, stops with its cab at the marker, slides its doors open, stands
 * while people get off and on, closes its doors exactly at the departure
 * minute and pulls away into the tunnel. Its interior (seats, poles, lit
 * ceiling, the line diagram) shows through the windows and is where the
 * `interior` view stands.
 *
 * White body, a stripe in the line's colour, a black window band, a glazed
 * cab: our own livery, never a real operator's.
 */

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import {
  ExtrudeGeometry,
  Matrix4,
  Quaternion,
  Shape,
  Vector3,
  type Group,
  type InstancedMesh,
} from 'three';
import {
  RIVERSIDE_CENTRAL,
  nextStopFrom,
  tailwayLine,
  trainSigns,
  type GraphicsTier,
} from '@roomate/content';
import { SignKit } from '../wayfinding/SignKit.tsx';
import { tailwayPlatformShow, type TailwayDirection } from '@roomate/sim';
import { Many, UNIT_BOX, type Piece } from './parts.tsx';
import { CarriageKit } from './carriage/CarriageKit.tsx';
import { RAIL_TOP, STOP_X } from './Platforms.tsx';
import type { StationMaterials } from './stationMaterials.ts';

const T = RIVERSIDE_CENTRAL.train;
/** Car floor, level with the platform. */
export const FLOOR = 0.02;
const ROOF = RAIL_TOP + T.carHeight;
const SKIRT = RAIL_TOP + 0.55;
const DOOR_X = [-6.2, 0, 6.2] as const;

/** Where the side wall turns into the curved roof. */
/* A shallow crown, so there is standing room and a cove under it inside. */
const EAVES = ROOF - 0.3;
const WINDOW_SILL = FLOOR + 0.95;
const WINDOW_HEAD = FLOOR + T.doorHeight;

/** The curved roof: the car's cross-section above the eaves, extruded along its length. */
function roofGeometry(): ExtrudeGeometry {
  const w = T.carWidth / 2;
  const s = new Shape();
  s.moveTo(w, EAVES);
  s.quadraticCurveTo(w, ROOF, w - 0.6, ROOF);
  s.lineTo(-w + 0.6, ROOF);
  s.quadraticCurveTo(-w, ROOF, -w, EAVES);
  s.lineTo(w, EAVES);
  const geometry = new ExtrudeGeometry(s, {
    depth: T.carLength,
    bevelEnabled: false,
    curveSegments: 6,
  });
  /* Shape x is across the car, extrusion along the car: turn it to run along world x. */
  geometry.rotateY(Math.PI / 2);
  geometry.translate(-T.carLength / 2, 0, 0);
  return geometry;
}

/** The runs of a car's side between its doorways, end to end along x. */
function doorSpans(): [number, number][] {
  const len = T.carLength;
  const doorEdges = DOOR_X.flatMap((x) => [x - T.doorWidth / 2, x + T.doorWidth / 2]);
  const spans: [number, number][] = [];
  let from = -len / 2;
  for (let i = 0; i < doorEdges.length; i += 2) {
    spans.push([from, doorEdges[i] ?? from]);
    from = doorEdges[i + 1] ?? from;
  }
  spans.push([from, len / 2]);
  return spans;
}

/** Everything on one car that does not move, in the car's own frame (x along it). */
function carParts(colourBand: boolean): {
  shell: Piece[];
  windows: Piece[];
  stripe: Piece[];
  floor: Piece[];
  frames: Piece[];
} {
  const w = T.carWidth / 2;
  const out = {
    shell: [] as Piece[],
    windows: [] as Piece[],
    stripe: [] as Piece[],
    floor: [] as Piece[],
    frames: [] as Piece[],
  };
  const gaps: [number, number][] = [
    [-T.carLength / 2 + 0.8, DOOR_X[0] - T.doorWidth / 2 - 0.2],
    [DOOR_X[0] + T.doorWidth / 2 + 0.2, DOOR_X[1] - T.doorWidth / 2 - 0.2],
    [DOOR_X[1] + T.doorWidth / 2 + 0.2, DOOR_X[2] - T.doorWidth / 2 - 0.2],
    [DOOR_X[2] + T.doorWidth / 2 + 0.2, T.carLength / 2 - 0.8],
  ];
  for (const side of [-1, 1]) {
    for (const [a, b] of gaps) {
      out.windows.push({
        at: [(a + b) / 2, FLOOR + 1.485, side * (w - 0.03)],
        size: [b - a, 1.07, 0.02],
      });
      out.frames.push({
        at: [(a + b) / 2, FLOOR + 0.92, side * (w + 0.02)],
        size: [b - a, 0.06, 0.02],
      });
    }
    if (colourBand) {
      /* Broken at every doorway: run across an open door it read as a bar. */
      for (const [a, b] of doorSpans()) {
        const from = Math.max(a, -T.carLength / 2 + 0.2);
        const to = Math.min(b, T.carLength / 2 - 0.2);
        out.stripe.push({
          at: [(from + to) / 2, FLOOR + 0.62, side * (w + 0.015)],
          size: [to - from, 0.16, 0.02],
        });
      }
      out.stripe.push({
        at: [0, ROOF - 0.42, side * (w - 0.04)],
        size: [T.carLength - 1, 0.08, 0.02],
      });
    }
  }
  /*
   * The body as real walls with real openings: a skirt under the floor, the
   * panels between the doors up to the sills, pillars between the window
   * bays, and the band from the window heads to the eaves. So the inside is
   * seen through the glass, and the glass is seen from the inside.
   */
  const len = T.carLength;
  const spans = doorSpans();
  for (const side of [-1, 1]) {
    const z = side * (w - 0.03);
    out.shell.push({ at: [0, (SKIRT + FLOOR) / 2, z], size: [len, FLOOR - SKIRT, 0.06] });
    out.shell.push({
      at: [0, (WINDOW_HEAD + EAVES) / 2, z],
      size: [len, EAVES - WINDOW_HEAD, 0.06],
    });
    for (const [a, b] of spans) {
      out.shell.push({
        at: [(a + b) / 2, (FLOOR + WINDOW_SILL) / 2, z],
        size: [b - a, WINDOW_SILL - FLOOR, 0.06],
      });
      out.shell.push({
        at: [a + 0.2, (WINDOW_SILL + WINDOW_HEAD) / 2, z],
        size: [0.4, WINDOW_HEAD - WINDOW_SILL, 0.06],
      });
      out.shell.push({
        at: [b - 0.2, (WINDOW_SILL + WINDOW_HEAD) / 2, z],
        size: [0.4, WINDOW_HEAD - WINDOW_SILL, 0.06],
      });
    }
  }
  out.shell.push({ at: [0, FLOOR - 0.06, 0], size: [len, 0.08, T.carWidth - 0.06] });
  for (const end of [-1, 1]) {
    out.shell.push({
      at: [(end * len) / 2, (SKIRT + EAVES) / 2, 0],
      size: [0.06, EAVES - SKIRT, T.carWidth],
    });
  }
  out.floor.push({ at: [0, FLOOR - 0.02, 0], size: [T.carLength - 0.2, 0.04, T.carWidth - 0.1] });
  return out;
}

/** Where every car of a train sits, front first, for a front position and heading. */
export function carCentres(front: number, heading: 1 | -1, cars: number): number[] {
  return Array.from(
    { length: cars },
    (_, i) => front - heading * (T.carLength / 2 + i * (T.carLength + T.gap)),
  );
}

interface TrainProps {
  readonly lineId: string;
  readonly direction: TailwayDirection;
  readonly trackZ: number;
  readonly heading: 1 | -1;
  /** Which side of the car faces the platform: -1 toward -z. */
  readonly platformSide: 1 | -1;
  readonly minuteRef: { readonly current: number };
  readonly materials: StationMaterials;
  /** Hold the train at the platform with its doors open (the interior view). */
  readonly parked?: boolean;
  /** The graphics tier for the carriage kit's detail; the device's own when not given. */
  readonly tier?: GraphicsTier | undefined;
  /**
   * Driven from outside instead of by the timetable (the ride,
   * `ride/TrainRide.tsx`): metres from the stop, doors 0 to 1, and how far
   * it has run, for the straps to swing by.
   */
  readonly drive?: { readonly current: TrainDrive } | undefined;
}

/** A train held by its caller: where it is, its doors, how far it has run. */
export interface TrainDrive {
  readonly offsetM: number;
  readonly doors: number;
  readonly travelM: number;
}

export function Train({
  lineId,
  direction,
  trackZ,
  heading,
  platformSide,
  minuteRef,
  materials: m,
  parked = false,
  tier,
  drive,
}: TrainProps): React.JSX.Element | null {
  const line = tailwayLine(lineId);
  const group = useRef<Group>(null);
  const leafMesh = useRef<InstancedMesh>(null);
  /* Where the train stands along its track, for the straps to swing by. */
  const travel = useRef(0);
  const roof = useMemo(roofGeometry, []);
  const cars = line?.cars ?? 4;
  const centres = useMemo(() => carCentres(0, heading, cars), [heading, cars]);
  /*
   * Every car's parts, cabs and closed doors included, in one set of
   * instanced meshes for the whole train: about a dozen draw calls a train.
   */
  const parts = useMemo(() => {
    const one = carParts(true);
    const shift = (list: Piece[]): Piece[] =>
      centres.flatMap((cx) =>
        list.map((p): Piece => ({ ...p, at: [p.at[0] + cx, p.at[1], p.at[2]] })),
      );
    const cabs = cabParts(centres, heading);
    const closed = centres.flatMap((cx) =>
      DOOR_X.map((dx): Piece => ({
        at: [cx + dx, FLOOR + T.doorHeight / 2, -platformSide * (T.carWidth / 2 + 0.02)],
        size: [T.doorWidth, T.doorHeight, 0.03],
      })),
    );
    const gangways = centres.slice(0, -1).map((cx): Piece => ({
      at: [cx - heading * (T.carLength / 2 + T.gap / 2), FLOOR + 1.1, 0],
      size: [T.gap + 0.1, 2.2, 1.6],
    }));
    /* The end door between cars, on both faces of the gangway: a pale leaf, a dark window, a handle. */
    const between = (y: number, z: number, proud: number, high: number, wide: number): Piece[] =>
      gangways.map((g): Piece => ({
        at: [g.at[0], FLOOR + y, z],
        size: [g.size[0] + proud, high, wide],
      }));
    const endDoors = between(1.04, 0, 0.05, 2.02, 1.3);
    const endDoorDark = [
      ...between(1.45, 0, 0.07, 0.86, 0.62),
      ...between(1.02, 0.48, 0.12, 0.3, 0.05),
    ];
    return {
      shell: [...shift(one.shell), ...cabs.shell, ...endDoors],
      windows: [...shift(one.windows), ...cabs.glass],
      frames: [...shift(one.frames), ...gangways, ...endDoorDark],
      stripe: [...shift(one.stripe), ...closed, ...cabs.stripe],
      floor: shift(one.floor),
      lamps: cabs.lamps,
      roofs: centres.map((cx): Piece => ({ at: [cx, 0, 0], size: [1, 1, 1] })),
    };
  }, [centres, heading, platformSide]);
  /* The sliding leaves: two per doorway on the platform side, one instanced mesh. */
  const leaves = useMemo(
    () =>
      centres.flatMap((cx) =>
        DOOR_X.flatMap((dx) =>
          [-1, 1].map((half) => ({ x: cx + dx + (half * T.doorWidth) / 4, half })),
        ),
      ),
    [centres],
  );
  /* The network's name and car numbers outside, next-stop boards over the doors inside. */
  const lettering = useMemo(
    () =>
      trainSigns(
        lineId,
        direction,
        centres,
        platformSide,
        nextStopFrom(lineId, direction, 'central'),
      ),
    [lineId, direction, centres, platformSide],
  );
  const leafMatrix = useMemo(() => new Matrix4(), []);
  const leafSize = useMemo(() => new Vector3(T.doorWidth / 2, T.doorHeight, 0.04), []);
  const leafAt = useMemo(() => new Vector3(), []);
  const noTurn = useMemo(() => new Quaternion(), []);
  const stripeMaterial = useMemo(() => {
    const own = m.paint.clone();
    own.color.set(line?.colour ?? '#5f8a4c');
    own.roughness = 0.4;
    return own;
  }, [m.paint, line?.colour]);

  useFrame(() => {
    const g = group.current;
    const doors = leafMesh.current;
    if (g === null || doors === null || line === undefined) return;
    const held = drive?.current;
    const show =
      held !== undefined
        ? { phase: 'board' as const, offsetMetres: held.offsetM, doors: held.doors }
        : parked
          ? { phase: 'board' as const, offsetMetres: 0, doors: 1 }
          : tailwayPlatformShow(line, 'central', direction, minuteRef.current);
    g.visible = show.phase !== 'empty';
    if (!g.visible) return;
    g.position.x = heading * (STOP_X + show.offsetMetres);
    travel.current = held !== undefined ? held.travelM + g.position.x : g.position.x;
    const opening = show.doors * (T.doorWidth / 2 - 0.05);
    leaves.forEach((leaf, i) => {
      leafAt.set(
        leaf.x + leaf.half * opening,
        FLOOR + T.doorHeight / 2,
        platformSide * (T.carWidth / 2 + 0.03),
      );
      leafMatrix.compose(leafAt, noTurn, leafSize);
      doors.setMatrixAt(i, leafMatrix);
    });
    doors.instanceMatrix.needsUpdate = true;
  });

  if (line === undefined) return null;
  return (
    <group ref={group} position={[heading * STOP_X, 0, trackZ]}>
      <Many pieces={parts.roofs} material={m.trainBody} geometry={roof} />
      <Many pieces={parts.shell} material={m.trainBody} />
      <Many pieces={parts.windows} material={m.trainWindow} castShadow={false} />
      <Many pieces={parts.frames} material={m.rubber} castShadow={false} />
      <Many pieces={parts.stripe} material={stripeMaterial} castShadow={false} />
      {/* Seats, poles, straps, the lit ceiling, route strips, buttons, bogies (TR-01, TR-02). */}
      <CarriageKit lineId={lineId} centres={centres} travelRef={travel} tier={tier} />
      <Many pieces={parts.floor} material={m.trainFloor} castShadow={false} />
      <Many pieces={parts.lamps} material={m.lampHead} castShadow={false} />
      <SignKit signs={lettering} glow={0.8} />
      <instancedMesh
        ref={leafMesh}
        args={[UNIT_BOX, stripeMaterial, leaves.length]}
        frustumCulled={false}
      />
    </group>
  );
}

/** The two cabs: a nose block, the windscreen, headlamps and the line's band. */
function cabParts(
  centres: readonly number[],
  heading: 1 | -1,
): { shell: Piece[]; glass: Piece[]; lamps: Piece[]; stripe: Piece[] } {
  const out = {
    shell: [] as Piece[],
    glass: [] as Piece[],
    lamps: [] as Piece[],
    stripe: [] as Piece[],
  };
  const ends: [number, number][] = [];
  const first = centres[0];
  const last = centres[centres.length - 1];
  if (first !== undefined) ends.push([first + (heading * T.carLength) / 2, heading]);
  if (last !== undefined) ends.push([last - (heading * T.carLength) / 2, -heading]);
  for (const [x, nose] of ends) {
    out.shell.push({
      at: [x + nose * 0.45, (SKIRT + ROOF) / 2 - 0.1, 0],
      size: [0.9, ROOF - SKIRT - 0.4, T.carWidth - 0.2],
    });
    out.glass.push({ at: [x + nose * 0.91, FLOOR + 1.6, 0], size: [0.03, 1.2, T.carWidth - 0.45] });
    for (const z of [-0.95, 0.95]) {
      out.lamps.push({ at: [x + nose * 0.92, FLOOR + 0.45, z], size: [0.04, 0.14, 0.32] });
    }
    out.stripe.push({
      at: [x + nose * 0.92, FLOOR + 0.62, 0],
      size: [0.04, 0.16, T.carWidth - 0.5],
    });
  }
  return out;
}
