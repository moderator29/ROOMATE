/**
 * The airliner cabin, modelled in code (AP-14).
 *
 * One row is built once, by material slot, and drawn `rows` times as
 * instances: six seats with headrest covers, seat-back screens, stowed
 * trays, pockets with a card and a magazine, belts lying on the cushions,
 * armrests with buttons, and the bins, service panel and windows above and
 * beside them. The shell (the sidewalls, ceiling, floor and bulkheads) is
 * built once for the whole length. What differs from row to row (bins that
 * stand open, the bin that will not shut, trays down with a cup, blinds,
 * lit reading lights, the trolley) is built apart, at its own row.
 *
 * The cabin's frame (`AIRLINER_CABIN`): x across, y up from the floor, z
 * along it with the nose at +z.
 */

import { BufferGeometry, PlaneGeometry } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {
  AIRLINER_CABIN as C,
  CABIN_ENTRY as E,
  ROOMATE_CABIN_BRAND as BRAND,
  SEATBELT_SIGN,
  cabinClassOf,
  cabinRowZ,
  cabinSeatX,
  type CabinId,
} from '@roomate/content';
import { blob, box, hoop, join, put, rod, softBox, tint } from '../../vehicles/build/geo.ts';
import { BULKHEAD_UV, COVER_UV, placardCell, type UvRect } from './cabinTextures.ts';

export type CabinSlot =
  | 'cloth'
  | 'cover'
  | 'brand'
  | 'plastic'
  | 'shell'
  | 'metal'
  | 'dark'
  | 'carpet'
  | 'screen'
  | 'sky'
  | 'lit'
  | 'path'
  | 'placard'
  | 'exit'
  | 'pool';

export type CabinParts = Map<CabinSlot, BufferGeometry[]>;

const K = C.colours;
/** The circle's middle above the floor, and its radius. */
const CENTRE_Y = C.floorBelowCentre;
const R = C.innerRadius;
/** Bin underside, the bins' aisle face, and the ceiling between them. */
const BIN_FOOT_Y = 1.62;
/* Over the aisle seat's outer half, as a seat is wide. */
const BIN_FACE_X = C.aisle / 2 + C.seatWidth * 1.05;
const CEILING_Y = 2.14;
/** The armrests' middle: their top is `armrestAbove` over the cushion. */
const ARM_Y = C.cushionY + C.armrestAbove - 0.03;
/** The cabin's ends: just ahead of the first row, just behind the last. */
export const CABIN_FRONT_Z = cabinRowZ(0) + 1.1;
export const CABIN_BACK_Z = cabinRowZ(C.rows - 1) - 0.7;

/**
 * A flat picture from ROOMATE's brand sheet: a plane `w` by `h` facing +z
 * (or -z), its texture coordinates squeezed into the sheet's `rect`.
 */
function brandDecal(
  w: number,
  h: number,
  rect: UvRect,
  at: readonly [number, number, number],
  facing: 1 | -1,
  tilt = 0,
): BufferGeometry {
  const plane = new PlaneGeometry(w, h);
  const uv = plane.getAttribute('uv');
  for (let i = 0; i < uv.count; i += 1) {
    uv.setXY(
      i,
      rect.u0 + uv.getX(i) * (rect.u1 - rect.u0),
      rect.v0 + uv.getY(i) * (rect.v1 - rect.v0),
    );
  }
  if (facing < 0) plane.rotateY(Math.PI);
  plane.rotateX(tilt);
  plane.translate(at[0], at[1], at[2]);
  return plane;
}

function add(parts: CabinParts, slot: CabinSlot, ...geometries: BufferGeometry[]): void {
  const list = parts.get(slot) ?? [];
  list.push(...geometries);
  parts.set(slot, list);
}

/** The sidewall's distance from the middle at a height above the floor. */
export function wallX(y: number): number {
  const up = y - CENTRE_Y;
  return Math.sqrt(Math.max(0, R * R - up * up));
}

/** A seat's parts across: the cushion and back between the armrests, the shell a little wider. */
const W = C.seatWidth;
const CUSHION_W = W - 0.03;
const CUSHION_DEPTH = C.cushionFrontAhead - C.cushionBackAhead;

/**
 * One seat, its back at `z`, facing the nose, in its class's own design.
 *
 * Economy: blue cloth, a plain cloth headrest cover. Comfort: a deeper
 * cloth, a cream cover with head wings and a footrest bar. Business: cream
 * leather on an indigo shell, a winged headrest with the small crown on its
 * cover (the only mark on any seat), a leg rest and a bigger screen. Seat
 * identity is the row placard over the aisle, never the headrest.
 */
