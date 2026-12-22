/**
 * The shop behind the glass: a real room, three metres deep, with a floor, a
 * back wall, shelves with stock on them, a counter and lamps, seen through
 * the window from any side.
 *
 * The first kit shops had a painted card behind the pane, and from the
 * pavement it was a picture stuck on a wall: nothing in it moved against
 * anything else as you walked past. This moves, because it is there.
 *
 * It costs one draw call a tile and no light: every vertex carries its own
 * shade, worked out here once from the lamps in the ceiling, and is drawn in
 * the same unlit family as the kit's glow. Local metres as `kitBuilding.ts`:
 * x along the front, y up, z out to the street.
 */

import {
  BoxGeometry,
  BufferGeometry,
  Color,
  CylinderGeometry,
  Float32BufferAttribute,
  LatheGeometry,
  PlaneGeometry,
  SphereGeometry,
  Vector2,
} from 'three';
import { hash2 } from '../districts/noise.ts';
import { DISPLAYS } from './kitTextures.ts';

/** How deep a shop's room goes back from the glass, metres. */
export const ROOM_DEPTH = 3;

export interface ShopRoom {
  /** The room's sides, and the wall either side of the door. */
  readonly x0: number;
  readonly x1: number;
  readonly ceiling: number;
  /** The glass, and the back wall. */
  readonly front: number;
  readonly back: number;
  readonly door: number;
  readonly doorWidth: number;
  /** The top of the wall under the glass: what stands in the window stands on it. */
  readonly riser: number;
  readonly display: number;
  readonly seed: number;
  /** The shop's own colour, for its counter and its shelves' edges. */
  readonly paint: string;
  /** Seen from across the road: the same room and colours, its stock in blocks. */
  readonly plain?: boolean;
}

type V3 = readonly [number, number, number];

const held = new Map<string, Color>();
function col(hex: string): Color {
  const have = held.get(hex);
  if (have !== undefined) return have;
  const made = new Color(hex);
  held.set(hex, made);
  return made;
}

const smooth = (t: number): number => {
  const c = Math.min(1, Math.max(0, t));
  return c * c * (3 - 2 * c);
};

/** What a bulb gives and what the window gives, as shares of red, green and blue. */
const BULB = [1.08, 0.86, 0.58] as const;
const WINDOW = [0.96, 0.98, 1] as const;

/** A metre cube's corners, normals and triangles, and room to work one box out in. */
const CUBE = ((): {
  readonly at: ArrayLike<number>;
  readonly way: ArrayLike<number>;
  readonly index: ArrayLike<number>;
} => {
  const cube = new BoxGeometry(1, 1, 1);
  return {
    at: cube.getAttribute('position').array,
    way: cube.getAttribute('normal').array,
    index: cube.index?.array ?? [],
  };
})();
const BOX_AT = new Float32Array(CUBE.at.length);
const BOX_WAY = new Float32Array(CUBE.way.length);
const LIT = new Float32Array(3);

/** Builds one room, every piece already coloured and shaded. */
class Room {
  readonly lamps: V3[] = [];
  private turn = 0;
  /*
   * Every piece's corners, straight into one run. A shop is six hundred boxes,
   * and a geometry made, unshared, lit and merged for each was most of the
   * time a street took to build.
   */
  private readonly at: number[] = [];
  private readonly way: number[] = [];
  private readonly rgb: number[] = [];

  constructor(readonly room: ShopRoom) {
    const span = room.x1 - room.x0;
    const count = Math.max(2, Math.round(span / 1.9));
    for (let k = 0; k < count; k += 1) {
      this.lamps.push([
        room.x0 + (span * (k + 0.5)) / count,
        room.ceiling - 0.62,
        room.front - (room.front - room.back) * (k % 2 === 0 ? 0.36 : 0.56),
      ]);
    }
    /* One low over the till: whoever serves has a lit counter behind their dark head. */
    const till = tillOf(room);
    if (till !== null) this.lamps.push([till.x, 1.62, till.z + 0.1]);
  }

  get plain(): boolean {
    return this.room.plain === true;
  }

  roll(): number {
    this.turn += 1;
    return hash2(this.room.seed * 0.61 + this.turn * 1.7, this.turn * 3.13 + 2.2);
  }

