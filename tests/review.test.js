// Regression tests for the code review of the growth release (Dec 2026).
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, mkdtempSync, writeFileSync, copyFileSync, mkdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import * as C from '../shared/core.js';

const plan = (settings, opts = {}, feed = null) => C.generatePlan(settings, feed, null, { seed: 7, iterations: 120, ...opts });

describe('leftover lunches stay "some", not most', () => {
  test('never more than 3 leftover lunches a week, at any budget', () => {
    for (const weeklyBudget of [600, 1200, 2500]) for (let seed = 1; seed <= 8; seed++) {
      const n = plan({ leftovers: true, weeklyBudget }, { seed }).plan.days.filter(d => d.leftover).length;
      assert.ok(n >= 1 && n <= 3, `budget ${weeklyBudget}, seed ${seed}: ${n} leftover lunches`);
    }
  });
});

describe('keeping a leftover lunch keeps the dish', () => {
  test('toggleKeep on a leftover lunch also keeps the dinner it comes from, and re-planning keeps the dish', () => {
    const s = C.mergeSettings({ leftovers: true });
    const r = plan(s);
    const i = r.plan.days.findIndex(d => d.leftover);
    const locked = C.toggleKeep({}, r.plan, i, 'lunch');
    assert.equal(locked[`${i}:lunch`], C.LEFTOVER);
    assert.equal(locked[`${i - 1}:dinner`], r.plan.days[i - 1].dinner);
    for (let seed = 1; seed <= 5; seed++) {
      const again = plan(s, { locked: C.validLocks(locked, s), seed }).plan;
      assert.equal(again.days[i].lunch, r.plan.days[i].lunch, `seed ${seed}`);
    }
  });
  test('un-keeping the leftover lunch releases both', () => {
    const s = C.mergeSettings({ leftovers: true });
    const r = plan(s);
    const i = r.plan.days.findIndex(d => d.leftover);
    const on = C.toggleKeep({}, r.plan, i, 'lunch');
    assert.deepEqual(C.toggleKeep(on, r.plan, i, 'lunch'), {});
  });
  test('an ordinary meal toggles on its own', () => {
    const r = plan({});
    const k = C.toggleKeep({}, r.plan, 2, 'dinner');
    assert.deepEqual(k, { '2:dinner': r.plan.days[2].dinner });
    assert.deepEqual(C.toggleKeep(k, r.plan, 2, 'dinner'), {});
  });
});

describe('a shared week arrives complete', () => {
  const sender = plan({ leftovers: true }).plan;
  const code = C.encodePlan(sender);
  test('a vegetarian receiving a meat week gets a full week of vegetarian meals', () => {
    const back = C.decodePlan(code, { diets: ['vegetarian'] }, null, null);
    for (const d of back.days) for (const sl of ['breakfast', 'lunch', 'dinner']) {
      assert.ok(d[sl], 'no empty slot');
      assert.ok(C.allowedRecipe(C.recipeById(d[sl]), ['vegetarian']), d[sl]);
    }
  });
  test('meals that fit the receiver are kept as shared', () => {
    const back = C.decodePlan(code, {}, null, null);
    for (let d = 0; d < 7; d++) assert.equal(back.days[d].dinner, sender.days[d].dinner);
  });
  test('a receiver without leftovers gets real lunches, and their setting is untouched', () => {
    const s = C.mergeSettings({});
    const back = C.decodePlan(code, s, null, null);
    assert.ok(back.days.every(d => !d.leftover && d.lunch));
    const swapped = C.applySwap(back, 3, 'dinner', 'd_bolognese', s);
    assert.ok(swapped.days.every(d => d.lunch), 'a later swap keeps every lunch');
  });
});

describe('the "cheaper elsewhere" hint agrees with the total', () => {
  const feed = { items: { mince: { price: 120, pack: 1000 } }, specials: { mince: [{ store: 'checkers', price: 40, until: '2099-12-31' }] } };
  const p = { days: C.DAYS.map(() => ({ breakfast: null, lunch: null, dinner: 'd_bolognese', snacks: [] })) };
  test('no "cheaper at X" when your own total with specials already beats it', () => {
    const list = C.buildList(p, C.mergeSettings({}), feed, null);
    assert.equal(C.cheaperElsewhere(list, C.mergeSettings({})), null);
  });
  test('names the cheaper store when there really is one', () => {
    const s = C.mergeSettings({ store: 'woolworths' });
    const list = C.buildList(p, s, null, null);
    const c = C.cheaperElsewhere(list, s);
    assert.ok(c && c.store !== 'woolworths' && c.saving > 5);
  });
});

describe('weekly reminder file', () => {
  test('DTSTAMP is the real UTC time', () => {
    const now = Date.parse('2026-12-04T10:15:30Z');
    assert.match(C.reminderICS('https://a.test', now), /DTSTAMP:20261204T101530Z/);
  });
});

describe('offline after a deploy', () => {
  test('the build step precaches the app bundle and fonts', () => {
    const dir = mkdtempSync(join(tmpdir(), 'tafel-sw-'));
    mkdirSync(join(dir, '_expo/static/js/web'), { recursive: true });
    mkdirSync(join(dir, 'assets/vendor/fonts'), { recursive: true });
    writeFileSync(join(dir, '_expo/static/js/web/index-abc.js'), '1');
    writeFileSync(join(dir, 'assets/vendor/fonts/Hanken.ttf'), '1');
    writeFileSync(join(dir, 'index.html'), '<html><head></head><body></body></html>');
    copyFileSync(new URL('../app/public/sw.js', import.meta.url).pathname, join(dir, 'sw.js'));
    execFileSync('node', [new URL('../app/scripts/pwa.mjs', import.meta.url).pathname, dir]);
    const sw = readFileSync(join(dir, 'sw.js'), 'utf8');
    assert.match(sw, /"\/_expo\/static\/js\/web\/index-abc\.js"/);
    assert.match(sw, /"\/assets\/vendor\/fonts\/Hanken\.ttf"/);
  });
});

describe('re-review fixes', () => {
  test('choosing "Leftovers" in the swap list keeps the dish through a re-plan', () => {
    const s = C.mergeSettings({ leftovers: true });
    const base = plan(s).plan;
    const i = base.days.findIndex((d, k) => k > 0 && !d.leftover && d.lunch);
    const swapped = C.applySwap(base, i, 'lunch', C.LEFTOVER, s);
    const locked = C.keepLeftover({}, swapped, i);
    for (let seed = 1; seed <= 5; seed++) assert.equal(plan(s, { locked: C.validLocks(locked, s), seed }).plan.days[i].lunch, swapped.days[i].lunch, `seed ${seed}`);
  });
  test('your own typed prices don\'t make other stores look cheaper', () => {
    const p = { days: C.DAYS.map(() => ({ breakfast: null, lunch: null, dinner: 'd_bolognese', snacks: [] })) };
    const s = C.mergeSettings({});
    const plain = C.cheaperElsewhere(C.buildList(p, s, null, null), s);
    const dear = C.cheaperElsewhere(C.buildList(p, s, null, { mince: 200, pasta: 30, onion: 40 }), s);
    assert.equal(dear && dear.saving, plain && plain.saving);
  });
});
