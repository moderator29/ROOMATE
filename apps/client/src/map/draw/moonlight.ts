/**
 * The city after dark, seen from outside it: one light map for all of it.
 *
 * Moonlight is the floor, and it is low. Every lamp is painted into the map
 * over that floor (a district that is open, a lit road, a landmark), and the
 * finished picture is multiplied by it. So the snow between two districts goes
 * dark, a district lies in a pool of its own that fades into the dark, and
 * there is one answer to where light comes from. The river then carries the
 * same lamps, and a mist of its own.
 *
 * It belongs to the far view: come down into a street and the street's own
 * lamps take over (`glow.ts`).
 */

import { RIVER_LINE } from '@roomate/content';
import { mix, type MapPalette } from './colours.ts';
import { halo, isLit, lampsAlong, shining, spotOf } from './glow.ts';
import { landmarkAt, landmarksShown } from './landmarks/anchors.ts';
import { onGround, trace } from './paintGround.ts';
import { screenX, screenY, toScreen, type MapFrame, type Projector } from './projection.ts';
import type { CityDrawing, CityPoint } from './types.ts';

type Ink = CanvasRenderingContext2D;

/** What is left of the snow with only the moon on it. */
const MOON = '#5c679c';
const WARM = '#ffdca2';
/** One pixel of the light map covers this many of the picture's: it is all soft. */
const SOFT = 4;

/** What colour each landmark is a lamp of, and how strong. The rest are plain warm. */
const LAMP_OF: Readonly<Record<string, readonly [colour: string, strength: number]>> = {
  lampside: ['#c58cff', 0.9],
  glasswharf: ['#a4ecee', 0.75],
  'silk-walk': ['#ffb6cf', 0.6],
  waterfront: ['#ffdf8a', 0.95],
  'the-green': ['#ffd98a', 0.85],
  'tower-quay': ['#ffeec0', 0.8],
};
const PLAIN = [WARM, 0.62] as const;

/** 1 over the whole city, 0 by the time a street fills the screen. */
export const farNight = ({ view }: Projector, { light }: MapPalette): number =>
  light.dark * Math.max(0, Math.min(1, (1.15 - view.scale) / 0.5));

interface Lamp {
  readonly at: { readonly x: number; readonly y: number };
  readonly r: number;
  readonly colour: string;
  readonly strength: number;
  readonly town?: true;
}

function lampsOver(
  p: Projector,
  frame: MapFrame,
  drawing: CityDrawing,
  palette: MapPalette,
): readonly Lamp[] {
  const { scale } = p.view;
  const { awake } = palette.light;
  const up = 0.66 + awake * 0.34;
  const seen = ({ at, r }: Lamp): boolean =>
    at.x > -r && at.y > -r && at.x < frame.width + r && at.y < frame.height + r;
  const towns = drawing.districts
    .filter((district) => district.state === 'open')
    .flatMap((district): Lamp[] => {
      const wide = Math.max(district.size.width, district.size.depth);
      const heart = district.id === 'market-row';
      const at = toScreen(p, district.centre);
      const pool = (metres: number, strength: number): Lamp => ({
        at,
        r: metres * scale,
        colour: WARM,
        strength: strength * up,
        town: true,
      });
      return heart
        ? [pool(wide * 0.95 + 90, 1), pool(wide * 0.62, 0.9)]
        : [pool(wide * 0.8 + 70, 0.72)];
    });
  const roads = drawing.roads.filter(isLit).flatMap((road) =>
    lampsAlong(road)
      .filter((_, k) => k % 3 === 1)
      .map(({ pool }): Lamp => ({
        at: toScreen(p, pool),
        r: 46 * scale,
        colour: WARM,
        strength: road.rank === 'lane' ? 0.16 : 0.26,
      })),
  );
  const marks = landmarksShown(drawing.districts, scale, frame).map((district): Lamp => {
    const [colour, strength] = LAMP_OF[district.id] ?? PLAIN;
    const at = toScreen(p, landmarkAt(district));
    return { at: { x: at.x, y: at.y - 14 }, r: 62, colour, strength };
  });
  return [...towns, ...roads, ...marks].filter(seen);
}

let sheet: HTMLCanvasElement | null = null;

/** Lays the night over the finished ground and houses. */
export function paintNight(
  ctx: Ink,
  p: Projector,
  frame: MapFrame,
  drawing: CityDrawing,
  palette: MapPalette,
): void {
  const share = farNight(p, palette);
  if (share < 0.02) return;
  sheet ??= document.createElement('canvas');
  sheet.width = Math.ceil(frame.width / SOFT);
  sheet.height = Math.ceil(frame.height / SOFT);
  const map = sheet.getContext('2d');
  if (map === null) return;
  map.fillStyle = mix('#ffffff', MOON, share);
  map.fillRect(0, 0, sheet.width, sheet.height);
  const lamps = lampsOver(p, frame, drawing, palette);
  shining(map, () => {
    for (const { at, r, colour, strength } of lamps)
      halo(
        map,
        { x: at.x / SOFT, y: at.y / SOFT },
        r / SOFT,
        colour,
        Math.min(1, strength * share),
      );
  });
  ctx.save();
  ctx.globalCompositeOperation = 'multiply';
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(sheet, 0, 0, frame.width, frame.height);
  ctx.restore();
  /* And a little of it hangs in the air over the brightest. */
  shining(ctx, () => {
    for (const { at, r, strength, town } of lamps)
      if (town === true) halo(ctx, at, r * 0.95, '#ff9238', strength * 0.34 * share);
  });
}

/* ---------- The river ---------- */

interface Shore extends CityPoint {
  readonly colour: string;
  readonly strength: number;
}

