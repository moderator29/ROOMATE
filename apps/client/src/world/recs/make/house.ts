/**
 * A lot built from its recipe (W-02), carrying planter slots (W-03) and
 * light slots (W-05).
 *
 * Lot space: x runs along the frontage, centred; z runs from the back of the
 * pavement (0) into the lot; the front of the house looks toward -z. Every
 * one of the seven axes changes what is built: the massing sets the volumes,
 * the material pair their surfaces, the roof and the move their shape, and
 * the boundary, planting and light sets what stands in front.
 *
 * Residential board: flat roofs with parapets, cladding over a darker base,
 * large black-framed glazing, deep slab edges with timber soffits, glass
 * rails, hedges, lawns, driveways and garages; storeys of 3.0 m and up.
 */

import {
  LOT_LIGHT_SETS,
  LOT_MATERIAL_SURFACES,
  PLANTING_BAND,
  type LightSlot,
  type LightSlotKind,
  type LotRecipe,
  type PlanterSlot,
  type ShowcaseStreet,
  type RecsSurfaceId,
} from '@roomate/content';
import { box, drum, mass, place, standing, steady, type Part } from '../kit/parts.ts';
import { lightSlot } from './lights.ts';
import {
  fillPlanterSlot,
  hedge,
  matureTree,
  palmTree,
  pineTree,
  smallPlant,
  youngTree,
} from './planting.ts';

export interface LotBuild {
  readonly parts: Part[];
  readonly planters: PlanterSlot[];
  readonly lights: LightSlot[];
  /** Solid footprints in lot space, for cameras and colliders. */
  readonly footprints: { x: number; z: number; w: number; d: number }[];
  /** Where the front door is, in lot space. */
  readonly door: { x: number; z: number };
  /** Where the drive meets the pavement, or null when the lot has none. */
  readonly driveX: number | null;
}

interface Volume {
  readonly x: number;
  /** Front wall. */
  readonly z: number;
  readonly w: number;
  readonly d: number;
  readonly base: number;
  readonly floors: number;
  readonly body: RecsSurfaceId;
}

interface Ctx {
  readonly recipe: LotRecipe;
  readonly street: ShowcaseStreet;
  readonly parts: Part[];
  readonly planters: PlanterSlot[];
  readonly lights: LightSlot[];
  readonly mat: {
    body: RecsSurfaceId;
    base: RecsSurfaceId;
    accent: RecsSurfaceId;
    frame: RecsSurfaceId;
  };
  readonly seed: number;
  readonly h: number;
  /** Which light fixtures this lot may use. */
  readonly has: (kind: LightSlotKind) => boolean;
}

/** Ground level inside a lot: level with the pavement. */
const G = 0.14;
const LIT_SHARE = 0.68;
const WARMS = ['#ffb466', '#ffc98a', '#f7a55c', '#ffd7a3'] as const;

type Side = 'front' | 'left' | 'right' | 'back';
const TURN: Record<Side, number> = {
  front: 0,
  left: Math.PI / 2,
  right: -Math.PI / 2,
  back: Math.PI,
};

/** A window: a dark frame, a room behind it that is lit or not, glass over that, and mullions. */
function windowParts(ctx: Ctx, w: number, h: number, index: number, forceLit = false): Part[] {
  const lit = forceLit || steady(ctx.seed + index * 3.1, index + 0.7) < LIT_SHARE;
  return framedWindow(w, h, lit, ctx.mat.frame, ctx.seed + index);
}

/** The same window for anything that is not a lot: faces -z, centred on the origin. */
export function framedWindow(
  w: number,
  h: number,
  lit: boolean,
  frame: RecsSurfaceId,
  seed: number,
): Part[] {
  const ctx = { mat: { frame }, seed };
  const index = 1;
  const parts: Part[] = [box(ctx.mat.frame, 0, 0, -0.03, w + 0.14, h + 0.14, 0.12)];
  if (lit) {
    const warm = WARMS[Math.floor(steady(index, ctx.seed) * WARMS.length)] ?? WARMS[0];
    parts.push(box('glowWarm', 0, 0, -0.095, w, h, 0.02, { tint: warm, tag: 'window-lit' }));
    /* A curtain to one side and a shade line: a room, not a light box. */
    parts.push(box('glowWarm', -w / 2 + w * 0.09, 0, -0.1, w * 0.18, h, 0.02, { tint: '#d98a52' }));
    if (h > 1.6)
      parts.push(
        box('glowWarm', w * 0.18, h * 0.22, -0.1, Math.min(0.7, w * 0.3), 0.26, 0.02, {
          tint: '#fff0cf',
        }),
      );
  } else {
    parts.push(box('fabricCharcoal', 0, 0, -0.095, w, h, 0.02, { tint: '#22262b' }));
  }
  parts.push(box('glass', 0, 0, -0.115, w, h, 0.015, { tag: 'glazing' }));
  const bars = Math.max(0, Math.round(w / 1.25) - 1);
  for (let i = 1; i <= bars; i += 1) {
    parts.push(box(ctx.mat.frame, -w / 2 + (i * w) / (bars + 1), 0, -0.125, 0.05, h, 0.03));
  }
  return parts;
}

function addWindow(
  ctx: Ctx,
  v: Volume,
  side: Side,
  along: number,
  y: number,
  w: number,
  h: number,
  index: number,
  lit = false,
): void {
  const cx = v.x;
  const cz = v.z + v.d / 2;
  const at =
    side === 'front'
      ? { x: cx + along, z: v.z }
      : side === 'back'
        ? { x: cx - along, z: v.z + v.d }
        : side === 'left'
          ? { x: v.x - v.w / 2, z: cz + along }
          : { x: v.x + v.w / 2, z: cz - along };
  ctx.parts.push(...place(windowParts(ctx, w, h, index, lit), at.x, y, at.z, TURN[side]));
}

/** The walls of one volume: a darker base band, the body, and rows of windows. */
function addVolume(
  ctx: Ctx,
  v: Volume,
  options: { windowWall?: boolean; sides?: boolean } = {},
): void {
  const height = v.floors * ctx.h;
  const cz = v.z + v.d / 2;
  ctx.parts.push(
    standing(v.body, v.x, v.base, cz, v.w, height, v.d, { tag: 'wall' }),
    standing(ctx.mat.base, v.x, v.base, cz, v.w + 0.08, v.base <= G ? 0.55 : 0.18, v.d + 0.08, {
      tag: 'base-band',
    }),
  );
  for (let floor = 0; floor < v.floors; floor += 1) {
    const y0 = v.base + floor * ctx.h;
    const ground = floor === 0 && v.base <= G;
    if (ground && options.windowWall === true) {
      /* The living room: glass from floor to soffit across most of the front. */
      addWindow(ctx, v, 'front', v.w * 0.08, y0 + 1.32, v.w * 0.62, 2.5, floor * 10 + 1, true);
    } else {
      const bays = Math.max(1, Math.round(v.w / 3.4));
      for (let bay = 0; bay < bays; bay += 1) {
        const along = -v.w / 2 + ((bay + 0.5) * v.w) / bays;
        const tall = (bay + floor) % 2 === 0;
        addWindow(
          ctx,
          v,
          'front',
          along,
          y0 + (tall ? 1.45 : 1.6),
          Math.min(2.4, v.w / bays - 1),
          tall ? 2 : 1.3,
          floor * 10 + bay,
        );
      }
    }
    if (options.sides !== false) {
      const sideBays = Math.max(1, Math.round(v.d / 4.5));
      for (let bay = 0; bay < sideBays; bay += 1) {
        const along = -v.d / 2 + ((bay + 0.5) * v.d) / sideBays;
        addWindow(ctx, v, 'left', along, y0 + 1.6, 1.5, 1.3, floor * 10 + bay + 40);
        addWindow(ctx, v, 'right', along, y0 + 1.6, 1.5, 1.3, floor * 10 + bay + 60);
      }
    }
    if (floor > 0) {
      /* A shadow line at each floor, so the wall reads as storeys. */
      ctx.parts.push(standing(ctx.mat.base, v.x, y0 - 0.04, cz, v.w + 0.04, 0.08, v.d + 0.04));
    }
  }
}

