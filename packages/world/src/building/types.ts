/**
 * A building, assembled: the parts the client draws and the facts the game
 * needs from it (where it is solid, where its doors are, where a car parks,
 * where a shop's sign goes, where each floor is).
 *
 * Pure data, world metres. Y is up from the pavement.
 */

import type {
  BuildingDesign,
  KitFamily,
  KitTier,
  LobbySoundZone,
  StoreyUse,
} from '@roomate/content';
import type { Bounds } from '../district/types.js';

/** Quarter turns: which way the lot's street edge faces. 0 looks down +z. */
export type Quarter = 0 | 1 | 2 | 3;

/** Where a design stands. (x, z) is the middle of the lot's street edge. */
export interface BuildingPlacement {
  readonly id: string;
  readonly design: BuildingDesign;
  readonly x: number;
  readonly z: number;
  readonly facing: Quarter;
}

/** A box, centred, turned about Y and then tilted about its own X. */
export interface KitBoxPart {
  readonly family: KitFamily;
  readonly tint: string;
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly sx: number;
  readonly sy: number;
  readonly sz: number;
  readonly rotationY: number;
  readonly tiltX: number;
  /**
   * Only for the `far` family: the window grid the distant shader draws.
   * Bay width and storey height in metres, the share of a bay that is glass,
   * and the height of the box's bottom so floors line up.
   */
  readonly grid?: {
    readonly bay: number;
    readonly storey: number;
    readonly glass: number;
    readonly base: number;
  };
}

/** An upright cylinder: posts, masts, tanks, tree trunks. */
export interface KitCylinderPart {
  readonly family: KitFamily;
  readonly tint: string;
  readonly x: number;
  /** Centre height. */
  readonly y: number;
  readonly z: number;
  readonly radius: number;
  readonly height: number;
  /** Around the rim. 12 when left out; a tower shaft wants more. */
  readonly segments?: number;
  /** Close the underside too, for discs seen from below. */
  readonly under?: boolean;
}

/** A rounded mass: a tree's crown, the top of a hedge. */
export interface KitBlobPart {
  readonly family: KitFamily;
  readonly tint: string;
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly rx: number;
  readonly ry: number;
  readonly rz: number;
}

/**
 * What can be seen through a pane: a room, mapped behind the glass.
 *
 * The quad is a window into a box `width` by `height` by `depth` metres. Its
 * lower-left corner sits `u`, `v` metres into the room's front plane, so a
 * single window shows part of a back wall, and a storey of curtain wall
 * shows a row of rooms `width` apart.
 */
export interface RoomView {
  readonly u: number;
  readonly v: number;
  readonly width: number;
  readonly height: number;
  readonly depth: number;
  readonly use: StoreyUse;
  /** Different rooms behind different windows. */
  readonly seed: number;
}

/** A flat rectangle: glass, and the room behind it. Its normal faces out along `rotationY`. */
export interface KitQuadPart {
  readonly family: KitFamily;
  readonly tint: string;
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly width: number;
  readonly height: number;
  readonly rotationY: number;
  /** Tilt about the quad's own X: -PI/2 lays it flat, facing up. */
  readonly tiltX: number;
  readonly room?: RoomView;
}

/**
 * A triangular prism: a gable end. The triangle stands in the part's own XY
 * plane, its base `width` wide along X and its apex `height` above the base,
 * and runs `depth` along Z. `y` is the base; the part is turned by `rotationY`.
 */
export interface KitPrismPart {
  readonly family: KitFamily;
  readonly tint: string;
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly width: number;
  readonly height: number;
  readonly depth: number;
  readonly rotationY: number;
}

export interface KitParts {
  readonly boxes: readonly KitBoxPart[];
  readonly cylinders: readonly KitCylinderPart[];
  readonly blobs: readonly KitBlobPart[];
  readonly quads: readonly KitQuadPart[];
  /** Gable ends. Only pitched roofs have them, so most buildings leave it out. */
  readonly prisms?: readonly KitPrismPart[];
}

/** A door from the street. Stand at (x, z) facing `rotationY` and you face the door. */
export interface DoorAnchor {
  readonly id: string;
  readonly x: number;
  readonly z: number;
  readonly rotationY: number;
  readonly width: number;
  readonly height: number;
  /** The interior slot behind it, as the design names it. */
  readonly opens: string | null;
  readonly kind: 'door' | 'shop' | 'garage' | 'vehicle';
}

/** Where a car stands in a garage or a bay. Its nose points along `rotationY`. */
export interface ParkingSlot {
  readonly id: string;
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly rotationY: number;
  readonly width: number;
  readonly depth: number;
  readonly kind: 'garage' | 'bay';
}

/**
 * A shopfront slot (DECISIONS R-31): the seam between the building kit and
 * Lane 11. The kit draws a neutral shopfront (stone stallriser, black-framed
 * glazing, a glazed door, a blank dark fascia) and publishes this; Lane 11
 * puts its brand on the fascia, its window graphics on the glazing and its
 * interior behind the door, without editing the kit.
 *
 * All rectangles are centred, world metres, facing out along `rotationY`
 * (the shop's front looks that way).
 */
