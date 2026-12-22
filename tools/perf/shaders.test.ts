import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { shaderFaults, STREET_SHADERS, type StreetShader } from './shaderBudget.ts';
import { readKey } from './shaderKeys.ts';

const RECORD = join(import.meta.dirname, '../../docs/perf/street-shaders.json');

/** A shadow's key as three writes it, for so many lights. */
function shadowKey(directional: number, point: number): string {
  const off = Array.from({ length: 24 }, () => 'false').join(',');
  return `depth,highp,srgb-linear,false,false,,,${off},,false,false,0,0,${String(directional)},${String(point)},0,0,0,0,0,1,0,0,0,0,0,1,0,0,0,3200,8388609,8532992,srgb,own() {}`;
}

const lit = (size: string): StreetShader => ({
  shader: 'physical',
  added: 'rooms',
  switches: ['map', 'solid'],
  counts: { 'mirror size': size },
  who: ['CityTowers'],
});

describe("the street's shaders", () => {
  it('as last recorded are within the budget, and none is built twice for nothing', () => {
    const shaders = JSON.parse(readFileSync(RECORD, 'utf8')) as StreetShader[];
    expect(shaders.length).toBeGreaterThan(0);
    expect(
      shaderFaults(shaders, STREET_SHADERS),
      'This reads the last recording, not the game: run pnpm perf:shaders after adding a material.',
    ).toEqual([]);
  });

  it('are read from the name three gives them', () => {
    expect(readKey(shadowKey(1, 7))).toEqual({
      shader: 'depth',
      added: 'own() {}',
      switches: ['instanced', 'back only', 'solid'],
      counts: { 'directional lights': '1', 'point lights': '7' },
    });
  });

  it('are faulted for a second mirror size, a second count of lights, and one too many', () => {
    const shadow = (point: number): StreetShader => ({ ...readKey(shadowKey(1, point)), who: [] });
    expect(shaderFaults([lit('256'), lit('512')], 9)).toHaveLength(1);
    expect(shaderFaults([shadow(0), shadow(7)], 9)).toHaveLength(1);
    expect(shaderFaults([lit('256'), shadow(7)], 1)).toHaveLength(1);
    expect(shaderFaults([lit('256'), shadow(7)], 2)).toEqual([]);
  });
});
