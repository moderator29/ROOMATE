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
import { ExtrudeGeometry, Shape, type Group, type Mesh } from 'three';
import { RIVERSIDE_CENTRAL, tailwayLine } from '@roomate/content';
import { tailwayPlatformShow, type TailwayDirection } from '@roomate/sim';
import { Many, type Piece } from './parts.tsx';
import { RAIL_TOP, STOP_X } from './Platforms.tsx';
import type { StationMaterials } from './stationMaterials.ts';

const T = RIVERSIDE_CENTRAL.train;
/** Car floor, level with the platform. */
const FLOOR = 0.02;
const ROOF = RAIL_TOP + T.carHeight;
const SKIRT = RAIL_TOP + 0.55;
const DOOR_X = [-6.2, 0, 6.2] as const;

/** Where the side wall turns into the curved roof. */
const EAVES = ROOF - 0.55;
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

/** Everything on one car that does not move, in the car's own frame (x along it). */
function carParts(colourBand: boolean): {
  shell: Piece[];
  windows: Piece[];
  stripe: Piece[];
  bogies: Piece[];
  seats: Piece[];
  poles: Piece[];
  lights: Piece[];
  floor: Piece[];
  frames: Piece[];
} {
  const w = T.carWidth / 2;
  const out = {
    shell: [] as Piece[],
    windows: [] as Piece[],
    stripe: [] as Piece[],
    bogies: [] as Piece[],
    seats: [] as Piece[],
    poles: [] as Piece[],
    lights: [] as Piece[],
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
      /* Longitudinal seats under each window bay, facing across the car. */
      out.seats.push({
        at: [(a + b) / 2, FLOOR + 0.45, side * (w - 0.45)],
        size: [b - a - 0.2, 0.12, 0.48],
      });
      out.seats.push({
        at: [(a + b) / 2, FLOOR + 0.8, side * (w - 0.18)],
        size: [b - a - 0.2, 0.6, 0.1],
      });
    }
    if (colourBand) {
      out.stripe.push({
        at: [0, FLOOR + 0.62, side * (w + 0.015)],
        size: [T.carLength - 0.4, 0.16, 0.02],
      });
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
  const doorEdges = DOOR_X.flatMap((x) => [x - T.doorWidth / 2, x + T.doorWidth / 2]);
  const spans: [number, number][] = [];
  let from = -len / 2;
  for (let i = 0; i < doorEdges.length; i += 2) {
    spans.push([from, doorEdges[i] ?? from]);
    from = doorEdges[i + 1] ?? from;
  }
  spans.push([from, len / 2]);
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
  for (const x of [-T.carLength / 2 + 3.2, T.carLength / 2 - 3.2]) {
    out.bogies.push({ at: [x, RAIL_TOP + 0.4, 0], size: [2.6, 0.55, 2.2] });
  }
  for (const x of DOOR_X) {
    for (const dz of [-0.45, 0.45]) {
      out.poles.push({
        at: [x, (FLOOR + ROOF - 0.3) / 2, dz],
        size: [0.04, ROOF - 0.3 - FLOOR, 0.04],
      });
    }
  }
  out.poles.push({ at: [0, FLOOR + 1.95, -0.6], size: [T.carLength - 1, 0.035, 0.035] });
  out.poles.push({ at: [0, FLOOR + 1.95, 0.6], size: [T.carLength - 1, 0.035, 0.035] });
  out.lights.push({ at: [0, ROOF - 0.32, -0.55], size: [T.carLength - 1.2, 0.03, 0.3] });
  out.lights.push({ at: [0, ROOF - 0.32, 0.55], size: [T.carLength - 1.2, 0.03, 0.3] });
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
}: TrainProps): React.JSX.Element | null {
  const line = tailwayLine(lineId);
  const group = useRef<Group>(null);
  const leaves = useRef<(Mesh | null)[]>([]);
  const body = useMemo(roofGeometry, []);
  const cars = line?.cars ?? 4;
  /* Every car's fixed parts in one set of instanced meshes for the whole train. */
  const parts = useMemo(() => {
    const one = carParts(true);
    const centres = carCentres(0, heading, cars);
    const shift = (list: Piece[]): Piece[] =>
      centres.flatMap((cx) =>
        list.map((p): Piece => ({ ...p, at: [p.at[0] + cx, p.at[1], p.at[2]] })),
      );
    return {
      shell: shift(one.shell),
      windows: shift(one.windows),
      frames: shift(one.frames),
      stripe: shift(one.stripe),
      bogies: shift(one.bogies),
      seats: shift(one.seats),
      poles: shift(one.poles),
      lights: shift(one.lights),
      floor: shift(one.floor),
    };
  }, [heading, cars]);
  const stripeMaterial = useMemo(() => {
    const own = m.paint.clone();
    own.color.set(line?.colour ?? '#5f8a4c');
    own.roughness = 0.4;
    return own;
  }, [m.paint, line?.colour]);

  useFrame(() => {
    const g = group.current;
    if (g === null || line === undefined) return;
    const show = parked
      ? { phase: 'board' as const, offsetMetres: 0, doors: 1 }
      : tailwayPlatformShow(line, 'central', direction, minuteRef.current);
    g.visible = show.phase !== 'empty';
    g.position.x = heading * (STOP_X + show.offsetMetres);
    const opening = show.doors * (T.doorWidth / 2 - 0.05);
    leaves.current.forEach((leaf, i) => {
      if (leaf === null) return;
      const half = i % 2 === 0 ? -1 : 1;
      leaf.position.x = (leaf.userData['restX'] as number) + half * opening;
    });
  });

  if (line === undefined) return null;
  const centres = carCentres(0, heading, cars);
  let leafIndex = 0;
  return (
    <group ref={group} position={[heading * STOP_X, 0, trackZ]}>
      <Many pieces={parts.shell} material={m.trainBody} />
      <Many pieces={parts.windows} material={m.trainWindow} castShadow={false} />
      <Many pieces={parts.frames} material={m.rubber} castShadow={false} />
      <Many pieces={parts.stripe} material={stripeMaterial} castShadow={false} />
      <Many pieces={parts.bogies} material={m.rubber} />
      <Many pieces={parts.seats} material={m.upholstery} castShadow={false} />
      <Many pieces={parts.poles} material={m.stainless} castShadow={false} />
      <Many pieces={parts.lights} material={m.lightPanel} castShadow={false} />
      <Many pieces={parts.floor} material={m.trainFloor} castShadow={false} />
      {centres.map((x, car) => {
        const isCab = car === 0 || car === cars - 1;
        const nose = car === 0 ? heading : -heading;
        return (
          <group key={car} position={[x, 0, 0]}>
            <mesh geometry={body} material={m.trainBody} castShadow receiveShadow />
            {/* Doors: two leaves on the platform side, closed panels on the other. */}
            {DOOR_X.map((dx) => (
              <group key={dx}>
                {[-1, 1].map((half) => {
                  const restX = dx + (half * T.doorWidth) / 4;
                  const index = leafIndex;
                  leafIndex += 1;
                  return (
                    <mesh
                      key={half}
                      ref={(mesh) => {
                        leaves.current[index] = mesh;
                        if (mesh !== null) mesh.userData['restX'] = restX;
                      }}
                      position={[
                        restX,
                        FLOOR + T.doorHeight / 2,
                        platformSide * (T.carWidth / 2 + 0.03),
                      ]}
                      material={stripeMaterial}
                      castShadow
                    >
                      <boxGeometry args={[T.doorWidth / 2, T.doorHeight, 0.04]} />
                    </mesh>
                  );
                })}
                <mesh
                  position={[dx, FLOOR + T.doorHeight / 2, -platformSide * (T.carWidth / 2 + 0.02)]}
                  material={stripeMaterial}
                >
                  <boxGeometry args={[T.doorWidth, T.doorHeight, 0.03]} />
                </mesh>
              </group>
            ))}
            {/* Ends: a glazed, raked cab at each end of the train, gangways between. */}
            {isCab ? (
              <group position={[(nose * T.carLength) / 2, 0, 0]}>
                <mesh
                  position={[nose * 0.45, (SKIRT + ROOF) / 2 - 0.1, 0]}
                  material={m.trainBody}
                  castShadow
                >
                  <boxGeometry args={[0.9, ROOF - SKIRT - 0.4, T.carWidth - 0.2]} />
                </mesh>
                <mesh
                  position={[nose * 0.75, FLOOR + 1.6, 0]}
                  rotation={[0, 0, -nose * 0.32]}
                  material={m.trainWindow}
                >
                  <boxGeometry args={[0.05, 1.3, T.carWidth - 0.45]} />
                </mesh>
                {[-0.95, 0.95].map((z) => (
                  <mesh key={z} position={[nose * 0.92, FLOOR + 0.45, z]} material={m.lampHead}>
                    <boxGeometry args={[0.04, 0.14, 0.32]} />
                  </mesh>
                ))}
                <mesh position={[nose * 0.92, FLOOR + 0.62, 0]} material={stripeMaterial}>
                  <boxGeometry args={[0.04, 0.16, T.carWidth - 0.5]} />
                </mesh>
              </group>
            ) : null}
            {car < cars - 1 && (
              <mesh
                position={[-heading * (T.carLength / 2 + T.gap / 2), FLOOR + 1.1, 0]}
                material={m.rubber}
              >
                <boxGeometry args={[T.gap + 0.1, 2.2, 1.6]} />
              </mesh>
            )}
          </group>
        );
      })}
    </group>
  );
}
