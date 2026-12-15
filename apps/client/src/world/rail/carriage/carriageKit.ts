/**
 * The metro carriage kit (Lane D, 15 December 2026): everything a car of the
 * Tailway's trains carries beyond its shell, modelled in code.
 *
 * Inside: a seat per place on the long benches (`RAIL_SEAT`, the same places
 * film 2's anchors name), moquette cushions and backs on a cantilevered pan,
 * glass draught screens at the door ends, round stainless poles and rails,
 * hand straps, a lit ceiling with its lining, door buttons, the route strip
 * over the windows. Outside: two bogies with wheels, frames, axle boxes and
 * springs, roof cooling pods, underframe boxes, door surrounds and buttons.
 *
 * Geometry only, by material slot, in the car's own frame: x along the car
 * from its middle, z across it, y up from the platform top (the car floor is
 * level with it). The straps are kept apart so a caller can swing them.
 */

import type { BufferGeometry } from 'three';
import { RAIL_SEAT, RIVERSIDE_CENTRAL } from '@roomate/content';
import {
  blob,
  box,
  hoop,
  join,
  put,
  rod,
  softBox,
  tint,
  turned,
} from '../../vehicles/build/geo.ts';

export type CarriageSlot =
  'moquette' | 'plastic' | 'steel' | 'rubber' | 'glass' | 'lit' | 'button' | 'route';

export type CarriageParts = Map<CarriageSlot, BufferGeometry[]>;

const T = RIVERSIDE_CENTRAL.train;
const W = T.carWidth / 2;
/** Car floor, level with the platform; rail top; the roof's crown. */
const FLOOR = 0.02;
const RAIL_TOP = -RIVERSIDE_CENTRAL.platforms.height;
const ROOF = RAIL_TOP + T.carHeight;
/** The lit ceiling inside, and the rails the straps hang from. */
/* Just under the roof's eaves (`Train.tsx`), so the lining is what a rider sees. */
export const CEILING_Y = 2.06;
export const RAIL_Y = 1.92;
const RAIL_Z = 0.62;
/** Door centres along a car, from its middle. */
export const CARRIAGE_DOOR_X = [-6.2, 0, 6.2] as const;

export const CARRIAGE_COLOURS = {
  moquette: '#33506b',
  moquetteAccent: '#c9a046',
  pan: '#e8e4dc',
  lining: '#f1efe9',
  floorGrey: '#5c6166',
  rubber: '#1c1e21',
  bogie: '#2b2d30',
  wheel: '#6c6f73',
  spring: '#8a3b2e',
  white: '#ffffff',
} as const;

function add(parts: CarriageParts, slot: CarriageSlot, ...geometries: BufferGeometry[]): void {
  const list = parts.get(slot) ?? [];
  list.push(...geometries);
  parts.set(slot, list);
}

/** The cushion middle of every place, for one side (+1 or -1) of one car. */
export function seatPlaces(side: 1 | -1): { readonly x: number; readonly z: number }[] {
  const z = side * (W - RAIL_SEAT.inM);
  return RAIL_SEAT.benches.flatMap(([from, to]) => {
    const places = Math.max(1, Math.floor((to - from) / RAIL_SEAT.pitchM));
    const start = (from + to) / 2 - ((places - 1) * RAIL_SEAT.pitchM) / 2;
    return Array.from({ length: places }, (_, i) => ({ x: start + i * RAIL_SEAT.pitchM, z }));
  });
}

/** One place: a moquette cushion and back on a moulded pan. */
function seat(parts: CarriageParts, x: number, z: number, side: 1 | -1, accent: boolean): void {
  const c = CARRIAGE_COLOURS;
  const h = RAIL_SEAT.heightM;
  const wall = side * (W - 0.13);
  const cloth = accent ? c.moquetteAccent : c.moquette;
  add(
    parts,
    'moquette',
    tint(put(softBox(0.46, 0.085, 0.44, 10), { at: [x, h - 0.04, z], turn: [0, 0, 0] }), cloth),
    tint(
      put(softBox(0.46, 0.56, 0.085, 10), {
        at: [x, h + 0.33, wall - side * 0.08],
        turn: [side * 0.1, 0, 0],
      }),
      cloth,
    ),
  );
  /* The pan: a shell under the cushion and behind the back, one piece. */
  add(
    parts,
    'plastic',
    tint(put(softBox(0.48, 0.05, 0.46, 8), { at: [x, h - 0.11, z] }), c.pan),
    tint(
      put(softBox(0.48, 0.6, 0.04, 8), {
        at: [x, h + 0.33, wall - side * 0.025],
        turn: [side * 0.1, 0, 0],
      }),
      c.pan,
    ),
  );
}

