// One-off check of the built web app after the review fixes.
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 400, height: 900 } }); const p = await ctx.newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  const text = async () => (await p.evaluate(() => document.body.innerText)).replace(/\s+/g, ' ');
  const meal = async slot => p.evaluate(sl => { const all = [...document.querySelectorAll('div')].map(d => d.innerText).filter(x => x && new RegExp('^' + sl + '\\s*\\n').test(x) && x.split('\n').filter(Boolean).length >= 2 && x.length < 200); all.sort((a, c) => a.length - c.length); return all[0] ? all[0].split('\n').filter(Boolean)[1] : null; }, slot);
  const tab = async n => { await p.getByRole('tab', { name: n }).first().click(); await p.waitForTimeout(700); };
  const step = async (name, fn) => { try { await fn(); } catch (e) { console.log('STEP FAILED', name, e.message.split('\n')[0]); } };
  await p.goto('http://localhost:8080/'); await p.waitForTimeout(4000);

  // 1. Same-edition shared week persists through a reload
  await step('share', async () => {
    await p.getByRole('button', { name: /^Share$/i }).first().click(); await p.waitForTimeout(600);
    const link = (await text()).match(/https:\/\/meal-planner-sa\.web\.app\/#w=[0-9a-z_-]+/)[0];
    await p.keyboard.press('Escape'); await p.goto('about:blank');
    // Another week first, so we can tell the shared one apart
    await p.goto('http://localhost:8080/'); await p.waitForTimeout(3000);
    await p.getByRole('button', { name: /Plan a new week/i }).first().click(); await p.waitForTimeout(1500);
    const sharedDinner = await (async () => { await p.goto('about:blank'); await p.goto(link.replace('https://meal-planner-sa.web.app', 'http://localhost:8080')); await p.waitForTimeout(3500); await p.getByRole('button', { name: /Use this week/i }).click(); await p.waitForTimeout(1200); return meal('DINNER'); })();
    await p.reload(); await p.waitForTimeout(3500);
    console.log('SHARED kept after reload:', (await meal('DINNER')) === sharedDinner, '|', sharedDinner);
  });

  // 2. Diet changed in Itafele re-plans Tafel's week on the way back
  await step('diet', async () => {
    await p.getByLabel('Itafele, the township edition').click(); await p.waitForTimeout(1200);
    await tab(/Settings/i); await p.getByRole('button', { name: /^Vegetarian$/ }).first().click(); await p.waitForTimeout(1200);
    await tab(/The week/i); await p.getByLabel('Tafel', { exact: true }).click(); await p.waitForTimeout(1500);
    await tab(/Groceries/i);
    const t = await text(); const meat = ['Beef mince', 'Chicken breast', 'Chicken braai', 'Boerewors', 'Pork chops', 'Hake', 'Bacon', 'Lamb', 'Beef stewing', 'Tuna', 'Pilchards', 'Chicken livers'].filter(m => t.includes(m));
    console.log('TAFEL after vegetarian set in Itafele, meat on list:', JSON.stringify(meat));
  });

  // 3. Spaza headline
  await step('spaza', async () => {
    await p.getByLabel('Itafele, the township edition').click(); await p.waitForTimeout(1200);
    await p.getByLabel(/Spaza shop, no prices yet/).click(); await p.waitForTimeout(600);
    await tab(/The week/i);
    console.log('SPAZA headline:', (await text()).match(/GROCERIES THIS WEEK · [^R]*/i)?.[0]);
  });
  console.log('ERRORS', JSON.stringify(errs));
  await b.close();
})();
