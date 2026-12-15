/**
 * The one shared vertical-movement kit: lifts, stairs and escalators.
 *
 * The founder, 14 December late night: "make sure all malls etc etc have
 * lifts and stuffs n skyscrapers with stuffs" (docs/LANES.md, "Every
 * building works"). Every multi-storey place in the game, the mall, the
 * towers, the apartment blocks, the airport and the car parks, draws its
 * lifts, stairs and escalators from these tables, and rides them on the one
 * lift machine in `packages/sim/src/lift`. A second lift is a bug.
 *
 * Positions are building-local metres (the axes are in `kit.ts`). Levels
 * count storeys of the volume the item stands in, from 0 at its base.
 */

import type { FaceSide, FinishId } from './kit.js';

/** A lift car, its shaft and its doors. Sized to a 13-person passenger lift. */
export const LIFT = {
  /** Inside the car. */
  carWidth: 1.6,
  carDepth: 1.5,
  carHeight: 2.4,
  /** Clear opening of the landing and car doors: two leaves sliding apart. */
  doorWidth: 1.1,
  doorHeight: 2.1,
  /** Shaft walls, and the gap round the car inside them. */
  shaftWall: 0.2,
  shaftClear: 0.25,
  /** Car speed and how hard it gets there, m/s and m/s². */
  speed: 2.5,
  accel: 1.0,
  /** How long the doors take to open or shut, and stay open with nobody in them, s. */
  doorTime: 1.4,
  dwell: 3.2,
  /** The chime sounds this long before the car stops level, s. */
  chimeLead: 0.7,
  /** Hall call buttons, centre height, and their offset from the door jamb. */
  buttonHeight: 1.1,
  buttonOffset: 0.35,
  /** The floor display above the landing door, centre height above the floor. */
  displayHeight: 2.45,
} as const;

/** A dog-leg stair: two flights per storey and a half landing. */
export const STAIR = {
  riser: 0.175,
  going: 0.28,
  /** One flight's width. A dog-leg is two of these side by side. */
  width: 1.2,
  /** The half landing and the floor landing, deep. */
  landing: 1.3,
  /** Handrail height above the pitch line. */
  rail: 0.9,
  /** Walking speed up a flight, m/s along the slope. */
  climb: 0.9,
} as const;

/**
 * The one escalator standard, for the mall (Lane 20) and every other building:
 * 30 degrees, 1 m steps, a 0.5 m/s run. `packages/sim/src/mall/escalator.ts`
 * moves the steps; the kit draws the truss, balustrades and landings.
 */
export const ESCALATOR = {
  /** Degrees from level. 30 is the standard for a public building. */
  inclineDeg: 30,
  /** Tread width in metres: 1000 mm, the mall size. */
  stepWidth: 1.0,
  /** Tread depth, which is also the spacing of the steps along the path. */
  stepDepth: 0.4,
  /** Level steps at each landing before the comb plate. */
  flatSteps: 3,
  /** Metres a second, steps and handrail alike. */
  speed: 0.5,
  /** Glass balustrade either side of the steps, outside to outside. */
  overallWidth: 1.64,
  /** Height of the moving handrail above the step nose. */
  handrailHeight: 0.95,
  /** Depth of the clad truss under the steps. */
  trussDepth: 1.1,
  /** The flat floor at each end, comb plate to newel, in plan. */
  landing: 2.2,
} as const;

/** The escalator's incline in radians. */
export const ESCALATOR_PITCH = (ESCALATOR.inclineDeg * Math.PI) / 180;

/**
 * A bank of lifts side by side behind one landing wall.
 *
 * `x, z` is the middle of the landing wall's outer face; the doors look out
 * of the bank towards `faces`. `stops` lists the levels the bank serves;
 * omitted, it serves every storey of its volume.
 */
export interface LiftBankDef {
  readonly id: string;
  /** The volume whose storeys the bank serves. */
  readonly volume: string;
  readonly x: number;
  readonly z: number;
  readonly faces: FaceSide;
  readonly cars: number;
  /**
   * Volumes stacked under this one that the same shafts run down through,
   * lowest first: a tower's lifts start in its podium's lobby. Levels are
   * then counted from the lowest storey of the lowest volume.
   */
  readonly through?: readonly string[];
  readonly stops?: readonly number[];
  /** A glass shaft and car: the mall's atrium lift. */
  readonly glazed?: boolean;
  /** The landing wall's finish round the doors. */
  readonly finish: FinishId;
}

/**
 * A stair core: a dog-leg stair in a walled well, from the volume's base
 * to its top storey, with a door onto every floor landing.
 */
