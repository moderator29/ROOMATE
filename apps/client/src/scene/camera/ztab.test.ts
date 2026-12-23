import { it } from 'vitest';
import { CAMERA_FOLLOW, FLAT_3B, INTERIORS, type InteriorDef } from '@roomate/content';
import { buildObstacles, isWalkable, findPath, navGridFor } from '@roomate/sim';
import { UPRIGHT, Walk, type Frame } from './walkThrough.testkit.ts';
for (const p of (process.env['TUNE'] ?? '').split(',').filter(Boolean)) { const [k, v] = p.split('='); const path = k!.split('.'); let o = CAMERA_FOLLOW as unknown as Record<string, unknown>; for (const q of path.slice(0, -1)) o = o[q] as Record<string, unknown>; o[path.at(-1)!] = Number(v); }
const D = Math.PI / 180;
interface B { x: number; z: number; resting: boolean }
const BALLS = [[1.18, 0.28], [0.85, 0.27], [0.55, 0.26]] as const;
type V = [number, number, number];
/** how far along a ray (unit d) somebody is, or null */
function hits(o: V, d: V, long: number, bodies: readonly B[]): number | null {
  let best: number | null = null;
  for (const b of bodies) for (const [y, r] of BALLS) {
    const [cx, cy, cz] = [b.x - o[0], y - o[1], b.z - o[2]]; const t = cx * d[0] + cy * d[1] + cz * d[2];
    if (t <= 0.02 || t >= long) continue; const q = cx * cx + cy * cy + cz * cz - t * t; if (q > r * r) continue; const at = t - Math.sqrt(r * r - q); if (best === null || at < best) best = at; }
  return best;
}
function look(w: Walk, asp: number, bodies: readonly B[]) {
  const { eye, look: l, fov, x, z } = w.lens; const o: V = [eye.x, eye.y, eye.z]; const flat = Math.hypot(l.x - eye.x, l.z - eye.z); const [ux, uz] = [(l.x - eye.x) / flat, (l.z - eye.z) / flat]; const pitch = Math.atan2(eye.y - l.y, flat); const tall = Math.tan(fov * D / 2);
  const f: V = [ux * Math.cos(pitch), -Math.sin(pitch), uz * Math.cos(pitch)], r: V = [-uz, 0, ux], up: V = [ux * Math.sin(pitch), Math.cos(pitch), uz * Math.sin(pitch)];
  const far = Math.hypot(x - eye.x, z - eye.z) || 1; const [sx, sz] = [(z - eye.z) / far, -(x - eye.x) / far]; let cov = 0, all = 0;
  for (let y = 0.1; y < 1.35; y += 0.2) for (const a of [-0.28, 0, 0.28]) { all += 1; const p: V = [x + sx * a - eye.x, y - eye.y, z + sz * a - eye.z]; const m = Math.hypot(...p); if (hits(o, [p[0] / m, p[1] / m, p[2] / m], m - 0.3, bodies) !== null) cov += 1; }
  let hair = 0, n = 0; for (let i = 0; i < 9; i += 1) for (let j = 0; j < 8; j += 1) { const u = ((i + 0.5) / 9 * 2 - 1) * tall * asp, v = -((j + 0.5) / 8) * tall; n += 1; const d: V = [f[0] + r[0] * u + up[0] * v, f[1] + up[1] * v, f[2] + r[2] * u + up[2] * v]; const m = Math.hypot(...d); const t = hits(o, [d[0] / m, d[1] / m, d[2] / m], 1.1, bodies); if (t !== null) hair += 1; }
  return { cov: cov / all, hair: hair / n };
}
function snap(place: InteriorDef, rt: [number, number][]): [number, number][] {
  const obs = buildObstacles(place); const out: [number, number][] = [];
  for (const [x, z] of rt) { let got: [number, number] | null = null; for (let r = 0; r < 2 && !got; r += 0.05) for (let a = 0; a < 360 && !got; a += 20) { const q: [number, number] = [x + r * Math.sin(a * D), z + r * Math.cos(a * D)]; if (!isWalkable(q[0], q[1], 0.36, obs)) continue; const l = out.at(-1); if (l && findPath(navGridFor(place), { x: l[0], z: l[1] }, { x: q[0], z: q[1] }).length === 0) continue; got = q; } if (got) out.push(got); }
  return out; }
const run = (a: number[], pred: (v: number) => boolean) => { let m = 0, r = 0; for (const v of a) { r = pred(v) ? r + 1 : 0; m = Math.max(m, r); } return m / 60; };
const L = INTERIORS as Record<string, InteriorDef>;
const lark = Object.values(L).find((p) => p.id === 'larkhill-duplex-ground')!, glass = Object.values(L).find((p) => p.id === 'glasshouse')!;
const PL: [InteriorDef, B[], [number, number][][]][] = [
  [FLAT_3B, [[6.75, 2.475], [7.95, 2.475], [6.75, 3.765], [7.95, 3.765]].map(([x, z]) => ({ x: x!, z: z!, resting: true })), [
    [[5.2, 5.4], [8.7, 5.4], [9.2, 4.6], [12, 4.6]], [[9.2, 4.6], [5.6, 4.8], [5.6, 1.6], [9, 1.4]], [[8.9, 1.6], [8.9, 5], [6, 5]], [[5.9, 1.5], [5.9, 5], [9, 5]], [[6, 5.2], [7.35, 4.6], [9, 4.6]]]],
  [lark, [[4.15, 6.05], [4.85, 6.05], [5.55, 6.05], [4.15, 7.55], [4.85, 7.55], [5.55, 7.55]].map(([x, z]) => ({ x: x!, z: z!, resting: true })), [
    [[3.3, 5.2], [6.4, 5.2], [6.5, 8.2]], [[6.5, 8.3], [3.5, 8.3], [3.3, 5.2]], [[8, 5.4], [3.4, 5.3], [3.4, 8.2]], [[6.4, 5.2], [3.4, 5.2]]]],
  [glass, [[7.45, 1.85], [8.55, 1.85], [7.45, 3.35], [8.55, 3.35]].map(([x, z]) => ({ x: x!, z: z!, resting: true })), [
    [[6.4, 4.2], [9.9, 4.2], [9.9, 1.2]], [[9.8, 4.3], [6.6, 4.2]], [[9.8, 1.1], [9.8, 4.3], [6.6, 4.2]]]]];
