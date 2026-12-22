// node over.mjs <dist> <runs> [names,...]   Measures what opens over the game. Production build, Flat 3B, day 2 14:00, 390x844, processor slowed 4x.
import { createRequire } from 'node:module';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
const S = '/tmp/claude-0/s/831840337654/scratchpad/map/';
const [dist, runs = '1', only = ''] = process.argv.slice(2);
const PORT = 26809;
const require = createRequire('/home/user/lanes/map/package.json');
const { chromium } = require('@playwright/test');
const T = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.svg': 'image/svg+xml',
  '.json': 'application/json',
  '.woff2': 'font/woff2',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.jpg': 'image/jpeg',
  '.wasm': 'application/wasm',
  '.glb': 'model/gltf-binary',
  '.ktx2': 'image/ktx2',
};
http
  .createServer((q, r) => {
    let f = path.join(S + dist, decodeURIComponent(q.url.split('?')[0]));
    if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) f = path.join(S + dist, 'index.html');
    r.setHeader('content-type', T[path.extname(f)] || 'application/octet-stream');
    r.setHeader('cache-control', 'max-age=3600');
    r.end(fs.readFileSync(f));
  })
  .listen(PORT);
const profile = JSON.stringify({
  name: 'Scrapper',
  characterId: 'boss',
  personality: 'chill',
  created: true,
  coinsMinor: 54000,
  settings: { muted: true, masterVolume: 0, soundVolume: 0, musicVolume: 0, stickSide: 'left' },
  welcome: { done: ['hello'], skipped: true },
  coached: true,
});
const flat = JSON.stringify({
  clock: { day: 2, minuteOfDay: 840 },
  household: {
    balance: 120000,
    cleanliness: 70,
    rentPaidThroughDay: 8,
    choresDone: 0,
    lateFeesMinor: 0,
  },
  needs: { hunger: 70, energy: 70, hygiene: 70, social: 70, sanity: 70 },
  met: ['billpayer', 'freeloader', 'bosslady'],
  daysFed: 0,
});
const init = `(()=>{ if(!localStorage.getItem('roomate.profile.v2')){ localStorage.setItem('roomate.profile.v2',${JSON.stringify(profile)}); localStorage.setItem('roomate.flat.v1',${JSON.stringify(flat)}); }
 const m=window.__m={t0:0,last:0,tasks:[],fr:[],gl:0}; const ch=()=>{m.last=performance.now()}; new MutationObserver(ch).observe(document,{childList:true,subtree:true}); document.addEventListener('load',ch,true);
 document.addEventListener('pointerdown',()=>{ if(m.arm){m.t0=performance.now();m.arm=false;} },true);
 new PerformanceObserver(l=>{for(const e of l.getEntries()) m.tasks.push([e.startTime,e.duration])}).observe({entryTypes:['longtask']});
 const raf=window.requestAnimationFrame.bind(window); let cur=-1; window.requestAnimationFrame=f=>raf(t=>{ const a=performance.now(); try{ return f(t);} finally{ const d=performance.now()-a; if(t!==cur){cur=t;m.fr.push([a,0]); if(m.fr.length>4000)m.fr.shift();} m.fr[m.fr.length-1][1]+=d; } });
 for(const P of [window.WebGL2RenderingContext]) for(const k of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced']){ const o=P.prototype[k]; P.prototype[k]=function(...a){ m.gl++; return o.apply(this,a);} } })();`;
