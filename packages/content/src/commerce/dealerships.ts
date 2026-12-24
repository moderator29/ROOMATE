/**
 * The showrooms: Keyturn Motors and The Short Lease, as shells.
 *
 * Every room a showroom needs is here and staffed: the floor with its bays,
 * the sales desks, the paperwork desk, the customer lounge with its coffee,
 * the service counter and the handover bay behind its roller door. What
 * stands on each bay is Cloud D Lane 30's: a bay names the kinds the brand
 * sells (the bible's `vehicles`) and how big a vehicle it takes, so their
 * models drop onto `bay.x, bay.z, bay.facing` with nothing here changing.
 * Until they land, the client stands the game's own fleet model of the bay's
 * kind on it, in the brand's colours, rather than leave a plinth bare.
 *
 * ```
 *  z 0  +---- brand wall ------- service counter -- roller door --+
 *       |  bay   bay   bay          paperwork            handover |
 *       |                     sales desk   sales desk             |
 *       |  bay   bay           lounge: sofa, table, coffee        |
 *  z 16 +----------------------- glass -- doors ------------------+
 *       x 0                                                   x 26
 * ```
 */

import { frontWindows } from '../interior/frontWindows.js';
import type { InteriorDef, InteriorObjectDef, RestAnchor, WallDef } from '../apartment/types.js';
import type { CharacterId } from '../characters.js';
import type { PlaceCrowdDef, StanderDef, VisitorDef } from '../city/people.js';
import type { RoundsDef } from '../city/hospital.js';
import type { VehicleKindId } from '../transit/vehicles.js';
import type { FrontFacing } from './slots.js';
import { cutToSize } from '../furniture/cutToSize.js';

const WIDTH = 26;
const DEPTH = 16;
const DOOR_AT = 13;

/** How much vehicle a bay takes: the plinth is sized for it. */
export type BaySize = 'two-wheel' | 'car' | 'large';

/** One display bay on a showroom floor. Lane 30's vehicles stand here. */
export interface ShowroomBay {
  readonly id: string;
  readonly x: number;
  readonly z: number;
  readonly facing: FrontFacing | 45 | 135 | 225 | 315;
  readonly size: BaySize;
  /** The kinds this bay shows, from the brand's `vehicles`, best first. */
  readonly kinds: readonly VehicleKindId[];
  /** A turntable turns slowly; a flat plinth does not. */
  readonly turntable: boolean;
}

export interface Showroom {
  readonly brandId: string;
  readonly interior: InteriorDef;
  readonly bays: readonly ShowroomBay[];
  /** The big mark on the back wall, its centre and width. */
  readonly wallMark: { readonly x: number; readonly y: number; readonly size: number };
  readonly crowd: PlaceCrowdDef;
  readonly arrival: { readonly x: number; readonly z: number; readonly facing: number };
}

/** What makes one showroom not the other. */
interface ShowroomLook {
  readonly paint: NonNullable<InteriorDef['paint']>;
  readonly floor: NonNullable<InteriorDef['rooms'][number]['surface']>;
  /** What stands left of the way in. */
  readonly byTheDoor: (room: string, id: string) => InteriorObjectDef;
  /** What people wait on. */
  readonly waitsOn: 'sofa' | 'waiting-bench';
  /** Who is talking beside the way in: whoever asks, and whoever answers. */
  readonly talking: readonly [CharacterId, CharacterId];
  /** Who looks at the first bay, who sells it, who looks at the second. */
  readonly looking: readonly [CharacterId, CharacterId, CharacterId];
}

const FRONT = { width: 4, height: 2.6, sill: 0.4 } as const;

const SEAT_Y = 0.49;
/** A sofa cushion's top, as the sofa prop draws it (`KIND_POINTS.sofa`). */
const SOFA_SEAT_Y = 0.45;
/** A bench's pad, as the waiting bench is drawn. */
const BENCH_SEAT_Y = 0.48;

function piece(
  room: string,
  id: string,
  kind: InteriorObjectDef['kind'],
  x: number,
  z: number,
  size: readonly [number, number, number],
  rotation = 0,
  extra: Partial<InteriorObjectDef> = {},
): InteriorObjectDef {
  return {
    id,
    kind,
    room,
    x,
    z,
    width: size[0],
    depth: size[1],
    height: size[2],
    rotation,
    solid: true,
    ...extra,
  };
}

