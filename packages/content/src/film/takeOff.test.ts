import { describe, expect, it } from 'vitest';
import {
  TAKE_OFF_LINES,
  TAKE_OFF_SCENARIOS,
  TAKE_OFF_SECONDS,
  TAKE_OFF_SETS,
  TAKE_OFF_TAKE_SECONDS,
  TAKE_OFF_TITLES,
  takeOffLineSeconds,
  takeOffSetAt,
} from './takeOff.js';

describe('the Take Off script', () => {
  it('runs between 2:20 and 3:20', () => {
    expect(TAKE_OFF_SECONDS).toBeGreaterThanOrEqual(140);
    expect(TAKE_OFF_SECONDS).toBeLessThanOrEqual(200);
  });

  it('lays its sets end to end from the first frame to the last', () => {
    let at = 0;
    for (const set of TAKE_OFF_SETS) {
      expect(set.from).toBe(at);
      expect(set.to).toBeGreaterThan(set.from);
      at = set.to;
    }
    expect(at).toBe(TAKE_OFF_SECONDS);
    expect(TAKE_OFF_SETS[0]?.id).toBe('motto');
    expect(TAKE_OFF_SETS[TAKE_OFF_SETS.length - 1]?.id).toBe('endcard');
  });

  it('gives the aerial over the airfield six to seven seconds', () => {
    const air = TAKE_OFF_SETS.find((s) => s.id === 'airfield');
    expect(air).toBeDefined();
    if (air === undefined) return;
    expect(air.to - air.from).toBeGreaterThanOrEqual(6);
    expect(air.to - air.from).toBeLessThanOrEqual(7.5);
  });

  it('has a measured take for every line', () => {
    for (const line of TAKE_OFF_LINES) expect(TAKE_OFF_TAKE_SECONDS[line.id]).toBeGreaterThan(0);
  });

  it('has at least 25 short lines, numbered in order, each take clear of the next', () => {
    expect(TAKE_OFF_LINES.length).toBeGreaterThanOrEqual(25);
    TAKE_OFF_LINES.forEach((line, i) => {
      expect(line.id).toBe(`F3-${String(i + 1).padStart(2, '0')}`);
      expect(line.text.split(/\s+/).length).toBeLessThanOrEqual(12);
      const next = TAKE_OFF_LINES[i + 1];
      if (next !== undefined) {
        expect(line.at + takeOffLineSeconds(line) + 0.2).toBeLessThanOrEqual(next.at + 0.01);
      }
    });
  });

  it('never speaks over the motto or the end card', () => {
    for (const line of TAKE_OFF_LINES) {
      const set = takeOffSetAt(line.at);
      expect(set.id).not.toBe('motto');
      expect(set.id).not.toBe('endcard');
      expect(line.at + takeOffLineSeconds(line)).toBeLessThanOrEqual(set.to + 0.01);
    }
  });

  it('puts every title inside the film', () => {
    for (const title of TAKE_OFF_TITLES) {
      expect(title.at + title.seconds).toBeLessThanOrEqual(TAKE_OFF_SECONDS);
    }
  });

  it('plays at least six scenarios from the comedy library', () => {
    expect(new Set(TAKE_OFF_SCENARIOS.map((s) => s.number)).size).toBeGreaterThanOrEqual(6);
  });
});
