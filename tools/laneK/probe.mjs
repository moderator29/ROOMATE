import { chromium } from '@playwright/test';
const PROFILE = {
  name: 'Maple', characterId: 'boss', personality: 'chill', created: true,
  coinsMinor: 400000, level: 1, xp: 0,
  settings: { masterVolume: 0, soundVolume: 0, musicVolume: 0, muted: true, quality: 'low',
    reducedMotion: true, haptics: false, textSize: 'regular', stickSide: 'left', highContrast: false },
  stats: { daysSurvived: 0, choresDone: 0, rentPaid: 0, snacksStolen: 0 },
  welcome: { done: [], skipped: true }, coached: true, owned: {}, build: { height: 1, girth: 1 },
};
const KEYS = [['ArrowLeft',-1,1],['ArrowRight',1,-1],['ArrowUp',-1,-1],['ArrowDown',1,1]];
const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'] });
const WIDE = process.env.WIDE === '1';
const p = await b.newPage({ viewport: WIDE ? { width: 1440, height: 900 } : { width: 390, height: 844 } });
p.on('pageerror', e => console.log('PAGE ERROR:', e.message));
await p.addInitScript(`window.localStorage.setItem('roomate.profile.v2', ${JSON.stringify(JSON.stringify(PROFILE))}); window.localStorage.removeItem('roomate.things.v1');`);
await p.goto('http://localhost:5273/?debug=1#play');
await p.waitForSelector('canvas', { timeout: 120000 });
await p.waitForTimeout(2500);
const where = () => p.evaluate(() => { const s=window.__roomatePerf; return {x:s?.x??0,z:s?.z??0}; });
const place = () => p.getAttribute('[data-testid=play-screen]','data-place');
const portals = () => p.$$eval('[data-testid^=portal-]', e=>e.map(x=>x.getAttribute('data-testid')).filter(x=>x!=='portal-prompt'));
async function walkTo(t, reach=1.4, steps=60) {
  let at = await where();
  for (let i=0;i<steps;i++){
    const dx=t.x-at.x, dz=t.z-at.z, L=Math.hypot(dx,dz);
    if (L<=reach) { await p.waitForTimeout(400); return at; }
    const ux=dx/L, uz=dz/L;
    const held=KEYS.filter(k=>k[1]*Math.SQRT1_2*ux+k[2]*Math.SQRT1_2*uz>0.35).map(k=>k[0]);
    if(!held.length) return at;
    for(const k of held) await p.keyboard.down(k);
    await p.waitForTimeout(220);
    for(const k of held) await p.keyboard.up(k);
    await p.waitForTimeout(60);
    at = await where();
  }
  await p.waitForTimeout(400);
  return at;
}
await p.getByTestId('portal-flat-out').click();
await p.waitForTimeout(1600);
console.log('third', await place(), await where());
console.log('to stair ->', await walkTo({x:5.1,z:3.3}, 0.8), await portals());
await p.getByTestId('portal-third-stair-down').click();
await p.waitForTimeout(2200);
console.log('ground', await place(), await where(), await portals());
console.log('to street door ->', await walkTo({x:13.4,z:1.6}, 0.8), await portals());
await p.getByTestId('portal-ground-street').click();
await p.waitForTimeout(3500);
console.log('street', await place(), await where());
await p.screenshot({path:'tools/laneK/probe-street.png'});
console.log('street pos', await where());
async function hold(k,ms){await p.keyboard.down(k);await p.waitForTimeout(ms);await p.keyboard.up(k);await p.waitForTimeout(200);}
for (const key of ['ArrowLeft','ArrowUp','ArrowRight','ArrowDown']) {
  const a=await where(); await hold(key,700); const c=await where();
  console.log('street', key, 'dx', (c.x-a.x).toFixed(2), 'dz', (c.z-a.z).toFixed(2));
}
console.log('after probes', await where());
console.log('walk ->', await walkTo({x:-30.3,z:20.9},1.4,160));
await p.waitForTimeout(500);
await p.waitForTimeout(400);
console.log('counter prompt', await p.$$eval('[data-testid=counter-prompt]', e=>e.map(x=>x.getAttribute('data-venue')+':'+x.getAttribute('data-open'))));
await p.screenshot({path:'tools/laneK/probe-counter.png'});
await p.getByTestId('counter-prompt').click();
await p.waitForTimeout(800);
console.log('keeper', await p.getByTestId('keeper-line').textContent());
console.log('hours', await p.getByTestId('counter-hours').textContent());
const rows = await p.$$eval('[data-testid^=stock-]', e=>e.slice(0,4).map(x=>x.getAttribute('data-testid')));
console.log('rows', rows);
await p.screenshot({path:'tools/laneK/probe-panel.png'});
const first = rows[0];
await p.getByTestId(first).click();
await p.waitForTimeout(500);
console.log('compare', await p.$$eval('[data-testid^=quote-]', e=>e.map(x=>x.textContent)));
console.log('saving', await p.getByTestId('counter-saving').textContent());
console.log('buybtn', await p.getByTestId('counter-buy').textContent());
await p.screenshot({path:'tools/laneK/probe-compare.png'});
const before = await p.evaluate(()=>JSON.parse(localStorage.getItem('roomate.profile.v2')).coinsMinor);
await p.getByTestId('counter-buy').click();
await p.waitForTimeout(900);
const after = await p.evaluate(()=>JSON.parse(localStorage.getItem('roomate.profile.v2')).coinsMinor);
console.log('coins', before, '->', after, 'spent', before-after);
console.log('things', await p.evaluate(()=>localStorage.getItem('roomate.things.v1')));
console.log('said', await p.getByTestId('keeper-line').textContent());
await p.screenshot({path:'tools/laneK/probe-bought.png'});
await b.close();