function seat(parts: CabinParts, x: number, z: number, cls: CabinId): void {
  const business = cls === 'business';
  const comfort = cls === 'comfort';
  const cloth = business ? K.seatBusiness : comfort ? K.seatComfort : K.seat;
  const shellColour = business ? K.businessShell : K.plastic;
  const cushionH = business ? 0.15 : 0.11;
  add(
    parts,
    'cloth',
    tint(
      put(softBox(CUSHION_W, cushionH, CUSHION_DEPTH, 10), {
        at: [x, C.cushionY - 0.05, z + (C.cushionBackAhead + C.cushionFrontAhead) / 2],
      }),
      cloth,
    ),
    tint(
      put(softBox(CUSHION_W, 0.66, business ? 0.13 : 0.1, 10), {
        at: [x, (C.cushionY + C.backTopY) / 2 + 0.02, z],
        turn: [-0.12, 0, 0],
      }),
      cloth,
    ),
  );
  /* Seams down the back: two on economy cloth, a channel quilt on leather. */
  for (const dx of business ? [-0.15, -0.05, 0.05, 0.15] : [-0.11, 0.11]) {
    add(
      parts,
      'dark',
      tint(
        put(box(0.006, 0.5, 0.004), {
          at: [x + dx, (C.cushionY + C.backTopY) / 2 - 0.02, z + (business ? 0.068 : 0.053)],
          turn: [-0.12, 0, 0],
        }),
        business ? K.businessShell : K.dark,
      ),
    );
  }
  /* The headrest cover: plain cloth in the class's shade. */
  const coverColour = business ? K.headrestBusiness : comfort ? K.headrestComfort : K.headrest;
  const coverW = W * (business ? 0.7 : 0.62);
  add(
    parts,
    'cover',
    tint(
      put(softBox(coverW, business ? 0.2 : 0.17, 0.02, 6), {
        at: [x, C.backTopY - 0.1, z + (business ? 0.08 : 0.065)],
        turn: [-0.12, 0, 0],
      }),
      coverColour,
    ),
  );
  if (business || comfort) {
    /* Head wings either side, folded a little forward. */
    for (const side of [-1, 1]) {
      add(
        parts,
        'cloth',
        tint(
          put(softBox(0.06, 0.22, 0.1, 6), {
            at: [x + side * (coverW / 2 + 0.02), C.backTopY - 0.1, z + 0.05],
            turn: [-0.12, side * -0.35, 0],
          }),
          cloth,
        ),
      );
    }
  }
  if (business) {
    /* The one small crown, on the business cover only. */
    add(
      parts,
      'brand',
      brandDecal(0.07, 0.05, COVER_UV, [x, C.backTopY - 0.04, z + 0.092], 1, -0.12),
    );
    /* The leg rest folded under the cushion's front edge. */
    add(
      parts,
      'cloth',
      tint(
        put(softBox(CUSHION_W - 0.06, 0.26, 0.06, 8), {
          at: [x, C.cushionY - 0.2, z + C.cushionFrontAhead + 0.01],
          turn: [0.25, 0, 0],
        }),
        cloth,
      ),
    );
  }
  /* The back's moulded shell, with a screen, the stowed tray and its latch. */
  const backZ = z - 0.07;
  add(
    parts,
    'plastic',
    tint(
      put(softBox(W - 0.01, 0.72, 0.05, 8), {
        at: [x, (C.cushionY + C.backTopY) / 2 + 0.02, backZ],
        turn: [-0.12, 0, 0],
      }),
      shellColour,
    ),
    tint(put(softBox(W * 0.6, 0.26, 0.02, 6), { at: [x, 0.66, backZ - 0.045] }), shellColour),
    tint(
      put(softBox(W - 0.02, 0.05, CUSHION_DEPTH - 0.06, 6), {
        at: [x, C.cushionY - 0.13, z + (C.cushionBackAhead + C.cushionFrontAhead) / 2],
      }),
      K.dark,
    ),
  );
  const [sw, sh] = business ? [0.3, 0.19] : [0.22, 0.14];
  add(
    parts,
    'dark',
    /* The screen's bezel, and the seat pocket. */
    tint(
      put(box(sw + 0.03, sh + 0.03, 0.012), { at: [x, 0.97, backZ - 0.03], turn: [-0.12, 0, 0] }),
      K.dark,
    ),
    tint(put(softBox(W * 0.6, 0.17, 0.025, 4), { at: [x, 0.36, backZ - 0.035] }), K.dark),
    /* The two belt halves lying on the cushion. */
    tint(
      put(box(0.05, 0.006, 0.2), { at: [x - W * 0.18, C.cushionY + 0.006, z + 0.3] }),
      '#3a3f46',
    ),
    tint(
      put(box(0.05, 0.006, 0.2), { at: [x + W * 0.18, C.cushionY + 0.006, z + 0.3] }),
      '#3a3f46',
    ),
  );
  add(
    parts,
    'screen',
    put(box(sw, sh, 0.004), { at: [x, 0.97, backZ - 0.037], turn: [-0.12, 0, 0] }),
  );
  add(
    parts,
    'metal',
    /* The tray's latch, the belt's buckle, and the legs. */
    tint(put(box(0.05, 0.016, 0.012), { at: [x, 0.8, backZ - 0.05] }), K.metal),
    tint(put(softBox(0.07, 0.012, 0.05, 4), { at: [x, C.cushionY + 0.012, z + 0.3] }), K.metal),
    rod([x - W * 0.3, 0, z + 0.36], [x - W * 0.3, C.cushionY - 0.14, z + 0.32], 0.016, 8),
    rod([x + W * 0.3, 0, z + 0.06], [x + W * 0.3, C.cushionY - 0.14, z + 0.08], 0.016, 8),
  );
  if (comfort) {
    /* The footrest bar under the seat in front. */
    add(
      parts,
      'metal',
      rod([x - 0.2, 0.14, backZ - 0.12], [x + 0.2, 0.14, backZ - 0.12], 0.012, 8),
    );
  }
  /* The safety card and the magazine standing up out of the pocket. */
  add(
    parts,
    'cover',
    tint(put(box(0.12, 0.1, 0.004), { at: [x - 0.08, 0.47, backZ - 0.05] }), '#f2c75c'),
    tint(put(box(0.14, 0.08, 0.004), { at: [x + 0.07, 0.46, backZ - 0.045] }), '#33506b'),
  );
}