/** What stands near the water with a light on. */
function shoreLights(drawing: CityDrawing, p: Projector, frame: MapFrame): readonly Shore[] {
  const marks = landmarksShown(drawing.districts, p.view.scale, frame).map((district): Shore => {
    const [colour, strength] = LAMP_OF[district.id] ?? PLAIN;
    return { ...landmarkAt(district), colour, strength };
  });
  const lamps = drawing.roads.filter(isLit).flatMap((road) =>
    lampsAlong(road)
      .filter((_, k) => k % 3 === 0)
      .map(({ x, z }): Shore => ({ x, z, colour: '#ffbf73', strength: 0.55 })),
  );
  return [...marks, ...lamps];
}

/** How far a light carries onto the water, metres. */
const CARRIES = { mark: 190, lamp: 74 } as const;

/** Long soft streaks under the lights on the bank, broken by the water, and the mist that lies on it. */
export function paintRiverLight(
  ctx: Ink,
  p: Projector,
  frame: MapFrame,
  drawing: CityDrawing,
  palette: MapPalette,
): void {
  const share = farNight(p, palette);
  if (share < 0.02) return;
  const waters = drawing.areas.filter((area) => area.kind === 'water' && !area.id.includes('/'));
  const shore = shoreLights(drawing, p, frame);
  const { scale } = p.view;
  ctx.save();
  ctx.beginPath();
  onGround(ctx, p, () => {
    for (const area of waters) trace(ctx, area.ring, true);
  });
  ctx.clip();
  shining(ctx, () => {
    RIVER_LINE.forEach((point, k) => {
      if (k % 2 === 1) return;
      const wander = Math.sin(k * 12.9898) * 43758.5453;
      const roll = wander - Math.floor(wander);
      let best: Shore | null = null;
      let light = 0;
      for (const lamp of shore) {
        const carries = lamp.strength > 0.56 ? CARRIES.mark : CARRIES.lamp;
        const far = Math.hypot(lamp.x - point.x, lamp.z - point.z) / carries;
        const reaches = far > 1.6 ? 0 : lamp.strength * Math.exp(-far * far * 1.6);
        if (reaches <= light) continue;
        light = reaches;
        best = lamp;
      }
      if (best === null || light < 0.08) return;
      const spot = spotOf(best.colour);
      if (spot === null) return;
      const side = (roll - 0.5) * point.width * 0.7;
      const x = screenX(p, point.x, point.z + side);
      const y = screenY(p, point.x, point.z + side);
      const long = (22 + roll * 26) * (0.6 + light) * Math.max(1, scale / 0.3) ** 0.5;
      const wide = 4 + roll * 3;
      for (const [dx, dy, part] of [
        [0, 0, 1],
        [roll * 3 - 1.5, long * 0.42, 0.6],
        [1.5 - roll * 3, long * 0.74, 0.36],
      ] as const) {
        ctx.globalAlpha = Math.min(1, light * 0.62 * share * part);
        ctx.drawImage(spot, x + dx - wide, y + dy - long * part * 0.5, wide * 2, long * part);
      }
    });
  });
  ctx.restore();

  const mist = spotOf('#a9bcf0');
  if (mist === null) return;
  onGround(ctx, p, () => {
    RIVER_LINE.forEach((point, k) => {
      const next = RIVER_LINE[k + 1];
      if (next === undefined || k % 4 !== 0) return;
      ctx.save();
      ctx.globalAlpha = (0.13 + 0.07 * Math.sin(k * 1.9)) * share;
      ctx.translate(point.x, point.z + Math.sin(k * 0.8) * 12);
      ctx.rotate(Math.atan2(next.z - point.z, next.x - point.x));
      ctx.drawImage(mist, -95, -point.width * 0.75, 190, point.width * 1.5);
      ctx.restore();
    });
  });
}

/* ---------- What moves ---------- */

/** The harbour light, going round. Seconds for once about, and how far it is seen, metres. */
const BEAM = { takes: 16, reach: 420, half: 0.075, from: 3.45 } as const;

/** Two long arms of light, turning over the water. With less motion asked for they rest on the river. */
export function paintBeam(
  ctx: Ink,
  p: Projector,
  lamp: { readonly x: number; readonly y: number },
  palette: MapPalette,
  seconds: number,
): void {
  const share = farNight(p, palette);
  if (share < 0.1) return;
  const squash = Math.cos(p.view.tilt);
  const turn = BEAM.from + (seconds / BEAM.takes) * Math.PI * 2;
  shining(ctx, () => {
    for (const [way, strength] of [
      [turn, 0.72],
      [turn + Math.PI, 0.42],
    ] as const) {
      const long = BEAM.reach * p.view.scale;
      const tip = (off: number) => ({
        x: lamp.x + Math.cos(way + off) * long,
        y: lamp.y + 16 + Math.sin(way + off) * long * squash,
      });
      const [a, b, end] = [tip(-BEAM.half), tip(BEAM.half), tip(0)];
      const light = ctx.createLinearGradient(lamp.x, lamp.y, end.x, end.y);
      light.addColorStop(0, `rgba(255, 236, 170, ${(strength * share).toFixed(3)})`);
      light.addColorStop(0.35, `rgba(255, 232, 170, ${(strength * share * 0.45).toFixed(3)})`);
      light.addColorStop(1, 'rgba(255, 232, 170, 0)');
      ctx.fillStyle = light;
      ctx.beginPath();
      ctx.moveTo(lamp.x, lamp.y - 1.5);
      ctx.lineTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.lineTo(lamp.x, lamp.y + 1.5);
      ctx.closePath();
      ctx.fill();
    }
  });
}
