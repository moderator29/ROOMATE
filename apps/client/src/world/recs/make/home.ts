/**
 * The threshold's home: the example living room on the first floor of a
 * house at the end of Larkhill Rise, its glass wall looking over the street.
 *
 * "The window wall is the view. Glass shows the real built outside." So the
 * room is put in the built street and not in a box: what is beyond the rail
 * is the kerb, the trees, the lamps and the houses opposite.
 */

import {
  EXAMPLE_THRESHOLD,
  EXAMPLE_THRESHOLD_ROOM,
  type LightSlot,
  type PlanterSlot,
} from '@roomate/content';
import type { ReviewBlocker, ReviewCamera, ReviewDoor } from '@roomate/sim';
import { box, place, standing, type Part } from '../kit/parts.ts';
import { lightSlot, lightSlotParts } from './lights.ts';
import { framedWindow } from './house.ts';
import { hedge, youngTree } from './planting.ts';
import { balconyFurniture, buildRoom } from './room.ts';
import { placeLights } from './slots.ts';
import { buildStreet } from './street.ts';
import { thresholdParts } from './threshold.ts';

export interface HomeBuild {
  readonly parts: Part[];
  readonly lights: LightSlot[];
  readonly planters: PlanterSlot[];
  readonly door: ReviewDoor;
  readonly interior: ReviewCamera;
  readonly blockers: ReviewBlocker[];
  /** Where a raccoon stands on the balcony, in world metres, and the floor height there. */
  readonly balcony: { x: number; y: number; z: number };
  readonly sofa: { x: number; y: number; z: number };
}

/** Height of the first floor above the street. */
const FLOOR = 3.3;