/** A front door: frame, timber leaf, glazed side light, a step, a canopy slab and its light. */
function addDoor(ctx: Ctx, x: number, z: number, base: number): void {
  ctx.parts.push(
    standing(ctx.mat.frame, x, base, z - 0.04, 1.3, 2.3, 0.12),
    standing('timberDark', x - 0.1, base + 0.03, z - 0.09, 0.95, 2.16, 0.06, { tag: 'door' }),
    standing('glowWarm', x + 0.5, base + 0.1, z - 0.09, 0.18, 2, 0.04, { tint: '#ffc98a' }),
    standing('steel', x - 0.46, base + 1, z - 0.14, 0.04, 0.32, 0.04),
    standing('stonePale', x, base - 0.14, z - 0.7, 1.9, 0.16, 1.4),
    box(ctx.mat.frame, x, base + 2.52, z - 0.75, 2.2, 0.12, 1.5, { tag: 'canopy' }),
    box('timber', x, base + 2.45, z - 0.75, 2.1, 0.03, 1.4),
  );
  if (ctx.has('soffit-downlight'))
    ctx.lights.push(lightSlot('soffit-downlight', x, base + 2.43, z - 0.8, base));
  if (ctx.has('wall-washer'))
    ctx.lights.push(lightSlot('wall-washer', x + 1.2, base + 2.2, z - 0.12, base));
}

function addGarage(ctx: Ctx, x: number, z: number, w: number): void {
  ctx.parts.push(
    standing(ctx.mat.frame, x, G, z - 0.03, w + 0.2, 2.5, 0.1),
    standing(
      ctx.mat.accent === 'renderWhite' || ctx.mat.accent === 'renderCream'
        ? 'timberDark'
        : ctx.mat.accent,
      x,
      G + 0.04,
      z - 0.08,
      w,
      2.34,
      0.05,
      { tag: 'garage-door' },
    ),
  );
  for (let i = 1; i < 5; i += 1)
    ctx.parts.push(box(ctx.mat.frame, x, G + i * 0.47, z - 0.11, w, 0.02, 0.02));
}

/** A parapet: four low walls and a coping round a roof. */
function parapet(v: Volume, top: number, surface: RecsSurfaceId, height = 0.4): Part[] {
  const cz = v.z + v.d / 2;
  return [
    standing(surface, v.x, top, v.z + 0.1, v.w + 0.1, height, 0.22, { tag: 'parapet' }),
    standing(surface, v.x, top, v.z + v.d - 0.1, v.w + 0.1, height, 0.22),
    standing(surface, v.x - v.w / 2 + 0.1, top, cz, 0.22, height, v.d),
    standing(surface, v.x + v.w / 2 - 0.1, top, cz, 0.22, height, v.d),
    standing('roofDark', v.x, top - 0.02, cz, v.w - 0.3, 0.06, v.d - 0.3),
  ];
}

/** A glass rail with a steel top: balconies, terraces, roof edges. */
export function glassRail(x: number, base: number, z: number, length: number, rotY = 0): Part[] {
  const parts: Part[] = [
    standing('glassRail', 0, 0.06, 0, length, 1, 0.025, { tag: 'glass-rail' }),
    standing('steel', 0, 1.06, 0, length, 0.04, 0.06),
    standing('metalDark', 0, 0, 0, length, 0.06, 0.06),
  ];
  const posts = Math.max(2, Math.round(length / 1.6) + 1);
  for (let i = 0; i < posts; i += 1) {
    parts.push(standing('steel', -length / 2 + (i * length) / (posts - 1), 0, 0, 0.04, 1.06, 0.05));
  }
  return place(parts, x, base, z, rotY);
}