  /** The room as one geometry. */
  finish(): BufferGeometry {
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new Float32BufferAttribute(this.at, 3));
    geometry.setAttribute('normal', new Float32BufferAttribute(this.way, 3));
    geometry.setAttribute('color', new Float32BufferAttribute(this.rgb, 3));
    return geometry;
  }

  /** How much light, red, green and blue, falls on a point facing (nx, ny, nz), into `LIT`. */
  private light(x: number, y: number, z: number, nx: number, ny: number, nz: number): void {
    const { room } = this;
    const deep = (room.front - z) / (room.front - room.back);
    /* Daylight and street light come in at the glass and fade toward the back. */
    let day = 0.2 + 0.07 * ny + 0.3 * smooth(1 - deep) * (0.6 + 0.4 * nz);
    let bulb = 0.07;
    for (const lamp of this.lamps) {
      const dx = lamp[0] - x;
      const dy = lamp[1] - y;
      const dz = lamp[2] - z;
      const d = Math.max(0.12, Math.sqrt(dx * dx + dy * dy + dz * dz));
      const face = (dx * nx + dy * ny + dz * nz) / d;
      bulb += (1.15 * Math.max(0, face * 0.7 + 0.3)) / (0.5 + d * d * 1.15);
    }
    /* Corners hold shade: at the floor, and where the walls meet. */
    const corner = Math.min(
      y - 0.02,
      (z - room.back) * 1.4,
      (x - room.x0) * 1.4,
      (room.x1 - x) * 1.4,
    );
    const shade = 0.62 + 0.38 * smooth(corner / 0.7);
    day *= shade;
    bulb = Math.min(1.25, bulb * shade);
    for (let k = 0; k < 3; k += 1)
      LIT[k] = Math.min(1.35, day * (WINDOW[k] ?? 1) + bulb * (BULB[k] ?? 1));
  }

  /** Lights a shape's corners once each and lays its triangles down. */
  private lay(
    corners: ArrayLike<number>,
    normals: ArrayLike<number>,
    index: ArrayLike<number> | null,
    colour: Color,
    glow: number,
  ): void {
    const count = corners.length / 3;
    const lit = new Float32Array(corners.length);
    for (let i = 0; i < count; i += 1) {
      const o = i * 3;
      if (glow > 0) LIT.fill(glow);
      else
        this.light(
          corners[o] ?? 0,
          corners[o + 1] ?? 0,
          corners[o + 2] ?? 0,
          normals[o] ?? 0,
          normals[o + 1] ?? 0,
          normals[o + 2] ?? 0,
        );
      lit[o] = colour.r * (LIT[0] ?? 0);
      lit[o + 1] = colour.g * (LIT[1] ?? 0);
      lit[o + 2] = colour.b * (LIT[2] ?? 0);
    }
    const uses = index === null ? count : index.length;
    for (let i = 0; i < uses; i += 1) {
      const o = (index === null ? i : (index[i] ?? 0)) * 3;
      for (let k = 0; k < 3; k += 1) {
        this.at.push(corners[o + k] ?? 0);
        this.way.push(normals[o + k] ?? 0);
        this.rgb.push(lit[o + k] ?? 0);
      }
    }
  }

  /** A shape in the room's own metres, painted and lit. */
  add(geometry: BufferGeometry, colour: Color, glow = 0): void {
    this.lay(
      geometry.getAttribute('position').array,
      geometry.getAttribute('normal').array,
      geometry.index?.array ?? null,
      colour,
      glow,
    );
    geometry.dispose();
  }

  box(at: V3, size: V3, colour: Color, turn = 0, tilt = 0, glow = 0): void {
    const ct = Math.cos(tilt);
    const st = Math.sin(tilt);
    const cy = Math.cos(turn);
    const sy = Math.sin(turn);
    /* Tipped about x, then turned about y, as `rotateX` and `rotateY` do. */
    for (let i = 0; i < CUBE.at.length; i += 3) {
      for (const [from, to, move] of [
        [CUBE.at, BOX_AT, true],
        [CUBE.way, BOX_WAY, false],
      ] as const) {
        const x = (from[i] ?? 0) * (move ? size[0] : 1);
        const y = (from[i + 1] ?? 0) * (move ? size[1] : 1);
        const z = (from[i + 2] ?? 0) * (move ? size[2] : 1);
        const z1 = y * st + z * ct;
        to[i] = x * cy + z1 * sy + (move ? at[0] : 0);
        to[i + 1] = y * ct - z * st + (move ? at[1] : 0);
        to[i + 2] = z1 * cy - x * sy + (move ? at[2] : 0);
      }
    }
    this.lay(BOX_AT, BOX_WAY, CUBE.index, colour, glow);
  }

  /** An upright cylinder on `at`; an `open` one is a band round something, with no ends. */
  tube(
    at: V3,
    r: number,
    h: number,
    colour: Color,
    sides = 8,
    top = r,
    glow = 0,
    open = false,
  ): void {
    const g = new CylinderGeometry(top, r, h, this.plain ? Math.min(sides, 5) : sides, 1, open);
    g.translate(at[0], at[1] + h / 2, at[2]);
    this.add(g, colour, glow);
  }

  ball(at: V3, r: number, colour: Color): void {
    /* The part of it that shows: a fruit in a crate has no underside to pay for. */
    const g = new SphereGeometry(r, 6, 2, 0, Math.PI * 2, 0, Math.PI * 0.56);
    g.translate(at[0], at[1], at[2]);
    this.add(g, colour);
  }
}

