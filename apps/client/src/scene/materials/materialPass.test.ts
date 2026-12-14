import { MATERIAL_PASS, MATERIAL_PASS_PALETTE } from '@roomate/content';
import {
  BoxGeometry,
  Color,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  Texture,
  Vector2,
} from 'three';
import { describe, expect, it } from 'vitest';
import {
  hexToRgb,
  isFaceted,
  materialKind,
  paletteTarget,
  paramsFor,
  passColour,
  passMaterial,
  passPixels,
  simplifiedSurface,
  softenEdges,
} from './materialPass.ts';

const palette = MATERIAL_PASS_PALETTE.map(hexToRgb);

function pixels(...colours: (readonly [number, number, number, number?])[]): Uint8ClampedArray {
  return new Uint8ClampedArray(colours.flatMap(([r, g, b, a = 255]) => [r, g, b, a]));
}

function nearestDistance(r: number, g: number, b: number): number {
  return Math.min(...palette.map(([pr, pg, pb]) => Math.hypot(r - pr, g - pg, b - pb)));
}

function spread(data: Uint8ClampedArray): number {
  let min = 255;
  let max = 0;
  for (let i = 0; i < data.length; i += 4) {
    const light = ((data[i] ?? 0) + (data[i + 1] ?? 0) + (data[i + 2] ?? 0)) / 3;
    min = Math.min(min, light);
    max = Math.max(max, light);
  }
  return max - min;
}

describe('the material pass on a colour texture', () => {
  it('fades a scan’s stains and scuffs: the texture varies less', () => {
    const scan = pixels([150, 120, 90], [60, 45, 30], [200, 170, 140], [140, 110, 85]);
    expect(spread(passPixels(scan, 2, 2))).toBeLessThan(spread(scan) * 0.75);
  });

  it('lifts grime: a dark speck is not left far darker than what is round it', () => {
    const side = 256;
    const scan = new Uint8ClampedArray(side * side * 4);
    for (let i = 0; i < scan.length; i += 4) scan.set([170, 150, 130, 255], i);
    const speck = (120 * side + 120) * 4;
    scan.set([12, 10, 8, 255], speck);
    const out = passPixels(scan, side, side);
    const clean = (out[0] ?? 0) + (out[1] ?? 0) + (out[2] ?? 0);
    const dirt = (out[speck] ?? 0) + (out[speck + 1] ?? 0) + (out[speck + 2] ?? 0);
    expect(dirt).toBeGreaterThan(clean * 0.6);
  });

  it('moves every colour toward the world palette', () => {
    for (const colour of [
      [255, 0, 255],
      [0, 255, 255],
      [30, 60, 200],
      [240, 240, 40],
    ] as const) {
      const [r, g, b] = passColour(colour);
      expect(nearestDistance(r, g, b)).toBeLessThan(
        nearestDistance(colour[0], colour[1], colour[2]),
      );
    }
  });

  it('leaves a palette colour where it is', () => {
    const [r, g, b] = hexToRgb('#90b082');
    const [pr, pg, pb] = passColour([r, g, b]);
    expect(Math.hypot(pr - r, pg - g, pb - b)).toBeLessThan(2);
  });

  it('is smooth: two near colours stay near, so a gradient never bands', () => {
    const a = paletteTarget(120, 100, 80, palette, MATERIAL_PASS.paletteFocus);
    const b = paletteTarget(122, 101, 81, palette, MATERIAL_PASS.paletteFocus);
    expect(Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])).toBeLessThan(6);
  });

  it('keeps two regions of one atlas their own colours', () => {
    // Left half black leather, right half red wood, as one texture carries both.
    const width = 64;
    const row: (readonly [number, number, number])[] = Array.from({ length: width }, (_, x) =>
      x < width / 2 ? [40, 40, 38] : [170, 60, 40],
    );
    const out = passPixels(pixels(...row, ...row, ...row, ...row), width, 4);
    const leather = [out[4 * 4] ?? 0, out[4 * 4 + 1] ?? 0, out[4 * 4 + 2] ?? 0];
    const wood = [out[60 * 4] ?? 0, out[60 * 4 + 1] ?? 0, out[60 * 4 + 2] ?? 0];
    expect((wood[0] ?? 0) - (wood[2] ?? 0)).toBeGreaterThan(60);
    expect(Math.abs((leather[0] ?? 0) - (leather[2] ?? 0))).toBeLessThan(25);
    expect((wood[0] ?? 0) - (leather[0] ?? 0)).toBeGreaterThan(70);
  });

  it('keeps alpha, the length, and the input untouched', () => {
    const scan = pixels([150, 120, 90, 40], [60, 45, 30, 200]);
    const before = [...scan];
    const out = passPixels(scan, 2, 1);
    expect([...scan]).toEqual(before);
    expect(out).toHaveLength(scan.length);
    expect([out[3], out[7]]).toEqual([40, 200]);
  });

  it('does the same thing twice', () => {
    const scan = pixels([150, 120, 90], [60, 45, 30], [200, 170, 140]);
    expect([...passPixels(scan, 3, 1)]).toEqual([...passPixels(scan, 3, 1)]);
  });
});

