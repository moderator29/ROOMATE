import { describe, expect, it } from 'vitest';
import { CONTROL_BINDINGS, matchesControl } from './bindings.js';

describe('the control bindings', () => {
  it('names every control once', () => {
    const ids = CONTROL_BINDINGS.map((binding) => binding.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('never gives one key to two controls that are live at once', () => {
    const seen = new Map<string, string>();
    const clashes: string[] = [];
    for (const binding of CONTROL_BINDINGS) {
      for (const key of [...binding.codes, ...binding.keys]) {
        const slot = `${binding.scope}:${key}`;
        const other = seen.get(slot);
        if (other !== undefined) clashes.push(`${key}: ${other} and ${binding.id}`);
        seen.set(slot, binding.id);
      }
    }
    expect(clashes).toEqual([]);
  });

  it('gives every control a way to reach it on touch and a short line', () => {
    for (const binding of CONTROL_BINDINGS) {
      expect(binding.touch.length).toBeGreaterThan(0);
      expect(binding.touch.split(' ').length).toBeLessThanOrEqual(12);
      expect(binding.keysWords.split(' ').length).toBeLessThanOrEqual(12);
    }
  });

  it('matches a key by its printed character and a move by its physical key', () => {
    expect(matchesControl('hideHud', { code: 'KeyH', key: 'h' })).toBe(true);
    expect(matchesControl('nosy', { code: 'Slash', key: '/' })).toBe(true);
    expect(matchesControl('move', { code: 'KeyW', key: 'z' })).toBe(true);
    expect(matchesControl('hideHud', { code: 'KeyJ', key: 'j' })).toBe(false);
  });
});
