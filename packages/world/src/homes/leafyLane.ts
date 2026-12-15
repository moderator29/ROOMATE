/**
 * A Leafy Modern lane, laid out from its tuning (`LINDEN_RISE` and friends in
 * `packages/content/src/homes/leafyLane.ts`).
 *
 * Pure and seeded: the same lane on every device, nothing from three.js. It
 * places the kit's homes along both sides of a gently bending carriageway,
 * reads their drives and paths, and puts everything a lived-in street has
 * where a real one would: mature trees in the verge clear of every drive,
 * lamps, a few timber poles with wires, the street's name sign, a letterbox
 * at every gate, cars on the drives and at the kerb, and people on the
 * pavements, at their doors and walking the lane.
 *
 * Axes: +x along the lane, z across it. The north side's lots face +z onto
 * the road, the south side's face -z. The lane's middle is z = curve(x).
 */

import {
  BUILDING_DESIGNS,
  type BuildingDesign,
  type CharacterId,
  type LeafyLaneDef,
  type VehicleKindId,
} from '@roomate/content';
import { assembleBuilding } from '../building/assemble.js';
import type { AssembledBuilding, BuildingPlacement } from '../building/types.js';
import { grow, roll } from '../landscape/rules.js';
import type { PlantRecord } from '../landscape/types.js';

/** -1 is the north side (negative z), 1 the south. */
export type LaneSide = -1 | 1;

export interface LaneHome {
  readonly placement: BuildingPlacement;
  readonly side: LaneSide;
  /** Assembled at the near tier: its doors, drives, planting slots and colliders. */
  readonly building: AssembledBuilding;
}

/** A drive or a path crossing the verge: the kerb drops and the grass gives way to paving. */
export interface LaneCrossing {
  readonly x: number;
  readonly width: number;
  readonly side: LaneSide;
  readonly kind: 'drive' | 'path';
}

export interface LanePoint {
  readonly x: number;
  readonly z: number;
}

export interface LaneFixture extends LanePoint {
  readonly side: LaneSide;
  /** Radians about Y; 0 looks down +z. */
  readonly facing: number;
}

export interface LaneCar extends LanePoint {
  readonly facing: number;
  readonly kindId: VehicleKindId;
  readonly colour: string;
}

export interface LaneWalker {
  readonly id: string;
  readonly model: CharacterId;
  readonly young: boolean;
  /** Metres a second. */
  readonly pace: number;
  /** A loop: along one pavement and back, or round the lane. */
  readonly path: readonly LanePoint[];
}

export interface LaneStander extends LaneFixture {
  readonly id: string;
  readonly model: CharacterId;
  readonly young: boolean;
}

export interface LeafyLane {
  readonly def: LeafyLaneDef;
  /** The road's extent along x, run-outs included. */
  readonly x0: number;
  readonly x1: number;
  readonly homes: readonly LaneHome[];
  readonly crossings: readonly LaneCrossing[];
  readonly trees: readonly PlantRecord[];
  readonly lamps: readonly LaneFixture[];
  readonly poles: readonly LanePoint[];
  readonly sign: LaneFixture;
  readonly letterboxes: readonly LaneFixture[];
  readonly cars: readonly LaneCar[];
  readonly walkers: readonly LaneWalker[];
  readonly standers: readonly LaneStander[];
}

/** The lane's middle at `x`. */
export function laneCentre(def: LeafyLaneDef, x: number): number {
  const { amplitude, wavelength, phase } = def.curve;
  return amplitude * Math.sin((2 * Math.PI * x) / wavelength + phase);
}

/** The lane's heading at `x`, radians about Y from +x. */
export function laneHeading(def: LeafyLaneDef, x: number): number {
  const { amplitude, wavelength, phase } = def.curve;
  const slope =
    ((amplitude * 2 * Math.PI) / wavelength) * Math.cos((2 * Math.PI * x) / wavelength + phase);
  return Math.atan(slope);
}

/** How far each edge of the section lies from the lane's middle, outwards. */
export function laneEdges(def: LeafyLaneDef): {
  readonly road: number;
  readonly kerb: number;
  readonly verge: number;
  readonly pavement: number;
} {
  const s = def.section;
  const road = s.carriageway / 2;
  const kerb = road + s.kerb;
  const verge = kerb + s.verge;
  return { road, kerb, verge, pavement: verge + s.pavement };
}

/** People who live here, and their friends: the cast's townsfolk. */
const LOCALS: readonly CharacterId[] = [
  'student',
  'musician',
  'banker',
  'techbro',
  'influencer',
  'caretaker',
  'nightowl',
  'gymbro',
];

/** How far a verge tree may move along to clear a drive, nearest first. */
const TREE_SLIDES: readonly number[] = [0, 1.4, -1.4, 2.8, -2.8, 4.2, -4.2];