const FLOOR = ['#8a6a4a', '#a08a6c', '#6f5a48', '#b7a489'];
const WALL = ['#d9bd8e', '#a9b596', '#d6a67e', '#c98f6a', '#dcc49a'];
const WOOD = col('#9a7048');
const WOOD_DARK = col('#5b402c');
const IRON = col('#2d2a28');
const PAPER = col('#f4ecda');
const STOCK = [
  '#b5473c',
  '#3f6f80',
  '#e0b252',
  '#5f8a58',
  '#f0e2c4',
  '#44597c',
  '#d0834c',
  '#8c4f74',
];

function stock(roll: number): Color {
  return col(STOCK[Math.floor(roll * STOCK.length) % STOCK.length] ?? '#b5473c');
}

/** Floor, ceiling, two sides and a back wall with a painted dado. */
function shell(r: Room): void {
  const { x0, x1, ceiling, front, back, seed } = r.room;
  const span = x1 - x0;
  const deep = front - back;
  const mid = (x0 + x1) / 2;
  const wall = col(WALL[seed % WALL.length] ?? '#e6d3b0');
  const dado = wall.clone().multiplyScalar(0.58);
  const flat = (w: number, h: number, sx: number, sy: number): PlaneGeometry =>
    new PlaneGeometry(w, h, sx, sy);
  /* Fewer points to hang the light on when it is seen from across the road. */
  const fine = r.plain ? 0.5 : 1;
  const along = Math.max(3, Math.round((span / 0.7) * fine));
  /* Boards: each its own tone, running back from the street. */
  const boards = Math.max(4, Math.round((span / 0.34) * fine));
  r.box([mid, 0.055, (front + back) / 2], [span, 0.01, deep], IRON);
  const floor = col(FLOOR[seed % FLOOR.length] ?? '#8a6a4a');
  for (let k = 0; k < boards; k += 1) {
    const g = flat(span / boards - 0.012, deep, 1, r.plain ? 2 : 4);
    g.rotateX(-Math.PI / 2);
    g.translate(x0 + (span * (k + 0.5)) / boards, 0.07, (front + back) / 2);
    r.add(g, floor.clone().multiplyScalar(0.84 + r.roll() * 0.3));
  }
  const top = flat(span, deep, along, 4);
  top.rotateX(Math.PI / 2);
  top.translate(mid, ceiling, (front + back) / 2);
  r.add(top, col('#d9d0bf'));
  for (const [y0, y1, colour] of [
    [0.05, 0.95, dado],
    [0.95, ceiling, wall],
  ] as const) {
    const rows = r.plain ? (y0 < 0.5 ? 1 : 3) : y0 < 0.5 ? 2 : 5;
    const g = flat(span, y1 - y0, along, rows);
    g.translate(mid, (y0 + y1) / 2, back);
    r.add(g, colour);
    for (const side of [-1, 1] as const) {
      const s = flat(deep, y1 - y0, r.plain ? 3 : 5, rows);
      s.rotateY(side < 0 ? Math.PI / 2 : -Math.PI / 2);
      s.translate(side < 0 ? x0 : x1, (y0 + y1) / 2, (front + back) / 2);
      r.add(s, colour);
    }
  }
  r.box([mid, 0.96, back + 0.015], [span, 0.05, 0.03], WOOD);
  for (const lamp of r.lamps) {
    r.tube([lamp[0], lamp[1] + 0.12, lamp[2]], 0.009, ceiling - lamp[1] - 0.12, IRON, 5);
    r.tube([lamp[0], lamp[1] + 0.02, lamp[2]], 0.17, 0.12, col(r.room.paint), 12, 0.05);
    r.tube([lamp[0], lamp[1] - 0.025, lamp[2]], 0.075, 0.06, col('#fff1cf'), 8, 0.075, 1.5);
  }
}

