/**
 * The shared material library holds together: every finish is a real
 * physically based one, every map it names is baked and served, and the maps
 * together stay inside their budget (MAT-010).
 */

import { existsSync, statSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  MATERIAL_LIBRARY,
  SHARED_MAP_BUDGET_BYTES,
  SHARED_MAPS,
  type LibraryMaterial,
  type SharedMapId,
  sharedMapUrl,
} from './library.js';

const PUBLIC = new URL('../../../../apps/client/public', import.meta.url).pathname;
const FILES = ['grain.ktx2', 'normal.ktx2', 'rough.ktx2'] as const;
const entries = Object.entries(MATERIAL_LIBRARY) as [string, LibraryMaterial][];

describe('the shared material library', () => {
  it('gives every finish a colour, a roughness and a metalness in range', () => {
    for (const [id, material] of entries) {
      expect(material.colour, id).toMatch(/^#[0-9a-f]{6}$/);
      expect(material.roughness, id).toBeGreaterThanOrEqual(0);
      expect(material.roughness, id).toBeLessThanOrEqual(1);
      expect([0, 0.6, 1], id).toContain(material.metalness);
    }
  });

  it('keeps sheen to fabric and see-through to glass, both on Physical', () => {
    for (const [id, material] of entries) {
      if (material.sheen !== undefined) expect(material.family, id).toBe('fabric');
      expect(material.glass !== undefined, id).toBe(material.family === 'glass');
      if (material.sheen !== undefined || material.glass !== undefined) {
        expect(material.model, id).toBe('physical');
      }
    }
  });

  it('has one glass recipe in four strengths', () => {
    const glass = entries.filter(([, material]) => material.family === 'glass');
    expect(glass.map(([id]) => id).sort()).toEqual([
      'glass-clear',
      'glass-frosted',
      'glass-shop',
      'glass-tinted',
    ]);
  });

  it('serves every shared map it names, inside the budget', () => {
    let bytes = 0;
    for (const id of Object.keys(SHARED_MAPS) as SharedMapId[]) {
      for (const file of FILES) {
        const path = `${PUBLIC}${sharedMapUrl(id)}${file}`;
        expect(existsSync(path), path).toBe(true);
        bytes += statSync(path).size;
      }
    }
    expect(bytes).toBeLessThan(SHARED_MAP_BUDGET_BYTES);
  });
});
