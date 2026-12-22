/**
 * Puts a built landmark through the map's own view: the same lean and turn as
 * the houses, the same sun on its sides, a shadow as long as theirs, and snow
 * where snow would lie.
 */

import { MAP_LIMITS } from '../../motion.ts';
import { fade, mix, type MapPalette } from '../colours.ts';
import { WIND_FROM, hull, liftOf, runOf } from '../paintSolids.ts';
import { screenX, screenY, type Projector } from '../projection.ts';
import type { CityPoint } from '../types.ts';
import {
  AT_REST,
  dot,
  middleOf,
  type Face,
  type Light,
  type Model,
  type Moment,
  type Part,
  type V3,
} from './build.ts';

type Ink = CanvasRenderingContext2D;

const clamp = (value: number, low: number, high: number): number =>
  Math.max(low, Math.min(high, value));

/** Snow lies along the top of a curve, a little to the side the wind does not reach. */
const SNOW = { side: 0.16, line: 0.9 } as const;
/** The edge that lifts it off the roofs behind: dark and soft by day, a glow by night. */
const EDGE = { day: 'rgba(28, 40, 74, 0.34)', night: 'rgba(10, 16, 44, 0.6)', px: 2 } as const;

/** The moon stands where the sun did, and catches the edge that faces it. */
const RIM = { colour: '#cfe0ff', x: -1.3, y: -1, px: 1.6 } as const;

/** The far side of a snowy hill. */
const HILL_SHADE = { day: '#7f97c6', night: '#3b4f93' } as const;

/** How a face takes the light: a wall as the houses' walls do, a top as their roofs do. */
function shadeOf(p: Projector, [nx, ny, nz]: V3): number {
  const flat = Math.hypot(nx, nz);
  const across = flat < 0.01 ? 0 : (nx * p.cos - nz * p.sin) / flat;
  const wall = clamp(0.88 - across * 0.34, 0.5, 1.16);
  return ny < 0 ? wall * (1 + ny * 0.4) : wall + (1.1 - wall) * ny * ny;
}

/** Drawn in from its edge, so a rim of its own colour still says what it is. */
function inset(points: readonly V3[], by: number): readonly V3[] {
  const m = middleOf(points);
  return points.map((q): V3 => [
    q[0] + (m[0] - q[0]) * by,
    q[1] + (m[1] - q[1]) * by,
    q[2] + (m[2] - q[2]) * by,
  ]);
}

export interface ModelSize {
  /** Across, and foot to top as the city view shows it, in the model's units. */
  readonly wide: number;
  readonly tall: number;
  /** Where the front of its foot is, south of its origin; and its middle, east of it. */
  readonly front: number;
  readonly middle: number;
}

const posed = (part: Part, pose: (point: V3) => V3): Part => ({
  ...part,
  faces: part.faces.map((side) => ({ ...side, points: side.points.map(pose) })),
});

/** Everything there is of it while nothing moves. */
const standing = (model: Model): readonly Part[] => [
  ...model.parts,
  ...(model.moving ?? []).flatMap(({ parts, pose }) => {
    const at = pose(AT_REST);
    return at === null ? [] : parts.map((part) => posed(part, at));
  }),
];

/** A model measured the way the city view leans, so every landmark can be made one size. */
export function sizeOf(model: Model): ModelSize {
  const points = standing(model).flatMap(({ faces }) => faces.flatMap((side) => side.points));
  const [lean, lift] = [MAP_LIMITS.leanFar, liftOf(MAP_LIMITS.far)(10) / 10];
  const down = points.map(([, y, z]) => z * Math.cos(lean) - y * lift * Math.sin(lean));
  const xs = points.map(([x]) => x);
  const feet = points.filter(([, y]) => y < 4).map(([, , z]) => z);
  return {
    wide: Math.max(...xs) - Math.min(...xs),
    tall: Math.max(...down) - Math.min(...down),
    front: Math.max(...feet),
    middle: (Math.max(...xs) + Math.min(...xs)) / 2,
  };
}

interface Spot {
  readonly p: Projector;
  readonly foot: CityPoint;
  /** City metres one unit of the model takes. */
  readonly size: number;
  readonly palette: MapPalette;
}

