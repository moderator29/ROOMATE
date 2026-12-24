/**
 * Fern Close on foot: the stretch of the close a player walks, from the
 * south pavement across the road to the front doors of Number 4 (the duplex)
 * and Glasshouse (the bungalow).
 *
 * What is drawn there is the Leafy Modern lane itself
 * (`world/homes/LeafyLaneView.tsx`, the generator in `packages/world`). This
 * file is only what a body needs: the ground it may stand on, what stops it,
 * and the two front doors. It is written in the form every place's
 * collision is written in (walls and solid objects of an `InteriorDef`,
 * `docs/team/bodies-contract.md`), so the same wall test that keeps a raccoon
 * out of a bedroom wall keeps it out of a hedge.
 *
 * The numbers are the generator's, spelled out, because content cannot ask
 * `packages/world` for them; `packages/world/src/homes/fernCloseGround.test.ts`
 * fails if a house, a hedge or a door moves and this does not follow.
 *
 * Frame: the lane's own metres, shifted so the plan starts at zero
 * (`FERN_CLOSE_ORIGIN`). North (z = 0) is the homes' front walls; south
 * (z = depth) is the back of the far pavement.
 */

import type { InteriorDef, InteriorObjectDef, WallDef } from '../apartment/types.js';

/** Where the plan's corner lies in the lane's metres: add this to go from plan to lane. */
export const FERN_CLOSE_ORIGIN = { x: -46, z: -17 } as const;
const WIDTH = 60;
const DEPTH = 25;

/** Lane metres to plan metres. */
const px = (x: number): number => x - FERN_CLOSE_ORIGIN.x;
const pz = (z: number): number => z - FERN_CLOSE_ORIGIN.z;

/**
 * The fronts of the lots, west to east, in lane metres: where each lot meets
 * the pavement, the gaps a path or a drive leaves in its hedge, and the
 * house's front wall where the plan reaches it.
 */
export const FERN_CLOSE_LOTS = {
  number4: {
    lot: [-42.8, -26.8] as const,
    front: -10.22,
    /** The house: 12 m wide, its front wall, and the two front doors side by side. */
    house: { x: [-40.8, -28.8] as const, front: -16.22 },
    hedges: [
      [-39.2, -36.2],
      [-33.2, -27],
    ] as const,
    door: { x: -35.1, z: -15.42 },
  },
  /** The house between the two: the Landlord's. */
  number9: {
    lot: [-25.6, -10.6] as const,
    front: -9.01,
    /** The house itself, beside its garage; the front door is at its west end. */
    house: { x: [-18.9, -11.6] as const, front: -15.01 },
    garage: { x: [-25.1, -18.9] as const, front: -15.21 },
    hedges: [[-17.3, -10.7]] as const,
    door: { x: -17.85, z: -14.21 },
  },
  glasshouse: {
    lot: [-9.4, 10.6] as const,
    front: -7.43,
    /** The house: 14 m wide, its front wall, and the honey front door under its canopy. */
    house: { x: [-6.4, 7.6] as const, front: -13.43 },
    hedges: [
      [-9, -1],
      [0.9, 5.8],
    ] as const,
    door: { x: -0.35, z: -12.63 },
  },
  east: { lot: [11.8, 14] as const, front: -6 },
} as const;

/** A hedge is this deep, and stands this far inside the lot's front line. */
const HEDGE = { depth: 0.8, inset: 0.7 } as const;

const wall = (
  id: string,
  from: readonly [number, number],
  to: readonly [number, number],
  thickness = 0.3,
): WallDef => ({
  id,
  from: [px(from[0]), pz(from[1])],
  to: [px(to[0]), pz(to[1])],
  kind: 'low',
  thickness,
});

const { number4, number9, glasshouse, east } = FERN_CLOSE_LOTS;

