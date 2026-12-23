/**
 * One building of a district kit, built into merged batches.
 *
 * A building here is a wall with depth, not a painted box: the panes sit
 * back behind masonry piers and spandrels, every window has a sill, a head
 * and a frame, the ground floor is a shopfront with pilasters, a stall
 * riser, mullioned glass, a door and a named board under a striped awning,
 * and the top is a cornice on dentils or a coped parapet with the roof's
 * own kit behind it. The style comes from the district's kit
 * (`@roomate/content` `DistrictKit`), so the same code is a brick walk-up on
 * Market Row and a stone podium on Tower Quay.
 *
 * Local metres: x across the front, y up, z out toward the street, with the
 * street face at z = depth / 2. Everything is merged per material
 * (`districts/batch.ts`): a street of these is nine draw calls.
 */

import {
  BufferAttribute,
  BufferGeometry,
  Color,
  ExtrudeGeometry,
  Shape,
  CylinderGeometry,
  ConeGeometry,
} from 'three';
import {
  KERB,
  WINDOW_LIGHT_LIFT_M,
  type DistrictKit,
  type KitBuildingStyle,
} from '@roomate/content';
import { Batch } from '../districts/batch.ts';
import { hash2 } from '../districts/noise.ts';
import type { LevelTile } from '../../render/levelTiles.ts';
import { buildShopRoom, ROOM_DEPTH, type ShopRoom } from './kitRoom.ts';
import { roomUv, shopUv, signUv, BANNER_SHAPE, bannerUv } from './kitTextures.ts';

export type KitKey =
  | 'brick'
  | 'render'
  | 'stone'
  | 'trim'
  | 'panes'
  | 'signs'
  | 'glow'
  /** The rooms behind the shop glass, lit where they were built (`kitRoom.ts`). */
  | 'room'
  /** What the sky leaves on the glass in front of them. */
  | 'glass'
  /** The light a home's window throws on the pavement at night. */
  | 'spill';

export const KIT_KEYS: readonly KitKey[] = [
  'brick',
  'render',
  'stone',
  'trim',
  'panes',
  'signs',
  'glow',
  'room',
  'glass',
  'spill',
];

export type KitBatches = Record<KitKey, Batch>;

export function kitBatches(): KitBatches {
  return {
    brick: new Batch(),
    render: new Batch(),
    stone: new Batch(),
    trim: new Batch(),
    panes: new Batch(),
    signs: new Batch(),
    glow: new Batch(),
    room: new Batch(),
    glass: new Batch(),
    spill: new Batch(),
  };
}

export interface KitShop {
  readonly name: string;
  /** The board on the district's sign sheet (`signSheet`). */
  readonly signSlot: number;
  /** Which display is behind the glass (`DISPLAYS`). */
  readonly display: number;
  /** The board's own colours, from the kit's signage. */
  readonly ground: string;
  readonly ink: string;
  /** What its awning says, as a place on the sign sheet, when it has an awning. */
  readonly sloganSlot?: number;
  /** Serves through its doorway: a counter stands across it, so no door leaf does. */
  readonly hatch?: boolean;
  /** Its banner on the sign sheet (`bannerUv`), hung out over the pavement at one end of the front. */
  readonly banner?: { readonly slot: number; readonly side: -1 | 1 };
}

export interface KitPlot {
  readonly id: string;
  /** Centre of the footprint, district metres. */
  readonly x: number;
  readonly z: number;
  readonly width: number;
  readonly depth: number;
  /** Radians about y the street face looks along (0 is +z). */
  readonly out: number;
  readonly storeys: number;
  readonly style: KitBuildingStyle;
  readonly seed: number;
  /** A trading ground floor, or null for a front door and windows. */
  readonly shop: KitShop | null;
  /** Where the door is, metres from the middle of the front. */
  readonly doorX: number;
  /** A name over a house door (`Number 14`), with its place on the sign sheet. */
  readonly plate?: { readonly signSlot: number };
  /** Which of the other three sides can be seen, and so get windows. */
  readonly flanks: { readonly left: boolean; readonly right: boolean; readonly back: boolean };
}

const colours = new Map<string, Color>();
function col(hex: string): Color {
  const held = colours.get(hex);
  if (held !== undefined) return held;
  const made = new Color(hex);
  colours.set(hex, made);
  return made;
}

function pick<T>(list: readonly T[], roll: number, fallback: T): T {
  return list[Math.floor(roll * list.length) % Math.max(1, list.length)] ?? fallback;
}

const ROOF = col('#55524c');
const METAL = col('#2c3033');
const PLANT = col('#8c9094');
const CREAM = col('#efe6d2');
const BRASS = col('#c9a24a');
const LEAF = col('#4f7d47');
const POT = col('#a8603f');
const EARTH = col('#3b2c21');
const LAMP = col('#fff0cf');

/** A window whose sill is lower than this lights the pavement in front of it, metres. */
const STREET_WINDOW_M = 2;

type V3 = readonly [number, number, number];

/** Puts local pieces into the batches at a plot's place and turn. */
class Site {
  private readonly cos: number;
  private readonly sin: number;

  constructor(
    private readonly batches: KitBatches,
    private readonly plot: KitPlot,
  ) {
    this.cos = Math.cos(plot.out);
    this.sin = Math.sin(plot.out);
  }

  private world(at: V3): [number, number, number] {
    return [
      this.plot.x + at[0] * this.cos + at[2] * this.sin,
      at[1],
      this.plot.z - at[0] * this.sin + at[2] * this.cos,
    ];
  }

  box(key: KitKey, at: V3, size: V3, colour: Color, tilt = 0): void {
    this.batches[key].box(this.world(at), size, colour, this.plot.out, tilt);
  }

  /** A flat picture facing out of the front, or turned by `turn` about y. */
  pane(
    key: KitKey,
    at: V3,
    width: number,
    height: number,
    uv: readonly [number, number, number, number],
    colour?: Color,
    turn = 0,
  ): void {
    this.batches[key].quad(this.world(at), width, height, this.plot.out + turn, uv, colour);
  }

  /** A geometry made in local metres. */
  add(key: KitKey, geometry: BufferGeometry, colour: Color): void {
    geometry.rotateY(this.plot.out);
    geometry.translate(this.plot.x, 0, this.plot.z);
    this.batches[key].add(geometry, colour);
  }

  /** A geometry in local metres that carries its own colours. */
  addPainted(key: KitKey, geometry: BufferGeometry): void {
    geometry.rotateY(this.plot.out);
    geometry.translate(this.plot.x, 0, this.plot.z);
    this.batches[key].addPainted(geometry);
  }
}