it('t', () => { const out: string[] = []; const E = process.env['EACH'];
  for (const [nm, asp] of [['up', UPRIGHT], ['small', 360 / 740], ['wide', 844 / 390]] as const) if ((process.env['SIZES'] ?? 'up,wide').includes(nm)) for (const [place, seats, routes] of PL) for (const who of ['all', 'two'] as const) {
    const bodies = who === 'all' ? seats : seats.filter((_, i) => i % 2 === (seats.length === 6 ? 0 : 1)); let cM = 0, cBad = 0, hM = 0, hBad = 0, vy = 0, frames = 0, bob = 0, hiS = 0, big = 0; const bad: string[] = [];
    routes.forEach((rt, ri) => { for (const back of [false, true]) for (const runs of [false, true]) { const pts = snap(place, back ? [...rt].reverse() : rt); if (pts.length < 2) { bad.push(`NONE ${ri} ${JSON.stringify(pts)}`); continue; } const w = new Walk(place, { x: pts[0]![0], z: pts[0]![1], facing: Math.atan2(pts[1]![0] - pts[0]![0], pts[1]![1] - pts[0]![1]) }, asp); 
      const cov: number[] = [], hair: number[] = [], ys: number[] = []; const orig = w.frame.bind(w); w.frame = (i, h) => { orig(i, h); const q = look(w, asp, bodies); cov.push(q.cov); hair.push(q.hair); ys.push(w.lens.eye.y); };
      w.stand(0.8, bodies); const s = cov.length; for (const [x, z] of pts.slice(1)) if (!w.to(x, z, runs, bodies)) bad.push(`STUCK ${ri}`); w.stand(1, bodies); w.done();
      const c = cov.slice(s), h = hair.slice(s), y = ys.slice(s); frames += c.length; const cr = run(c, (v) => v > 1 / 3), hr = run(h, (v) => v > 0.06); cM = Math.max(cM, cr); hM = Math.max(hM, hr); cBad += c.filter((v) => v > 1 / 3).length; hBad += h.filter((v) => v > 0.06).length;
      let dir = 0, ext = y[0]!; for (let i = 1; i < y.length; i += 1) { vy = Math.max(vy, Math.abs(y[i]! - y[i - 1]!) * 60); if (dir >= 0 && y[i]! < ext - 0.08) { if (dir > 0) bob += 1; dir = -1; ext = y[i]!; } else if (dir <= 0 && y[i]! > ext + 0.08) { if (dir < 0) bob += 1; dir = 1; ext = y[i]!; } else ext = dir >= 0 ? Math.max(ext, y[i]!) : Math.min(ext, y[i]!); }
      hiS = Math.max(hiS, ...y); big += w.frames.slice(s).filter((f: Frame) => f.share > 0.5).length; if (E) bad.push(`${ri}${back ? 'b' : ''}${runs ? 'r' : 'w'} cov ${cr.toFixed(2)} hair ${hr.toFixed(2)}`); } });
    out.push(`T ${nm.padEnd(5)} ${place.id.slice(0, 9)} ${who} | covered>1/3 ${(100 * cBad / frames).toFixed(1)}% longest ${cM.toFixed(2)} | hair low ${(100 * hBad / frames).toFixed(1)}% longest ${hM.toFixed(2)} | height speed ${vy.toFixed(1)} m/s highest ${hiS.toFixed(2)} turns up/down ${bob} | too big ${(100 * big / frames).toFixed(1)}% ${bad.join('; ')}`); }
  if (process.env['SUM']) { const f = (r: RegExp) => { const v = out.map((l) => Number(r.exec(l)?.[1] ?? 0)); return [v.reduce((a, b) => a + b, 0) / v.length, Math.max(...v)]; }; console.log('T SUM covered mean %' + f(/1\/3 ([\d.]+)%/)[0]!.toFixed(1) + ' longest ' + f(/1\/3 [\d.]+% longest ([\d.]+)/)[1] + ' | hair ' + f(/low ([\d.]+)%/)[0]!.toFixed(1) + ' longest ' + f(/low [\d.]+% longest ([\d.]+)/)[1] + ' | speed ' + f(/speed ([\d.]+)/)[1] + ' bobs ' + (f(/down (\d+)/)[0]! * out.length) + ' big ' + f(/big ([\d.]+)/)[0]!.toFixed(1)); return; }
  console.log(out.join('\n')); }, 200000);
