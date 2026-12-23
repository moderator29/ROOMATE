/**
 * The first look in a public room is open: from behind him where he is put
 * down, nothing hangs close before the lens and no lamp crosses a sign.
 */

import { describe, expect, it } from 'vitest';
import { BOARD_SHAPE, INTERIORS, PORTALS, ROOM_LIFE, interiorAt } from '@roomate/content';
import { landingFor } from '../place/arrive.ts';
import { boardsGeometry } from './boards.ts';

type Point = readonly [number, number, number];

/** Where the camera stands: straight behind him inside the room, or at his shoulder and further off. */
const LENSES = [
  { from: 'behind', turn: 0, back: 3.6, up: 2.1 },
  { from: 'over his right shoulder', turn: 45, back: 5, up: 2.4 },
  { from: 'over his left shoulder', turn: -45, back: 5, up: 2.4 },
] as const;
/** Nothing that hangs is nearer to the lens than this, metres. */
const CLOSE_M = 2;
/** As far as a sign is there to be read, metres. */
const READ_M = 13;
const DEG = Math.PI / 180;

const ROOMS = Object.values(INTERIORS).filter(({ id }) => id in ROOM_LIFE);

const minus = (a: Point, b: Point): Point => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a: Point, b: Point): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/** How near a point is to the sight line from the lens to what it looks at. */
function offTheLine(lens: Point, to: Point, point: Point): number {
  const way = minus(to, lens);
  const share = Math.min(1, Math.max(0, dot(minus(point, lens), way) / dot(way, way)));
  const on: Point = [lens[0] + way[0] * share, lens[1] + way[1] * share, lens[2] + way[2] * share];
  return Math.hypot(...minus(point, on));
}

const views = ROOMS.flatMap((room) =>
  PORTALS.filter(
    ({ to, kind }) => kind === 'street' && to !== null && interiorAt(to)?.id === room.id,
  ).flatMap((portal) => {
    const { x, z, facing } = landingFor(portal);
    return LENSES.map(({ from, turn, back, up }) => {
      const way = facing + turn * DEG;
      const ahead: Point = [Math.sin(way), 0, Math.cos(way)];
      const lens: Point = [x - ahead[0] * back, up, z - ahead[2] * back];
      return { name: `${room.id} by ${portal.id} from ${from}`, from, room, lens, ahead };
    });
  }),
);

/** Every lamp as its middle and how far it reaches round it. */
const lampsOf = (id: string): readonly { readonly at: Point; readonly radius: number }[] =>
  (ROOM_LIFE[id]?.dress.lamps ?? []).flatMap(({ at, y, radius, shape }) =>
    at.map(([x, z]) => ({
      at: [x, y + (shape === 'tube' ? 0.06 : radius * 0.6), z] as Point,
      radius: shape === 'tube' ? 0.12 : radius,
    })),
  );

/** Everything written on: the hanging boards and the kit's own signs. */
const signsOf = (
  room: (typeof ROOMS)[number],
): readonly { readonly id: string; readonly spots: readonly Point[] }[] => [
  ...(ROOM_LIFE[room.id]?.boards ?? [])
    .filter(({ lies }) => lies !== true)
    .map(({ id, x, y, z, width, facing }) => ({
      id,
      spots: across(x, y, z, width, width / BOARD_SHAPE, facing),
    })),
  ...room.objects
    .filter(({ kind }) => kind === 'sign')
    .map(({ id, x, z, width, elevation = 0, rotation }) => ({
      id,
      spots: across(x, elevation + width * 0.275, z, width, width * 0.55, rotation),
    })),
];

const across = (
  x: number,
  y: number,
  z: number,
  wide: number,
  high: number,
  facing: number,
): Point[] =>
  [-0.45, -0.2, 0, 0.2, 0.45].flatMap((share) =>
    [-0.35, 0, 0.35].map((up): Point => [
      x + Math.cos(facing * DEG) * wide * share,
      y + high * up,
      z - Math.sin(facing * DEG) * wide * share,
    ]),
  );

describe('the first look in a public room', () => {
  it('has nothing hanging close before the lens', () => {
    const close = views.flatMap(({ name, room, lens, ahead }) => {
      const dress = ROOM_LIFE[room.id]?.dress;
      const hung: readonly (readonly [string, Point])[] = [
        ...lampsOf(room.id).map(({ at }) => ['lamp', at] as const),
        ...(dress?.banners ?? []).map(
          ({ x, z, top, drop }) => ['banner', [x, top - drop, z]] as const,
        ),
        ...(dress?.plants ?? []).map(({ x, z, y }) => ['plant', [x, y, z]] as const),
        ...(ROOM_LIFE[room.id]?.boards ?? [])
          .filter(({ lies, onWall }) => lies !== true && onWall !== true)
          .map(({ id, x, y, z }) => [id, [x, y, z]] as const),
      ];
      return hung
        .filter(
          ([, at]) => Math.hypot(...minus(at, lens)) < CLOSE_M && dot(minus(at, lens), ahead) > 0,
        )
        .map(([what, at]) => `${name}: ${what} at ${at.map((v) => v.toFixed(1)).join(', ')}`);
    });
    expect(close).toEqual([]);
  });

  it('has no lamp across a sign', () => {
    const crossed = views.flatMap(({ name, room, lens, ahead }) =>
      signsOf(room)
        .filter(({ spots }) =>
          spots.every(
            (spot) =>
              dot(minus(spot, lens), ahead) > 0 && Math.hypot(...minus(spot, lens)) < READ_M,
          ),
        )
        .flatMap(({ id, spots }) =>
          lampsOf(room.id)
            .filter(({ at, radius }) => spots.some((spot) => offTheLine(lens, spot, at) < radius))
            .map(
              ({ at }) =>
                `${name}: ${id} behind the lamp at ${at.map((v) => v.toFixed(1)).join(', ')}`,
            ),
        ),
    );
    expect(crossed).toEqual([]);
  });

  it('has no hanging board across a sign on the wall', () => {
    const straight = views.filter(({ from }) => from === 'behind');
    const crossed = straight.flatMap(({ name, room, lens, ahead }) => {
      const boards = (ROOM_LIFE[room.id]?.boards ?? []).filter(
        ({ lies, onWall }) => lies !== true && onWall !== true,
      );
      return signsOf(room)
        .filter(({ id }) => !boards.some((board) => board.id === id))
        .filter(({ spots }) => spots.every((spot) => dot(minus(spot, lens), ahead) > 0))
        .flatMap(({ id, spots }) =>
          boards
            .filter(({ x, y, z, width }) =>
              spots.some((spot) => offTheLine(lens, spot, [x, y, z]) < width * 0.35),
            )
            .map((board) => `${name}: ${id} behind ${board.id}`),
        );
    });
    expect(crossed).toEqual([]);
  });

  it('leaves no edge of a wall sign standing in the air', () => {
    for (const { boards, dress } of Object.values(ROOM_LIFE)) {
      const onWall = boards.filter((board) => board.onWall === true);
      if (onWall.length === 0) continue;
      const geometry = boardsGeometry(onWall, dress.ceiling);
      /* One face each, and it looks into the room: from behind a wall that is not drawn there is nothing. */
      expect(geometry.getAttribute('position').count).toBe(onWall.length * 4);
      geometry.dispose();
    }
  });
});
