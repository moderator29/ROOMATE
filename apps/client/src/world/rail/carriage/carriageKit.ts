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
  | 'moquette'
  | 'plastic'
  | 'lining'
  | 'floor'
  | 'steel'
  | 'rubber'
  | 'glass'
  | 'lit'
  | 'button'
  | 'route'
  | 'ads';

export type CarriageParts = Map<CarriageSlot, BufferGeometry[]>;

const T = RIVERSIDE_CENTRAL.train;
const W = T.carWidth / 2;
/** Car floor, level with the platform; rail top; the roof's crown. */
const FLOOR = 0.02;
const RAIL_TOP = -RIVERSIDE_CENTRAL.platforms.height;
const ROOF = RAIL_TOP + T.carHeight;
/** The lit ceiling inside, and the rails the straps hang from. */
/* Just under the roof's eaves (`Train.tsx`), so the lining is what a rider sees. */
export const CEILING_Y = 2.31;
export const RAIL_Y = 1.98;
/**
 * The cove: the angled lining from the window heads up to the ceiling, where
 * the ad cards and the route strip hang. Measured from the wall: it leaves
 * the wall at `COVE.foot` and meets the ceiling `COVE.reach` in from it.
 */
export const COVE = { footY: 2.04, foot: 0.06, reach: 0.4 } as const;
const COVE_RISE = CEILING_Y - COVE.footY;
const COVE_RUN = COVE.reach - COVE.foot;
const COVE_LEN = Math.hypot(COVE_RISE, COVE_RUN);
/** Up the cove, as a share of its rise per metre along it. */
export const COVE_UP = COVE_RISE / COVE_LEN;
/** The cove's middle, for one side, and its tilt about the car's length. */
export function coveMiddle(side: 1 | -1): { y: number; z: number; tilt: number } {
  return {
    y: (COVE.footY + CEILING_Y) / 2,
    z: side * (W - (COVE.foot + COVE.reach) / 2),
    tilt: side * -Math.atan2(COVE_RUN, COVE_RISE),
  };
}
/** A point just proud of the cove's middle, towards the rider. */
function onCove(side: 1 | -1, proud: number): { y: number; z: number; tilt: number } {
  const mid = coveMiddle(side);
  const run = COVE_RUN / COVE_LEN;
  return { y: mid.y - run * proud, z: mid.z - side * COVE_UP * proud, tilt: mid.tilt };
}
/** The ad cards and the route strip on the cove: size, and the strip's length. */
export const AD_CARD = { width: 0.62, height: 0.22, pitch: 0.74 } as const;
export const ROUTE_STRIP = { length: 1.6, height: 0.16 } as const;

/** Every ad card in a car: where along it, which side, and which card. */
export interface AdCard {
  readonly x: number;
  readonly side: 1 | -1;
  readonly index: number;
}

/** Where the route strips go: one over the middle of each long bench run. */
export function routeStripCentres(): readonly number[] {
  return RAIL_SEAT.benches
    .filter(([from, to]) => to - from >= 2)
    .map(([from, to]) => (from + to) / 2);
}

/** The ad cards, either side of each route strip and along the short runs. */
export function adCards(count: number): readonly AdCard[] {
  const out: AdCard[] = [];
  let n = 0;
  for (const side of [-1, 1] as const) {
    for (const [from, to] of RAIL_SEAT.benches) {
      const mid = (from + to) / 2;
      const strip = to - from >= 2 ? ROUTE_STRIP.length / 2 + 0.08 : -AD_CARD.pitch / 2;
      for (const dir of [-1, 1]) {
        for (let k = 0; ; k += 1) {
          const x = mid + dir * (strip + AD_CARD.pitch / 2 + k * AD_CARD.pitch);
          if (x - AD_CARD.width / 2 < from - 0.02 || x + AD_CARD.width / 2 > to + 0.02) break;
          out.push({ x, side, index: (n * 3 + (side === 1 ? 1 : 0)) % count });
          n += 1;
        }
      }
    }
  }
  return out;
}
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

/**
 * A cushion, a back or a pan: rounded when a rider is near, a plain block
 * for a car seen through the glass from along the platform.
 */
function pad(
  width: number,
  height: number,
  depth: number,
  around: number,
  near: boolean,
): BufferGeometry {
  return near ? softBox(width, height, depth, around) : box(width, height, depth);
}