function addRoof(ctx: Ctx, v: Volume): void {
  const top = v.base + v.floors * ctx.h;
  const cz = v.z + v.d / 2;
  const band = PLANTING_BAND[ctx.recipe.planting];
  switch (ctx.recipe.roof) {
    case 'flat-parapet':
      ctx.parts.push(
        ...parapet(v, top, ctx.mat.frame === 'metalDark' ? 'roofDark' : ctx.mat.accent),
      );
      break;
    case 'deep-slab': {
      /* The slab edge as an eave: 0.4 m thick, 1.7 m deep at the front, a timber soffit with downlights. */
      const front = 1.7;
      const side = 0.9;
      ctx.parts.push(
        box(
          'renderWhite',
          v.x,
          top + 0.2,
          cz - (front - side) / 2,
          v.w + side * 2,
          0.4,
          v.d + front + side,
          { tag: 'slab-eave' },
        ),
        box('timber', v.x, top - 0.02, v.z - front / 2, v.w + side * 2 - 0.1, 0.04, front - 0.1, {
          tag: 'soffit',
        }),
        box(
          'roofDark',
          v.x,
          top + 0.42,
          cz - (front - side) / 2,
          v.w + side * 2 - 0.5,
          0.04,
          v.d + front + side - 0.5,
        ),
      );
      if (ctx.has('soffit-downlight')) {
        const count = Math.max(2, Math.round(v.w / 2.4));
        for (let i = 0; i < count; i += 1) {
          ctx.lights.push(
            lightSlot(
              'soffit-downlight',
              v.x - v.w / 2 + ((i + 0.5) * v.w) / count,
              top - 0.04,
              v.z - front * 0.55,
              v.base,
            ),
          );
        }
      }
      break;
    }
    case 'roof-terrace': {
      ctx.parts.push(
        standing('deck', v.x, top, cz, v.w - 0.1, 0.08, v.d - 0.1, { tag: 'roof-deck' }),
        ...glassRail(v.x, top + 0.08, v.z + 0.06, v.w - 0.1),
        ...glassRail(v.x - v.w / 2 + 0.06, top + 0.08, cz, v.d - 0.1, Math.PI / 2),
        ...glassRail(v.x + v.w / 2 - 0.06, top + 0.08, cz, v.d - 0.1, Math.PI / 2),
        ...glassRail(v.x, top + 0.08, v.z + v.d - 0.06, v.w - 0.1),
      );
      /* A pergola over the back half, and a planter along the front. */
      const pw = Math.min(4.2, v.w * 0.5);
      for (const [px, pz] of [
        [-1, 0.55],
        [1, 0.55],
        [-1, 0.9],
        [1, 0.9],
      ] as const) {
        ctx.parts.push(
          standing(ctx.mat.frame, v.x + (px * pw) / 2, top + 0.08, v.z + v.d * pz, 0.1, 2.3, 0.1),
        );
      }
      for (let i = 0; i < 7; i += 1) {
        ctx.parts.push(
          box(
            'timber',
            v.x - pw / 2 + (i * pw) / 6,
            top + 2.42,
            v.z + v.d * 0.725,
            0.07,
            0.14,
            v.d * 0.35 + 0.5,
            { tag: 'pergola' },
          ),
        );
      }
      ctx.parts.push(
        standing('fabricCream', v.x - 0.5, top + 0.08, v.z + v.d * 0.72, 0.7, 0.36, 1.9),
        standing('fabricCream', v.x + 0.5, top + 0.08, v.z + v.d * 0.72, 0.7, 0.36, 1.9),
      );
      ctx.planters.push({
        kind: 'roof-bed',
        x: v.x,
        y: top + 0.56,
        z: v.z + 0.55,
        length: v.w - 1.2,
        width: 0.6,
        rotY: 0,
      });
      if (ctx.has('step-light'))
        ctx.lights.push(lightSlot('step-light', v.x, top + 0.3, v.z + v.d * 0.5, top + 0.08));
      break;
    }
    case 'pitched': {
      const rise = Math.min(2.6, v.w * 0.28);
      const run = v.w / 2 + 0.35;
      const slope = Math.hypot(run, rise);
      const angle = Math.atan2(rise, run);
      for (const side of [-1, 1]) {
        ctx.parts.push(
          box(
            'roofTile',
            v.x + (side * run) / 2,
            top + rise / 2 + 0.06,
            cz,
            slope,
            0.14,
            v.d + 0.7,
            {
              tiltZ: side * -angle,
              tag: 'pitched-roof',
            },
          ),
        );
      }
      /* The gable ends, stepped in to follow the pitch. */
      const steps = 5;
      for (let i = 0; i < steps; i += 1) {
        const w = v.w * (1 - (i + 0.5) / steps);
        for (const z of [v.z + 0.02, v.z + v.d - 0.02]) {
          ctx.parts.push(
            standing(
              v.body,
              v.x,
              top + (i * rise) / steps,
              z + (z > cz ? -0.1 : 0.1),
              w,
              rise / steps + 0.01,
              0.24,
            ),
          );
        }
      }
      ctx.parts.push(
        standing(
          ctx.mat.base,
          v.x + v.w * 0.22,
          top + rise * 0.3,
          cz + v.d * 0.2,
          0.7,
          rise + 0.9,
          0.7,
          { tag: 'chimney' },
        ),
        standing(
          'roofDark',
          v.x + v.w * 0.22,
          top + rise * 1.3 + 0.9,
          cz + v.d * 0.2,
          0.82,
          0.08,
          0.82,
        ),
      );
      break;
    }
    case 'setback-crown': {
      const inset = Math.min(2.4, v.w * 0.14);
      const crown: Volume = {
        ...v,
        x: v.x,
        z: v.z + inset,
        w: v.w - inset * 2,
        d: v.d - inset * 2,
        base: top,
        floors: 1,
        body: ctx.mat.accent,
      };
      ctx.parts.push(...parapet(v, top, 'roofDark', 0.3));
      ctx.parts.push(...glassRail(v.x, top, v.z + 0.3, v.w - 0.6));
      ctx.parts.push(
        standing('glowWarm', crown.x, top, crown.z + crown.d / 2, crown.w, ctx.h, crown.d, {
          tint: '#f7a55c',
          tag: 'crown-lantern',
        }),
        standing(
          'glass',
          crown.x,
          top,
          crown.z + crown.d / 2,
          crown.w + 0.06,
          ctx.h,
          crown.d + 0.06,
        ),
        box(
          'renderWhite',
          crown.x,
          top + ctx.h + 0.18,
          crown.z + crown.d / 2,
          crown.w + 2,
          0.36,
          crown.d + 2,
          { tag: 'crown-slab' },
        ),
      );
      const fins = Math.max(3, Math.round(crown.w / 1.5));
      for (let i = 0; i <= fins; i += 1) {
        ctx.parts.push(
          standing(
            ctx.mat.accent,
            crown.x - crown.w / 2 + (i * crown.w) / fins,
            top,
            crown.z - 0.12,
            0.12,
            ctx.h,
            0.3,
          ),
        );
      }
      ctx.planters.push({
        kind: 'roof-bed',
        x: v.x,
        y: top + 0.5,
        z: v.z + 0.9,
        length: v.w - 2,
        width: 0.7,
        rotY: 0,
      });
      break;
    }
    case 'planted-roof': {
      ctx.parts.push(
        ...parapet(v, top, ctx.mat.frame === 'metalDark' ? 'roofDark' : ctx.mat.accent, 0.5),
      );
      ctx.parts.push(
        standing('lawn', v.x, top + 0.02, cz, v.w - 0.7, 0.1, v.d - 0.7, {
          tint: '#7f9a58',
          tag: 'green-roof',
        }),
      );
      ctx.planters.push(
        {
          kind: 'roof-bed',
          x: v.x,
          y: top + 0.6,
          z: v.z + 0.7,
          length: v.w - 1.4,
          width: 0.8,
          rotY: 0,
        },
        {
          kind: 'roof-bed',
          x: v.x,
          y: top + 0.6,
          z: v.z + v.d - 0.7,
          length: v.w - 1.4,
          width: 0.8,
          rotY: 0,
        },
      );
      for (let i = 0; i < 4; i += 1) {
        ctx.parts.push(
          ...place(
            smallPlant(band === 'tropical' ? 'broadleaf' : 'grass-tuft', ctx.seed + i),
            v.x - v.w * 0.3 + i * v.w * 0.2,
            top + 0.12,
            cz + (i % 2 === 0 ? -1 : 1) * v.d * 0.15,
          ),
        );
      }
      break;
    }
  }
}