describe('kinds of surface', () => {
  const named = (name: string): MeshStandardMaterial => {
    const material = new MeshStandardMaterial();
    material.name = name;
    return material;
  };

  it('knows glass by what it does and by its name', () => {
    expect(materialKind(new MeshPhysicalMaterial({ transmission: 0.9 }))).toBe('glass');
    expect(materialKind(named('Window_Glass'))).toBe('glass');
    expect(materialKind(new MeshStandardMaterial({ transparent: true, opacity: 0.3 }))).toBe(
      'glass',
    );
  });

  it('knows a lamp by its light and foliage by its cut-out', () => {
    expect(
      materialKind(
        new MeshStandardMaterial({ emissive: new Color('#ffd79a'), emissiveIntensity: 2 }),
      ),
    ).toBe('lamp');
    expect(materialKind(new MeshStandardMaterial({ alphaTest: 0.5 }))).toBe('foliage');
    expect(materialKind(named('fern_leaves'))).toBe('foliage');
    expect(materialKind(named('sofa_leather'))).toBe('general');
  });

  it('keeps glass smooth and reflective', () => {
    const glass = passMaterial(named('glass')) as MeshStandardMaterial;
    expect(glass.roughness).toBeLessThan(0.2);
    expect(glass.envMapIntensity).toBe(1);
  });

  it('gives foliage more of its own texture than a general surface', () => {
    expect(paramsFor('foliage').detail).toBeGreaterThan(paramsFor('general').detail);
    expect(paramsFor('general')).toBe(MATERIAL_PASS);
  });

  it('does not touch a lamp’s light', () => {
    const lamp = new MeshStandardMaterial({ emissive: new Color('#ffd79a'), emissiveIntensity: 2 });
    const passed = passMaterial(lamp) as MeshStandardMaterial;
    expect(passed.emissive.getHexString()).toBe(lamp.emissive.getHexString());
    expect(passed.emissiveIntensity).toBe(2);
  });
});

describe('edges softened', () => {
  it('smooths a faceted model and leaves authored smooth normals alone', () => {
    const smooth = new BoxGeometry(1, 1, 1);
    expect(isFaceted(smooth)).toBe(false);
    expect(softenEdges(smooth)).toBe(smooth);
    const faceted = smooth.toNonIndexed();
    expect(isFaceted(faceted)).toBe(true);
    const softened = softenEdges(faceted);
    expect(softened).not.toBe(faceted);
    expect(softened.getAttribute('normal')).toBeDefined();
  });
});

describe('simplified roughness', () => {
  it('makes a scanned surface matte at one roughness', () => {
    expect(simplifiedSurface({ metalness: 0.1, hasMetalnessMap: false })).toEqual({
      roughness: MATERIAL_PASS.matteRoughness,
      metalness: 0,
    });
  });

  it('does not let a metalness map make a surface metal', () => {
    expect(simplifiedSurface({ metalness: 1, hasMetalnessMap: true }).metalness).toBe(0);
  });

  it('keeps a material that is metal as a whole a soft metal', () => {
    expect(simplifiedSurface({ metalness: 1, hasMetalnessMap: false })).toEqual({
      roughness: MATERIAL_PASS.metalRoughness,
      metalness: MATERIAL_PASS.metalness,
    });
  });
});

describe('the material pass on a material', () => {
  const scanned = (): MeshStandardMaterial => {
    const material = new MeshStandardMaterial({ color: new Color('#ff00ff'), roughness: 0.2 });
    material.roughnessMap = new Texture();
    material.metalnessMap = material.roughnessMap;
    material.aoMap = new Texture();
    material.normalMap = new Texture();
    material.normalScale = new Vector2(1, -1);
    return material;
  };

  it('drops the roughness, metalness and dirt maps and weakens the normal map', () => {
    const passed = passMaterial(scanned()) as MeshStandardMaterial;
    expect(passed.roughnessMap).toBeNull();
    expect(passed.metalnessMap).toBeNull();
    expect(passed.aoMap).toBeNull();
    expect(passed.roughness).toBe(MATERIAL_PASS.matteRoughness);
    expect(passed.normalMap).not.toBeNull();
    expect(passed.normalScale.x).toBeCloseTo(MATERIAL_PASS.normalStrength);
    expect(passed.normalScale.y).toBeCloseTo(-MATERIAL_PASS.normalStrength);
    expect(passed.envMapIntensity).toBe(MATERIAL_PASS.environmentStrength);
  });

  it('returns a copy and leaves the scanned material as it was', () => {
    const original = scanned();
    const passed = passMaterial(original);
    expect(passed).not.toBe(original);
    expect(original.roughnessMap).not.toBeNull();
    expect(original.roughness).toBe(0.2);
    expect(original.color.getHexString()).toBe('ff00ff');
  });

  it('pulls a plain colour toward the palette when there is no colour texture', () => {
    const passed = passMaterial(scanned()) as MeshStandardMaterial;
    expect(passed.color.getHexString()).not.toBe('ff00ff');
  });

  it('hands a colour texture to the remap, once', () => {
    const material = scanned();
    material.map = new Texture();
    const made = new Texture();
    let calls = 0;
    const passed = passMaterial(material, MATERIAL_PASS, () => {
      calls += 1;
      return made;
    }) as MeshStandardMaterial;
    expect(passed.map).toBe(made);
    expect(calls).toBe(1);
  });

  it('leaves a material that is not physically based alone', () => {
    const flat = new MeshBasicMaterial();
    expect(passMaterial(flat)).toBe(flat);
  });
});
