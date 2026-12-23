import { describe, expect, it } from 'vitest';
import { Vector3 } from 'three';
import { SPECIES, SPECIES_IDS, isLinear } from '@roomate/content';
import { grow, type PlantRecord } from '@roomate/world';
import { ATLAS, cellUv, FOLIAGE_STEPS, foliageAtlas, paintFoliageAtlas } from './foliageAtlas.ts';
import { lawnGeometry, paintLawn } from './Lawns.tsx';
import { plantMatrix, plantTint, tierAt } from './plantMatrix.ts';
import { builtSpecies } from './plantShapes.ts';

/** What one plant of each tier costs the GPU: the budget the hand-back reports. */
const TRIANGLE_BUDGET = { near: 1400, mid: 400 } as const;

describe('the foliage atlas', () => {
  const atlas = paintFoliageAtlas();
  const width = ATLAS.columns * ATLAS.cell;

  it('paints every leaf cell with both leaf and gap, and the bark cell solid', () => {
    const cells = ['broadleaf', 'needles', 'frond', 'fan', 'grass', 'blossom', 'paddle'] as const;
    for (const cell of cells) {
      const uv = cellUv(cell);
      const x0 = Math.round(uv.u * width);
      const y0 = Math.round(uv.v * ATLAS.rows * ATLAS.cell);
      let solid = 0;
      let clear = 0;
      for (let y = y0; y < y0 + ATLAS.cell - 4; y += 2) {
        for (let x = x0; x < x0 + ATLAS.cell - 4; x += 2) {
          const alpha = atlas[(y * width + x) * 4 + 3] ?? 0;
          if (alpha > 200) solid += 1;
          if (alpha === 0) clear += 1;
        }
      }
      expect(solid, `${cell} has leaves`).toBeGreaterThan(300);
      expect(clear, `${cell} has gaps`).toBeGreaterThan(300);
    }
    const bark = cellUv('bark');
    const i =
      (Math.round((bark.v + bark.dv / 2) * ATLAS.rows * ATLAS.cell) * width +
        Math.round((bark.u + bark.du / 2) * width)) *
      4;
    expect(atlas[i + 3]).toBe(255);
  });

  /* Paints the full atlas a second time: slow on a loaded machine. */
  it('is the same painting every time', { timeout: 30_000 }, () => {
    expect(paintFoliageAtlas()).toEqual(atlas);
  });

  it('is the same picture when some of it was painted ahead of time', () => {
    FOLIAGE_STEPS.slice(0, 3).forEach((paint) => {
      paint();
    });
    expect(foliageAtlas().image.data).toEqual(atlas);
  });

  it('paints a lawn tile with no holes', () => {
    const lawn = paintLawn(32);
    for (let i = 3; i < lawn.length; i += 4) expect(lawn[i]).toBe(255);
  });
});

describe('the species shapes', () => {
  it('builds every species, near heavier than mid, inside the triangle budget', () => {
    for (const id of SPECIES_IDS) {
      const built = builtSpecies(id);
      const near = (built.near.getIndex()?.count ?? 0) / 3;
      const mid = (built.mid.getIndex()?.count ?? 0) / 3;
      expect(near, id).toBeGreaterThan(mid);
      expect(near, id).toBeLessThan(TRIANGLE_BUDGET.near);
      expect(mid, id).toBeLessThan(TRIANGLE_BUDGET.mid);
    }
  });

  it('stands every plant on the ground: nothing floats, nothing is buried', () => {
    for (const id of SPECIES_IDS) {
      const box = builtSpecies(id).near.boundingBox;
      if (box === null) throw new Error(`${id} has no bounds`);
      expect(box.min.y, id).toBeGreaterThan(-0.15);
      expect(box.min.y, id).toBeLessThan(0.1);
    }
  });

  it('grows to its species height, within the cards that stand proud of the crown', () => {
    for (const id of SPECIES_IDS) {
      if (isLinear(SPECIES[id].form)) continue;
      const built = builtSpecies(id);
      const box = built.near.boundingBox;
      if (box === null) throw new Error(`${id} has no bounds`);
      expect(box.max.y / built.height, id).toBeGreaterThan(0.75);
      expect(box.max.y / built.height, id).toBeLessThan(1.35);
    }
  });

  it('gives the wind nothing to move at the root and most at the top', () => {
    for (const id of ['street-plane', 'date-palm', 'scots-pine'] as const) {
      const g = builtSpecies(id).near;
      const wind = g.getAttribute('aWind');
      const position = g.getAttribute('position');
      let lowest = Infinity;
      let lowSway = 0;
      let topSway = 0;
      let highest = -Infinity;
      for (let i = 0; i < position.count; i += 1) {
        const y = position.getY(i);
        if (y < lowest) {
          lowest = y;
          lowSway = wind.getX(i);
        }
        if (y > highest) {
          highest = y;
          topSway = wind.getX(i);
        }
      }
      expect(lowSway, id).toBeLessThan(0.01);
      expect(topSway, id).toBeGreaterThan(0.1);
    }
  });
});