/** A flat pool of light, `w` by `d`, lying at height `y` (facing up, or down for the ceiling). */
function pool(
  w: number,
  d: number,
  at: readonly [number, number, number],
  turn: readonly [number, number, number],
): BufferGeometry {
  const plane = new PlaneGeometry(w, d);
  return put(plane, { at, turn });
}

/**
 * The cabin's light, as it falls: a down-light pool on the aisle floor at
 * every row, the cove's warm wash spreading over the ceiling either side,
 * and a soft glow on the sidewall over each window.
 */
function lightPools(parts: CabinParts, z: number): void {
  const mid = z + 0.3;
  add(parts, 'pool', pool(C.aisle + 0.3, 0.7, [0, 0.02, mid], [-Math.PI / 2, 0, 0]));
  for (const side of [1, -1]) {
    add(
      parts,
      'pool',
      pool(0.9, C.pitch * 1.3, [side * 0.55, CEILING_Y - 0.02, mid], [Math.PI / 2, 0, 0]),
    );
    const wx = wallX(1.4) - 0.06;
    add(
      parts,
      'pool',
      pool(
        C.pitch * 1.1,
        0.5,
        [side * wx, 1.4, mid],
        [0, side > 0 ? -Math.PI / 2 : Math.PI / 2, 0],
      ),
    );
  }
}

/** One row of a class: six seats, their armrests, and what is above and beside them. */
function row(parts: CabinParts, cls: CabinId): void {
  const z = cabinRowZ(0);
  for (let s = 0; s < 6; s += 1) seat(parts, cabinSeatX(s), z, cls);
  lightPools(parts, z);
  /* Armrests: four to a block, with the recline and call buttons on the aisle one. */
  for (const block of [1, -1]) {
    for (let k = 0; k <= 3; k += 1) {
      const x = block * (C.aisle / 2 + k * C.seatWidth);
      add(
        parts,
        'plastic',
        tint(put(softBox(0.05, 0.06, 0.42, 6), { at: [x, ARM_Y, z + 0.22] }), K.plastic),
        tint(
          put(softBox(0.04, ARM_Y - C.cushionY + 0.05, 0.06, 4), {
            at: [x, (ARM_Y + C.cushionY - 0.05) / 2, z + 0.06],
          }),
          K.plastic,
        ),
      );
      if (k === 0) {
        add(
          parts,
          'metal',
          tint(put(blob(0.018, 0.008, 0.018, 8, 4), { at: [x, ARM_Y + 0.035, z + 0.34] }), K.metal),
          tint(
            put(blob(0.018, 0.008, 0.018, 8, 4), { at: [x, ARM_Y + 0.035, z + 0.29] }),
            '#7fd0c8',
          ),
        );
      }
    }
  }
  const len = C.pitch - 0.004;
  const mid = z + 0.3;
  for (const side of [1, -1]) {
    /* The bin's body and the service panel under it: lights, gaspers, a call button. */
    /* From the bin's face out to the wall. */
    const binSpan = wallX(BIN_FOOT_Y) - BIN_FACE_X;
    const binX = side * (BIN_FACE_X + binSpan / 2);
    add(
      parts,
      'shell',
      tint(put(box(binSpan, 0.03, len), { at: [binX, BIN_FOOT_Y, mid] }), K.shell),
      tint(put(box(binSpan, 0.02, len), { at: [binX, C.binHingeY + 0.01, mid] }), K.shell),
    );
    for (let s = 0; s < 3; s += 1) {
      const x = side * (BIN_FACE_X + 0.12 + s * 0.2);
      add(
        parts,
        'plastic',
        tint(
          put(blob(0.03, 0.012, 0.03, 10, 4), { at: [x, BIN_FOOT_Y - 0.012, mid + 0.12] }),
          K.plastic,
        ),
        tint(
          put(hoop(0.026, 0.006, 12, 4), {
            at: [x, BIN_FOOT_Y - 0.016, mid - 0.06],
            turn: [Math.PI / 2, 0, 0],
          }),
          K.metal,
        ),
      );
    }
    add(
      parts,
      'dark',
      tint(
        put(box(0.08, 0.008, 0.05), { at: [side * (BIN_FACE_X + 0.68), BIN_FOOT_Y - 0.015, mid] }),
        K.dark,
      ),
    );
    /* The window: a moulded surround, the pane of sky behind it. */
    const wx = wallX(C.windowY) - 0.03;
    add(
      parts,
      'plastic',
      tint(
        put(softBox(0.05, C.windowSize[1] + 0.12, C.windowSize[0] + 0.12, 8), {
          at: [side * wx, C.windowY, mid],
        }),
        K.plastic,
      ),
    );
    add(
      parts,
      'sky',
      put(box(0.01, C.windowSize[1], C.windowSize[0]), {
        at: [side * (wx - 0.027), C.windowY, mid],
      }),
    );
  }
}

/** A polyline swept along the cabin: the sidewalls, as one lining each side. */
function sweep(points: readonly [number, number][], z0: number, z1: number): BufferGeometry[] {
  const out: BufferGeometry[] = [];
  for (let i = 0; i + 1 < points.length; i += 1) {
    const a = points[i];
    const b = points[i + 1];
    if (a === undefined || b === undefined) continue;
    const width = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const angle = Math.atan2(b[1] - a[1], b[0] - a[0]);
    out.push(
      put(box(width, 0.02, z0 - z1), {
        at: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (z0 + z1) / 2],
        turn: [0, 0, angle],
      }),
    );
  }
  return out;
}

