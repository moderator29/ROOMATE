import { isHomeAt, NEIGHBOURS } from '@roomate/content';
import { describe, expect, it } from 'vitest';
import { NIGHT, windowId } from '../copy/night.ts';
import { ENOUGH, EVENING, type Night, nightMove, quiet } from './nightRules.ts';

const tap = (night: Night, id: string, close = false, lit = true): Night =>
  nightMove(night, { kind: 'tap', id, lit, close });

describe('the house going to bed', () => {
  it('puts a light out once somebody has looked, and a dark one stays dark', () => {
    expect(tap(EVENING, 'a').out).toEqual(['a']);
    expect(tap(EVENING, 'b', false, false).out).toEqual([]);
    expect(tap(tap(EVENING, 'a'), 'a').out).toEqual(['a']);
  });

  it('keeps a flat lit while you are at its window, and lights it for the next caller', () => {
    const near = tap(EVENING, 'a', true);
    expect(near).toMatchObject({ near: 'a', out: [], looks: { a: 1 } });
    const left = nightMove(near, { kind: 'leave' });
    expect(left).toMatchObject({ near: null, said: null, out: ['a'] });
    expect(tap(left, 'a', true)).toMatchObject({ near: 'a', out: [], looks: { a: 2 } });
  });

  it('is quiet after enough of them, never while you are still at a window', () => {
    let night = EVENING;
    for (let at = 0; at < ENOUGH; at += 1) {
      expect(quiet(night)).toBe(false);
      night = tap(night, String(at));
    }
    expect(quiet(night)).toBe(true);
    expect(quiet(tap(night, 'late', true))).toBe(false);
    const last = nightMove(nightMove(night, { kind: 'dark' }), { kind: 'last' });
    expect(tap(last, 'x')).toBe(last);
    expect(nightMove(last, { kind: 'again' })).toEqual(EVENING);
  });
});

describe('who is at the windows', () => {
  it('has one answer for every window, short enough to read', () => {
    expect(new Set(NIGHT.windows.map(windowId)).size).toBe(NIGHT.windows.length);
    for (const { callers } of NIGHT.windows)
      for (const { line } of callers) expect(line.split(' ').length).toBeLessThanOrEqual(12);
  });

  it('never shows a neighbour nobody has seen, and lights them when they are in', () => {
    for (const neighbour of NEIGHBOURS.filter(({ character }) => character === null)) {
      const theirs = NIGHT.windows.filter(({ plate }) => plate === `Flat ${neighbour.plate}`);
      expect(theirs.length).toBeGreaterThan(0);
      for (const { lit, callers } of theirs) {
        expect(lit, neighbour.plate).toBe(isHomeAt(neighbour, 20));
        expect(callers.every(({ who }) => who === undefined)).toBe(true);
      }
    }
  });
});