function walls(prefix: string): readonly WallDef[] {
  return [
    { id: `${prefix}-north`, from: [0, 0], to: [WIDTH, 0], kind: 'exterior', thickness: 0.25 },
    { id: `${prefix}-west`, from: [0, 0], to: [0, DEPTH], kind: 'exterior', thickness: 0.25 },
    {
      id: `${prefix}-south`,
      from: [0, DEPTH],
      to: [WIDTH, DEPTH],
      kind: 'exterior',
      thickness: 0.2,
      openings: [{ at: DOOR_AT, width: 2.6 }],
    },
    {
      id: `${prefix}-east`,
      from: [WIDTH, 0],
      to: [WIDTH, DEPTH],
      kind: 'exterior',
      thickness: 0.2,
    },
  ];
}

/** What every showroom has whatever it sells: desks, lounge, service, handover. */
function fittings(prefix: string, room: string, look: ShowroomLook): InteriorObjectDef[] {
  /* The sofa's two cushions, or the bench's three places, where `KIND_POINTS` puts them on the prop. */
  const soft = look.waitsOn === 'sofa';
  const waiting: RestAnchor[] = (soft ? [-0.48, 0.48] : [-0.62, 0, 0.62]).map((dx) => ({
    x: 15.6 + dx,
    z: soft ? 13.54 : 13.6,
    surfaceY: soft ? SOFA_SEAT_Y : BENCH_SEAT_Y,
    facing: 180,
    pose: 'sit' as const,
  }));
  const deskSeat = (x: number): RestAnchor[] => [
    { x, z: 9.3, surfaceY: SEAT_Y, facing: 180, pose: 'sit' },
  ];
  return [
    /* The brand wall: the mark and the name, lit. Drawn by the commerce layer. */
    piece(room, `${prefix}-wall`, 'brand-fitting', 9, 0.3, [10, 0.4, 3.2]),
    /* Two sales desks facing the floor, each with a customer chair turned to it. */
    piece(room, `${prefix}-desk-1`, 'desk', 14.2, 8.3, [1.6, 0.8, 0.76], 180),
    piece(room, `${prefix}-desk-2`, 'desk', 18.4, 8.3, [1.6, 0.8, 0.76], 180),
    piece(room, `${prefix}-desk-chair-1`, 'chair', 14.2, 9.3, [0.5, 0.5, 0.9], 180, {
      solid: false,
      restAt: deskSeat(14.2),
    }),
    piece(room, `${prefix}-desk-chair-2`, 'chair', 18.4, 9.3, [0.5, 0.5, 0.9], 180, {
      solid: false,
      restAt: deskSeat(18.4),
    }),
    /* The paperwork desk, where the keys are handed over. */
    piece(room, `${prefix}-paperwork`, 'reception-desk', 16.4, 3.0, [3.2, 0.9, 1.05]),
    /* The way in and out, in the front wall. */
    piece(
      room,
      `${prefix}-street-door`,
      'sliding-door',
      DOOR_AT,
      DEPTH - 0.18,
      [2.6, 0.2, 2.1],
      0,
      {
        solid: false,
      },
    ),
    /* The service counter by the roller door, and the door itself. */
    piece(room, `${prefix}-service`, 'counter', 22.0, 1.2, [3.0, 0.8, 1.0]),
    piece(room, `${prefix}-roller`, 'sliding-door', 24.8, 4.6, [3.6, 0.3, 3.2], 90),
    /* The lounge: a sofa, a low table, coffee and the brochures. */
    piece(
      room,
      `${prefix}-sofa`,
      look.waitsOn,
      15.6,
      13.6,
      soft ? [2.2, 0.9, 0.85] : [2, 0.6, 0.85],
      180,
      { restAt: waiting },
    ),
    piece(room, `${prefix}-lounge-table`, 'coffee-table', 15.6, 12.0, [1.2, 0.6, 0.42]),
    piece(room, `${prefix}-coffee`, 'drinks-machine', 19.6, 14.9, [0.9, 0.7, 1.8], 180),
    look.byTheDoor(room, `${prefix}-brochures`),
    piece(room, `${prefix}-plant-1`, 'potted-tree', 21.8, 14.6, [0.8, 0.8, 2.0]),
    piece(room, `${prefix}-plant-2`, 'potted-tree', 0.8, 14.6, [0.8, 0.8, 2.0]),
  ];
}

