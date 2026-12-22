/**
 * What stands up off the map: buildings, trees and their shadows.
 *
 * A building is its own footprint raised to its own height, seen from the
 * side the viewer is on. Windows, shopfronts and awnings appear as soon as
 * there are pixels to draw them in, and not before.
 */

import { WIND } from '@roomate/content';
import { MAP_DAY, MAP_NIGHT, fade, mix, roomsLit, type MapPalette } from './colours.ts';
import {
  LAMPS_FROM,
  isLit,
  lampsAlong,
  paintLampPost,
  poolSlices,
  paintSpills,
  shining,
  type Spill,
} from './glow.ts';
import { nearness, screenX, screenY, type MapFrame, type Projector } from './projection.ts';
import { paintPrints, paintSmall } from './paintSmalls.ts';
import { rollFrom } from './shapes.ts';
import { paintAll, type Slices } from './slices.ts';
import type { CityDrawing, CityPoint, DrawnSolid, DrawnTree } from './types.ts';

type Ink = CanvasRenderingContext2D;

const clamp = (value: number, low: number, high: number): number =>
  Math.max(low, Math.min(high, value));

/** How far the view is from a street (0) to the whole city (1), by its scale. */
const farness = (scale: number): number => clamp((1.3 - scale) / 0.9, 0, 1);

/**
 * The height a building is drawn at.
 *
 * Far out, low buildings are drawn a little taller so a street of shops still
 * has a skyline. Closer in, towers sink towards their podiums, so the map
 * never hides the street a player is looking for behind a skyscraper.
 */
export function liftOf(scale: number): (metres: number) => number {
  const far = farness(scale);
  const low = 1 + far * 0.7;
  /* In a street a tower stops a few floors over its podium; from a district on it is a tower again. */
  const near = clamp((scale - 1.7) / 1.6, 0, 1);
  const cap = 26 - near * 9 + far * 74;
  return (metres) => {
    const first = Math.min(metres, 16) * low;
    const rest = Math.max(0, metres - 16) * 0.62;
    const full = first + rest;
    return full < cap ? full : cap + Math.log1p((full - cap) / 12) * (3 - near * 1.6);
  };
}

/** A landmark is never drawn smaller than this across, in pixels, while it can grow. */
const LANDMARK_PX = 26;
const LANDMARK_MOST = 2.3;

interface Placed {
  readonly solid: DrawnSolid;
  readonly x: number;
  readonly z: number;
  readonly width: number;
  readonly depth: number;
  readonly foot: number;
  readonly top: number;
}

interface Item {
  readonly key: number;
  readonly step: number;
  readonly draw: () => void;
}

function placedSolids(drawing: CityDrawing, scale: number): readonly Placed[] {
  const lift = liftOf(scale);
  const grown = new Map(
    drawing.landmarks.map((mark) => [
      mark.id,
      { at: mark.at, by: clamp(LANDMARK_PX / (mark.span * scale), 1, LANDMARK_MOST) },
    ]),
  );
  return drawing.solids.map((solid) => {
    const grow = solid.group === null ? undefined : grown.get(solid.group);
    const by = grow?.by ?? 1;
    const at = grow?.at ?? solid;
    return {
      solid,
      x: at.x + (solid.x - at.x) * by,
      z: at.z + (solid.z - at.z) * by,
      width: solid.width * by,
      depth: solid.depth * by,
      foot: lift(solid.base) * by,
      top: lift(solid.base + solid.height) * by,
    };
  });
}

/** The two directions of a footprint: along its front, and out of it. */
const axesOf = (out: number) => ({
  rx: Math.cos(out),
  rz: -Math.sin(out),
  nx: Math.sin(out),
  nz: Math.cos(out),
});

function cornersOf(b: Placed): readonly CityPoint[] {
  const { rx, rz, nx, nz } = axesOf(b.solid.out);
  const w = b.width / 2;
  const d = b.depth / 2;
  return [
    { x: b.x - rx * w + nx * d, z: b.z - rz * w + nz * d },
    { x: b.x + rx * w + nx * d, z: b.z + rz * w + nz * d },
    { x: b.x + rx * w - nx * d, z: b.z + rz * w - nz * d },
    { x: b.x - rx * w - nx * d, z: b.z - rz * w - nz * d },
  ];
}

/* ---------- Shadows ---------- */

/**
 * One sun for the whole map, low in the west-north-west. Metres a shadow runs
 * east and south for each metre of height: long, and longer in winter.
 */
