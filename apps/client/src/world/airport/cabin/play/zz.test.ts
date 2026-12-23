import { it } from 'vitest';
import { writeFileSync } from 'node:fs';
import { AIRLINER_CABIN as C, cabinRowZ, cabinSeatX } from '@roomate/content';
import { flightRideAt, flightRideBeats } from '@roomate/sim';
import { flightLens, flightLook, flightShot } from './flightDirector.ts';
import { loadCabin } from './cabinPicture.testkit.ts';
it('count', async () => {
  const cabin = await loadCabin((process.env.WHO ?? 'boss') as any); const out: string[] = []; let n = 0;
  for (const [name, aspect] of [['390x844', 390 / 844], ['360x740', 360 / 740], ['844x390', 844 / 390]] as const) {
    let bad = 0; const per: Record<string, number[][]> = {}; const worst: string[] = []; const agg = { him: [] as number[], gap: [] as number[], plain: [] as number[] };
    for (let row = 0; row < C.rows; row++) for (let seat = 0; seat < 6; seat++) {
      const b = flightRideBeats(row, seat); const cache = new Map<string, any>(); let himS = 0, all = 0, gap = 0, gapMax = 0, plainMax = 0; const line: string[] = [];
      for (let t = b.clicked; t < b.unclicked; t += 0.1) { const f = flightRideAt(t, row, seat); const s = flightShot(f, t, row, seat, aspect); const look = flightLook(s, t, row, seat); const turned = look === null ? 0 : Math.max(-50, Math.min(50, (Math.atan2(look.x - cabinSeatX(seat), look.z - cabinRowZ(row) - C.sitForward) * 180 / Math.PI) * 0.8)); const k = `${s}${turned.toFixed(0)}`; let p = cache.get(k); if (!p) { p = cabin.picture(flightLens(s, f, row, seat, aspect), row, seat, aspect, turned, f.service); cache.set(k, p); n++; (per[s] ??= []).push([p.face, p.plain, p.window]); line.push(`${k} face ${(p.face * 100).toFixed(0)} plain ${(p.plain * 100).toFixed(0)} win ${(p.window * 100).toFixed(0)} him ${(p.him * 100).toFixed(0)} by ${p.behind}`); }
        const him = p.face >= 0.5; const win = p.window >= 0.7 && p.sky >= 0.05; all++; if (him) himS++; if (him || win) gap = 0; else { gap += 0.1; gapMax = Math.max(gapMax, gap); } plainMax = Math.max(plainMax, p.plain); }
      const ok = himS / all >= 0.8 && gapMax < 3 && plainMax <= 0.5; if (!ok) bad++; agg.him.push(himS / all); agg.gap.push(gapMax); agg.plain.push(plainMax); if (!ok || (row === 7 && seat > 2) || (row === 4 && seat < 3)) worst.push(`${ok ? '' : 'MISS '}${row + 1}${'ABCDEF'[seat]} him ${(100 * himS / all).toFixed(0)}% gap ${gapMax.toFixed(1)} plain ${(plainMax * 100).toFixed(0)} | ${line.join(' | ')}`); }
    const st = (v: number[]) => { const q = [...v].sort((a, c) => a - c); return `min ${q[0]!.toFixed(2)} median ${q[q.length >> 1]!.toFixed(2)} max ${q.at(-1)!.toFixed(2)}`; };
    out.push(`== ${name}: ${bad} of ${C.rows * 6} seats miss the bar; him share ${st(agg.him)}; longest without ${st(agg.gap)}; plainest ${st(agg.plain)}`);
    for (const [s, v] of Object.entries(per)) out.push(`  ${s}: face ${st(v.map((q) => q[0]!))}; plain ${st(v.map((q) => q[1]!))}; window ${st(v.map((q) => q[2]!))}`);
    out.push(...worst.map((x) => '    ' + x));
  }
  writeFileSync(`/tmp/claude-0/s/831840337654/scratchpad/ni/count2${process.env.WHO ?? ''}.txt`, out.join('\n') + `\n${n}`);
}, 900000);