/** Shelves on the back wall between two heights, `fill` putting stock on each. */
function shelves(
  r: Room,
  from: number,
  to: number,
  levels: readonly number[],
  fill: (x: number, y: number, z: number, level: number) => number,
): void {
  const { back } = r.room;
  const depth = 0.34;
  const width = to - from;
  if (width < 0.5) return;
  const z = back + depth / 2 + 0.01;
  const foot = levels[0] ?? 0.3;
  const head = (levels[levels.length - 1] ?? 1.8) + 0.42;
  const uprights = Math.max(1, Math.round(width / 1.15));
  for (let k = 0; k <= uprights; k += 1) {
    r.box(
      [from + (width * k) / uprights, (foot + head) / 2, z],
      [0.045, head - foot, depth],
      WOOD_DARK,
    );
  }
  r.box([(from + to) / 2, head, z + 0.025], [width + 0.08, 0.05, depth + 0.05], WOOD);
  levels.forEach((y, level) => {
    r.box([(from + to) / 2, y, z], [width, 0.035, depth], WOOD);
    if (r.plain) {
      const blocks = Math.max(1, Math.round(width / 0.62));
      for (let k = 0; k < blocks; k += 1) {
        const h = 0.15 + r.roll() * 0.13;
        r.box(
          [from + (width * (k + 0.5)) / blocks, y + 0.018 + h / 2, z + 0.03],
          [width / blocks - 0.05, h, 0.2],
          stock(r.roll()),
        );
      }
      return;
    }
    let x = from + 0.07;
    let guard = 0;
    while (x < to - 0.1 && guard < 90) {
      x += fill(x, y + 0.018, z + 0.03, level);
      guard += 1;
    }
  });
}

/** Where the shop's counter stands, for the ones that have one. */
function tillOf(
  room: ShopRoom,
): { readonly x: number; readonly z: number; readonly width: number } | null {
  if (room.display === DISPLAYS.grocer)
    return {
      x: (room.door + room.x1) / 2,
      z: room.back + 1,
      width: Math.min(1.9, room.x1 - room.door - 0.4),
    };
  if (room.display === DISPLAYS.cafe)
    return {
      x: (room.x0 + room.x1) / 2,
      z: room.back + 0.95,
      width: Math.min(3.4, (room.x1 - room.x0) * 0.62),
    };
  return null;
}

/** A counter with a panelled front, a top, and a till on it. */
function counter(r: Room, x: number, z: number, width: number): void {
  const paint = col(r.room.paint);
  r.box([x, 0.4, z], [width, 0.7, 0.46], paint);
  r.box([x, 0.77, z], [width + 0.1, 0.05, 0.56], WOOD);
  const panels = r.plain ? 0 : Math.max(2, Math.round(width / 0.5));
  for (let k = 0; k < panels; k += 1) {
    r.box(
      [x - width / 2 + (width * (k + 0.5)) / panels, 0.42, z + 0.238],
      [width / panels - 0.09, 0.5, 0.016],
      paint.clone().multiplyScalar(1.25),
    );
  }
  r.box([x + width * 0.3, 0.88, z], [0.26, 0.16, 0.22], IRON);
  r.box([x + width * 0.3, 1.0, z - 0.04], [0.2, 0.1, 0.03], PAPER, 0, -0.3);
}

