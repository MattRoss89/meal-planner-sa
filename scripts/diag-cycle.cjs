// One-off diagnostic: can the "Last period started" box be clicked and typed into on the web app?
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 900 } });
  p.on('pageerror', e => console.log('PAGEERROR', e.message));
  p.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') console.log('CONSOLE', m.type(), m.text().slice(0, 300)); });
  await p.goto('http://localhost:8080/'); await p.waitForTimeout(4000);
  await p.getByRole('tab', { name: /Training/i }).first().click(); await p.waitForTimeout(800);
  await p.getByLabel('Plan around my cycle').first().click(); await p.waitForTimeout(800);
  const box = p.getByLabel('Date your last period started').first();
  console.log('DATE count', await p.getByLabel('Date your last period started').count());
  const bb = await box.boundingBox(); console.log('DATE bbox', JSON.stringify(bb));
  const info = await box.evaluate(el => { const r = el.getBoundingClientRect(); const top = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
    const cs = getComputedStyle(el); return { tag: el.tagName, type: el.type, disabled: el.disabled, readOnly: el.readOnly, pointerEvents: cs.pointerEvents, width: cs.width, height: cs.height,
      topIsInput: top === el, top: top && (top.tagName + ' ' + (top.getAttribute('aria-label') || '') + ' ' + (top.className || '').toString().slice(0, 80)) }; });
  console.log('DATE info', JSON.stringify(info));
  try { await box.click({ timeout: 5000 }); } catch (e) { console.log('CLICK ERROR', e.message.split('\n').slice(0, 6).join(' | ')); }
  console.log('FOCUSED', await p.evaluate(() => document.activeElement && (document.activeElement.tagName + ' ' + document.activeElement.getAttribute('aria-label'))));
  await p.keyboard.type('2026-11-20'); console.log('VALUE after typing', await box.inputValue().catch(e => 'ERR ' + e.message));
  const num = p.getByLabel('Cycle length (days)').first(); console.log('NUM count', await p.getByLabel('Cycle length (days)').count());
  await p.screenshot({ path: 'diag.png', fullPage: true });
  await b.close();
})();
