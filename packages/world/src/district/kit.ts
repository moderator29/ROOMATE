/**
 * The building kit: ten parts, and every building in the game is made of
 * them.
 *
 * A part is a box with a position, a size, a turn and a colour — nothing
 * else. That is deliberate: a renderer can draw a thousand of them as one
 * `InstancedMesh` per part type with a per-instance colour, so a street of a
 * hundred buildings costs about eighteen draw calls and no downloaded bytes
 * at all. Variety comes from colour and silhouette, which is what the
 * reference streets are actually made of.
 *
 * Still pure data: no three.js in this file.
 */

import type { BuildingRecord, DistrictLayout, DressingRecord, Facing } from './types.js';
import { rotationOf } from './generate.js';

export type KitPart =
  | 'road'
  | 'pavement'
  | 'base'
  | 'band'
  | 'window'
  | 'door'
  | 'shopfront'
  | 'awning'
  | 'sign'
  | 'balcony'
  | 'roof'
  | 'stair'
  | 'trunk'
  | 'crown'
  | 'post'
  | 'bench'
  | 'bin'
  | 'car'
  | 'planter'
  | 'stall';

export const KIT_PARTS: readonly KitPart[] = [
  'road',
  'pavement',
  'base',
  'band',
  'window',
  'door',
  'shopfront',
  'awning',
  'sign',
  'balcony',
  'roof',
  'stair',
  'trunk',
  'crown',
  'post',
  'bench',
  'bin',
  'car',
  'planter',
  'stall',
];

/** One box. The renderer turns a list of these into instanced meshes. */
export interface KitInstance {
  readonly part: KitPart;
  /** Centre of the box, in district metres. Y is up from the ground. */
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly rotationY: number;
  /** A tilt about the box's own X, for an awning. Radians, usually 0. */
  readonly tiltX: number;
  readonly sx: number;
  readonly sy: number;
  readonly sz: number;
  readonly colour: string;
}

/** How much of a building is drawn, by how far away it is. */
export type LodTier = 'near' | 'mid' | 'far';

interface Local {
  /** Across the front. */
  readonly u: number;
  readonly y: number;
  /** Out of the front; positive is towards the street. */
  readonly v: number;
}

function place(
  part: KitPart,
  building: BuildingRecord,
  at: Local,
  size: { sx: number; sy: number; sz: number },
  colour: string,
  tiltX = 0,
): KitInstance {
  const angle = rotationOf(building.facing);
  const sin = Math.sin(angle);
  const cos = Math.cos(angle);
  return {
    part,
    x: building.x + at.u * cos + at.v * sin,
    y: at.y,
    z: building.z - at.u * sin + at.v * cos,
    rotationY: angle,
    tiltX,
    ...size,
    colour,
  };
}

const GLASS_INSET = 0.07;

function windowsOf(building: BuildingRecord, glass: string): KitInstance[] {
  const out: KitInstance[] = [];
  const shopGround =
    building.archetype === 'shophouse' ||
    building.archetype === 'kiosk' ||
    building.archetype === 'hall';
  const firstFloor = shopGround ? 1 : 0;
  const stride = building.width / building.windowCols;
  const windowWidth = Math.min(1.3, stride * 0.55);
  const windowHeight = Math.min(1.5, building.floorHeight * 0.5);

  for (let floor = firstFloor; floor < building.floors; floor += 1) {
    const y = floor * building.floorHeight + building.floorHeight * 0.55;
    for (let col = 0; col < building.windowCols; col += 1) {
      const u = -building.width / 2 + stride * (col + 0.5);
      const size = { sx: windowWidth, sy: windowHeight, sz: 0.1 };
      out.push(
        place('window', building, { u, y, v: building.depth / 2 - GLASS_INSET }, size, glass),
      );
      out.push(
        place('window', building, { u, y, v: -building.depth / 2 + GLASS_INSET }, size, glass),
      );
    }
  }
  return out;
}

/**
 * Everything a building is made of at this level of detail.
 * `far` is one box and a roof; `near` is the whole kit.
 */
