/**
 * Where the hero corner's pieces go (`HERO_CORNER`): pure, read from the
 * district's own buildings and the kit's own parts, so a window is fitted
 * exactly where the kit put its flat card and a cornice sits on the roof
 * line the kit drew. Nothing here knows about three.js.
 */

import { HERO_CORNER, type HeroShopfront } from '@roomate/content';
import {
  buildingParts,
  rotationOf,
  type BuildingRecord,
  type DistrictLayout,
  type KitInstance,
} from '@roomate/world';

/** A point on a wall, and the way the wall faces: yaw 0 looks along +Z. */
export interface WallPoint {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly yaw: number;
}

export interface HeroWindow extends WallPoint {
  readonly id: string;
  readonly width: number;
  readonly height: number;
  readonly lit: boolean;
  /** Which of the four rooms (lit) or four dark panes it shows, 0 to 3. */
  readonly variant: number;
}

export interface HeroShop extends WallPoint {
  readonly id: string;
  readonly width: number;
  /** How tall the frontage is, ground to fascia top, metres. */
  readonly height: number;
  readonly colour: string;
  readonly pictogram: HeroShopfront['pictogram'];
}

/** A wall's length at the top of a building, for its cornice. */
export interface HeroEdge extends WallPoint {
  readonly id: string;
  readonly length: number;
}

/** 0 to 1 from a name, the same on every device. */
export function hashOf(name: string): number {
  let hash = 2_166_136_261;
  for (let i = 0; i < name.length; i += 1) {
    hash ^= name.charCodeAt(i);
    hash = Math.imul(hash, 16_777_619);
  }
  return ((hash >>> 0) % 4096) / 4096;
}

/** Local (across the front, out of the front) to district metres. */
function toWorld(building: BuildingRecord, u: number, v: number): { x: number; z: number } {
  const a = rotationOf(building.facing);
  return {
    x: building.x + u * Math.cos(a) + v * Math.sin(a),
    z: building.z - u * Math.sin(a) + v * Math.cos(a),
  };
}

/** District metres back to local (across the front, out of the front). */
function toLocal(building: BuildingRecord, x: number, z: number): { u: number; v: number } {
  const a = rotationOf(building.facing);
  const dx = x - building.x;
  const dz = z - building.z;
  return { u: dx * Math.cos(a) - dz * Math.sin(a), v: dx * Math.sin(a) + dz * Math.cos(a) };
}

export function heroBuildings(layout: DistrictLayout): readonly BuildingRecord[] {
  const box = HERO_CORNER.area;
  return layout.buildings.filter(
    (b) => b.x >= box.minX && b.x <= box.maxX && b.z >= box.minZ && b.z <= box.maxZ,
  );
}

/** The kit's own parts for a hero building, near tier. */
function partsOf(building: BuildingRecord, glass: string): readonly KitInstance[] {
  return buildingParts(building, 'near', glass);
}

/** The ground-floor stretches of a front a shopfront or the door already fills, as local u spans. */
function blockedSpans(building: BuildingRecord): readonly (readonly [number, number])[] {
  const spans: (readonly [number, number])[] = HERO_CORNER.shopfronts
    .filter((shop) => shop.building === building.id)
    .map((shop) => [shop.u - shop.width / 2 - 0.2, shop.u + shop.width / 2 + 0.2] as const);
  if (building.id === HERO_CORNER.home) {
    const half = HERO_CORNER.entrance.canopy.width / 2;
    spans.push([-half, half]);
  }
  return spans;
}

/**
 * Every window the kit gave a hero building, on every face, as a wall
 * point: where its card was, which way that wall faces, and how big. The
 * ground-floor cards a shopfront or the front door covers are left out.
 */
export function heroWindows(layout: DistrictLayout, glass = '#000000'): readonly HeroWindow[] {
  const out: HeroWindow[] = [];
  const share = HERO_CORNER.window.litShare;
  for (const building of heroBuildings(layout)) {
    const a = rotationOf(building.facing);
    const spans = blockedSpans(building);
    partsOf(building, glass)
      .filter((part) => part.part === 'window')
      .forEach((part, index) => {
        const local = toLocal(building, part.x, part.z);
        const along = part.sx >= part.sz;
        /* Which way out: along the front's normal, or the side's. */
        const yaw = along
          ? local.v >= 0
            ? a
            : a + Math.PI
          : local.u >= 0
            ? a + Math.PI / 2
            : a - Math.PI / 2;
        const floor = Math.floor(part.y / building.floorHeight);
        const front = along && local.v >= 0;
        if (
          front &&
          floor === 0 &&
          spans.some(([from, to]) => local.u > from - 0.6 && local.u < to + 0.6)
        ) {
          return;
        }
        const id = `${building.id}:w${String(index)}`;
        out.push({
          id,
          x: part.x,
          y: part.y,
          z: part.z,
          yaw,
          width: Math.max(part.sx, part.sz),
          height: part.sy,
          lit: hashOf(`${id}:lit`) < share,
          variant: Math.floor(hashOf(`${id}:room`) * 4),
        });
      });
  }
  return out;
}

/** The fitted shopfronts on hero buildings, by `HERO_CORNER.shopfronts`. */
export function heroShops(layout: DistrictLayout): readonly HeroShop[] {
  const out: HeroShop[] = [];
  for (const building of heroBuildings(layout)) {
    HERO_CORNER.shopfronts
      .filter((shop) => shop.building === building.id)
      .forEach((shop, index) => {
        const at = toWorld(building, shop.u, building.depth / 2);
        out.push({
          id: `${building.id}:shop${String(index)}`,
          x: at.x,
          y: 0,
          z: at.z,
          yaw: rotationOf(building.facing),
          width: shop.width,
          height: HERO_CORNER.shop.glassTopM + HERO_CORNER.shop.fasciaM,
          colour: shop.colour,
          pictogram: shop.pictogram,
        });
      });
  }
  return out;
}

/** The kit's own parts of one kind on the hero buildings: shop windows, awnings, floor bands. */
export function heroKitParts(
  layout: DistrictLayout,
  part: KitInstance['part'],
): readonly KitInstance[] {
  return heroBuildings(layout).flatMap((building) =>
    partsOf(building, '#000000').filter((p) => p.part === part),
  );
}

/** The four top edges of each hero building, for the cornice. */
export function heroEdges(layout: DistrictLayout): readonly HeroEdge[] {
  const out: HeroEdge[] = [];
  for (const building of heroBuildings(layout)) {
    const a = rotationOf(building.facing);
    const top = building.floors * building.floorHeight;
    const faces = [
      { u: 0, v: building.depth / 2, yaw: a, length: building.width },
      { u: 0, v: -building.depth / 2, yaw: a + Math.PI, length: building.width },
      { u: building.width / 2, v: 0, yaw: a + Math.PI / 2, length: building.depth },
      { u: -building.width / 2, v: 0, yaw: a - Math.PI / 2, length: building.depth },
    ];
    faces.forEach((face, index) => {
      const at = toWorld(building, face.u, face.v);
      out.push({
        id: `${building.id}:e${String(index)}`,
        x: at.x,
        y: top,
        z: at.z,
        yaw: face.yaw,
        length: face.length,
      });
    });
  }
  return out;
}

/** Number 14's front door, as a wall point at the foot of its front, or null. */
export function homeDoor(layout: DistrictLayout): WallPoint | null {
  const home = layout.buildings.find((b) => b.id === HERO_CORNER.home);
  if (home === undefined) return null;
  const at = toWorld(home, 0, home.depth / 2);
  return { x: at.x, y: 0, z: at.z, yaw: rotationOf(home.facing) };
}
