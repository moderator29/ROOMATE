/**
 * The flat's evening, in every home a player can enter.
 *
 * Flat 3B had its lamps set by hand (`apartment/flatLight.ts`). Everywhere
 * else was lit by the clock alone: a friend's front door at nine in the
 * evening showed a black shape in a grey hall. Here the same light is worked
 * out from any home's own rooms, walls and lamps, so a home that is added,
 * or a lamp that is moved, is lit with nothing to remember.
 *
 * Each room gets up to three lamps, the flat's number, so no home builds a
 * shader another has not: one between him and the lens so the side of him
 * the player sees is lit, one at a lamp that stands in the room, and one for
 * whoever stands in its front door with the dark behind him.
 */

import type {
  InteriorDef,
  InteriorObjectDef,
  InteriorRoomDef,
  WallDef,
} from '../apartment/types.js';
import { DOORWAY, FLAT_LAMPS_DRAWN, HOME_LIGHT } from '../apartment/flatLight.js';
import { FLOOR_SURFACES, INTERIOR_STYLES } from '../interior/styles.js';
import { mixHex, type HomeLight, type RoomLamp } from '../interior/shell.js';

const WARM = '#ffa550';
const SHADE = '#ff9440';
const FIRE = '#ff8a3c';
/** Well under a downlight, so the ceiling beside it glows and is not burned. */
const UNDER_CEILING = 1.72;
/** The lens stands south-east of him: this far across a room is between the two. */
const LENS_SIDE = 0.7;
/** How far in front of somebody in a doorway his lamp hangs, towards the lens, in metres. */
const AT_DOOR = { x: 1.2, z: 1 } as const;
/** A room longer than this is lit along its length: one lamp would leave its ends dark. */
const LONG_M = 6;

/** What gives light in a room, the one to light first at the front: its bulb as a share of its height. */
const BULBS: readonly (readonly [InteriorObjectDef['kind'], number, string])[] = [
  ['fireplace', 0.45, FIRE],
  ['floor-lamp', 0.9, SHADE],
  ['lamp', 0.9, SHADE],
  ['pendant-lamp', 0, WARM],
  ['table-lamp', 0.8, SHADE],
];

type At = readonly [number, number, number];

/** Candela and reach for a lamp that has this many metres of room to light. */
const strength = (metres: number): { readonly evening: number; readonly reach: number } => ({
  evening: Math.min(4.4, 2.4 + metres * 0.36),
  reach: Math.min(8, 3.4 + metres * 0.45),
});

function doorwaysOf(
  home: InteriorDef,
  room: InteriorRoomDef,
): readonly (readonly [number, number])[] {
  const touches = (x: number, z: number): boolean =>
    x >= room.x[0] - 0.05 &&
    x <= room.x[1] + 0.05 &&
    z >= room.z[0] - 0.05 &&
    z <= room.z[1] + 0.05;
  return home.walls
    .filter((wall: WallDef) => wall.kind === 'exterior')
    .flatMap((wall) => {
      const length = Math.hypot(wall.to[0] - wall.from[0], wall.to[1] - wall.from[1]);
      return (wall.openings ?? []).map(({ at }): readonly [number, number] => [
        wall.from[0] + ((wall.to[0] - wall.from[0]) * at) / length,
        wall.from[1] + ((wall.to[1] - wall.from[1]) * at) / length,
      ]);
    })
    .filter(([x, z]) => touches(x, z));
}

function lampsOf(home: InteriorDef, room: InteriorRoomDef): readonly RoomLamp[] {
  const [x0, x1] = room.x;
  const [z0, z1] = room.z;
  const wide = x1 - x0;
  const deep = z1 - z0;
  const long = Math.max(wide, deep);
  const made: RoomLamp[] = [];
  const add = (id: string, at: At, metres: number, day = 0, colour = WARM): void => {
    made.push({ room: room.id, id: `${room.id}-${id}`, at, colour, day, ...strength(metres) });
  };

  const [door] = doorwaysOf(home, room);
  if (door !== undefined) {
    const at: At = [door[0] + AT_DOOR.x, UNDER_CEILING, door[1] + AT_DOOR.z];
    add('door', at, 1.5, 0.6, DOORWAY);
  }

  if (long > LONG_M) {
    const ends = door === undefined ? [1 / 6, 1 / 2, 5 / 6] : [0.25, 0.75];
    for (const [i, share] of ends.entries()) {
      const x = wide >= deep ? x0 + wide * share : x0 + wide * LENS_SIDE;
      const z = wide >= deep ? z0 + deep * LENS_SIDE : z0 + deep * share;
      add(`along-${String(i)}`, [x, UNDER_CEILING, z], long, 1);
    }
    return made;
  }

  add('near', [x0 + wide * LENS_SIDE, UNDER_CEILING, z0 + deep * LENS_SIDE], long, 1.1);
  for (const [kind, up, colour] of BULBS) {
    const own = home.objects.find((object) => object.room === room.id && object.kind === kind);
    if (own === undefined || made.length >= FLAT_LAMPS_DRAWN) continue;
    const height = Math.min(2, Math.max(0.5, (own.elevation ?? 0) + own.height * up));
    add(own.id, [own.x, height, own.z], long * 0.7, 0, colour);
  }
  return made;
}

/**
 * How strongly modelled furniture wears its home's own colours. By day it is
 * what the sky's picture gave it, so noon stays as it was; by night the sky
 * has nothing to give, and a sofa has its walls and its ceiling.
 */
const ON_THINGS = { day: 0.4, evening: 0.16 } as const;

/** White plaster by a lamp, and how much of that its walls hand on: all white, a pot by night was lilac. */
const LAMPLIT = '#ffcf96';
const LAMP_SHARE = 0.45;

/** A home's light by the hour, worked out from what stands in it. */
export function eveningOf(home: InteriorDef): HomeLight {
  const light = { ...HOME_LIGHT, lamps: home.rooms.flatMap((room) => lampsOf(home, room)) };
  if (home.ownLight !== true || home.style === undefined) return light;
  const style = INTERIOR_STYLES[home.style];
  return {
    ...light,
    day: { ...light.day, onThings: ON_THINGS.day },
    evening: { ...light.evening, onThings: ON_THINGS.evening },
    things: {
      top: mixHex(style.ceiling, LAMPLIT, LAMP_SHARE),
      horizon: mixHex(style.wall, LAMPLIT, LAMP_SHARE),
      bottom: FLOOR_SURFACES[style.floors.board].base,
    },
  };
}

/** A home with its light on. One on the home kit, or lit by hand, has its own. */
export function litHome(home: InteriorDef): InteriorDef {
  return home.shell !== undefined || home.light !== undefined
    ? home
    : { ...home, light: eveningOf(home) };
}

/** The same places, every one lit. */
export function withEvening(
  homes: Readonly<Record<string, InteriorDef>>,
): Readonly<Record<string, InteriorDef>> {
  return Object.fromEntries(Object.entries(homes).map(([place, home]) => [place, litHome(home)]));
}
