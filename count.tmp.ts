import { FLAT_3B } from './packages/content/src/index.js';
import { BUILDERS } from './apps/client/src/scene/props/registry.ts';

const keys = new Map<string, number>();
let parts = 0;
for (const o of FLAT_3B.objects) {
  for (const p of BUILDERS[o.kind](o)) {
    if (p.node) continue;
    parts += 1;
    const k = `${p.surface ?? 'solid'}|${p.colour}|${p.opacity ?? 1}`;
    keys.set(k, (keys.get(k) ?? 0) + 1);
  }
}
console.log('prop parts', parts, 'prop material groups', keys.size);
for (const [k, n] of [...keys].sort((a, b) => b[1] - a[1])) console.log(String(n).padStart(4), k);