/** The bays as collision: a plinth is something to walk round. */
/** The plinth's side, in metres: square, so any facing fits on it. */
export function plinthSize(size: BaySize): number {
  if (size === 'two-wheel') return 2.4;
  return size === 'car' ? 4.6 : 5.4;
}

function bayObjects(room: string, bays: readonly ShowroomBay[]): InteriorObjectDef[] {
  return bays.map((bay) => {
    const side = plinthSize(bay.size);
    return piece(room, bay.id, 'brand-fitting', bay.x, bay.z, [side, side, 0.12]);
  });
}

const STAFF_MODELS: readonly CharacterId[] = ['banker', 'influencer', 'shopkeeper', 'caretaker'];

function people(
  prefix: string,
  bays: readonly ShowroomBay[],
  { talking, looking }: ShowroomLook,
): { posted: StanderDef[]; visitors: VisitorDef[]; walkers: RoundsDef[] } {
  const posted: StanderDef[] = [
    /* Sales, one at the desk and one out on the floor with a customer. */
    { id: `${prefix}-sales-1`, model: 'banker', x: 14.2, z: 7.5, facing: 0, busy: true },
    {
      id: `${prefix}-paperwork-staff`,
      model: 'shopkeeper',
      x: 16.4,
      z: 2.1,
      facing: 0,
      busy: true,
    },
    { id: `${prefix}-service-staff`, model: 'caretaker', x: 22.0, z: 0.5, facing: 0, busy: false },
  ];
  /* Beside the way in, one of each: she has decided, he is walking round it again. */
  posted.push(
    { id: `${prefix}-asking`, model: talking[0], x: 12.25, z: 9.5, facing: 270, busy: false },
    { id: `${prefix}-answering`, model: talking[1], x: 12.2, z: 10.5, facing: 215, busy: true },
  );
  const [first, second] = bays;
  /* Out on the floor: an advisor and a customer in front of the first bay, one more at the second. */
  if (first !== undefined) {
    const front = first.z + plinthSize(first.size) / 2 + 0.6;
    posted.push(
      {
        id: `${prefix}-sales-2`,
        model: looking[1],
        x: first.x - 0.5,
        z: front,
        facing: 180,
        busy: true,
      },
      {
        id: `${prefix}-browser-1`,
        model: looking[0],
        x: first.x + 0.5,
        z: front + 0.3,
        facing: 200,
        busy: false,
      },
    );
  }
  if (second !== undefined) {
    posted.push({
      id: `${prefix}-browser-2`,
      model: looking[2],
      x: second.x,
      z: second.z + plinthSize(second.size) / 2 + 0.6,
      facing: 180,
      busy: false,
    });
  }
  const visitors: VisitorDef[] = [
    { id: `${prefix}-signing`, model: 'billpayer', seats: [`${prefix}-desk-chair-1`], busy: true },
    { id: `${prefix}-waiting`, model: 'cook', seats: [`${prefix}-sofa`] },
  ];
  const walkers: RoundsDef[] = [
    {
      id: `${prefix}-valet`,
      name: 'Valet',
      role: 'Brings the car round',
      model: STAFF_MODELS[3] ?? 'caretaker',
      pace: 1.0,
      stops: [
        { x: 22.4, z: 6.6, facing: 90, pause: 4, busy: true },
        { x: 22.4, z: 11.2, facing: 180, pause: 0, busy: false },
        { x: 13, z: 11.2, facing: 270, pause: 3, busy: false },
        { x: 13, z: 6.6, facing: 0, pause: 0, busy: false },
      ],
    },
  ];
  return { posted, visitors, walkers };
}

