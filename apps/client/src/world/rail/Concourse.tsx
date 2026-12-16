/**
 * Inside the hall: the stone floor, the ticket machines, the office windows,
 * the main departure board (live, from the network), the clock, benches, a
 * coffee kiosk, bins in threes, a help point, hanging platform signs, CCTV,
 * the lost-property door, the gate line and the stairs and lift down to the
 * subway that reaches the islands.
 */

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { MeshBasicMaterial, type CanvasTexture } from 'three';
import { RIVERSIDE_CENTRAL, riversideHallSigns, riversideTactile } from '@roomate/content';
import { clockAt, tailwayDeparturesAt } from '@roomate/sim';
import { Many, Slab, UNIT_PLANE, addBench, type BenchParts, type Piece } from './parts.tsx';
import { TicketMachines } from './TicketMachines.tsx';
import { roofY } from './StationHall.tsx';
import type { StationMaterials } from './stationMaterials.ts';
import {
  boardAspect,
  boardSurface,
  clockTexture,
  drawBoard,
  gateFaceTexture,
} from './signTextures.ts';
import { SignKit } from '../wayfinding/SignKit.tsx';
import { Tactile } from '../wayfinding/Tactile.tsx';

const H = RIVERSIDE_CENTRAL.hall;
const Q = RIVERSIDE_CENTRAL.concourse;
const HALL_SIGNS = riversideHallSigns();
const HALL_TACTILE = riversideTactile();
/** The hall's hanging signs go up to the roof's soffit. */
const hallCeiling = (_x: number, z: number): number => roofY(z) - 0.2;

/** Stairwells down to the subway: centre x, and the platforms they serve. */
export const STAIRWELLS = [
  { x: -10, label: '3 4' },
  { x: 10, label: '1 2' },
] as const;

/** The hall floor, in pieces round the two stairwells: [x0, x1, zFront, zBack]. */
const WELL_FRONT = -20.4;
const WELL_BACK = -24.8;
const FLOOR: readonly (readonly [number, number, number, number])[] = [
  [-H.length / 2, H.length / 2, 0, WELL_FRONT],
  [-H.length / 2, -11.6, WELL_FRONT, -H.depth],
  [-8.4, 8.4, WELL_FRONT, -H.depth],
  [11.6, H.length / 2, WELL_FRONT, -H.depth],
  [-11.6, -8.4, WELL_BACK, -H.depth],
  [8.4, 11.6, WELL_BACK, -H.depth],
];

interface BoardProps {
  readonly stopId: string;
  readonly minuteRef: { readonly current: number };
  readonly rows: number;
  readonly width: number;
  readonly title: string;
  readonly position: readonly [number, number, number];
  readonly turn?: number;
  readonly materials: StationMaterials;
  readonly filter?: (row: { platform: string | null }) => boolean;
}

/** A departure board that redraws itself whenever the sim minute changes. */
export function DepartureBoard({
  stopId,
  minuteRef,
  rows,
  width,
  title,
  position,
  turn = 0,
  materials,
  filter,
}: BoardProps): React.JSX.Element | null {
  const surface = useMemo(() => boardSurface(rows), [rows]);
  const shown = useRef(Number.NaN);
  const map = useRef<CanvasTexture | null>(surface?.map ?? null);
  useFrame(() => {
    if (surface === null) return;
    const minute = Math.floor(minuteRef.current);
    if (minute === shown.current) return;
    shown.current = minute;
    const board = tailwayDeparturesAt(stopId, minuteRef.current, 24);
    const rowsShown = filter === undefined ? board.rows : board.rows.filter(filter);
    drawBoard(surface.canvas, { ...board, rows: rowsShown }, title, clockAt(minute), rows);
    surface.map.needsUpdate = true;
  });
  if (surface === null) return null;
  const height = width / boardAspect(rows);
  return (
    <group position={[position[0], position[1], position[2]]} rotation={[0, turn, 0]}>
      <mesh material={materials.darkMetal} castShadow>
        <boxGeometry args={[width + 0.3, height + 0.3, 0.25]} />
      </mesh>
      <mesh position={[0, 0, 0.13]}>
        <planeGeometry args={[width, height]} />
        <meshBasicMaterial map={map.current} toneMapped={false} />
      </mesh>
    </group>
  );
}

function benches(): BenchParts {
  const out: BenchParts = { frame: [], slats: [] };
  for (const x0 of [-13, 6]) {
    for (let row = 0; row < 2; row += 1) {
      for (let i = 0; i < Q.benches; i += 1) addBench(out, x0 + i * 2.1, -7 - row * 2.6, 1.9);
    }
  }
  return out;
}