/** Seats, draught screens, the wall lining and the cantilever rails under the benches. */
function benches(parts: CarriageParts): void {
  const c = CARRIAGE_COLOURS;
  for (const side of [-1, 1] as const) {
    seatPlaces(side).forEach((place, i) => seat(parts, place.x, place.z, side, i % 7 === 3));
    for (const [from, to] of RAIL_SEAT.benches) {
      /* The cantilever beam the pans hang off, and the heater grille under it. */
      add(
        parts,
        'steel',
        put(box(to - from, 0.04, 0.05), { at: [(from + to) / 2, 0.2, side * (W - 0.2)] }),
      );
      add(
        parts,
        'plastic',
        tint(
          put(box(to - from, 0.16, 0.03), { at: [(from + to) / 2, 0.1, side * (W - 0.18)] }),
          c.rubber,
        ),
      );
      /* A glass screen at each end that meets a doorway, on a stainless frame. */
      for (const end of [from, to]) {
        const nearDoor = CARRIAGE_DOOR_X.some((d) => Math.abs(Math.abs(end - d) - 0.9) < 0.6);
        if (!nearDoor) continue;
        const x = end + (end === from ? -0.04 : 0.04);
        add(parts, 'glass', put(box(0.02, 0.9, 0.6), { at: [x, 0.95, side * (W - 0.42)] }));
        add(
          parts,
          'steel',
          rod([x, 0.45, side * (W - 0.72)], [x, 1.45, side * (W - 0.72)], 0.018, 10),
          rod([x, 1.42, side * (W - 0.72)], [x, 1.42, side * (W - 0.1)], 0.016, 10),
        );
      }
    }
    /* The lining below the windows, the cove above them, and the floor's edge. */
    add(
      parts,
      'plastic',
      tint(put(box(T.carLength - 0.4, 0.06, 0.04), { at: [0, 0.97, side * (W - 0.09)] }), c.lining),
      tint(
        put(box(T.carLength - 0.4, 0.3, 0.04), {
          at: [0, 2.16, side * (W - 0.14)],
          turn: [side * -0.5, 0, 0],
        }),
        c.lining,
      ),
    );
  }
}

/** Poles at every door, the rails over the aisle, and the hand straps (kept apart). */
function poles(parts: CarriageParts, straps: BufferGeometry[]): void {
  for (const x of CARRIAGE_DOOR_X) {
    for (const z of [-0.42, 0.42]) {
      add(parts, 'steel', rod([x, FLOOR, z], [x, CEILING_Y, z], 0.019, 12));
    }
  }
  /* A pole in the middle of each long bench bay, from the seat edge to the rail. */
  for (const [from, to] of RAIL_SEAT.benches) {
    if (to - from < 2) continue;
    for (const side of [-1, 1]) {
      const x = (from + to) / 2;
      add(
        parts,
        'steel',
        rod([x, FLOOR, side * (W - 0.72)], [x, RAIL_Y, side * (W - 0.72)], 0.018, 12),
        rod([x, RAIL_Y, side * (W - 0.72)], [x, RAIL_Y, side * RAIL_Z], 0.016, 10),
      );
    }
  }
  for (const z of [-RAIL_Z, RAIL_Z]) {
    add(
      parts,
      'steel',
      rod(
        [-T.carLength / 2 + 0.5, RAIL_Y, z],
        [T.carLength / 2 - 0.5, RAIL_Y, z],
        0.018,
        12,
      ).rotateX(0),
    );
    /* Brackets down from the ceiling. */
    for (let x = -T.carLength / 2 + 1; x <= T.carLength / 2 - 1; x += 3) {
      add(parts, 'steel', rod([x, RAIL_Y, z], [x, CEILING_Y, z * 1.1], 0.012, 8));
    }
  }
  /* Hand straps over the bench bays: a webbing loop with a hard grip. */
  for (const [from, to] of RAIL_SEAT.benches) {
    for (let x = from + 0.25; x <= to - 0.2; x += 0.5) {
      for (const z of [-RAIL_Z, RAIL_Z]) {
        straps.push(
          tint(put(softBox(0.035, 0.22, 0.008, 6), { at: [x, RAIL_Y - 0.12, z] }), '#e6dfd0'),
          tint(
            put(hoop(0.055, 0.011, 16, 6), {
              at: [x, RAIL_Y - 0.28, z],
              turn: [0, Math.PI / 2, 0],
            }),
            CARRIAGE_COLOURS.moquetteAccent,
          ),
        );
      }
    }
  }
}