/** The shell: sidewalls up to the bins, ceiling, floor, carpet and bulkheads. */
function shell(parts: CabinParts): void {
  const z0 = CABIN_FRONT_Z;
  const z1 = CABIN_BACK_Z;
  const length = z0 - z1;
  const midZ = (z0 + z1) / 2;
  for (const side of [1, -1]) {
    const points: [number, number][] = [];
    for (let k = 0; k <= 10; k += 1) {
      const y = (BIN_FOOT_Y * k) / 10;
      points.push([side * wallX(y), y]);
    }
    for (const piece of sweep(points, z0, z1)) add(parts, 'shell', tint(piece, K.shell));
    /* The bins' outer wall, up into the crown. */
    add(
      parts,
      'shell',
      tint(
        put(box(0.02, C.binHingeY - BIN_FOOT_Y + 0.1, length), {
          at: [side * wallX(BIN_FOOT_Y), (BIN_FOOT_Y + C.binHingeY) / 2, midZ],
        }),
        K.shell,
      ),
    );
    /* A lit cove along the top of the bins, washing the ceiling. */
    add(
      parts,
      'lit',
      put(box(0.06, 0.01, length - 0.4), {
        at: [side * (BIN_FACE_X - 0.02), C.binHingeY + 0.04, midZ],
      }),
    );
  }
  add(
    parts,
    'shell',
    tint(
      put(box(2 * BIN_FACE_X + 0.1, 0.03, length), { at: [0, CEILING_Y, midZ] }),
      C.mood.ceiling,
    ),
  );
  add(
    parts,
    'carpet',
    tint(put(box(2 * wallX(0), 0.02, length), { at: [0, -0.01, midZ] }), K.carpet),
    tint(put(box(C.aisle - 0.06, 0.024, length), { at: [0, -0.008, midZ] }), '#3e4753'),
  );
  for (const edge of [-1, 1]) {
    add(
      parts,
      'carpet',
      tint(
        put(box(0.03, 0.026, length), { at: [edge * (C.aisle / 2 - 0.03), -0.007, midZ] }),
        K.carpetStripe,
      ),
    );
  }
  /* Bulkheads at each end, each with a doorway through the middle. */
  for (const z of [z0, z1]) {
    for (const side of [1, -1]) {
      add(
        parts,
        'shell',
        tint(
          put(box(wallX(1) - 0.45, 2.2, 0.05), {
            at: [side * (0.45 + (wallX(1) - 0.45) / 2), 1.1, z],
          }),
          K.shell,
        ),
      );
    }
    add(parts, 'shell', tint(put(box(0.9, 0.2, 0.05), { at: [0, 2.04, z] }), K.shell));
    /* ROOMATE's panels either side of the doorway, on the forward bulkhead
       only, facing row 1: the cabin's one strong mark. */
    if (z !== z0) continue;
    const [pw, ph] = BRAND.bulkheadPanel;
    const facing = -1;
    for (const side of [1, -1]) {
      add(
        parts,
        'brand',
        brandDecal(
          pw,
          ph,
          BULKHEAD_UV,
          [side * (0.45 + (wallX(1) - 0.45) / 2), BRAND.bulkheadPanelY, z + facing * 0.03],
          facing,
        ),
      );
    }
  }
}

/**
 * Where the classes change, as row indices (0 first): the first comfort
 * row and the first economy row.
 */
const CLASS_BREAKS: readonly number[] = Array.from({ length: C.rows }, (_, r) => r).filter(
  (r) => r > 0 && cabinClassOf(r) !== cabinClassOf(r - 1),
);

/**
 * A class break: a low bulkhead wall over each seat block behind the last
 * row of the class ahead, with a rounded indigo post at the aisle end, a
 * capping rail and a literature pocket on its aft face. Nothing spans the
 * aisle: from the aisle a passenger looks over the walls down the cabin.
 */
function classBreak(parts: CabinParts, firstRow: number): void {
  const z = cabinRowZ(firstRow - 1) - 0.13;
  const inner = C.aisle / 2 + 0.05;
  const height = cabinClassOf(firstRow - 1) === 'business' ? 1.3 : 1.18;
  for (const side of [1, -1]) {
    const outer = wallX(height) - 0.04;
    const mid = side * (inner + (outer - inner) / 2);
    add(
      parts,
      'shell',
      tint(put(softBox(outer - inner, height, 0.07, 8), { at: [mid, height / 2, z] }), K.partition),
    );
    add(
      parts,
      'plastic',
      tint(
        put(softBox(outer - inner + 0.02, 0.05, 0.1, 6), { at: [mid, height + 0.02, z] }),
        K.curtain,
      ),
      /* The post at the aisle end, and the literature pocket on the aft face. */
      tint(
        put(softBox(0.07, height + 0.04, 0.1, 10, 2.4), {
          at: [side * inner, (height + 0.04) / 2, z],
        }),
        K.curtain,
      ),
      tint(
        put(softBox((outer - inner) * 0.5, 0.2, 0.03, 6), {
          at: [mid, 0.62, z - 0.05],
        }),
        K.dark,
      ),
    );
    /* A kick strip in brushed metal at the foot. */
    add(
      parts,
      'metal',
      tint(put(box(outer - inner, 0.06, 0.075), { at: [mid, 0.03, z] }), K.metal),
    );
  }
}

/** The floor path light: small lit marks along both aisle edges, every half metre. */
function pathLights(parts: CabinParts): void {
  for (let z = CABIN_FRONT_Z - 0.3; z > CABIN_BACK_Z + 0.2; z -= 0.5) {
    for (const side of [1, -1]) {
      add(
        parts,
        'path',
        put(box(0.02, 0.008, 0.12), { at: [side * (C.aisle / 2 - 0.04), 0.012, z] }),
      );
    }
  }
}

