/**
 * Riverside Central as a place a raccoon walks in: the hall, from the
 * street doors to the gate line.
 *
 * The station is drawn by the client's own (`world/rail/StationPlace.tsx`),
 * not the interior kit, so this is the plan the feet and the camera read.
 * The plan's corner is the hall's (-32, -18.4) in the station's own metres:
 * add `STATION_OFFSET` to a station coordinate to get a plan one. Beyond
 * the gates are the stairs and the platforms, seen through the glass; the
 * trains there run to the network's own timetable.
 *
 * Reached and left by a journey from the map, the way the airport is: the
 * streets of the Ring Road outside its doors are not drawn yet.
 */

import type { InteriorDef, InteriorObjectDef } from '../apartment/types.js';
import { RIVERSIDE_CENTRAL_PLACE } from '../city/places.js';
import { RIVERSIDE_CENTRAL } from './station.js';

export { RIVERSIDE_CENTRAL_PLACE };

const H = RIVERSIDE_CENTRAL.hall;
const Q = RIVERSIDE_CENTRAL.concourse;

/** The gates' own depth: the plan stops at their near face. */
const GATE_FACE_Z = Q.gateLineZ + 0.6;

/** Station metres to plan metres. */
export const STATION_OFFSET = { x: H.length / 2, z: -GATE_FACE_Z } as const;

const PLAN_W = H.length;
const PLAN_D = -GATE_FACE_Z;
const OX = STATION_OFFSET.x;
const OZ = STATION_OFFSET.z;
const ROOM = 'central-hall';

/** The gate line, where a raccoon stands to look through at the platforms. */
export const STATION_GATES_ID = 'central-gates';

function block(
  id: string,
  kind: InteriorObjectDef['kind'],
  x0: number,
  x1: number,
  z0: number,
  z1: number,
  height: number,
): InteriorObjectDef {
  return {
    id: `central-${id}`,
    kind,
    room: ROOM,
    x: OX + (x0 + x1) / 2,
    z: OZ + (z0 + z1) / 2,
    width: x1 - x0,
    depth: z1 - z0,
    height,
    rotation: 0,
    solid: true,
  };
}

/** The benches as the concourse lays them out: two blocks of two rows of `Q.benches`. */
const BENCHES = [-13, 6].flatMap((x0) =>
  [0, 1].flatMap((row) =>
    Array.from({ length: Q.benches }, (_, i) => ({ x: x0 + i * 2.1, z: -7 - row * 2.6 })),
  ),
);

export const STATION_INTERIOR: InteriorDef = {
  id: 'riverside-central',
  name: 'Riverside Central',
  width: PLAN_W,
  depth: PLAN_D,
  cellSize: 0.25,
  rooms: [
    {
      id: ROOM,
      name: 'The hall',
      x: [0, PLAN_W],
      z: [0, PLAN_D],
      floor: 'tile',
      warmth: 'cool',
    },
  ],
  walls: [
    { id: 'central-gateline', from: [0, 0], to: [PLAN_W, 0], kind: 'exterior', thickness: 0.3 },
    {
      id: 'central-front',
      from: [0, PLAN_D],
      to: [PLAN_W, PLAN_D],
      kind: 'exterior',
      thickness: 0.3,
    },
    {
      id: 'central-east',
      from: [PLAN_W, 0],
      to: [PLAN_W, PLAN_D],
      kind: 'exterior',
      thickness: 0.3,
    },
    { id: 'central-west', from: [0, 0], to: [0, PLAN_D], kind: 'exterior', thickness: 0.3 },
  ],
  objects: [
    ...BENCHES.map((bench, index) =>
      block(
        `bench-${String(index + 1)}`,
        'waiting-bench',
        bench.x - 0.95,
        bench.x + 0.95,
        bench.z - 0.28,
        bench.z + 0.28,
        0.5,
      ),
    ),
    ...Array.from({ length: Q.machines }, (_, i) =>
      block(
        `machine-${String(i + 1)}`,
        'ticket-machine',
        -32,
        -30.8,
        -5.6 - i * 1.5,
        -4.4 - i * 1.5,
        1.8,
      ),
    ),
    block('office', 'info-desk', 30.6, 32, -10.2, -5.8, 3),
    block('coffee', 'cafe-counter', 19.4, 22.6, -8.7, -6.2, 2.7),
    block('news', 'display-case', -22.6, -19.4, -8.3, -6.2, 2.6),
    block('board-post', 'terminal-column', -0.3, 0.3, -4.8, -4.2, 3.5),
    block('help-point', 'gate-totem', -8.4, -7.6, -17.9, -17.1, 1.6),
    {
      id: STATION_GATES_ID,
      kind: 'pass-gate',
      room: ROOM,
      x: OX,
      z: 0.2,
      width: Q.gates * Q.gateSpacing,
      depth: 0.3,
      height: 1.1,
      rotation: 0,
      solid: false,
      interactAt: { x: OX, z: 1.6, facing: 180 },
    },
  ],
  /* A few paces in from the middle doors, looking up the hall at the board. */
  spawnPoints: [{ x: OX, z: PLAN_D - 2.8 }],
};

/** What the game adds round the station it draws: the sky behind the glass and the haze. */
export const STATION_PLAY = {
  daySky: '#bcd4e6',
  nightSky: '#0b1220',
  hazeFrom: 58,
  hazeTo: 99,
} as const;