/**
 * One pane of clear glass: the sky lying along its top and a slanting streak
 * of the street, as light to add over the room behind. Nothing is blended by
 * depth, so panes never sort against each other.
 */
function glassPane(cx: number, cy: number, w: number, h: number, z: number): BufferGeometry {
  const x0 = cx - w / 2;
  const y0 = cy - h / 2;
  const position: number[] = [];
  const colour: number[] = [];
  const corner = (u: number, v: number, strength: number, lift: number): void => {
    position.push(x0 + u * w, y0 + v * h, z + lift);
    colour.push(0.62 * strength, 0.78 * strength, 0.95 * strength);
  };
  const quad = (list: readonly (readonly [number, number, number])[], lift: number): void => {
    for (const k of [0, 1, 2, 0, 2, 3]) {
      const [u, v, strength] = list[k] ?? [0, 0, 0];
      corner(u, v, strength, lift);
    }
  };
  quad(
    [
      [0, 0, 0.015],
      [1, 0, 0.015],
      [1, 1, 0.12],
      [0, 1, 0.12],
    ],
    0,
  );
  const lean = Math.min(0.42, (h / w) * 0.34);
  for (const [from, wide, strength] of [
    [0.12, 0.2, 0.11],
    [0.4, 0.07, 0.08],
  ] as const) {
    quad(
      [
        [from, 0, 0],
        [from + wide, 0, 0],
        [Math.min(1, from + wide + lean), 1, strength],
        [Math.min(1, from + lean), 1, strength],
      ],
      0.002,
    );
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(position), 3));
  g.setAttribute('color', new BufferAttribute(new Float32Array(colour), 3));
  g.computeVertexNormals();
  return g;
}

/** The masonry over an arched opening: a rectangle with a half ellipse cut from its foot. */
function archFill(width: number, rise: number, depth: number): BufferGeometry {
  const a = width / 2;
  const shape = new Shape();
  shape.moveTo(-a, 0);
  shape.lineTo(-a, rise);
  shape.lineTo(a, rise);
  shape.lineTo(a, 0);
  shape.absellipse(0, 0, a, rise * 0.88, 0, Math.PI, false);
  return new ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 8 });
}

interface Frame {
  readonly site: Site;
  readonly plot: KitPlot;
  readonly kit: DistrictKit;
  readonly wallKey: KitKey;
  readonly wall: Color;
  readonly trim: Color;
  readonly frame: Color;
  readonly full: boolean;
  /** Whether a shop's room goes in with its walls, or is drawn apart (`kitRoomLevels`). */
  readonly rooms: boolean;
  /** The street face, local z. */
  readonly zf: number;
}

/** The warm light of a lit room on the snow under its window: bright at the wall, wider and gone by the kerb. */
const SPILL = {
  y: KERB.height + WINDOW_LIGHT_LIFT_M,
  reach: 2.6,
  widen: 0.55,
  colour: '#ffb060',
} as const;

function windowSpill(cx: number, w: number, zf: number): BufferGeometry {
  const near = new Color(SPILL.colour);
  /* Across: soft at both edges and full between; out: three steps down to nothing. */
  const across = [-0.5, -0.32, 0.32, 0.5] as const;
  const out = [
    [0.05, 0.5],
    [0.9, 0.34],
    [1.8, 0.12],
    [SPILL.reach, 0],
  ] as const;
  const position: number[] = [];
  const colour: number[] = [];
  const corner = (i: number, j: number): void => {
    const [z, strength] = out[j] ?? [0, 0];
    const u = across[i] ?? 0;
    const lit = i === 0 || i === 3 ? 0 : strength;
    position.push(cx + u * w * (1 + (z / SPILL.reach) * SPILL.widen * 2), SPILL.y, zf + z);
    colour.push(near.r * lit, near.g * lit, near.b * lit);
  };
  for (let j = 0; j < out.length - 1; j += 1)
    for (let i = 0; i < across.length - 1; i += 1)
      for (const [a, b] of [
        [0, 0],
        [0, 1],
        [1, 1],
        [0, 0],
        [1, 1],
        [1, 0],
      ] as const)
        corner(i + a, j + b);
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(position), 3));
  g.setAttribute('color', new BufferAttribute(new Float32Array(colour), 3));
  g.computeVertexNormals();
  return g;
}

/** One window on the front: pane, frame, sill, head, and sometimes flowers. */
function frontWindow(f: Frame, cx: number, y: number, w: number, h: number, key: number): void {
  const { site, plot, kit } = f;
  const style = plot.style;
  const R = style.reveal;
  const lit = hash2(plot.seed + key * 7.13, key * 3.31 + 1) < kit.light.litShare;
  const room = Math.floor(hash2(plot.seed * 1.7 + key, 4.4) * 8);
  site.pane('panes', [cx, y + h / 2, f.zf - R + 0.03], w, h, roomUv(room, lit));
  if (lit && y < STREET_WINDOW_M) site.addPainted('spill', windowSpill(cx, w, f.zf));
  if (!f.full) return;
  const zb = f.zf - R + 0.065;
  const t = 0.055;
  site.box('trim', [cx - w / 2 + t / 2, y + h / 2, zb], [t, h, 0.07], f.frame);
  site.box('trim', [cx + w / 2 - t / 2, y + h / 2, zb], [t, h, 0.07], f.frame);
  site.box('trim', [cx, y + h - t / 2, zb], [w, t, 0.07], f.frame);
  site.box('trim', [cx, y + t / 2, zb], [w, t, 0.07], f.frame);
  if (style.window === 'sash' || style.window === 'arched') {
    site.box('trim', [cx, y + h * 0.5, zb], [w, 0.045, 0.08], f.frame);
    site.box('trim', [cx, y + h * 0.75, zb - 0.01], [0.03, h * 0.5, 0.05], f.frame);
  } else if (style.window === 'casement') {
    site.box('trim', [cx, y + h / 2, zb], [0.045, h, 0.08], f.frame);
    site.box('trim', [cx, y + h * 0.72, zb - 0.01], [w, 0.03, 0.05], f.frame);
  } else {
    const bars = Math.max(1, Math.round(w / 0.85) - 1);
    for (let k = 1; k <= bars; k++) {
      site.box(
        'trim',
        [cx - w / 2 + (w * k) / (bars + 1), y + h / 2, zb],
        [0.04, h, 0.08],
        f.frame,
      );
    }
  }
  /* The sill runs from the pane to past the wall's face; the head sits proud of it. */
  site.box('trim', [cx, y - 0.04, f.zf - R / 2 + 0.05], [w + 0.22, 0.08, R + 0.1], f.trim);
  if (style.window === 'arched') {
    const rise = w * 0.32;
    const fill = archFill(w, rise, R);
    fill.translate(cx, y + h - rise, f.zf - R);
    site.add(f.wallKey, fill, f.wall);
    site.box('trim', [cx, y + h + 0.05, f.zf + 0.025], [0.17, 0.26, 0.05], f.trim);
  } else {
    site.box('trim', [cx, y + h + 0.09, f.zf + 0.02], [w + 0.2, 0.18, 0.04], f.trim);
  }
  if (style.finish !== 'stone' && hash2(plot.seed + key * 2.9, 8.8) < 0.2) {
    site.box('trim', [cx, y + 0.06, f.zf + 0.12], [w * 0.92, 0.13, 0.17], POT);
    for (let k = 0; k < 4; k++) {
      const r = hash2(plot.seed + key + k, 12.5);
      site.box(
        'trim',
        [cx - w * 0.36 + (w * 0.72 * k) / 3, y + 0.17 + r * 0.05, f.zf + 0.12],
        [0.2, 0.14 + r * 0.08, 0.2],
        r > 0.6 ? col('#c9566a') : LEAF,
      );
    }
  }
}