/** An EXIT sign hung over the aisle, lit both ways, with its box. */
function exitSign(parts: CabinParts, z: number, uv: UvRect): void {
  add(parts, 'dark', tint(put(box(0.36, 0.13, 0.05), { at: [0, CEILING_Y - 0.1, z] }), K.dark));
  for (const facing of [1, -1] as const) {
    add(parts, 'exit', brandDecal(0.32, 0.1, uv, [0, CEILING_Y - 0.1, z + facing * 0.027], facing));
  }
}

/**
 * The cabin's wayfinding: EXIT over the aisle at the front, over the
 * overwing exits and at the back, and a red-handled exit door in the wall
 * at each overwing exit row.
 */
function exits(parts: CabinParts): void {
  const full: UvRect = { u0: 0, u1: 1, v0: 0, v1: 1 };
  exitSign(parts, CABIN_FRONT_Z - 0.45, full);
  exitSign(parts, CABIN_BACK_Z + 0.45, full);
  const first = C.exitRows[0];
  exitSign(parts, cabinRowZ(first) + 0.62, full);
  for (const r of C.exitRows) {
    for (const side of [1, -1]) {
      const wx = wallX(C.windowY) - 0.035;
      add(
        parts,
        'plastic',
        tint(
          put(box(0.02, 1.0, 0.62), { at: [side * wx, C.windowY - 0.08, cabinRowZ(r) + 0.3] }),
          K.partition,
        ),
      );
      add(
        parts,
        'metal',
        tint(
          put(box(0.03, 0.04, 0.2), {
            at: [side * (wx - 0.02), C.windowY + 0.32, cabinRowZ(r) + 0.3],
          }),
          '#c8402e',
        ),
      );
    }
  }
}

/**
 * The row placards: one under each bin's aisle edge, its row number and its
 * three letters lit, each picking its own cell of the placard sheet
 * (`rowPlacardTexture`), as one geometry for the whole cabin.
 */
export function rowPlacards(): BufferGeometry {
  const [pw, ph] = C.rowPlacard;
  const pieces: BufferGeometry[] = [];
  for (let r = 0; r < C.rows; r += 1) {
    for (const side of [1, -1] as const) {
      const cell = placardCell(r, side);
      const plane = new PlaneGeometry(pw, ph);
      const uv = plane.getAttribute('uv');
      for (let i = 0; i < uv.count; i += 1) {
        uv.setXY(
          i,
          cell.u0 + uv.getX(i) * (cell.u1 - cell.u0),
          cell.v0 + uv.getY(i) * (cell.v1 - cell.v0),
        );
      }
      /* Facing the aisle from the bin's edge, a touch down towards a passenger. */
      plane.rotateX(0.35);
      plane.rotateY(side === 1 ? -Math.PI / 2 : Math.PI / 2);
      plane.translate(side * (BIN_FACE_X - 0.035), BIN_FOOT_Y - 0.05, cabinRowZ(r) + 0.42);
      pieces.push(plane);
    }
  }
  return mergeGeometries(pieces, false) ?? new BufferGeometry();
}

/** The placards' housings: a slim dark bar hung from each bin's foot. */
function placardHousings(parts: CabinParts): void {
  const [pw, ph] = C.rowPlacard;
  add(
    parts,
    'dark',
    tint(
      put(softBox(0.016, ph + 0.012, pw + 0.012, 4), {
        at: [BIN_FACE_X - 0.026, BIN_FOOT_Y - 0.05, cabinRowZ(0) + 0.42],
        turn: [0, 0, 0.35],
      }),
      K.placard,
    ),
    tint(
      put(softBox(0.016, ph + 0.012, pw + 0.012, 4), {
        at: [-(BIN_FACE_X - 0.026), BIN_FOOT_Y - 0.05, cabinRowZ(0) + 0.42],
        turn: [0, 0, -0.35],
      }),
      K.placard,
    ),
  );
}

/**
 * How bright the cabin is at `z`: full at the front, dimming gently to the
 * back, so the far end sits back in the frame instead of glaring flat.
 */
export function cabinFalloff(z: number): number {
  const t = Math.min(1, Math.max(0, (CABIN_FRONT_Z - z) / (CABIN_FRONT_Z - CABIN_BACK_Z)));
  return 1 - C.mood.falloff * t;
}

/** Darken the shell's vertex colours by `cabinFalloff` along the cabin. */
function falloff(parts: CabinParts): void {
  for (const list of parts.values()) {
    for (const geometry of list) {
      const colour = geometry.getAttribute('color');
      const position = geometry.getAttribute('position');
      if (colour === undefined) continue;
      for (let i = 0; i < colour.count; i += 1) {
        const k = cabinFalloff(position.getZ(i));
        colour.setXYZ(i, colour.getX(i) * k, colour.getY(i) * k, colour.getZ(i) * k);
      }
    }
  }
}

/** The cabin's classes, each with its row kit and the rows it is drawn at. */
export interface ClassKit {
  readonly cls: CabinId;
  readonly row: CabinParts;
  readonly rows: readonly number[];
}

/** The row kits by class (each drawn once per row of its class) and the shell (drawn once). */
export function buildCabinKit(): {
  readonly classes: readonly ClassKit[];
  readonly shell: CabinParts;
} {
  const classes = (['business', 'comfort', 'economy'] as const).map((cls): ClassKit => {
    const parts: CabinParts = new Map();
    row(parts, cls);
    placardHousings(parts);
    const rows = Array.from({ length: C.rows }, (_, r) => r).filter((r) => cabinClassOf(r) === cls);
    return { cls, row: parts, rows };
  });
  const shellParts: CabinParts = new Map();
  shell(shellParts);
  for (const r of CLASS_BREAKS) classBreak(shellParts, r);
  pathLights(shellParts);
  exits(shellParts);
  falloff(shellParts);
  return { classes: classes.filter((k) => k.rows.length > 0), shell: shellParts };
}

