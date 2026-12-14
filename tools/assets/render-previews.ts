/**
 * Render the review angles of gallery candidates (three-quarter, front, side,
 * top, and a close crop) with three.js in headless Chromium, and optionally a
 * contact sheet of the three-quarter views.
 *
 *   pnpm tsx tools/assets/render-previews.ts <asset-id>... [--sheet docs/screens/lane33-assets/batch-01.webp] [--sheet-only]
 *
 * Reads  assets/gallery/candidates/<id>/<id>.glb
 * Writes assets/gallery/candidates/<id>/preview/{three-quarter,front,side,top,close}.webp (800 px),
 *        the layout assets/gallery/README.md asks for
 *
 * Minimal on purpose (Lane 33, 14 December 2026): Lane 34 owns the gallery
 * viewer and the intake pipeline, and may replace this with its own.
 * Software rendering, like the rest of the repository's Playwright runs:
 * there is no GPU on the build machines.
 */

import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { createRequire } from 'node:module';
import { dirname, extname, join, normalize, resolve, sep } from 'node:path';
import { chromium } from '@playwright/test';
import sharp from 'sharp';

const SIZE = 800;
const VIEWS = ['three-quarter', 'front', 'side', 'top', 'close'] as const;
type View = (typeof VIEWS)[number];

const require = createRequire(join(process.cwd(), 'apps', 'client', 'package.json'));
const THREE_ROOT = dirname(dirname(require.resolve('three')));
const CANDIDATES = resolve('assets', 'gallery', 'candidates');

const MIME: Record<string, string> = {
  '.js': 'text/javascript',
  '.glb': 'model/gltf-binary',
  '.html': 'text/html',
};

const PAGE = `<!doctype html>
<meta charset="utf-8">
<style>html,body{margin:0;background:#d9d6cf}canvas{display:block}</style>
<script type="importmap">
{"imports":{"three":"/three/build/three.module.js","three/addons/":"/three/examples/jsm/"}}
</script>
<script type="module">
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setSize(${SIZE}, ${SIZE});
renderer.setPixelRatio(1);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xd9d6cf);
scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
const sun = new THREE.DirectionalLight(0xfff2dd, 2.2);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
scene.add(sun, sun.target);
const camera = new THREE.PerspectiveCamera(30, 1, 0.01, 1000);
let radius = 1;
let centre = new THREE.Vector3();

window.loadModel = (url) => new Promise((done, fail) => {
  new GLTFLoader().load(url, (gltf) => {
    const model = gltf.scene;
    model.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    scene.add(model);
    const box = new THREE.Box3().setFromObject(model);
    const sphere = box.getBoundingSphere(new THREE.Sphere());
    radius = sphere.radius || 1;
    centre = sphere.center.clone();
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(radius * 40, radius * 40),
      new THREE.ShadowMaterial({ opacity: 0.28 }),
    );
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = box.min.y;
    ground.receiveShadow = true;
    scene.add(ground);
    sun.position.set(centre.x + radius * 2, centre.y + radius * 4, centre.z + radius * 3);
    sun.target.position.copy(centre);
    const s = sun.shadow.camera;
    s.left = s.bottom = -radius * 1.6;
    s.right = s.top = radius * 1.6;
    s.near = radius * 0.1;
    s.far = radius * 12;
    s.updateProjectionMatrix();
    sun.shadow.bias = -0.0005;
    done(true);
  }, undefined, (error) => fail(new Error(String(error))));
});

window.renderView = (view) => {
  const distance = radius / Math.sin(THREE.MathUtils.degToRad(15)) * 0.98;
  const directions = {
    front: [0, 0.12, 1],
    side: [1, 0.12, 0],
    'three-quarter': [0.72, 0.5, 0.82],
    top: [0, 1, 0.001],
    close: [0.82, 0.34, 0.72],
  };
  const d = new THREE.Vector3(...directions[view]).normalize();
  // The close crop stands at just over half the distance: materials and joins, not the outline.
  camera.position.copy(centre).addScaledVector(d, view === 'close' ? distance * 0.52 : distance);
  camera.near = distance / 100;
  camera.far = distance * 10;
  camera.updateProjectionMatrix();
  camera.lookAt(centre);
  renderer.render(scene, camera);
  return true;
};
window.ready = true;
</script>`;