/** One storey of the front above the ground floor: masonry round the windows, then the windows. */
function upperStorey(f: Frame, y0: number, level: number): void {
  const { site, plot } = f;
  const style = plot.style;
  const W = plot.width;
  const R = style.reveal;
  const bays = Math.max(1, Math.round(W / style.bay));
  const bw = W / bays;
  const w = Math.min(style.windowSize.width, bw - 0.5);
  const h = Math.min(style.windowSize.height, style.storey - 1);
  const sill = (style.storey - h) * 0.42;
  const zs = f.zf - R / 2;
  if (f.full) {
    site.box(f.wallKey, [0, y0 + sill / 2, zs], [W, sill, R], f.wall);
    const over = style.storey - sill - h;
    site.box(f.wallKey, [0, y0 + sill + h + over / 2, zs], [W, over, R], f.wall);
    for (let k = 0; k <= bays; k++) {
      const edge = k === 0 || k === bays;
      const pw = edge ? (bw - w) / 2 : bw - w;
      const cx = k === 0 ? -W / 2 + pw / 2 : k === bays ? W / 2 - pw / 2 : -W / 2 + k * bw;
      site.box(f.wallKey, [cx, y0 + sill + h / 2, zs], [pw, h, R], f.wall);
    }
    if (style.stringCourse) {
      site.box('trim', [0, y0, f.zf + 0.02], [W + 0.04, 0.14, 0.1], f.trim);
    }
  }
  for (let j = 0; j < bays; j++) {
    const cx = -W / 2 + (j + 0.5) * bw;
    frontWindow(f, cx, y0 + sill, w, h, level * 16 + j);
  }
  /* A balcony on some: a slab on brackets, a railing, a pot. */
  if (f.full && bays >= 2 && hash2(plot.seed + level * 5.3, 21.7) < style.balconies) {
    const j = Math.floor(hash2(plot.seed + level, 33.1) * bays);
    const cx = -W / 2 + (j + 0.5) * bw;
    const bwid = w + 0.9;
    const reach = 0.85;
    site.box('trim', [cx, y0 + sill - 0.14, f.zf + reach / 2], [bwid, 0.1, reach], f.trim);
    site.box('trim', [cx, y0 + sill + 0.82, f.zf + reach - 0.03], [bwid, 0.05, 0.05], METAL);
    for (const side of [-1, 1] as const) {
      site.box(
        'trim',
        [cx + (side * (bwid - 0.05)) / 2, y0 + sill + 0.82, f.zf + reach / 2],
        [0.05, 0.05, reach],
        METAL,
      );
      site.box(
        'trim',
        [cx + side * (bwid / 2 - 0.2), y0 + sill - 0.26, f.zf + reach * 0.4],
        [0.08, 0.16, reach * 0.7],
        f.trim,
      );
    }
    const bars = Math.round(bwid / 0.16);
    for (let k = 0; k <= bars; k++) {
      site.box(
        'trim',
        [cx - bwid / 2 + (bwid * k) / bars, y0 + sill + 0.36, f.zf + reach - 0.03],
        [0.022, 0.9, 0.022],
        METAL,
      );
    }
    site.box(
      'trim',
      [cx + bwid * 0.3, y0 + sill + 0.05, f.zf + reach * 0.55],
      [0.26, 0.26, 0.26],
      POT,
    );
    site.box(
      'trim',
      [cx + bwid * 0.3, y0 + sill + 0.36, f.zf + reach * 0.55],
      [0.34, 0.4, 0.34],
      LEAF,
    );
  }
}

/** A run of shop glass between two x: panes showing the shop, with mullions between. */
function glazing(f: Frame, x0: number, x1: number, y0: number, y1: number, display: number): void {
  const { site, plot } = f;
  const span = x1 - x0;
  if (span < 0.3) return;
  const h = y1 - y0;
  const panes = Math.max(1, Math.round(span / Math.min(1.7, Math.max(1.1, h * 0.7))));
  const pw = span / panes;
  const z = f.zf - plot.style.reveal + 0.03;
  for (let k = 0; k < panes; k++) {
    const cx = x0 + (k + 0.5) * pw;
    if (f.full) site.addPainted('glass', glassPane(cx, y0 + h / 2, pw, h, z));
    else site.pane('panes', [cx, y0 + h / 2, z], pw, h, shopUv(display));
    if (f.full && k > 0)
      site.box('trim', [x0 + k * pw, y0 + h / 2, z + 0.05], [0.06, h, 0.1], f.frame);
  }
  if (!f.full) return;
  site.box('trim', [x0 + span / 2, y1 - 0.04, z + 0.05], [span, 0.08, 0.1], f.frame);
  site.box('trim', [x0 + span / 2, y0 + 0.03, z + 0.05], [span, 0.06, 0.1], f.frame);
  site.box('trim', [x0 + 0.03, y0 + h / 2, z + 0.05], [0.06, h, 0.1], f.frame);
  site.box('trim', [x1 - 0.03, y0 + h / 2, z + 0.05], [0.06, h, 0.1], f.frame);
}

