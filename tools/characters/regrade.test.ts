import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { withImage } from './glbImage.ts';
import { rgbFromHex, rgbOf, shadeOf, type Rgb } from './oklab.ts';
import { fitGrade, regrade, type SheetSpot } from './regrade.ts';

const load = (path: string): Buffer => readFileSync(new URL(path, import.meta.url));
const { spots } = JSON.parse(load('./sheets/boss.json').toString()) as {
  readonly spots: Readonly<Record<string, SheetSpot>>;
};

/** How far apart the eye finds two colours. */
function apart(a: Rgb, b: Rgb): number {
  const [p, q] = [shadeOf(a), shadeOf(b)];
  return Math.hypot(
    p.light - q.light,
    p.chroma * Math.cos(p.hue) - q.chroma * Math.cos(q.hue),
    p.chroma * Math.sin(p.hue) - q.chroma * Math.sin(q.hue),
  );
}

describe('the grade back to the sheet', () => {
  const grade = fitGrade(Object.values(spots));

  it('brings every measured patch of the Boss close to his sheet, from well off it', () => {
    for (const [name, spot] of Object.entries(spots)) {
      const want = rgbFromHex(spot.sheet);
      const before = apart(rgbFromHex(spot.baked), want);
      const after = apart(regrade(rgbFromHex(spot.baked), grade), want);
      expect(after, name).toBeLessThan(0.04);
      expect(after, name).toBeLessThan(before / 1.8);
    }
  });

  it('keeps black black, and grey grey', () => {
    expect(regrade([0, 0, 0], grade)).toEqual([0, 0, 0]);
    const grey = regrade([120, 120, 120], grade);
    expect(Math.max(...grey) - Math.min(...grey)).toBeLessThanOrEqual(1);
  });

  it('reads a colour and gives it back unchanged', () => {
    const colours: Rgb[] = [
      [176, 140, 119],
      [12, 200, 90],
      [255, 255, 255],
    ];
    for (const rgb of colours) expect(rgbOf(shadeOf(rgb))).toEqual(rgb);
  });
});

describe('a new picture in the same file', () => {
  interface Block {
    readonly byteOffset?: number;
    readonly byteLength: number;
  }
  interface Stored {
    readonly bufferViews: (Block & {
      readonly extensions?: { readonly EXT_meshopt_compression?: Block };
    })[];
    readonly images: { readonly bufferView: number }[];
  }
  /** Every stored block of a file, and which one is its picture. */
  function blocks(glb: Buffer): { readonly bytes: Buffer[]; readonly image: number } {
    const jsonEnd = 20 + glb.readUInt32LE(12);
    const gltf = JSON.parse(glb.toString('utf8', 20, jsonEnd)) as Stored;
    const bin = glb.subarray(jsonEnd + 8);
    return {
      image: gltf.images[0]?.bufferView ?? -1,
      bytes: gltf.bufferViews.map((view) => {
        const { byteOffset = 0, byteLength } = view.extensions?.EXT_meshopt_compression ?? view;
        return bin.subarray(byteOffset, byteOffset + byteLength);
      }),
    };
  }
  const kept = '../../assets/characters/original/raccoon/';
  const shipped = '../../apps/client/public/assets/raccoon/';

  it.each(['boss.glb', 'lod/boss.lod1.glb', 'lod/boss.lod2.glb', 'crowd/boss.glb'])(
    'changes only the picture in %s: his shape, skin and clips are the original bytes',
    (file) => {
      const [was, now] = [blocks(load(kept + file)), blocks(load(shipped + file))];
      const changed = was.bytes.flatMap((bytes, i) =>
        now.bytes[i]?.equals(bytes) === true ? [] : [i],
      );
      expect(now.bytes.length).toBe(was.bytes.length);
      expect(changed).toEqual([was.image]);
    },
  );

  it('gives the same file back when the picture is its own', () => {
    const glb = load(`${kept}crowd/boss.glb`);
    const { bytes, image } = blocks(glb);
    const same = blocks(withImage(glb, bytes[image] ?? Buffer.alloc(0)));
    expect(same.bytes.every((b, i) => bytes[i]?.equals(b) === true)).toBe(true);
  });
});
