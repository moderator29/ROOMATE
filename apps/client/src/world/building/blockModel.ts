/**
 * Number 14, cut open: the parts the block view is built from.
 *
 * Pure. It is handed the building's own data, the hour, and where the player
 * is standing, and it gives back boxes. Nothing here invents a floor, a home
 * or a stick of furniture: the landings are the landing interiors, Flat 3B
 * is Flat 3B's own objects massed one box apiece — the things the player
 * bought and put down included — and a floor the lift does not stop at is
 * drawn as the empty shell it is, with the one thing in it that its own shut
 * line already says is there. `docs/FEEL.md` §10.
 *
 * Matching `docs/refs/city/04-dollshouse-block-many-floors.png`: a stack of
 * slabs seen three-quarters on, every floor open to the front, the stair and
 * the lift running the full height at one end, and each home furnished
 * differently. Colours are the flat's own, from apartment references 03–06.
 */

import {
  BLOCK_VIEW,
  FLOOR,
  NUMBER_14_BLOCK,
  PALETTE,
  PROPS,
  interiorAt,
  isHomeAt,
  massColour,
  worthMassing,
  type BlockLevelDef,
  type BlockUnitDef,
  type InteriorDef,
  type InteriorObjectDef,
} from '@roomate/content';
import { box, decal, type Part } from '../../scene/props/shapes.tsx';

/** A home in the cutaway, and where it ended up, so a tap can find it. */
export interface UnitBox {
  readonly place: string;
  readonly plate: string;
  readonly unit: BlockUnitDef;
  /** Centre of the room in model metres. */
  readonly x: number;
  readonly y: number;
  readonly width: number;
  /** True when somebody is in. Null for your own flat, which is not a guess. */
  readonly home: boolean | null;
}

export interface LevelBox {
  readonly level: BlockLevelDef;
  /** The floor slab's top, in model metres. */
  readonly y: number;
  readonly units: readonly UnitBox[];
}

export interface BlockInput {
  /** The hour of the game's day, 0 to 24: who is in. */
  readonly hour: number;
  /** Where the player is standing, as a place id. */
  readonly here: string;
  /** What the player bought and put down in the flat. */
  readonly extras?: readonly InteriorObjectDef[];
}

export interface BlockModel {
  readonly parts: readonly Part[];
  readonly levels: readonly LevelBox[];
  /** The whole building's height in model metres, for framing the camera. */
  readonly height: number;
}

const { storey, slab, width: W, depth: D, core: CORE, wall: WALL } = BLOCK_VIEW;

/** Where the landing strip runs, in z: the front of every floor. */
const LANDING_FRONT = D / 2;
const LANDING_BACK = D / 2 - 1.1;
/** The homes fill the rest of the depth, behind the landing. */
const ROOM_BACK = -D / 2;

/** The x the homes start at: everything east of the stair and lift core. */
const HOMES_FROM = -W / 2 + CORE;

/** One floor's own y, slab top. */
const yOf = (level: number): number => level * storey;

/** The slab, the back wall and the two ends of one floor. */
function shell(y: number): Part[] {
  return [
    box(PALETTE.floorPale, [0, y - slab / 2, 0], [W, slab, D]),
    // A dark line along the slab's front edge is what reads as a cut.
    box(PROPS.charcoal, [0, y - slab / 2, D / 2 + 0.01], [W, slab * 0.34, 0.03]),
    box(PALETTE.wallUpper, [0, y + WALL / 2, ROOM_BACK - 0.06], [W, WALL, 0.12]),
    box(PALETTE.trimWhite, [-W / 2 - 0.06, y + WALL / 2, 0], [0.12, WALL, D]),
    box(PALETTE.trimWhite, [W / 2 + 0.06, y + WALL / 2, 0], [0.12, WALL, D]),
    // The landing's own floor, so the walkway reads apart from the homes.
    decal(PROPS.tilePale, [0, y + 0.004, (LANDING_FRONT + LANDING_BACK) / 2], [W, 1.1], {
      surface: 'floor',
    }),
  ];
}

/**
 * The stair and the lift, which run the whole height of the building rather
 * than being drawn floor by floor: that is what they are.
 */
function coreParts(carLevel: number, topLevel: number): Part[] {
  const height = yOf(topLevel) + WALL;
  const shaftX = -W / 2 + CORE - 0.75;
  const parts: Part[] = [
    // The shaft, open to the front, with the car in it at the player's floor.
    box(PROPS.applianceShade, [shaftX, height / 2, ROOM_BACK + 0.7], [1.5, height, 1.3]),
    box(PROPS.steel, [shaftX, yOf(carLevel) + 0.85, ROOM_BACK + 1.36], [1.25, 1.55, 0.08]),
    box(PROPS.gold, [shaftX, yOf(carLevel) + 1.6, ROOM_BACK + 1.4], [0.2, 0.14, 0.05], {
      surface: 'glow',
    }),
  ];
  // The flights, one zig and one zag per storey, in the rest of the core.
  const stairX = -W / 2 + 0.85;
  for (let level = 0; level < topLevel; level += 1) {
    const base = yOf(level);
    for (let tread = 0; tread < 8; tread += 1) {
      const rise = storey / 8;
      parts.push(
        box(
          PROPS.applianceShade,
          [stairX, base + rise * (tread + 0.5), LANDING_BACK - 0.3 - tread * 0.26],
          [1.5, rise, 0.26],
        ),
      );
    }
  }
  return parts;
}