const WALLS: readonly WallDef[] = [
  /* The edges of the stretch: the close runs on both ways, and is not walked yet. */
  { id: 'edge-north', from: [0, 0], to: [WIDTH, 0], kind: 'low', thickness: 0.3 },
  { id: 'edge-south', from: [0, DEPTH], to: [WIDTH, DEPTH], kind: 'low', thickness: 0.3 },
  { id: 'edge-west', from: [0, 0], to: [0, DEPTH], kind: 'low', thickness: 0.3 },
  {
    id: 'edge-east',
    from: [WIDTH, 0],
    to: [WIDTH, DEPTH],
    kind: 'low',
    thickness: 0.3,
    openings: [{ at: pz(1.69), width: 4.4 }],
  },
  /* Number 4: its front wall either side of its door, the upper flat's shut one in it, and the hedges along the pavement. */
  wall(
    'number4-front-west',
    [number4.house.x[0], number4.house.front],
    [number4.door.x - 0.7, number4.house.front],
  ),
  wall(
    'number4-front-east',
    [number4.door.x + 0.7, number4.house.front],
    [number4.house.x[1], number4.house.front],
  ),
  wall('number4-side-west', [number4.house.x[0], -17], [number4.house.x[0], number4.house.front]),
  wall('number4-side-east', [number4.house.x[1], -17], [number4.house.x[1], number4.house.front]),
  ...number4.hedges.map(([from, to], i) =>
    wall(
      `number4-hedge-${String(i)}`,
      [from, number4.front - HEDGE.inset],
      [to, number4.front - HEDGE.inset],
      HEDGE.depth,
    ),
  ),
  /* Number 9: its garage, its front wall either side of the door, its hedge. The drive and the car on it are his. */
  wall(
    'number9-garage',
    [number9.garage.x[0], number9.garage.front],
    [number9.garage.x[1], number9.garage.front],
  ),
  wall(
    'number9-front-west',
    [number9.house.x[0], number9.house.front],
    [number9.door.x - 0.7, number9.house.front],
  ),
  wall(
    'number9-front-east',
    [number9.door.x + 0.7, number9.house.front],
    [number9.house.x[1], number9.house.front],
  ),
  ...number9.hedges.map(([from, to], i) =>
    wall(
      `number9-hedge-${String(i)}`,
      [from, number9.front - HEDGE.inset],
      [to, number9.front - HEDGE.inset],
      HEDGE.depth,
    ),
  ),
  wall('number9-drive-mouth', [number9.lot[0], number9.front], [-19.3, number9.front]),
  wall('number9-drive', [-19.3, number9.garage.front], [-19.3, number9.front]),
  wall('number9-west', [number9.lot[0], -17], [number9.lot[0], number9.front]),
  wall('number9-east', [number9.lot[1], -17], [number9.lot[1], number9.front]),
  /* Glasshouse: its front wall either side of the door, the hedges, the west boundary hedge. */
  wall(
    'glasshouse-front-west',
    [glasshouse.house.x[0], glasshouse.house.front],
    [glasshouse.door.x - 0.7, glasshouse.house.front],
  ),
  wall(
    'glasshouse-front-east',
    [glasshouse.door.x + 0.7, glasshouse.house.front],
    [glasshouse.house.x[1], glasshouse.house.front],
  ),
  wall(
    'glasshouse-side-west',
    [glasshouse.house.x[0], -17],
    [glasshouse.house.x[0], glasshouse.house.front],
  ),
  wall(
    'glasshouse-side-east',
    [glasshouse.house.x[1], -17],
    [glasshouse.house.x[1], glasshouse.house.front],
  ),
  ...glasshouse.hedges.map(([from, to], i) =>
    wall(
      `glasshouse-hedge-${String(i)}`,
      [from, glasshouse.front - HEDGE.inset],
      [to, glasshouse.front - HEDGE.inset],
      HEDGE.depth,
    ),
  ),
  wall('glasshouse-boundary', [-8.7, -17], [-8.7, -8.93], 0.6),
  /* The neighbour to the east. */
  wall('east-front', [east.lot[0], east.front], [east.lot[1], east.front]),
  wall('east-west', [east.lot[0], -17], [east.lot[0], east.front]),
];

/** A front door: the leaf in the house's wall, used from the step in front of it, facing in. */
function frontDoor(
  id: string,
  at: { readonly x: number; readonly z: number },
  wallZ: number,
): InteriorObjectDef {
  return {
    id,
    kind: 'door',
    room: 'close',
    x: px(at.x),
    z: pz(wallZ) + 0.05,
    width: 1.0,
    depth: 0.1,
    height: 2.15,
    rotation: 0,
    solid: true,
    verbs: ['open', 'close'],
    interactAt: { x: px(at.x), z: pz(at.z) + 0.75, facing: 180 },
  };
}

/** The object ids the portals name (`homes/places.ts`). */
export const FERN_CLOSE_DOORS = {
  glasshouse: 'door-glasshouse',
  number4: 'door-number-4',
  number9: 'door-number-9',
} as const;

/** The five-bar gate across the road where the close ends, in the plan's metres. */
export const FERN_CLOSE_GATE = { id: 'close-gate', x: WIDTH, z: pz(1.69), width: 4.4 } as const;

/** Where a player arrives: the pavement at the foot of Glasshouse's path, looking at the house. */
export const FERN_CLOSE_ARRIVAL = { x: px(-0.1), z: pz(-6.4) } as const;

export const FERN_CLOSE_GROUND: InteriorDef = {
  id: 'fern-close-ground',
  name: 'Fern Close',
  width: WIDTH,
  depth: DEPTH,
  cellSize: 0.25,
  rooms: [{ id: 'close', name: 'Fern Close', x: [0, WIDTH], z: [0, DEPTH], floor: 'asphalt' }],
  walls: WALLS,
  objects: [
    frontDoor(FERN_CLOSE_DOORS.glasshouse, glasshouse.door, glasshouse.house.front),
    frontDoor(FERN_CLOSE_DOORS.number4, number4.door, number4.house.front),
    frontDoor(FERN_CLOSE_DOORS.number9, number9.door, number9.house.front),
    {
      id: FERN_CLOSE_GATE.id,
      kind: 'sliding-door',
      room: 'close',
      x: FERN_CLOSE_GATE.x,
      z: FERN_CLOSE_GATE.z,
      width: FERN_CLOSE_GATE.width,
      depth: 0.2,
      height: 1.25,
      rotation: 90,
      solid: false,
    },
  ],
  spawnPoints: [FERN_CLOSE_ARRIVAL],
};

/** The light over a front door after dark: how high, how far out from the wall, and how much of it. */
export const PORCH_LIGHT = {
  up: 2.3,
  out: 0.6,
  colour: '#ffcf8a',
  candela: 14,
  reach: 7,
} as const;

/** Where each front door's light hangs, in the plan's metres: one for every door that can be knocked at. */
export const FERN_CLOSE_PORCHES: readonly {
  readonly id: string;
  readonly x: number;
  readonly z: number;
}[] = FERN_CLOSE_GROUND.objects
  .filter((object) => object.kind === 'door')
  .map(({ id, x, z }) => ({ id, x, z: z + PORCH_LIGHT.out }));