const b = await chromium.launch({
  executablePath: '/opt/pw-browsers/chromium',
  args: [
    '--no-sandbox',
    '--use-gl=angle',
    '--use-angle=swiftshader',
    '--enable-unsafe-swiftshader',
  ],
});
const med = (a) => {
  const s = [...a].sort((x, y) => x - y);
  return s[Math.floor(s.length / 2)];
};
const rows = {};
for (let run = 0; run < +runs; run++) {
  const c = await b.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 1,
    hasTouch: true,
    isMobile: true,
    serviceWorkers: 'block',
  });
  const p = await c.newPage();
  p.on('pageerror', (e) => console.log('PAGEERR', e.message.slice(0, 200)));
  await p.addInitScript(init);
  await p.goto(`http://127.0.0.1:${PORT}/#play`);
  const ready = async () =>
    p.waitForFunction(
      () => {
        const g = document.querySelector('[data-testid=game-reveal]');
        return !g && document.querySelector('[data-testid=phone-key],[data-testid=hud-phone]');
      },
      null,
      { timeout: 240000 },
    );
  const l0 = Date.now();
  await ready().catch(async (e) => {
    console.log(
      'not ready',
      (
        await p.evaluate(() =>
          [...document.querySelectorAll('[data-testid]')].map((e) => e.dataset.testid).join(' '),
        )
      ).slice(0, 900),
    );
    throw e;
  });
  console.log('run', run, 'world ready', Date.now() - l0);
  await p.waitForTimeout(6000);
  const cdp = await c.newCDPSession(p);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  const press = async (sel) => {
    await p.evaluate(() => {
      window.__m.arm = true;
      window.__m.tasks.length = 0;
    });
    if (sel === '!back') {
      await p.evaluate(() => {
        window.__m.t0 = performance.now();
        window.__m.arm = false;
        history.back();
      });
      return;
    }
    const h = p.locator(sel).first();
    await h.dispatchEvent('pointerdown');
    await h.click({ timeout: 30000, force: true });
  };
  const whole = async (sel, limit = 120000) =>
    p.evaluate(
      async ([sel, limit]) => {
        const m = window.__m;
        const start = performance.now();
        for (;;) {
          await new Promise((r) => setTimeout(r, 50));
          const now = performance.now();
          const e = document.querySelector(sel);
          const world = document.querySelector('[data-testid=game-reveal]');
          if (
            e &&
            !world &&
            [...e.querySelectorAll('img')].every((i) => i.complete) &&
            (!e.querySelector('canvas[class*=still]') ||
              e.querySelector('canvas[class*=still]').dataset.painted === 'yes') &&
            now - m.last > 300
          ) {
            await new Promise((r) => setTimeout(r, 0));
            const end = Math.max(m.last, m.t0);
            return {
              ms: Math.round(end - m.t0),
              stall: Math.round(
                Math.max(0, ...m.tasks.filter((t) => t[0] + t[1] > m.t0).map((t) => t[1])),
              ),
              n: m.tasks.length,
            };
          }
          if (now - start > limit) return { ms: -1, stall: -1, e: !!e, world: !!world };
        }
      },
      [sel, limit],
    );
  const behind = async () =>
    p.evaluate(async () => {
      const m = window.__m;
      const g = m.gl,
        a = performance.now(),
        n = m.fr.length;
      m.fr.length = 0;
      await new Promise((r) => setTimeout(r, 3000));
      const f = m.fr.map((x) => x[1]).sort((x, y) => x - y);
      return {
        draws: Math.round((m.gl - g) / 3),
        frames: f.length,
        script: f.length ? +f[Math.floor(f.length / 2)].toFixed(1) : 0,
      };
    });
  const scroll = async (sel) => {
    await p.evaluate(() => {
      window.__m.tasks.length = 0;
    });
    const box = await p.locator(sel).first().boundingBox();
    if (!box) return -1;
    const x = box.x + box.width / 2,
      y = box.y + Math.min(box.height * 0.6, 300);
    await p.mouse.move(x, y);
    for (let i = 0; i < 14; i++) {
      await p.mouse.wheel(0, 60);
      await p.waitForTimeout(40);
    }
    await p.waitForTimeout(800);
    return p.evaluate(() => Math.round(Math.max(0, ...window.__m.tasks.map((t) => t[1]))));
  };
  const put = (n, k, v) => {
    ((rows[n] ??= {})[k] ??= []).push(v);
  };
  const GAME = '[data-testid=phone-key],[data-testid=hud-phone]';
  const list = (await import(S + 'over-list.mjs')).default(GAME);
  for (const o of list) {
    if (only && !only.split(',').includes(o.name)) continue;
    try {
      for (const turn of ['first', 'again']) {
        for (const s of o.via ?? []) {
          await p.locator(s).first().click({ timeout: 60000, force: true });
          await p.waitForTimeout(900);
        }
        await press(o.tap);
        const w = await whole(o.is);
        put(o.name, turn + ' ms', w.ms);
        put(o.name, turn + ' stall', w.stall);
        if (turn === 'first') {
          if (run === 0)
            await p.screenshot({ path: S + `ov-${dist}-${o.name}.png`, timeout: 120000 });
          const h = await behind();
          put(o.name, 'draws/s', h.draws);
          put(o.name, 'script', h.script);
          put(o.name, 'frames', h.frames);
          if (o.scroll) put(o.name, 'scroll stall', await scroll(o.scroll));
        }
        await press(o.shut);
        const z = await whole(o.back ?? GAME);
        put(o.name, turn + ' close ms', z.ms);
        put(o.name, turn + ' close stall', z.stall);
        for (const s of o.out ?? []) {
          await p.locator(s).first().click({ timeout: 60000, force: true });
          await p.waitForTimeout(900);
        }
        await p.waitForTimeout(1500);
      }
      console.log(
        run,
        o.name,
        JSON.stringify(
          Object.fromEntries(Object.entries(rows[o.name]).map(([k, v]) => [k, v.at(-1)])),
        ),
      );
    } catch (e) {
      console.log(run, o.name, 'FAILED', e.message.split('\n')[0]);
      await p.screenshot({ path: S + `ov-fail-${o.name}.png`, timeout: 60000 }).catch(() => {});
      await p.goto(`http://127.0.0.1:${PORT}/#play`);
      await p.reload();
      await ready();
      await p.waitForTimeout(4000);
    }
  }
  await c.close();
}
await b.close();
fs.writeFileSync(S + `over-${dist}.json`, JSON.stringify(rows));
for (const [n, r] of Object.entries(rows))
  console.log(
    n,
    JSON.stringify(Object.fromEntries(Object.entries(r).map(([k, v]) => [k, med(v)]))),
  );
process.exit(0);
