/**
 * Convert an FBX candidate to GLB so the gallery tools can read it.
 *
 *   pnpm tsx tools/assets/fbx-to-glb.ts <source.fbx> <out.glb>
 *
 * Many CC0 packs ship FBX only. This uses what the repository already has:
 * three.js's own FBXLoader and GLTFExporter, run in the headless Chromium the
 * tests use. No new dependency, no network. Textures the FBX names are read
 * from the FBX's own folder; one that is missing is dropped and reported. A preview conversion, not the game intake.
 */

import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, dirname, extname, join, normalize, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';

const ORIGIN = 'http://convert.local';
const THREE_DIR = fileURLToPath(new URL('../../apps/client/node_modules/three/', import.meta.url));

const MIME: Readonly<Record<string, string>> = {
  '.js': 'text/javascript',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
};

const PAGE = `<!doctype html><meta charset="utf-8">
<script type="importmap">{"imports":{"three":"/three/build/three.module.js","three/addons/":"/three/examples/jsm/"}}</script>
<script type="module">
import { FBXLoader } from 'three/addons/loaders/FBXLoader.js';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
window.convert = async (url) => {
  const object = await new FBXLoader().loadAsync(url);
  // A texture the FBX names but the pack does not ship cannot be exported: drop it and say so.
  window.dropped = [];
  object.traverse((node) => {
    for (const material of node.isMesh ? [node.material].flat() : []) {
      for (const [key, value] of Object.entries(material)) {
        if (value && value.isTexture && !(value.image && value.image.width > 0)) {
          window.dropped.push(key + ': ' + (value.name || 'unnamed'));
          material[key] = null;
        }
      }
    }
  });
  const glb = await new GLTFExporter().parseAsync(object, { binary: true, animations: object.animations });
  let text = '';
  const bytes = new Uint8Array(glb);
  for (let i = 0; i < bytes.length; i += 32768) text += String.fromCharCode(...bytes.subarray(i, i + 32768));
  return btoa(text);
};
window.ready = true;
</script>`;

async function main(): Promise<void> {
  const [source, target] = process.argv.slice(2);
  if (source === undefined || target === undefined) {
    console.error('Usage: tsx tools/assets/fbx-to-glb.ts <source.fbx> <out.glb>');
    process.exit(1);
  }
  const sourceDir = dirname(resolve(source));
  const bundled = '/opt/pw-browsers/chromium';
  const named = process.env['PLAYWRIGHT_CHROMIUM'];
  const executablePath = named ?? (existsSync(bundled) ? bundled : undefined);
  const browser = await chromium.launch({
    ...(executablePath === undefined ? {} : { executablePath }),
    args: ['--no-sandbox'],
  });
  try {
    const page = await browser.newPage();
    await page.route(`${ORIGIN}/**`, async (route) => {
      const path = decodeURIComponent(new URL(route.request().url()).pathname);
      if (path === '/') {
        await route.fulfill({ contentType: 'text/html', body: PAGE });
        return;
      }
      const [, mount, ...rest] = path.split('/');
      const base = mount === 'three' ? THREE_DIR : mount === 'source' ? sourceDir + sep : null;
      const file = base === null ? null : normalize(join(base, ...rest));
      if (base === null || file === null || !file.startsWith(base) || !existsSync(file)) {
        await route.fulfill({ status: 404, body: '' });
        return;
      }
      await route.fulfill({
        contentType: MIME[extname(file).toLowerCase()] ?? 'application/octet-stream',
        body: readFileSync(file),
      });
    });
    await page.goto(`${ORIGIN}/`);
    await page.waitForFunction('window.ready === true');
    const encoded = (await page.evaluate(
      `window.convert('/source/${encodeURIComponent(basename(source))}')`,
    )) as string;
    writeFileSync(target, Buffer.from(encoded, 'base64'));
    const dropped = (await page.evaluate('window.dropped')) as string[];
    console.log(
      `${basename(source)} -> ${target}${dropped.length > 0 ? ` (textures not found and dropped: ${dropped.join(', ')})` : ''}`,
    );
  } finally {
    await browser.close();
  }
}

await main();