export interface ShopfrontSlot {
  readonly id: string;
  /** The interior slot named by the design, e.g. `shop-1`. */
  readonly opens: string | null;
  readonly rotationY: number;
  /** The fascia band above the glazing, standing 0.1 m off the wall: the sign goes here. */
  readonly fascia: SlotRect;
  /** The glazed shop window, door included, on the glass plane. */
  readonly glazing: SlotRect;
  /** The door leaf within the glazing. */
  readonly door: SlotRect;
  /**
   * Where an awning hangs: its fixing line along the top of the glazing,
   * on the wall face. It projects out along `rotationY` as far as the brand
   * likes, up to 1.5 m over the pavement.
   */
  readonly awning: SlotRect;
  /** The display windows either side of the door, for window graphics and window displays. */
  readonly windows: readonly SlotRect[];
  /** The whole bay, metres: the brand's width and the storey's height. */
  readonly bay: { readonly width: number; readonly height: number };
  /** How deep the ground floor runs behind the glass, for the interior. */
  readonly depth: number;
  /** Floor to ceiling inside, metres. */
  readonly ceiling: number;
}

export interface SlotRect {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly width: number;
  readonly height: number;
}

/**
 * A place for planting, published for Lane 28's landscape library: a bed, a
 * tree pit, a hedge line or a roof planter. The kit draws a stand-in in
 * each; the library replaces it with the real planting.
 */
export interface PlantingSlot {
  readonly id: string;
  readonly kind: 'bed' | 'tree' | 'hedge' | 'planter';
  /** World, axis-aligned. */
  readonly bounds: Bounds;
  /** The ground it stands on: 0 on the lot, the roof height on a terrace. */
  readonly y: number;
}

/**
 * Where a lot meets the road (Lane 21): a driveway's mouth or a path's,
 * at the street edge of the lot, facing out along `rotationY`.
 */
export interface LotAccess {
  readonly id: string;
  readonly kind: 'drive' | 'path';
  readonly x: number;
  readonly z: number;
  readonly width: number;
  readonly rotationY: number;
}

/** One storey of one volume, for an interior to be built inside. */
export interface FloorShell {
  readonly volume: string;
  readonly level: number;
  readonly use: StoreyUse;
  /** Floor height above the pavement. */
  readonly y: number;
  readonly height: number;
  /** Inside face of the walls, world. */
  readonly bounds: Bounds;
  /**
   * The lift shafts and stair wells this floor is built round, world: an
   * interior leaves these clear and puts its landing at their doors.
   */
  readonly cores: readonly Bounds[];
}

/** One end of an incline: world metres, with height. */
export interface InclineEnd {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

/**
 * One lift car's shaft, for the client to run a car in (Lane 10's shared
 * vertical kit; the car itself rides `liftStep` from @roomate/sim).
 * `x, z` is the middle of the car; the doors look along `rotationY`.
 */
export interface LiftShaft {
  readonly id: string;
  readonly bank: string;
  readonly x: number;
  readonly z: number;
  readonly rotationY: number;
  /** Floor height of each stop above the pavement, bottom first, and its plate. */
  readonly stops: readonly { readonly level: number; readonly y: number; readonly plate: string }[];
  readonly car: { readonly width: number; readonly depth: number; readonly height: number };
  readonly door: { readonly width: number; readonly height: number };
  /** Where the landing doors' outer face is, from the car's middle, metres along `rotationY`. */
  readonly landing: number;
  readonly glazed: boolean;
}

/** A walkable incline: a stair flight or an escalator, foot to head. */
export interface Incline {
  readonly id: string;
  readonly kind: 'stair' | 'escalator-up' | 'escalator-down';
  readonly from: InclineEnd;
  readonly to: InclineEnd;
  readonly width: number;
  /** Escalators only: step speed along the slope, m/s, in the direction of travel. */
  readonly speed: number;
}

/**
 * A lobby or atrium as the sound engine hears it (`docs/design/SOUND.md`
 * §14b): stand inside `bounds` between `y0` and `y1` and the scene names `zone`.
 */
export interface LobbyZone {
  readonly zone: LobbySoundZone;
  readonly bounds: Bounds;
  readonly y0: number;
  readonly y1: number;
}

export interface AssembledBuilding {
  readonly id: string;
  readonly designId: string;
  readonly tier: KitTier;
  readonly parts: KitParts;
  /** Axis-aligned, world: what a raccoon cannot walk through. */
  readonly colliders: readonly Bounds[];
  readonly doors: readonly DoorAnchor[];
  readonly parking: readonly ParkingSlot[];
  readonly shopfronts: readonly ShopfrontSlot[];
  readonly planting: readonly PlantingSlot[];
  readonly access: readonly LotAccess[];
  readonly floors: readonly FloorShell[];
  /** Every lift car's shaft, every stair flight and escalator: how people change floor. */
  readonly lifts: readonly LiftShaft[];
  readonly inclines: readonly Incline[];
  /** Lobbies and atriums, for the sound engine's zones. */
  readonly lobbies: readonly LobbyZone[];
  /** Roof of the highest volume, metres. */
  readonly height: number;
  /** The lot, world. */
  readonly lot: Bounds;
}