/** A bin door, built with its hinge at the origin and hanging down the aisle face. */
export function binLid(): BufferGeometry {
  return join([
    tint(
      put(softBox(0.03, C.binHingeY - BIN_FOOT_Y, C.pitch - 0.01, 8), {
        at: [0, -(C.binHingeY - BIN_FOOT_Y) / 2, 0],
      }),
      K.binLid,
    ),
    tint(
      put(box(0.012, 0.03, 0.18), { at: [-0.02, -(C.binHingeY - BIN_FOOT_Y) + 0.06, 0] }),
      K.metal,
    ),
  ]);
}

/** Where a bin's hinge is, for one side and row. */
export function binHinge(side: 1 | -1, rowIndex: number): [number, number, number] {
  return [side * BIN_FACE_X, C.binHingeY, cabinRowZ(rowIndex) + 0.3];
}

/** The cases jammed in an open bin, and the one hanging out of the stuck bin. */
export function binCases(side: 1 | -1, rowIndex: number, stuck: boolean): BufferGeometry {
  const [hx, , hz] = binHinge(side, rowIndex);
  const colours = ['#8a3b2e', '#33506b', '#5c6166', '#c9a046'];
  const pieces: BufferGeometry[] = [
    tint(
      put(box(wallX(BIN_FOOT_Y) - BIN_FACE_X - 0.02, 0.34, C.pitch - 0.02), {
        at: [hx + (side * (wallX(BIN_FOOT_Y) - BIN_FACE_X)) / 2, 1.8, hz],
      }),
      '#3b3f44',
    ),
  ];
  for (let k = 0; k < 2; k += 1) {
    pieces.push(
      tint(
        put(softBox(0.36, 0.24, 0.34, 8), {
          at: [hx + side * (0.25 + k * 0.03), 1.75 + k * 0.02, hz + (k === 0 ? 0.18 : -0.18)],
          turn: [0, 0, side * 0.1 * k],
        }),
        colours[(rowIndex + k) % colours.length] ?? '#5c6166',
      ),
    );
  }
  if (stuck) {
    /* The one that will not go in: a case standing half out over the aisle. */
    pieces.push(
      tint(
        put(softBox(0.36, 0.24, 0.42, 8), {
          at: [hx - side * 0.06, 1.78, hz],
          turn: [0, 0, side * 0.35],
        }),
        '#b4566a',
      ),
    );
  }
  return join(pieces);
}

/** A tray table down with a cup on it, for one row and seat. */
export function trayDown(rowIndex: number, seatIndex: number): BufferGeometry {
  const x = cabinSeatX(seatIndex);
  const z = cabinRowZ(rowIndex) + C.pitch - 0.35;
  return join([
    tint(put(softBox(0.38, 0.02, 0.26, 6), { at: [x, 0.7, z] }), K.plastic),
    tint(put(rod([x - 0.17, 0.69, z + 0.13], [x - 0.17, 0.69, z + 0.3], 0.008, 6), {}), K.metal),
    tint(put(rod([x + 0.17, 0.69, z + 0.13], [x + 0.17, 0.69, z + 0.3], 0.008, 6), {}), K.metal),
    tint(put(blob(0.035, 0.05, 0.035, 12, 6), { at: [x + 0.08, 0.76, z - 0.03] }), '#f4f2ec'),
    tint(put(box(0.12, 0.004, 0.09), { at: [x - 0.06, 0.712, z] }), '#ffffff'),
  ]);
}

/** The pool a lit reading light throws on its seat: on the lap and the cushion. */
export function readingPool(rowIndex: number, seatIndex: number): BufferGeometry {
  return pool(
    0.5,
    0.55,
    [cabinSeatX(seatIndex), C.cushionY + 0.09, cabinRowZ(rowIndex) + 0.36],
    [-Math.PI / 2, 0, 0],
  );
}

/** A lit reading light for one row and seat. */
export function readingLight(rowIndex: number, seatIndex: number): BufferGeometry {
  const side = seatIndex < 3 ? 1 : -1;
  const s = seatIndex < 3 ? 2 - seatIndex : seatIndex - 3;
  const x = side * (BIN_FACE_X + 0.12 + s * 0.2);
  return put(blob(0.026, 0.008, 0.026, 10, 4), {
    at: [x, BIN_FOOT_Y - 0.02, cabinRowZ(rowIndex) + 0.42],
  });
}

/** A window's blind, pulled down from its head by `share` of the window. */
export function blind(side: 1 | -1, rowIndex: number, share: number): BufferGeometry | null {
  if (share <= 0) return null;
  const h = C.windowSize[1] * share;
  const wx = wallX(C.windowY) - 0.03;
  return tint(
    put(box(0.006, h, C.windowSize[0] + 0.01), {
      at: [side * (wx - 0.022), C.windowY + C.windowSize[1] / 2 - h / 2, cabinRowZ(rowIndex) + 0.3],
    }),
    '#e8e4dc',
  );
}