/** A tailor's form on a stand, dressed: neck, shoulders, waist, a coat to the knee. */
function dressForm(r: Room, x: number, y: number, z: number, cloth: Color): void {
  r.tube([x, y, z], 0.13, 0.025, WOOD_DARK, 12);
  r.tube([x, y, z], 0.014, 0.3, IRON, 6);
  const coat = new LatheGeometry(
    [
      [0.2, 0.24],
      [0.175, 0.42],
      [0.118, 0.62],
      [0.14, 0.76],
      [0.165, 0.88],
      [0.12, 0.96],
      [0.05, 0.99],
    ].map(([w, h]) => new Vector2(w, h)),
    r.plain ? 6 : 14,
  );
  coat.scale(1, 1, 0.74);
  coat.translate(x, y, z);
  r.add(coat, cloth);
  r.tube([x, y + 0.97, z], 0.042, 0.09, PAPER, 8);
  r.ball([x, y + 1.08, z], 0.022, WOOD_DARK);
  /* A scarf or a belt, whichever the roll says. */
  const accent = stock(r.roll());
  if (r.roll() > 0.5) r.tube([x, y + 0.6, z], 0.128, 0.05, accent, 14, 0.124);
  else {
    r.tube([x, y + 0.93, z], 0.1, 0.07, accent, 12, 0.07);
    r.box([x + 0.05, y + 0.78, z + 0.118], [0.055, 0.26, 0.02], accent, 0, 0.08);
  }
}

/** A slatted crate tipped toward the glass, heaped with fruit. */
function crate(
  r: Room,
  x: number,
  y: number,
  z: number,
  w: number,
  fruit: Color,
  tilt = 0.34,
): void {
  const d = 0.36;
  r.box([x, y, z], [w, 0.02, d], WOOD, 0, tilt);
  for (const s of [-1, 1] as const) {
    r.box([x + (s * w) / 2, y + 0.06, z], [0.018, 0.12, d], WOOD, 0, tilt);
    r.box(
      [x, y + 0.055 - s * Math.sin(tilt) * (d / 2), z + (s * d * Math.cos(tilt)) / 2],
      [w, 0.1, 0.018],
      WOOD,
      0,
      tilt,
    );
  }
  if (r.plain) {
    r.box([x, y + 0.09, z], [w - 0.04, 0.06, d - 0.04], fruit, 0, tilt);
    return;
  }
  const across = Math.max(3, Math.round(w / 0.12));
  for (let row = 0; row < 3; row += 1) {
    for (let k = 0; k < across; k += 1) {
      const dz = -d / 2 + 0.07 + row * 0.11;
      const jitter = (r.roll() - 0.5) * 0.02;
      r.ball(
        [
          x - w / 2 + (w * (k + 0.5 + (row % 2) * 0.12)) / across + jitter,
          y + 0.085 - dz * Math.sin(tilt) + jitter,
          z + dz,
        ],
        0.062,
        fruit.clone().multiplyScalar(0.86 + r.roll() * 0.28),
      );
    }
  }
}

function books(r: Room, x: number, y: number, z: number, tall = 0.3): number {
  const w = 0.028 + r.roll() * 0.035;
  const h = tall * (0.62 + r.roll() * 0.36);
  r.box([x + w / 2, y + h / 2, z], [w, h, 0.2], stock(r.roll()));
  return w + 0.004 + (r.roll() > 0.93 ? 0.1 : 0);
}

function jars(r: Room, x: number, y: number, z: number): number {
  const kind = r.roll();
  const colour = stock(r.roll());
  if (kind < 0.4) {
    r.tube([x + 0.05, y, z], 0.05, 0.13, colour, 6);
    r.tube([x + 0.05, y + 0.04, z], 0.052, 0.055, PAPER, 6, 0.052, 0, true);
  } else if (kind < 0.75) {
    r.tube([x + 0.05, y, z], 0.04, 0.17, colour, 6, 0.036);
    r.tube([x + 0.05, y + 0.17, z], 0.016, 0.07, colour, 5, 0.016, 0, true);
  } else r.box([x + 0.06, y + 0.12, z], [0.12, 0.24, 0.1], colour);
  return 0.125 + (r.roll() > 0.85 ? 0.08 : 0);
}

