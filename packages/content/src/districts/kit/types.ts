/**
 * A district kit: everything that makes one district read as itself, as data.
 *
 * The big world is not thousands of hand-made buildings. It is a few dozen
 * kits, each with its own walls, windows, shopfronts, street furniture,
 * signs, planting, lamp colour and people, and a few hand-made hero places
 * per district. The builder in the client (`world/kit/`) turns a kit and a
 * list of plots into streets; the same builder draws Market Row and Tower
 * Quay, and what differs between them is this data
 * (`docs/world/DISTRICTS-PLAN.md`).
 */

import type { SpeciesId } from '../../landscape/species.js';

/** What a wall is made of. Each is one material in the client. */
export type KitWallFinish = 'brick' | 'render' | 'stone';

/** How a window is cut and glazed. */
export type KitWindowCut = 'sash' | 'casement' | 'arched' | 'ribbon';

/** How a building ends at the sky. */
export type KitRoofCut = 'parapet' | 'cornice' | 'mansard';

/** How a ground floor meets the pavement. */
export type KitShopfrontCut = 'traditional' | 'modern' | 'arcade' | 'lobby';

export interface KitBuildingStyle {
  readonly id: string;
  readonly finish: KitWallFinish;
  /** Wall colours, multiplied over the finish's own texture. */
  readonly walls: readonly string[];
  /** Cornices, sills, string courses, pilasters. */
  readonly trims: readonly string[];
  /** Window and shopfront frames. */
  readonly frames: readonly string[];
  /** One upper storey, metres. */
  readonly storey: number;
  /** The ground floor, metres, when it trades. */
  readonly shopHeight: number;
  /** The width of one window bay, metres. */
  readonly bay: number;
  readonly window: KitWindowCut;
  /** Window width and height, metres. */
  readonly windowSize: { readonly width: number; readonly height: number };
  /** How far a pane sits back from the wall face, metres. */
  readonly reveal: number;
  /** How far the cornice stands out from the wall, metres. */
  readonly cornice: number;
  readonly roof: KitRoofCut;
  readonly shopfront: KitShopfrontCut;
  /** Shares, 0 to 1, of buildings that carry each. */
  readonly balconies: number;
  readonly awnings: number;
  /** Canvas colours for awnings: each awning takes one and a pale stripe. */
  readonly awningColours: readonly string[];
  /** A string course between storeys, and quoins down the corners. */
  readonly stringCourse: boolean;
  /** How often this style is rolled against the kit's others. */
  readonly weight: number;
}

/** Street furniture, as a spacing in metres along a kerb. 0 leaves it out. */
export interface KitFurniture {
  readonly lampEvery: number;
  readonly treeEvery: number;
  readonly benchEvery: number;
  readonly binEvery: number;
  readonly bollardEvery: number;
  readonly planterEvery: number;
  readonly bikeHoopEvery: number;
}

export interface KitSignage {
  /** `fascia` is a painted board over the shop; `letters` are metal on stone; `blade` hangs out. */
  readonly style: 'fascia' | 'letters' | 'blade';
  /** Board and ink pairs. A shop takes one by its seed. */
  readonly boards: readonly { readonly ground: string; readonly ink: string }[];
}

export interface KitLight {
  /** The colour of a street lamp's head, and of its pool on the ground. */
  readonly lamp: string;
  /** Share of windows lit at ten at night, 0 to 1. */
  readonly litShare: number;
  /** What a lit room glows: a run of different warms, never one colour. */
  readonly rooms: readonly string[];
  /** The sign and shopfront glow by night. */
  readonly shop: string;
}

export interface KitLife {
  /** Townsfolk per 100 m of pavement at midday. */
  readonly per100m: number;
  /** What the people here are mostly doing, in the crowd's own words. */
  readonly activities: readonly ('walking' | 'standing' | 'queuing' | 'sitting')[];
}

/** What one district may cost on a mid-tier phone, with everything in view. */
export interface KitBudget {
  readonly drawCalls: number;
  readonly triangles: number;
  /** Metres from the viewer within which a building is drawn in full. */
  readonly nearM: number;
  /** Past this, a building is not drawn at all. */
  readonly farM: number;
}

export interface DistrictKit {
  /** The district's id, the last part of its address. */
  readonly id: string;
  readonly name: string;
  /** Twelve words or fewer. */
  readonly line: string;
  /** One paragraph: what a player should know it by before reading its name. */
  readonly identity: string;
  /** Its colour on the map and on its title card. Never a surface in the world. */
  readonly accent: string;
  readonly ground: {
    /** A tint over the shared asphalt, pavement and kerb. */
    readonly road: string;
    readonly pavement: string;
    readonly kerb: string;
    /** The size of one paving slab, metres: the joints a player sees. */
    readonly slab: number;
  };
  readonly styles: readonly KitBuildingStyle[];
  readonly furniture: KitFurniture;
  readonly signage: KitSignage;
  /** The species its street trees are, from the landscape catalogue. */
  readonly trees: readonly SpeciesId[];
  readonly light: KitLight;
  readonly life: KitLife;
  readonly budget: KitBudget;
}

/** The budget every district is held to (`docs/world/DISTRICTS-PLAN.md` §3). */
export const DISTRICT_BUDGET: KitBudget = {
  drawCalls: 150,
  triangles: 300_000,
  nearM: 70,
  farM: 420,
};

/** A style by a 0-to-1 roll, weighted. */
export function rollStyle(kit: DistrictKit, roll: number): KitBuildingStyle {
  const total = kit.styles.reduce((sum, style) => sum + style.weight, 0);
  let at = roll * total;
  for (const style of kit.styles) {
    at -= style.weight;
    if (at <= 0) return style;
  }
  const last = kit.styles[kit.styles.length - 1];
  if (last === undefined) throw new Error(`District kit ${kit.id} has no building styles.`);
  return last;
}