describe('a plant, placed', () => {
  const tree = grow('t-1', 'street-plane', { x: 10, z: -4 });

  it('picks the tier by distance, and hides past the last', () => {
    const lod = SPECIES['street-plane'].lod;
    expect(tierAt(1, lod)).toBe('near');
    expect(tierAt(lod.near + 1, lod)).toBe('mid');
    expect(tierAt(lod.mid + 1, lod)).toBe('far');
    expect(tierAt(lod.far + 1, lod)).toBe('hidden');
  });

  it('stands where its record says, its own size, leaning the way it says', () => {
    const built = builtSpecies('street-plane');
    const leaning: PlantRecord = { ...tree, lean: 0.1, leanToward: Math.PI / 2 };
    const m = plantMatrix(leaning, built);
    const base = new Vector3(0, 0, 0).applyMatrix4(m);
    expect(base.x).toBeCloseTo(10, 5);
    expect(base.z).toBeCloseTo(-4, 5);
    expect(base.y).toBeCloseTo(0, 5);
    const top = new Vector3(0, built.height, 0).applyMatrix4(m);
    /* Leaning towards +x (bearing a quarter turn): the top sits east of the base. */
    expect(top.x).toBeGreaterThan(10);
    expect(top.y).toBeCloseTo(leaning.height * Math.cos(0.1), 3);
  });

  it('sits a planted plant on its soil', () => {
    const potted: PlantRecord = { ...tree, y: 6, soil: 0.6, lean: 0 };
    const base = new Vector3().applyMatrix4(plantMatrix(potted, builtSpecies('street-plane')));
    expect(base.y).toBeCloseTo(6.6, 5);
  });

  it('stretches a hedge module to its length', () => {
    const module: PlantRecord = {
      ...tree,
      species: 'box-hedge',
      length: 1.5,
      height: 1,
      spread: 0.8,
      lean: 0,
      rotationY: 0,
    };
    const m = plantMatrix(module, builtSpecies('box-hedge'));
    const end = new Vector3(0.5, 0, 0).applyMatrix4(m);
    expect(end.x - 10).toBeGreaterThan(0.75);
  });

  it('tints within a narrow band of the species colour', () => {
    for (const tint of [-1, 0, 1]) {
      const c = plantTint({ ...tree, tint });
      expect(c.r).toBeGreaterThan(0.85);
      expect(c.r).toBeLessThan(1.15);
    }
  });

  it('lays lawns as flat quads at their level', () => {
    const g = lawnGeometry([{ id: 'a', bounds: { minX: 0, maxX: 4, minZ: 0, maxZ: 3 }, y: 3 }]);
    const p = g.getAttribute('position');
    expect(p.count).toBe(20);
    for (let i = 0; i < 4; i += 1) expect(p.getY(i)).toBeCloseTo(3.015, 5);
    /* And its edging, a hair proud of the grass, darker. */
    expect(p.getY(4)).toBeGreaterThan(3.015);
    expect(g.getAttribute('color').getX(4)).toBeLessThan(0.6);
  });
});