/** A door in the body's face: a leaf with a glazed upper half, a handle, a light over it. */
function door(f: Frame, dx: number, width: number, height: number, top: number): void {
  const { site, plot } = f;
  const z = f.zf - plot.style.reveal;
  const leaf = f.frame.clone().multiplyScalar(0.82);
  site.box('trim', [dx, height / 2, z + 0.04], [width, height, 0.07], leaf);
  site.pane(
    'panes',
    [dx, height * 0.64, z + 0.085],
    width * 0.62,
    height * 0.46,
    roomUv(Math.floor(Math.abs(plot.seed)), true),
  );
  if (top > height + 0.25) {
    site.pane(
      'panes',
      [dx, (height + top) / 2, z + 0.03],
      width,
      top - height - 0.08,
      roomUv(Math.floor(Math.abs(plot.seed)) + 2, true),
    );
  }
  if (!f.full) return;
  site.box('trim', [dx + width * 0.36, height * 0.47, z + 0.1], [0.04, 0.28, 0.05], BRASS);
  site.box('trim', [dx, height + 0.04, z + 0.06], [width + 0.12, 0.08, 0.12], f.frame);
  for (const side of [-1, 1] as const) {
    site.box(
      'trim',
      [dx + side * (width / 2 + 0.03), top / 2, z + 0.06],
      [0.07, top, 0.12],
      f.frame,
    );
  }
  /* A stone step up from the pavement. */
  site.box(
    'trim',
    [dx, 0.04, f.zf - plot.style.reveal / 2 + 0.06],
    [width + 0.3, 0.08, plot.style.reveal + 0.2],
    f.trim,
  );
}

/** The doorway of a shop that serves through it: its frame, the light over it, and nothing in it. */
function hatchway(f: Frame, dx: number, width: number, height: number, top: number): void {
  const { site, plot } = f;
  const z = f.zf - plot.style.reveal + 0.06;
  for (const side of [-1, 1] as const)
    site.box('trim', [dx + side * (width / 2 + 0.03), top / 2, z], [0.07, top, 0.12], f.frame);
  site.box('trim', [dx, height + 0.04, z], [width + 0.12, 0.08, 0.12], f.frame);
  if (top > height + 0.25)
    site.addPainted('glass', glassPane(dx, (height + top) / 2, width, top - height - 0.08, z));
}

/** A shop's door, seen through: stiles, rails and a kick panel round clear glass. */
function shopDoor(f: Frame, dx: number, width: number, height: number, top: number): void {
  if (!f.full) {
    door(f, dx, width, height, top);
    return;
  }
  if (f.plot.shop?.hatch === true) {
    hatchway(f, dx, width, height, top);
    return;
  }
  const { site, plot } = f;
  const z = f.zf - plot.style.reveal + 0.04;
  const leaf = f.frame.clone().multiplyScalar(0.82);
  const stile = 0.11;
  for (const side of [-1, 1] as const) {
    site.box(
      'trim',
      [dx + (side * (width - stile)) / 2, height / 2, z],
      [stile, height, 0.06],
      leaf,
    );
    site.box(
      'trim',
      [dx + side * (width / 2 + 0.03), top / 2, z + 0.02],
      [0.07, top, 0.12],
      f.frame,
    );
  }
  site.box('trim', [dx, 0.3, z], [width, 0.5, 0.06], leaf);
  site.box(
    'trim',
    [dx, 0.3, z + 0.036],
    [width - 0.34, 0.3, 0.02],
    leaf.clone().multiplyScalar(1.2),
  );
  site.box('trim', [dx, height - 0.07, z], [width, 0.14, 0.06], leaf);
  site.addPainted(
    'glass',
    glassPane(dx, (0.55 + height - 0.14) / 2, width - stile * 2, height - 0.69, z),
  );
  if (top > height + 0.25)
    site.addPainted('glass', glassPane(dx, (height + top) / 2, width, top - height - 0.08, z));
  /* A long pull, the head of the frame, an open card on the glass, a worn step. */
  site.box('trim', [dx + width * 0.36, 0.86, z + 0.07], [0.03, 0.42, 0.035], BRASS);
  site.box('trim', [dx, height + 0.04, z + 0.02], [width + 0.12, 0.08, 0.12], f.frame);
  site.box('trim', [dx - width * 0.08, height * 0.66, z + 0.012], [0.26, 0.17, 0.008], CREAM);
  site.box('trim', [dx - width * 0.08, height * 0.66, z + 0.018], [0.18, 0.05, 0.006], f.wall);
  site.box(
    'trim',
    [dx, 0.04, f.zf - plot.style.reveal / 2 + 0.06],
    [width + 0.3, 0.08, plot.style.reveal + 0.2],
    f.trim,
  );
}

/** How far out from the wall an awning hangs, metres. */
export const AWNING_REACH_M = 1.35;

/** Whether a shop has an awning, and what it takes up over the pavement, metres up from it: for the lens to keep out of. */
export function awningOf({ shop, style, seed }: KitPlot): {
  readonly from: number;
  readonly to: number;
} | null {
  if (shop === null || style.shopfront === 'lobby' || hash2(seed, 61.9) >= style.awnings)
    return null;
  const to = shopHead(style) + 0.02;
  return { from: to - 0.74, to };
}

/** A canvas awning in stripes, with its scalloped valance. */
function awning(f: Frame, width: number, y: number): void {
  const { site, plot } = f;
  const cloth = col(pick(plot.style.awningColours, hash2(plot.seed, 51.3), '#a8402f'));
  const reach = AWNING_REACH_M;
  const drop = 0.5;
  const length = Math.hypot(reach, drop);
  const tilt = Math.atan2(drop, reach);
  if (!f.full) {
    site.box('trim', [0, y - drop / 2, f.zf + reach / 2], [width, 0.04, length], cloth, tilt);
    return;
  }
  const strips = Math.max(4, Math.round(width / 0.36));
  const sw = width / strips;
  for (let k = 0; k < strips; k++) {
    const cx = -width / 2 + (k + 0.5) * sw;
    const c = k % 2 === 0 ? cloth : CREAM;
    site.box('trim', [cx, y - drop / 2, f.zf + reach / 2], [sw, 0.035, length], c, tilt);
    site.box(
      'trim',
      [cx, y - drop - (k % 2 === 0 ? 0.12 : 0.1), f.zf + reach],
      [sw, k % 2 === 0 ? 0.24 : 0.2, 0.025],
      c,
    );
  }
  /* A plain band across the valance, with the shop's line on it. */
  const slogan = plot.shop?.sloganSlot;
  if (slogan !== undefined) {
    const h = Math.min(0.21, (width - 0.4) / 16);
    site.pane('signs', [0, y - drop - 0.1, f.zf + reach + 0.018], h * 16, h, signUv(slogan));
  }
  for (const side of [-1, 1] as const) {
    /* A cheek of the same cloth closes each end, and an iron arm holds the front bar out. */
    const cheek = new Shape();
    cheek.moveTo(0, 0);
    cheek.lineTo(reach, -drop);
    cheek.lineTo(0, -drop);
    const cloak = new ExtrudeGeometry(cheek, { depth: 0.02, bevelEnabled: false });
    cloak.rotateY(-Math.PI / 2);
    cloak.translate(side * (width / 2 - 0.02) + 0.01, y - 0.01, f.zf);
    site.add('trim', cloak, cloth);
    site.box(
      'trim',
      [side * (width / 2 - 0.05), y - drop - 0.02, f.zf + reach / 2],
      [0.03, 0.03, reach],
      METAL,
    );
  }
  site.box('trim', [0, y - drop + 0.02, f.zf + reach - 0.02], [width, 0.035, 0.035], METAL);
}

