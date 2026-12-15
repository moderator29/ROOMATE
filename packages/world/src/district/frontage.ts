/**
 * The street wall: the ordinary buildings along the kerb, as a city has them.
 *
 * The generator's frontage was a row of two- to six-storey boxes with a
 * strip of window and a coloured board, which is a small town. Here each
 * ordinary building on a lot (never a landmark: the Mend, the grocer and
 * Number 14 keep their own fronts) becomes a double-height shopfront podium
 * with a glass canopy, a painted facade climbing four to twenty storeys
 * above it, and a coping. Same footprint, same door, same obstacles: only
 * how it is drawn and how tall it stands change. Seeded per building, so a
 * change to one moves no other.
 */

import { STREET_WALL, type TowerFacade } from '@roomate/content';
import { frontOf } from './generate.js';
import { Dice, type TowerBox, type TowerTier } from './towers.js';
import type { BuildingRecord, DistrictLayout } from './types.js';

export interface StreetWall {
  /** Everything the frontage is drawn from, in the towers' own box format. */
  readonly boxes: readonly TowerBox[];
  /** The buildings redrawn here, which the district's kit must not draw again. */
  readonly redrawn: ReadonlySet<string>;
  /** Each redrawn shop's fascia: the middle of the band over its glass. */
  readonly fascias: readonly Fascia[];
}

export interface Fascia {
  readonly buildingId: string;
  readonly x: number;
  readonly y: number;
  readonly z: number;
  /** Radians about Y; 0 faces +Z. */
  readonly rotationY: number;
  /** The widest a sign may be across this front, metres. */
  readonly span: number;
}

type Family = keyof typeof STREET_WALL.storeys;

function isFamily(archetype: string): archetype is Family {
  return archetype in STREET_WALL.storeys;
}

/** Mixes a hex colour towards white, for a pale tint. */
function pale(hex: string, share: number): string {
  const value = Number.parseInt(hex.replace('#', ''), 16);
  const mix = (channel: number): number => Math.round(channel + (255 - channel) * share);
  const r = mix((value >> 16) & 255);
  const g = mix((value >> 8) & 255);
  const b = mix(value & 255);
  return `#${((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1)}`;
}

/** The building's footprint, axis-aligned, as the generator's obstacles have it. */
function footprint(building: BuildingRecord): Omit<TowerTier, 'base' | 'top'> {
  const alongX = building.facing === 0 || building.facing === 2;
  const halfX = (alongX ? building.width : building.depth) / 2;
  const halfZ = (alongX ? building.depth : building.width) / 2;
  return {
    minX: building.x - halfX,
    maxX: building.x + halfX,
    minZ: building.z - halfZ,
    maxZ: building.z + halfZ,
  };
}

/** Whether a building is part of the street wall this redraws. */
export function onStreetWall(building: BuildingRecord): boolean {
  return building.landmarkId === null && isFamily(building.archetype);
}

/** How tall a redrawn building stands, metres. */
export function streetWallHeight(building: BuildingRecord): number {
  if (!isFamily(building.archetype)) return building.floors * building.floorHeight;
  const [min, max] = STREET_WALL.storeys[building.archetype];
  const dice = new Dice(`${building.id}:wall`);
  const storeys = Math.round(dice.between(min - 0.49, max + 0.49));
  return STREET_WALL.podium + storeys * STREET_WALL.storey;
}

export function streetWall(layout: DistrictLayout): StreetWall {
  const boxes: TowerBox[] = [];
  const redrawn = new Set<string>();
  const fascias: Fascia[] = [];
  const families = STREET_WALL.facades;
  for (const building of layout.buildings) {
    if (!onStreetWall(building)) continue;
    redrawn.add(building.id);
    const dice = new Dice(`${building.id}:look`);
    const total = families.reduce((sum, f) => sum + f.weight, 0);
    let roll = dice.next() * total;
    let facade: TowerFacade = families[0].facade;
    for (const family of families) {
      roll -= family.weight;
      if (roll <= 0) {
        facade = family.facade;
        break;
      }
    }
    const shift = Math.floor(dice.next() * 8);
    const foot = footprint(building);
    const top = streetWallHeight(building);
    const podium = STREET_WALL.podium;
    const tint = pale(building.facade, STREET_WALL.pale);
    const box = (
      kind: TowerBox['kind'],
      family: TowerFacade,
      tier: TowerTier,
      storey: number,
      floorFrom: number,
    ): TowerBox => ({ ...tier, kind, facade: family, tint, shift, storey, floorFrom });

    boxes.push(box('facade', 'shopfront', { ...foot, base: 0, top: podium }, podium, 0));
    boxes.push(box('facade', facade, { ...foot, base: podium, top }, STREET_WALL.storey, podium));
    /* The coping, and a slab between the shops and the floors above. */
    const lip = (base: number, height: number, out: number): TowerTier => ({
      minX: foot.minX - out,
      maxX: foot.maxX + out,
      minZ: foot.minZ - out,
      maxZ: foot.maxZ + out,
      base,
      top: base + height,
    });
    boxes.push(box('frame', facade, lip(top, 0.55, 0.18), STREET_WALL.storey, 0));
    boxes.push(box('frame', facade, lip(podium - 0.05, 0.3, 0.08), STREET_WALL.storey, 0));
    /* Some roofs are planted: a roof garden behind the parapet. */
    if (dice.next() < STREET_WALL.gardens) {
      boxes.push(box('garden', facade, lip(top + 0.55, 0.5, -1), STREET_WALL.storey, 0));
    }

    /* The glass canopy over the shop, out over the pavement. */
    const front = frontOf(building.facing);
    const alongX = building.facing === 0 || building.facing === 2;
    const half = (alongX ? building.depth : building.width) / 2;
    const across = building.width * 0.92;
    const reach = STREET_WALL.canopy;
    const cx = building.x + front.x * (half + reach / 2);
    const cz = building.z + front.z * (half + reach / 2);
    const halfAcrossX = alongX ? across / 2 : reach / 2;
    const halfAcrossZ = alongX ? reach / 2 : across / 2;
    const canopyY = podium * 0.8;
    boxes.push(
      box(
        'frame',
        facade,
        {
          minX: cx - halfAcrossX,
          maxX: cx + halfAcrossX,
          minZ: cz - halfAcrossZ,
          maxZ: cz + halfAcrossZ,
          base: canopyY,
          top: canopyY + 0.12,
        },
        STREET_WALL.storey,
        0,
      ),
    );

    /* After dark: a light line under the coping and a warm strip under the canopy. */
    boxes.push(box('glow', facade, lip(top - 0.75, 0.16, 0.06), STREET_WALL.storey, 0));
    boxes.push(
      box(
        'glow',
        facade,
        {
          minX: cx - halfAcrossX * 0.96,
          maxX: cx + halfAcrossX * 0.96,
          minZ: cz - halfAcrossZ * 0.96,
          maxZ: cz + halfAcrossZ * 0.96,
          base: canopyY - 0.04,
          top: canopyY,
        },
        STREET_WALL.storey,
        0,
      ),
    );

    const fasciaY = podium * 0.9;
    fascias.push({
      buildingId: building.id,
      x: building.x + front.x * (half + 0.05),
      y: fasciaY,
      z: building.z + front.z * (half + 0.05),
      rotationY: Math.atan2(front.x, front.z),
      span: building.width * 0.7,
    });
  }
  return { boxes, redrawn, fascias };
}
