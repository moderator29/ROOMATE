/**
 * The floor marks are a contract between this file and the scene lane, so
 * the test guards the things that would quietly break the contract: the
 * fifteen and their order, the camera constraints expressed as numbers, and
 * the promise that the whole set introduces no new colour and therefore
 * costs one draw call per colour and nothing per copy.
 */

import { describe, expect, it } from 'vitest';
import { FLOOR_MARKS, GOAL_FLOOR_MARK, floorMark, floorMarkColours } from './floorMarks.js';
import { PALETTE, PROPS } from './palette.js';
import { GOAL_IDS } from './roommates.js';

describe('the fifteen marks', () => {
  it('is fifteen, in the order the art sheet lists them', () => {
    expect(FLOOR_MARKS).toHaveLength(15);
    expect(FLOOR_MARKS[0]?.id).toBe('dancing');
    expect(FLOOR_MARKS[11]?.id).toBe('performing');
    expect(FLOOR_MARKS[14]?.id).toBe('sulking');
  });

  it('has no duplicate ids', () => {
    expect(new Set(FLOOR_MARKS.map((m) => m.id)).size).toBe(FLOOR_MARKS.length);
  });

  it('leaves the middle clear, because a raccoon is standing on it', () => {
    for (const mark of FLOOR_MARKS) {
      expect(mark.clearCentre).toBeGreaterThan(0.15);
      expect(mark.clearCentre).toBeLessThan(0.6);
    }
  });

  it('stays under the furniture: nothing wider than two metres', () => {
    for (const mark of FLOOR_MARKS) {
      expect(mark.widthMetres).toBeGreaterThan(0.8);
      expect(mark.widthMetres).toBeLessThanOrEqual(2);
    }
  });

  it('sits on the floor rather than painting it', () => {
    for (const mark of FLOOR_MARKS) {
      expect(mark.opacity).toBeGreaterThan(0.2);
      expect(mark.opacity).toBeLessThanOrEqual(0.6);
    }
  });

  it('introduces no colour the flat does not already own', () => {
    const owned = new Set<string>([...Object.values(PALETTE), ...Object.values(PROPS)]);
    expect(floorMarkColours().filter((colour) => !owned.has(colour))).toEqual([]);
  });

  it('costs one draw call per distinct colour, and there are few', () => {
    // The budget line: the flat measures about 125 to 139 draw calls, so the
    // whole set has to stay single figures however many raccoons wear a mark
    // at once. Nine colours across fifteen marks, and every copy after the
    // first of a colour is free under `surface|colour|opacity` batching.
    expect(floorMarkColours().length).toBeLessThanOrEqual(9);
  });

  it('gives every goal a mark, and every mark it names exists', () => {
    for (const goal of GOAL_IDS) {
      expect(() => floorMark(GOAL_FLOOR_MARK[goal])).not.toThrow();
    }
  });

  it('refuses a mark it does not have rather than guessing', () => {
    // @ts-expect-error the point of the test is the runtime guard
    expect(() => floorMark('kettle')).toThrow();
  });
});