/** The hand that paints a model where it stands: its shadow, its solids and its lamps. */
function brushAt(ctx: Ink, { p, foot, size, palette }: Spot) {
  const { tokens, light } = palette;
  /* Heights are drawn up from afar exactly as the houses' are. */
  const lift = liftOf(p.view.scale)(10) / 10;
  const trace = (points: readonly V3[]): void => {
    points.forEach(([x, y, z], k) => {
      const [east, south] = [foot.x + x * size, foot.z + z * size];
      const sx = screenX(p, east, south);
      const sy = screenY(p, east, south, y * size * lift);
      if (k === 0) ctx.moveTo(sx, sy);
      else ctx.lineTo(sx, sy);
    });
    ctx.closePath();
  };
  const fill = (points: readonly V3[], colour: string): void => {
    ctx.beginPath();
    trace(points);
    ctx.fillStyle = colour;
    ctx.fill();
    /* A hair of its own colour closes the seam to the next face. */
    ctx.strokeStyle = colour;
    ctx.lineWidth = 0.4;
    ctx.stroke();
  };
  ctx.lineJoin = 'round';

  const paintFace = ({ points, normal, colour, skin }: Face): void => {
    if (skin === 'glow' && light.night > 0.3) {
      fill(points, '#ffcf7d');
      return;
    }
    const lee = normal[1] - (normal[0] * WIND_FROM.x + normal[2] * WIND_FROM.z) * SNOW.side;
    if (palette.snowy && skin === 'round' && lee > SNOW.line) {
      fill(points, tokens.snow);
      return;
    }
    const shade = shadeOf(p, normal);
    if (palette.snowy && skin === 'slope' && normal[1] > 0.3) {
      /* White where the sun reaches it, blue on the far side, and a clear line between: a hill. */
      const [nx, , nz] = normal;
      const far = mix(HILL_SHADE.day, HILL_SHADE.night, light.night);
      const sunny = clamp(0.62 - (nx * p.cos - nz * p.sin) * 1.5, 0, 1);
      fill(points, mix(mix(tokens.snowShade, far, 0.85), tokens.snow, sunny));
      return;
    }
    /* Its lamps keep some of its own colour in it after dark. */
    const own = mix(colour, '#141a3c', clamp(1.1 - shade, 0, 0.6));
    const lit = palette.lit(colour, shade);
    fill(points, light.night === 0 ? lit : mix(lit, own, light.night * 0.4));
    if (!palette.snowy || skin !== 'roof' || normal[1] < 0.4) return;
    /* The side of a pitched roof the wind comes from is blown clear, as the houses' are. */
    if (normal[1] < 0.95 && normal[0] * WIND_FROM.x + normal[2] * WIND_FROM.z > 0.1) return;
    fill(inset(points, 0.12), tokens.snowShade);
    fill(inset(points, 0.18), tokens.snow);
  };

  const shadow = (parts: readonly Part[]): void => {
    /* Its shadow: every part let down onto the ground along the one sun; and close round its foot. */
    const run = runOf(palette, p.view.scale);
    const cast = parts.filter((part) => part.trim !== true);
    ctx.fillStyle = tokens.shadow;
    ctx.beginPath();
    for (const { faces } of cast) {
      const down = faces.flatMap(({ points }) =>
        points.map(([x, y, z]) => {
          const h = Math.min(y * lift, run.most / size);
          return { x: x + h * run.x, z: z + h * run.z };
        }),
      );
      trace(hull(down).map(({ x, z }): V3 => [x, 0, z]));
    }
    ctx.fill();
    const low = cast.flatMap(({ faces }) =>
      faces.flatMap(({ points, skin }) =>
        (skin === 'slope' ? [] : points).filter(([, y]) => y < 2).map(([x, , z]) => ({ x, z })),
      ),
    );
    if (low.length > 2) {
      ctx.beginPath();
      trace(hull(low).map(({ x, z }): V3 => [x * 1.07 + 0.6, 0, z * 1.07 + 0.6]));
      ctx.fill();
    }
  };

  const solids = (parts: readonly Part[]): void => {
    const lean = Math.sin(p.view.tilt);
    const eye: V3 = [p.sin * lean, Math.cos(p.view.tilt), p.cos * lean];
    const seen = parts.map((part) =>
      part.faces
        .filter((side) => dot(side.normal, eye) > 0.001)
        .map((side) => ({ side, near: dot(middleOf(side.points), eye) }))
        .sort((a, b) => a.near - b.near)
        .map(({ side }) => side),
    );

    ctx.beginPath();
    /* Not round a hillside: that runs into the ground it stands on. */
    for (const side of seen.flat()) if (side.skin !== 'slope') trace(side.points);
    ctx.strokeStyle = light.night > 0.5 ? EDGE.night : EDGE.day;
    ctx.lineWidth = EDGE.px * (light.night > 0.5 ? 1.25 : 1);
    ctx.stroke();
    if (light.dark > 0.3) {
      ctx.save();
      ctx.translate(RIM.x, RIM.y);
      ctx.strokeStyle = fade(RIM.colour, 0.8 * light.dark);
      ctx.lineWidth = RIM.px;
      ctx.stroke();
      ctx.restore();
    }
    for (const sides of seen) sides.forEach(paintFace);
  };

  const lamps = (lights: readonly Light[]): void => {
    if (light.night < 0.1) return;
    for (const { at, colour, reach } of lights) {
      const x = screenX(p, foot.x + at[0] * size, foot.z + at[2] * size);
      const y = screenY(p, foot.x + at[0] * size, foot.z + at[2] * size, at[1] * size * lift);
      const r = reach * 1.2 * size * p.view.scale;
      const halo = ctx.createRadialGradient(x, y, 0, x, y, r);
      halo.addColorStop(0, fade(colour, light.dark * 0.56));
      halo.addColorStop(1, fade(colour, 0));
      ctx.fillStyle = halo;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
  };
  return { shadow, solids, lamps };
}

/** The whole of it, or only what stands still when the rest is left to `paintMoving`. */
export function paintModel(ctx: Ink, model: Model, spot: Spot, stillOnly = false): void {
  const brush = brushAt(ctx, spot);
  brush.shadow(standing(model));
  brush.solids(stillOnly ? model.parts : standing(model));
  brush.lamps(model.lights);
  if (!stillOnly) for (const { lights = [] } of model.moving ?? []) brush.lamps(lights);
}

/** What moves of it, at one moment. */
export function paintMoving(ctx: Ink, model: Model, spot: Spot, moment: Moment): void {
  const brush = brushAt(ctx, spot);
  for (const { parts, lights = [], pose } of model.moving ?? []) {
    const at = pose(moment);
    if (at === null) continue;
    brush.solids(parts.map((part) => posed(part, at)));
    brush.lamps(lights);
  }
}