/** The partition between two homes, and the door onto the landing. */
function unitShell(x: number, y: number, unitWidth: number, home: boolean | null): Part[] {
  const doorLit = home === true;
  const roomDepth = LANDING_BACK - ROOM_BACK;
  return [
    // The room's own floor and its green wainscot, so a home inside the
    // cutaway reads as one of our rooms and not as a shelf.
    decal(
      PALETTE.floorWood,
      [x, y + 0.005, (ROOM_BACK + LANDING_BACK) / 2],
      [unitWidth - 0.1, roomDepth],
      { surface: 'floor' },
    ),
    box(PALETTE.wallGreen, [x, y + 0.5, ROOM_BACK + 0.07], [unitWidth - 0.1, 1, 0.05]),
    box(
      PROPS.applianceShade,
      [x - unitWidth / 2, y + WALL / 2, (ROOM_BACK + LANDING_BACK) / 2],
      [0.1, WALL, LANDING_BACK - ROOM_BACK],
    ),
    // The front door, on the landing wall, where a door on a landing is.
    box(PALETTE.woodWarm, [x, y + 0.8, LANDING_BACK + 0.05], [0.95, 1.6, 0.1]),
    box(PROPS.gold, [x + 0.34, y + 0.78, LANDING_BACK + 0.12], [0.1, 0.1, 0.05]),
    // The window at the back, lit when somebody is in. That light, and the
    // warmth it throws on the floor, is the one thing the view says about a
    // home it cannot see inside.
    box(doorLit ? PROPS.glowWarm : PROPS.glass, [x, y + 1.15, ROOM_BACK + 0.04], [1.1, 0.9, 0.06], {
      surface: doorLit ? 'glow' : 'solid',
    }),
    ...(doorLit
      ? [
          decal(
            PROPS.glowWarm,
            [x, y + 0.02, (ROOM_BACK + LANDING_BACK) / 2],
            [unitWidth - 0.3, roomDepth - 0.3],
            { surface: 'pool', opacity: 0.55 },
          ),
        ]
      : []),
  ];
}

/**
 * Flat 3B's real contents, massed one box apiece and scaled into its room.
 *
 * Uniform scale, so the plan is a miniature of the flat and not a squashed
 * drawing of one: the kitchen stays at the kitchen end and the sofa stays in
 * front of the television.
 */
function massedFlat(
  flat: InteriorDef,
  objects: readonly InteriorObjectDef[],
  x: number,
  y: number,
  unitWidth: number,
): Part[] {
  const depth = LANDING_BACK - ROOM_BACK;
  const scale = Math.min((unitWidth - 0.2) / flat.width, (depth - 0.2) / flat.depth);
  const parts: Part[] = [];
  for (const object of objects) {
    if (!worthMassing(object.kind)) continue;
    const w = Math.max(BLOCK_VIEW.minProp, object.width * scale * BLOCK_VIEW.massing);
    const d = Math.max(BLOCK_VIEW.minProp, object.depth * scale * BLOCK_VIEW.massing);
    const h = Math.max(BLOCK_VIEW.minProp, object.height * scale * 2.4);
    const turned = Math.abs(object.rotation % 180) > 45;
    parts.push(
      box(
        massColour(object.kind),
        [
          x + (object.x - flat.width / 2) * scale,
          y + (object.elevation ?? 0) * scale * 2.4 + h / 2,
          ROOM_BACK + 0.1 + (object.z / flat.depth) * (depth - 0.2),
        ],
        turned ? [d, h, w] : [w, h, d],
      ),
    );
  }
  return parts;
}

/** The landing's own things, massed the same way, along the walkway. */
function massedLanding(landing: InteriorDef, y: number): Part[] {
  const scale = W / landing.width;
  const parts: Part[] = [];
  for (const object of landing.objects) {
    if (!worthMassing(object.kind)) continue;
    if (object.kind === 'stair' || object.kind === 'lift') continue;
    const w = Math.max(BLOCK_VIEW.minProp, object.width * scale);
    const d = Math.max(BLOCK_VIEW.minProp, object.depth * scale);
    const h = Math.max(BLOCK_VIEW.minProp, object.height * scale * 1.6);
    parts.push(
      box(
        massColour(object.kind),
        [
          -W / 2 + object.x * scale,
          y + h / 2,
          LANDING_BACK + 0.2 + (object.z / landing.depth) * 0.9,
        ],
        [w, h, d],
      ),
    );
  }
  return parts;
}

