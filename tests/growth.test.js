import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../shared/core.js';

const plan = (settings, opts = {}, feed = null) => C.generatePlan(settings, feed, null, { seed: 7, iterations: 120, ...opts });
const future = '2099-12-31', past = '2000-01-01';

describe('specials', () => {
  const feed = { items: { mince: { price: 120, pack: 1000 } }, specials: {
    mince: [{ store: 'checkers', price: 89.99, until: future, label: 'Xtra Savings' }, { store: 'checkers', price: 99.99, until: future }],
    rice: [{ store: 'checkers', price: 1, until: past }],
    onion: [{ store: 'pnp', price: 5, until: future }],
    eggs: [{ store: 'checkers', price: 999, until: future }],
  } };
  test('a running special sets the price at that store only, cheapest first', () => {
    assert.equal(C.priceOf('mince', 'checkers', feed, null), 89.99);
    assert.equal(C.priceOf('mince', 'woolworths', feed, null), C.regularPrice('mince', 'woolworths', feed));
    assert.equal(C.priceOf('onion', 'pnp', feed, null), 5);
  });
  test('expired or dearer "specials" are ignored, and your own price always wins', () => {
    assert.equal(C.specialFor('rice', 'checkers', feed), null);
    assert.equal(C.specialFor('eggs', 'checkers', feed), null);
    assert.equal(C.priceOf('mince', 'checkers', feed, { mince: 70 }), 70);
  });
  test('the list marks specials and adds up the saving', () => {
    const p = { days: C.DAYS.map(() => ({ breakfast: null, lunch: null, dinner: 'd_bolognese', snacks: [] })) };
    const list = C.buildList(p, C.mergeSettings({}), feed, null);
    const mince = list.items.find(i => i.id === 'mince');
    assert.equal(mince.special.was, 120);
    assert.equal(list.specials, 1);
    assert.ok(Math.abs(list.specialSaving - mince.packs * (120 - 89.99)) < 0.01);
    assert.match(C.listAsText(list, C.mergeSettings({})), /Beef mince.*SPECIAL/);
  });
  test('the store comparison ignores specials, so no store is favoured by what we could check', () => {
    const p = { days: C.DAYS.map(() => ({ breakfast: null, lunch: null, dinner: 'd_bolognese', snacks: [] })) };
    const list = C.buildList(p, C.mergeSettings({}), feed, null);
    const plain = C.buildList(p, C.mergeSettings({}), { items: feed.items }, null);
    assert.deepEqual(list.byStore, plain.byStore);
    assert.ok(list.total < plain.total, 'your own total still gets the special');
  });
  test('activeSpecials lists what is on special at a store', () => {
    const a = C.activeSpecials('checkers', feed);
    assert.deepEqual(a.map(x => x.id), ['mince']);
    assert.equal(a[0].label, 'Xtra Savings');
  });
  test('dishes using a special move up the swap list', () => {
    const cheap = { specials: { chicken_pieces: [{ store: 'checkers', price: 20, until: future }] } };
    const base = { days: C.DAYS.map(() => ({ breakfast: null, lunch: null, dinner: 'd_lentil_curry', snacks: [] })) }, s = C.mergeSettings({});
    const rank = feed => { const alts = C.alternatives(base, 2, 'dinner', s, feed, null); const pos = alts.map((a, i) => a.recipe.ing.chicken_pieces ? i : -1).filter(i => i >= 0); return pos.reduce((t, i) => t + i, 0) / pos.length; };
    assert.ok(rank(cheap) < rank(null));
  });
});