/** The strips of window either side of the door, where the display stands. */
function windows(room: ShopRoom): readonly (readonly [number, number])[] {
  const half = room.doorWidth / 2 + 0.12;
  return (
    [
      [room.x0 + 0.12, room.door - half],
      [room.door + half, room.x1 - 0.12],
    ] as const
  ).filter(([a, b]) => b - a > 0.6);
}

/** The low stage behind the glass, level with the top of the stall riser. */
function stage(r: Room, a: number, b: number, deep: number): number {
  const y = Math.max(0.16, r.room.riser);
  r.box([(a + b) / 2, y / 2, r.room.front - deep / 2 - 0.05], [b - a, y, deep], WOOD);
  return y;
}

function clothesShop(r: Room): void {
  const { x0, x1, back, front } = r.room;
  /* A rail along the back with coats on hangers, folded stock over it. */
  const rail = 1.42;
  r.box([(x0 + x1) / 2, rail, back + 0.3], [x1 - x0 - 0.5, 0.025, 0.025], IRON);
  const count = Math.round((x1 - x0 - 0.8) / 0.13);
  for (let k = 0; k < count; k += 1) {
    if (r.roll() > 0.88 || (r.plain && k % 3 !== 1)) continue;
    const g = new BoxGeometry(r.plain ? 0.3 : 0.055, 0.62, 0.34);
    const at = g.getAttribute('position');
    for (let i = 0; i < at.count; i += 1) if (at.getY(i) > 0) at.setZ(i, at.getZ(i) * 0.62);
    g.computeVertexNormals();
    g.translate(x0 + 0.4 + k * 0.13, rail - 0.36, back + 0.3);
    r.add(g, stock(r.roll()));
  }
  shelves(r, x0 + 0.25, x1 - 0.25, [1.72], (x, y, z) => {
    const c = stock(r.roll());
    const high = 1 + Math.floor(r.roll() * 4);
    for (let k = 0; k < high; k += 1)
      r.box([x + 0.12, y + 0.03 + k * 0.055, z], [0.23, 0.05, 0.24], k % 2 === 0 ? c : PAPER);
    return 0.3;
  });
  for (const [a, b] of windows(r.room)) {
    const y = stage(r, a, b, 0.62);
    const forms = Math.max(1, Math.floor((b - a) / 0.72));
    for (let k = 0; k < forms; k += 1)
      dressForm(r, a + ((b - a) * (k + 0.5)) / forms, y, front - 0.38, stock(r.roll()));
  }
  /* A table of folded jumpers in the middle of the floor. */
  const tx = r.room.door;
  r.box([tx, 0.56, (front + back) / 2 - 0.3], [1.1, 0.05, 0.6], WOOD);
  for (const s of [-1, 1] as const)
    r.box([tx + s * 0.48, 0.3, (front + back) / 2 - 0.3], [0.06, 0.5, 0.5], WOOD_DARK);
  for (let k = 0; k < 4; k += 1)
    for (let j = 0; j < 3; j += 1)
      r.box(
        [tx - 0.39 + k * 0.26, 0.61 + j * 0.05, (front + back) / 2 - 0.3],
        [0.22, 0.046, 0.3],
        stock((k * 0.23 + j * 0.02 + r.room.seed * 0.1) % 1),
      );
}

const FRUIT = ['#d8412c', '#f09a26', '#8fbf3f', '#f2cf3e', '#7d3b6a', '#e8663a'];

function grocer(r: Room): void {
  const { x0, x1, front } = r.room;
  shelves(r, x0 + 0.15, x1 - 0.15, [0.95, 1.33, 1.71], (x, y, z) => jars(r, x, y, z));
  const till = tillOf(r.room);
  if (till !== null) counter(r, till.x, till.z, till.width);
  for (const [a, b] of windows(r.room)) {
    const y = stage(r, a, b, 0.42);
    const across = Math.max(1, Math.round((b - a) / 0.62));
    const w = (b - a) / across - 0.05;
    for (let k = 0; k < across; k += 1) {
      const x = a + ((b - a) * (k + 0.5)) / across;
      for (let row = 0; row < 2; row += 1) {
        const fruit = col(FRUIT[(k + row * 2 + r.room.seed) % FRUIT.length] ?? '#d8412c');
        crate(r, x, y + 0.12 + row * 0.26, front - 0.3 - row * 0.34, w, fruit);
      }
      r.box([x, y + 0.07, front - 0.09], [0.15, 0.1, 0.012], PAPER, 0, -0.18);
    }
  }
}

