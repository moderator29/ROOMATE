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
  let scene = null;
  for (const el of document.querySelectorAll('*')) {
    const holder = el.__r3f;
    const store = holder && (holder.root ?? holder.store);
    const state = store && typeof store.getState === 'function' ? store.getState() : null;
    if (state && state.scene) { scene = state.scene; break; }
  }
  if (!scene) return { error: 'no scene' };
  const names = [];
  scene.traverse((o) => { if (o.name) names.push(o.name + ':' + o.type); });
  const fridge = scene.getObjectByName('fridge');
  const door = fridge && fridge.getObjectByName('door');
  return { names, doorFound: !!door, doorChildren: door ? door.children.length : 0 };
});
console.log(JSON.stringify(found).slice(0, 2000));
await b.close();