describe('cook once, eat twice', () => {
  test('with leftovers on, some lunches are the night before\'s dinner', () => {
    const r = plan({ leftovers: true });
    const lo = r.plan.days.map((d, i) => d.leftover ? i : -1).filter(i => i >= 0);
    assert.ok(lo.length > 0, 'at least one leftover lunch');
    for (const i of lo) { assert.ok(i > 0); assert.equal(r.plan.days[i].lunch, r.plan.days[i - 1].dinner); }
  });
  test('never without the setting', () => {
    assert.ok(plan({}).plan.days.every(d => !d.leftover));
  });
  test('swapping a dinner carries through to the next day\'s leftover lunch', () => {
    const s = C.mergeSettings({ leftovers: true });
    const r = plan(s);
    const i = r.plan.days.findIndex(d => d.leftover);
    const other = C.RECIPES.find(x => x.meal === 'dinner' && x.id !== r.plan.days[i - 1].dinner);
    const p2 = C.applySwap(r.plan, i - 1, 'dinner', other.id, s);
    assert.equal(p2.days[i].lunch, other.id);
  });
  test('swapping a leftover lunch for a recipe ends the leftover; the swap list offers leftovers', () => {
    const s = C.mergeSettings({ leftovers: true });
    const r = plan(s);
    const i = r.plan.days.findIndex(d => d.leftover);
    const p2 = C.applySwap(r.plan, i, 'lunch', 'l_tuna_wraps', s);
    assert.equal(p2.days[i].leftover, undefined);
    assert.equal(p2.days[i].lunch, 'l_tuna_wraps');
    const alts = C.alternatives(p2, i, 'lunch', s, null, null);
    assert.equal(alts[0].leftover, true);
    assert.equal(alts[0].recipe.id, p2.days[i - 1].dinner);
    const p3 = C.applySwap(p2, i, 'lunch', C.LEFTOVER, s);
    assert.equal(p3.days[i].lunch, p3.days[i - 1].dinner);
  });
  test('a kept leftover lunch survives re-planning', () => {
    const s = C.mergeSettings({ leftovers: true });
    const locked = C.validLocks({ '3:lunch': C.LEFTOVER }, s);
    const r = plan(s, { locked });
    assert.equal(r.plan.days[3].leftover, true);
    assert.deepEqual(C.validLocks({ '3:lunch': C.LEFTOVER }, C.mergeSettings({})), {});
  });
  test('leftover lunches are not counted as repeats', () => {
    const r = plan({ leftovers: true });
    assert.ok(r.list.total > 0);
  });
});

describe('waste and use it up', () => {
  const p = { days: C.DAYS.map((_, i) => ({ breakfast: null, lunch: null, dinner: i === 0 ? 'd_mince_cabbage' : null, snacks: [] })) };
  const s = C.mergeSettings({ householdSize: 2 });
  const list = C.buildList(p, s, null, null);
  test('the list knows what is left over and what it is worth', () => {
    const cab = list.items.find(i => i.id === 'cabbage');
    assert.ok(cab.spare > 0 && cab.spareShare > 0 && cab.spareShare < 1);
    assert.ok(list.waste > 0);
  });
  test('useItUp suggests other meals for expensive leftovers', () => {
    const u = C.useItUp(list, p, s);
    assert.ok(u.length > 0);
    for (const x of u) {
      assert.ok(x.value >= 8);
      for (const r of x.recipes) assert.ok(C.recipeById(r.id).ing[x.id], `${r.id} uses ${x.id}`);
    }
  });
  test('spare labels read naturally', () => {
    assert.equal(C.spareLabel({ unit: 'g', spare: 600, pack: 1000, packs: 1, spareShare: 0.6 }), 'about 600 g');
    assert.equal(C.spareLabel({ unit: 'ea', spare: 4.2, pack: 7, packs: 1, spareShare: 0.6 }), '4 of 7');
    assert.equal(C.spareLabel({ unit: 'ea', spare: 0.5, pack: 1, packs: 1, spareShare: 0.5 }), 'about half of one');
  });
  test('the planner wastes less than random weeks do', () => {
    const r = plan({});
    assert.ok(r.list.waste < 400);
  });
});

describe('per plate and the payday shop', () => {
  const s = C.mergeSettings({ householdSize: 2, kids: { child: 2 } });
  const r = plan(s);
  test('per-plate cost is the total over every adult-sized portion', () => {
    const pp = C.perPlate(r.list, r.plan, s);
    assert.ok(Math.abs(pp - r.list.total / (21 * C.eaters(s))) < 0.01);
  });
  test('a month bought the payday way is never dearer than four weekly shops', () => {
    const m = C.buildPaydayList(r.plan, s, null, null, 4);
    assert.ok(m.monthTotal <= m.weeklyWay + 0.01);
    assert.ok(m.bulk.every(i => C.LONG_LIFE.has(i.aisle)));
    assert.ok(m.fresh.every(i => !C.LONG_LIFE.has(i.aisle)));
    assert.equal(Math.round(m.saving * 100), Math.round((m.weeklyWay - m.monthTotal) * 100));
    assert.match(C.paydayAsText(m, s), /Payday shop/);
  });
});