function gates(): {
  cabinets: Piece[];
  paddles: Piece[];
  lamps: Piece[];
  screens: Piece[];
  readers: Piece[];
  caps: Piece[];
  faces: Piece[];
} {
  const faces: Piece[] = [];
  const readers: Piece[] = [];
  const caps: Piece[] = [];
  const cabinets: Piece[] = [];
  const paddles: Piece[] = [];
  const lamps: Piece[] = [];
  const screens: Piece[] = [];
  const first = -((Q.gates - 1) * Q.gateSpacing) / 2;
  for (let i = 0; i <= Q.gates; i += 1) {
    const x = first - Q.gateSpacing / 2 + i * Q.gateSpacing;
    cabinets.push({ at: [x, 0.5, Q.gateLineZ], size: [0.24, 1.0, 1.7] });
    /* A dark top, the reader pad at the entry end, the go light beside it. */
    caps.push({ at: [x, 1.015, Q.gateLineZ], size: [0.26, 0.03, 1.72] });
    readers.push({ at: [x, 1.035, Q.gateLineZ + 0.55], size: [0.18, 0.012, 0.22] });
    lamps.push({ at: [x, 1.03, Q.gateLineZ + 0.84], size: [0.12, 0.02, 0.04] });
    /* The lit arrow on both ends: the gates work both ways. */
    faces.push({ at: [x, 0.78, Q.gateLineZ + 0.852], size: [0.16, 0.16, 1] });
    faces.push({ at: [x, 0.78, Q.gateLineZ - 0.852], size: [0.16, 0.16, 1], turn: Math.PI });
  }
  for (let i = 0; i < Q.gates; i += 1) {
    const x = first + i * Q.gateSpacing;
    paddles.push({ at: [x - 0.22, 0.75, Q.gateLineZ], size: [0.36, 0.7, 0.03] });
    paddles.push({ at: [x + 0.22, 0.75, Q.gateLineZ], size: [0.36, 0.7, 0.03] });
  }
  /* The wide gate for luggage and wheelchairs, and its staff lectern. */
  const wide = first + Q.gates * Q.gateSpacing + 1;
  cabinets.push({ at: [wide + 1, 0.5, Q.gateLineZ], size: [0.24, 1.0, 1.7] });
  paddles.push({ at: [wide, 0.75, Q.gateLineZ], size: [1.5, 0.7, 0.03] });
  screens.push({ at: [wide + 2.2, 0.6, Q.gateLineZ + 1.4], size: [0.6, 1.2, 0.5] });
  /* Glass balustrade either side of the gates, wall to wall. */
  const left = first - Q.gateSpacing / 2;
  const right = wide + 1.12;
  paddles.push({
    at: [(-H.length / 2 + left) / 2, 0.6, Q.gateLineZ],
    size: [left + H.length / 2, 1.2, 0.03],
  });
  paddles.push({
    at: [(right + H.length / 2) / 2, 0.6, Q.gateLineZ],
    size: [H.length / 2 - right, 1.2, 0.03],
  });
  return { cabinets, paddles, lamps, screens, readers, caps, faces };
}

function stairs(): { treads: Piece[]; rails: Piece[]; walls: Piece[] } {
  const treads: Piece[] = [];
  const rails: Piece[] = [];
  const walls: Piece[] = [];
  for (const well of STAIRWELLS) {
    /* Twelve treads going down towards the platforms, inside a dark well. */
    for (let i = 0; i < 14; i += 1) {
      const y = -0.17 * (i + 1);
      treads.push({ at: [well.x, y, -20.6 - i * 0.3], size: [3, 0.17, 0.3] });
    }
    walls.push({ at: [well.x - 1.6, -1.5, -22.6], size: [0.2, 3, 4.4] });
    walls.push({ at: [well.x + 1.6, -1.5, -22.6], size: [0.2, 3, 4.4] });
    for (const side of [-1.6, 1.6]) {
      rails.push({ at: [well.x + side, 0.55, -22.6], size: [0.04, 1.1, 4.4] });
      rails.push({ at: [well.x + side, 1.1, -22.6], size: [0.08, 0.06, 4.4] });
    }
    rails.push({ at: [well.x, 0.55, -24.8], size: [3.2, 1.1, 0.04] });
  }
  return { treads, rails, walls };
}

interface ConcourseProps {
  readonly materials: StationMaterials;
  readonly minuteRef: { readonly current: number };
  readonly minuteOfDay: number;
}