/** The ceiling: a lining across the car, two lit strips, grilles and speakers. */
function ceiling(parts: CarriageParts): void {
  const c = CARRIAGE_COLOURS;
  add(
    parts,
    'plastic',
    tint(
      put(box(T.carLength - 0.3, 0.03, T.carWidth - 0.1), { at: [0, CEILING_Y + 0.02, 0] }),
      c.lining,
    ),
  );
  for (const z of [-0.78, 0.78]) {
    add(parts, 'lit', put(box(T.carLength - 1.2, 0.02, 0.22), { at: [0, CEILING_Y - 0.005, z] }));
  }
  for (let x = -T.carLength / 2 + 2; x < T.carLength / 2 - 1; x += 4) {
    add(parts, 'plastic', tint(put(box(0.6, 0.012, 0.28), { at: [x, CEILING_Y, 0] }), '#b9bcc0'));
    add(
      parts,
      'plastic',
      tint(
        put(
          turned(
            [
              [0.07, 0],
              [0.07, 0.01],
            ],
            14,
          ),
          { at: [x + 1.6, CEILING_Y, 0], turn: [0, 0, Math.PI / 2] },
        ),
        '#9da1a6',
      ),
    );
  }
}

/** The route strip over each window bay: one textured panel per bench run. */
function routeStrips(parts: CarriageParts): void {
  for (const side of [-1, 1]) {
    for (const [from, to] of RAIL_SEAT.benches) {
      if (to - from < 2) continue;
      add(
        parts,
        'route',
        put(box(to - from, 0.13, 0.01), {
          at: [(from + to) / 2, 1.98, side * (W - 0.14)],
          turn: [side * -0.5, side === 1 ? Math.PI : 0, 0],
        }),
      );
    }
  }
}

/** A door-open button: a gold ring round a lit face, inside and out. */
function buttons(parts: CarriageParts): void {
  for (const x of CARRIAGE_DOOR_X) {
    for (const side of [-1, 1]) {
      for (const [z, face] of [
        [side * (W - 0.1), -side],
        [side * (W + 0.045), side],
      ] as const) {
        const at: [number, number, number] = [x + T.doorWidth / 2 + 0.16, 1.15, z];
        add(
          parts,
          'rubber',
          tint(put(softBox(0.1, 0.16, 0.03, 6), { at }), CARRIAGE_COLOURS.rubber),
        );
        add(
          parts,
          'button',
          put(blob(0.06, 0.06, 0.02, 14, 8), { at: [at[0], at[1], at[2] + face * 0.016] }),
        );
        add(
          parts,
          'steel',
          put(hoop(0.036, 0.007, 18, 6), {
            at: [at[0], at[1], at[2] + face * 0.016],
            turn: [0, Math.PI / 2, 0],
          }),
        );
      }
    }
  }
}

