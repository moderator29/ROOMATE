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

/**
 * What stands on a flat roof: the lift overrun, a row of condensers, vent
 * stacks and sometimes a water tank up on its frame. Seeded per building,
 * kept in from the parapet, and left off a planted roof except the overrun.
 */
function roofPlant(
  foot: Omit<TowerTier, 'base' | 'top'>,
  roof: number,
  seed: string,
  garden: boolean,
): readonly TowerTier[] {
  const r = STREET_WALL.roof;
  const dice = new Dice(seed);
  const out: TowerTier[] = [];
  const x0 = foot.minX + r.inset;
  const x1 = foot.maxX - r.inset;
  const z0 = foot.minZ + r.inset;
  const z1 = foot.maxZ - r.inset;
  if (x1 - x0 < 3 || z1 - z0 < 3) return out;
  const boxAt = (x: number, z: number, w: number, d: number, base: number, h: number): void => {
    out.push({
      minX: x - w / 2,
      maxX: x + w / 2,
      minZ: z - d / 2,
      maxZ: z + d / 2,
      base,
      top: base + h,
    });
  };
  /* The overrun, off-centre towards one corner. */
  const ox = dice.between(x0 + r.overrun.width / 2, x1 - r.overrun.width / 2);
  const oz = dice.between(z0 + r.overrun.depth / 2, z1 - r.overrun.depth / 2);
  boxAt(ox, oz, r.overrun.width, r.overrun.depth, roof, r.overrun.height);
  if (garden) return out;
  /* Condensers in a row along the longer side, away from the overrun. */
  const alongX = x1 - x0 >= z1 - z0;
  const c = r.condenser;
  const count = Math.min(c.most, 1 + Math.floor(dice.next() * c.most));
  const rowZ = oz > (z0 + z1) / 2 ? z0 + c.depth : z1 - c.depth;
  const rowX = ox > (x0 + x1) / 2 ? x0 + c.depth : x1 - c.depth;
  for (let i = 0; i < count; i += 1) {
    const step = (i - (count - 1) / 2) * (c.width + c.gap);
    if (alongX) boxAt((x0 + x1) / 2 + step, rowZ, c.width, c.depth, roof, c.height);
    else boxAt(rowX, (z0 + z1) / 2 + step, c.depth, c.width, roof, c.height);
  }
  /* A grid of rooflights down the middle, between the condensers and the far parapet. */
  const sky = r.skylight;
  const spanA = alongX ? x1 - x0 : z1 - z0;
  const cols = Math.max(0, Math.min(sky.most, Math.floor((spanA - 2) / (sky.length + sky.gap))));
  for (let i = 0; i < cols; i += 1) {
    const step = (i - (cols - 1) / 2) * (sky.length + sky.gap);
    const across =
      (alongX ? (z0 + z1) / 2 : (x0 + x1) / 2) +
      (alongX ? (rowZ > (z0 + z1) / 2 ? -1 : 1) : rowX > (x0 + x1) / 2 ? -1 : 1) * sky.width;
    if (alongX) boxAt((x0 + x1) / 2 + step, across, sky.length, sky.width, roof, sky.height);
    else boxAt(across, (z0 + z1) / 2 + step, sky.width, sky.length, roof, sky.height);
  }
  /* Vent stacks. */
  const vents = 1 + Math.floor(dice.next() * r.vent.most);
  for (let i = 0; i < vents; i += 1) {
    boxAt(
      dice.between(x0, x1),
      dice.between(z0, z1),
      r.vent.size,
      r.vent.size,
      roof,
      r.vent.height,
    );
  }
  /* A water tank on its frame: four legs and the tank on them. */
  if (dice.next() < r.tank.share) {
    const t = r.tank;
    const tx = alongX ? (ox > (x0 + x1) / 2 ? x0 + t.size : x1 - t.size) : (x0 + x1) / 2;
    const tz = alongX ? (z0 + z1) / 2 : oz > (z0 + z1) / 2 ? z0 + t.size : z1 - t.size;
    const leg = 0.18;
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        boxAt(
          tx + (sx * (t.size - leg)) / 2,
          tz + (sz * (t.size - leg)) / 2,
          leg,
          leg,
          roof,
          t.legs,
        );
      }
    }
    boxAt(tx, tz, t.size, t.size, roof + t.legs, t.height);
  }
  return out;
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

/**
 * The skin a redrawn building wears over its shops: the first roll of its
 * own dice, the same roll `streetWall` makes, so anything dressing a front
 * (washing on a line) can ask what kind of front it is.
 */