function cafe(r: Room): void {
  const { x0, x1, back, front, door } = r.room;
  const mid = (x0 + x1) / 2;
  const till = tillOf(r.room);
  if (till === null) return;
  const { width } = till;
  counter(r, mid, till.z, width);
  /* The machine, cups on it, a cake under glass, and the board over it all. */
  const steel = col('#c3c7ca');
  r.box([mid - width * 0.2, 0.98, back + 0.93], [0.56, 0.36, 0.36], steel);
  r.box([mid - width * 0.2, 0.93, back + 1.12], [0.46, 0.05, 0.05], IRON);
  for (let k = 0; k < 5; k += 1)
    r.tube([mid - width * 0.2 - 0.2 + k * 0.1, 1.16, back + 0.93], 0.034, 0.055, PAPER, 8, 0.042);
  r.tube([mid + 0.12, 0.8, back + 0.98], 0.13, 0.03, PAPER, 14);
  r.tube([mid + 0.12, 0.83, back + 0.98], 0.1, 0.09, col('#8a4b33'), 14);
  r.tube([mid + 0.12, 0.92, back + 0.98], 0.1, 0.025, col('#f3d9cf'), 14);
  r.box([mid, 1.78, back + 0.04], [width, 0.7, 0.05], col('#2a322f'));
  for (let c = 0; c < 3; c += 1)
    for (let k = 0; k < 5; k += 1)
      r.box(
        [mid - width * 0.33 + c * width * 0.33 - 0.05, 2.02 - k * 0.11, back + 0.07],
        [width * (0.16 + r.roll() * 0.08), 0.022, 0.006],
        PAPER,
      );
  /* A bar in the window with stools, and two small tables. */
  for (const [a, b] of windows(r.room)) {
    r.box([(a + b) / 2, 0.78, front - 0.24], [b - a, 0.045, 0.36], WOOD);
    const seats = Math.max(1, Math.round((b - a) / 0.62));
    for (let k = 0; k < seats; k += 1) {
      const x = a + ((b - a) * (k + 0.5)) / seats;
      r.tube([x, 0.08, front - 0.62], 0.13, 0.02, IRON, 10);
      r.tube([x, 0.08, front - 0.62], 0.02, 0.44, IRON, 6);
      r.tube([x, 0.5, front - 0.62], 0.15, 0.05, col(r.room.paint), 12);
      if (r.roll() > 0.4) {
        r.tube([x + 0.05, 0.803, front - 0.26], 0.07, 0.012, PAPER, 10);
        r.tube([x + 0.05, 0.815, front - 0.26], 0.034, 0.055, stock(r.roll()), 8, 0.042);
      }
    }
  }
  plant(r, door > mid ? x0 + 0.35 : x1 - 0.35, back + 0.4);
}

function plant(r: Room, x: number, z: number): void {
  r.tube([x, 0.07, z], 0.13, 0.26, col('#b9683f'), 10, 0.17);
  for (let k = 0; k < 9; k += 1) {
    const a = k * 2.4;
    const g = new SphereGeometry(0.15, 6, 4);
    g.scale(0.36, 1.5, 0.12);
    g.translate(0, 0.2, 0);
    g.rotateX(0.35 + (k % 3) * 0.22);
    g.rotateY(a);
    g.translate(x, 0.34 + (k % 3) * 0.1, z);
    r.add(g, col(k % 2 === 0 ? '#5c8f4e' : '#47763f'));
  }
}