/** The one strong move. Each is a different thing to build, never a tint. */
function addMove(ctx: Ctx, main: Volume, driveX: number): void {
  const top = main.base + main.floors * ctx.h;
  const cz = main.z + main.d / 2;
  const away = driveX > 0 ? -1 : 1;
  switch (ctx.recipe.move) {
    case 'floating-roof': {
      /* A ribbon of glass, then a roof plane that hovers on it, far out past the walls. */
      const out = 2.1;
      ctx.parts.push(
        standing('glowWarm', main.x, top + 0.42, cz, main.w - 0.3, 0.62, main.d - 0.3, {
          tint: '#ffc98a',
          tag: 'clerestory',
        }),
        standing('glass', main.x, top + 0.42, cz, main.w - 0.2, 0.62, main.d - 0.2),
        box(ctx.mat.frame, main.x, top + 1.2, cz, main.w + out * 2, 0.3, main.d + out * 2, {
          tag: 'floating-roof',
        }),
        box('timber', main.x, top + 1.04, cz, main.w + out * 2 - 0.1, 0.03, main.d + out * 2 - 0.1),
      );
      for (const sx of [-1, 1]) {
        ctx.parts.push(
          standing(
            'steel',
            main.x + sx * (main.w / 2 + out - 0.4),
            G,
            main.z - out + 0.4,
            0.1,
            top + 1.05 - G,
            0.1,
          ),
        );
      }
      if (ctx.has('soffit-downlight') || ctx.has('tree-uplight') || ctx.has('lamp-head')) {
        for (let i = 0; i < 4; i += 1) {
          ctx.lights.push(
            lightSlot(
              'soffit-downlight',
              main.x - main.w / 2 + ((i + 0.5) * main.w) / 4,
              top + 1.02,
              main.z - out * 0.55,
              G,
            ),
          );
        }
      }
      break;
    }
    case 'planted-split': {
      /* The house is cut in two by a planted gap, with a glazed link at the back of it. */
      const gx = main.x + away * (main.w / 2 + 0.9);
      ctx.parts.push(
        standing('glowWarm', gx, G, main.z + main.d * 0.62, 1.8, main.floors * ctx.h - 0.2, 0.3, {
          tint: '#ffc98a',
        }),
        standing(
          'glass',
          gx,
          G,
          main.z + main.d * 0.62 - 0.2,
          1.8,
          main.floors * ctx.h - 0.2,
          0.03,
          { tag: 'glazed-link' },
        ),
        standing('hedge', gx, G, main.z + main.d * 0.3, 1.5, main.floors * ctx.h * 0.86, 0.22, {
          tag: 'green-wall',
        }),
      );
      ctx.planters.push({
        kind: 'slab-edge',
        x: gx,
        y: G + 0.5,
        z: main.z + 0.6,
        length: 2.6,
        width: 1.3,
        rotY: Math.PI / 2,
      });
      ctx.parts.push(...youngTree(gx, G, main.z + 1.9).filter((part) => part.tag !== 'tree-pit'));
      if (ctx.has('tree-uplight'))
        ctx.lights.push(lightSlot('tree-uplight', gx + 0.4, G + 0.08, main.z + 1.5, G));
      const wing: Volume = {
        ...main,
        x: gx + away * (0.9 + main.w * 0.2),
        w: main.w * 0.4,
        z: main.z + 1.2,
        d: main.d - 1.2,
        floors: Math.max(1, main.floors - 1),
        body: ctx.mat.accent,
      };
      addVolume(ctx, wing, { sides: false });
      ctx.parts.push(...parapet(wing, wing.base + wing.floors * ctx.h, 'roofDark', 0.3));
      break;
    }
    case 'raised-box': {
      /* A box in the accent material pushed out over the drive on two thin legs. */
      const w = Math.min(6.4, main.w * 0.6);
      const x = main.x + (driveX > 0 ? 1 : -1) * (main.w / 2 - w / 2 + 0.6);
      const reach = 3.2;
      const base = main.base + Math.max(1, main.floors - 1) * ctx.h;
      ctx.parts.push(
        standing(ctx.mat.accent, x, base, main.z - reach / 2 + 0.3, w, ctx.h + 0.1, reach + 0.6, {
          tag: 'raised-box',
        }),
        box('timber', x, base - 0.02, main.z - reach / 2, w - 0.1, 0.04, reach - 0.1),
        standing('steel', x - w / 2 + 0.3, G, main.z - reach + 0.3, 0.12, base - G, 0.12),
        standing('steel', x + w / 2 - 0.3, G, main.z - reach + 0.3, 0.12, base - G, 0.12),
      );
      ctx.parts.push(
        ...place(
          windowParts(ctx, w - 1, ctx.h - 0.9, 91, true),
          x,
          base + ctx.h / 2 + 0.05,
          main.z - reach,
        ),
      );
      ctx.lights.push(
        lightSlot('soffit-downlight', x - w / 4, base - 0.05, main.z - reach / 2, G),
        lightSlot('soffit-downlight', x + w / 4, base - 0.05, main.z - reach / 2, G),
      );
      break;
    }
    case 'curved-wall': {
      /* A wall that sweeps round the entrance corner in one curve. */
      const radius = Math.min(4.4, main.w * 0.4);
      const cx = main.x + away * (main.w / 2 - 0.2);
      const centreZ = main.z - 0.2;
      const steps = 14;
      for (let i = 0; i < steps; i += 1) {
        const t = (i + 0.5) / steps;
        const angle = Math.PI * 0.5 + away * t * Math.PI * 0.6 * -1;
        const px = cx + Math.cos(angle) * radius * away * -1;
        const pz = centreZ - Math.sin(angle) * radius + radius;
        ctx.parts.push(
          standing(
            ctx.mat.accent,
            px,
            G,
            pz,
            (radius * Math.PI * 0.6) / steps + 0.06,
            2.7 + (main.floors > 1 ? 0.6 : 0),
            0.3,
            {
              rotY: -angle * away * -1 + Math.PI / 2,
              tag: 'curved-wall',
            },
          ),
        );
        if (i % 4 === 1 && ctx.has('wall-washer'))
          ctx.lights.push(lightSlot('wall-washer', px, G + 0.12, pz - 0.5, G));
      }
      ctx.planters.push({
        kind: 'slab-edge',
        x: cx - away * 1.4,
        y: G + 0.5,
        z: main.z - radius * 0.2,
        length: 2.4,
        width: 0.7,
        rotY: 0,
      });
      break;
    }
    case 'glass-lantern': {
      /* A glass stair tower that stands a storey above the roof and glows after dark. */
      const x = main.x + away * (main.w / 2 - 1.5);
      const height = top + 1.7 - G;
      ctx.parts.push(
        standing('glowWarm', x, G, main.z - 0.5, 2.3, height, 2.3, {
          tint: '#ffc98a',
          tag: 'lantern-core',
        }),
        standing('glass', x, G, main.z - 0.5, 2.5, height, 2.5, { tag: 'glass-lantern' }),
        standing(ctx.mat.frame, x, G + height, main.z - 0.5, 2.8, 0.16, 2.8),
      );
      for (const [sx, sz] of [
        [-1, -1],
        [1, -1],
        [-1, 1],
        [1, 1],
      ] as const) {
        ctx.parts.push(
          standing(ctx.mat.frame, x + sx * 1.25, G, main.z - 0.5 + sz * 1.25, 0.09, height, 0.09),
        );
      }
      for (let y = G + ctx.h; y < G + height - 0.4; y += ctx.h / 2) {
        ctx.parts.push(
          box(ctx.mat.frame, x, y, main.z - 1.76, 2.5, 0.05, 0.05),
          box('timber', x, y - 0.3, main.z - 0.5, 1.5, 0.05, 0.9, { tiltZ: 0.5 }),
        );
      }
      break;
    }
    case 'courtyard-tree': {
      /* An open court in front of the door, framed by a slab ring, with a tree through it. */
      const x = main.x + away * (main.w / 2 - 2.4);
      const z = main.z - 2.6;
      const size = 4.6;
      const height = Math.min(top - G, ctx.h + 0.4);
      for (const [sx, sz] of [
        [-1, -1],
        [1, -1],
      ] as const) {
        ctx.parts.push(
          standing(
            ctx.mat.frame,
            x + (sx * size) / 2,
            G,
            z + (sz * size) / 2 + 0.1,
            0.16,
            height,
            0.16,
          ),
        );
      }
      ctx.parts.push(
        box('renderWhite', x, G + height + 0.15, z - size / 2 + 0.25, size + 0.4, 0.3, 0.5, {
          tag: 'court-frame',
        }),
        box('renderWhite', x - size / 2 + 0.05, G + height + 0.15, z, 0.5, 0.3, size),
        box('renderWhite', x + size / 2 - 0.05, G + height + 0.15, z, 0.5, 0.3, size),
        standing('gravel', x, G, z, size - 0.4, 0.04, size - 0.4),
        standing('stonePale', x, G, z, 2.2, 0.42, 2.2),
        standing('mulch', x, G + 0.42, z, 1.8, 0.03, 1.8),
        ...matureTree(x, G + 0.4, z).map((part) => ({ ...part, tag: part.tag ?? 'court-tree' })),
      );
      ctx.lights.push(lightSlot('tree-uplight', x + 0.7, G + 0.5, z + 0.6, G + 0.44));
      break;
    }
  }
}