/** Lamps on swan-neck arms over a board, each with a lit head. */
function boardLamps(f: Frame, width: number, y: number): void {
  if (!f.full) return;
  const count = Math.max(2, Math.round(width / 2.4));
  for (let k = 0; k < count; k++) {
    const cx = -width / 2 + (width * (k + 0.5)) / count;
    f.site.box('trim', [cx, y + 0.1, f.zf + 0.22], [0.03, 0.03, 0.44], METAL);
    f.site.box('trim', [cx, y + 0.03, f.zf + 0.44], [0.17, 0.1, 0.17], METAL);
    f.site.box('glow', [cx, y - 0.03, f.zf + 0.44], [0.11, 0.02, 0.11], LAMP);
  }
}

/** The room's own walls stand this far in from the masonry, so the two never fight. */
const SKIN = 0.02;

/** How far back a shop's room goes: less in a shallow building, which keeps a wall behind it. */
function roomDepth(plot: KitPlot): number {
  return Math.min(ROOM_DEPTH, plot.depth - plot.style.reveal - 0.8);
}

/** Where a shop's ceiling is: under the board its name is on. */
function shopHead(style: KitBuildingStyle): number {
  const board = style.shopfront === 'modern' ? 0.44 : style.shopfront === 'lobby' ? 0.7 : 0.62;
  return style.shopHeight - board - 0.12;
}

/**
 * A banner on an iron arm, square to the wall, so it is read by whoever walks
 * along the street: an awning's own line only faces the other pavement. Clear
 * of the awning's end, and of a raccoon's ears.
 */
function banner(f: Frame, slot: number, side: -1 | 1): void {
  const { site, plot } = f;
  const h = 1.42;
  const w = h * BANNER_SHAPE;
  const x = side * (plot.width / 2 - 0.13);
  const top = 3.36;
  const z = f.zf + 0.2 + w / 2;
  site.box('trim', [x, top + 0.03, f.zf + (w + 0.34) / 2], [0.035, 0.035, w + 0.34], METAL);
  if (f.full) site.box('trim', [x, top - h - 0.015, z], [0.03, 0.03, w + 0.04], METAL);
  for (const turn of [-Math.PI / 2, Math.PI / 2])
    site.pane(
      'signs',
      [x + Math.sign(turn) * 0.012, top - h / 2, z],
      w,
      h,
      bannerUv(slot),
      undefined,
      turn,
    );
}

/** The room behind a shop's glass, in the plot's own metres. */
function roomOf(plot: KitPlot, shop: KitShop, plain = false): ShopRoom {
  const style = plot.style;
  const cut = style.shopfront;
  const pil = cut === 'lobby' ? 0.7 : cut === 'modern' ? 0.3 : 0.42;
  const open = plot.width - pil * 2;
  const doorW = cut === 'lobby' ? 2.2 : 1.02;
  const front = plot.depth / 2 - style.reveal;
  return {
    x0: -open / 2 + SKIN,
    x1: open / 2 - SKIN,
    ceiling: shopHead(style) - SKIN,
    front,
    back: front - roomDepth(plot),
    door: Math.max(-open / 2 + doorW / 2 + 0.2, Math.min(open / 2 - doorW / 2 - 0.2, plot.doorX)),
    doorWidth: doorW,
    riser: cut === 'traditional' ? 0.44 : 0.14,
    display: shop.display,
    seed: plot.seed,
    paint: shop.ground,
    plain,
  };
}

/** A shop's room on its own, as built and plain, in the district's metres; null for a house. */
export function kitRoomLevels(plot: KitPlot): LevelTile | null {
  const { shop } = plot;
  if (shop === null) return null;
  const made = (plain: boolean): BufferGeometry => {
    const batches = kitBatches();
    const site = new Site(batches, plot);
    site.addPainted('room', buildShopRoom(roomOf(plot, shop, plain)));
    const geometry = batches.room.build() ?? new BufferGeometry();
    geometry.setIndex([...Array(geometry.getAttribute('position').count).keys()]);
    return geometry;
  };
  return { near: made(false), far: made(true) };
}

