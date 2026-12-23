import * as H from '../../packages/content/src/city/hospital.ts';
const f=(n:number)=>Math.round(n*100)/100;
for (const [k,v] of Object.entries(H)) { const i=v as any; if (i && i.objects) { console.log(k, JSON.stringify({size:i.size,w:i.width,d:i.depth,h:i.height,keys:Object.keys(i)})); for (const w of i.walls??[]) console.log(' wall',JSON.stringify(w).slice(0,230)); for (const o of i.objects) console.log(' ',JSON.stringify(o).slice(0,170)); } }