export interface StairDef {
  readonly id: string;
  readonly volume: string;
  /** The well's minimum corner, building-local. */
  readonly x: number;
  readonly z: number;
  /** Which side the floor landing and its door face. */
  readonly faces: FaceSide;
  /**
   * Volumes stacked under this one that the stair climbs up through, lowest
   * first: a house's stair starts on its ground floor volume and lands in the
   * upper box. Levels are then counted from the lowest storey of the lowest
   * volume, as a lift bank's are.
   */
  readonly through?: readonly string[];
  /** Up to this level; omitted, the top storey of the stack. */
  readonly to?: number;
  /** An open stair with glass balustrades, in an atrium or a lobby, not a walled well. */
  readonly open?: boolean;
}

/**
 * An escalator from one floor to the next. `x, z` is the foot of the
 * escalator's centreline; it rises towards `faces`. `pair` sets a second,
 * down escalator alongside it, the usual way in a mall or a terminal.
 */
export interface EscalatorRunDef {
  readonly id: string;
  readonly volume: string;
  readonly x: number;
  readonly z: number;
  readonly faces: FaceSide;
  /** The level it starts at: it rises one storey. */
  readonly from: number;
  readonly pair?: boolean;
}

/**
 * A lobby fit-out on a volume's ground storey: what a tower's front door
 * opens onto. The kit draws it behind clear glass (that storey is real
 * space, not a painted room), so the street sees a working lobby.
 */
/**
 * The sound zone a lobby or atrium is heard as (Cloud B's engine,
 * `docs/design/SOUND.md` §14b): its own bed, the lifts and escalators in it
 * as emitters. A scene names it with `useSoundZone` while the raccoon is inside.
 */
export type LobbySoundZone = 'mall-atrium' | 'tower-lobby' | 'hotel-lobby';

export interface LobbyDef {
  readonly volume: string;
  /** What the lobby sounds like inside. */
  readonly zone: LobbySoundZone;
  /** The storeys that are open space behind clear glass; omitted, the ground storey. */
  readonly levels?: readonly number[];
  /** The reception desk's middle, building-local, and the side it faces. */
  readonly desk: { readonly x: number; readonly z: number; readonly faces: FaceSide };
  /** Security gates across the lobby, between the door and the lifts. */
  readonly gates?: { readonly x: number; readonly z: number; readonly count: number };
  /** Seating groups: a sofa pair and a low table each. */
  readonly seats?: readonly { readonly x: number; readonly z: number }[];
  /** The directory totem by the door. */
  readonly totem?: { readonly x: number; readonly z: number };
  readonly floor: FinishId;
}

/** Everything that moves people between floors in one building. */
export interface VerticalDef {
  readonly lifts?: readonly LiftBankDef[];
  readonly stairs?: readonly StairDef[];
  readonly escalators?: readonly EscalatorRunDef[];
  readonly lobby?: LobbyDef;
}

/** Outside size of one car's shaft, along the landing wall and into it. */
export function shaftSize(): { readonly along: number; readonly into: number } {
  const wall = LIFT.shaftWall;
  return {
    along: LIFT.carWidth + LIFT.shaftClear * 2 + wall,
    into: LIFT.carDepth + LIFT.shaftClear * 2 + wall * 2,
  };
}

/** Plan size of a dog-leg stair core for a storey of this height, walls included. */
export function stairWell(storey: number): { readonly width: number; readonly length: number } {
  const risers = Math.ceil(storey / STAIR.riser / 2);
  return {
    width: STAIR.width * 2 + 0.2 + 0.4,
    length: risers * STAIR.going + STAIR.landing * 2 + 0.4,
  };
}

/** Plan length of an escalator rising `rise` metres, landings included. */
export function escalatorLength(rise: number): number {
  return rise / Math.tan(ESCALATOR_PITCH) + ESCALATOR.landing * 2;
}

/** The words a lift needs on its own displays and buttons, beyond floor names. */
export const LIFT_DISPLAY = {
  /** The ground floor's plate everywhere; the rest are numbers. */
  ground: 'G',
  /** Levels below ground. */
  basement: 'B',
  /** The roof, where a bank serves one. */
  roof: 'R',
} as const;

/** What a lift's plate reads for a level, from 0 at the ground. */
export function plateFor(level: number, top: number, roof = false): string {
  if (level === 0) return LIFT_DISPLAY.ground;
  if (level < 0) return `${LIFT_DISPLAY.basement}${-level}`;
  if (roof && level === top) return LIFT_DISPLAY.roof;
  return `${level}`;
}