const SUN_RUN = {
  summer: { x: 0.74, z: 0.26, most: 46 },
  winter: { x: 1.12, z: 0.38, most: 58 },
} as const;

/** How long shadows run now: seen from across the city the moon lays them out twice as far. */
export function runOf(
  { light }: MapPalette,
  scale: number,
): { readonly x: number; readonly z: number; readonly most: number } {
  const run = SUN_RUN[light.season];
  const by = 1 + light.dark * farness(scale) * 0.9;
  return { x: run.x * by, z: run.z * by, most: run.most * (1 + light.dark * 0.5) };
}

/** Which way the prevailing wind comes from, as a step on the ground. */
export const WIND_FROM = {
  x: Math.sin((WIND.prevailingBearingDeg * Math.PI) / 180),
  z: -Math.cos((WIND.prevailingBearingDeg * Math.PI) / 180),
} as const;

/** The outline round a set of points, always wound the same way. */
export function hull(points: readonly CityPoint[]): readonly CityPoint[] {
  const sorted = [...points].sort((a, b) => a.x - b.x || a.z - b.z);
  const turn = (a: CityPoint, b: CityPoint, c: CityPoint): number =>
    (b.x - a.x) * (c.z - a.z) - (b.z - a.z) * (c.x - a.x);
  const half = (list: readonly CityPoint[]): CityPoint[] => {
    const out: CityPoint[] = [];
    for (const point of list) {
      for (;;) {
        const b = out[out.length - 1];
        const a = out[out.length - 2];
        if (a === undefined || b === undefined || turn(a, b, point) > 0) break;
        out.pop();
      }
      out.push(point);
    }
    out.pop();
    return out;
  };
  return [...half(sorted), ...half([...sorted].reverse())];
}

