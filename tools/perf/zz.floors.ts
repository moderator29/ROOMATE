import * as C from '../../packages/content/src/index.ts';
const c = C as any;
for (const [k, def] of Object.entries(c.INTERIORS) as any) {
 const st = def.style ? (typeof def.style === 'string' ? c.INTERIOR_STYLES[def.style] : def.style) : def.shell?.style ? (c.INTERIOR_STYLES[def.shell.style] ?? def.shell.style) : undefined;
 const s = st?.floors ? [...new Set(def.rooms.map((r: any) => c.floorSurfaceOf(st, r)))] : ['? ' + JSON.stringify(def.style ?? def.shell?.style)];
 const l = def.light ?? def.shell?.light;
 console.log(k.split('/').slice(-2).join('/').padEnd(34), def.light ? 'light' : '-', def.shell ? 'shell' : '-', l ? 'day ' + l.day?.key.intensity + ' from ' + l.day?.key.from + ' eve ' + l.evening?.key.intensity : '', '|', s.join()); }