export function buildingParts(
  building: BuildingRecord,
  tier: LodTier,
  glass: string,
): readonly KitInstance[] {
  const height = building.floors * building.floorHeight;
  if (height <= 0) return [];

  const out: KitInstance[] = [];
  out.push(
    place(
      'base',
      building,
      { u: 0, y: height / 2, v: 0 },
      { sx: building.width, sy: height, sz: building.depth },
      building.facade,
    ),
  );
  out.push(
    place(
      'roof',
      building,
      { u: 0, y: height + 0.18, v: 0 },
      { sx: building.width + 0.45, sy: 0.36, sz: building.depth + 0.45 },
      building.roof,
    ),
  );
  if (tier === 'far') return out;

  // Floor bands: what makes a tall block read as storeys rather than a slab.
  for (let floor = 1; floor < building.floors; floor += 1) {
    out.push(
      place(
        'band',
        building,
        { u: 0, y: floor * building.floorHeight, v: 0 },
        { sx: building.width + 0.12, sy: 0.16, sz: building.depth + 0.12 },
        building.trim,
      ),
    );
  }

  const shopGround =
    building.archetype === 'shophouse' ||
    building.archetype === 'kiosk' ||
    building.archetype === 'hall';

  if (shopGround) {
    out.push(
      place(
        'shopfront',
        building,
        { u: 0, y: building.floorHeight * 0.52, v: building.depth / 2 - GLASS_INSET },
        { sx: building.width * 0.82, sy: building.floorHeight * 0.62, sz: 0.1 },
        glass,
      ),
    );
  }

  out.push(
    place(
      'door',
      building,
      {
        u: shopGround ? building.width * 0.5 - 0.75 : 0,
        y: 1.05,
        v: building.depth / 2 - 0.04,
      },
      { sx: 1.1, sy: 2.1, sz: 0.14 },
      building.trim,
    ),
  );

  if (tier === 'mid') {
    // One banded window per floor instead of a grid: the silhouette survives,
    // the instance count falls by about eight to one.
    for (let floor = shopGround ? 1 : 0; floor < building.floors; floor += 1) {
      out.push(
        place(
          'window',
          building,
          {
            u: 0,
            y: floor * building.floorHeight + building.floorHeight * 0.55,
            v: building.depth / 2 - GLASS_INSET,
          },
          { sx: building.width * 0.72, sy: Math.min(1.4, building.floorHeight * 0.45), sz: 0.08 },
          glass,
        ),
      );
    }
  } else {
    out.push(...windowsOf(building, glass));
  }

  if (building.awning !== null) {
    out.push(
      place(
        'awning',
        building,
        { u: 0, y: building.floorHeight * 0.92, v: building.depth / 2 + 0.55 },
        /* Capped: a twelve-metre awning reads as a ramp, not a shopfront. */
        { sx: Math.min(6, building.width * 0.88), sy: 0.12, sz: 1.3 },
        building.awning,
        -0.22,
      ),
    );
  }

  if (building.sign !== null) {
    out.push(
      place(
        'sign',
        building,
        {
          u: 0,
          y: Math.min(height - 0.4, building.floorHeight * 1.12),
          v: building.depth / 2 + 0.12,
        },
        { sx: Math.min(3.2, building.width * 0.55), sy: 0.56, sz: 0.14 },
        building.sign,
      ),
    );
  }

  if (building.balconies && tier === 'near') {
    for (let floor = 1; floor < building.floors; floor += 1) {
      const y = floor * building.floorHeight;
      out.push(
        place(
          'balcony',
          building,
          { u: 0, y: y + 0.08, v: building.depth / 2 + 0.45 },
          { sx: building.width * 0.62, sy: 0.14, sz: 0.95 },
          building.trim,
        ),
      );
      out.push(
        place(
          'balcony',
          building,
          { u: 0, y: y + 0.52, v: building.depth / 2 + 0.9 },
          { sx: building.width * 0.62, sy: 0.75, sz: 0.1 },
          building.trim,
        ),
      );
    }
  }

  if (tier === 'near' && !shopGround) {
    out.push(
      place(
        'stair',
        building,
        { u: 0, y: 0.1, v: building.depth / 2 + 0.45 },
        { sx: 1.7, sy: 0.2, sz: 0.9 },
        building.trim,
      ),
    );
  }

  return out;
}