function addBoundary(ctx: Ctx, w: number, driveX: number, pathX: number): void {
  const openings = [
    { x: driveX, half: 2 },
    { x: pathX, half: 0.9 },
  ].sort((a, b) => a.x - b.x);
  const runs: [number, number][] = [];
  let cursor = -w / 2 + 0.2;
  for (const gap of openings) {
    if (gap.x - gap.half > cursor + 0.3) runs.push([cursor, gap.x - gap.half]);
    cursor = Math.max(cursor, gap.x + gap.half);
  }
  if (cursor < w / 2 - 0.5) runs.push([cursor, w / 2 - 0.2]);
  const z = 0.5;
  const post = (x: number, h: number, surface: RecsSurfaceId): Part =>
    standing(surface, x, G, z, 0.36, h, 0.36);

  for (const [a, b] of runs) {
    const mid = (a + b) / 2;
    const len = b - a;
    switch (ctx.recipe.boundary) {
      case 'clipped-hedge':
        ctx.parts.push(...hedge(mid, G, z, len, 1.05, 0.8));
        break;
      case 'low-wall-hedge':
        ctx.parts.push(
          standing(ctx.mat.base, mid, G, z, len, 0.6, 0.3, { tag: 'garden-wall' }),
          standing('stonePale', mid, G + 0.6, z, len + 0.04, 0.06, 0.36),
          ...hedge(mid, G, z + 0.75, len - 0.2, 1.2, 0.7),
        );
        break;
      case 'walled-gate':
        ctx.parts.push(
          standing('renderWhite', mid, G, z, len, 2.1, 0.3, { tag: 'estate-wall' }),
          standing('stonePale', mid, G + 2.1, z, len + 0.06, 0.08, 0.4),
          standing(ctx.mat.base, mid, G, z, len + 0.04, 0.4, 0.34),
          post(a + 0.18, 2.4, 'stonePale'),
          post(b - 0.18, 2.4, 'stonePale'),
        );
        if (ctx.has('wall-washer'))
          ctx.lights.push(lightSlot('wall-washer', mid, G + 0.1, z - 0.45, G));
        break;
      case 'open-lawn':
        for (let x = a + 0.8; x < b - 0.4; x += 1.7)
          ctx.parts.push(mass('hedge', x, G + 0.3, z + 0.4, 0.8, 0.6, 0.8));
        break;
      case 'timber-screen': {
        ctx.parts.push(
          standing('timber', mid, G + 0.08, z, len, 1.55, 0.07, { tag: 'timber-screen' }),
          standing(ctx.mat.frame, mid, G + 1.63, z, len, 0.05, 0.1),
          standing(ctx.mat.base, mid, G, z, len, 0.1, 0.16),
        );
        for (let x = a; x <= b + 0.01; x += Math.max(1.8, len / Math.max(1, Math.round(len / 2.2))))
          ctx.parts.push(standing(ctx.mat.frame, x, G, z, 0.1, 1.68, 0.12));
        break;
      }
      case 'railings': {
        ctx.parts.push(
          standing(ctx.mat.body, mid, G, z, len, 0.5, 0.3, { tag: 'dwarf-wall' }),
          standing('stonePale', mid, G + 0.5, z, len + 0.04, 0.07, 0.36),
          box('metalDark', mid, G + 1.42, z, len, 0.04, 0.04),
          box('metalDark', mid, G + 0.72, z, len, 0.03, 0.03),
        );
        for (let x = a + 0.1; x < b; x += 0.22)
          ctx.parts.push(drum('metalDark', x, G + 0.57, z, 0.03, 0.92));
        ctx.parts.push(post(a + 0.18, 1.5, ctx.mat.body), post(b - 0.18, 1.5, ctx.mat.body));
        break;
      }
      case 'podium-kerb':
        ctx.planters.push({
          kind: 'podium-bed',
          x: mid,
          y: G + 0.52,
          z: z + 0.5,
          length: Math.max(1.5, len - 1.5),
          width: 1.2,
          rotY: 0,
        });
        ctx.parts.push(
          standing('stonePale', mid, G, z + 0.5, Math.max(1.5, len - 1.5) + 0.3, 0.1, 1.5),
        );
        break;
      case 'post-and-rail':
        for (let x = a; x <= b + 0.01; x += 2.2)
          ctx.parts.push(standing('timberDark', x, G, z, 0.13, 1.1, 0.13));
        for (const y of [0.5, 0.92])
          ctx.parts.push(box('timberDark', mid, G + y, z, len, 0.1, 0.05));
        break;
    }
  }

  /* The gate at the drive, where the boundary has one, and the name on the post beside the path. */
  if (ctx.recipe.boundary === 'walled-gate') {
    ctx.parts.push(
      standing('bronze', driveX, G + 0.06, z, 3.9, 1.9, 0.06, { tag: 'gate' }),
      standing(ctx.mat.frame, driveX, G + 1.96, z, 3.9, 0.06, 0.1),
    );
  }
  ctx.parts.push(
    standing('stonePale', pathX + 1.15, G, z, 0.4, 1.2, 0.26, { tag: 'name-post' }),
    standing('metalDark', pathX + 1.15, G + 0.78, z - 0.14, 0.26, 0.2, 0.02),
  );
  if (ctx.has('lamp-head')) {
    ctx.parts.push(
      drum('metalDark', pathX - 1.2, G, z, 0.1, 2.3),
      box('glowLamp', pathX - 1.2, G + 2.5, z, 0.26, 0.4, 0.26),
      box('metalDark', pathX - 1.2, G + 2.74, z, 0.36, 0.05, 0.36),
    );
    ctx.lights.push(lightSlot('lamp-head', pathX - 1.2, G + 2.3, z, G));
  }
}

function addPlanting(
  ctx: Ctx,
  w: number,
  depth: number,
  frontZ: number,
  driveX: number,
  pathX: number,
): void {
  const side = driveX > 0 ? -1 : 1;
  const free = (x: number): boolean => Math.abs(x - driveX) > 2.6 && Math.abs(x - pathX) > 1.4;
  const yard = Math.max(1.5, frontZ - 1.6);
  const uplight = (x: number, z: number): void => {
    if (ctx.has('tree-uplight'))
      ctx.lights.push(lightSlot('tree-uplight', x + 0.5, G + 0.08, z - 0.4, G));
  };
  const bed = (x: number, z: number, bw: number, bd: number): void => {
    ctx.parts.push(standing('mulch', x, G, z, bw, 0.05, bd, { tag: 'bed' }));
  };
  const spots = [side * w * 0.3, side * w * 0.1, -side * w * 0.36, side * w * 0.42].filter(free);
  switch (ctx.recipe.planting) {
    case 'temperate-lawn': {
      const x = spots[0] ?? side * w * 0.3;
      ctx.parts.push(
        ...youngTree(x, G, 1.6 + yard * 0.5).filter((part) => part.tag !== 'tree-pit'),
      );
      uplight(x, 1.6 + yard * 0.5);
      bed(side * w * 0.2, frontZ - 0.7, w * 0.4, 1);
      for (let i = 0; i < 5; i += 1)
        ctx.parts.push(
          ...place(
            smallPlant(i % 2 === 0 ? 'box-shrub' : 'flowering', ctx.seed + i),
            side * w * 0.2 - w * 0.17 + i * w * 0.085,
            G + 0.05,
            frontZ - 0.7,
          ),
        );
      break;
    }
    case 'cottage-mixed': {
      bed(side * w * 0.22, 1.7 + yard * 0.3, w * 0.42, yard * 0.6);
      const kinds = [
        'flowering',
        'grass-tuft',
        'box-shrub',
        'flowering',
        'fern',
        'grass-tuft',
      ] as const;
      for (let i = 0; i < 10; i += 1) {
        const kind = kinds[i % kinds.length] ?? 'flowering';
        ctx.parts.push(
          ...place(
            smallPlant(kind, ctx.seed + i * 2),
            side * w * 0.22 + (steady(i, ctx.seed) - 0.5) * w * 0.38,
            G + 0.05,
            1.7 + yard * (0.05 + 0.5 * steady(ctx.seed, i)),
          ),
        );
      }
      const x = spots[2] ?? -side * w * 0.36;
      ctx.parts.push(
        ...place(smallPlant('small-tree', ctx.seed), x, G, 1.8 + yard * 0.4).map((p) => ({
          ...p,
          w: p.w * 1.7,
          h: p.h * 1.6,
          d: p.d * 1.7,
          y: G + (p.y - G) * 1.6,
        })),
      );
      uplight(x, 1.8 + yard * 0.4);
      break;
    }
    case 'palm-formal': {
      /* Palms on a rhythm, in a gravel band with clipped balls between them. */
      ctx.parts.push(standing('gravel', 0, G, 1.9, w - 0.6, 0.04, 1.8, { tag: 'bed' }));
      const count = Math.max(3, Math.round(w / 6));
      for (let i = 0; i < count; i += 1) {
        const x = -w / 2 + ((i + 0.5) * w) / count;
        if (!free(x)) continue;
        ctx.parts.push(...palmTree(x, G, 1.9, 6.4 + (i % 2) * 0.8));
        uplight(x, 1.9);
        ctx.parts.push(mass('hedge', x + w / count / 2, G + 0.42, 1.9, 0.9, 0.84, 0.9));
      }
      break;
    }
    case 'tropical-broadleaf': {
      /* Planting taller than the wall: broad leaves massed, a palm or two above them. */
      for (const x of spots.slice(0, 3)) {
        bed(x, 1.9 + yard * 0.25, 3.2, 2.4);
        for (let i = 0; i < 5; i += 1) {
          ctx.parts.push(
            ...place(
              smallPlant(i % 3 === 2 ? 'fern' : 'broadleaf', ctx.seed + i + x),
              x + (steady(i, x) - 0.5) * 2.6,
              G + 0.05,
              1.9 + yard * 0.25 + (steady(x, i) - 0.5) * 1.8,
            ).map((p) => ({
              ...p,
              w: p.w * 1.9,
              h: p.h * 1.9,
              d: p.d * 1.9,
              y: G + (p.y - G) * 2.1,
            })),
          );
        }
      }
      const x = spots[0] ?? side * w * 0.3;
      ctx.parts.push(...palmTree(x, G, 1.9 + yard * 0.3, 7.6));
      uplight(x, 1.9 + yard * 0.3);
      break;
    }
    case 'pine-natural': {
      /* A natural group: three pines of different heights, ferns and rough ground beneath. */
      const x = spots[0] ?? side * w * 0.3;
      bed(x, 2 + yard * 0.4, 5, 4);
      ctx.parts.push(
        ...pineTree(x, G, 2 + yard * 0.4, 9),
        ...pineTree(x + 2.1, G, 2.8 + yard * 0.4, 6.4),
        ...pineTree(x - 1.6, G, 3.2 + yard * 0.3, 7.4),
      );
      uplight(x, 2 + yard * 0.4);
      for (let i = 0; i < 6; i += 1)
        ctx.parts.push(
          ...place(
            smallPlant(i % 2 === 0 ? 'fern' : 'grass-tuft', ctx.seed + i),
            x + (steady(i, 3) - 0.5) * 4.4,
            G + 0.05,
            2 + yard * 0.4 + (steady(3, i) - 0.5) * 3.2,
          ),
        );
      ctx.parts.push(
        mass('stoneCharcoal', x + 2.6, G + 0.2, 1.6 + yard * 0.2, 1.1, 0.6, 0.8, {
          tag: 'boulder',
        }),
      );
      break;
    }
    case 'podium-trough':
      for (const x of spots.slice(0, 2)) {
        ctx.parts.push(
          standing('stonePale', x, G, 2.2, 2.2, 0.5, 2.2),
          standing('mulch', x, G + 0.5, 2.2, 1.8, 0.03, 1.8),
          ...youngTree(x, G + 0.5, 2.2).filter((part) => part.tag !== 'tree-pit'),
        );
        uplight(x, 2.2);
      }
      break;
  }
  /* A hedge down one side and a fence along the back: three layers at every boundary. */
  ctx.parts.push(...hedge(w / 2 - 0.45, G, depth / 2 + 0.6, depth - 1.4, 1.5, 0.7, Math.PI / 2));
  ctx.parts.push(standing('timberDark', 0, G, depth - 0.1, w, 1.7, 0.08, { tag: 'back-fence' }));
}