function paintShadows(
  ctx: Ink,
  p: Projector,
  solids: readonly Placed[],
  trees: readonly DrawnTree[],
  palette: MapPalette,
): void {
  const run = runOf(palette, p.view.scale);
  ctx.beginPath();
  for (const b of solids) {
    const from = Math.min(b.foot, run.most);
    const to = Math.min(b.top, run.most);
    const corners = cornersOf(b);
    const cast = (h: number): CityPoint[] =>
      corners.map((c) => ({ x: c.x + h * run.x, z: c.z + h * run.z }));
    hull([...cast(from), ...cast(to)]).forEach((point, k) => {
      const x = screenX(p, point.x, point.z);
      const y = screenY(p, point.x, point.z);
      if (k === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.closePath();
  }
  const squash = Math.cos(p.view.tilt);
  for (const tree of trees) {
    const r = tree.r * p.view.scale;
    if (r < 1.2) continue;
    const x = screenX(p, tree.x + tree.r * 0.8, tree.z + tree.r * 0.3);
    const y = screenY(p, tree.x + tree.r * 0.8, tree.z + tree.r * 0.3);
    ctx.moveTo(x + r, y);
    ctx.ellipse(x, y, r, r * squash, 0, 0, Math.PI * 2);
  }
  ctx.fillStyle = palette.tokens.shadow;
  ctx.fill();
}

/* ---------- Walls ---------- */

interface Wall {
  readonly a: CityPoint;
  readonly b: CityPoint;
  readonly nx: number;
  readonly nz: number;
  readonly length: number;
  readonly front: boolean;
}

function wallsOf(p: Projector, b: Placed): readonly Wall[] {
  const c = cornersOf(b);
  const { rx, rz, nx, nz } = axesOf(b.solid.out);
  const make = (
    from: number,
    to: number,
    ox: number,
    oz: number,
    length: number,
    front: boolean,
  ): Wall[] => {
    const a = c[from];
    const d = c[to];
    if (a === undefined || d === undefined || ox * p.sin + oz * p.cos <= 0.02) return [];
    return [{ a, b: d, nx: ox, nz: oz, length, front }];
  };
  return [
    ...make(2, 3, -nx, -nz, b.width, false),
    ...make(3, 0, -rx, -rz, b.depth, false),
    ...make(1, 2, rx, rz, b.depth, false),
    ...make(0, 1, nx, nz, b.width, true),
  ];
}

/** How a wall takes the light: bright facing the left of the screen, dim facing the right. */
function shadeOf(p: Projector, nx: number, nz: number): number {
  const across = nx * p.cos - nz * p.sin;
  return clamp(0.88 - across * 0.34, 0.5, 1.16);
}

/** Draws in a wall's own metres: x along it from its left end, y up from its foot. */
function onWall(ctx: Ink, p: Projector, wall: Wall, foot: number, draw: () => void): void {
  const ax = screenX(p, wall.a.x, wall.a.z);
  const ay = screenY(p, wall.a.x, wall.a.z, foot);
  const bx = screenX(p, wall.b.x, wall.b.z);
  const by = screenY(p, wall.b.x, wall.b.z, foot);
  ctx.save();
  ctx.transform((bx - ax) / wall.length, (by - ay) / wall.length, 0, -p.rise, ax, ay);
  draw();
  ctx.restore();
}

/** Two lamps, and the blue of a screen. */
const ROOM_LIGHTS = ['#ffdc94', '#ffc267', '#9cc8ff'] as const;

const WINDOW_PX = { across: 3.4, up: 3.6 } as const;

function paintWindows(
  ctx: Ink,
  p: Projector,
  wall: Wall,
  b: Placed,
  palette: MapPalette,
  from: number,
  height: number,
): void {
  const { solid } = b;
  const glass = solid.face === 'glass';
  const across = Math.hypot(
    screenX(p, wall.b.x, wall.b.z) - screenX(p, wall.a.x, wall.a.z),
    screenY(p, wall.b.x, wall.b.z) - screenY(p, wall.a.x, wall.a.z),
  );
  const rows = Math.min(solid.floors, Math.floor((height * p.rise) / WINDOW_PX.up));
  const columns = Math.min(
    Math.round(wall.length / (glass ? 3 : 2.7)),
    Math.floor(across / WINDOW_PX.across),
  );
  if (rows < 1 || columns < 1) return;
  const roll = rollFrom(`${solid.id}${wall.front ? 'f' : 's'}`);
  const stepX = wall.length / columns;
  const stepY = height / rows;
  const w = stepX * (glass ? 0.76 : 0.5);
  const h = stepY * (glass ? 0.62 : 0.54);
  const { night } = palette.light;
  /* Winter days are short: a few rooms have their lamps on at noon. */
  const share =
    solid.allNight === true
      ? Math.max(night * 0.8, roomsLit(palette.light))
      : roomsLit(palette.light) * (glass ? 0.86 : 1);
  /* The stairs keep a light on whoever is asleep. */
  const stairs =
    wall.front && !glass && solid.floors > 2 && night > 0.3
      ? Math.floor(rollFrom(`stairs:${solid.id}`)() * columns)
      : -1;
  const lights = ROOM_LIGHTS.map(() => new Path2D());
  const panes = new Path2D();
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < columns; c += 1) {
      const up = roll() < share || c === stairs;
      /* No two rooms are lit alike, and somebody has always left the screen on. */
      const lamp = c === stairs ? 0 : (r * 7 + c * 5 + solid.floors) % 13;
      const pane = up ? (lights[lamp > 2 ? lamp % 2 : lamp] ?? panes) : panes;
      pane.rect(stepX * c + (stepX - w) / 2, from + stepY * r + (stepY - h) * 0.55, w, h);
    }
  }
  ctx.fillStyle = glass
    ? fade(mix(palette.lit(solid.wall, 1.2), '#ffffff', 0.3 * (1 - night)), 0.7)
    : night > 0.5
      ? palette.lit(MAP_DAY.window, 0.7)
      : palette.tokens.window;
  ctx.fill(panes);
  if (share === 0 && stairs < 0) return;
  ROOM_LIGHTS.forEach((colour, k) => {
    const lit = lights[k];
    if (lit === undefined) return;
    ctx.fillStyle = night > 0.3 ? colour : MAP_NIGHT.window;
    ctx.fill(lit);
  });
  if (night < 0.3 || w * p.view.scale < 2.8) return;
  /* A little of it gets into the wall round the glass. */
  const [warm] = lights;
  if (warm === undefined) return;
  shining(ctx, () => {
    ctx.globalAlpha = 0.22 * night;
    ctx.strokeStyle = ROOM_LIGHTS[1];
    ctx.lineWidth = Math.min(stepX - w, stepY - h) * 0.9;
    ctx.stroke(warm);
  });
}

/** A house somebody is home in: one or two warm windows, in the evening more than at noon. */
function paintHomeLights(ctx: Ink, p: Projector, wall: Wall, b: Placed, palette: MapPalette): void {
  const roll = rollFrom(`${b.solid.id}${wall.front ? 'f' : 's'}`);
  if (roll() > roomsLit(palette.light)) return;
  const count = wall.length > 12 ? 3 : 2;
  const w = Math.max(1.5, 1.1 / p.view.scale);
  const h = Math.max(1.7, 1.15 / Math.max(p.rise, 0.01));
  onWall(ctx, p, wall, b.foot, () => {
    ctx.fillStyle = MAP_NIGHT.window;
    for (let k = 0; k < count; k += 1)
      if (roll() < 0.6) ctx.fillRect((wall.length / count) * (k + 0.5) - w / 2, 1.2, w, h);
  });
}

const SHOP_M = 3.5;

function paintShop(ctx: Ink, p: Projector, wall: Wall, b: Placed, palette: MapPalette): void {
  const { shop } = b.solid;
  const tall = SHOP_M * p.rise;
  if (shop === null || !wall.front || tall < 2.6) return;
  const { night } = palette.light;
  onWall(ctx, p, wall, b.foot, () => {
    ctx.fillStyle = palette.lit(shop.board);
    ctx.fillRect(0, 0, wall.length, SHOP_M);
    ctx.fillStyle = night > 0.3 ? mix('#cfe3ea', '#ffdf9e', night) : palette.lit('#cfe3ea');
    ctx.fillRect(0.5, 0.35, wall.length - 1, SHOP_M * 0.6);
  });
  if (shop.awning === null) return;
  const reach = 1.7;
  const lip = (at: CityPoint): CityPoint => ({
    x: at.x + wall.nx * reach,
    z: at.z + wall.nz * reach,
  });
  const a = lip(wall.a);
  const c = lip(wall.b);
  const stripes = wall.length * p.view.scale > 26 ? Math.max(4, Math.round(wall.length / 1.3)) : 1;
  const up = b.foot + SHOP_M * 0.86;
  const down = b.foot + SHOP_M * 0.62;
  for (let k = 0; k < stripes; k += 1) {
    const at = (from: CityPoint, to: CityPoint, t: number): CityPoint => ({
      x: from.x + (to.x - from.x) * t,
      z: from.z + (to.z - from.z) * t,
    });
    const t0 = k / stripes;
    const t1 = (k + 1) / stripes;
    const ring: readonly (readonly [CityPoint, number])[] = [
      [at(wall.a, wall.b, t0), up],
      [at(wall.a, wall.b, t1), up],
      [at(a, c, t1), down],
      [at(a, c, t0), down],
    ];
    ctx.beginPath();
    ring.forEach(([point, h], i) => {
      const x = screenX(p, point.x, point.z);
      const y = screenY(p, point.x, point.z, h);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.closePath();
    ctx.fillStyle = palette.lit(k % 2 === 0 ? shop.awning : '#f7efe0', 1.05);
    ctx.fill();
  }
}

/* ---------- Roofs ---------- */

function polygon(
  ctx: Ink,
  p: Projector,
  ring: readonly (CityPoint & { readonly up: number })[],
  colour: string,
): void {
  ctx.beginPath();
  ring.forEach((point, k) => {
    const x = screenX(p, point.x, point.z);
    const y = screenY(p, point.x, point.z, point.up);
    if (k === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.closePath();
  ctx.fillStyle = colour;
  ctx.fill();
  /* A hair of its own colour, so two faces never show the ground between them. */
  ctx.strokeStyle = colour;
  ctx.lineWidth = 0.5;
  ctx.stroke();
}

function wallColour(b: Placed, accent: string | undefined): string {
  if (b.solid.state !== 'planned') return b.solid.wall;
  return accent === undefined ? '#e9e4d8' : mix('#f3eee3', accent, 0.22);
}

/**
 * Snow on a flat roof: a shaded drift inside its edge and a lit one on it, so
 * a rim of the roof's own colour still says which building it is.
 */
function snowCap(ctx: Ink, p: Projector, b: Placed, palette: MapPalette): void {
  const { tokens } = palette;
  const px = Math.min(b.width, b.depth) * p.view.scale;
  const rim = clamp(px * 0.16, 0.9, 2.8) / p.view.scale;
  const lay = (by: number, colour: string): void => {
    polygon(
      ctx,
      p,
      cornersOf(inset(b, by)).map((c) => ({ ...c, up: b.top })),
      colour,
    );
  };
  lay(rim, tokens.snowShade);
  if (palette.light.night > 0.3 && px > 14) {
    moonlit(ctx, p, inset(b, rim), palette);
    return;
  }
  if (px > 7) lay(rim + 0.9 / p.view.scale, tokens.snow);
  else lay(rim, tokens.snow);
}

/** By night the moon takes the near corner of a snowy roof and lets go of the far one. */
function moonlit(ctx: Ink, p: Projector, b: Placed, palette: MapPalette): void {
  const { snow, snowShade } = palette.tokens;
  const ring = cornersOf(b).map((c) => ({
    x: screenX(p, c.x, c.z),
    y: screenY(p, c.x, c.z, b.top),
  }));
  const xs = ring.map(({ x }) => x);
  const ys = ring.map(({ y }) => y);
  const across = ctx.createLinearGradient(
    Math.min(...xs),
    Math.min(...ys),
    Math.max(...xs),
    Math.max(...ys),
  );
  across.addColorStop(0, mix(snow, '#dfe8ff', 0.42));
  across.addColorStop(0.45, snow);
  across.addColorStop(1, mix(snow, snowShade, 0.75));
  ctx.beginPath();
  ring.forEach(({ x, y }, k) => {
    if (k === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.closePath();
  ctx.fillStyle = across;
  ctx.fill();
}

/** A sketch's roof is its district's own, a shade paler than anything that is built. */
function roofColour(b: Placed): string {
  return b.solid.state === 'planned' ? mix(b.solid.roof, '#ffffff', 0.12) : b.solid.roof;
}

/** The street's own light climbs the first few metres of a wall, and gives it a foot. */
function paintStreetlight(
  ctx: Ink,
  p: Projector,
  wall: Wall,
  b: Placed,
  palette: MapPalette,
): void {
  const { dark } = palette.light;
  if (dark < 0.15 || p.view.scale < LAMPS_FROM || b.foot > 1) return;
  onWall(ctx, p, wall, b.foot, () => {
    const climb = ctx.createLinearGradient(0, 0, 0, 9);
    climb.addColorStop(0, fade('#ffb46a', 0.34 * dark));
    climb.addColorStop(0.5, fade('#ffb46a', 0.1 * dark));
    climb.addColorStop(1, fade('#ffb46a', 0));
    ctx.fillStyle = climb;
    ctx.fillRect(0, 0, wall.length, Math.min(9, b.top - b.foot));
  });
}

/** How much light comes out of a wall, 0 to 1: its shop, its rooms, whoever is up. */
function lightFrom(b: Placed, wall: Wall, palette: MapPalette): number {
  const { solid } = b;
  if (solid.state === 'planned' || b.foot > 1) return 0;
  const rooms = roomsLit(palette.light);
  if (solid.state === 'scenery')
    return rollFrom(`${solid.id}${wall.front ? 'f' : 's'}`)() > rooms ? 0 : 0.75;
  if (solid.allNight === true) return 1;
  return Math.min(1, rooms + (solid.shop !== null && wall.front ? 0.7 : 0.08));
}

function paintLightOnGround(
  ctx: Ink,
  p: Projector,
  solids: readonly Placed[],
  palette: MapPalette,
): void {
  const { dark } = palette.light;
  if (dark < 0.15) return;
  const near = p.view.scale >= LAMPS_FROM;
  const spills = solids.flatMap((b) =>
    wallsOf(p, b).flatMap((wall): Spill[] => {
      const light = lightFrom(b, wall, palette);
      if (light < 0.1) return [];
      return [
        {
          at: { x: (wall.a.x + wall.b.x) / 2, z: (wall.a.z + wall.b.z) / 2 },
          nx: wall.nx,
          nz: wall.nz,
          wide: wall.length * 1.35 + 3,
          reach: near ? 9 : 14,
          alpha: light * dark * 0.62,
        },
      ];
    }),
  );
  paintSpills(ctx, p, spills, '#ffb866');
}

function paintWalls(
  ctx: Ink,
  p: Projector,
  b: Placed,
  palette: MapPalette,
  wall: string,
  eaves: number,
): void {
  for (const side of wallsOf(p, b)) {
    const colour = palette.lit(wall, shadeOf(p, side.nx, side.nz));
    polygon(
      ctx,
      p,
      [
        { ...side.a, up: b.foot },
        { ...side.b, up: b.foot },
        { ...side.b, up: eaves },
        { ...side.a, up: eaves },
      ],
      colour,
    );
    if (b.solid.state === 'planned') continue;
    paintStreetlight(ctx, p, side, b, palette);
    if (b.solid.state === 'scenery') {
      paintHomeLights(ctx, p, side, b, palette);
      continue;
    }
    const shop = b.solid.shop !== null && side.front && SHOP_M * p.rise > 2.6 ? SHOP_M : 0.6;
    const height = eaves - b.foot - shop - 0.5;
    if (height > 1.5) {
      onWall(ctx, p, side, b.foot, () => {
        paintWindows(ctx, p, side, b, palette, shop, height);
      });
    }
    paintShop(ctx, p, side, b, palette);
  }
}

function inset(b: Placed, by: number): Placed {
  return { ...b, width: Math.max(0.5, b.width - by * 2), depth: Math.max(0.5, b.depth - by * 2) };
}

function paintBox(ctx: Ink, p: Projector, b: Placed, palette: MapPalette, accent?: string): void {
  paintWalls(ctx, p, b, palette, wallColour(b, accent), b.top);
  const roof = roofColour(b);
  polygon(
    ctx,
    p,
    cornersOf(b).map((c) => ({ ...c, up: b.top })),
    palette.lit(roof, 1.1),
  );
  if (palette.snowy) snowCap(ctx, p, b, palette);
  if (Math.min(b.width, b.depth) * p.view.scale < 9) return;
  if (!palette.snowy) {
    const lip = clamp(1.4 / p.view.scale, 0.5, 1.1);
    polygon(
      ctx,
      p,
      cornersOf(inset(b, lip)).map((c) => ({ ...c, up: b.top })),
      palette.lit(roof, 0.93),
    );
  }
  if (b.solid.state === 'planned' || b.solid.floors < 2) return;
  const roll = rollFrom(`roof:${b.solid.id}`);
  const plant: Placed = {
    ...b,
    x: b.x + (roll() - 0.5) * b.width * 0.4,
    z: b.z + (roll() - 0.6) * b.depth * 0.3,
    width: Math.min(b.width * 0.3, 5),
    depth: Math.min(b.depth * 0.3, 4),
    foot: b.top,
    top: b.top + 2,
  };
  for (const side of wallsOf(p, plant)) {
    polygon(
      ctx,
      p,
      [
        { ...side.a, up: plant.foot },
        { ...side.b, up: plant.foot },
        { ...side.b, up: plant.top },
        { ...side.a, up: plant.top },
      ],
      palette.lit(roof, shadeOf(p, side.nx, side.nz) * 0.86),
    );
  }
  polygon(
    ctx,
    p,
    cornersOf(plant).map((c) => ({ ...c, up: plant.top })),
    palette.snowy ? palette.tokens.snow : palette.lit(roof, 1.04),
  );
}

/** A roof that rises to a line or an arch, along the longer side of the footprint. */
function paintVault(
  ctx: Ink,
  p: Projector,
  given: Placed,
  palette: MapPalette,
  accent: string | undefined,
  steps: number,
): void {
  /* Turned so the ridge always runs along the front; only the walls care which is which. */
  const turned = given.depth > given.width;
  const out = given.solid.out + (turned ? Math.PI / 2 : 0);
  const b: Placed = turned
    ? { ...given, solid: { ...given.solid, out }, width: given.depth, depth: given.width }
    : given;
  const eaves = b.foot + (b.top - b.foot) * 0.58;
  paintWalls(ctx, p, given, palette, wallColour(b, accent), eaves);
  const { rx, rz, nx, nz } = axesOf(b.solid.out);
  const over = steps > 2 ? 0 : 0.5;
  const at = (t: number, end: -1 | 1): CityPoint & { up: number } => {
    const across = -Math.cos(t * Math.PI) * (b.depth / 2 + over);
    const flat = steps > 2 ? Math.sin(t * Math.PI) : 1 - Math.abs(t - 0.5) * 2;
    const along = end * (b.width / 2 + over);
    return {
      x: b.x + rx * along + nx * across,
      z: b.z + rz * along + nz * across,
      up: eaves + (b.top - eaves) * flat,
    };
  };
  const wall = wallColour(b, accent);
  for (const end of [-1, 1] as const) {
    if ((rx * p.sin + rz * p.cos) * end <= 0.02) continue;
    const ring = Array.from({ length: steps + 1 }, (_, k) => at(k / steps, end));
    polygon(ctx, p, ring, palette.lit(wall, shadeOf(p, rx * end, rz * end)));
  }
  const roof = roofColour(b);
  const strips = Array.from({ length: steps }, (_, k) => k);
  /* The far side first, so the near slope lies over it. */
  if (nx * p.sin + nz * p.cos < 0) strips.reverse();
  for (const k of strips) {
    const t0 = k / steps;
    const t1 = (k + 1) / steps;
    const side = -Math.cos(((t0 + t1) / 2) * Math.PI);
    const shade =
      1.05 - (nx * p.cos - nz * p.sin) * side * 0.2 - (nx * p.sin + nz * p.cos) * side * 0.06;
    polygon(ctx, p, [at(t0, -1), at(t0, 1), at(t1, 1), at(t1, -1)], palette.lit(roof, shade));
    if (!palette.snowy) continue;
    /* The city's own wind has swept the slope that faces it: it keeps a drift along the ridge. */
    const swept = (nx * WIND_FROM.x + nz * WIND_FROM.z) * side > 0;
    const lies = swept ? 0.3 : 0.86;
    const s0 = t0 < 0.5 ? Math.max(t0, 0.5 - 0.5 * lies) : t0;
    const s1 = t0 < 0.5 ? t1 : Math.min(t1, 0.5 + 0.5 * lies);
    if (s1 <= s0) continue;
    polygon(
      ctx,
      p,
      [at(s0, -1), at(s0, 1), at(s1, 1), at(s1, -1)],
      swept ? palette.tokens.snow : palette.tokens.snowShade,
    );
  }
}

function paintRound(ctx: Ink, p: Projector, b: Placed, palette: MapPalette, accent?: string): void {
  const x = screenX(p, b.x, b.z);
  const foot = screenY(p, b.x, b.z, b.foot);
  const top = screenY(p, b.x, b.z, b.top);
  const r = (b.width / 2) * p.view.scale;
  const squash = Math.cos(p.view.tilt);
  const wall = wallColour(b, accent);
  const eaves = b.solid.shape === 'drum' ? top : foot + (top - foot) * 0.45;
  for (const [from, to, shade] of [
    [-1, -0.3, 1.1],
    [-0.3, 0.45, 0.95],
    [0.45, 1, 0.72],
  ] as const) {
    ctx.fillStyle = palette.lit(wall, shade);
    ctx.beginPath();
    ctx.ellipse(x, foot, r, r * squash, 0, Math.acos(clamp(to, -1, 1)), Math.acos(from));
    ctx.lineTo(x + from * r, eaves);
    ctx.lineTo(x + to * r, eaves);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = palette.snowy ? palette.tokens.snow : palette.lit(roofColour(b), 1.06);
  ctx.beginPath();
  if (b.solid.shape === 'drum') ctx.ellipse(x, top, r, r * squash, 0, 0, Math.PI * 2);
  else {
    ctx.ellipse(x, eaves, r * 1.08, r * 1.08 * squash, 0, 0, Math.PI);
    ctx.ellipse(x, eaves, r * 1.08, Math.max(1, eaves - top + r * 0.4), 0, Math.PI, Math.PI * 2);
  }
  ctx.fill();
}

function paintSolid(ctx: Ink, p: Projector, b: Placed, palette: MapPalette, accent?: string): void {
  switch (b.solid.shape) {
    case 'box':
      paintBox(ctx, p, b, palette, accent);
      return;
    case 'gable':
      paintVault(ctx, p, b, palette, accent, 2);
      return;
    case 'barrel':
      paintVault(ctx, p, b, palette, accent, 8);
      return;
    case 'drum':
    case 'dome':
      paintRound(ctx, p, b, palette, accent);
  }
}

/* ---------- Trees ---------- */

/** A wood drawn from across the city shows every third tree, a little larger. */
const THIN_BELOW = 0.62;

function paintTree(ctx: Ink, p: Projector, tree: DrawnTree, palette: MapPalette): void {
  const { tokens } = palette;
  const r = Math.max(tree.r * p.view.scale, 1.5);
  const x = screenX(p, tree.x, tree.z);
  const ground = screenY(p, tree.x, tree.z);
  const tall = tree.kind === 'tall';
  const y = ground - r * (tall ? 1.7 : 1.15) * Math.sin(p.view.tilt) * 1.3;
  const dark = mix(tall ? tokens.treeTall : tokens.tree, tokens.treeLight, tree.tone * 0.55);
  if (r > 7) {
    ctx.strokeStyle = palette.lit('#7a5b40', 0.9);
    ctx.lineWidth = r * 0.2;
    ctx.beginPath();
    ctx.moveTo(x, ground);
    ctx.lineTo(x, y);
    ctx.stroke();
  }
  ctx.fillStyle = dark;
  ctx.beginPath();
  ctx.ellipse(x, y, r * (tall ? 0.72 : 1), r * (tall ? 1.35 : 0.94), 0, 0, Math.PI * 2);
  ctx.fill();
  if (r < 2) return;
  ctx.fillStyle = palette.snowy ? tokens.snow : mix(dark, tokens.treeLight, 0.75);
  ctx.beginPath();
  ctx.ellipse(
    x - r * 0.26,
    y - r * (tall ? 0.42 : 0.28),
    r * (tall ? 0.4 : 0.6),
    r * (tall ? 0.74 : 0.52),
    0,
    0,
    Math.PI * 2,
  );
  ctx.fill();
}

/* ---------- All of it ---------- */

/** A lamp has a post from here in, in pixels a metre. */
const POSTS_FROM = 1.1;
/** And the small things on open ground are worth drawing from here. */
const SMALLS_FROM = 1.4;

export function paintSolids(
  ctx: Ink,
  p: Projector,
  frame: MapFrame,
  drawing: CityDrawing,
  palette: MapPalette,
): void {
  paintAll(solidSlices(ctx, p, frame, drawing, palette));
}

/** This many houses and trees are painted before a slice may end. */
const A_FEW = 24;
/** And the light out of this many. */
const A_ROW = 160;

export function* solidSlices(
  ctx: Ink,
  p: Projector,
  frame: MapFrame,
  drawing: CityDrawing,
  palette: MapPalette,
): Slices {
  const { scale } = p.view;
  const seen = (x: number, z: number, reach: number, up: number): boolean => {
    const sx = screenX(p, x, z);
    const sy = screenY(p, x, z);
    const r = reach * scale + 8;
    return sx > -r && sx < frame.width + r && sy > -r && sy - up * p.rise < frame.height + r;
  };
  const accents = new Map(drawing.districts.map((district) => [district.id, district.accent]));
  const solids = placedSolids(drawing, scale).filter((b) =>
    seen(b.x, b.z, Math.max(b.width, b.depth) / 2 + 12, b.top),
  );
  const thin = scale < THIN_BELOW;
  const trees = drawing.trees
    .filter((tree, k) => !thin || tree.state !== 'scenery' || k % 3 === 0)
    .map((tree) => (thin && tree.state === 'scenery' ? { ...tree, r: tree.r * 1.35 } : tree))
    .filter((tree) => seen(tree.x, tree.z, tree.r, tree.r * 2));

  yield;
  paintShadows(ctx, p, solids, trees, palette);
  yield;
  for (let from = 0; from < solids.length; from += A_ROW) {
    paintLightOnGround(ctx, p, solids.slice(from, from + A_ROW), palette);
    yield;
  }
  const lamps =
    palette.light.dark < 0.2 || scale < LAMPS_FROM
      ? []
      : drawing.roads
          .filter(isLit)
          .flatMap(lampsAlong)
          .filter((lamp) => seen(lamp.x, lamp.z, 12, 6));
  yield* poolSlices(ctx, p, lamps, palette);
  const smalls =
    scale < SMALLS_FROM
      ? []
      : drawing.smalls.filter((small) => seen(small.x, small.z, small.long / 2 + 2, 2));
  for (const small of smalls) if (small.kind === 'prints') paintPrints(ctx, p, small, palette);
  yield;

  /* Nearest last. A landmark's parts are painted together, from the ground up. */
  const groupKey = new Map<string, number>();
  for (const b of solids) {
    if (b.solid.group === null) continue;
    const key = nearness(p, b.x, b.z);
    groupKey.set(b.solid.group, Math.max(groupKey.get(b.solid.group) ?? -Infinity, key));
  }
  const items: Item[] = [
    ...solids.map((b) => ({
      key:
        (b.solid.group === null ? undefined : groupKey.get(b.solid.group)) ?? nearness(p, b.x, b.z),
      step: b.foot,
      draw: () => {
        const accent = b.solid.district === null ? undefined : accents.get(b.solid.district);
        paintSolid(ctx, p, b, palette, accent);
      },
    })),
    ...trees.map((tree) => ({
      key: nearness(p, tree.x, tree.z),
      step: 0,
      draw: () => {
        paintTree(ctx, p, tree, palette);
      },
    })),
  ];
  if (scale >= POSTS_FROM)
    for (const lamp of lamps)
      items.push({
        key: nearness(p, lamp.x, lamp.z),
        step: 0,
        draw: () => {
          paintLampPost(ctx, p, lamp, palette);
        },
      });
  for (const small of smalls)
    if (small.kind !== 'prints')
      items.push({
        key: nearness(p, small.x, small.z),
        step: 0,
        draw: () => {
          paintSmall(ctx, p, small, palette);
        },
      });
  items.sort((a, b) => a.key - b.key || a.step - b.step);
  yield;
  for (const [k, item] of items.entries()) {
    item.draw();
    if (k % A_FEW === A_FEW - 1) yield;
  }
}
