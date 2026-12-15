/**
 * The pool kit drawn (W-06): everything but the water, which moves.
 *
 * Coping all round, a tile line at the water, tiled walls, steps with a
 * handrail, a ladder, an infinity edge with its catch trough, underwater
 * lights, and loungers with towels. The basin floor is one sloped plane and
 * is drawn with the water (`PoolView.tsx`), where its caustics scroll.
 */

import { POOL_KIT, type LightSlot, type PoolDef, type PoolSide } from '@roomate/content';
import { poolLights, poolLoungers, poolWater } from '@roomate/sim';
import { box, drum, place, standing, type Part } from '../kit/parts.ts';
import { lightSlot } from './lights.ts';

export interface PoolBuild {
  readonly parts: Part[];
  readonly lights: LightSlot[];
}

const SIDES: readonly PoolSide[] = ['north', 'south', 'east', 'west'];
const NORMAL: Readonly<Record<PoolSide, readonly [number, number]>> = {
  north: [0, -1],
  south: [0, 1],
  east: [1, 0],
  west: [-1, 0],
};
/** Radians to turn something built facing -z so it faces out of a side. */
const TURN: Readonly<Record<PoolSide, number>> = {
  north: 0,
  south: Math.PI,
  east: -Math.PI / 2,
  west: Math.PI / 2,
};

function lounger(tint: string, towel: string): Part[] {
  const kit = POOL_KIT.lounger;
  return [
    /* A timber frame on four short legs, a cushion, a raised back, a rolled towel and one laid out. */
    standing('timber', 0, 0.2, 0, kit.width, 0.06, kit.length, { tag: 'lounger' }),
    ...[-1, 1].flatMap((sx) =>
      [-1, 1].map((sz) =>
        standing(
          'timber',
          sx * (kit.width / 2 - 0.05),
          0,
          sz * (kit.length / 2 - 0.12),
          0.06,
          0.2,
          0.06,
        ),
      ),
    ),
    standing('fabricCream', 0, 0.26, 0.28, kit.width - 0.08, 0.09, kit.length - 0.62, { tint }),
    box('fabricCream', 0, 0.5, -kit.length / 2 + 0.34, kit.width - 0.08, 0.09, 0.72, {
      tint,
      tiltX: 0.72,
    }),
    box('timber', 0, 0.44, -kit.length / 2 + 0.3, kit.width, 0.05, 0.74, { tiltX: 0.72 }),
    drum('fabricCream', 0, 0.36, kit.length / 2 - 0.25, 0.16, kit.width - 0.2, {
      tiltZ: Math.PI / 2,
      tint: towel,
      tag: 'towel',
    }),
    box('fabricCream', 0.05, 0.36, 0.1, kit.width - 0.24, 0.018, 0.9, {
      tint: towel,
      tag: 'towel',
    }),
  ];
}

function parasol(): Part[] {
  const ribs: Part[] = [];
  for (let i = 0; i < 8; i += 1) {
    const angle = (i / 8) * Math.PI * 2;
    ribs.push(
      box('fabricCream', Math.sin(angle) * 0.72, 2.34, Math.cos(angle) * 0.72, 1.16, 0.03, 1.5, {
        rotY: angle,
        tiltX: 0.2,
        tint: i % 2 === 0 ? '#efe6d4' : '#e6dcc6',
      }),
    );
  }
  return [
    drum('timberDark', 0, 0, 0, 0.06, 2.5),
    drum('stoneCharcoal', 0, 0, 0, 0.5, 0.1),
    ...ribs,
    drum('timberDark', 0, 2.48, 0, 0.1, 0.08),
  ];
}

