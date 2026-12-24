import { flag, launch, seedScript } from './browser.ts';
import { COUNTER } from './glCounter.ts';
import { BUFFERS } from './pixelCounter.ts';
const b = await launch();
const c = await b.newContext({
  viewport: { width: 390, height: 844 },
  hasTouch: true,
  isMobile: true,
});
const p = await c.newPage();
p.on('pageerror', (e) => {
  console.log('ERR', e.message);
});
await p.addInitScript(COUNTER);
await p.addInitScript(BUFFERS);
await p.addInitScript(seedScript('medium'));
await p.addInitScript(`window.__fr=[];(()=>{let calls=0,tris=0,up=0;const c=window.__frameCost;c.dry=true;c.on=true;
let last=performance.now();const f=()=>{const n=performance.now();const l=c.log.at(-1)??[0,0];if(l[0]>0)window.__fr.push([Math.round(n),Math.round(n-last),l[0],Math.round(l[1]),Math.round(c.upload/1024),c.blits,Object.entries(c.passes).map(([k,v])=>k+':'+v.calls+'/'+Math.round(v.tris/1000)+'k').join(' ')]);c.upload=0;c.blits=0;c.passes={};c.log=[];last=n;requestAnimationFrame(f)};requestAnimationFrame(f)})()`);
await p.goto(`${flag('base-url')}/?${flag('query')}&debug=1#play`, { timeout: 120000 });
await p.waitForFunction('window.__roomateBudget !== undefined', undefined, { timeout: 120000 });
const t = await p.evaluate<number>('performance.now()');
await p.waitForTimeout(8000);
for (const k of ['w', 'd', 'w', 'a', 's', 'w']) {
  await p.keyboard.down(k);
  await p.waitForTimeout(6000);
  await p.keyboard.up(k);
}
const fr =
  await p.evaluate<[number, number, number, number, number, number, string][]>('window.__fr');
const seen = fr.filter((f) => f[0] > t);
const mid = (i: number): number =>
  seen.map((f) => Number(f[i])).sort((x, y) => x - y)[seen.length >> 1] ?? 0;
console.log(
  'frames',
  seen.length,
  'middle ms',
  mid(1),
  'calls',
  mid(2),
  'tris',
  mid(3),
  'upKB',
  mid(4),
);
console.log('MOST TRIS');
for (const f of [...seen].sort((x, y) => y[3] - x[3]).slice(0, 14))
  console.log(f[0] - Math.round(t), f.slice(1, 6).join(' '), f[6].slice(0, 260));
console.log('MOST UPLOAD');
for (const f of [...seen].sort((x, y) => y[4] - x[4]).slice(0, 10))
  console.log(f[0] - Math.round(t), f.slice(1, 6).join(' '));
console.log('LONGEST');
for (const f of [...seen].sort((x, y) => y[1] - x[1]).slice(0, 14))
  console.log(f[0] - Math.round(t), f.slice(1, 6).join(' '));
await b.close();
