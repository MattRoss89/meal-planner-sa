// Itafele: the township edition. Same planner, its own recipes, shops and look.
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../shared/core.js';

const plan = (settings, opts = {}, feed = null) => C.generatePlan(settings, feed, null, { seed: 5, iterations: 120, ...opts });
const ids = p => p.days.flatMap(d => [d.breakfast, d.lunch, d.dinner]).filter(Boolean);
const I = { edition: 'itafele', store: 'shoprite' };

describe('editions', () => {
  test('Tafel is the default; Itafele is a known edition with township shops', () => {
    assert.equal(C.mergeSettings({}).edition, 'tafel');
    assert.equal(C.EDITIONS.itafele.name, 'Itafele');
    assert.deepEqual(C.EDITIONS.itafele.stores, ['shoprite', 'usave', 'boxer', 'spaza']);
    for (const st of ['checkers', 'pnp', 'woolworths']) assert.ok(!C.EDITIONS.itafele.stores.includes(st), st);
  });
  test('a store from the other edition is replaced by the edition\'s default', () => {
    assert.equal(C.mergeSettings({ edition: 'itafele', store: 'checkers' }).store, 'shoprite');
    assert.equal(C.mergeSettings({ edition: 'tafel', store: 'spaza' }).store, 'checkers');
  });
  test('switching edition swaps the shop and remembers each edition\'s own', () => {
    const a = C.switchEdition(C.mergeSettings({ store: 'pnp' }), 'itafele');
    assert.equal(a.edition, 'itafele'); assert.equal(a.store, 'shoprite');
    const b = C.switchEdition({ ...a, store: 'spaza' }, 'tafel');
    assert.equal(b.store, 'pnp');
    assert.equal(C.switchEdition(b, 'itafele').store, 'spaza');
  });
});

describe('recipes per edition', () => {
  test('Itafele plans only use township recipes', () => {
    for (const m of ids(plan(I).plan)) assert.ok(C.inEdition(C.recipeById(m), 'itafele'), m);
  });
  test('Tafel never gets Itafele-only recipes', () => {
    for (let seed = 1; seed <= 4; seed++) for (const m of ids(plan({}, { seed }).plan)) assert.notEqual(C.recipeById(m).ed, 'itafele', m);
  });
  test('Itafele has its own new dishes and every diet still gets a full week', () => {
    assert.ok(C.RECIPES.filter(r => r.ed === 'itafele').length >= 35);
    for (const d of [[], ['vegetarian'], ['vegan'], ['halal'], ['gluten_free'], ['fish_free']]) assert.equal(plan({ ...I, diets: d }).warning, null, d.join());
  });
  test('swaps and the Cook tab stay inside the edition', () => {
    const s = C.mergeSettings(I), p = plan(s).plan;
    for (const a of C.alternatives(p, 1, 'dinner', s, null, null)) assert.ok(C.inEdition(a.recipe, 'itafele'), a.recipe.id);
    const res = C.cookFromPantry(['maize_meal', 'eggs', 'tomato', 'onion'], s, null, null);
    for (const e of [...res.ready, ...res.almost, ...res.close]) assert.ok(C.inEdition(e.recipe, 'itafele'), e.recipe.id);
  });
});

describe('township shops and prices', () => {
  test('only shops with a known price level are compared; the others are honest about it', () => {
    const s = C.mergeSettings(I);
    const list = C.buildList(plan(s).plan, s, null, null);
    assert.deepEqual(Object.keys(list.byStore), ['shoprite']);
    assert.equal(C.hasPriceEstimate('shoprite'), true);
    for (const st of ['usave', 'boxer', 'spaza']) assert.equal(C.hasPriceEstimate(st), false, st);
  });
  test('a shop without estimates uses Shoprite\'s until you type your own prices', () => {
    assert.equal(C.priceOf('mince', 'spaza', null, null), C.priceOf('mince', 'shoprite', null, null));
    assert.equal(C.priceOf('mince', 'spaza', null, { mince: 150 }), 150);
  });
  test('the share message names the edition', () => {
    const s = C.mergeSettings(I), r = plan(s);
    assert.match(C.shareText(r.list, r.plan, s, 'https://x.test'), /^Our week on Itafele/);
  });
});

describe('edges', () => {
  test('kept meals from the other edition are dropped', () => {
    const iOnly = C.RECIPES.find(r => r.ed === 'itafele' && r.meal === 'dinner').id;
    assert.deepEqual(C.validLocks({ '1:dinner': iOnly }, C.mergeSettings({})), {});
    assert.deepEqual(C.validLocks({ '1:dinner': iOnly }, C.mergeSettings(I)), { '1:dinner': iOnly });
  });
  test('township shops have no online search, so no find link', () => {
    assert.equal(C.storeSearchUrl('spaza', { search: 'eggs' }), null);
    assert.match(C.storeSearchUrl('shoprite', { search: 'eggs' }), /shoprite\.co\.za/);
  });
});

describe('comparison with an unpriced shop', () => {
  test('no "cheaper elsewhere" claim when your own shop has no estimate', () => {
    const s = C.mergeSettings({ ...I, store: 'spaza' });
    const list = C.buildList(plan(s).plan, s, null, null);
    assert.equal(C.cheaperElsewhere(list, s), null);
  });
});

describe('review fixes', () => {
  test('the share message says "at Shoprite prices" for a shop without estimates', () => {
    const s = C.mergeSettings({ ...I, store: 'spaza' }), r = plan(s);
    const txt = C.shareText(r.list, r.plan, s, 'https://x.test');
    assert.match(txt, /at Shoprite prices/);
    assert.doesNotMatch(txt, /at Spaza/);
  });
  test('each edition lists only the ingredients its recipes use', () => {
    const t = new Set(C.pantryChoices({}).flatMap(g => g.items.map(i => i.id)));
    const i = new Set(C.pantryChoices(I).flatMap(g => g.items.map(i => i.id)));
    assert.ok(!t.has('chicken_feet') && !t.has('amasi'), 'no township-only ingredients in Tafel');
    assert.ok(i.has('chicken_feet') && i.has('maize_meal'));
    assert.ok(!i.has('hake') || C.RECIPES.some(r => C.inEdition(r, 'itafele') && r.ing.hake));
  });
});

describe('switching back keeps the week', () => {
  test('a round trip through the other edition doesn\'t change the plan inputs', () => {
    const s0 = C.mergeSettings({ store: 'pnp' });
    const back = C.switchEdition(C.switchEdition(s0, 'itafele'), 'tafel');
    assert.equal(C.planInputsKey(back, {}), C.planInputsKey(s0, {}));
  });
});
