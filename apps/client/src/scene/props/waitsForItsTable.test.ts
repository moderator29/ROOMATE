import { afterEach, expect, it } from 'vitest';
import { LATE_DRESSING } from '@roomate/content';
import { pieceSlot, pieceSolid } from '../camera/pieceTable.ts';
import { pieceIsHere } from './piecesHere.ts';
import { createWaiting, type BuiltPiece } from './waitsForItsTable.ts';

const built = (id: string, on: string): BuiltPiece => ({ slot: pieceSlot(id), id, on });

const undo: (() => void)[] = [];
afterEach(() => {
  for (const one of undo.splice(0)) one();
});

it('keeps a laptop out of sight until its desk is in, then fades it up', () => {
  const waiting = createWaiting();
  const laptop = built('laptop', 'desk');
  const mug = built('mug', 'table');
  undo.push(waiting.stand([laptop, mug], new Set(['desk'])));
  waiting.step(1);
  expect(pieceSolid(laptop.slot)).toBe(0);
  /* What stands on a piece that comes with the room is there from the start. */
  expect(pieceSolid(mug.slot)).toBe(1);

  undo.push(pieceIsHere('desk'));
  waiting.step(LATE_DRESSING.fadeSeconds / 2);
  expect(pieceSolid(laptop.slot)).toBeCloseTo(0.5, 1);
  waiting.step(LATE_DRESSING.fadeSeconds);
  expect(pieceSolid(laptop.slot)).toBe(1);
});

it('shows it at once where the desk is already in, and again when the room is taken down', () => {
  const waiting = createWaiting();
  const laptop = built('laptop', 'desk');
  const takeDown = waiting.stand([laptop], new Set(['desk']));
  expect(pieceSolid(laptop.slot)).toBe(0);
  takeDown();
  expect(pieceSolid(laptop.slot)).toBe(1);
  undo.push(pieceIsHere('desk'));
  undo.push(waiting.stand([laptop], new Set(['desk'])));
  expect(pieceSolid(laptop.slot)).toBe(1);
});