/** The crew's trolley, standing in the aisle at a row, with drawers and a top. */
export function trolley(rowIndex: number): BufferGeometry {
  const z = cabinRowZ(rowIndex) + 0.3;
  const pieces: BufferGeometry[] = [
    tint(put(softBox(0.3, 0.98, 0.78, 8), { at: [0, 0.52, z] }), K.trolley),
    tint(put(softBox(0.32, 0.03, 0.8, 6), { at: [0, 1.02, z] }), K.dark),
  ];
  for (let d = 0; d < 4; d += 1) {
    pieces.push(
      tint(put(box(0.31, 0.012, 0.74), { at: [0, 0.2 + d * 0.22, z] }), '#9da1a6'),
      tint(put(box(0.04, 0.03, 0.12), { at: [0.16, 0.3 + d * 0.22, z + 0.3] }), K.metal),
    );
  }
  for (const [dx, dz] of [
    [-0.1, -0.32],
    [0.1, -0.32],
    [-0.1, 0.32],
    [0.1, 0.32],
  ] as const) {
    pieces.push(tint(put(blob(0.03, 0.03, 0.03, 8, 4), { at: [dx, 0.03, z + dz] }), K.dark));
  }
  /* Cups and a jug on the top. */
  pieces.push(
    tint(put(blob(0.05, 0.09, 0.05, 12, 6), { at: [0, 1.12, z + 0.2] }), K.metal),
    tint(put(blob(0.03, 0.04, 0.03, 10, 4), { at: [0.05, 1.07, z - 0.15] }), '#f4f2ec'),
    tint(put(blob(0.03, 0.04, 0.03, 10, 4), { at: [-0.05, 1.07, z - 0.22] }), '#f4f2ec'),
  );
  return join(pieces);
}

/** One slot's parts as one geometry, or null. */
export function joinedCabinSlot(parts: CabinParts, slot: CabinSlot): BufferGeometry | null {
  const list = parts.get(slot);
  if (list === undefined || list.length === 0) return null;
  return TEXTURED.has(slot) ? joinTextured(list) : join(list);
}

/** The slots drawn with a picture on them, which must keep their texture coordinates. */
const TEXTURED: ReadonlySet<CabinSlot> = new Set([
  'screen',
  'sky',
  'brand',
  'placard',
  'exit',
  'pool',
]);

/**
 * Merge pieces that carry a picture. `join` drops texture coordinates
 * (nothing else in the kit is textured), which left every window pane and
 * seat-back screen sampling one corner of its picture: a flat white pane.
 */
function joinTextured(list: readonly BufferGeometry[]): BufferGeometry {
  const pieces = list.map((piece) => {
    const flat = piece.index === null ? piece : piece.toNonIndexed();
    flat.deleteAttribute('color');
    if (flat.getAttribute('normal') === undefined) flat.computeVertexNormals();
    return flat;
  });
  return mergeGeometries(pieces, false) ?? new BufferGeometry();
}

/**
 * The way aboard: the entry ahead of the forward bulkhead, with the galley
 * across its front and the boarding door on the left, and the jet bridge
 * running out of the door. Plain shell, carpet and lit strips, like the cabin.
 */
