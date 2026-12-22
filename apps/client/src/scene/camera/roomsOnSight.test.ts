import { describe, expect, it } from 'vitest';
import type { RoomSpan } from '../roomFrame.ts';
import { roomsOnSight } from './roomsOnSight.ts';

/* A row of three rooms with a fourth behind the middle one. */
const rooms: readonly RoomSpan[] = [
  { x: [0, 10], z: [0, 9] },
  { x: [10, 19], z: [0, 9] },
  { x: [19, 26], z: [0, 9] },
  { x: [10, 19], z: [9, 18] },
];

describe('the rooms on the line from the lens to him', () => {
  it('is only his own room when the lens stands in it with him', () => {
    expect(roomsOnSight(rooms, { x: 8, z: 7 }, { x: 4, z: 3 })).toEqual([0]);
  });

  it('names every room a line through the walls passes, and no other', () => {
    expect(roomsOnSight(rooms, { x: 24, z: 4 }, { x: 4, z: 4 })).toEqual([0, 1, 2]);
    expect(roomsOnSight(rooms, { x: 18, z: 13 }, { x: 6, z: 4 })).toEqual([0, 1, 3]);
    /* Through the corner where three rooms meet, missing the middle one. */
    expect(roomsOnSight(rooms, { x: 14, z: 15 }, { x: 6, z: 5 })).toEqual([0, 3]);
  });

  it('still names his room when the lens stands outside the home', () => {
    expect(roomsOnSight(rooms, { x: 5, z: -3 }, { x: 5, z: 2 })).toEqual([0]);
    expect(roomsOnSight(rooms, { x: 30, z: 20 }, { x: 22, z: 8 })).toEqual([2]);
  });

  it('names nothing for a line that never reaches a room', () => {
    expect(roomsOnSight(rooms, { x: -5, z: -5 }, { x: -1, z: -1 })).toEqual([]);
  });

  it('counts both sides of a wall the line runs along, by the wall thickness', () => {
    expect(roomsOnSight(rooms, { x: 10.05, z: 8 }, { x: 10.05, z: 2 })).toEqual([1]);
    expect(roomsOnSight(rooms, { x: 10.05, z: 8 }, { x: 10.05, z: 2 }, 0.1)).toEqual([0, 1]);
  });

  it('answers for a lens standing on him', () => {
    expect(roomsOnSight(rooms, { x: 4, z: 3 }, { x: 4, z: 3 })).toEqual([0]);
  });
});