export function streetWallFacade(building: BuildingRecord): TowerFacade {
  const families = STREET_WALL.facades;
  const total = families.reduce((sum, f) => sum + f.weight, 0);
  let roll = new Dice(`${building.id}:look`).next() * total;
  for (const family of families) {
    roll -= family.weight;
    if (roll <= 0) return family.facade;
  }
  return families[0].facade;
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
    /*
     * Base, middle and crown: on some buildings the top storey steps back
     * as a glazed attic behind a terrace rail, so the roofline is not one
     * cut-off box (15 December, the founder's aerial).
     */
    const attic = STREET_WALL.attic;
    const stepped = top - podium >= STREET_WALL.storey * 4 && dice.next() < attic.share;
    const shaftTop = stepped ? top - STREET_WALL.storey : top;
    boxes.push(
      box('facade', facade, { ...foot, base: podium, top: shaftTop }, STREET_WALL.storey, podium),
    );
    const crown = stepped
      ? {
          minX: foot.minX + attic.inset,
          maxX: foot.maxX - attic.inset,
          minZ: foot.minZ + attic.inset,
          maxZ: foot.maxZ - attic.inset,
        }
      : foot;
    if (stepped) {
      boxes.push(
        box('facade', attic.facade, { ...crown, base: shaftTop, top }, STREET_WALL.storey, podium),
      );
      /* The terrace's coping and its rail round the setback. */
      boxes.push(
        box(
          'frame',
          facade,
          {
            ...foot,
            minX: foot.minX - 0.14,
            maxX: foot.maxX + 0.14,
            minZ: foot.minZ - 0.14,
            maxZ: foot.maxZ + 0.14,
            base: shaftTop,
            top: shaftTop + 0.4,
          },
          STREET_WALL.storey,
          0,
        ),
      );
    }
    /* The coping, and a slab between the shops and the floors above. */
    const lip = (base: number, height: number, out: number, of = foot): TowerTier => ({
      minX: of.minX - out,
      maxX: of.maxX + out,
      minZ: of.minZ - out,
      maxZ: of.maxZ + out,
      base,
      top: base + height,
    });
    boxes.push(box('frame', facade, lip(top, 0.55, 0.18, crown), STREET_WALL.storey, 0));
    boxes.push(box('frame', facade, lip(podium - 0.05, 0.3, 0.08), STREET_WALL.storey, 0));
    /* Some roofs are planted: a roof garden behind the parapet. */
    const garden = dice.next() < STREET_WALL.gardens;
    if (garden) {
      boxes.push(box('garden', facade, lip(top + 0.55, 0.5, -1, crown), STREET_WALL.storey, 0));
    }
    /* String courses: a stone band standing proud every few storeys. */
    const course = STREET_WALL.course;
    for (let floor = course.every; ; floor += course.every) {
      const at = podium + floor * STREET_WALL.storey;
      if (at > shaftTop - STREET_WALL.storey) break;
      boxes.push(
        box(
          'frame',
          facade,
          lip(at - course.height / 2, course.height, course.out),
          STREET_WALL.storey,
          0,
        ),
      );
    }
    /* Balconies stacked up the front: a slab and its solid rail, storey on storey. */
    const bal = STREET_WALL.balcony;
    const onFront = (bal.on as readonly TowerFacade[]).includes(facade);
    if (onFront && dice.next() < bal.share) {
      const out = frontOf(building.facing);
      const wide = building.facing === 0 || building.facing === 2;
      const face = building.depth / 2;
      const spots =
        building.width >= bal.pairFrom ? [-building.width / 4, building.width / 4] : [0];
      for (let at = podium + STREET_WALL.storey; at < shaftTop - 0.5; at += STREET_WALL.storey) {
        for (const u of spots) {
          /* Along the front is the out vector turned a quarter. */
          const cx = building.x + out.z * u + out.x * (face + bal.out / 2);
          const cz = building.z - out.x * u + out.z * (face + bal.out / 2);
          const hx = (wide ? bal.width : bal.out) / 2;
          const hz = (wide ? bal.out : bal.width) / 2;
          const slab = { minX: cx - hx, maxX: cx + hx, minZ: cz - hz, maxZ: cz + hz };
          boxes.push(
            box('frame', facade, { ...slab, base: at - bal.slab, top: at }, STREET_WALL.storey, 0),
          );
          /* The rail along the slab's outer edge. */
          const rx = cx + out.x * (bal.out / 2 - bal.railThick / 2);
          const rz = cz + out.z * (bal.out / 2 - bal.railThick / 2);
          const rhx = wide ? hx : bal.railThick / 2;
          const rhz = wide ? bal.railThick / 2 : hz;
          boxes.push(
            box(
              'frame',
              facade,
              {
                minX: rx - rhx,
                maxX: rx + rhx,
                minZ: rz - rhz,
                maxZ: rz + rhz,
                base: at,
                top: at + bal.rail,
              },
              STREET_WALL.storey,
              0,
            ),
          );
        }
      }
    }
    for (const plant of roofPlant(crown, top + 0.55, `${building.id}:roof`, garden)) {
      boxes.push(box('frame', facade, plant, STREET_WALL.storey, 0));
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
    boxes.push(box('glow', facade, lip(top - 0.75, 0.16, 0.06, crown), STREET_WALL.storey, 0));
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