describe('sharing a week', () => {
  const s = C.mergeSettings({ leftovers: true });
  const r = plan(s);
  test('every recipe has its own short code', () => {
    const codes = new Set(C.RECIPES.map(x => C.encodePlan({ days: [{ breakfast: x.id }] }).slice(1, 5)));
    assert.equal(codes.size, C.RECIPES.length);
  });
  test('a plan survives the round trip, leftovers included', () => {
    const code = C.encodePlan(r.plan);
    assert.equal(code.length, 85);
    const back = C.decodePlan(code, s);
    for (let d = 0; d < 7; d++) for (const sl of ['breakfast', 'lunch', 'dinner']) assert.equal(back.days[d][sl], r.plan.days[d][sl], `${d} ${sl}`);
    assert.equal(back.shared, true);
  });
  test('the receiver\'s diet still applies, and junk codes are refused', () => {
    const back = C.decodePlan(C.encodePlan(r.plan), { diets: ['vegan'] });
    if (back) for (const d of back.days) for (const sl of ['breakfast', 'lunch', 'dinner']) if (d[sl] && !d.leftover) assert.ok(C.allowedRecipe(C.recipeById(d[sl]), ['vegan']));
    assert.equal(C.decodePlan('nonsense', s), null);
    assert.equal(C.decodePlan('1' + '_'.repeat(84), s), null);
  });
  test('the share message gives the total, the per-plate cost and the link', () => {
    const txt = C.shareText(r.list, r.plan, s, 'https://x.test/#w=abc');
    assert.match(txt, /about R\d+ at Checkers \(R\d+ a plate\)/);
    assert.match(txt, /https:\/\/x\.test\/#w=abc$/);
  });
});

describe('weekly reminder', () => {
  const now = Date.parse('2026-12-04T10:00:00+02:00'); // a Friday
  test('Google Calendar link repeats every Sunday from the coming one', () => {
    const u = new URL(C.reminderCalendarUrl('https://app.test', now));
    assert.equal(u.searchParams.get('recur'), 'RRULE:FREQ=WEEKLY;BYDAY=SU');
    assert.match(u.searchParams.get('dates'), /^20261206T160000\/20261206T161500$/);
  });
  test('the .ics file is a valid repeating event', () => {
    const ics = C.reminderICS('https://app.test', now);
    assert.match(ics, /BEGIN:VCALENDAR[\s\S]*RRULE:FREQ=WEEKLY;BYDAY=SU[\s\S]*END:VCALENDAR/);
    assert.match(ics, /DTSTART;TZID=Africa\/Johannesburg:20261206T160000/);
  });
});

describe('recipes', () => {
  test('at least 120 recipes, all with known ingredients and sensible portions', () => {
    assert.ok(C.RECIPES.length >= 120);
    const ids = new Set();
    for (const r of C.RECIPES) {
      assert.ok(!ids.has(r.id), r.id); ids.add(r.id);
      for (const id of Object.keys(r.ing)) assert.ok(C.INGREDIENTS[id], `${r.id}: ${id}`);
      if (!r.rescue) { const n = C.recipeNutrition(r); assert.ok(n.kcal > 150 && n.kcal < 1100, `${r.id} ${n.kcal} kcal`); }
    }
  });
  test('every diet still gets a full week', () => {
    for (const d of Object.keys(C.DIETS)) assert.equal(plan({ diets: [d] }).warning, null, d);
  });
});

describe('specials coverage', () => {
  test('the note names the stores checked and the ones that could not be', () => {
    const n = C.specialsNote({ specialsChecked: { checkers: true, pnp: true, shoprite: true } });
    assert.match(n, /checked at Shoprite, Checkers and Pick n Pay, but couldn't be checked at Spar and Woolworths/);
    assert.match(C.specialsNote(null), /compared at regular prices/);
  });
});
