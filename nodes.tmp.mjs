import { chromium } from '@playwright/test';
const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', headless: true, args: ['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'] });
const p = await b.newPage({ viewport: { width: 900, height: 700 } });
await p.addInitScript(`
  const orig = WebGL2RenderingContext.prototype.drawElements;
  window.__names = [];
`);
await p.goto('http://localhost:5173/?room', { waitUntil: 'load' });
await p.waitForSelector('canvas');
await p.waitForTimeout(4000);
// Walk the three.js scene through the react-three-fiber root attached to the canvas.
const found = await p.evaluate(() => {
  const canvas = document.querySelector('canvas');
  const key = Object.keys(canvas ?? {}).find((k) => k.startsWith('__reactFiber$'));
  let node = canvas && key ? canvas[key] : null;
  let scene = null;
  const seen = new Set();
  const look = (v, depth) => {
    if (!v || depth > 6 || typeof v !== 'object' || seen.has(v)) return null;
    seen.add(v);
    if (v.isScene) return v;
    if (v.isObject3D) { let r = v; while (r.parent) r = r.parent; if (r.isScene) return r; }
    for (const k of ['stateNode', 'memoizedState', 'memoizedProps', 'scene', 'root', 'store', 'next', 'baseState']) {
      const got = look(v[k], depth + 1);
      if (got) return got;
    }
    return null;
  };
  while (node && !scene) { scene = look(node, 0); node = node.return; }
  if (!scene) {
    // Fall back: find it from any object three keeps on the renderer.
    return { error: 'no scene found' };
  }
  const names = [];
  scene.traverse((o) => { if (o.name) names.push(`${o.name}:${o.type}`); });
  return { names };
});
console.log(JSON.stringify(found).slice(0, 2000));
await b.close();
