import { describe, expect, it } from 'vitest';
import { ShaderChunk, ShaderLib, Texture } from 'three';
import { patch, projectedMaterial } from './surfaceMaterial.ts';

/** Every map a district material can wear, as three's switches. */
const SWITCHES = [
  'USE_MAP',
  'USE_NORMALMAP',
  'USE_NORMALMAP_TANGENTSPACE',
  'USE_ROUGHNESSMAP',
  'USE_METALNESSMAP',
  'USE_AOMAP',
];
const MAPS = ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap'];

/** Writes `#include` lines out as three does, after a material's patches have run (`WebGLProgram`). */
function expanded(glsl: string): string {
  return glsl.replace(/^[ \t]*#include +<([\w\d./]+)>/gm, (_line, name: string) => {
    const chunk = (ShaderChunk as Readonly<Record<string, string>>)[name];
    if (chunk === undefined) throw new Error(`three has no shader chunk "${name}".`);
    return expanded(chunk);
  });
}

/**
 * The names each `#define A B` stands for, applied to what comes after it, as
 * the compiler does. Only defines under one of `SWITCHES` or under none count.
 */
function defined(glsl: string): string {
  const swaps = new Map<string, string>();
  let guard: string | null = null;
  return glsl
    .split('\n')
    .map((line) => {
      const open = /^\s*#ifdef (\w+)/.exec(line);
      if (open?.[1] !== undefined) guard = open[1];
      else if (/^\s*#endif/.test(line)) guard = null;
      const define = /^\s*#define (v\w+Uv) (\w+)\s*$/.exec(line);
      if (define?.[1] !== undefined && define[2] !== undefined) {
        if (guard === null || SWITCHES.includes(guard)) swaps.set(define[1], define[2]);
        return '';
      }
      let out = line;
      for (const [from, to] of swaps) out = out.replace(new RegExp(`\\b${from}\\b`, 'g'), to);
      return out;
    })
    .join('\n');
}

function patched(): string {
  const shader = {
    uniforms: {},
    vertexShader: ShaderLib.standard.vertexShader,
    fragmentShader: ShaderLib.standard.fragmentShader,
  };
  patch(shader, { value: 0.5 }, { value: 0.6 });
  return shader.fragmentShader;
}

describe('a district surface, as three hands it to the compiler', () => {
  const final = defined(expanded(patched()));
  const main = final.split('void main() {')[1] ?? '';

  it('reads every map by world position and none by the mesh', () => {
    const readsOf = (map: string): readonly string[] =>
      [...final.matchAll(new RegExp(`texture2D\\( ${map}, (\\w+) \\)`, 'g'))].map(
        (m) => m[1] ?? '',
      );
    for (const map of MAPS) {
      expect(readsOf(map).length, map).toBeGreaterThan(0);
      for (const at of readsOf(map)) expect(at, map).toBe('dUv');
    }
    expect(main).not.toMatch(/\bv(Map|NormalMap|RoughnessMap|MetalnessMap|AoMap)Uv\b/);
  });

  it('works out the world position before the first map is read', () => {
    expect(main).toContain('dUv = districtUv()');
    expect(main.indexOf('dUv = districtUv()')).toBeLessThan(main.indexOf('texture2D('));
  });

  it('picks the axis once for each block of pixels, so no stray pixels run along a curve', () => {
    const choose = final.slice(final.indexOf('vec2 districtUv()'), final.indexOf('void main() {'));
    expect(choose).toContain('districtFacing()');
    expect(choose).not.toContain('vDistrictNormal');
  });

  it('varies the tone after the colour map', () => {
    expect(main.indexOf('uDistrictMacro')).toBeGreaterThan(main.indexOf('texture2D( map, dUv )'));
  });

  it('leaves the lines other patches look for', () => {
    for (const line of ['color_fragment', 'metalnessmap_fragment', 'emissivemap_fragment'])
      expect(patched()).toContain(`#include <${line}>`);
  });
});

describe('a wall in maps made in code', () => {
  it('wears every map the baked sets wear, so one shader draws both', () => {
    const made = projectedMaterial({ color: new Texture(), normal: new Texture() }, 1);
    for (const slot of ['map', 'normalMap', 'roughnessMap', 'aoMap'] as const)
      expect(made[slot], slot).not.toBeNull();
  });
});
