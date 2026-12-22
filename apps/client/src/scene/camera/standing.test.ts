import { describe, expect, it } from 'vitest';
import { Matrix4 } from 'three';
import { FLAT_3B } from '@roomate/content';
import { box, paintParts } from '../props/shapes.tsx';
import { PIECE_ATTRIBUTE, pieceSlot, pieceSolid, setPieceSolid } from './pieceTable.ts';
import { carriedBy, standingOf } from './standing.ts';

const at = (id: string, x: number, elevation: number, height: number, width = 0.3) => ({
  id,
  kind: 'bowl' as const,
  x,
  z: 0,
  width,
  depth: width,
  height,
  rotation: 0,
  elevation,
});

describe('what stands on what', () => {
  it('finds the piece on the floor under a stack', () => {
    const on = carriedBy([
      at('table', 0, 0, 0.7, 1.2),
      at('tray', 0.3, 0.7, 0.04, 0.4),
      at('mug', 0.32, 0.74, 0.1),
      at('rug', 0, 0, 0.02, 2),
    ]);
    expect(on.get('tray')).toBe('table');
    expect(on.get('mug')).toBe('table');
    expect(on.has('table')).toBe(false);
    expect(on.has('rug')).toBe(false);
  });

  it('leaves a thing with nothing under it alone', () => {
    expect(carriedBy([at('table', 0, 0, 0.7, 1.2), at('lamp', 3, 0.7, 0.4)]).size).toBe(0);
  });

  it('carries the things on the worktops of the flat', () => {
    const on = carriedBy(FLAT_3B.objects);
    const carried = [...on.values()];
    expect(carried.length).toBeGreaterThan(10);
    for (const id of carried) expect(on.has(id), `${id} is at the bottom`).toBe(false);
  });

  it('keeps the bread bin, the board and the bottles on the counter they stand on', () => {
    const on = carriedBy(FLAT_3B.objects);
    for (const id of ['bread-bin', 'knife-block', 'oil-kitchen', 'bottle-kitchen', 'kettle'])
      expect(on.get(id), id).toBe('counter');
  });

  it('gives the box in half sizes and radians', () => {
    const thing = standingOf({ ...at('run', 1, 0.2, 0.6, 2), rotation: 90 });
    expect(thing).toMatchObject({ halfWidth: 1, halfDepth: 1, base: 0.2, hung: false });
    expect(thing.top).toBeCloseTo(0.8, 9);
    expect(thing.turn).toBeCloseTo(Math.PI / 2, 9);
  });
});

describe('the piece table', () => {
  it('gives a piece one slot for good, and never the whole one', () => {
    const slot = pieceSlot('kitchen-run');
    expect(slot).toBeGreaterThan(0);
    expect(pieceSlot('kitchen-run')).toBe(slot);
    expect(pieceSlot('fridge')).not.toBe(slot);
    setPieceSolid(slot, 0);
    expect(pieceSolid(slot)).toBe(0);
    setPieceSolid(0, 0);
    expect(pieceSolid(0)).toBe(1);
    setPieceSolid(slot, 1);
  });

  it('writes the slot into every vertex of its own parts and no others', () => {
    const part = box('#ffffff', [0, 0, 0], [1, 1, 1]);
    const [mesh] = paintParts([
      { part, matrix: new Matrix4() },
      { part, matrix: new Matrix4(), piece: 7 },
    ]);
    const slots = Array.from(mesh?.geometry.getAttribute(PIECE_ATTRIBUTE).array ?? []);
    expect(slots.filter((slot) => slot === 7)).toHaveLength(slots.length / 2);
    expect(slots.filter((slot) => slot === 0)).toHaveLength(slots.length / 2);
  });

  it('adds nothing to a mesh with no pieces in it', () => {
    const [mesh] = paintParts([
      { part: box('#ffffff', [0, 0, 0], [1, 1, 1]), matrix: new Matrix4() },
    ]);
    expect(mesh?.geometry.hasAttribute(PIECE_ATTRIBUTE)).toBe(false);
  });
});