function box(
  part: KitPart,
  item: DressingRecord,
  y: number,
  size: { sx: number; sy: number; sz: number },
  colour: string,
): KitInstance {
  return {
    part,
    x: item.x,
    y,
    z: item.z,
    rotationY: item.rotationY,
    tiltX: 0,
    ...size,
    colour,
  };
}

/** Street furniture, in the same instanced form as the buildings. */
export function dressingParts(
  item: DressingRecord,
  tier: LodTier,
  trunk: string,
  metal: string,
): readonly KitInstance[] {
  if (tier === 'far') return [];
  const s = item.scale;
  switch (item.kind) {
    case 'tree':
      return [
        box('trunk', item, 1.1 * s, { sx: 0.3, sy: 2.2 * s, sz: 0.3 }, trunk),
        box('crown', item, 2.7 * s, { sx: 2.2 * s, sy: 2.1 * s, sz: 2.2 * s }, item.colour),
      ];
    case 'lamp':
      return [
        box('post', item, 2 * s, { sx: 0.16, sy: 4 * s, sz: 0.16 }, metal),
        box('crown', item, 4 * s, { sx: 0.5, sy: 0.3, sz: 0.5 }, '#f2e2b8'),
      ];
    case 'bench':
      return tier === 'near'
        ? [box('bench', item, 0.45, { sx: 1.8, sy: 0.14, sz: 0.55 }, item.colour)]
        : [];
    case 'bin':
      return tier === 'near' ? [box('bin', item, 0.5, { sx: 0.55, sy: 1, sz: 0.55 }, metal)] : [];
    case 'planter':
      return tier === 'near'
        ? [
            box('planter', item, 0.3, { sx: 1.1, sy: 0.6, sz: 1.1 }, metal),
            box('crown', item, 0.9, { sx: 1, sy: 0.7, sz: 1 }, item.colour),
          ]
        : [];
    case 'car':
      return [
        box('car', item, 0.62, { sx: 1.85, sy: 0.85, sz: 4.2 }, item.colour),
        ...(tier === 'near'
          ? [box('car', item, 1.32, { sx: 1.65, sy: 0.72, sz: 2.1 }, '#b9cfd6')]
          : []),
      ];
    case 'stall':
      return [
        box('stall', item, 0.5, { sx: 2.2, sy: 1, sz: 1.4 }, metal),
        box('awning', item, 1.9, { sx: 2.6, sy: 0.12, sz: 1.8 }, item.colour),
      ];
    default:
      return [];
  }
}

/**
 * The ground: one slab per carriageway and one kerbed pavement per block.
 * Twenty-odd boxes for the whole district, so the street is drawn in two
 * draw calls rather than in a mesh somebody has to author.
 */
export function streetParts(layout: DistrictLayout): readonly KitInstance[] {
  const { road, pavement } = layout.def.palette;
  const out: KitInstance[] = [];

  for (const street of layout.streets) {
    const alongX = street.axis === 'x';
    out.push({
      part: 'road',
      x: (street.from.x + street.to.x) / 2,
      y: 0.02,
      z: (street.from.z + street.to.z) / 2,
      rotationY: 0,
      tiltX: 0,
      sx: alongX ? street.to.x - street.from.x : street.width,
      sy: 0.04,
      sz: alongX ? street.width : street.to.z - street.from.z,
      colour: road,
    });
  }

  const kerb = layout.def.grid.pavement;
  for (const block of layout.blocks) {
    out.push({
      part: 'pavement',
      x: block.x + block.width / 2,
      y: 0.07,
      z: block.z + block.depth / 2,
      rotationY: 0,
      tiltX: 0,
      sx: block.width + kerb * 2,
      sy: 0.14,
      sz: block.depth + kerb * 2,
      colour: pavement,
    });
  }

  return out;
}

/** The quarter turn a facing is, for anything outside this module. */
export function facingRadians(facing: Facing): number {
  return rotationOf(facing);
}