/** One place: a moquette cushion and back on a moulded pan. */
function seat(
  parts: CarriageParts,
  place: { readonly x: number; readonly z: number },
  side: 1 | -1,
  accent: boolean,
  near: boolean,
): void {
  const { x, z } = place;
  const c = CARRIAGE_COLOURS;
  const h = RAIL_SEAT.heightM;
  const wall = side * (W - 0.13);
  const cloth = accent ? c.moquetteAccent : c.moquette;
  add(
    parts,
    'moquette',
    tint(
      put(pad(0.46, 0.085, RAIL_SEAT.depthM, 10, near), { at: [x, h - 0.04, z], turn: [0, 0, 0] }),
      cloth,
    ),
    tint(
      put(pad(0.46, 0.56, 0.085, 10, near), {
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
    tint(put(pad(0.48, 0.05, 0.46, 8, near), { at: [x, h - 0.11, z] }), c.pan),
    tint(
      put(pad(0.48, 0.6, 0.04, 8, near), {
        at: [x, h + 0.33, wall - side * 0.025],
        turn: [side * 0.1, 0, 0],
      }),
      c.pan,
    ),
  );
}

/** Every place on both benches. */
function seats(parts: CarriageParts, near: boolean): void {
  for (const side of [-1, 1] as const) {
    seatPlaces(side).forEach((place, i) => seat(parts, place, side, i % 7 === 3, near));
  }
}

/** Draught screens, the wall lining and the cantilever rails under the benches. */
function benches(parts: CarriageParts): void {
  const c = CARRIAGE_COLOURS;
  for (const side of [-1, 1] as const) {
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
    /*
     * The sill rail below the windows, broken at every doorway: run across
     * an open door it read as a bar the boarders walked through (the
     * founder's "line like demarcation", Film 2 v1). And the cove above.
     */
    const cove = coveMiddle(side);
    let railFrom = -T.carLength / 2 + 0.2;
    for (const end of [
      ...CARRIAGE_DOOR_X.map((d) => d - T.doorWidth / 2 - 0.03),
      T.carLength / 2 - 0.2,
    ]) {
      if (end - railFrom > 0.05)
        add(
          parts,
          'plastic',
          tint(
            put(box(end - railFrom, 0.06, 0.04), {
              at: [(railFrom + end) / 2, 0.97, side * (W - 0.09)],
            }),
            c.lining,
          ),
        );
      railFrom = end + T.doorWidth + 0.06;
    }
    add(
      parts,
      'lining',
      tint(
        put(box(T.carLength - 0.2, COVE_LEN, 0.02), {
          at: [0, cove.y, cove.z],
          turn: [cove.tilt, 0, 0],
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
      /* A turned flange where the pole meets the floor, and a cap at the ceiling. */
      add(
        parts,
        'steel',
        put(
          turned(
            [
              [0.05, 0],
              [0.05, 0.012],
              [0.026, 0.05],
              [0.02, 0.06],
            ],
            16,
          ),
          { at: [x, FLOOR, z], turn: [0, 0, Math.PI / 2] },
        ),
        put(
          turned(
            [
              [0.02, -0.06],
              [0.026, -0.05],
              [0.046, -0.012],
              [0.046, 0],
            ],
            16,
          ),
          { at: [x, CEILING_Y, z], turn: [0, 0, Math.PI / 2] },
        ),
      );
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
    'lining',
    tint(
      put(box(T.carLength - 0.2, 0.03, T.carWidth - 2 * COVE.reach + 0.04), {
        at: [0, CEILING_Y + 0.015, 0],
      }),
      c.lining,
    ),
  );
  /* Two runs of diffuser panels, each in a slim steel frame, with gaps. */
  for (const z of [-0.74, 0.74]) {
    for (let x = -T.carLength / 2 + 1.1; x < T.carLength / 2 - 1; x += 1.5) {
      add(parts, 'lit', put(box(1.3, 0.02, 0.3), { at: [x + 0.65, CEILING_Y - 0.012, z] }));
      add(
        parts,
        'steel',
        put(box(1.36, 0.016, 0.02), { at: [x + 0.65, CEILING_Y - 0.01, z - 0.16] }),
        put(box(1.36, 0.016, 0.02), { at: [x + 0.65, CEILING_Y - 0.01, z + 0.16] }),
      );
    }
  }
  for (let x = -T.carLength / 2 + 2; x < T.carLength / 2 - 1; x += 4) {
    add(parts, 'lining', tint(put(box(0.6, 0.012, 0.28), { at: [x, CEILING_Y, 0] }), '#d2d5d9'));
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

/** The route strip over each long bench, and the ad cards either side, on the cove. */
function coveCards(parts: CarriageParts, adCount: number): void {
  for (const side of [-1, 1] as const) {
    const card = onCove(side, 0.012);
    const back = onCove(side, 0.006);
    for (const x of routeStripCentres()) {
      add(
        parts,
        'route',
        put(box(ROUTE_STRIP.length, ROUTE_STRIP.height, 0.006), {
          at: [x, card.y, card.z],
          turn: [card.tilt, 0, 0],
        }),
      );
      add(
        parts,
        'rubber',
        tint(
          put(box(ROUTE_STRIP.length + 0.04, ROUTE_STRIP.height + 0.04, 0.006), {
            at: [x, back.y, back.z],
            turn: [back.tilt, 0, 0],
          }),
          '#9da1a6',
        ),
      );
    }
  }
  for (const ad of adCards(adCount)) {
    const card = onCove(ad.side, 0.012);
    const back = onCove(ad.side, 0.006);
    add(
      parts,
      'ads',
      put(box(AD_CARD.width, AD_CARD.height, 0.006), {
        at: [ad.x, card.y, card.z],
        turn: [card.tilt, 0, 0],
      }),
    );
    /* The frame: a brushed edge round the card. */
    add(
      parts,
      'steel',
      tint(
        put(box(AD_CARD.width + 0.04, AD_CARD.height + 0.04, 0.006), {
          at: [ad.x, back.y, back.z],
          turn: [back.tilt, 0, 0],
        }),
        '#c4c8cc',
      ),
    );
  }
}

/** The floor, one piece per car, painted in `carriageTextures.ts`. */
function floor(parts: CarriageParts): void {
  add(
    parts,
    'floor',
    put(box(T.carLength - 0.2, 0.006, T.carWidth - 0.1), { at: [0, FLOOR + 0.004, 0] }),
  );
}

/**
 * The rubber round every window from inside, and the rubber nosing up each
 * doorway's edges.
 */
function seals(parts: CarriageParts): void {
  const c = CARRIAGE_COLOURS;
  const sill = FLOOR + 0.95;
  const head = FLOOR + T.doorHeight;
  const edges = CARRIAGE_DOOR_X.flatMap((x) => [x - T.doorWidth / 2, x + T.doorWidth / 2]);
  const spans: [number, number][] = [];
  let from = -T.carLength / 2;
  for (let i = 0; i < edges.length; i += 2) {
    spans.push([from, edges[i] ?? from]);
    from = edges[i + 1] ?? from;
  }
  spans.push([from, T.carLength / 2]);
  for (const side of [-1, 1]) {
    const z = side * (W - 0.07);
    for (const [a, b] of spans) {
      const left = a + 0.4;
      const right = b - 0.4;
      if (right - left < 0.3) continue;
      const mid = (left + right) / 2;
      add(
        parts,
        'rubber',
        tint(put(box(right - left + 0.06, 0.035, 0.03), { at: [mid, sill + 0.015, z] }), c.rubber),
        tint(put(box(right - left + 0.06, 0.035, 0.03), { at: [mid, head - 0.015, z] }), c.rubber),
        tint(
          put(box(0.035, head - sill, 0.03), { at: [left + 0.015, (sill + head) / 2, z] }),
          c.rubber,
        ),
        tint(
          put(box(0.035, head - sill, 0.03), { at: [right - 0.015, (sill + head) / 2, z] }),
          c.rubber,
        ),
      );
    }
    for (const x of edges) {
      add(
        parts,
        'rubber',
        tint(
          put(softBox(0.05, T.doorHeight, 0.05, 4), {
            at: [x, FLOOR + T.doorHeight / 2, side * (W - 0.08)],
          }),
          c.rubber,
        ),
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

/**
 * The kit in detail bands, each drawn for the cars near enough to need it.
 * `outside` is what a car shows from the platform (bogies, roof pods, door
 * surrounds, seals) and is drawn for every car in view. `inside` is the
 * cabin seen through the glass (lining, lit ceiling, cards, screens,
 * floor). `far` is the seats as plain blocks for a car across the station,
 * and `near` the rounded seats, poles, rails and buttons a rider sees; a car
 * draws one or the other, never both.
 */
export type CarriageBand = 'outside' | 'inside' | 'far' | 'near';

export const CARRIAGE_BANDS: readonly CarriageBand[] = ['outside', 'inside', 'far', 'near'];

/** The whole kit for one car, split into detail bands, and its straps apart. */
export function buildCarriageKit(adCount: number): {
  readonly bands: ReadonlyMap<CarriageBand, CarriageParts>;
  readonly straps: BufferGeometry;
} {
  const outside: CarriageParts = new Map();
  const inside: CarriageParts = new Map();
  const far: CarriageParts = new Map();
  const near: CarriageParts = new Map();
  const straps: BufferGeometry[] = [];
  benches(inside);
  ceiling(inside);
  coveCards(inside, adCount);
  floor(inside);
  seats(far, false);
  seats(near, true);
  poles(near, straps);
  buttons(near);
  seals(outside);
  bogies(outside);
  body(outside);
  const bands = new Map<CarriageBand, CarriageParts>([
    ['outside', outside],
    ['inside', inside],
    ['far', far],
    ['near', near],
  ]);
  return { bands, straps: join(straps.map((g) => (g.index === null ? g : g.toNonIndexed()))) };
}

/** One slot's parts as one geometry, or null if the slot is empty. */
export function joinedSlot(parts: CarriageParts, slot: CarriageSlot): BufferGeometry | null {
  const list = parts.get(slot);
  if (list === undefined || list.length === 0) return null;
  return join(list.map((g) => (g.index === null ? g : g.toNonIndexed())));
}