/** The tall version: a retail podium with a planted roof, a shaft in bands, balconies with troughs. */
function buildTower(
  ctx: Ctx,
  w: number,
  depth: number,
): { door: { x: number; z: number }; footprints: LotBuild['footprints'] } {
  const front = ctx.street.setback;
  const podiumFloors = 2;
  const podiumH = podiumFloors * 4.5;
  const pw = w - 2;
  const pd = depth - 6;
  const pz = front + pd / 2;
  const tall = ctx.recipe.massing === 'podium-tower';

  /* The podium: stone piers, full glass between them with lit shops behind, a soffit and a fascia. */
  ctx.parts.push(
    standing('glowWarm', 0, G, pz, pw - 0.6, podiumH - 0.4, pd - 0.6, {
      tint: '#ffd7a3',
      tag: 'shop-interior',
    }),
    standing(ctx.mat.base, 0, G, pz + 2, pw - 0.2, podiumH, pd - 4),
    box(ctx.mat.body, 0, G + podiumH - 0.45, pz, pw + 0.3, 0.9, pd + 0.3, { tag: 'fascia' }),
    box(ctx.mat.body, 0, G + 4.5, front - 1.1, pw + 0.3, 0.3, 2.4, { tag: 'shop-canopy' }),
    box('timber', 0, G + 4.34, front - 1.1, pw + 0.2, 0.03, 2.3),
    box('glowLamp', 0, G + 4.82, front - 0.05, pw * 0.5, 0.28, 0.05, { tag: 'fascia-strip' }),
  );
  const bays = Math.max(4, Math.round(pw / 4.5));
  for (let i = 0; i <= bays; i += 1) {
    const x = -pw / 2 + (i * pw) / bays;
    ctx.parts.push(
      standing(ctx.mat.base, x, G, front + 0.1, 0.6, podiumH - 0.9, 0.7, { tag: 'pier' }),
    );
    if (i < bays) {
      const mid = x + pw / bays / 2;
      ctx.parts.push(
        standing('glass', mid, G + 0.3, front + 0.14, pw / bays - 0.6, podiumH - 1.3, 0.03, {
          tag: 'shopfront',
        }),
        standing(ctx.mat.frame, mid, G, front + 0.14, pw / bays - 0.6, 0.3, 0.1),
        box(ctx.mat.frame, mid, G + 4.5, front + 0.14, pw / bays - 0.6, 0.12, 0.08),
        /* Something in the window: a low display and a shelf line, so the shop is not an empty glow. */
        standing('fabricCharcoal', mid, G + 0.3, front + 0.9, pw / bays - 1.6, 0.8, 0.6, {
          tint: i % 2 === 0 ? '#6b4a33' : '#3c3d42',
        }),
        box('timberDark', mid, G + 2.6, front + 1.6, pw / bays - 1.2, 0.06, 0.4),
      );
      ctx.lights.push(lightSlot('soffit-downlight', mid, G + 4.32, front - 1.1, G));
    }
  }
  /* The podium roof is a garden: beds along the edge, trees, a glass rail. */
  const roofY = G + podiumH;
  ctx.parts.push(
    standing('pavingStone', 0, roofY, pz, pw, 0.08, pd, { tag: 'podium-roof' }),
    ...glassRail(0, roofY + 0.08, front + 0.1, pw),
  );
  ctx.planters.push(
    {
      kind: 'podium-bed',
      x: -pw * 0.28,
      y: roofY + 0.6,
      z: front + 1.2,
      length: pw * 0.36,
      width: 1.3,
      rotY: 0,
    },
    {
      kind: 'podium-bed',
      x: pw * 0.28,
      y: roofY + 0.6,
      z: front + 1.2,
      length: pw * 0.36,
      width: 1.3,
      rotY: 0,
    },
  );

  /* The shaft, set back, in vertical bands of two claddings. */
  const sw = tall ? Math.min(22, pw * 0.62) : pw * 0.82;
  const sd = tall ? Math.min(20, pd * 0.7) : pd * 0.6;
  const sz = front + (tall ? 5 : 3);
  const floors = ctx.recipe.storeys - podiumFloors;
  const shaftH = floors * ctx.h;
  const sx = tall ? (steady(ctx.seed, 2) - 0.5) * (pw - sw) * 0.6 : 0;
  const scz = sz + sd / 2;
  ctx.parts.push(standing(ctx.mat.body, sx, roofY, scz, sw, shaftH, sd, { tag: 'shaft' }));
  const bands = Math.max(4, Math.round(sw / 3.2));
  for (let b = 0; b < bands; b += 1) {
    const bx = sx - sw / 2 + ((b + 0.5) * sw) / bands;
    const glassBand = b % 2 === 0;
    const bw = sw / bands;
    if (!glassBand) {
      ctx.parts.push(
        standing(
          ctx.mat.accent === 'steel' ? ctx.mat.base : ctx.mat.accent,
          bx,
          roofY,
          sz - 0.14,
          bw * 0.34,
          shaftH,
          0.3,
          { tag: 'band-fin' },
        ),
      );
      continue;
    }
    for (let f = 0; f < floors; f += 1) {
      const y = roofY + f * ctx.h;
      /* An office floor thins out after dark; a home is lit by who is in. */
      const lit = steady(ctx.seed + b * 7.3, f * 1.9) < 0.6;
      ctx.parts.push(
        box(
          lit ? 'glowWarm' : 'fabricCharcoal',
          bx,
          y + ctx.h * 0.52,
          sz - 0.03,
          bw - 0.25,
          ctx.h - 0.7,
          0.03,
          lit
            ? { tint: WARMS[(b + f) % WARMS.length] ?? WARMS[0], tag: 'window-lit' }
            : { tint: '#20252b' },
        ),
        box('glass', bx, y + ctx.h * 0.52, sz - 0.06, bw - 0.25, ctx.h - 0.7, 0.015),
      );
      for (const side of [-1, 1]) {
        if (b >= bands / 2 !== side > 0) continue;
        const litSide = steady(ctx.seed + f * 2.3, b + side) < 0.55;
        ctx.parts.push(
          box(
            litSide ? 'glowWarm' : 'fabricCharcoal',
            sx + side * (sw / 2 + 0.03),
            y + ctx.h * 0.52,
            sz + ((b % (bands / 2 + 1)) + 0.5) * (sd / (bands / 2 + 1)),
            0.03,
            ctx.h - 0.7,
            sd / (bands / 2 + 1) - 0.5,
            litSide ? { tint: WARMS[f % WARMS.length] ?? WARMS[0] } : { tint: '#20252b' },
          ),
        );
      }
      /* Balconies every third floor on the home towers, each with a trough along its rail. */
      if (!tall && f % 3 === 1 && b % 4 === 0) {
        ctx.parts.push(
          box('renderWhite', bx, y + 0.1, sz - 0.8, bw + 1.6, 0.2, 1.7, { tag: 'balcony' }),
          ...glassRail(bx, y + 0.2, sz - 1.6, bw + 1.5),
        );
        ctx.planters.push({
          kind: 'balcony-trough',
          x: bx,
          y: y + 0.66,
          z: sz - 1.35,
          length: bw + 1.1,
          width: 0.35,
          rotY: 0,
        });
      }
    }
  }
  /* Floor lines right across, so forty storeys read as forty. */
  for (let f = 1; f < floors; f += tall ? 4 : 1)
    ctx.parts.push(box(ctx.mat.base, sx, roofY + f * ctx.h, scz, sw + 0.1, 0.12, sd + 0.1));
  const shaft: Volume = { x: sx, z: sz, w: sw, d: sd, base: roofY, floors, body: ctx.mat.body };
  addRoof(ctx, shaft);

  /* The lobby door in the middle bay, with its own glow. */
  ctx.parts.push(
    standing(ctx.mat.frame, 0, G, front + 0.02, 3.2, 3.4, 0.2),
    standing('glowLamp', 0, G + 0.1, front - 0.02, 2.8, 3.1, 0.04, {
      tint: '#ffe2b8',
      tag: 'lobby',
    }),
    standing('glass', 0, G + 0.1, front - 0.06, 2.8, 3.1, 0.02),
  );
  if (ctx.has('wall-washer'))
    for (const x of [-pw * 0.4, pw * 0.4])
      ctx.lights.push(lightSlot('wall-washer', x, G + 0.12, front - 0.4, G));
  return { door: { x: 0, z: front }, footprints: [{ x: 0, z: pz, w: pw, d: pd }] };
}