/** The ground floor when it trades. */
function shopfront(f: Frame, ground: number, shop: KitShop): void {
  const { site, plot } = f;
  const style = plot.style;
  const W = plot.width;
  const R = style.reveal;
  const cut = style.shopfront;
  const pil = cut === 'lobby' ? 0.7 : cut === 'modern' ? 0.3 : 0.42;
  const boardH = cut === 'modern' ? 0.44 : cut === 'lobby' ? 0.7 : 0.62;
  const head = shopHead(style);
  const open = W - pil * 2;
  const zs = f.zf - R / 2 + 0.04;
  const board = col(
    cut === 'lobby' || cut === 'arcade' ? pick(style.trims, 0, '#e6dccb') : shop.ground,
  );
  /* Pilasters either end, on bases, under caps. */
  for (const side of [-1, 1] as const) {
    const cx = side * (W / 2 - pil / 2);
    site.box(
      cut === 'lobby' || cut === 'arcade' ? f.wallKey : 'trim',
      [cx, ground / 2, zs],
      [pil, ground, R + 0.08],
      cut === 'lobby' || cut === 'arcade' ? f.wall : f.trim,
    );
    if (f.full) {
      site.box('trim', [cx, 0.22, zs + 0.03], [pil + 0.08, 0.44, R + 0.14], f.trim);
      site.box('trim', [cx, head + 0.05, zs + 0.03], [pil + 0.1, 0.1, R + 0.16], f.trim);
    }
  }
  /* The board the name is on, its cornice, and the name. */
  site.box('trim', [0, head + boardH / 2, f.zf - R / 2 + 0.05], [open, boardH, R + 0.1], board);
  site.box('trim', [0, ground - 0.06, f.zf - R / 2 + 0.1], [W + 0.1, 0.12, R + 0.26], f.trim);
  const signH = Math.min(boardH - 0.14, (open - 0.3) / 16);
  site.pane(
    'signs',
    [0, head + boardH / 2, f.zf + 0.108],
    signH * 16,
    signH,
    signUv(shop.signSlot),
  );
  const doorW = cut === 'lobby' ? 2.2 : 1.02;
  const doorH = cut === 'lobby' ? 2.6 : 2.12;
  const dx = Math.max(
    -open / 2 + doorW / 2 + 0.2,
    Math.min(open / 2 - doorW / 2 - 0.2, plot.doorX),
  );
  const riser = cut === 'traditional' ? 0.44 : 0.14;
  if (f.full) {
    const front = f.zf - R;
    const back = front - roomDepth(plot);
    /* The wall round the room: behind it, and up to its two sides. */
    site.box(
      f.wallKey,
      [0, head / 2, (back - SKIN - plot.depth / 2) / 2],
      [W, head, back - SKIN + plot.depth / 2],
      f.wall,
    );
    for (const side of [-1, 1] as const)
      site.box(
        f.wallKey,
        [side * (W / 2 - pil / 2), head / 2, (front + back) / 2],
        [pil, head, front - back],
        f.wall,
      );
    if (f.rooms) site.addPainted('room', buildShopRoom(roomOf(plot, shop)));
  }
  if (cut === 'arcade') {
    /* Arches on piers, the glass behind them. */
    const bays = Math.max(1, Math.round(open / style.bay));
    const bw = open / bays;
    const doorBay = Math.min(bays - 1, Math.max(0, Math.floor((dx + open / 2) / bw)));
    for (let j = 0; j < bays; j++) {
      const cx = -open / 2 + (j + 0.5) * bw;
      const inner = bw - 0.5;
      if (j > 0)
        site.box(f.wallKey, [-open / 2 + j * bw, head / 2, zs], [0.5, head, R + 0.08], f.wall);
      if (f.full) {
        const fill = archFill(inner, inner * 0.36, R + 0.08);
        fill.translate(cx, head - inner * 0.36, f.zf - R);
        site.add(f.wallKey, fill, f.wall);
      }
      if (j === doorBay) {
        shopDoor(f, cx, Math.min(doorW, inner - 0.5), doorH, head);
        glazing(
          f,
          cx - inner / 2,
          cx - Math.min(doorW, inner - 0.5) / 2 - 0.06,
          riser,
          head,
          shop.display,
        );
        glazing(
          f,
          cx + Math.min(doorW, inner - 0.5) / 2 + 0.06,
          cx + inner / 2,
          riser,
          head,
          shop.display,
        );
      } else glazing(f, cx - inner / 2, cx + inner / 2, riser, head, shop.display);
    }
  } else {
    const left = -open / 2;
    const right = open / 2;
    shopDoor(f, dx, doorW, doorH, head);
    if (cut === 'lobby') {
      /* A second leaf's worth of brass, and a canopy with lights under it. */
      site.box('trim', [dx, doorH / 2, f.zf - R + 0.09], [0.05, doorH, 0.04], f.frame);
      site.box('trim', [dx, doorH + 0.5, f.zf + 0.9], [doorW + 2, 0.16, 2.1], METAL);
      site.box('glow', [dx, doorH + 0.41, f.zf + 0.9], [doorW + 1.4, 0.02, 1.5], LAMP);
    }
    glazing(f, left, dx - doorW / 2 - 0.07, riser, head, shop.display);
    glazing(f, dx + doorW / 2 + 0.07, right, riser, head, shop.display);
    /* The stall riser under the glass, panelled. */
    for (const [a, b] of [
      [left, dx - doorW / 2 - 0.07],
      [dx + doorW / 2 + 0.07, right],
    ] as const) {
      if (b - a < 0.3) continue;
      site.box(
        'trim',
        [(a + b) / 2, riser / 2, zs - 0.02],
        [b - a, riser, R + 0.04],
        cut === 'traditional' ? board : f.trim,
      );
      if (f.full && cut === 'traditional') {
        const panels = Math.max(1, Math.round((b - a) / 1.1));
        for (let k = 0; k < panels; k++) {
          const cx = a + ((b - a) * (k + 0.5)) / panels;
          site.box(
            'trim',
            [cx, riser / 2, f.zf + 0.045],
            [(b - a) / panels - 0.16, riser - 0.16, 0.02],
            board.clone().multiplyScalar(1.18),
          );
        }
      }
    }
  }
  if (awningOf(plot) !== null) awning(f, open + 0.16, head + 0.02);
  else boardLamps(f, open, ground + 0.12);
  if (shop.banner !== undefined) banner(f, shop.banner.slot, shop.banner.side);
  /* A hanging sign out from one pilaster on some. */
  if (f.full && shop.banner === undefined && cut !== 'lobby' && hash2(plot.seed, 77.7) < 0.45) {
    const cx = W / 2 - pil / 2;
    site.box('trim', [cx, ground + 1.5, f.zf + 0.42], [0.03, 0.03, 0.84], METAL);
    site.box('trim', [cx, ground + 1.1, f.zf + 0.5], [0.05, 0.62, 0.62], board);
    site.box('trim', [cx, ground + 1.1, f.zf + 0.5], [0.07, 0.3, 0.3], col(shop.ink));
  }
}

