/**
 * Encoding a candidate's pictures to the preview policy.
 *
 * The Cloud D coordinator's rule of 14 December, so the gallery stays under
 * 15 MB in git: a candidate that has been shortlisted or decided keeps up to
 * five pictures (four studio views and a close view) at 800 px, 90 kB for
 * the set; a candidate that is only Discovered keeps one three-quarter view
 * at 480 px, 15 kB. The limits live in `assetRegister.ts`; this file is the
 * encoder that meets them, used by the preview tool and by `pnpm assets:diet`.
 */

import sharp from 'sharp';

const QUALITIES = [78, 68, 58, 48, 38] as const;

async function encode(source: Buffer, side: number, quality: number): Promise<Buffer> {
  return sharp(source)
    .resize({ width: side, height: side, fit: 'inside', withoutEnlargement: true })
    .webp({ quality, effort: 6 })
    .toBuffer();
}

/**
 * Encodes a set of pictures as WebP so that together they fit `budgetBytes`,
 * starting at `maxSide` and the best quality and stepping down, quality
 * first and then size, until they do. Throws if even the smallest does not.
 */
export async function encodeToBudget(
  sources: readonly Buffer[],
  maxSide: number,
  budgetBytes: number,
): Promise<Buffer[]> {
  const sides = [1, 0.9, 0.8, 0.7, 0.6, 0.5].map((scale) => Math.round(maxSide * scale));
  for (const side of sides) {
    for (const quality of QUALITIES) {
      const encoded = await Promise.all(sources.map((source) => encode(source, side, quality)));
      const total = encoded.reduce((sum, picture) => sum + picture.byteLength, 0);
      if (total <= budgetBytes) return encoded;
    }
  }
  throw new Error(
    `cannot fit ${String(sources.length)} pictures into ${String(budgetBytes)} bytes`,
  );
}

/** The longest side of a picture, in pixels. */
export async function longestSide(picture: Buffer): Promise<number> {
  const { width = 0, height = 0 } = await sharp(picture).metadata();
  return Math.max(width, height);
}
