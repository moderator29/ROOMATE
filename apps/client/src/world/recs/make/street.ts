/**
 * A whole showcase street: the district's section, its lots on both sides,
 * every planter filled, every light slot placed, and a city behind it.
 */

import {
  DISTRICT_SECTIONS,
  LOT_MATERIAL_SURFACES,
  SHOWCASE_STREETS,
  streetSection,
  type LightSlot,
  type PlanterSlot,
  type ShowcaseStreet,
  type StreetSectionDef,
  type RecsSurfaceId,
} from '@roomate/content';
import type { ReviewBlocker, ReviewDoor } from '@roomate/sim';
import { place, steady, type Part } from '../kit/parts.ts';
import { contextHouse, farBackdrop } from './backdrop.ts';
import { buildLot } from './house.ts';
import { lightSlotParts } from './lights.ts';
import { buildArrivalLoop, buildSection } from './section.ts';
import { placeLights, placePlanters } from './slots.ts';

export interface StreetBuild {
  readonly street: ShowcaseStreet;
  readonly section: StreetSectionDef;
  readonly parts: Part[];
  readonly lights: LightSlot[];
  readonly planters: PlanterSlot[];
  /** The hero lot's front door: where the review harness measures from. */
  readonly door: ReviewDoor;
  readonly blockers: ReviewBlocker[];
  readonly length: number;
}

const GROUND: Readonly<Record<string, { surface: RecsSurfaceId; tint: string; pines: boolean }>> = {
  larkhill: { surface: 'lawn', tint: '#7a9a5c', pines: false },
  hillcrest: { surface: 'lawn', tint: '#84a060', pines: false },
  'old-lanes': { surface: 'lawn', tint: '#6f8f56', pines: false },
  'tower-quay': { surface: 'paving', tint: '#b3b0a6', pines: false },
  'the-green': { surface: 'lawn', tint: '#6a9050', pines: true },
};

export function buildStreet(
  district: string,
  sectionId?: string,
  /** Leaves a plot empty for something else to stand in: its centre along the street and its side. */
  keepClear?: { readonly x: number; readonly side: 1 | -1 },
): StreetBuild {
  const street = SHOWCASE_STREETS.find((one) => one.district === district) ?? SHOWCASE_STREETS[0];
  if (street === undefined) throw new Error('No showcase street is written.');
  const pick = DISTRICT_SECTIONS[street.district];
  const section = streetSection(sectionId ?? pick?.main ?? 'residential-street');
  if (section === undefined)
    throw new Error(`No street section called ${sectionId ?? pick?.main}.`);

  const count = Math.max(street.north.length, street.south.length);
  const run = count * street.lotWidth;
  /* The street carries on past the last lot, so it never ends at the edge of the frame. */
  const length = run + 150;
  const parts: Part[] = [];
  const lights: LightSlot[] = [];
  const planters: PlanterSlot[] = [];
  const blockers: ReviewBlocker[] = [];
  const driveways: { x: number; width: number; side: 1 | -1 }[] = [];
  let door: ReviewDoor | null = null;

  const half = section.strips.reduce((sum, one) => sum + one.width, 0) / 2;
  for (const [side, recipes] of [
    [-1, street.north],
    [1, street.south],
  ] as const) {
    recipes.forEach((recipe, index) => {
      const xc = -run / 2 + (index + 0.5) * street.lotWidth;
      const rot = side === -1 ? Math.PI : 0;
      const z0 = side * half;
      const lot = buildLot(recipe, street);
      parts.push(...place(lot.parts, xc, 0, z0, rot));
      lights.push(...placeLights(lot.lights, xc, 0, z0, rot));
      planters.push(...placePlanters(lot.planters, xc, 0, z0, rot));
      const flip = side === -1 ? -1 : 1;
      if (lot.driveX !== null) driveways.push({ x: xc + flip * lot.driveX, width: 4, side });
      for (const foot of lot.footprints) {
        const fx = xc + flip * foot.x;
        const fz = z0 + flip * foot.z;
        blockers.push({
          minX: fx - foot.w / 2,
          maxX: fx + foot.w / 2,
          minZ: fz - foot.d / 2,
          maxZ: fz + foot.d / 2,
        });
      }
      if (recipe.hero) {
        door = { x: xc + flip * lot.door.x, z: z0 + flip * lot.door.z, outX: 0, outZ: -side };
      }
    });
  }

  const built = buildSection(section, length, { driveways, crossingsAt: [street.lotWidth * 0.5] });
  parts.push(...built.parts);
  lights.push(...built.lights);
  if (section.arrivalLoop) parts.push(...buildArrivalLoop(length / 2 - 13, 0, lights));

  /* Beyond the showcase lots, and behind them: plain houses of the same district. */
  const ground = GROUND[street.district] ?? {
    surface: 'lawn' as const,
    tint: '#7a9a5c',
    pines: false,
  };
  const bodies = [...street.north, ...street.south].map(
    (recipe) => LOT_MATERIAL_SURFACES[recipe.materials].body,
  );
  const floors = Math.min(3, Math.max(1, Math.round(street.north[0]?.storeys ?? 2)));
  for (const side of [-1, 1]) {
    for (let i = -3; i < count + 3; i += 1) {
      const xc = -run / 2 + (i + 0.5) * street.lotWidth;
      const outside = i < 0 || i >= count;
      const body = bodies[Math.abs(i * 3 + side + 7) % bodies.length] ?? 'renderCream';
      const cleared =
        keepClear !== undefined &&
        keepClear.side === side &&
        Math.abs(keepClear.x - xc) < street.lotWidth * 0.6;
      if (outside && !cleared && Math.abs(xc) < length / 2 - 8) {
        parts.push(
          ...contextHouse(
            xc,
            side * (half + street.setback + 5),
            street.lotWidth * 0.62,
            9,
            floors,
            body,
            0,
          ),
        );
      }
      /* The row behind, across the back fence. */
      parts.push(
        ...contextHouse(
          xc + street.lotWidth * 0.2,
          side * (half + street.lotDepth + 12 + 4 * steady(i, side)),
          street.lotWidth * 0.6,
          9,
          floors,
          body,
          0,
        ),
      );
    }
  }
  parts.push(...farBackdrop(ground.surface, ground.tint, ground.pines));
  parts.push(...lightSlotParts(lights));

  return {
    street,
    section,
    parts,
    lights,
    planters,
    door: door ?? { x: 0, z: -half - street.setback, outX: 0, outZ: 1 },
    blockers,
    length,
  };
}