/** The ground floor of a house: windows either side of a front door with a hood. */
function houseFront(f: Frame, ground: number): void {
  const { site, plot } = f;
  const style = plot.style;
  const W = plot.width;
  const R = style.reveal;
  const bays = Math.max(1, Math.round(W / style.bay));
  const bw = W / bays;
  const w = Math.min(style.windowSize.width, bw - 0.5);
  const h = Math.min(style.windowSize.height, ground - 1.25);
  const sill = 0.95;
  const zs = f.zf - R / 2;
  const doorBay = Math.min(bays - 1, Math.max(0, Math.floor((plot.doorX + W / 2) / bw)));
  const dx = -W / 2 + (doorBay + 0.5) * bw;
  const doorW = Math.min(1.25, bw - 0.6);
  const doorH = 2.25;
  if (f.full) {
    /* Every opening along the front: the door, and a window in each other bay. */
    const openings: (readonly [number, number])[] = [];
    for (let j = 0; j < bays; j++) {
      const cx = -W / 2 + (j + 0.5) * bw;
      const half = (j === doorBay ? doorW : w) / 2;
      openings.push([cx - half, cx + half]);
    }
    const between = (
      list: readonly (readonly [number, number])[],
    ): (readonly [number, number])[] => {
      const out: (readonly [number, number])[] = [];
      let from = -W / 2;
      for (const [a0, a1] of list) {
        if (a0 - from > 0.01) out.push([from, a0]);
        from = a1;
      }
      if (W / 2 - from > 0.01) out.push([from, W / 2]);
      return out;
    };
    const doorOnly = openings.filter((_, j) => j === doorBay);
    const plinth = f.trim.clone().multiplyScalar(0.8);
    /* A darker plinth course and the wall under the sills, broken only by the door. */
    for (const [x0, x1] of between(doorOnly)) {
      site.box('trim', [(x0 + x1) / 2, 0.3, zs + 0.03], [x1 - x0, 0.6, R + 0.06], plinth);
      site.box(f.wallKey, [(x0 + x1) / 2, (0.6 + sill) / 2, zs], [x1 - x0, sill - 0.6, R], f.wall);
    }
    for (const [x0, x1] of between(openings)) {
      site.box(f.wallKey, [(x0 + x1) / 2, sill + h / 2, zs], [x1 - x0, h, R], f.wall);
    }
    const over = ground - sill - h;
    site.box(f.wallKey, [0, sill + h + over / 2, zs], [W, over, R], f.wall);
    site.box('trim', [0, ground, f.zf + 0.02], [W + 0.04, 0.16, 0.1], f.trim);
  }
  for (let j = 0; j < bays; j++) {
    if (j === doorBay) continue;
    frontWindow(f, -W / 2 + (j + 0.5) * bw, sill, w, h, 900 + j);
  }
  door(f, dx, doorW - 0.14, doorH, sill + h);
  if (!f.full) return;
  /* A surround either side of the door, and a hood on brackets with a light under it. */
  for (const side of [-1, 1] as const) {
    site.box(
      'trim',
      [dx + side * (doorW / 2 + 0.1), (sill + h) / 2 + 0.1, f.zf + 0.04],
      [0.26, sill + h + 0.2, 0.14],
      f.trim,
    );
    site.box(
      'trim',
      [dx + side * (doorW / 2 + 0.1), sill + h + 0.42, f.zf + 0.3],
      [0.14, 0.3, 0.5],
      f.trim,
    );
  }
  site.box('trim', [dx, sill + h + 0.62, f.zf + 0.34], [doorW + 0.9, 0.14, 0.8], f.trim);
  site.box('glow', [dx, sill + h + 0.54, f.zf + 0.4], [0.5, 0.02, 0.3], LAMP);
  if (plot.plate !== undefined) {
    site.pane('signs', [dx, sill + h + 0.26, f.zf + 0.125], 2.4, 0.15, signUv(plot.plate.signSlot));
  }
  /* Two steps and a pair of clipped shrubs in pots. */
  site.box('trim', [dx, 0.07, f.zf + 0.3], [doorW + 0.7, 0.14, 0.6], f.trim);
  for (const side of [-1, 1] as const) {
    pottedEvergreen(f, dx + side * (doorW / 2 + 0.55), f.zf + 0.32, side);
  }
}

/**
 * A clipped evergreen in a clay pot: a rimmed, tapered pot, earth, and a cone
 * of sprigs in a few greens. It was two boxes, one on the other, and
 * read as crates.
 */
function pottedEvergreen(f: Frame, x: number, z: number, seed: number): void {
  const { site } = f;
  const pot = (r: number, top: number, h: number, y: number, colour: Color): void => {
    const g = new CylinderGeometry(top, r, h, 12);
    g.translate(x, y + h / 2, z);
    site.add('trim', g, colour);
  };
  pot(0.15, 0.2, 0.34, 0, POT);
  pot(0.225, 0.225, 0.06, 0.33, POT.clone().multiplyScalar(1.12));
  pot(0.18, 0.18, 0.02, 0.38, EARTH);
  /* Sprigs, thin and pointed, each growing out and up from the stem: it stands beside the first view. */
  const sprigs = 190;
  for (let k = 0; k < sprigs; k += 1) {
    const up = (k + 0.5) / sprigs;
    const turn = k * 2.39996 + seed;
    const out = 0.215 * (1 - up) ** 0.75 + 0.012;
    const long = 0.13 - up * 0.04;
    const g = new ConeGeometry(0.03, long, 4, 1, true);
    g.translate(0, long / 2, 0);
    g.rotateX(1.05 - up * 0.75);
    g.rotateY(turn);
    g.translate(x + Math.sin(turn) * out * 0.72, 0.42 + up * 0.72, z + Math.cos(turn) * out * 0.72);
    site.add('trim', g, LEAF.clone().multiplyScalar(0.5 + ((k * 7) % 6) * 0.1));
  }
  /* The dark inside it, so nothing shows through. */
  const heart = new ConeGeometry(0.17, 0.78, 9, 1, true);
  heart.translate(x, 0.79, z);
  site.add('trim', heart, LEAF.clone().multiplyScalar(0.32));
}

/** Plain windows on a side the street does not face: a pane, a sill and a head. */
function flankWindows(f: Frame, side: 'left' | 'right' | 'back', ground: number): void {
  const { site, plot } = f;
  const style = plot.style;
  const along = side === 'back' ? plot.width : plot.depth;
  const count = Math.max(1, Math.round(along / 3.4));
  const w = Math.min(1.1, style.windowSize.width);
  const h = Math.min(1.5, style.windowSize.height);
  const turn = side === 'left' ? -Math.PI / 2 : side === 'right' ? Math.PI / 2 : Math.PI;
  for (let level = 0; level < plot.storeys; level++) {
    const y0 = level === 0 ? 0.3 : ground + (level - 1) * style.storey;
    for (let k = 0; k < count; k++) {
      const a = -along / 2 + (along * (k + 0.5)) / count;
      const key = 2000 + level * 31 + k + (side === 'left' ? 0 : side === 'right' ? 400 : 800);
      const lit = hash2(plot.seed + key, 3.9) < f.kit.light.litShare;
      const y = y0 + 0.95 + h / 2;
      const off = 0.025;
      const at: V3 =
        side === 'left'
          ? [-plot.width / 2 - off, y, a]
          : side === 'right'
            ? [plot.width / 2 + off, y, a]
            : [a, y, -plot.depth / 2 - off];
      site.pane('panes', at, w, h, roomUv(key, lit), undefined, turn);
      if (!f.full) continue;
      const sillAt: V3 = [at[0], y - h / 2 - 0.04, at[2]];
      const size: V3 = side === 'back' ? [w + 0.2, 0.08, 0.14] : [0.14, 0.08, w + 0.2];
      site.box('trim', sillAt, size, f.trim);
    }
  }
}