export function Concourse({
  materials: m,
  minuteRef,
  minuteOfDay,
}: ConcourseProps): React.JSX.Element {
  const seats = useMemo(benches, []);
  const gateLine = useMemo(gates, []);
  const wells = useMemo(stairs, []);
  const gateArrow = useMemo(() => {
    const map = gateFaceTexture();
    return map === null ? null : new MeshBasicMaterial({ map, toneMapped: false });
  }, []);
  const clock = useMemo(() => clockTexture(minuteOfDay), [minuteOfDay]);
  const bins = useMemo<Piece[]>(
    () =>
      [-24, 24, -6].flatMap((x) =>
        [0, 0.55, 1.1].map((dx): Piece => ({ at: [x + dx, 0.5, -1.6], size: [0.45, 1.0, 0.45] })),
      ),
    [],
  );
  const domes = useMemo<Piece[]>(
    () =>
      [-24, -8, 8, 24].map((x): Piece => ({
        at: [x, roofY(-16) - 0.75, -16],
        size: [0.3, 0.2, 0.3],
      })),
    [],
  );

  return (
    <group>
      {FLOOR.map((part) => (
        <Slab
          key={part.join(':')}
          at={[(part[0] + part[1]) / 2, 0, (part[2] + part[3]) / 2]}
          width={part[1] - part[0]}
          depth={part[2] - part[3]}
          material={m.floor}
        />
      ))}
      {/* Ticket machines along the west wall, each with a free light. */}
      <TicketMachines materials={m} minute={Math.floor(minuteRef.current)} />
      {/* The ticket office: two windows with staff behind, on the east wall. */}
      <group position={[31.4, 0, -8]}>
        <mesh position={[0, 1.6, 0]} material={m.timber} castShadow receiveShadow>
          <boxGeometry args={[1.2, 3.2, 6]} />
        </mesh>
        {[-1.4, 1.4].map((z) => (
          <group key={z}>
            <mesh position={[-0.62, 1.55, z]} material={m.glass}>
              <boxGeometry args={[0.04, 1.0, 1.8]} />
            </mesh>
            <mesh position={[-0.62, 1.55, z]} material={m.lightPanel}>
              <boxGeometry args={[0.01, 0.96, 1.76]} />
            </mesh>
            <mesh position={[-0.9, 1.0, z]} material={m.stainless}>
              <boxGeometry args={[0.5, 0.06, 1.9]} />
            </mesh>
          </group>
        ))}
        <mesh position={[-0.62, 2.7, 0]} material={m.signBlue}>
          <boxGeometry args={[0.05, 0.5, 4.8]} />
        </mesh>
      </group>
      {/* The main departure board, hung over the concourse, facing the doors. */}
      <DepartureBoard
        stopId="central"
        minuteRef={minuteRef}
        rows={8}
        width={9}
        title="Departures"
        position={[0, 5.6, -14]}
        materials={m}
      />
      <Many
        pieces={[
          { at: [-4, 8.8, -14], size: [0.05, 4.8, 0.05] },
          { at: [4, 8.8, -14], size: [0.05, 4.8, 0.05] },
        ]}
        material={m.darkMetal}
      />
      {/* The clock on its column. */}
      <mesh position={[0, 1.6, -4.5]} material={m.darkMetal} castShadow>
        <cylinderGeometry args={[0.09, 0.12, 3.2, 12]} />
      </mesh>
      {clock !== null &&
        [1, -1].map((face) => (
          <mesh
            key={face}
            position={[0, 3.55, -4.5 + face * 0.06]}
            rotation={[0, face > 0 ? 0 : Math.PI, 0]}
          >
            <circleGeometry args={[0.5, 40]} />
            <meshStandardMaterial map={clock} roughness={0.3} />
          </mesh>
        ))}
      <mesh position={[0, 3.55, -4.5]} rotation={[Math.PI / 2, 0, 0]} material={m.darkMetal}>
        <cylinderGeometry args={[0.54, 0.54, 0.1, 40]} />
      </mesh>
      <Many pieces={seats.frame} material={m.stainless} />
      <Many pieces={seats.slats} material={m.timber} />
      {/* The coffee kiosk: counter, canopy, machine and a lit menu. */}
      <group position={[21, 0, -7]}>
        <mesh position={[0, 0.55, 0]} material={m.timber} castShadow receiveShadow>
          <boxGeometry args={[3.4, 1.1, 1.4]} />
        </mesh>
        <mesh position={[0, 1.13, 0.1]} material={m.stainless}>
          <boxGeometry args={[3.5, 0.06, 1.5]} />
        </mesh>
        <mesh position={[0, 2.75, -0.3]} material={m.darkMetal} castShadow>
          <boxGeometry args={[3.8, 0.12, 2.4]} />
        </mesh>
        {[-1.7, 1.7].map((x) => (
          <mesh key={x} position={[x, 1.4, -1.3]} material={m.darkMetal}>
            <boxGeometry args={[0.08, 2.8, 0.08]} />
          </mesh>
        ))}
        <mesh position={[-0.6, 1.38, -0.2]} material={m.coffee}>
          <boxGeometry args={[0.7, 0.5, 0.45]} />
        </mesh>
        <mesh position={[0, 2.2, -1.3]} material={m.lightPanel}>
          <boxGeometry args={[2.6, 0.7, 0.04]} />
        </mesh>
      </group>
      <Many pieces={bins} material={m.darkMetal} />
      {/* A help point by the gates, and the lost-property door. */}
      <mesh position={[-8, 0.8, -17.5]} material={m.signBlue} castShadow>
        <boxGeometry args={[0.35, 1.6, 0.25]} />
      </mesh>
      <mesh position={[-8, 1.3, -17.37]} material={m.greenLamp}>
        <boxGeometry args={[0.16, 0.16, 0.02]} />
      </mesh>
      <mesh position={[31.85, 1.1, -21]} material={m.paint}>
        <boxGeometry args={[0.1, 2.2, 1.1]} />
      </mesh>
      <Many pieces={domes} material={m.darkGlass} castShadow={false} />
      {/* The gate line. */}
      <Many pieces={gateLine.cabinets} material={m.stainless} />
      <Many pieces={gateLine.paddles} material={m.glass} castShadow={false} />
      <Many pieces={gateLine.lamps} material={m.greenLamp} castShadow={false} />
      <Many pieces={gateLine.screens} material={m.darkMetal} />
      <Many pieces={gateLine.caps} material={m.darkMetal} castShadow={false} />
      <Many pieces={gateLine.readers} material={m.darkGlass} castShadow={false} />
      {gateArrow !== null && (
        <Many
          pieces={gateLine.faces}
          material={gateArrow}
          geometry={UNIT_PLANE}
          castShadow={false}
        />
      )}
      {/* Stairs and a lift down to the subway under the tracks. */}
      {STAIRWELLS.map((well) => (
        <mesh key={well.x} position={[well.x, -2.6, -22.6]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[3.2, 4.4]} />
          <meshBasicMaterial color="#0d0e10" />
        </mesh>
      ))}
      <Many pieces={wells.treads} material={m.concrete} />
      <Many pieces={wells.walls} material={m.plinth} />
      <Many pieces={wells.rails} material={m.glass} castShadow={false} />
      <mesh position={[0, 1.6, -23]} material={m.glass}>
        <boxGeometry args={[2.2, 3.2, 2.2]} />
      </mesh>
      <mesh position={[0, 3.3, -23]} material={m.darkMetal}>
        <boxGeometry args={[2.3, 0.2, 2.3]} />
      </mesh>
      {/* Exits, platforms, facilities and the directory, from the sign kit. */}
      <SignKit signs={HALL_SIGNS} ceilingAt={hallCeiling} />
      <Tactile runs={HALL_TACTILE} material={m.tactile} />
      {/* The snack kiosk opposite the coffee: counter, lit shelves, canopy. */}
      <group position={[-21, 0, -7]}>
        <mesh position={[0, 0.55, 0.3]} material={m.timber} castShadow receiveShadow>
          <boxGeometry args={[3.2, 1.1, 0.8]} />
        </mesh>
        <mesh position={[0, 1.12, 0.3]} material={m.stainless}>
          <boxGeometry args={[3.3, 0.05, 0.9]} />
        </mesh>
        <mesh position={[0, 1.2, -0.9]} material={m.darkMetal} castShadow>
          <boxGeometry args={[3.2, 2.4, 0.5]} />
        </mesh>
        {[0.75, 1.25, 1.75].map((y) => (
          <mesh key={y} position={[0, y, -0.62]} material={m.lightPanel}>
            <boxGeometry args={[3.0, 0.04, 0.06]} />
          </mesh>
        ))}
        <mesh position={[0, 2.62, -0.4]} material={m.darkMetal} castShadow>
          <boxGeometry args={[3.6, 0.1, 1.9]} />
        </mesh>
      </group>
      {/* The toilets' door, past the gates on the east wall. */}
      <mesh position={[31.85, 1.1, -23.4]} material={m.paint}>
        <boxGeometry args={[0.1, 2.2, 1.2]} />
      </mesh>
    </group>
  );
}