/** Which way the cars parked at the kerb are drawn. */
const KERB_KINDS: readonly VehicleKindId[] = ['hatchback', 'sedan', 'family', 'suv', 'compact'];
const DRIVE_KINDS: readonly VehicleKindId[] = ['suv', 'family', 'sedan', 'hatchback', 'large-suv'];

function design(id: string): BuildingDesign {
  const found = BUILDING_DESIGNS[id];
  if (found === undefined) throw new Error(`No building design called ${id}.`);
  return found;
}

function pick<T>(list: readonly T[], key: string): T {
  const item = list[Math.floor(roll(key) * list.length)] ?? list[0];
  if (item === undefined) throw new Error('Picked from an empty list.');
  return item;
}

/** Lay out a whole lane. */
export function leafyLane(def: LeafyLaneDef): LeafyLane {
  const edges = laneEdges(def);
  const seed = def.seed;

  /* The homes, side by side along each side, centred on the lane's middle. */
  const homes: LaneHome[] = [];
  let x0 = 0;
  let x1 = 0;
  for (const [side, ids] of [
    [-1, def.north],
    [1, def.south],
  ] as const) {
    const designs = ids.map(design);
    const run = designs.reduce((sum, d) => sum + d.lot.width, 0) + def.lotGap * (ids.length - 1);
    let cursor = -run / 2;
    x0 = Math.min(x0, cursor);
    x1 = Math.max(x1, cursor + run);
    designs.forEach((d, index) => {
      const x = cursor + d.lot.width / 2;
      cursor += d.lot.width + def.lotGap;
      const z = laneCentre(def, x) + side * edges.pavement;
      const placement: BuildingPlacement = {
        id: `${def.id}-${side < 0 ? 'n' : 's'}${index + 1}`,
        design: d,
        x,
        z,
        facing: side < 0 ? 0 : 2,
      };
      homes.push({ placement, side, building: assembleBuilding(placement, 'near') });
    });
  }

  /* Every drive and path where it meets the pavement. */
  const crossings: LaneCrossing[] = homes.flatMap((home) =>
    home.building.access.map((access) => ({
      x: access.x,
      width: access.width,
      side: home.side,
      kind: access.kind,
    })),
  );
  const clear = (x: number, side: LaneSide, margin: number): boolean =>
    crossings.every((c) => c.side !== side || Math.abs(c.x - x) > c.width / 2 + margin);

  const vergeMid = (edges.kerb + edges.verge) / 2;
  const vergeAt = (x: number, side: LaneSide): LanePoint => ({
    x,
    z: laneCentre(def, x) + side * vergeMid,
  });

  /* Lamps first, alternating sides, then the trees fill between them. */
  const lamps: LaneFixture[] = [];
  const from = x0 - def.runOut * 0.6;
  const to = x1 + def.runOut * 0.6;
  let lampSide: LaneSide = -1;
  for (let x = from; x <= to; x += def.lamps.spacing / 2) {
    let at = x;
    /* Slide along until it is clear of the nearest drive. */
    for (let step = 0; step < 12 && !clear(at, lampSide, 0.8); step += 1) at += 0.7;
    const p = vergeAt(at, lampSide);
    lamps.push({ ...p, side: lampSide, facing: lampSide < 0 ? 0 : Math.PI });
    lampSide = lampSide < 0 ? 1 : -1;
  }

  /* Timber poles down the south verge, a little in from the kerb. */
  const poles: LanePoint[] = [];
  for (let x = from + 6; x <= to; x += def.poles.spacing) {
    let at = x;
    for (let step = 0; step < 12 && !clear(at, 1, 0.8); step += 1) at += 0.7;
    poles.push({ x: at, z: laneCentre(def, at) + edges.kerb + 0.55 });
  }

  /* Mature verge trees, clear of drives, paths, lamps and poles. */
  const trees: PlantRecord[] = [];
  for (const side of [-1, 1] as const) {
    let i = 0;
    for (let x = from; x <= to; x += def.trees.spacing) {
      const id = `${seed}-tree-${side < 0 ? 'n' : 's'}-${i}`;
      i += 1;
      const wanted = x + (roll(`${id}:slip`) * 2 - 1) * def.trees.jitter;
      /* A drive in the way moves the tree a little along the verge, as a planter would. */
      const at = TREE_SLIDES.map((slide) => wanted + slide).find(
        (candidate) =>
          clear(candidate, side, def.trees.clearOfAccess) &&
          !lamps.some((lamp) => lamp.side === side && Math.abs(lamp.x - candidate) < 3) &&
          !(side > 0 && poles.some((pole) => Math.abs(pole.x - candidate) < 2.5)) &&
          !trees.some(
            (tree) =>
              Math.abs(tree.x - candidate) < def.trees.spacing * 0.55 &&
              Math.sign(tree.z - laneCentre(def, tree.x)) === side,
          ),
      );
      if (at === undefined) continue;
      const species = pick(def.trees.species, `${id}:species`);
      const grown = grow(id, species, vergeAt(at, side));
      const [low, high] = def.trees.scale;
      const scale = low + (high - low) * roll(`${id}:age`);
      trees.push({ ...grown, height: grown.height * scale, spread: grown.spread * scale });
    }
  }

  /* The name sign at the near end, on the north verge, facing down the lane. */
  const signX = x0 + 2;
  const sign: LaneFixture = {
    ...vergeAt(signX, -1),
    z: laneCentre(def, signX) - (edges.kerb + 0.6),
    side: -1,
    facing: -Math.PI / 2,
  };

  /* A letterbox at every front path, on the garden side of the pavement. */
  const letterboxes: LaneFixture[] = crossings
    .filter((c) => c.kind === 'path')
    .map((c) => {
      const x = c.x + c.width / 2 + 0.45;
      return {
        x,
        z: laneCentre(def, x) + c.side * (edges.pavement - 0.25),
        side: c.side,
        facing: c.side < 0 ? 0 : Math.PI,
      };
    });

  /* Cars: on most drives, nose to the garage, and a few at the kerb. */
  const cars: LaneCar[] = [];
  for (const c of crossings) {
    if (c.kind !== 'drive') continue;
    const key = `${seed}-drive-${c.side}-${c.x.toFixed(1)}`;
    if (roll(key) > def.cars.onDrive) continue;
    const z = laneCentre(def, c.x) + c.side * (edges.pavement + 3.2);
    cars.push({
      x: c.x,
      z,
      facing: c.side < 0 ? Math.PI : 0,
      kindId: pick(DRIVE_KINDS, `${key}:kind`),
      colour: pick(def.carColours, `${key}:paint`),
    });
  }
  for (let k = 0; k < def.cars.atKerb; k += 1) {
    const key = `${seed}-kerb-${k}`;
    const side: LaneSide = k % 2 === 0 ? 1 : -1;
    let x = x0 + (x1 - x0) * (0.2 + 0.6 * roll(key));
    for (let step = 0; step < 20 && !clear(x, side, 3.2); step += 1) x += 1.1;
    const z = laneCentre(def, x) + side * (edges.road - 1.05);
    cars.push({
      x,
      z,
      facing: Math.PI / 2 - laneHeading(def, x) + (side < 0 ? 0 : Math.PI),
      kindId: pick(KERB_KINDS, `${key}:kind`),
      colour: pick(def.carColours, `${key}:paint`),
    });
  }

  /* People: walkers up and down each pavement, a few kids, and neighbours at their doors. */
  const pavementMid = (edges.verge + edges.pavement) / 2;
  const pavementLine = (side: LaneSide, a: number, b: number): LanePoint[] => {
    const points: LanePoint[] = [];
    const steps = Math.max(2, Math.round(Math.abs(b - a) / 6));
    for (let s = 0; s <= steps; s += 1) {
      const x = a + ((b - a) * s) / steps;
      points.push({ x, z: laneCentre(def, x) + side * pavementMid });
    }
    return points;
  };
  const walkers: LaneWalker[] = [];
  for (let k = 0; k < def.walkers; k += 1) {
    const key = `${seed}-walker-${k}`;
    const side: LaneSide = k % 2 === 0 ? -1 : 1;
    const young = k % 4 === 3;
    const a = x0 + (x1 - x0) * (0.05 + 0.4 * roll(`${key}:a`));
    const b = a + 25 + 45 * roll(`${key}:b`);
    const there = pavementLine(side, a, Math.min(b, x1));
    walkers.push({
      id: key,
      model: pick(LOCALS, `${key}:who`),
      young,
      pace: young ? 1.5 : 1.0 + 0.35 * roll(`${key}:pace`),
      path: [...there, ...[...there].reverse().slice(1, -1)],
    });
  }
  const standers: LaneStander[] = homes
    .filter((home, index) => index % 4 === 1 && home.building.doors.length > 0)
    .flatMap((home, index) => {
      const door = home.building.doors.find((d) => d.kind === 'door');
      if (door === undefined) return [];
      return [
        {
          id: `${home.placement.id}-neighbour`,
          model: pick(LOCALS, `${home.placement.id}:who`),
          young: index % 3 === 2,
          x: door.x,
          z: door.z,
          side: home.side,
          facing: door.rotationY + Math.PI,
        },
      ];
    });

  return {
    def,
    x0: x0 - def.runOut,
    x1: x1 + def.runOut,
    homes,
    crossings,
    trees,
    lamps,
    poles,
    sign,
    letterboxes,
    cars,
    walkers,
    standers,
  };
}