/**
 * What stands on a floor the lift does not stop at.
 *
 * Each of the three has a reason already written on the lift's plate, and
 * each reason is a thing you could see: tape across a door, a floor pulled
 * up to dry, a padlock. Nothing is invented here that the building does not
 * already say about itself.
 */
function shutFloor(level: number, y: number): Part[] {
  const x = HOMES_FROM + 2;
  if (level === 1) {
    // Taped over, and the tape is older than the lift.
    return [
      box(PROPS.gold, [x, y + 1, LANDING_BACK - 0.02], [2.2, 0.1, 0.04], { turn: [0, 0, 0.14] }),
      box(PROPS.gold, [x, y + 1, LANDING_BACK - 0.02], [2.2, 0.1, 0.04], { turn: [0, 0, -0.14] }),
    ];
  }
  if (level === 2) {
    // Still drying out: the floor is up and the carpet went in a skip.
    return [
      decal(PROPS.water, [x + 1, y + 0.006, 0], [4, 2.4], { surface: 'soft', opacity: 0.5 }),
      box(PROPS.cork, [x + 2.6, y + 0.3, -0.4], [1.6, 0.6, 0.5], { turn: [0, 0, 0.2] }),
    ];
  }
  // The landlord keeps this one locked, and keeps the key.
  return [
    box(PALETTE.woodWarm, [x, y + 0.95, LANDING_BACK], [0.78, 1.9, 0.1]),
    box(PROPS.steel, [x + 0.3, y + 1, LANDING_BACK - 0.08], [0.16, 0.22, 0.1]),
  ];
}

/** The mark over the floor the player is actually standing on. */
function youAreHere(y: number): Part[] {
  return [
    box(PROPS.gold, [W / 2 + 0.5, y + 0.5, D / 2 - 0.4], [0.34, 0.34, 0.34], {
      turn: [0, Math.PI / 4, Math.PI / 4],
      surface: 'glow',
    }),
  ];
}

/** Everything the block view draws, and where it put each home. */
export function blockModel({ hour, here, extras = [] }: BlockInput): BlockModel {
  const parts: Part[] = [];
  const levels: LevelBox[] = [];
  const topLevel = Math.max(...NUMBER_14_BLOCK.map((level) => level.level));

  const carLevel =
    NUMBER_14_BLOCK.find(
      (level) => level.landing === here || level.units.some((unit) => unit.place === here),
    )?.level ?? 0;

  parts.push(...coreParts(carLevel, topLevel));

  for (const level of NUMBER_14_BLOCK) {
    const y = yOf(level.level);
    parts.push(...shell(y));

    if (level.landing === null) {
      parts.push(...shutFloor(level.level, y));
      levels.push({ level, y, units: [] });
      continue;
    }

    const landing = interiorAt(level.landing);
    if (landing !== null) parts.push(...massedLanding(landing, y));

    const room = (W / 2 - HOMES_FROM) / Math.max(1, level.units.length);
    const units: UnitBox[] = level.units.map((unit, index) => {
      const x = HOMES_FROM + room * (index + 0.5);
      const home = unit.yours ? null : unit.neighbour !== null && isHomeAt(unit.neighbour, hour);
      return { place: unit.place, plate: unit.plate, unit, x, y, width: room, home };
    });

    for (const unitBox of units) {
      parts.push(...unitShell(unitBox.x, y, unitBox.width, unitBox.home));
      if (!unitBox.unit.yours) continue;
      const home = interiorAt(unitBox.place);
      if (home === null) continue;
      parts.push(...massedFlat(home, [...home.objects, ...extras], unitBox.x, y, unitBox.width));
    }
    levels.push({ level, y, units });
  }

  // The roof and the pavement it stands on: without them the stack read as
  // shelving. Reference 04 caps the block and stands it on a base.
  const top = yOf(topLevel) + WALL;
  parts.push(
    box(PALETTE.floorPale, [0, top + 0.12, 0], [W + 0.5, 0.24, D + 0.5]),
    box(PALETTE.trimWhite, [0, top + 0.42, -D / 2 - 0.1], [W + 0.5, 0.36, 0.2]),
    box(PROPS.applianceShade, [W / 2 - 1.6, top + 0.62, -D / 2 + 0.9], [0.9, 0.76, 0.9]),
    box(FLOOR.slabSide, [0, -0.28, 0], [W + 1.1, 0.4, D + 0.9]),
  );

  parts.push(...youAreHere(yOf(carLevel)));

  return { parts, levels, height: yOf(topLevel) + WALL };
}
