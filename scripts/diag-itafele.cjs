// One-off check of the built web app: Tafel <-> Itafele switch, recipes, shops.
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 400, height: 900 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text().slice(0, 200)); });
  await p.goto('http://localhost:8080/'); await p.waitForTimeout(4000);
  const step = async (name, fn) => { try { await fn(); } catch (e) { console.log('STEP FAILED', name, e.message.split('\n')[0]); } };
  const text = async () => (await p.evaluate(() => document.body.innerText)).replace(/\s+/g, ' ');
  const t0 = await text(); console.log('TAFEL header has TAFEL:', /TAFEL/.test(t0), '| has switch:', /ITAFELE/.test(t0));
  await p.screenshot({ path: 'it-1-tafel.png' });
  const dinnerName = async () => p.evaluate(() => { const all = [...document.querySelectorAll('div')].map(d => d.innerText).filter(x => x && /^DINNER/.test(x) && x.length < 160); all.sort((a, b) => a.length - b.length); return all[0] ? all[0].split('\n').slice(0, 2).join(' | ') : null; });
  const tafelDinner = await dinnerName(); console.log('TAFEL dinner:', tafelDinner);
  await p.getByLabel('Itafele, the township edition').click(); await p.waitForTimeout(1500);
  const t1 = await text(); console.log('ITAFELE header:', /ITAFELE/.test(t1.slice(0, 200)), '| page colours:', await p.evaluate(() => [...new Set([...document.querySelectorAll('div')].map(d => getComputedStyle(d).backgroundColor).filter(c => c !== 'rgba(0, 0, 0, 0)'))].slice(0, 6).join(' ')));
  console.log('ITAFELE dinner:', await dinnerName());
  await p.screenshot({ path: 'it-2-itafele-week.png', fullPage: true });
  await p.getByRole('tab', { name: /Groceries/i }).first().click(); await p.waitForTimeout(800);
  const t2 = await text(); console.log('LIST shops:', ['Shoprite', 'Usave', 'Boxer', 'Spaza'].map(x => x + ':' + t2.includes(x)).join(' '), '| no prices yet:', t2.includes('no prices yet'), '| woolies shown:', /Woolies|Woolworths/.test(t2));
  await p.getByLabel(/Spaza shop, no prices yet/).click(); await p.waitForTimeout(600);
  const t3 = await text(); console.log('SPAZA note:', t3.includes("don't have Spaza shop prices yet"));
  await p.screenshot({ path: 'it-3-itafele-list.png', fullPage: true });
  await p.getByRole('tab', { name: /The week/i }).first().click(); await p.waitForTimeout(500);
  await p.getByLabel('Tafel', { exact: true }).click(); await p.waitForTimeout(1200);
  console.log('BACK TO TAFEL dinner same:', (await dinnerName()) === tafelDinner);
  await p.getByRole('tab', { name: /Groceries/i }).first().click(); await p.waitForTimeout(800);
  const t4 = await text(); console.log('TAFEL shops back:', /Checkers/.test(t4) && /Woolies/.test(t4), '| no township:', !/Spaza/.test(t4));
  console.log('ERRORS', JSON.stringify(errs));
  await b.close();
})();
