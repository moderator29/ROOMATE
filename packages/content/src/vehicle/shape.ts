/**
 * The vehicle data shape: what every vehicle in the game must say about
 * itself, whoever built it.
 *
 * One contract for the base traffic set (lofted in house from
 * `VEHICLE_BODIES`) and for every vehicle Lane 19 designs (the maker
 * family, the hero, premium and emergency vehicles). The fleet draws from
 * it, the traffic sizes its gaps from it, and the driving lifecycle walks a
 * raccoon to a door, opens it, sits them in a seat and puts their paws on
 * the wheel from it. A vehicle that passes `checkVehicleShape` works in all
 * of those without anybody touching their code.
 *
 * Written up for the other lanes in `docs/design/VEHICLE-DATA-SHAPE.md`.
 * The version goes up only when a field changes meaning; adding an
 * optional field does not change it.
 *
 * Vehicle space, everywhere in this file: metres; the origin is on the road
 * under the middle of the body (half way along, half way across); +Z is the
 * nose, +X is the vehicle's own left, +Y is up. A facing of 0 points the
 * nose along world +Z, the same angle `MoverState.facing` carries.
 */

import { vehicleKind, type VehicleKind, type VehicleKindId } from '../transit/vehicles.js';
import {
  vehicleBody,
  type CarBody,
  type LampPatch,
  type Span,
  type TwoWheelBody,
} from './bodies.js';

export const VEHICLE_SHAPE_VERSION = 1;

