/* Work in progress, on hold: films the cooking game by stepping its own rules. Run under the render lock with OUT set. */
import { writeFileSync, mkdirSync } from 'node:fs';
import { launch, seedScript } from '../perf/browser.ts';
const S = process.env['OUT'] ?? 'raw';
const [,,W='390',H='844',D='1',WHAT='look']=process.argv; mkdirSync(S,{recursive:true});
const t0=Date.now(); const say=(...a:unknown[])=>console.log(((Date.now()-t0)/1000).toFixed(0),...a);
const b=await launch(); const p=await b.newPage({viewport:{width:+W,height:+H},deviceScaleFactor:+D});
p.on('pageerror',e=>say('page',e.message.slice(0,160))); await p.addInitScript({content:seedScript('high')});
await p.addInitScript(()=>{(globalThis as any).__name=(f:any)=>f;});
await p.goto('http://localhost:20877/?debug=1&larder=cooker#larder');
await p.getByTestId('larder-screen').waitFor({timeout:60000}); say('larder');
await p.getByTestId('larder-tab-list').click();const ids=await p.locator('[data-testid^="buy-item-"]').evaluateAll(a=>a.map(x=>x.getAttribute('data-testid')));say(ids.join(' ').replaceAll('buy-item-',''));
const want=(process.argv[6]??'').split(',').filter(Boolean);for(const [tag,n] of [['starch',1],['veg',3],['flavour',1]] as const){await p.getByTestId('larder-tab-list').click();const f=p.getByTestId('buy-'+tag).locator('[data-testid^="buy-item-"]');for(let i=0;i<n;i++){const id=tag==='veg'?want[i]:undefined;const by=id?p.getByTestId('buy-item-'+id).first():null;if(by&&await by.count())await by.click();else await f.nth(tag==='veg'?i:0).click();}}
await p.getByTestId('larder-tab-stock').click(); await p.getByTestId('larder-putaway-all').click(); await p.waitForTimeout(400);
await p.getByTestId('larder-tab-cook').click(); await p.getByTestId('cook-pot-of-plenty').click({timeout:15000}); say('cook');
await p.getByTestId('cooking-start').click({timeout:90000}); say('lit'); await p.waitForTimeout(1500);
const info=await p.evaluate(()=>{const h=(window as any).gameHandle;h.playing=false;const r=h.run.rules;let s=h.run.state;const B=[38,36,33];const lead=[60,150,140];
 const keep:any[]=[];let a=0;
 const go=(stir:boolean,s0:any,n:number,take:number[])=>{let s=s0;const out:any[]=[];let ang=0;for(let i=0;i<n;i++){const board=s.load<s.board.length;let taps=0,x=0,y=0;if(board){const L=lead[s.load]??140,b=B[s.load]??33;const into=(s.loadTick-L)/b;const next=(s.lastCut??0)+1;if(into>=next-0.02&&into<s.board[s.load].length+0.5)taps=1;}
   if(stir&&!taps){ang+=0.035;const k=Math.sin(i/70)*0.4+0.5;x=Math.cos(ang)*k;y=Math.sin(ang)*k;}
   s=r.step(s,{x:Math.round(x*100),y:Math.round(y*100),acts:0,tap:taps>0,act:false,press:taps>0});if(take.includes(i))out.push(s);}return out;};
 (window as any).__go=go;(window as any).__s0=s;
 const one=go(true,s,900,[899])[0];
 return {keys:Object.keys(s),board:s.board,step:String(r.step).slice(0,200),one:{load:one.load,tick:one.tick,n:one.pieces.length,done:one.pieces.map((q:any)=>+q.done.toFixed(2)),over:one.pieces.filter((q:any)=>q.over).length,phase:one.phase}};});
say(JSON.stringify(info));
await p.addStyleTag({content:'body *:not(:has(canvas)):not(canvas){visibility:hidden!important}'});
const show=async(name:string,stir:boolean,at:number)=>{const d=await p.evaluate(([stir,at])=>{const w=window as any;const h=w.gameHandle;const s=w.__go(stir,w.__s0,(at as number)+1,[at])[0];h.run.state=s;return {n:s.pieces.length,load:s.load,done:s.pieces.map((q:any)=>+q.done.toFixed(2)),x:s.pieces.slice(0,3).map((q:any)=>[q.x|0,q.y|0])}},[stir,at] as const);await p.waitForTimeout(WHAT==='look'?2600:1500);await p.screenshot({path:`${S}/${name}.png`});say(name,JSON.stringify(d));};
if(WHAT==='look'){for(const [n,st,at] of [['s-0',true,1000],['s-1',true,1450],['l-1',false,1450],['l-2',false,2060]] as const)await show(n,st,at);}
await b.close();
