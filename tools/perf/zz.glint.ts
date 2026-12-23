import { writeFileSync } from 'node:fs';
import { SEED_PLACES } from '../../packages/content/src/index.ts';
import { launch } from './browser.ts';
/* places: "ending|x,z,deg|camx,camy,camz" comma-free list split by ';' ; spots optional */
const [, , out = '', base = '', words = '', hours = '14', tag = 'g', variants = ''] = process.argv;
const all = SEED_PLACES as readonly { id: string; arrival?: { x: number; z: number; facing: number } }[];
const PROFILE = { name: 'Maple', characterId: 'boss', personality: 'chill', created: true, coinsMinor: 400_000, settings: { muted: true, quality: 'medium', reducedMotion: false, haptics: false }, welcome: { done: [], skipped: true }, coached: true };
const browser = await launch();
const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
page.on('pageerror', (e) => console.log('ERR', e.message));
await page.addInitScript(`localStorage.setItem('roomate.profile.v2', ${JSON.stringify(JSON.stringify(PROFILE))})`);
await page.goto(`${base}/?debug=1&hour=${hours}#play`);
const t0 = Date.now(); const ready = () => page.waitForFunction(`(() => { const p = window.__roomatePerf; return p && p.worldStage === 'ready' && window.__stack && window.__stack.gl.domElement.isConnected && document.querySelector('[data-testid="game-reveal"]') === null; })()`, undefined, { timeout: 60000, polling: 200 });
await ready(); console.log('up', Date.now() - t0, await page.evaluate("import('/src/world/place/placeStore.ts').then((m) => JSON.stringify(m.usePlace.getState().here ?? Object.keys(m.usePlace.getState())))"));
for (const item of words.split(';')) {
  const [word = '', spot, cam] = item.split('|');
  const place = all.find((p) => p.id.endsWith(word)); if (!place) { console.log(word, 'no such place'); continue; }
  const s = spot ? spot.split(',').map(Number) : null;
  const at = s ? { x: s[0], z: s[1], facing: (s[2]! * Math.PI) / 180 } : (place.arrival ?? { x: 0, z: 0, facing: 0 });
  await page.evaluate(`import('/src/world/place/placeStore.ts').then((m) => m.usePlace.getState().placeAt(${JSON.stringify(place.id)}, ${JSON.stringify(at)}))`);
  try { await page.waitForTimeout(2500); await ready(); await page.waitForTimeout(3000); } catch (e) { console.log(word, 'did not open', String(e).slice(0, 200), JSON.stringify(await page.evaluate('({ s: (window.__roomatePerf || {}).worldStage, k: !!window.__stack, r: !!document.querySelector(\'[data-testid="game-reveal"]\'), t: document.body.innerText.slice(0, 200) })'))); writeFileSync(out + '/fail.png', await page.screenshot()); continue; }
  const got = (await page.evaluate(`(async () => {
    const { made, glow, gl, scene, camera, get } = window.__stack; get().setFrameloop('never'); await new Promise((r) => setTimeout(r, 200));
    const half = (b) => { const e = (b >> 10) & 31, f = b & 1023; return e === 0 ? 2 ** -14 * (f / 1024) : 2 ** (e - 15) * (1 + f / 1024); };
    const cam = ${JSON.stringify(cam && cam.includes(',') ? cam.split(',').map(Number) : null)}, him = ${JSON.stringify([at.x, at.z])};
    if (${JSON.stringify(cam)} === 'sun' || ${JSON.stringify(cam)} === 'lamp') {
      const ls = []; scene.traverse((o) => { if (o.isLight && (${JSON.stringify(cam)} === 'sun' ? o.isDirectionalLight : o.isPointLight) && o.intensity > 0.01) ls.push(o); });
      const V = camera.position.clone(), W = camera.position.clone(); const P = { x: him[0], z: him[1] };
      const near = (l) => { l.getWorldPosition(V); return Math.hypot(V.x - P.x, V.z - P.z); };
      const l = ls.sort((a, b) => a.isPointLight ? near(a) / a.intensity - near(b) / b.intensity : b.intensity - a.intensity)[0];
      if (l) { l.getWorldPosition(V); if (l.isDirectionalLight) { l.target.getWorldPosition(W); V.sub(W); if (l.shadow) l.shadow.intensity = 0; } else { P.x = V.x + 1.2; P.z = V.z + 1.2; V.set(-1.2, V.y, -1.2); }
        const k = 1.1 / V.y; camera.position.set(P.x - V.x * k, 1.1, P.z - V.z * k); camera.lookAt(P.x, 0, P.z); camera.updateMatrixWorld(true); }
    } else if (cam) { camera.position.set(cam[0], cam[1], cam[2]); camera.lookAt(him[0], 0.75, him[1]); camera.updateMatrixWorld(true); }
    window.__white ??= (await import('/src/scene/props/houseFamily.ts')).WHITE; const floors = []; const lights = []; scene.traverse((o) => { if (o.isLight && o.visible) lights.push(o);
      if (o.isMesh && o.material && o.material.isMeshStandardMaterial && o.geometry.attributes.position && o.geometry.attributes.position.count % 4 === 0) { const p = o.geometry.attributes.position; let flat = Math.abs(p.getY(0) - 0.001) < 1e-6; for (let i = 0; i < p.count && flat; i++) flat = Math.abs(p.getY(i) - 0.001) < 1e-6; if (flat) floors.push(o); } });
    const lum = () => { const b = made.inputBuffer, w = b.width, h = b.height, raw = new Uint16Array(w * h * 4); gl.readRenderTargetPixels(b, 0, 0, w, h, raw); const L = new Float32Array(w * h); for (let i = 0; i < w * h; i++) L[i] = half(raw[i*4])*.2126+half(raw[i*4+1])*.7152+half(raw[i*4+2])*.0722; return L; };
    const pics = {}; const shot = (n) => { made.render(0); made.render(0); if (n) pics[n] = gl.domElement.toDataURL(); return lum(); };
    const A = shot('as-it-is'); floors.forEach((f) => f.visible = false); const B = shot(); floors.forEach((f) => f.visible = true);
    const mask = []; for (let i = 0; i < A.length; i++) if (Math.abs(A[i] - B[i]) > 1e-3) mask.push(i);
    const say = (L) => { const v = mask.map((i) => L[i]).sort((a, b) => a - b); const q = (p) => v.length ? +v[Math.floor(p * (v.length - 1))].toFixed(3) : 0; return 'floor med ' + q(.5) + ' p90 ' + q(.9) + ' p99 ' + q(.99) + ' max ' + q(1) + ' over .92 ' + (v.filter((x) => x > .92).length / A.length * 100).toFixed(2) + '% of picture'; };
    const res = { 'as it is': say(A) };
    const suns = lights.filter((l) => l.isDirectionalLight);
    const run = (n, on, off) => { on(); res[n] = say(shot(n.replaceAll(' ', '-'))); off(); };
    const want = ${JSON.stringify(variants)}.split(',');
    for (const v of want) {
      if (v === 'sun off') { const k = suns.map((s) => s.intensity); run(v, () => suns.forEach((s) => s.intensity = 0), () => suns.forEach((s, i) => s.intensity = k[i])); }
      if (v === 'lamps off') { const ls = lights.filter((l) => l.isPointLight || l.isSpotLight || l.isRectAreaLight); const k = ls.map((s) => s.intensity); run(v, () => ls.forEach((s) => s.intensity = 0), () => ls.forEach((s, i) => s.intensity = k[i])); }
      if (v === 'reflection off') { const k = floors.map((f) => f.material.envMapIntensity), e = scene.environmentIntensity; run(v, () => { floors.forEach((f) => f.material.envMapIntensity = 0); }, () => floors.forEach((f, i) => f.material.envMapIntensity = k[i])); }
      if (v === 'bloom off') { const k = glow.intensity; run(v, () => glow.intensity = 0, () => glow.intensity = k); }
      if (v.startsWith('scale ')) { const n = Number(v.slice(6)); const k = floors.map((f) => f.material.roughness); run(v, () => floors.forEach((f, i) => f.material.roughness = k[i] * n), () => floors.forEach((f, i) => f.material.roughness = k[i])); }
      if (v.startsWith('even ')) { const n = Number(v.slice(5)); const k = floors.map((f) => [f.material.roughness, f.material.roughnessMap]); const T = floors.map((f) => f.material.roughnessMap && window.__white); run(v, () => floors.forEach((f) => { f.material.roughness = n; if (f.material.roughnessMap) f.material.roughnessMap = window.__white; }), () => floors.forEach((f, i) => { f.material.roughness = k[i][0]; f.material.roughnessMap = k[i][1]; })); }
      if (v.startsWith('normal ')) { const n = Number(v.slice(7)); const k = floors.map((f) => f.material.normalScale.x); run(v, () => floors.forEach((f) => f.material.normalScale.set(n, n)), () => floors.forEach((f, i) => f.material.normalScale.set(k[i], k[i]))); }
    }
    get().setFrameloop('always');
    return { pics, res, th: glow.luminancePass.fullscreenMaterial.threshold, glowI: glow.intensity, cam: camera.position.toArray().map((n) => +n.toFixed(2)), suns: suns.map((s) => [+s.intensity.toFixed(2), s.color.getHexString(), s.position.toArray().map((n) => +n.toFixed(1)), s.target.position.toArray().map((n) => +n.toFixed(1))]), lights: lights.map((l) => l.type + ' ' + l.intensity.toFixed(2)), floors: floors.map((f) => ({ r: +f.material.roughness.toFixed(2), map: !!f.material.roughnessMap, env: +f.material.envMapIntensity.toFixed(3), w: f.geometry.boundingSphere && +f.geometry.boundingSphere.radius.toFixed(1) })) };
  })()`)) as { pics: Record<string, string>; res: Record<string, string> };
  for (const [n, u] of Object.entries(got.pics)) writeFileSync(`${out}/${tag}-${word.replaceAll('/', '_')}-${hours}${cam && !cam.includes(',') ? '-' + cam : ''}-${n}.png`, Buffer.from(u.split(',')[1]!, 'base64'));
  console.log('##', word, cam ?? 'own', 'hour', hours, JSON.stringify({ ...got, pics: undefined, res: undefined })); for (const [n, r] of Object.entries(got.res)) console.log('  ', n.padEnd(16), r);
}
await browser.close();