export function buildEntryKit(): CabinParts {
  const parts: CabinParts = new Map();
  const z0 = CABIN_FRONT_Z;
  const z1 = z0 + E.lengthM;
  const midZ = (z0 + z1) / 2;
  const wall = wallX(1);
  const height = CEILING_Y;
  /* Floor, ceiling and the right-hand wall. */
  add(
    parts,
    'carpet',
    tint(put(box(2 * wall, 0.02, E.lengthM), { at: [0, -0.01, midZ] }), K.carpet),
  );
  add(
    parts,
    'shell',
    tint(put(box(2 * wall, 0.03, E.lengthM), { at: [0, height, midZ] }), K.shell),
    tint(put(box(0.04, height, E.lengthM), { at: [-wall, height / 2, midZ] }), K.shell),
  );
  /* The left wall, cut for the door, and the lintel over it. */
  const doorFront = E.doorZ + E.doorWidthM / 2;
  const doorBack = E.doorZ - E.doorWidthM / 2;
  add(
    parts,
    'shell',
    tint(
      put(box(0.04, height, doorBack - z0), { at: [wall, height / 2, (z0 + doorBack) / 2] }),
      K.shell,
    ),
    tint(
      put(box(0.04, height, z1 - doorFront), { at: [wall, height / 2, (doorFront + z1) / 2] }),
      K.shell,
    ),
    tint(
      put(box(0.04, height - E.doorHeightM, E.doorWidthM), {
        at: [wall, (height + E.doorHeightM) / 2, E.doorZ],
      }),
      K.shell,
    ),
  );
  /* The door's thick frame, and the door itself swung open against the fuselage, outside. */
  for (const dz of [-1, 1]) {
    add(
      parts,
      'plastic',
      tint(
        put(box(0.12, E.doorHeightM, 0.05), {
          at: [wall + 0.02, E.doorHeightM / 2, E.doorZ + dz * (E.doorWidthM / 2 + 0.02)],
        }),
        K.plastic,
      ),
    );
  }
  add(
    parts,
    'metal',
    tint(put(box(0.12, 0.012, E.doorWidthM), { at: [wall + 0.02, 0.006, E.doorZ] }), K.metal),
  );
  /* The galley across the front: cupboards, a worktop, the oven doors. */
  add(
    parts,
    'shell',
    tint(put(box(2 * wall, height, 0.05), { at: [0, height / 2, z1] }), E.galleyColour),
  );
  add(parts, 'metal', tint(put(box(1.6, 0.04, 0.5), { at: [-0.4, 1.0, z1 - 0.27] }), K.metal));
  for (let k = 0; k < 4; k += 1) {
    add(
      parts,
      'plastic',
      tint(
        put(softBox(0.38, 0.96, 0.46, 6), { at: [-1.05 + k * 0.4, 0.49, z1 - 0.26] }),
        K.trolley,
      ),
      tint(put(softBox(0.36, 0.5, 0.36, 6), { at: [-1.05 + k * 0.4, 1.55, z1 - 0.2] }), K.plastic),
      tint(put(box(0.12, 0.02, 0.02), { at: [-1.05 + k * 0.4, 0.9, z1 - 0.5] }), K.dark),
    );
  }
  add(parts, 'lit', put(box(2 * wall - 0.4, 0.01, 0.06), { at: [0, height - 0.04, midZ] }));
  /* The jet bridge: floor, walls and roof out from the door, lit along the roof. */
  const x0 = wall + 0.08;
  const x1 = x0 + E.bridgeLengthM;
  const bx = (x0 + x1) / 2;
  const half = E.bridgeWidthM / 2;
  add(
    parts,
    'carpet',
    tint(
      put(box(E.bridgeLengthM, 0.04, E.bridgeWidthM), { at: [bx, -0.02, E.doorZ] }),
      E.bridgeFloor,
    ),
  );
  add(
    parts,
    'shell',
    tint(
      put(box(E.bridgeLengthM, E.bridgeHeightM, 0.05), {
        at: [bx, E.bridgeHeightM / 2, E.doorZ + half],
      }),
      E.bridgeColour,
    ),
    tint(
      put(box(E.bridgeLengthM, E.bridgeHeightM, 0.05), {
        at: [bx, E.bridgeHeightM / 2, E.doorZ - half],
      }),
      E.bridgeColour,
    ),
    tint(
      put(box(E.bridgeLengthM, 0.05, E.bridgeWidthM), { at: [bx, E.bridgeHeightM, E.doorZ] }),
      E.bridgeColour,
    ),
    tint(
      put(box(0.05, E.bridgeHeightM, E.bridgeWidthM), { at: [x1, E.bridgeHeightM / 2, E.doorZ] }),
      E.bridgeColour,
    ),
  );
  for (let k = 0; k < 3; k += 1) {
    add(
      parts,
      'lit',
      put(box(0.9, 0.01, 0.12), {
        at: [x0 + 0.8 + k * 1.4, E.bridgeHeightM - 0.03, E.doorZ],
      }),
    );
  }
  /* The rubber bellows where the bridge meets the fuselage: a frame round the door. */
  const side = (E.bridgeWidthM - E.doorWidthM) / 2 + 0.06;
  for (const dz of [-1, 1]) {
    add(
      parts,
      'dark',
      tint(
        put(box(0.16, E.bridgeHeightM + 0.1, side), {
          at: [x0 + 0.02, E.bridgeHeightM / 2, E.doorZ + dz * (E.doorWidthM / 2 + side / 2)],
        }),
        '#3a3f46',
      ),
    );
  }
  add(
    parts,
    'dark',
    tint(
      put(box(0.16, E.bridgeHeightM + 0.1 - E.doorHeightM, E.doorWidthM), {
        at: [x0 + 0.02, (E.bridgeHeightM + 0.1 + E.doorHeightM) / 2, E.doorZ],
      }),
      '#3a3f46',
    ),
  );
  return parts;
}

/**
 * The seatbelt signs, as one geometry with picture coordinates: one over
 * the forward bulkhead door, facing down the cabin, and one under every
 * row's service panel each side, facing down at the seats.
 */
export function seatbeltSigns(): BufferGeometry {
  const [bw, bh] = SEATBELT_SIGN.bulkheadSize;
  const [rw, rh] = SEATBELT_SIGN.rowSize;
  const pieces: BufferGeometry[] = [];
  const over = new PlaneGeometry(bw, bh);
  over.rotateY(Math.PI);
  over.translate(0, 2.04, CABIN_FRONT_Z - 0.03);
  pieces.push(over);
  for (let r = 0; r < C.rows; r += 1) {
    for (const side of [1, -1]) {
      const sign = new PlaneGeometry(rw, rh);
      /* Face down, the figure reading the right way for the seat under it. */
      sign.rotateX(Math.PI / 2);
      sign.translate(side * (BIN_FACE_X + 0.5), BIN_FOOT_Y - 0.018, cabinRowZ(r) + 0.3);
      pieces.push(sign);
    }
  }
  return mergeGeometries(pieces, false) ?? new BufferGeometry();
}

/** A folded blanket on an empty seat's cushion and a pillow against its headrest. */
export function blanketAndPillow(rowIndex: number, seatIndex: number): BufferGeometry {
  const x = cabinSeatX(seatIndex);
  const z = cabinRowZ(rowIndex);
  const warm = rowIndex % 2 === 0;
  return join([
    tint(
      put(softBox(0.34, 0.05, 0.26, 8), {
        at: [x + 0.04, C.cushionY + 0.03, z + 0.36],
        turn: [0, 0.18, 0],
      }),
      warm ? K.curtain : '#8a6f5a',
    ),
    tint(
      put(softBox(0.3, 0.012, 0.24, 6), {
        at: [x + 0.04, C.cushionY + 0.058, z + 0.36],
        turn: [0, 0.18, 0],
      }),
      '#d9cdb6',
    ),
    tint(
      put(softBox(0.3, 0.18, 0.1, 10), {
        at: [x - 0.02, C.backTopY - 0.2, z + 0.12],
        turn: [-0.2, 0, 0.12],
      }),
      '#eeeae2',
    ),
  ]);
}
