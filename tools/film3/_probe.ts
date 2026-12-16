import { coastTramPose } from '../../packages/sim/src/index.ts';
import { RAIL_REAL_SECONDS_PER_SIM_MINUTE as R } from '../../packages/content/src/index.ts';
console.log('R', R);
let last = '';
for (let m = 1440 + 13 * 60; m < 1440 + 14 * 60; m += 0.05) {
  const s = [0, 1].map((d) => { const p = coastTramPose(d as 0 | 1, m); return `${d}:${p.phase}:${p.frontX.toFixed(0)}`; }).join(' ');
  const key = s.replace(/-?\d+$/g, '').replace(/:-?\d+/g, '');
  if (key !== last) { console.log(m.toFixed(2), s); last = key; }
}