export interface ShapePoint {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

/** Left is +X, right is -X; `centre` is on the centre line. */
export type ShapeSide = 'left' | 'right' | 'centre';

export interface VehicleDimensions {
  /** The body's box: nose to tail, flank to flank (mirrors excluded), road to roof. */
  readonly length: number;
  readonly width: number;
  readonly height: number;
  /** Front axle to rear axle. */
  readonly wheelbase: number;
  /** Tyre centre to tyre centre across each axle. 0 on a two-wheeler. */
  readonly trackFront: number;
  readonly trackRear: number;
  readonly wheelRadius: number;
  /** The underside between the wheels, above the road. */
  readonly groundClearance: number;
}

export interface ShapeWheel {
  /** 0 is the front axle. */
  readonly axle: number;
  readonly side: ShapeSide;
  /** The middle of the hub. Its height is the radius: the tyre is on the road. */
  readonly hub: ShapePoint;
  readonly radius: number;
  /** Tyre width. */
  readonly width: number;
  /** Turns with the steering. */
  readonly steers: boolean;
}

export type SeatRole = 'driver' | 'passenger' | 'rider' | 'pillion';

/** Which body pose a raccoon takes in the seat (Lane 3's animation set). */
export type SeatPose = 'drive' | 'sit' | 'ride' | 'pedal';

export interface ShapeSeat {
  /** `driver`, `front-passenger`, `rear-left`, `rear-right`, `rider`, `pillion`. */
  readonly id: string;
  readonly role: SeatRole;
  readonly pose: SeatPose;
  /** The hip point: where the raccoon's pelvis sits. */
  readonly hip: ShapePoint;
}

/**
 * How a door moves.
 *
 * - `hinge`: swings out on a vertical hinge at its front edge; `open` is
 *   radians.
 * - `slide`: slides back along the flank; `open` is metres.
 * - `fold`: a bus's folding leaf, folding back into its own opening; `open`
 *   is the share of its width it folds into, 0 to 1.
 */
export type DoorSwing = 'hinge' | 'slide' | 'fold';

export interface DoorLeaf {
  /** The bottom of the leaf's front edge: the hinge line's foot. */
  readonly hinge: ShapePoint;
  readonly width: number;
  readonly height: number;
  readonly swing: DoorSwing;
  readonly open: number;
}

/**
 * A way in: where a raccoon stands, what it opens, and which seats it
 * reaches. A bicycle or a motorbike has entries with no door.
 */
export interface EntryAnchor {
  /** `front-left`, `rear-right`, `load`, `passenger-1`, `mount`. */
  readonly id: string;
  readonly side: ShapeSide;
  /** On the road beside the vehicle, where the walk to the vehicle ends. */
  readonly stand: ShapePoint;
  readonly door: DoorLeaf | null;
  /** Seat ids, nearest first. Empty for a load door. */
  readonly seats: readonly string[];
}

/** `brake` sits where `tail` is on most cars: the same lens, brighter. */
export type LightRole = 'head' | 'tail' | 'brake' | 'indicator' | 'reverse' | 'sign';

export interface LightAnchor {
  readonly role: LightRole;
  readonly side: ShapeSide;
  /** The middle of the lens, on the body's surface. */
  readonly at: ShapePoint;
  /** Which way it shines. */
  readonly facing: 'front' | 'rear' | 'up';
  /** About how big the lens is across, for a glow or a flare. */
  readonly size: number;
}

export interface VehicleShape {
  readonly version: typeof VEHICLE_SHAPE_VERSION;
  readonly kindId: VehicleKindId;
  readonly dimensions: VehicleDimensions;
  readonly wheels: readonly ShapeWheel[];
  readonly seats: readonly ShapeSeat[];
  readonly entries: readonly EntryAnchor[];
  readonly lights: readonly LightAnchor[];
  /** The middle of the steering wheel or the handlebar, for the paws. */
  readonly steering: ShapePoint;
}

const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
const mid = (span: Span): number => (span[0] + span[1]) / 2;
const point = (x: number, y: number, z: number): ShapePoint => ({ x, y, z });

/** How far out from the flank a raccoon stands to open a door. */
const STAND_OUT_M = 0.6;

/**
 * Half the body's width at `u` (0 nose, 1 tail): the plan view, rounded in
 * at both ends. The lofted body and its anchors both read this, so a door
 * and a wheel sit on the flank the client draws.
 */
export function bodyHalfWidth(design: CarBody, width: number, u: number): number {
  let share = 1;
  if (u < design.plan.noseRound) {
    const t = 1 - u / design.plan.noseRound;
    share = lerp(design.plan.noseWidth, 1, Math.sqrt(Math.max(0, 1 - t * t)));
  } else if (u > 1 - design.plan.tailRound) {
    const t = 1 - (1 - u) / design.plan.tailRound;
    share = lerp(design.plan.tailWidth, 1, Math.sqrt(Math.max(0, 1 - t * t)));
  }
  return (width / 2) * share;
}

/** Where the axles are, as `u`. */
export function carAxles(kind: VehicleKind): readonly [number, number] {
  return [0.5 - kind.axleAlong, 0.5 + kind.axleAlong];
}

/**
 * Where a car's seats are, as the client's cabin builds them: the cushion
 * height and the front and rear rows' `u`.
 */
export function carCabinLayout(design: CarBody): {
  readonly seatBase: number;
  readonly frontRow: number;
  readonly rearRow: number;
  readonly dashRow: number;
  readonly beltMid: number;
} {
  const beltMid = (design.beltM[0] + design.beltM[1]) / 2;
  const to = Math.max(design.sideGlass[1], design.rearGlassEnd, design.roofBack);
  const frontRow = lerp(design.roofFront, design.roofBack, 0.18);
  return {
    seatBase: Math.max(design.sillM + 0.25, beltMid - 0.42),
    frontRow,
    rearRow: lerp(frontRow, to, 0.55),
    dashRow: lerp(design.cowl, design.roofFront, 0.35),
    beltMid,
  };
}

function lightOf(
  patch: LampPatch,
  side: ShapeSide,
  design: CarBody,
  kind: VehicleKind,
): LightAnchor {
  const depth = mid(patch.depth);
  const u = patch.from === 'nose' ? depth : 1 - depth;
  const across = Math.min(1, mid(patch.across));
  const x =
    side === 'centre'
      ? 0
      : (side === 'left' ? 1 : -1) * across * bodyHalfWidth(design, kind.width, u);
  return {
    role: patch.role,
    side,
    at: point(x, mid(patch.height), kind.length / 2 - u * kind.length),
    facing: patch.from === 'nose' ? 'front' : 'rear',
    size: Math.max(
      patch.height[1] - patch.height[0],
      (patch.across[1] - patch.across[0]) * kind.width * 0.5,
    ),
  };
}

function carShape(kind: VehicleKind, design: CarBody): VehicleShape {
  const L = kind.length;
  const zAt = (u: number): number => L / 2 - u * L;
  const half = (u: number): number => bodyHalfWidth(design, kind.width, u);

  const wheels: ShapeWheel[] = [];
  carAxles(kind).forEach((axle, i) => {
    const x = half(axle) + design.archFlareM * 0.6 - design.tyreM / 2 - 0.035;
    for (const side of ['left', 'right'] as const) {
      wheels.push({
        axle: i,
        side,
        hub: point(side === 'left' ? x : -x, kind.wheelRadius, zAt(axle)),
        radius: kind.wheelRadius,
        width: design.tyreM,
        steers: i === 0,
      });
    }
  });

  const cabin = carCabinLayout(design);
  const hipY = cabin.seatBase + 0.2;
  const seatX = kind.width * 0.22;
  const seats: ShapeSeat[] = [
    {
      id: 'driver',
      role: 'driver',
      pose: 'drive',
      hip: point(seatX, hipY, zAt(cabin.frontRow) - 0.02),
    },
  ];
  const bus = (design.extras.doors ?? []).length > 0;
  if (!bus) {
    seats.push({
      id: 'front-passenger',
      role: 'passenger',
      pose: 'sit',
      hip: point(-seatX, hipY, zAt(cabin.frontRow) - 0.02),
    });
  }
  if (design.access.rearSeats === 2) {
    for (const side of ['left', 'right'] as const) {
      seats.push({
        id: `rear-${side}`,
        role: 'passenger',
        pose: 'sit',
        hip: point((side === 'left' ? 1 : -1) * kind.width * 0.2, hipY, zAt(cabin.rearRow) - 0.02),
      });
    }
  }

  const doorHeight = Math.max(design.beltM[0], design.roofM - 0.08) - design.sillM;
  const entries: EntryAnchor[] = [];
  const entry = (
    id: string,
    side: 'left' | 'right',
    span: Span,
    swing: DoorSwing,
    seatIds: readonly string[],
  ): void => {
    const sign = side === 'left' ? 1 : -1;
    const width = (span[1] - span[0]) * L;
    const open = swing === 'hinge' ? 1.05 : swing === 'slide' ? width * 0.95 : 0.9;
    entries.push({
      id,
      side,
      stand: point(sign * (half(mid(span)) + STAND_OUT_M), 0, zAt(mid(span))),
      door: {
        hinge: point(sign * half(span[0]), design.sillM + 0.04, zAt(span[0])),
        width,
        height: swing === 'fold' ? design.roofM - 0.2 - design.sillM : doorHeight,
        swing,
        open,
      },
      seats: seatIds,
    });
  };
  design.access.sideDoors.forEach((span, row) => {
    if (row === 0) {
      entry('front-left', 'left', span, 'hinge', ['driver']);
      entry('front-right', 'right', span, 'hinge', ['front-passenger']);
    } else {
      entry('rear-left', 'left', span, 'hinge', design.access.rearSeats === 2 ? ['rear-left'] : []);
      entry(
        'rear-right',
        'right',
        span,
        'hinge',
        design.access.rearSeats === 2 ? ['rear-right'] : [],
      );
    }
  });
  if (design.access.slidingDoor !== undefined)
    entry('load', 'right', design.access.slidingDoor, 'slide', []);
  (design.extras.doors ?? []).forEach((span, i) => {
    entry(`passenger-${i + 1}`, 'right', span, 'fold', i === 0 ? ['driver'] : []);
  });

  const lights: LightAnchor[] = [];
  for (const patch of design.lamps) {
    /* A narrow patch on the centre line is one lamp; a bar across the
       whole tail is a lamp each side, as far as a glow is concerned. */
    const bar = patch.across[0] <= 0 && patch.across[1] > 0.6;
    const sides: ShapeSide[] = patch.across[0] <= 0 && !bar ? ['centre'] : ['left', 'right'];
    const lens: LampPatch = bar
      ? { ...patch, across: [patch.across[1] * 0.5, patch.across[1]] }
      : patch;
    for (const side of sides) {
      const light = lightOf(lens, side, design, kind);
      lights.push(light);
      if (light.role === 'tail') lights.push({ ...light, role: 'brake' });
    }
  }
  if (design.extras.roofSign === true) {
    /* The client's roof sign: on the roof, a little ahead of the middle. */
    const u = lerp(design.roofFront, design.roofBack, 0.45);
    lights.push({
      role: 'sign',
      side: 'centre',
      at: point(0, design.roofM + 0.1, zAt(u)),
      facing: 'up',
      size: 0.46,
    });
  }

  const front = wheels.find((w) => w.axle === 0 && w.side === 'left');
  const rear = wheels.find((w) => w.axle === 1 && w.side === 'left');
  return {
    version: VEHICLE_SHAPE_VERSION,
    kindId: kind.id,
    dimensions: {
      length: L,
      width: kind.width,
      height: design.roofM,
      wheelbase: 2 * kind.axleAlong * L,
      trackFront: 2 * (front?.hub.x ?? 0),
      trackRear: 2 * (rear?.hub.x ?? 0),
      wheelRadius: kind.wheelRadius,
      groundClearance: design.sillM,
    },
    wheels,
    seats,
    entries,
    lights,
    steering: point(seatX, cabin.beltMid + 0.12, zAt(cabin.dashRow) - 0.24),
  };
}

/** Where a two-wheeler's saddle, bars and lamps are, in vehicle space. */
interface TwoWheelLayout {
  /** Saddle top and bar height, and where along the vehicle each is. */
  readonly saddle: readonly [y: number, z: number];
  readonly bars: readonly [y: number, z: number];
  readonly lamps: readonly {
    readonly role: LightRole;
    readonly at: readonly [x: number, y: number, z: number];
    readonly size: number;
  }[];
  readonly pillion: boolean;
}

function twoWheelLayout(frame: TwoWheelBody['frame'], axle: number): TwoWheelLayout {
  if (frame === 'bicycle') {
    return {
      saddle: [1.0, -0.26],
      bars: [0.97, axle * 0.64],
      lamps: [
        { role: 'head', at: [0, 0.92, axle * 0.74], size: 0.056 },
        { role: 'tail', at: [0, 0.8, -0.36], size: 0.048 },
      ],
      pillion: false,
    };
  }
  if (frame === 'scooter') {
    return {
      saddle: [0.82, -axle * 0.55],
      bars: [1.04, axle * 0.74],
      lamps: [
        { role: 'head', at: [0, 1.04, axle * 0.94], size: 0.1 },
        { role: 'tail', at: [0, 0.66, -axle * 1.36], size: 0.09 },
        { role: 'indicator', at: [0.14, 0.98, axle * 0.86], size: 0.04 },
        { role: 'indicator', at: [-0.14, 0.98, axle * 0.86], size: 0.04 },
      ],
      pillion: true,
    };
  }
  return {
    saddle: [0.9, -0.24],
    bars: [1.1, axle * 0.62],
    lamps: [
      { role: 'head', at: [0, 0.99, axle * 0.92], size: 0.15 },
      { role: 'tail', at: [0, 0.93, -0.84], size: 0.09 },
      { role: 'indicator', at: [0.16, 0.95, axle * 0.84], size: 0.044 },
      { role: 'indicator', at: [-0.16, 0.95, axle * 0.84], size: 0.044 },
      { role: 'indicator', at: [0.12, 0.9, -0.8], size: 0.04 },
      { role: 'indicator', at: [-0.12, 0.9, -0.8], size: 0.04 },
    ],
    pillion: true,
  };
}

/**
 * A two-wheeler's anchors, in the same places the client builds its saddle,
 * bars and lamps (`apps/client/src/world/vehicle/geometry/twoWheeler.ts`
 * reads its lamps from here).
 */
function twoWheelShape(kind: VehicleKind, design: TwoWheelBody): VehicleShape {
  const axle = design.axleM;
  const layout = twoWheelLayout(design.frame, axle);
  const r = kind.wheelRadius;
  const wheels: ShapeWheel[] = [
    {
      axle: 0,
      side: 'centre',
      hub: point(0, r, axle),
      radius: r,
      width: design.tyreM,
      steers: true,
    },
    {
      axle: 1,
      side: 'centre',
      hub: point(0, r, -axle),
      radius: r,
      width: design.tyreM,
      steers: false,
    },
  ];
  const saddleZ = layout.saddle[1];
  const seats: ShapeSeat[] = [
    {
      id: 'rider',
      role: 'rider',
      pose: design.frame === 'bicycle' ? 'pedal' : 'ride',
      hip: point(0, layout.saddle[0] + 0.04, saddleZ),
    },
  ];
  if (layout.pillion) {
    seats.push({
      id: 'pillion',
      role: 'pillion',
      pose: 'ride',
      hip: point(0, layout.saddle[0] + 0.06, saddleZ - 0.3),
    });
  }
  const lights: LightAnchor[] = [];
  for (const lamp of layout.lamps) {
    const [x, y, z] = lamp.at;
    const light: LightAnchor = {
      role: lamp.role,
      side: x > 0 ? 'left' : x < 0 ? 'right' : 'centre',
      at: point(x, y, z),
      facing: z > 0 ? 'front' : 'rear',
      size: lamp.size,
    };
    lights.push(light);
    if (lamp.role === 'tail') lights.push({ ...light, role: 'brake' });
  }
  return {
    version: VEHICLE_SHAPE_VERSION,
    kindId: kind.id,
    dimensions: {
      length: kind.length,
      width: kind.width,
      /* The catalogue's box is the frame; the rider's saddle and the bars
         stand above it on a bicycle. */
      height: Math.max(kind.height, layout.saddle[0] + 0.08, layout.bars[0] + 0.08),
      wheelbase: 2 * axle,
      trackFront: 0,
      trackRear: 0,
      wheelRadius: r,
      groundClearance: Math.min(0.3, r * 0.75),
    },
    wheels,
    seats,
    entries: [
      {
        id: 'mount',
        side: 'left',
        stand: point(kind.width / 2 + 0.35, 0, saddleZ),
        door: null,
        seats: seats.map((seat) => seat.id),
      },
    ],
    lights,
    steering: point(0, layout.bars[0], layout.bars[1]),
  };
}

const shapes = new Map<VehicleKindId, VehicleShape>();

/** Every anchor of a kind in the base set, worked out once from its design. */
export function vehicleShape(id: VehicleKindId): VehicleShape {
  const cached = shapes.get(id);
  if (cached !== undefined) return cached;
  const kind = vehicleKind(id);
  const design = vehicleBody(id);
  const shape = design.frame === 'car' ? carShape(kind, design) : twoWheelShape(kind, design);
  shapes.set(id, shape);
  return shape;
}

/**
 * Everything wrong with a shape, as plain sentences; empty when it is fit
 * to drive. Lane 19 runs this on every vehicle it adds; the base set is held
 * to it by `shape.test.ts`.
 */
export function checkVehicleShape(shape: VehicleShape): string[] {
  const problems: string[] = [];
  const d = shape.dimensions;
  const say = (text: string): void => {
    problems.push(`${shape.kindId}: ${text}`);
  };
  /* Read as a plain number: a shape from a file may carry any version. */
  const version: number = shape.version;
  if (version !== VEHICLE_SHAPE_VERSION) {
    say(`version ${String(version)} is not ${String(VEHICLE_SHAPE_VERSION)}`);
  }
  for (const [name, value] of Object.entries(d)) {
    if (!Number.isFinite(value) || value < 0) say(`dimension ${name} is ${value}`);
  }
  if (d.wheelbase <= 0 || d.wheelbase >= d.length) say('the wheelbase must sit inside the length');
  const inside = (p: ShapePoint, margin: number): boolean =>
    Math.abs(p.x) <= d.width / 2 + margin &&
    p.y >= -1e-9 &&
    p.y <= d.height + margin &&
    Math.abs(p.z) <= d.length / 2 + margin;

  if (shape.wheels.length < 2) say('fewer than two wheels');
  if (!shape.wheels.some((w) => w.steers)) say('no wheel steers');
  for (const w of shape.wheels) {
    if (Math.abs(w.hub.y - w.radius) > 0.01) say(`wheel ${w.axle}/${w.side} is not on the road`);
    if (Math.abs(w.hub.x) + w.width / 2 > d.width / 2 + 0.08)
      say(`wheel ${w.axle}/${w.side} sticks out of the body`);
    if (Math.abs(w.hub.z) + w.radius > d.length / 2)
      say(`wheel ${w.axle}/${w.side} is past the end of the body`);
    if (w.side === 'left' && w.hub.x <= 0) say(`left wheel ${w.axle} is on the right`);
    if (w.side === 'right' && w.hub.x >= 0) say(`right wheel ${w.axle} is on the left`);
  }

  const drivers = shape.seats.filter((s) => s.role === 'driver' || s.role === 'rider');
  if (drivers.length !== 1) say(`${drivers.length} driving seats, not one`);
  const ids = new Set(shape.seats.map((s) => s.id));
  if (ids.size !== shape.seats.length) say('two seats share an id');
  for (const seat of shape.seats) {
    if (!inside(seat.hip, 0)) say(`seat ${seat.id} is outside the body`);
  }

  const reached = new Set<string>();
  for (const entry of shape.entries) {
    if (Math.abs(entry.stand.y) > 1e-9) say(`entry ${entry.id} does not stand on the road`);
    if (Math.abs(entry.stand.x) <= d.width / 2 && Math.abs(entry.stand.z) <= d.length / 2) {
      say(`entry ${entry.id} stands inside the body`);
    }
    for (const id of entry.seats) {
      if (!ids.has(id)) say(`entry ${entry.id} leads to a seat that is not there: ${id}`);
      reached.add(id);
    }
    const door = entry.door;
    if (door !== null) {
      if (door.width <= 0 || door.height <= 0 || door.open <= 0)
        say(`door ${entry.id} cannot open`);
      if (!inside(door.hinge, 0.05)) say(`door ${entry.id} hangs off the body`);
    }
  }
  for (const id of ids) if (!reached.has(id)) say(`no way in to seat ${id}`);

  const roles = new Set(shape.lights.map((l) => l.role));
  for (const needed of ['head', 'tail', 'brake'] as const)
    if (!roles.has(needed)) say(`no ${needed} light`);
  for (const light of shape.lights) {
    if (!inside(light.at, 0.15)) say(`${light.role} light is off the body`);
    if (light.role === 'head' && light.at.z <= 0) say('a headlamp faces the wrong end');
    if ((light.role === 'tail' || light.role === 'brake') && light.at.z >= 0)
      say(`a ${light.role} lamp is at the front`);
    if (light.side === 'left' && light.at.x <= 0) say(`a left ${light.role} light is on the right`);
    if (light.side === 'right' && light.at.x >= 0)
      say(`a right ${light.role} light is on the left`);
  }
  if (!inside(shape.steering, 0.1)) say('the steering is outside the body');
  return problems;
}