export function buildLot(recipe: LotRecipe, street: ShowcaseStreet): LotBuild {
  const w = street.lotWidth;
  const depth = street.lotDepth;
  const pair = LOT_MATERIAL_SURFACES[recipe.materials];
  const kinds = LOT_LIGHT_SETS[recipe.lights];
  const seed = [...recipe.id].reduce((sum, ch) => sum * 31 + ch.charCodeAt(0), 7) % 9973;
  const ctx: Ctx = {
    recipe,
    street,
    parts: [],
    planters: [],
    lights: [],
    mat: pair,
    seed,
    h: street.storeyHeight,
    has: (kind) => kinds.includes(kind),
  };
  const front = street.setback;
  const driveSide = steady(seed, 1) > 0.5 ? 1 : -1;
  const tower = recipe.storeys >= 8;
  const driveX = tower ? w * 0.42 * driveSide : driveSide * (w / 2 - 2.6);
  const groundSurface: RecsSurfaceId = tower
    ? 'pavingStone'
    : recipe.planting === 'palm-formal' || recipe.planting === 'pine-natural'
      ? 'gravel'
      : 'lawn';
  ctx.parts.push(
    standing(groundSurface, 0, G - 0.4, depth / 2, w, 0.4, depth, {
      tag: 'lot-ground',
      ...(groundSurface === 'lawn' ? { tint: steady(seed, 4) > 0.5 ? '#6f9a54' : '#78a05a' } : {}),
    }),
  );

  let door = { x: 0, z: front };
  let footprints: LotBuild['footprints'] = [];
  let pathX = 0;

  if (tower) {
    const built = buildTower(ctx, w, depth);
    door = built.door;
    footprints = built.footprints;
  } else {
    const usable = w - 5.2;
    const cx = -driveSide * 1.4;
    const bodyD = Math.min(10.5, depth - front - 5);
    const volumes: Volume[] = [];
    let main: Volume;
    switch (recipe.massing) {
      case 'stacked-cantilever': {
        const lower: Volume = {
          x: cx,
          z: front + 1.4,
          w: usable * 0.72,
          d: bodyD - 1.4,
          base: G,
          floors: 1,
          body: pair.base === 'brickDark' ? 'brickDark' : pair.base,
        };
        main = {
          x: cx + driveSide * 1.2,
          z: front,
          w: usable * 0.86,
          d: bodyD,
          base: G + ctx.h,
          floors: Math.max(1, recipe.storeys - 1),
          body: pair.body,
        };
        volumes.push(lower, main);
        ctx.parts.push(
          box('timber', main.x, main.base - 0.02, front + 0.7, main.w - 0.1, 0.04, 1.3, {
            tag: 'soffit',
          }),
        );
        if (ctx.has('soffit-downlight'))
          for (const dx of [-0.3, 0, 0.3])
            ctx.lights.push(
              lightSlot('soffit-downlight', main.x + dx * main.w, main.base - 0.05, front + 0.7, G),
            );
        break;
      }
      case 'two-box-offset': {
        main = {
          x: cx - driveSide * usable * 0.2,
          z: front,
          w: usable * 0.56,
          d: bodyD,
          base: G,
          floors: recipe.storeys,
          body: pair.body,
        };
        volumes.push(main, {
          x: cx + driveSide * usable * 0.3,
          z: front + 3,
          w: usable * 0.42,
          d: bodyD - 2,
          base: G,
          floors: Math.max(1, recipe.storeys - 1),
          body: pair.accent,
        });
        break;
      }
      case 'mirrored-duplex': {
        const half = usable * 0.46;
        main = {
          x: cx - half / 2 - 0.25,
          z: front,
          w: half,
          d: bodyD,
          base: G,
          floors: recipe.storeys,
          body: pair.body,
        };
        volumes.push(main, { ...main, x: cx + half / 2 + 0.25 });
        /* The party wall stands proud of both halves and carries on up past the roof. */
        ctx.parts.push(
          standing(
            pair.base,
            cx,
            G,
            front + bodyD / 2 - 0.6,
            0.5,
            recipe.storeys * ctx.h + 0.9,
            bodyD + 1.6,
            { tag: 'party-fin' },
          ),
        );
        break;
      }
      case 'l-court': {
        main = {
          x: cx - driveSide * usable * 0.31,
          z: front,
          w: usable * 0.36,
          d: bodyD + 2,
          base: G,
          floors: recipe.storeys,
          body: pair.body,
        };
        volumes.push(main, {
          x: cx + driveSide * usable * 0.16,
          z: front + bodyD - 4,
          w: usable * 0.66,
          d: 6,
          base: G,
          floors: 1,
          body: pair.accent,
        });
        ctx.parts.push(
          standing(
            'deck',
            cx + driveSide * usable * 0.16,
            G,
            front + (bodyD - 4) / 2,
            usable * 0.6,
            0.06,
            bodyD - 4.4,
            { tag: 'court-deck' },
          ),
        );
        break;
      }
      case 'terrace': {
        main = {
          x: 0,
          z: front,
          w: w - 1.2,
          d: bodyD,
          base: G + 0.5,
          floors: recipe.storeys,
          body: pair.body,
        };
        volumes.push(main);
        /* A bay window two storeys tall, and steps up to the door. */
        const bx = -driveSide * (main.w * 0.22);
        ctx.parts.push(
          standing(
            pair.accent,
            bx,
            G,
            front - 0.45,
            2.7,
            0.5 + Math.min(2, recipe.storeys) * ctx.h,
            0.9,
            { tag: 'bay' },
          ),
        );
        for (let f = 0; f < Math.min(2, recipe.storeys); f += 1)
          ctx.parts.push(
            ...place(
              windowParts(ctx, 2.1, 1.7, 70 + f, f === 0),
              bx,
              G + 0.5 + f * ctx.h + 1.5,
              front - 0.9,
            ),
          );
        ctx.parts.push(
          standing(
            'roofDark',
            bx,
            G + 0.5 + Math.min(2, recipe.storeys) * ctx.h,
            front - 0.45,
            2.9,
            0.1,
            1.1,
          ),
        );
        for (let s = 0; s < 3; s += 1)
          ctx.parts.push(
            standing(
              'stonePale',
              driveSide * main.w * 0.24,
              G + s * 0.166,
              front - 1.3 + s * 0.3,
              1.5,
              0.17,
              0.32,
              { tag: 'step' },
            ),
          );
        if (ctx.has('step-light'))
          ctx.lights.push(
            lightSlot('step-light', driveSide * main.w * 0.24 + 0.9, G + 0.4, front - 1, G),
          );
        break;
      }
      case 'long-pavilion':
        main = {
          x: cx,
          z: front + 0.6,
          w: usable * 0.96,
          d: Math.min(8.5, bodyD),
          base: G,
          floors: recipe.storeys,
          body: pair.body,
        };
        volumes.push(main);
        break;
      case 'single-box':
      case 'podium-tower':
        main = {
          x: cx,
          z: front,
          w: usable * 0.7,
          d: bodyD,
          base: G,
          floors: recipe.storeys,
          body: pair.body,
        };
        volumes.push(main);
        break;
    }
    volumes.forEach((volume, index) => {
      const groundMain = volume.base <= G + 0.6;
      addVolume(ctx, volume, {
        windowWall:
          groundMain &&
          (recipe.massing === 'long-pavilion' || index === 0 || recipe.massing === 'l-court'),
        sides: recipe.massing !== 'terrace',
      });
      footprints.push({ x: volume.x, z: volume.z + volume.d / 2, w: volume.w, d: volume.d });
    });
    /* The roof goes on the highest volume; a lower one gets a plain parapet. */
    const highest = volumes.reduce((a, b) =>
      b.base + b.floors * ctx.h > a.base + a.floors * ctx.h ? b : a,
    );
    for (const volume of volumes) {
      if (volume === highest || recipe.massing === 'mirrored-duplex') {
        if (recipe.move !== 'floating-roof' || volume !== main) addRoof(ctx, volume);
      } else if (
        volume.base + volume.floors * ctx.h < main.base + main.floors * ctx.h - 0.5 ||
        volume !== main
      ) {
        if (volume.base <= G + 0.6 && recipe.massing !== 'stacked-cantilever')
          ctx.parts.push(...parapet(volume, volume.base + volume.floors * ctx.h, 'roofDark', 0.3));
      }
    }
    addMove(ctx, main, driveX);

    /* Door, garage, drive and path. */
    const entry =
      recipe.massing === 'terrace'
        ? { x: driveSide * main.w * 0.24, z: front, base: G + 0.5 }
        : {
            x:
              main.x -
              driveSide *
                (main.w / 2 - 1.3) *
                (recipe.move === 'curved-wall' ||
                recipe.move === 'glass-lantern' ||
                recipe.move === 'courtyard-tree'
                  ? -0.2
                  : 1),
            z: volumes[0]?.z ?? front,
            base: G,
          };
    if (recipe.massing === 'stacked-cantilever') entry.z = front + 1.4;
    addDoor(ctx, entry.x, entry.z, entry.base);
    if (recipe.massing === 'mirrored-duplex') addDoor(ctx, 2 * cx - entry.x, entry.z, entry.base);
    door = { x: entry.x, z: entry.z };
    pathX = entry.x;
    if (recipe.massing !== 'terrace') {
      const garageZ = front + 1.6;
      ctx.parts.push(
        standing(pair.base, driveX, G, garageZ + 3, 4.2, 2.9, 6, { tag: 'garage' }),
        ...parapet(
          { x: driveX, z: garageZ, w: 4.2, d: 6, base: G, floors: 1, body: pair.base },
          G + 2.9,
          'roofDark',
          0.25,
        ),
      );
      addGarage(ctx, driveX, garageZ, 3.2);
      footprints.push({ x: driveX, z: garageZ + 3, w: 4.2, d: 6 });
      ctx.parts.push(
        standing(
          street.district === 'hillcrest' ? 'setts' : 'concrete',
          driveX,
          G,
          garageZ / 2,
          3.6,
          0.03,
          garageZ,
          { tag: 'driveway' },
        ),
      );
    }
    ctx.parts.push(
      standing('pavingStone', pathX, G, (entry.z - 1.3) / 2, 1.4, 0.035, entry.z - 1.3, {
        tag: 'path',
      }),
    );
    if (ctx.has('step-light')) {
      for (let z = 1.6; z < entry.z - 1.6; z += 2.4) {
        ctx.parts.push(drum('metalDark', pathX + 0.95, G, z, 0.1, 0.34));
        ctx.lights.push(lightSlot('step-light', pathX + 0.95, G + 0.36, z, G));
      }
    }
    /* A slab-edge planter under the biggest window: planting as part of the building. */
    ctx.planters.push({
      kind: 'slab-edge',
      x: main.x + main.w * 0.08,
      y: G + 0.5,
      z: (volumes[0]?.z ?? front) - 0.55,
      length: Math.min(5, main.w * 0.5),
      width: 0.6,
      rotY: 0,
    });
  }

  addBoundary(ctx, w, driveX, tower ? 0 : pathX);
  if (!tower) addPlanting(ctx, w, depth, front, driveX, pathX);
  else addPlanting(ctx, w, depth, front, driveX, 0);

  const band = PLANTING_BAND[recipe.planting];
  for (const slot of ctx.planters) ctx.parts.push(...fillPlanterSlot(slot, band));
  return {
    parts: ctx.parts,
    planters: ctx.planters,
    lights: ctx.lights,
    footprints,
    door,
    driveX: tower || recipe.massing === 'terrace' ? null : driveX,
  };
}