export function poolParts(def: PoolDef): PoolBuild {
  const parts: Part[] = [];
  const lights: LightSlot[] = [];
  const water = poolWater(def);
  const top = def.level;
  const surface = top - POOL_KIT.freeboard;
  const c = def.coping;

  for (const side of SIDES) {
    const [nx, nz] = NORMAL[side];
    const alongX = nx === 0;
    const span = (alongX ? def.width : def.depth) + c * 2;
    const half = alongX ? def.depth / 2 : def.width / 2;
    const cx = def.x + nx * (half + c / 2);
    const cz = def.z + nz * (half + c / 2);
    const wallX = def.x + nx * (half + 0.06);
    const wallZ = def.z + nz * (half + 0.06);
    const inner = alongX ? def.width : def.depth;

    if (side === def.infinityEdge) {
      /* The water runs over a thin weir into a trough a little lower down. */
      parts.push(
        box(
          'poolTile',
          wallX,
          surface - def.deep / 2 - 0.01,
          wallZ,
          alongX ? inner : 0.12,
          def.deep + 0.02,
          alongX ? 0.12 : inner,
          { tint: '#3fb3bd', tag: 'weir' },
        ),
        box(
          'poolTile',
          def.x + nx * (half + 0.55),
          surface - 0.62,
          def.z + nz * (half + 0.55),
          alongX ? inner + 0.4 : 0.9,
          0.5,
          alongX ? 0.9 : inner + 0.4,
          { tint: '#2f9fb4', tag: 'catch-trough' },
        ),
        box(
          'poolCoping',
          def.x + nx * (half + 1.08),
          surface - 0.5,
          def.z + nz * (half + 1.08),
          alongX ? inner + 0.6 : 0.2,
          0.9,
          alongX ? 0.2 : inner + 0.6,
        ),
      );
      continue;
    }
    parts.push(
      /* The coping stone, a shade proud of the paving, with a shadow joint under its nose. */
      box('poolCoping', cx, top - 0.03, cz, alongX ? span : c, 0.1, alongX ? c : span, {
        tag: 'coping',
      }),
      /* The tile line at the water, darker, then the wall down to the deepest floor. */
      box(
        'poolTile',
        wallX,
        surface - 0.02,
        wallZ,
        alongX ? inner : 0.12,
        0.22,
        alongX ? 0.12 : inner,
        { tint: '#2a8fa6', tag: 'tile-line' },
      ),
      box(
        'poolTile',
        wallX,
        surface - 0.13 - def.deep / 2,
        wallZ,
        alongX ? inner : 0.12,
        def.deep,
        alongX ? 0.12 : inner,
        { tint: '#4fc0c8', tag: 'pool-wall' },
      ),
    );
  }

  for (const exit of def.exits) {
    const [nx, nz] = NORMAL[exit.side];
    const alongX = nx === 0;
    const span = alongX ? def.width : def.depth;
    const half = alongX ? def.depth / 2 : def.width / 2;
    const ex = def.x + nx * half + (alongX ? exit.along * span : 0);
    const ez = def.z + nz * half + (alongX ? 0 : exit.along * span);
    const local: Part[] = [];
    if (exit.kind === 'steps') {
      /* Wide steps down into the shallow end, and a rail to hold. z runs into the pool. */
      const count = Math.max(2, Math.round(def.shallow / POOL_KIT.stepRise));
      for (let i = 0; i < count; i += 1) {
        const drop = (i + 1) * POOL_KIT.stepRise;
        local.push(
          box(
            'poolTile',
            0,
            surface - drop - (def.shallow - drop) / 2 + 0.06,
            0.1 + (i + 0.5) * POOL_KIT.stepGoing,
            POOL_KIT.stepsWidth,
            def.shallow - drop + 0.12,
            POOL_KIT.stepGoing,
            { tint: '#8fe0e0', tag: 'pool-step' },
          ),
        );
      }
      for (const sx of [-1, 1]) {
        const x = sx * (POOL_KIT.stepsWidth / 2 + 0.08);
        local.push(
          drum('steel', x, top, -0.25, 0.045, 0.9, { tag: 'handrail' }),
          drum('steel', x, surface - 0.5, 0.75, 0.045, 1.1),
          box('steel', x, top + 0.82, 0.25, 0.045, 0.045, 1.2, { tiltX: 0.3 }),
        );
      }
    } else {
      /* A ladder: two rails that rise over the coping and curve back down, and three rungs under water. */
      for (const sx of [-1, 1]) {
        const x = (sx * POOL_KIT.ladderWidth) / 2;
        local.push(
          drum('steel', x, surface - 1, 0.14, 0.04, 1.85, { tag: 'ladder' }),
          drum('steel', x, top, -0.3, 0.04, 0.72),
          box('steel', x, top + 0.78, -0.08, 0.04, 0.04, 0.5),
        );
      }
      for (let i = 0; i < 3; i += 1)
        local.push(
          box('steel', 0, surface - 0.25 - i * 0.28, 0.14, POOL_KIT.ladderWidth, 0.03, 0.07),
        );
    }
    /* Built with -z out of the pool; turned to its side. */
    parts.push(...place(local, ex, 0, ez, TURN[exit.side]));
  }

  for (const spot of poolLights(def)) {
    const y = surface - 0.55;
    lights.push(lightSlot('pool-light', spot.x, y, spot.z, surface - 0.02));
  }

  const tints = ['#efe6d4', '#efe6d4', '#e9dfcc'];
  const towels = ['#c8643c', '#3f8f8a', '#f3f0e8', '#d9b23c'];
  const spots = poolLoungers(def);
  spots.forEach((spot, index) => {
    parts.push(
      ...place(
        lounger(
          tints[index % tints.length] ?? '#efe6d4',
          towels[index % towels.length] ?? '#c8643c',
        ),
        spot.x,
        top,
        spot.z,
        spot.rotY,
      ),
    );
    if (index % 2 === 0 && index + 1 < spots.length) {
      const next = spots[index + 1];
      if (next !== undefined) {
        const mx = (spot.x + next.x) / 2;
        const mz = (spot.z + next.z) / 2;
        parts.push(
          ...place(parasol(), mx - Math.sin(spot.rotY) * 0.5, top, mz - Math.cos(spot.rotY) * 0.5),
          /* A low table between the pair, with two glasses on it. */
          drum(
            'timber',
            mx + Math.sin(spot.rotY) * 0.2,
            top,
            mz + Math.cos(spot.rotY) * 0.2,
            0.42,
            0.36,
          ),
          drum(
            'glassRail',
            mx + Math.sin(spot.rotY) * 0.2 - 0.08,
            top + 0.36,
            mz + Math.cos(spot.rotY) * 0.2,
            0.07,
            0.12,
          ),
          drum(
            'glassRail',
            mx + Math.sin(spot.rotY) * 0.2 + 0.09,
            top + 0.36,
            mz + Math.cos(spot.rotY) * 0.2 + 0.05,
            0.07,
            0.12,
          ),
        );
      }
    }
  });

  void water;
  return { parts, lights };
}