function bookshop(r: Room): void {
  const { x0, x1, back, front } = r.room;
  shelves(r, x0 + 0.12, x1 - 0.12, [0.3, 0.72, 1.14, 1.56, 1.98], (x, y, z) => books(r, x, y, z));
  for (const [a, b] of windows(r.room)) {
    const y = stage(r, a, b, 0.6);
    const across = Math.max(2, Math.round((b - a) / (r.plain ? 0.5 : 0.3)));
    for (let k = 0; k < across; k += 1) {
      const x = a + ((b - a) * (k + 0.5)) / across;
      const up = k % 2 === 0 ? 0 : 0.2;
      if (up > 0) r.box([x, y + up / 2, front - 0.42], [0.26, up, 0.24], PAPER);
      const h = 0.26 + r.roll() * 0.08;
      const cover = stock(r.roll());
      r.box([x, y + up + h / 2 + 0.01, front - 0.36 - up * 0.3], [0.2, h, 0.03], cover, 0, -0.16);
      if (r.plain) continue;
      r.box(
        [x, y + up + h * 0.66, front - 0.338 - up * 0.3],
        [0.13, 0.045, 0.012],
        PAPER,
        0,
        -0.16,
      );
    }
  }
  /* Two tables of stacks down the middle. */
  for (const x of [x0 + (x1 - x0) * 0.32, x0 + (x1 - x0) * 0.68]) {
    r.box([x, 0.56, back + 1.35], [1, 0.05, 0.62], WOOD);
    for (const s of [-1, 1] as const)
      r.box([x + s * 0.44, 0.3, back + 1.35], [0.06, 0.5, 0.52], WOOD_DARK);
    for (let k = 0; k < 8; k += 1) {
      const high = 2 + Math.floor(r.roll() * 4);
      if (r.plain) {
        r.box(
          [x - 0.36 + (k % 4) * 0.24, 0.585 + high * 0.018, back + 1.2 + Math.floor(k / 4) * 0.3],
          [0.17, high * 0.036, 0.24],
          stock(r.roll()),
        );
        continue;
      }
      for (let j = 0; j < high; j += 1)
        r.box(
          [x - 0.36 + (k % 4) * 0.24, 0.603 + j * 0.036, back + 1.2 + Math.floor(k / 4) * 0.3],
          [0.17, 0.034, 0.24],
          stock(r.roll()),
          (r.roll() - 0.5) * 0.24,
        );
    }
  }
}

/** A tower's lobby: a stone wall, two lifts, a long desk, a painting and tall plants. */
function lobby(r: Room): void {
  const { x0, x1, ceiling, back } = r.room;
  const mid = (x0 + x1) / 2;
  const stone = col('#cfc3ad');
  const across = Math.max(3, Math.round((x1 - x0) / 1.5));
  for (let k = 0; k < across; k += 1)
    r.box(
      [x0 + ((x1 - x0) * (k + 0.5)) / across, ceiling / 2, back + 0.03],
      [(x1 - x0) / across - 0.03, ceiling - 0.2, 0.05],
      stone.clone().multiplyScalar(0.9 + r.roll() * 0.16),
    );
  const brass = col('#c9a35c');
  for (const s of [0, 1]) {
    const x = mid + (x1 - x0) * (0.2 + s * 0.17);
    r.box([x, 1.15, back + 0.08], [1.14, 2.24, 0.06], col('#6f6252'));
    for (const leaf of [-1, 1] as const)
      r.box([x + leaf * 0.25, 1.1, back + 0.12], [0.48, 2.08, 0.03], brass);
    r.box([x + 0.72, 1.05, back + 0.08], [0.06, 0.16, 0.03], PAPER, 0, 0, 1.2);
  }
  counter(r, mid - (x1 - x0) * 0.2, back + 1.2, Math.min(3, (x1 - x0) * 0.4));
  r.box([mid - (x1 - x0) * 0.2, ceiling * 0.58, back + 0.09], [2.1, 1.3, 0.05], col('#2f4a57'));
  r.box([mid - (x1 - x0) * 0.26, ceiling * 0.56, back + 0.13], [0.8, 0.7, 0.02], col('#d9803f'));
  r.box([mid - (x1 - x0) * 0.15, ceiling * 0.62, back + 0.14], [0.6, 0.5, 0.02], PAPER);
  plant(r, x0 + 0.45, back + 0.5);
  plant(r, x1 - 0.45, back + 0.5);
}

/** Builds the shop's room, as one geometry in local metres. */
export function buildShopRoom(room: ShopRoom): BufferGeometry {
  const r = new Room(room);
  shell(r);
  if (room.display === DISPLAYS.clothes) clothesShop(r);
  else if (room.display === DISPLAYS.grocer) grocer(r);
  else if (room.display === DISPLAYS.cafe) cafe(r);
  else if (room.display === DISPLAYS.lobby) lobby(r);
  else bookshop(r);
  return r.finish();
}
