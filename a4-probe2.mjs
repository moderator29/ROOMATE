import { chromium } from '@playwright/test';
const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox'] });
const c1 = await b.newContext(); const c2 = await b.newContext();
const p1 = await c1.newPage(); const p2 = await c2.newPage();
for (const [n,p] of [['p1',p1],['p2',p2]]) {
  p.on('response', async r => { if (r.url().includes('matchmake')) console.log(n,'HTTP',r.status(),r.url(), (await r.text()).slice(0,300)); });
}
await p1.goto('http://localhost:5174/net.html?debug=1');
await p1.getByTestId('join-name').fill('Ada');
await p1.getByTestId('play').click();
await p1.waitForTimeout(4000);
const code = new URL(p1.url()).searchParams.get('flat');
console.log('code', code);
await p2.goto(`http://localhost:5174/net.html?flat=${code}&debug=1`);
await p2.getByTestId('join-name').fill('Bo');
await p2.getByTestId('play').click();
await p2.waitForTimeout(5000);
console.log('p1', await p1.getByTestId('flat-count').textContent(), '| p2', await p2.getByTestId('flat-count').textContent());
await b.close();