function showroom(
  brandId: string,
  prefix: string,
  name: string,
  floorFinish: { lower: string; upper: string; trim: string },
  look: ShowroomLook,
  bays: readonly ShowroomBay[],
): Showroom {
  const room = `${prefix}-floor`;
  const interior: InteriorDef = {
    id: prefix,
    name,
    style: 'showroom',
    ceiling: 4.2,
    paint: look.paint,
    finish: { ...floorFinish, dado: 1.0, grooves: false },
    width: WIDTH,
    depth: DEPTH,
    cellSize: 0.25,
    rooms: [{ id: room, name, x: [0, WIDTH], z: [0, DEPTH], floor: 'tile', surface: look.floor }],
    walls: walls(prefix),
    objects: cutToSize([
      ...fittings(prefix, room, look),
      ...bayObjects(room, bays),
      /* A showroom's front is glass from the knee up, both sides of the door. */
      ...frontWindows(prefix, room, { z: DEPTH }, [3.4, 8, 18, 22.6], FRONT),
    ]),
    spawnPoints: [{ x: DOOR_AT, z: DEPTH - 1.2 }],
  };
  const crowd = people(prefix, bays, look);
  return {
    brandId,
    interior,
    bays,
    wallMark: { x: 9, y: 2.0, size: 1.6 },
    crowd: { interior, ...crowd },
    arrival: { x: DOOR_AT, z: DEPTH - 1.2, facing: 180 },
  };
}

/** Keyturn Motors: cars on turntables, from the compact up to the big SUV. */
export const KEYTURN_SHOWROOM: Showroom = showroom(
  'keyturn',
  'keyturn-showroom',
  'Keyturn Motors',
  { lower: '#2b2f36', upper: '#f4f5f7', trim: '#8f949b' },
  /* A gallery: charcoal walls, pale stone, the cars lit like pictures. */
  {
    paint: { wall: '#3d4650', ceiling: '#23282e' },
    floor: 'polished-dark',
    waitsOn: 'sofa',
    byTheDoor: (room, id) => piece(room, id, 'sculpture', 11.6, 14.9, [0.7, 0.7, 1.5]),
    talking: ['caretaker', 'banker'],
    looking: ['techbro', 'influencer', 'cook'],
  },
  [
    {
      id: 'kt-bay-1',
      x: 3.6,
      z: 4.4,
      facing: 135,
      size: 'car',
      kinds: ['sedan', 'hatchback'],
      turntable: true,
    },
    {
      id: 'kt-bay-2',
      x: 9.0,
      z: 5.0,
      facing: 180,
      size: 'large',
      kinds: ['suv', 'large-suv'],
      turntable: true,
    },
    {
      id: 'kt-bay-3',
      x: 3.6,
      z: 11.2,
      facing: 45,
      size: 'car',
      kinds: ['compact', 'family'],
      turntable: false,
    },
    {
      id: 'kt-bay-4',
      x: 9.0,
      z: 11.6,
      facing: 0,
      size: 'large',
      kinds: ['pickup', 'large-suv'],
      turntable: false,
    },
  ],
);

/** The Short Lease: bikes and scooters in a row, two small cars on the floor. */
export const SHORT_LEASE_SHOWROOM: Showroom = showroom(
  'the-short-lease',
  'short-lease-showroom',
  'The Short Lease, Glasswharf',
  { lower: '#4e6470', upper: '#fafaf6', trim: '#e0a53f' },
  /* A garage: sunny brickish paint over bare concrete. */
  {
    paint: { wall: '#e2b45c', ceiling: '#7f8f94' },
    floor: 'concrete',
    waitsOn: 'waiting-bench',
    byTheDoor: (room, id) => piece(room, id, 'crate-stack', 11.6, 14.9, [1.1, 0.7, 1.0]),
    talking: ['student', 'meterreader'],
    looking: ['rider', 'server', 'musician'],
  },
  [
    {
      id: 'sl-bay-1',
      x: 2.2,
      z: 3.6,
      facing: 90,
      size: 'two-wheel',
      kinds: ['bicycle'],
      turntable: false,
    },
    {
      id: 'sl-bay-2',
      x: 4.8,
      z: 3.6,
      facing: 90,
      size: 'two-wheel',
      kinds: ['scooter'],
      turntable: false,
    },
    {
      id: 'sl-bay-3',
      x: 7.4,
      z: 3.6,
      facing: 90,
      size: 'two-wheel',
      kinds: ['motorcycle'],
      turntable: false,
    },
    {
      id: 'sl-bay-4',
      x: 3.6,
      z: 10.8,
      facing: 45,
      size: 'car',
      kinds: ['compact'],
      turntable: true,
    },
    {
      id: 'sl-bay-5',
      x: 9.0,
      z: 11.2,
      facing: 0,
      size: 'car',
      kinds: ['hatchback'],
      turntable: false,
    },
  ],
);

export const SHOWROOMS: readonly Showroom[] = [KEYTURN_SHOWROOM, SHORT_LEASE_SHOWROOM];
