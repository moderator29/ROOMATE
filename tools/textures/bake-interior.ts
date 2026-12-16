/**
 * Bakes the interiors' CC0 surface sets into the WebP maps the client loads.
 *
 * Usage: `pnpm tsx tools/textures/bake-interior.ts`
 *
 * The sources are the approved Poly Haven material sets in the gallery's
 * candidate cache (`pnpm assets:fetch` refills it): each GLB carries the
 * set's colour, OpenGL normal and packed occlusion-roughness-metal maps.
 * Each surface becomes, under `apps/client/public/assets/textures/interior/<id>/`:
 * - `color.webp`: the colour map, sRGB; or, for a `grain` surface, its
 *   luminance scaled to a mean of `GRAIN_MEAN`, so the wall keeps the
 *   style's own colour and gains only the plaster's tooth.
 * - `normal.webp`: the normal map.
 * - `rough.webp`: roughness, in green, as three's roughness map reads it.
 * Every set is CC0 from Poly Haven and is logged in `ASSETS.csv`.
 */

import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { NodeIO, type Texture } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import sharp from 'sharp';

interface Source {
  /** The approved gallery id of the Poly Haven set. */
  readonly from: string;
  /** Luminance only, for a surface that keeps the style's colour. */
  readonly grain: boolean;
  /**
   * Edge of the colour and normal maps, if not `SIZE`. The plaster is a
   * fine tooth tiled every 2.2 m, so 512 holds it; at 1024 its two maps
   * were a third of a megabyte of the flat's first load.
   */
  readonly size?: number;
}

/** Which approved set each interior surface is baked from. */
export const INTERIOR_SOURCES = {
  'oak-floor': { from: 'ph-mat-laminate-floor-02', grain: false },
  'stone-floor': { from: 'ph-mat-marble-01', grain: false },
  plaster: { from: 'ph-mat-painted-plaster-wall', grain: true, size: 512 },
  'oak-slats': { from: 'ph-mat-synthetic-wood', grain: false },
} as const satisfies Record<string, Source>;

/** Edge of the colour and normal maps by default; roughness is half the set's edge. */
const SIZE = 1024;
/** A grain map's mean: the plaster darkens the wall's colour this little. */
const GRAIN_MEAN = 236;
const OUT = 'apps/client/public/assets/textures/interior';

function image(texture: Texture | null, what: string): Buffer {
  const data = texture?.getImage();
  if (data === undefined || data === null) throw new Error(`no ${what} map`);
  return Buffer.from(data);
}

async function grain(source: Buffer, size: number): Promise<Buffer> {
  const { data, info } = await sharp(source)
    .resize(size, size)
    .greyscale()
    .raw()
    .toBuffer({ resolveWithObject: true });
  let sum = 0;
  for (const v of data) sum += v;
  const scale = GRAIN_MEAN / Math.max(1, sum / data.length);
  const out = Buffer.alloc(data.length);
  for (let i = 0; i < data.length; i += 1)
    out[i] = Math.min(255, Math.round((data[i] ?? 0) * scale));
  return sharp(out, { raw: { width: info.width, height: info.height, channels: 1 } })
    .webp({ quality: 82 })
    .toBuffer();
}

async function bake(id: string, source: Source): Promise<void> {
  const glb = join('assets/gallery/candidates', source.from, `${source.from}.glb`);
  const doc = await new NodeIO().registerExtensions(ALL_EXTENSIONS).read(glb);
  const material = doc.getRoot().listMaterials()[0];
  if (material === undefined) throw new Error(`${glb}: no material`);
  const dir = join(OUT, id);
  await mkdir(dir, { recursive: true });
  const size = source.size ?? SIZE;
  const colour = image(material.getBaseColorTexture(), 'colour');
  await (source.grain
    ? grain(colour, size).then((b) => sharp(b).toFile(join(dir, 'color.webp')))
    : sharp(colour).resize(size, size).webp({ quality: 80 }).toFile(join(dir, 'color.webp')));
  await sharp(image(material.getNormalTexture(), 'normal'))
    .resize(size, size)
    .webp({ quality: 85 })
    .toFile(join(dir, 'normal.webp'));
  await sharp(image(material.getMetallicRoughnessTexture(), 'roughness'))
    .resize(size / 2, size / 2)
    .webp({ quality: 80 })
    .toFile(join(dir, 'rough.webp'));
  console.log(`${id}: baked from ${source.from}`);
}

for (const [id, source] of Object.entries(INTERIOR_SOURCES)) await bake(id, source);