function serve(): Promise<{ origin: string; close: () => void }> {
  const server = createServer((request, response) => {
    const path = decodeURIComponent((request.url ?? '/').split('?')[0] ?? '/');
    if (path === '/preview') {
      response.writeHead(200, { 'Content-Type': 'text/html' }).end(PAGE);
      return;
    }
    const [, mount, ...rest] = path.split('/');
    const base = mount === 'three' ? THREE_ROOT : mount === 'candidates' ? CANDIDATES : null;
    const file = base === null ? null : normalize(join(base, ...rest));
    if (base === null || file === null || !file.startsWith(base + sep) || !existsSync(file)) {
      response.writeHead(404).end();
      return;
    }
    response
      .writeHead(200, { 'Content-Type': MIME[extname(file)] ?? 'application/octet-stream' })
      .end(readFileSync(file));
  });
  return new Promise((ready) => {
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address() as AddressInfo;
      ready({ origin: `http://127.0.0.1:${port}`, close: () => server.close() });
    });
  });
}

async function sheet(ids: string[], target: string): Promise<void> {
  const cell = 400;
  const label = 36;
  const columns = Math.min(4, ids.length);
  const rows = Math.ceil(ids.length / columns);
  const tiles = await Promise.all(
    ids.map(async (id, index) => {
      const image = await sharp(join(CANDIDATES, id, 'preview', 'three-quarter.webp'))
        .resize(cell, cell)
        .toBuffer();
      const text = Buffer.from(
        `<svg xmlns="http://www.w3.org/2000/svg" width="${cell}" height="${label}"><rect width="100%" height="100%" fill="#2b2140"/><text x="12" y="24" font-family="sans-serif" font-size="18" fill="#fff6e0">${id}</text></svg>`,
      );
      const left = (index % columns) * cell;
      const top = Math.floor(index / columns) * (cell + label);
      return [
        { input: image, left, top },
        { input: text, left, top: top + cell },
      ];
    }),
  );
  await sharp({
    create: {
      width: columns * cell,
      height: rows * (cell + label),
      channels: 3,
      background: '#d9d6cf',
    },
  })
    .composite(tiles.flat())
    .webp({ quality: 80 })
    .toFile(target);
}

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  const sheetFlag = args.indexOf('--sheet');
  const sheetPath = sheetFlag >= 0 ? args[sheetFlag + 1] : undefined;
  const ids = args.filter((a, i) => !a.startsWith('--') && (sheetFlag < 0 || i !== sheetFlag + 1));
  if (ids.length === 0) {
    console.error('Usage: tsx tools/assets/render-previews.ts <asset-id>... [--sheet out.webp]');
    process.exit(1);
  }

  if (!args.includes('--sheet-only')) await render(ids);
  if (sheetPath !== undefined) {
    await sheet(ids, sheetPath);
    console.log(`sheet: ${sheetPath}`);
  }
}

async function render(ids: string[]): Promise<void> {
  const bundled = '/opt/pw-browsers/chromium';
  const named = process.env['PLAYWRIGHT_CHROMIUM'];
  const executablePath = named ?? (existsSync(bundled) ? bundled : undefined);
  const browser = await chromium.launch({
    ...(executablePath === undefined ? {} : { executablePath }),
    args: [
      '--no-sandbox',
      '--use-gl=angle',
      '--use-angle=swiftshader',
      '--enable-unsafe-swiftshader',
    ],
  });
  const { origin, close } = await serve();
  try {
    for (const id of ids) {
      const page = await browser.newPage({ viewport: { width: SIZE, height: SIZE } });
      const problems: string[] = [];
      page.on('pageerror', (error) => problems.push(error.message));
      await page.goto(`${origin}/preview`);
      await page.waitForFunction('window.ready === true');
      await page.evaluate(`window.loadModel('/candidates/${id}/${id}.glb')`);
      mkdirSync(join(CANDIDATES, id, 'preview'), { recursive: true });
      for (const view of VIEWS satisfies readonly View[]) {
        await page.evaluate(`window.renderView('${view}')`);
        const png = await page.locator('canvas').screenshot();
        await sharp(png)
          .webp({ quality: 80 })
          .toFile(join(CANDIDATES, id, 'preview', `${view}.webp`));
      }
      await page.close();
      if (problems.length > 0) throw new Error(`${id}: ${problems.join('; ')}`);
      console.log(`${id}: ${VIEWS.length} previews`);
    }
  } finally {
    close();
    await browser.close();
  }
}

await main();
