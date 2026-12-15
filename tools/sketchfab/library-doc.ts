/** `docs/LIBRARY.md`, written from the catalogue so the two never disagree. */

import { CATEGORIES, type CategoryId } from './categories.ts';
import type { LibraryItem } from './record.ts';

const cell = (text: string): string => text.replace(/\|/g, '\\|').replace(/\n/g, ' ');

export function libraryMarkdown(items: readonly LibraryItem[]): string {
  const lines: string[] = [
    '# The model library',
    '',
    'Realistic, cleaned models for the real-city sweep (`docs/REAL-CITY.md`).',
    'Every file was fetched by `tools/sketchfab/` after its licence was read on the',
    "model's own API record (CC0 or CC BY only), then refined: cameras, lights and",
    'clips stripped, scaled to real metres with the base on the ground, flattened,',
    "joined, welded, simplified to the category's phone budget, textures cut to WebP",
    'at 1024 or 2048 px, meshopt-compressed, and a quarter-triangle `.lod1.glb` written',
    'when the model is heavy. Each one is logged in `ASSETS.csv`, credited in',
    '`CREDITS.md` when CC BY, and entered in the gallery register as `discovered`.',
    '**Nothing here is in the game until the main coordinator approves it.**',
    '',
    'This file is generated: run `pnpm sketchfab doc` after a fetch.',
    '',
    '## Using a model',
    '',
    '```tsx',
    "import { useAssetGLTF } from '../perf/gltfLoaders';",
    "const { scene } = useAssetGLTF('/assets/library/street/bench.glb');",
    '```',
    '',
    'Paths are served from `apps/client/public`. Sizes are in metres, Y up, the base at',
    'y = 0 and centred on x and z. "Flat materials" are materials with no colour texture:',
    "re-skin them with the game's PBR sets (`render/foundation/pbr.ts`) before a hero shot.",
    '',
    `Total: ${String(items.length)} models.`,
    '',
  ];
  for (const id of Object.keys(CATEGORIES) as CategoryId[]) {
    const category = CATEGORIES[id];
    const shelf = items.filter((item) => item.category === id);
    lines.push(
      `## ${category.label} (${String(shelf.length)})`,
      '',
      `Budget ${category.maxTriangles.toLocaleString('en-GB')} triangles; textures ${String(category.texturePx)} px.`,
      '',
    );
    if (shelf.length === 0) {
      lines.push('None yet.', '');
      continue;
    }
    lines.push(
      '| Model | Path | Triangles | LOD1 | Size (m) | File | Licence | Author | Thumbnail |',
      '| ----- | ---- | --------- | ---- | -------- | ---- | ------- | ------ | --------- |',
    );
    for (const item of shelf) {
      const thumb = item.thumbnail === null ? '—' : `![](${item.thumbnail.replace(/^docs\//, '')})`;
      lines.push(
        `| [${cell(item.name)}](${item.source}) | \`${item.file}\` | ${item.triangles.toLocaleString('en-GB')} | ${item.lodTriangles === null ? '—' : item.lodTriangles.toLocaleString('en-GB')} | ${item.sizeMetres.map((n) => n.toFixed(1)).join(' × ')} | ${(item.bytes / 1024).toFixed(0)} KB | ${item.licence} | ${cell(item.author)} | ${thumb} |`,
      );
    }
    const flat = shelf.filter((item) => item.flatMaterials.length > 0);
    if (flat.length > 0) {
      lines.push('', 'Flat materials to re-skin:', '');
      for (const item of flat) {
        lines.push(`- \`${item.id}\`: ${item.flatMaterials.map(cell).join(', ')}`);
      }
    }
    lines.push('');
  }
  return `${lines.join('\n').replace(/\n+$/, '')}\n`;
}