export function buildHome(): HomeBuild {
  const room = EXAMPLE_THRESHOLD_ROOM;
  const def = EXAMPLE_THRESHOLD;
  const terraceDepth = def.terrace?.depth ?? 0;
  const base = buildStreet('larkhill');
  const half = base.section.strips.reduce((sum, one) => sum + one.width, 0) / 2;
  const run = Math.max(base.street.north.length, base.street.south.length) * base.street.lotWidth;
  const plotX = run / 2 + base.street.lotWidth / 2;
  const street = buildStreet('larkhill', undefined, { x: plotX, side: -1 });

  /* Room space to world: the glass faces the street (+z), the rail 1.6 m back from the pavement. */
  const x0 = plotX - room.width / 2;
  const z0 = -half - 1.6 - terraceDepth - room.depth;
  const parts: Part[] = [...street.parts];
  const lights: LightSlot[] = [...street.lights];

  const built = buildRoom(def);
  const threshold = thresholdParts(def, 0);
  parts.push(...place([...built.parts, ...threshold.parts], x0, FLOOR, z0));
  parts.push(
    ...place(
      balconyFurniture(room.width / 2 + 0.2, room.depth + terraceDepth * 0.5),
      x0,
      FLOOR,
      z0,
    ),
  );
  const roomLights = placeLights(built.lights, x0, FLOOR, z0);

  /* The house round the room: a ground floor under it, a wing beside it, a slab roof that shades the balcony. */
  const cx = plotX;
  const cz = z0 + room.depth / 2;
  const t = 0.16;
  parts.push(
    standing('lawn', cx, -0.26, cz + 1, base.street.lotWidth, 0.4, room.depth + 16, {
      tint: '#74985a',
      tag: 'home-plot',
    }),
    standing('brickDark', cx, 0.14, cz, room.width + t * 2 + 0.1, 0.6, room.depth + t * 2 + 0.1),
    standing('stoneCharcoal', cx, 0.14, cz, room.width + t * 2, FLOOR - 0.5, room.depth + t * 2, {
      tag: 'home-ground-floor',
    }),
    box(
      'renderWhite',
      cx,
      FLOOR - 0.24,
      cz,
      room.width + t * 2 + 0.06,
      0.3,
      room.depth + t * 2 + 0.06,
    ),
    /* The outer skin of the room's three solid walls, in cream render. */
    standing(
      'renderCream',
      cx,
      FLOOR,
      z0 - t - 0.02,
      room.width + t * 2 + 0.04,
      room.wallHeight + 0.2,
      0.04,
    ),
    standing(
      'renderCream',
      x0 - t - 0.02,
      FLOOR,
      cz,
      0.04,
      room.wallHeight + 0.2,
      room.depth + t * 2,
    ),
    standing(
      'renderCream',
      x0 + room.width + t + 0.02,
      FLOOR,
      cz,
      0.04,
      room.wallHeight + 0.2,
      room.depth + t * 2,
    ),
    /* The slab roof: 0.4 m thick, out over the balcony, a timber soffit under it. */
    box(
      'renderWhite',
      cx,
      FLOOR + room.wallHeight + 0.32,
      cz + terraceDepth / 2 + 0.2,
      room.width + 2,
      0.4,
      room.depth + terraceDepth + 1.6,
      { tag: 'slab-eave' },
    ),
    box(
      'timber',
      cx,
      FLOOR + room.wallHeight + 0.105,
      z0 + room.depth + terraceDepth / 2 + 0.3,
      room.width + 1.9,
      0.03,
      terraceDepth + 0.9,
      { tag: 'soffit' },
    ),
    box(
      'roofDark',
      cx,
      FLOOR + room.wallHeight + 0.53,
      cz + terraceDepth / 2 + 0.2,
      room.width + 1.5,
      0.04,
      room.depth + terraceDepth + 1.1,
    ),
    /* Two slim posts carry the balcony. */
    standing('steel', x0 + 0.3, 0.14, z0 + room.depth + terraceDepth - 0.2, 0.1, FLOOR - 0.5, 0.1),
    standing(
      'steel',
      x0 + room.width - 0.3,
      0.14,
      z0 + room.depth + terraceDepth - 0.2,
      0.1,
      FLOOR - 0.5,
      0.1,
    ),
    /* The ground floor's own glass and door, under the balcony. */
    ...place(
      framedWindow(3.8, 2.3, true, 'metalDark', 5),
      cx - 0.8,
      1.45,
      z0 + room.depth + t,
      Math.PI,
    ),
    standing('timberDark', cx + 2.3, 0.2, z0 + room.depth + t + 0.05, 1, 2.3, 0.06, {
      tag: 'door',
    }),
    /* A side wing with the garage, lower, in timber. */
    standing('timber', cx - room.width / 2 - 2.6, 0.14, cz + 0.6, 4.6, 3, room.depth - 1.2, {
      tag: 'wing',
    }),
    standing('roofDark', cx - room.width / 2 - 2.6, 3.14, cz + 0.6, 4.9, 0.26, room.depth - 0.9),
    standing('timberDark', cx - room.width / 2 - 2.6, 0.2, z0 + room.depth - 0.02, 3.2, 2.3, 0.06, {
      tag: 'garage-door',
    }),
    standing(
      'concrete',
      cx - room.width / 2 - 2.6,
      0.14,
      -half - (terraceDepth + 1.6) / 2 + 0.3,
      3.6,
      0.03,
      terraceDepth + 2.4,
    ),
    standing(
      'pavingStone',
      cx + 2.3,
      0.14,
      -half - (terraceDepth + 1.6) / 2,
      1.4,
      0.035,
      terraceDepth + 1.6,
    ),
    ...hedge(cx + 5.4, 0.14, -half - 0.7, 4.6, 1, 0.8),
    ...youngTree(cx + 6, 0.14, -half - 4).filter((part) => part.tag !== 'tree-pit'),
  );
  for (let i = 0; i < 4; i += 1) {
    roomLights.push(
      lightSlot(
        'soffit-downlight',
        x0 + 1 + i * 1.7,
        FLOOR + room.wallHeight + 0.09,
        z0 + room.depth + terraceDepth * 0.55,
        FLOOR,
      ),
    );
  }
  parts.push(...lightSlotParts(roomLights));
  lights.push(...roomLights);

  const glassZ = z0 + room.depth;
  return {
    parts,
    lights,
    planters: threshold.planters,
    door: { x: cx, z: glassZ + terraceDepth, outX: 0, outZ: 1 },
    interior: {
      position: [x0 + 0.75, FLOOR + 1.55, z0 + 0.55],
      aim: [x0 + room.width * 0.62, FLOOR + 1.05, glassZ + 1.5],
    },
    blockers: [
      ...street.blockers,
      { minX: x0 - 5.5, maxX: x0 + room.width + 0.4, minZ: z0 - 0.4, maxZ: glassZ + terraceDepth },
    ],
    balcony: { x: x0 + room.width / 2 + 1.5, y: FLOOR, z: glassZ + terraceDepth - 0.55 },
    sofa: { x: x0 + room.sofa.x, y: FLOOR, z: z0 + room.sofa.z },
  };
}