/** Two bogies under the car: frame, wheels, axle boxes, springs, a brake unit. */
function bogies(parts: CarriageParts): void {
  const c = CARRIAGE_COLOURS;
  const wheelR = 0.42;
  for (const bx of [-T.carLength / 2 + 3.2, T.carLength / 2 - 3.2]) {
    add(
      parts,
      'rubber',
      tint(put(softBox(2.7, 0.28, 0.24, 8), { at: [bx, RAIL_TOP + 0.62, -0.92] }), c.bogie),
    );
    add(
      parts,
      'rubber',
      tint(put(softBox(2.7, 0.28, 0.24, 8), { at: [bx, RAIL_TOP + 0.62, 0.92] }), c.bogie),
    );
    add(
      parts,
      'rubber',
      tint(put(softBox(0.5, 0.26, 1.9, 8), { at: [bx, RAIL_TOP + 0.6, 0] }), c.bogie),
    );
    for (const ax of [-1.05, 1.05]) {
      add(
        parts,
        'steel',
        rod([bx + ax, RAIL_TOP + wheelR, -0.9], [bx + ax, RAIL_TOP + wheelR, 0.9], 0.07, 10),
      );
      for (const z of [-0.74, 0.74]) {
        add(
          parts,
          'steel',
          tint(
            put(
              turned(
                [
                  [0, -0.07],
                  [wheelR, -0.07],
                  [wheelR, 0.0],
                  [wheelR - 0.03, 0.06],
                  [0, 0.06],
                ],
                24,
              ),
              {
                at: [bx + ax, RAIL_TOP + wheelR, z],
                turn: [0, Math.PI / 2, 0],
              },
            ),
            c.wheel,
          ),
        );
      }
      for (const z of [-1.02, 1.02]) {
        add(
          parts,
          'rubber',
          tint(put(softBox(0.28, 0.22, 0.2, 6), { at: [bx + ax, RAIL_TOP + wheelR, z] }), c.bogie),
        );
        /* The primary spring over each axle box. */
        add(
          parts,
          'plastic',
          tint(
            put(
              turned(
                [
                  [0.09, -0.12],
                  [0.09, 0.12],
                ],
                12,
              ),
              { at: [bx + ax, RAIL_TOP + wheelR + 0.24, z], turn: [0, 0, Math.PI / 2] },
            ),
            c.spring,
          ),
        );
      }
    }
    /* The air spring under the body, and a brake cylinder. */
    for (const z of [-0.95, 0.95]) {
      add(
        parts,
        'rubber',
        tint(put(blob(0.42, 0.22, 0.42, 16, 8), { at: [bx, RAIL_TOP + 0.86, z] }), c.rubber),
      );
    }
    add(
      parts,
      'rubber',
      tint(put(softBox(0.36, 0.2, 0.3, 6), { at: [bx + 0.5, RAIL_TOP + 0.5, 0] }), c.bogie),
    );
  }
  /* Underframe boxes between the bogies. */
  for (const [x, len] of [
    [-3.6, 2.2],
    [-0.6, 1.4],
    [2.6, 2.6],
  ] as const) {
    add(
      parts,
      'rubber',
      tint(put(softBox(len, 0.42, 1.8, 8), { at: [x, RAIL_TOP + 0.82, 0] }), '#3a3d41'),
    );
  }
}

/** Roof pods (the cooling units) and the door surrounds. */
function body(parts: CarriageParts): void {
  for (const x of [-T.carLength / 2 + 3.5, T.carLength / 2 - 3.5]) {
    add(
      parts,
      'plastic',
      tint(put(softBox(2.6, 0.3, 1.7, 12), { at: [x, ROOF + 0.1, 0] }), '#e3e5e7'),
    );
    for (let g = -1; g <= 1; g += 1) {
      add(
        parts,
        'rubber',
        tint(put(box(0.5, 0.01, 1.2), { at: [x + g * 0.7, ROOF + 0.255, 0] }), '#3b3f44'),
      );
    }
  }
  for (const x of CARRIAGE_DOOR_X) {
    for (const side of [-1, 1]) {
      const z = side * (W + 0.035);
      for (const dx of [-T.doorWidth / 2 - 0.03, T.doorWidth / 2 + 0.03]) {
        add(
          parts,
          'rubber',
          put(box(0.05, T.doorHeight + 0.05, 0.02), { at: [x + dx, FLOOR + T.doorHeight / 2, z] }),
        );
      }
      add(
        parts,
        'rubber',
        put(box(T.doorWidth + 0.11, 0.05, 0.02), { at: [x, FLOOR + T.doorHeight + 0.02, z] }),
      );
    }
  }
}

/** The whole kit for one car, and its straps apart. */
export function buildCarriageKit(): {
  readonly parts: CarriageParts;
  readonly straps: BufferGeometry;
} {
  const parts: CarriageParts = new Map();
  const straps: BufferGeometry[] = [];
  benches(parts);
  poles(parts, straps);
  ceiling(parts);
  routeStrips(parts);
  buttons(parts);
  bogies(parts);
  body(parts);
  return { parts, straps: join(straps.map((g) => g.toNonIndexed())) };
}

/** One slot's parts as one geometry, or null if the slot is empty. */
export function joinedSlot(parts: CarriageParts, slot: CarriageSlot): BufferGeometry | null {
  const list = parts.get(slot);
  if (list === undefined || list.length === 0) return null;
  return join(list.map((g) => (g.index === null ? g : g.toNonIndexed())));
}