/** The top: a cornice on dentils or a coped parapet, the roof behind it, and what stands on it. */
function roof(f: Frame, top: number): void {
  const { site, plot } = f;
  const style = plot.style;
  const W = plot.width;
  const D = plot.depth;
  const c = style.cornice;
  const para = style.roof === 'parapet' ? 0.9 : 0.5;
  site.box(f.wallKey, [0, top + para / 2, f.zf - 0.14], [W, para, 0.28], f.wall);
  site.box(f.wallKey, [0, top + para / 2, -f.zf + 0.14], [W, para, 0.28], f.wall);
  for (const side of [-1, 1] as const) {
    site.box(f.wallKey, [side * (W / 2 - 0.14), top + para / 2, 0], [0.28, para, D - 0.56], f.wall);
  }
  site.box('trim', [0, top + 0.03, 0], [W - 0.5, 0.06, D - 0.5], ROOF);
  site.box('trim', [0, top + para + 0.035, f.zf - 0.14], [W + 0.08, 0.07, 0.38], f.trim);
  if (style.roof !== 'parapet') {
    site.box('trim', [0, top - 0.06, f.zf + c / 2 - 0.04], [W + 0.24, 0.16, c + 0.08], f.trim);
    site.box('trim', [0, top + 0.06, f.zf + c / 2], [W + 0.34, 0.08, c + 0.16], f.trim);
    if (f.full) {
      site.box('trim', [0, top - 0.42, f.zf + 0.025], [W, 0.34, 0.05], f.trim);
      const dentils = Math.round(W / 0.38);
      for (let k = 0; k < dentils; k++) {
        site.box(
          'trim',
          [-W / 2 + (W * (k + 0.5)) / dentils, top - 0.2, f.zf + 0.08],
          [0.15, 0.12, 0.14],
          f.trim,
        );
      }
    }
  } else if (f.full) {
    site.box('trim', [0, top - 0.05, f.zf + 0.03], [W + 0.06, 0.12, 0.1], f.trim);
  }
  if (!f.full) return;
  for (const side of [-1, 1] as const) {
    site.box('trim', [side * (W / 2 - 0.14), top + para + 0.035, 0], [0.38, 0.07, D], f.trim);
  }
  /* A drainpipe down one edge of the front, with its hopper. */
  site.box('trim', [-W / 2 + 0.13, top / 2, f.zf + 0.06], [0.09, top, 0.09], METAL);
  site.box('trim', [-W / 2 + 0.13, top - 0.3, f.zf + 0.08], [0.2, 0.2, 0.14], METAL);
  const r = (k: number): number => hash2(plot.seed * 0.37 + k, k * 1.91 + 0.5);
  if (W > 5 && D > 5) {
    /* A stair head with its door, a plant unit on feet, a vent or two. */
    const sx = (r(1) - 0.5) * (W - 4);
    site.box(f.wallKey, [sx, top + 1.15, -D * 0.18], [2.1, 2.3, 2.4], f.wall);
    site.box('trim', [sx, top + 2.34, -D * 0.18], [2.3, 0.1, 2.6], f.trim);
    const px = sx + (r(2) > 0.5 ? 2.6 : -2.6);
    if (Math.abs(px) < W / 2 - 1.2) {
      site.box('trim', [px, top + 0.7, D * 0.05], [1.5, 0.95, 1.1], PLANT);
      site.box('trim', [px, top + 0.7, D * 0.05 + 0.56], [1.2, 0.6, 0.02], METAL);
      site.box('trim', [px, top + 0.14, D * 0.05], [1.3, 0.16, 0.9], METAL);
    }
  }
  if (style.finish === 'brick') {
    const stacks = W > 9 ? 2 : 1;
    for (let k = 0; k < stacks; k++) {
      const cx = stacks === 1 ? (r(5) - 0.5) * (W - 2) : (k === 0 ? -1 : 1) * (W / 2 - 1.1);
      site.box(f.wallKey, [cx, top + 1.1, -D * 0.3], [1, 2.2, 0.62], f.wall);
      site.box('trim', [cx, top + 2.24, -D * 0.3], [1.14, 0.1, 0.76], f.trim);
      for (const dxp of [-0.3, 0, 0.3]) {
        site.box('trim', [cx + dxp, top + 2.47, -D * 0.3], [0.2, 0.36, 0.2], POT);
      }
    }
  }
}

/**
 * Builds one plot into the batches. `full` is the building as a player
 * beside it sees it; without it the same walls, panes, board and cornice are
 * drawn with nothing small, for a building across the district.
 */
export function addKitBuilding(
  batches: KitBatches,
  plot: KitPlot,
  kit: DistrictKit,
  full: boolean,
  rooms = true,
): void {
  const style = plot.style;
  const r = (k: number): number => hash2(plot.seed * 0.73 + k, k * 2.17 + 0.3);
  const wall = col(pick(style.walls, r(1), '#b5694d'));
  const trim = col(pick(style.trims, r(2), '#e6dccb'));
  const frame = col(pick(style.frames, r(3), '#f2ede3'));
  const f: Frame = {
    site: new Site(batches, plot),
    plot,
    kit,
    wallKey: style.finish,
    wall,
    trim,
    frame,
    full,
    rooms,
    zf: plot.depth / 2,
  };
  const ground = plot.shop === null ? style.storey + 0.35 : style.shopHeight;
  const top = ground + Math.max(0, plot.storeys - 1) * style.storey;
  const R = style.reveal;
  /* The body, its face set back to where the panes are; the front's masonry is built over it.
     A shop's ground floor is hollow: `shopfront` walls it in and furnishes it. */
  const from = full && plot.shop !== null ? shopHead(style) : 0;
  f.site.box(
    f.wallKey,
    [0, (from + top) / 2, -R / 2],
    [plot.width, top - from, plot.depth - R],
    wall,
  );
  if (plot.shop === null) houseFront(f, ground);
  else shopfront(f, ground, plot.shop);
  for (let level = 0; level < plot.storeys - 1; level++) {
    upperStorey(f, ground + level * style.storey, level);
  }
  if (plot.flanks.left) flankWindows(f, 'left', ground);
  if (plot.flanks.right) flankWindows(f, 'right', ground);
  if (plot.flanks.back) flankWindows(f, 'back', ground);
  roof(f, top);
}

/** The height of a plot's parapet top, for shadows, cameras and signs. */
export function kitPlotHeight(plot: KitPlot): number {
  const ground = plot.shop === null ? plot.style.storey + 0.35 : plot.style.shopHeight;
  return ground + Math.max(0, plot.storeys - 1) * plot.style.storey + 0.9;
}
