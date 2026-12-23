import { it } from 'vitest';
import { appendFileSync, writeFileSync } from 'node:fs';
import { AIRLINER_CABIN as C, cabinRowZ, cabinSeatX } from '@roomate/content';
import { loadCabin } from './cabinPicture.testkit.ts';
const OUT = '/tmp/claude-0/s/831840337654/scratchpad/ni/search4.txt';
it('s', async () => {
  writeFileSync(OUT, '');
  const who = ['boss', 'freeloader', 'nightowl', 'rider', 'caretaker', 'meterreader', 'influencer'];
  const cabins = await Promise.all(who.map((w) => loadCabin(w as any)));
  for (const aspect of [390 / 844, 844 / 390]) for (const wall of [false, true]) for (const seat of [0, 1, 2]) {
    const rows = wall ? [0, 4] : [2, 8, 12, 17]; const x = cabinSeatX(seat);
    const res: { n: string; f: number[]; p: number }[] = [];
    for (const y of [1.2, 1.3, 1.4, 1.5]) for (const ah of wall ? [0.35] : [0.4, 0.55, 0.7]) for (const ac of [-0.6, -0.3, 0, 0.3, 0.6, 0.9]) for (const fr of [0.7, 0.95]) {
      if (Math.abs(x - ac) > 1.45) continue;
      const f = cabins.map(() => 9); let p = 0;
      for (const r of rows) { const z = cabinRowZ(r) + C.sitForward; const eye = [x - ac, y, z + ah] as const, at = [x, 0.86, z + 0.05] as const;
        const far = Math.hypot(eye[0] - at[0], eye[1] - at[1], eye[2] - at[2]); const fov = Math.min(80, 2 * Math.atan(fr / 2 / far * Math.max(1.15, 1 / Math.max(aspect, 0.6))) * 180 / Math.PI);
        cabins.forEach((c, i) => { const q = c.picture({ eye, at, fov }, r, seat, aspect, ac >= 0 ? -15 : 15); f[i] = Math.min(f[i]!, q.face); p = Math.max(p, q.plain); }); if (p > 0.6) break; }
      if (p <= 0.6) res.push({ n: `y${y} a${ah} x${ac} m${fr}`, f, p });
    }
    const four = (q: { f: number[] }) => Math.min(...q.f.slice(0, 3)) + 0.5 * (q.f[3]! + q.f[4]! + q.f[5]! + q.f[6]!) / 4;
    for (const side of [1, -1]) { const top = res.filter((q) => q.p <= 0.47 && (side > 0 ? /x0\.[369]/ : /x(-|0 )/).test(q.n)).sort((a, b) => four(b) - four(a)).slice(0, 5);
      appendFileSync(OUT, `${aspect.toFixed(2)} wall ${wall} seat ${'ABC'[seat]} side ${side}\n` + top.map((q) => `   ${q.n} plain ${q.p.toFixed(2)} face ${q.f.map((v) => v.toFixed(2)).join(' ')}`).join('\n') + '\n'); }
  }
}, 1800000);
