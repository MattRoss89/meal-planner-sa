// Shared core for the SA Meal Planner: ingredient prices, nutrition, recipes,
// diet rules, fitness targets, the budget planner and grocery-list builder.
// Pure JavaScript with no dependencies, used by both the Expo app and the web preview.

// ---------- Stores ----------
// Price index relative to Checkers (= 1.00), used when the price feed has none.
// Pick n Pay and Woolworths: a November 2026 basket (PnP R867.89, Checkers R883.40,
// Woolworths R990.39). Shoprite and Spar: BusinessTech's August 2025 basket.
export const STORES = {
  shoprite:   { name: 'Shoprite',     index: 1.00, search: q => `https://www.shoprite.co.za/search?Search=${encodeURIComponent(q)}` },
  checkers:   { name: 'Checkers / Sixty60', index: 1.00, search: q => `https://www.checkers.co.za/search?Search=${encodeURIComponent(q)}` },
  pnp:        { name: 'Pick n Pay / asap!', index: 0.98, search: q => `https://www.pnp.co.za/search/${encodeURIComponent(q)}` },
  spar:       { name: 'Spar',         index: 0.98, search: q => `https://www.spar.co.za/search?q=${encodeURIComponent(q)}` },
  woolworths: { name: 'Woolworths / Dash', index: 1.12, search: q => `https://www.woolworths.co.za/cat?Ntt=${encodeURIComponent(q)}` },
  // Township shops (Itafele). No published price comparison exists for these yet, so they have no
  // index: totals use Shoprite's estimates until the household types in what they pay.
  usave:      { name: 'Usave', index: null, search: null },
  boxer:      { name: 'Boxer', index: null, search: null },
  spaza:      { name: 'Spaza shop', index: null, search: null },
};

// ---------- Editions ----------
// Tafel is the original planner. Itafele (isiXhosa for "table", spelt as it sounds) is the township
// edition: the same planner with its own recipes and township shops.
// `say` is the spoken form under the wordmark, syllable by syllable with the stressed one marked.
export const EDITIONS = {
  tafel:   { name: 'Tafel',   say: '[ˈta-fəl]',   stores: ['shoprite', 'checkers', 'pnp', 'spar', 'woolworths'], defaultStore: 'checkers' },
  itafele: { name: 'Itafele', say: '[i-ta-ˈfe-le]', stores: ['shoprite', 'usave', 'boxer', 'spaza'], defaultStore: 'shoprite' },
};
export const editionOf = s => EDITIONS[s && s.edition] ? s.edition : 'tafel';
// A shop whose prices we can estimate (from the feed's or the built-in store index).
export function hasPriceEstimate(store, priceFeed) {
  return !!((priceFeed && priceFeed.storeIndex && priceFeed.storeIndex[store]) || (STORES[store] && STORES[store].index));
}
// Existing recipes that also suit Itafele; Itafele-only recipes carry ed: 'itafele'.
export const ITAFELE_FIT = new Set(['b_maize_porridge', 'b_umphokoqo', 'b_pap_pb_banana', 'b_pb_toast', 'b_vegan_oats', 'b_oats_banana', 'b_eggs_toast', 'b_tomato_smoor_eggs', 'b_morogo_eggs_pap', 'b_beans_toast', 'b_chakalaka_eggs', 'b_roosterkoek_eggs',  'l_chakalaka_bread', 'l_pilchards_toast', 'l_morogo_pap', 'l_sheba_pap', 'l_pilchards_pap', 'l_bean_chakalaka_pap', 'l_chip_roll', 'l_boerewors_rolls', 'l_sousboontjies', 'l_livers_toast', 'l_bean_soup', 'l_kerrie_eiers',  'd_wors_pap', 'd_samp_beans', 'd_umngqusho_beef', 'd_umngqusho_butternut', 'd_livers_pap', 'd_creamy_livers', 'd_chakalaka_mince_pap', 'd_kerrie_mince', 'd_soya_kerrie_mince', 'd_bean_curry', 'd_durban_bean_curry', 'd_chicken_curry', 'd_chicken_rice', 'd_beef_stew', 'd_cabbage_bean_stew', 'd_braai_chicken_sheba', 'd_vetkoek_mince', 'd_bunny_chow', 'd_chicken_bunny', 'd_pilchard_curry', 'd_fishcakes', 'd_mince_cabbage', 'd_chakalaka_chicken', 'd_wors_chakalaka_cabbage', 'd_chicken_casserole']);
export function inEdition(r, edition) {
  return edition === 'itafele' ? (r.ed === 'itafele' || ITAFELE_FIT.has(r.id)) : r.ed !== 'itafele';
}
// Switch edition, swapping to the shop last used in the other one.
export function switchEdition(settings, edition) {
  const s = mergeSettings(settings), from = editionOf(s);
  if (!EDITIONS[edition] || edition === from) return s;
  const storeBy = { ...(s.storeBy || {}), [from]: s.store };
  return mergeSettings({ ...s, edition, storeBy, store: storeBy[edition] || EDITIONS[edition].defaultStore });
}
// How the store comparison is worked out, for the small print under prices.
export const PRICE_NOTE = 'Base prices are regular Checkers shelf prices. Other stores are estimated from published basket comparisons (Pick n Pay and Woolworths, November 2026; Shoprite and Spar, August 2025), so regional prices will differ.';

// ---------- Ingredients ----------
// [name, packQty, unit, packPriceRand(Checkers est.), aisle, flags, protein, kcal, searchTerm, staple]
// unit 'g'/'ml': nutrition is per 100 g/ml. unit 'ea': nutrition is per item.
// flags: m=red meat, c=poultry, f=fish, p=pork, d=dairy, e=egg, g=gluten, n=nuts
const I = (name, pack, unit, price, aisle, flags, protein, kcal, search, staple = false) =>
  ({ name, pack, unit, price, aisle, flags, protein, kcal, search: search || name, staple });

export const INGREDIENTS = {
  onion:        I('Onions', 1000, 'g', 22.99, 'Fruit & veg', '', 1.1, 40, 'onions 1kg'),
  tomato:       I('Tomatoes', 1000, 'g', 29.99, 'Fruit & veg', '', 0.9, 18, 'tomatoes 1kg'),
  potato:       I('Potatoes', 2000, 'g', 39.99, 'Fruit & veg', '', 2, 77, 'potatoes 2kg'),
  sweet_potato: I('Sweet potatoes', 1000, 'g', 29.99, 'Fruit & veg', '', 1.6, 86),
  carrot:       I('Carrots', 1000, 'g', 19.99, 'Fruit & veg', '', 0.9, 41, 'carrots 1kg'),
  cabbage:      I('Cabbage', 1, 'ea', 19.99, 'Fruit & veg', '', 13, 250),
  spinach:      I('Spinach', 250, 'g', 22.99, 'Fruit & veg', '', 2.9, 23, 'baby spinach'),
  butternut:    I('Butternut', 1, 'ea', 24.99, 'Fruit & veg', '', 12, 540),
  green_pepper: I('Green peppers (3)', 3, 'ea', 24.99, 'Fruit & veg', '', 1, 24, 'green peppers'),
  garlic:       I('Garlic', 1, 'ea', 9.99, 'Fruit & veg', '', 3, 70, 'garlic bulb'),
  banana:       I('Bananas (~7)', 7, 'ea', 24.99, 'Fruit & veg', '', 1.3, 105, 'bananas'),
  apple:        I('Apples (~10)', 10, 'ea', 29.99, 'Fruit & veg', '', 0.5, 95, 'apples 1.5kg'),
  avocado:      I('Avocados (4)', 4, 'ea', 39.99, 'Fruit & veg', '', 3, 240, 'avocados'),
  mushrooms:    I('Mushrooms', 250, 'g', 27.99, 'Fruit & veg', '', 3.1, 22, 'button mushrooms'),
  broccoli:     I('Broccoli', 1, 'ea', 24.99, 'Fruit & veg', '', 11, 136),
  chicken_pieces: I('Chicken braai pack', 2000, 'g', 109.99, 'Meat & fish', 'c', 18, 180, 'chicken braai pack'),
  chicken_breast: I('Chicken breast fillets', 1000, 'g', 99.99, 'Meat & fish', 'c', 23, 120, 'chicken breast fillets'),
  mince:        I('Beef mince', 1000, 'g', 119.99, 'Meat & fish', 'm', 19, 250, 'beef mince'),
  boerewors:    I('Boerewors', 1000, 'g', 109.99, 'Meat & fish', 'mp', 15, 280),
  beef_stew:    I('Beef stewing meat', 1000, 'g', 129.99, 'Meat & fish', 'm', 20, 220, 'beef stew'),
  pork_chops:   I('Pork chops', 1000, 'g', 99.99, 'Meat & fish', 'mp', 20, 230),
  hake:         I('Hake fillets (frozen)', 1000, 'g', 109.99, 'Meat & fish', 'f', 17, 80, 'hake fillets'),
  tuna:         I('Tuna in brine (170 g can)', 1, 'ea', 24.99, 'Tins & jars', 'f', 30, 190, 'tuna chunks in brine'),
  pilchards:    I('Pilchards in tomato (400 g)', 1, 'ea', 27.99, 'Tins & jars', 'f', 50, 560, 'pilchards tomato sauce'),
  eggs:         I('Eggs (18)', 18, 'ea', 64.99, 'Dairy & eggs', 'e', 6.5, 75, 'large eggs 18'),
  milk:         I('Milk (2 L)', 2000, 'ml', 34.99, 'Dairy & eggs', 'd', 3.4, 64, 'fresh milk 2l'),
  cheese:       I('Cheddar cheese', 400, 'g', 59.99, 'Dairy & eggs', 'd', 25, 400, 'cheddar cheese'),
  butter:       I('Butter', 500, 'g', 69.99, 'Dairy & eggs', 'd', 0.6, 740),
  yoghurt:      I('Plain yoghurt', 1000, 'g', 39.99, 'Dairy & eggs', 'd', 4, 65, 'plain yoghurt 1kg'),
  bread:        I('Brown bread loaf (~20 slices)', 20, 'ea', 19.99, 'Bakery', 'g', 3, 80, 'brown bread'),
  wraps:        I('Wraps (6)', 6, 'ea', 34.99, 'Bakery', 'g', 5, 180, 'tortilla wraps'),
  rice:         I('Rice', 2000, 'g', 44.99, 'Pantry', '', 7, 360, 'white rice 2kg'),
  maize_meal:   I('Maize meal', 2500, 'g', 39.99, 'Pantry', '', 8, 360, 'super maize meal'),
  pasta:        I('Pasta', 500, 'g', 19.99, 'Pantry', 'g', 12, 355, 'spaghetti 500g'),
  oats:         I('Oats', 1000, 'g', 34.99, 'Pantry', 'g', 13, 380, 'rolled oats 1kg'),
  samp:         I('Samp & beans', 1000, 'g', 24.99, 'Pantry', '', 11, 340, 'samp and beans'),
  lentils:      I('Red lentils', 500, 'g', 26.99, 'Pantry', '', 24, 350, 'red lentils'),
  soya:         I('Soya mince', 400, 'g', 24.99, 'Pantry', '', 50, 330, 'soya mince'),
  baked_beans:  I('Baked beans (410 g)', 1, 'ea', 16.99, 'Tins & jars', '', 20, 350, 'baked beans 410g'),
  chakalaka:    I('Chakalaka (410 g)', 1, 'ea', 19.99, 'Tins & jars', '', 6, 200, 'chakalaka'),
  chickpeas:    I('Chickpeas (400 g)', 1, 'ea', 19.99, 'Tins & jars', '', 17, 330, 'chickpeas tin'),
  tomato_can:   I('Chopped tomatoes (410 g)', 1, 'ea', 14.99, 'Tins & jars', '', 4, 80, 'chopped tomatoes tin'),
  passata:      I('Tomato passata (500 g)', 500, 'g', 27.99, 'Tins & jars', '', 1.3, 30, 'tomato passata'),
  coconut_milk: I('Coconut milk (400 ml)', 1, 'ea', 24.99, 'Tins & jars', '', 8, 700, 'coconut milk'),
  peanut_butter:I('Peanut butter', 400, 'g', 39.99, 'Pantry', 'n', 25, 590, 'peanut butter 400g'),
  frozen_veg:   I('Frozen mixed veg', 1000, 'g', 39.99, 'Frozen', '', 3, 60, 'frozen mixed vegetables'),
  frozen_peas:  I('Frozen peas', 1000, 'g', 34.99, 'Frozen', '', 5.4, 81, 'frozen peas'),
  mayo:         I('Mayonnaise', 750, 'g', 44.99, 'Tins & jars', 'e', 1, 500, 'mayonnaise'),
  chicken_livers: I('Chicken livers', 500, 'g', 34.99, 'Meat & fish', 'c', 17, 120, 'chicken livers'),
  bacon:        I('Bacon', 250, 'g', 54.99, 'Meat & fish', 'mp', 13, 400, 'streaky bacon 250g'),
  sweetcorn:    I('Sweetcorn (410 g)', 1, 'ea', 17.99, 'Tins & jars', '', 7, 220, 'whole kernel corn tin'),
  gem_squash:   I('Gem squash (4)', 4, 'ea', 24.99, 'Fruit & veg', '', 1.5, 60, 'gem squash'),
  lemon:        I('Lemons (6)', 6, 'ea', 24.99, 'Fruit & veg', '', 0.5, 17, 'lemons'),
  oil:          I('Sunflower oil (2 L)', 2000, 'ml', 64.99, 'Pantry', '', 0, 880, 'sunflower oil 2l', true),
  flour:        I('Cake flour', 2500, 'g', 39.99, 'Pantry', 'g', 10, 350, 'cake flour', true),
  stock:        I('Stock cubes (12)', 12, 'ea', 19.99, 'Pantry', 'g', 0.5, 10, 'stock cubes', true),
  curry:        I('Curry powder', 100, 'g', 24.99, 'Pantry', '', 0, 0, 'curry powder', true),
  soy_sauce:    I('Soy sauce', 250, 'ml', 24.99, 'Pantry', 'g', 8, 60, 'soy sauce', true),
  peri:         I('Peri-peri sauce', 250, 'ml', 34.99, 'Pantry', '', 0.5, 40, 'peri peri sauce', true),
  lamb:         I('Lamb stewing pieces', 1000, 'g', 189.99, 'Meat & fish', 'm', 17, 250, 'lamb stew'),
  sugar_beans:  I('Sugar beans (410 g)', 1, 'ea', 17.99, 'Tins & jars', '', 20, 300, 'sugar beans tin'),
  creamed_corn: I('Creamed sweetcorn (410 g)', 1, 'ea', 18.99, 'Tins & jars', '', 7, 290, 'creamed sweetcorn'),
  rolls:        I('Hot dog rolls (6)', 6, 'ea', 22.99, 'Bakery', 'g', 5, 160, 'hot dog rolls'),
  masala:       I('Masala (curry spice mix)', 100, 'g', 27.99, 'Pantry', '', 0, 0, 'masala curry spice', true),
  sugar:        I('White sugar', 2500, 'g', 54.99, 'Pantry', '', 0, 400, 'white sugar 2.5kg', true),
  vinegar:      I('Brown vinegar', 750, 'ml', 16.99, 'Pantry', '', 0, 20, 'brown spirit vinegar', true),
  cinnamon:     I('Ground cinnamon', 50, 'g', 29.99, 'Pantry', '', 4, 250, 'ground cinnamon', true),
  yeast:        I('Instant dry yeast (5 x 10 g)', 50, 'g', 24.99, 'Pantry', '', 40, 325, 'instant dry yeast', true),
  baking_powder:I('Baking powder', 200, 'g', 29.99, 'Pantry', '', 0, 50, 'baking powder', true),
  // Itafele (township edition) ingredients: regular Shoprite shelf estimates.
  amasi:        I('Amasi (2 L)', 2000, 'ml', 44.99, 'Dairy & eggs', 'd', 3.3, 65, 'amasi maas 2l'),
  chicken_feet: I('Chicken feet (1 kg, frozen)', 1000, 'g', 39.99, 'Meat & fish', 'c', 19, 215, 'chicken feet'),
  tripe:        I('Mogodu, cleaned tripe (1 kg)', 1000, 'g', 69.99, 'Meat & fish', 'm', 12, 85, 'beef tripe mogodu'),
  polony:       I('Polony (1 kg)', 1000, 'g', 46.99, 'Meat & fish', 'mpcg', 11, 230, 'polony 1kg'),
  russians:     I('Russian sausages (1 kg)', 1000, 'g', 74.99, 'Meat & fish', 'mpcg', 12, 280, 'russians 1kg'),
  atchar:       I('Mango atchar (400 g)', 400, 'g', 29.99, 'Tins & jars', '', 1, 200, 'mango atchar'),
  mabele:       I('Mabele sorghum meal (1 kg)', 1000, 'g', 26.99, 'Pantry', '', 10, 340, 'mabele sorghum meal'),
  white_bread:  I('White bread loaf (~20 slices)', 20, 'ea', 17.99, 'Bakery', 'g', 2.5, 75, 'white bread 700g'),
  margarine:    I('Margarine (500 g)', 500, 'g', 42.99, 'Dairy & eggs', 'd', 0.2, 540, 'margarine 500g'),
  soup_bones:   I('Beef soup bones', 1000, 'g', 64.99, 'Meat & fish', 'm', 12, 170, 'beef soup bones'),
  soup_powder:  I('Packet soup mix (50 g)', 50, 'g', 10.99, 'Pantry', 'gd', 8, 330, 'brown onion soup powder', true),
  chicken_gizzards: I('Chicken gizzards', 1000, 'g', 54.99, 'Meat & fish', 'c', 18, 95, 'chicken gizzards'),
};

// Iron in mg per 100 g/ml (or per item for 'ea'), and ingredients that supply vitamin C,
// which helps the body absorb iron from plant foods. Approximate values; SA maize meal and
// bread flour are iron-fortified.
const IRON = {"onion": 0.2, "tomato": 0.3, "potato": 0.8, "sweet_potato": 0.6, "carrot": 0.3, "cabbage": 4.7, "spinach": 2.7, "butternut": 8.4, "green_pepper": 0.4, "garlic": 0.5, "banana": 0.3, "apple": 0.2, "avocado": 1.1, "mushrooms": 0.5, "broccoli": 2.9, "chicken_pieces": 0.9, "chicken_breast": 0.7, "mince": 2.6, "boerewors": 2.0, "beef_stew": 2.6, "pork_chops": 0.8, "hake": 0.5, "tuna": 1.6, "pilchards": 8.0, "eggs": 0.9, "milk": 0.03, "cheese": 0.2, "butter": 0, "yoghurt": 0.1, "bread": 0.8, "wraps": 1.5, "rice": 0.8, "maize_meal": 3.8, "pasta": 1.3, "oats": 4.3, "samp": 3.0, "lentils": 7.5, "soya": 9.0, "baked_beans": 6.0, "chakalaka": 3.0, "chickpeas": 7.0, "tomato_can": 1.3, "coconut_milk": 6.6, "peanut_butter": 1.9, "frozen_veg": 0.8, "frozen_peas": 1.5, "mayo": 0.3, "oil": 0, "flour": 1.2, "stock": 0, "curry": 0, "soy_sauce": 2.0, "peri": 0, "chicken_livers": 9.0, "bacon": 0.6, "sweetcorn": 1.2, "gem_squash": 0.6, "lemon": 0.3, "passata": 0.6, "lamb": 1.6, "sugar_beans": 5.0, "creamed_corn": 1.6, "rolls": 1.0, "masala": 0, "sugar": 0, "vinegar": 0, "cinnamon": 8.0, "yeast": 2.2, "baking_powder": 0, "amasi": 0.05, "chicken_feet": 0.9, "tripe": 0.6, "polony": 1.0, "russians": 1.0, "atchar": 0.5, "mabele": 3.4, "white_bread": 0.7, "margarine": 0, "soup_bones": 1.2, "soup_powder": 1.5, "chicken_gizzards": 2.5};
const VIT_C = new Set(["tomato", "green_pepper", "broccoli", "cabbage", "spinach", "potato", "sweet_potato", "tomato_can", "chakalaka", "butternut", "frozen_peas", "frozen_veg", "lemon", "gem_squash", "passata"]);
for (const [id, ing] of Object.entries(INGREDIENTS)) { ing.iron = IRON[id] || 0; ing.vitC = VIT_C.has(id); }

// ---------- Recipes ----------
// qty is for 4 servings. lc = low-carb friendly.
const R = (id, name, meal, mins, ing, steps, lc = false) => ({ id, name, meal, mins, ing, steps, lc });
// Pantry rescues: meals from two or three basics. Offered in the Cook tab, never planned into a week.
// Itafele-only recipes: everyday township home cooking, offered only in that edition.
const RI = (id, name, meal, mins, ing, steps, lc = false) => ({ ...R(id, name, meal, mins, ing, steps, lc), ed: 'itafele' });
const RESCUE = (id, name, meal, mins, ing, steps) => ({ ...R(id, name, meal, mins, ing, steps), rescue: true });

export const RECIPES = [
  // Breakfast
  R('b_oats_banana', 'Oats with banana', 'breakfast', 10, { oats: 320, milk: 800, banana: 2 }, ['Simmer oats in milk 5 min.', 'Top with sliced banana.']),
  R('b_eggs_toast', 'Scrambled eggs on toast', 'breakfast', 10, { eggs: 8, bread: 8, butter: 40, tomato: 200 }, ['Scramble eggs in butter.', 'Serve on toast with sliced tomato.']),
  R('b_maize_porridge', 'Maize meal porridge', 'breakfast', 15, { maize_meal: 300, milk: 600, butter: 20 }, ['Whisk maize meal into boiling water, cook 10 min.', 'Finish with milk and butter.']),
  R('b_yog_oats', 'Yoghurt, oats & apple bowl', 'breakfast', 5, { yoghurt: 600, oats: 160, apple: 2 }, ['Layer yoghurt with oats and chopped apple.']),
  R('b_pb_toast', 'Peanut butter & banana toast', 'breakfast', 5, { bread: 8, peanut_butter: 120, banana: 2 }, ['Toast bread, spread peanut butter, top with banana.']),
  R('b_vegan_oats', 'Peanut butter oats', 'breakfast', 10, { oats: 320, banana: 2, peanut_butter: 60 }, ['Cook oats in water.', 'Stir in peanut butter, top with banana.']),
  R('b_omelette', 'Spinach & cheese omelette', 'breakfast', 10, { eggs: 10, spinach: 150, cheese: 80, tomato: 200 }, ['Wilt spinach, add beaten eggs.', 'Add cheese, fold and serve with tomato.'], true),
  R('b_fruit_yog', 'Fruit & yoghurt', 'breakfast', 5, { yoghurt: 600, banana: 2, apple: 2 }, ['Chop fruit and serve with yoghurt.']),
  R('b_eggs_avo', 'Boiled eggs & avo', 'breakfast', 12, { eggs: 8, avocado: 2, tomato: 200 }, ['Boil eggs 8 min.', 'Serve with sliced avo and tomato.'], true),
  // Lunch
  R('l_tuna_wraps', 'Tuna mayo wraps', 'lunch', 10, { wraps: 4, tuna: 2, mayo: 80, tomato: 200, cabbage: 0.2 }, ['Mix tuna and mayo.', 'Fill wraps with tuna, tomato and shredded cabbage.']),
  R('l_chakalaka_bread', 'Chakalaka & bread', 'lunch', 5, { chakalaka: 2, bread: 8 }, ['Heat chakalaka and serve with bread.']),
  R('l_lentil_soup', 'Lentil & carrot soup', 'lunch', 30, { lentils: 250, carrot: 300, onion: 150, tomato_can: 1, stock: 2 }, ['Soften onion and carrot.', 'Add lentils, tomatoes, stock and 1 L water; simmer 20 min.']),
  R('l_chicken_sarmie', 'Chicken mayo sandwiches', 'lunch', 20, { chicken_breast: 400, mayo: 80, bread: 8 }, ['Pan-fry and shred chicken.', 'Mix with mayo and make sandwiches.']),
  R('l_egg_wraps', 'Egg mayo wraps', 'lunch', 15, { eggs: 6, mayo: 60, wraps: 4, spinach: 60 }, ['Boil and chop eggs, mix with mayo.', 'Fill wraps with egg and spinach.']),
  R('l_quesadilla', 'Bean & cheese quesadillas', 'lunch', 15, { wraps: 4, baked_beans: 2, cheese: 120 }, ['Fill wraps with beans and cheese.', 'Toast in a pan until crisp.']),
  R('l_rice_bowl', 'Chickpea, rice & avo bowl', 'lunch', 20, { rice: 300, chickpeas: 2, tomato: 300, onion: 100, avocado: 2 }, ['Cook rice.', 'Top with chickpeas, chopped tomato, onion and avo.']),
  R('l_pilchards_toast', 'Pilchards on toast', 'lunch', 10, { pilchards: 1, onion: 100, bread: 8 }, ['Heat pilchards with sliced onion.', 'Serve on toast.']),
  R('l_butternut_soup', 'Butternut soup', 'lunch', 35, { butternut: 1, onion: 150, carrot: 200, stock: 2 }, ['Simmer butternut, onion and carrot in stock 25 min.', 'Blend smooth.']),
  R('l_chicken_avo_salad', 'Chicken & avo salad', 'lunch', 20, { chicken_breast: 500, avocado: 2, tomato: 300, spinach: 150 }, ['Grill and slice chicken.', 'Toss with spinach, tomato and avo.'], true),
  R('l_tuna_salad', 'Tuna & egg salad', 'lunch', 15, { tuna: 2, eggs: 4, tomato: 300, spinach: 150 }, ['Boil eggs.', 'Toss tuna, eggs, tomato and spinach.'], true),
  // Dinner
  R('d_chicken_curry', 'Chicken & potato curry with rice', 'dinner', 50, { chicken_pieces: 1200, onion: 200, tomato_can: 1, potato: 400, curry: 15, rice: 300, oil: 30 }, ['Brown chicken and onion with curry powder.', 'Add tomatoes and potato, simmer 35 min.', 'Serve with rice.']),
  R('d_bolognese', 'Spaghetti bolognese', 'dinner', 40, { mince: 500, pasta: 500, tomato_can: 2, onion: 150, carrot: 150, oil: 15 }, ['Brown mince with onion and carrot.', 'Add tomatoes, simmer 25 min.', 'Serve on spaghetti.']),
  R('d_wors_pap', 'Boerewors, pap & chakalaka', 'dinner', 30, { boerewors: 600, maize_meal: 400, chakalaka: 1 }, ['Cook stiff pap.', 'Grill or braai boerewors.', 'Serve with warm chakalaka.']),
  R('d_bobotie', 'Bobotie & rice', 'dinner', 60, { mince: 500, bread: 2, milk: 250, eggs: 2, onion: 150, curry: 10, rice: 300, oil: 15 }, ['Fry onion and mince with curry.', 'Mix in milk-soaked bread, top with egg-milk custard.', 'Bake 30 min at 180°C; serve with rice.']),
  R('d_lentil_curry', 'Lentil coconut curry', 'dinner', 35, { lentils: 300, coconut_milk: 1, onion: 150, tomato_can: 1, curry: 15, rice: 300, oil: 15 }, ['Fry onion with curry powder.', 'Add lentils, tomatoes, coconut milk and 500 ml water; simmer 20 min.', 'Serve with rice.']),
  R('d_hake_chips', 'Oven hake, chips & slaw', 'dinner', 40, { hake: 600, potato: 1000, tomato: 200, cabbage: 0.25, oil: 30 }, ['Roast potato wedges 35 min at 220°C.', 'Bake hake for the last 15 min.', 'Serve with shredded cabbage and tomato.']),
  R('d_fishcakes', 'Pilchard fishcakes & mash', 'dinner', 40, { pilchards: 2, potato: 1000, eggs: 1, flour: 50, onion: 100, oil: 30 }, ['Boil and mash potatoes.', 'Mix some mash with pilchards, onion, egg and flour; fry patties.', 'Serve with remaining mash.']),
  R('d_samp_beans', 'Samp & beans with chakalaka', 'dinner', 120, { samp: 500, chakalaka: 1, onion: 100 }, ['Soak samp overnight, simmer 1.5–2 h until soft.', 'Stir in fried onion; serve with chakalaka.']),
  R('d_cottage_pie', 'Cottage pie', 'dinner', 60, { mince: 500, potato: 1000, carrot: 200, onion: 150, frozen_peas: 200, butter: 30, milk: 100 }, ['Cook mince with onion, carrot and peas.', 'Top with buttery mash.', 'Bake 20 min at 200°C.']),
  R('d_peri_chicken', 'Peri-peri chicken & sweet potato', 'dinner', 50, { chicken_pieces: 1200, sweet_potato: 800, peri: 60, broccoli: 1 }, ['Coat chicken in peri-peri sauce.', 'Roast with sweet potato 40 min at 200°C.', 'Steam broccoli to serve.']),
  R('d_soya_bolognese', 'Soya mince bolognese', 'dinner', 30, { soya: 200, pasta: 500, tomato_can: 2, onion: 150, carrot: 150, oil: 15 }, ['Fry onion and carrot.', 'Add soya mince, tomatoes and 300 ml water; simmer 15 min.', 'Serve on pasta.']),
  R('d_chickpea_stew', 'Chickpea & spinach stew', 'dinner', 30, { chickpeas: 2, spinach: 200, tomato_can: 1, onion: 150, rice: 300, curry: 10, oil: 15 }, ['Fry onion with spices.', 'Add tomatoes and chickpeas; simmer 15 min, stir in spinach.', 'Serve with rice.']),
  R('d_pork_mash', 'Pork chops, mash & veg', 'dinner', 35, { pork_chops: 800, potato: 1000, frozen_veg: 400, butter: 30, milk: 100 }, ['Pan-fry chops.', 'Make mash; steam veg.']),
  R('d_mushroom_pasta', 'Creamy mushroom & spinach pasta', 'dinner', 25, { pasta: 500, mushrooms: 250, spinach: 150, cheese: 100, milk: 300, garlic: 0.25, butter: 20 }, ['Fry mushrooms and garlic in butter.', 'Add milk and cheese to make a sauce; stir in spinach.', 'Toss with pasta.']),
  R('d_beef_stew', 'Beef stew & rice', 'dinner', 120, { beef_stew: 800, potato: 500, carrot: 300, onion: 150, stock: 2, rice: 300, oil: 15 }, ['Brown beef and onion.', 'Add stock, carrot and potato; simmer 1.5 h.', 'Serve with rice.']),
  R('d_stirfry', 'Chicken stir-fry & rice', 'dinner', 25, { chicken_breast: 500, green_pepper: 2, carrot: 200, cabbage: 0.25, soy_sauce: 40, rice: 300, oil: 15 }, ['Stir-fry sliced chicken.', 'Add veg and soy sauce.', 'Serve with rice.']),
  R('d_egg_fried_rice', 'Egg fried rice', 'dinner', 25, { rice: 300, eggs: 4, frozen_peas: 200, carrot: 150, soy_sauce: 40, onion: 100, oil: 20 }, ['Cook rice and cool.', 'Fry veg, push aside, scramble eggs.', 'Toss everything with rice and soy sauce.']),
  R('d_butternut_curry', 'Butternut & chickpea curry', 'dinner', 40, { butternut: 1, chickpeas: 1, coconut_milk: 1, onion: 100, curry: 15, rice: 300, oil: 15 }, ['Fry onion with curry powder.', 'Add cubed butternut, chickpeas and coconut milk; simmer 25 min.', 'Serve with rice.']),
  R('d_tuna_bake', 'Tuna pasta bake', 'dinner', 40, { pasta: 500, tuna: 2, cheese: 120, milk: 400, flour: 30, butter: 30, frozen_peas: 150 }, ['Make a white sauce with butter, flour and milk.', 'Mix with pasta, tuna and peas; top with cheese.', 'Bake 20 min at 200°C.']),
  R('d_mince_cabbage', 'Mince & cabbage stir-fry', 'dinner', 25, { mince: 500, cabbage: 0.5, onion: 100, carrot: 150, oil: 15 }, ['Brown mince with onion.', 'Add shredded cabbage and carrot; cook until tender.'], true),
  R('d_hake_veg', 'Hake with roast butternut & broccoli', 'dinner', 40, { hake: 600, butternut: 1, broccoli: 1, oil: 30 }, ['Roast cubed butternut 25 min at 200°C.', 'Add hake and broccoli; roast 15 min more.'], true),
  R('d_garlic_chicken', 'Garlic chicken & broccoli', 'dinner', 25, { chicken_breast: 600, broccoli: 1, garlic: 0.5, butter: 30, spinach: 100 }, ['Pan-fry chicken in garlic butter.', 'Add broccoli and spinach; cook until tender.'], true),
  R('d_shakshuka', 'Shakshuka (eggs in tomato)', 'dinner', 25, { eggs: 8, tomato_can: 2, onion: 150, green_pepper: 2, oil: 15 }, ['Fry onion and pepper.', 'Add tomatoes, simmer 10 min.', 'Crack in eggs, cover and cook 6 min.'], true),
  // More breakfasts
  R('b_bacon_eggs', 'Bacon, eggs & grilled tomato', 'breakfast', 15, { bacon: 250, eggs: 8, tomato: 300, bread: 4 }, ['Fry bacon until crisp.', 'Fry eggs in the pan; grill halved tomatoes.', 'Serve with toast.'], true),
  R('b_french_toast', 'French toast with banana', 'breakfast', 15, { bread: 8, eggs: 4, milk: 200, banana: 2, butter: 20 }, ['Whisk eggs and milk; soak the bread.', 'Fry in butter until golden.', 'Top with sliced banana.']),
  R('b_mince_toast', 'Savoury mince on toast', 'breakfast', 25, { mince: 300, onion: 100, tomato_can: 1, bread: 8 }, ['Brown mince with onion.', 'Add tomatoes and simmer 10 min.', 'Spoon over toast.']),
  R('b_flapjacks', 'Flapjacks with yoghurt & banana', 'breakfast', 25, { flour: 250, eggs: 2, milk: 400, yoghurt: 300, banana: 2, butter: 20 }, ['Whisk flour, eggs and milk into a batter.', 'Cook spoonfuls in a buttered pan until bubbles form, then flip.', 'Serve with yoghurt and banana.']),
  // More lunches
  R('l_corn_fritters', 'Sweetcorn fritters & salad', 'lunch', 25, { sweetcorn: 2, flour: 150, eggs: 2, tomato: 300, spinach: 100, oil: 30 }, ['Mix drained corn, flour and eggs.', 'Fry spoonfuls until golden on both sides.', 'Serve with tomato and spinach.']),
  R('l_toasted_sarmie', 'Cheese & tomato toasted sarmies', 'lunch', 10, { bread: 8, cheese: 120, tomato: 200, butter: 30 }, ['Butter the outsides of the bread.', 'Fill with cheese and tomato.', 'Toast in a pan or sandwich press.']),
  R('l_tuna_pasta_salad', 'Tuna & sweetcorn pasta salad', 'lunch', 20, { pasta: 300, tuna: 2, sweetcorn: 1, mayo: 80, green_pepper: 1 }, ['Cook and cool the pasta.', 'Mix with tuna, corn, chopped pepper and mayo.']),
  R('l_bean_soup', 'Bean & vegetable soup', 'lunch', 35, { baked_beans: 2, carrot: 200, potato: 300, onion: 150, stock: 2, tomato_can: 1 }, ['Soften onion and carrot.', 'Add potato, tomatoes, beans, stock and 800 ml water.', 'Simmer 20 min.']),
  R('l_gem_squash', 'Mince-stuffed gem squash', 'lunch', 40, { gem_squash: 4, mince: 300, onion: 100, cheese: 80 }, ['Boil gem squash halves 15 min.', 'Brown mince with onion.', 'Fill the squash, top with cheese and grill 5 min.'], true),
  R('l_livers_toast', 'Peri-peri chicken livers on toast', 'lunch', 20, { chicken_livers: 500, peri: 40, onion: 150, bread: 8 }, ['Fry onion, add livers and cook 6 min.', 'Stir in peri-peri sauce.', 'Serve on toast.']),
  R('l_chickpea_wraps', 'Smashed chickpea & avo wraps', 'lunch', 10, { wraps: 4, chickpeas: 1, avocado: 2, tomato: 200, lemon: 1 }, ['Mash chickpeas with avo and lemon juice.', 'Fill wraps with the mash and sliced tomato.']),
  // More dinners
  R('d_livers_pap', 'Peri-peri chicken livers & pap', 'dinner', 30, { chicken_livers: 500, peri: 60, onion: 150, tomato_can: 1, maize_meal: 400 }, ['Cook soft pap.', 'Fry onion and livers, add tomatoes and peri-peri; simmer 10 min.', 'Serve over pap.']),
  R('d_mac_cheese', 'Macaroni & cheese with bacon', 'dinner', 35, { pasta: 500, cheese: 200, milk: 600, flour: 40, butter: 40, bacon: 150 }, ['Cook pasta; fry bacon pieces.', 'Make a cheese sauce with butter, flour, milk and cheese.', 'Mix everything and grill until bubbling.']),
  R('d_chicken_pasta', 'Creamy chicken & mushroom pasta', 'dinner', 30, { chicken_breast: 400, pasta: 500, mushrooms: 250, milk: 400, cheese: 80, flour: 30 }, ['Fry sliced chicken and mushrooms.', 'Stir in flour, then milk and cheese to make a sauce.', 'Toss with pasta.']),
  R('d_frikkadels', 'Frikkadels, mash & peas', 'dinner', 45, { mince: 500, onion: 100, eggs: 1, bread: 2, potato: 1000, frozen_peas: 300, butter: 30 }, ['Mix mince, grated onion, egg and soaked bread; shape balls.', 'Bake 25 min at 200°C.', 'Serve with mash and peas.']),
  R('d_chicken_casserole', 'Chicken & veg casserole', 'dinner', 70, { chicken_pieces: 1200, potato: 600, carrot: 300, onion: 150, stock: 2, frozen_peas: 200 }, ['Brown chicken.', 'Add veg and stock; cover and bake 50 min at 180°C.', 'Stir in peas for the last 5 min.']),
  R('d_hake_wraps', 'Crispy hake wraps with slaw', 'dinner', 30, { hake: 500, wraps: 6, cabbage: 0.25, carrot: 150, mayo: 60, lemon: 1, flour: 40, oil: 30 }, ['Dust hake in flour and pan-fry.', 'Toss shredded cabbage and carrot with mayo and lemon.', 'Fill wraps with fish and slaw.']),
  R('d_pilchard_curry', 'Pilchard curry & rice', 'dinner', 30, { pilchards: 2, onion: 150, tomato_can: 1, curry: 15, potato: 400, rice: 300, oil: 15 }, ['Fry onion with curry powder.', 'Add potato, tomatoes and pilchards; simmer 15 min.', 'Serve with rice.']),
  R('d_bean_curry', 'Bean curry & rice', 'dinner', 30, { baked_beans: 3, onion: 150, tomato_can: 1, curry: 15, rice: 300, spinach: 100, oil: 15 }, ['Fry onion with curry powder.', 'Add tomatoes and beans; simmer 15 min, stir in spinach.', 'Serve with rice.']),
  R('d_braai_chops', 'Braaied chops, mielies & tomato salad', 'dinner', 40, { pork_chops: 800, sweetcorn: 2, tomato: 300, onion: 100, spinach: 100 }, ['Braai or grill the chops.', 'Heat the corn with a little butter.', 'Serve with a tomato, onion and spinach salad.']),
  R('d_chakalaka_chicken', 'Chicken & chakalaka bake', 'dinner', 55, { chicken_pieces: 1200, chakalaka: 2, potato: 800 }, ['Put chicken and potato wedges in a dish.', 'Pour over chakalaka.', 'Bake 45 min at 200°C.']),
  R('d_bunny_chow', 'Bean bunny chow', 'dinner', 40, { bread: 20, baked_beans: 2, potato: 400, onion: 150, curry: 15, tomato_can: 1, oil: 15 }, ['Make a bean and potato curry.', 'Hollow out quarter loaves of bread.', 'Fill with curry and top with the bread you removed.']),
  R('d_lentil_bobotie', 'Lentil bobotie & rice', 'dinner', 55, { lentils: 250, onion: 150, bread: 2, milk: 250, eggs: 2, curry: 10, rice: 300, oil: 15 }, ['Cook lentils with onion and curry.', 'Mix in soaked bread; top with egg and milk.', 'Bake 25 min at 180°C; serve with rice.']),
  R('d_bean_chilli', 'Bean & sweet potato chilli', 'dinner', 40, { baked_beans: 2, sweet_potato: 600, tomato_can: 2, onion: 150, green_pepper: 1, rice: 300, oil: 15 }, ['Fry onion and pepper.', 'Add cubed sweet potato, tomatoes and beans; simmer 25 min.', 'Serve with rice.']),
  R('d_potato_omelette', 'Potato & onion omelette with salad', 'dinner', 30, { eggs: 8, potato: 500, onion: 150, spinach: 100, tomato: 200, oil: 30 }, ['Fry sliced potato and onion until soft.', 'Pour over beaten eggs and cook gently, then grill the top.', 'Serve with salad.']),
  R('d_chicken_rice', 'One-pot chicken & rice', 'dinner', 50, { chicken_pieces: 1000, rice: 300, onion: 150, tomato_can: 1, frozen_veg: 300, stock: 2, oil: 15 }, ['Brown chicken with onion.', 'Add rice, tomatoes, stock and 600 ml water.', 'Cover and cook 25 min; stir in veg for the last 5.']),
  R('d_lemon_hake', 'Lemon hake, potatoes & broccoli', 'dinner', 40, { hake: 600, lemon: 1, potato: 600, broccoli: 1, butter: 30 }, ['Roast potato chunks 25 min at 220°C.', 'Add hake with butter and lemon; roast 12 min.', 'Steam broccoli to serve.']),
  R('d_roast_chicken_veg', 'Roast chicken & veg', 'dinner', 55, { chicken_pieces: 1200, butternut: 1, broccoli: 1, onion: 150, oil: 30 }, ['Roast chicken with butternut and onion 45 min at 200°C.', 'Add broccoli for the last 10 min.'], true),

  // Breakfast (South African)
  R('b_tomato_smoor_eggs', 'Tomato smoor & fried eggs on toast', 'breakfast', 15, { eggs: 8, tomato: 400, onion: 150, bread: 8, oil: 15 }, ['Fry the sliced onion in oil until soft, then add chopped tomato and cook 5 min into a thick smoor.', 'Fry the eggs in a separate pan.', 'Serve the eggs and smoor on toast.']),
  R('b_umphokoqo', 'Umphokoqo (crumbly pap) with yoghurt', 'breakfast', 25, { maize_meal: 400, yoghurt: 600, sugar: 20 }, ['Bring 500 ml salted water to the boil and pour in the maize meal without stirring.', 'Cover and cook 5 min, then mix with a fork into crumbs and steam on low heat 15 min, fluffing now and then.', 'Serve warm or cold with yoghurt (amasi if you have it) and a little sugar.']),
  R('b_roosterkoek_eggs', 'Pan roosterkoek with eggs & tomato', 'breakfast', 75, { flour: 350, yeast: 10, sugar: 10, eggs: 6, tomato: 300, butter: 30 }, ['Mix flour, yeast, sugar and a pinch of salt with about 220 ml warm water into a soft dough; leave to rise 45 min.', 'Shape into 8 balls and cook in a dry, covered pan on low heat about 8 min a side until hollow when tapped.', 'Serve hot with butter, fried eggs and sliced tomato.']),
  R('b_pap_pb_banana', 'Soft pap with peanut butter & banana', 'breakfast', 15, { maize_meal: 300, peanut_butter: 60, banana: 2, sugar: 20 }, ['Whisk the maize meal into 1.2 L boiling water and simmer 10 min, stirring often.', 'Stir in the peanut butter and sugar.', 'Top with sliced banana.']),
  R('b_butternut_fritters', 'Butternut fritters with cinnamon sugar', 'breakfast', 35, { butternut: 0.5, flour: 150, eggs: 2, baking_powder: 10, sugar: 30, cinnamon: 5, oil: 60, yoghurt: 300 }, ['Boil the cubed butternut until soft, then drain and mash.', 'Mix in the eggs, flour and baking powder, then fry spoonfuls in hot oil until golden on both sides.', 'Dust with cinnamon sugar and serve with yoghurt.']),
  R('b_boerewors_eggs', 'Boerewors, eggs & grilled tomato', 'breakfast', 20, { boerewors: 400, eggs: 8, tomato: 300 }, ['Pan-fry the boerewors about 12 min, turning, until cooked through.', 'Fry the eggs in the same pan and grill the halved tomatoes.', 'Serve together.'], true),
  R('b_chakalaka_eggs', 'Chakalaka baked eggs & toast', 'breakfast', 20, { chakalaka: 1, eggs: 8, cheese: 60, bread: 4 }, ['Heat the chakalaka in a pan until bubbling.', 'Make 8 hollows, crack in the eggs and scatter over the cheese.', 'Cover and cook 6 min on low heat; serve with toast.']),
  R('b_mealie_bread', 'Mealie bread with butter', 'breakfast', 60, { creamed_corn: 1, flour: 250, eggs: 2, baking_powder: 15, milk: 125, butter: 40, cheese: 60 }, ['Mix the creamed corn, eggs, milk and 20 g melted butter, then fold in the flour, baking powder, cheese and a pinch of salt.', 'Pour into a greased loaf tin and bake 45 min at 180°C.', 'Slice warm and serve with the rest of the butter.']),
  R('b_beans_toast', 'Baked beans & cheese on toast', 'breakfast', 10, { baked_beans: 2, bread: 8, cheese: 80 }, ['Heat the baked beans.', 'Toast the bread.', 'Spoon over the beans and top with grated cheese.']),
  R('b_morogo_eggs_pap', 'Morogo-style spinach & egg scramble with pap', 'breakfast', 25, { maize_meal: 250, spinach: 250, eggs: 6, onion: 100, tomato: 200, oil: 15 }, ['Cook soft pap with the maize meal and 1 L water, about 15 min.', 'Fry the onion and tomato, add the chopped spinach and cook until wilted.', 'Stir in the beaten eggs and scramble gently; serve with the pap.']),
  R('b_smoor_avo_toast', 'Tomato smoor & avo toast', 'breakfast', 15, { tomato: 500, onion: 150, bread: 8, avocado: 2, oil: 15 }, ['Fry the onion in oil until soft, add chopped tomato and cook 5 min.', 'Toast the bread and top with sliced avo.', 'Spoon the warm smoor over and season with salt and pepper.']),
  // Lunch (South African)
  R('l_boerewors_rolls', 'Boerewors rolls with chakalaka', 'lunch', 20, { boerewors: 500, rolls: 4, chakalaka: 1, onion: 100, oil: 10 }, ['Braai or pan-fry the boerewors about 12 min until cooked through.', 'Fry the sliced onion in oil until soft and heat the chakalaka.', 'Fill the rolls with wors, onion and chakalaka.']),
  R('l_braai_broodjies', 'Braai broodjies', 'lunch', 15, { bread: 8, cheese: 120, tomato: 200, onion: 80, butter: 30 }, ['Butter the outsides of the bread.', 'Fill with grated cheese, sliced tomato and thinly sliced onion.', 'Toast in a closed grid over the coals, or in a pan, until golden and melted.']),
  R('l_morogo_pap', 'Morogo-style spinach & pap', 'lunch', 30, { maize_meal: 400, spinach: 500, onion: 150, tomato: 300, oil: 20 }, ['Cook stiff pap with the maize meal and about 1 L water, 20 min.', 'Fry the onion in oil, add chopped tomato and cook 5 min.', 'Add the chopped spinach and cook until soft; serve with the pap.']),
  R('l_sousboontjies', 'Sousboontjies on toast', 'lunch', 20, { sugar_beans: 2, onion: 100, vinegar: 30, sugar: 20, bread: 8 }, ['Soften the chopped onion in a little water.', 'Add the drained beans, vinegar and sugar and simmer 10 min, mashing a few beans to thicken.', 'Season and serve on toast.']),
  R('l_pilchards_pap', 'Pilchards in tomato gravy with pap', 'lunch', 25, { pilchards: 2, onion: 150, tomato: 300, maize_meal: 300 }, ['Cook soft pap with the maize meal and 1.2 L water, about 15 min.', 'Soften the onion, add chopped tomato and cook 5 min.', 'Add the pilchards with their sauce and heat through; serve over the pap.']),
  R('l_tuna_chakalaka_wraps', 'Tuna & chakalaka wraps', 'lunch', 10, { wraps: 4, tuna: 2, chakalaka: 1, cabbage: 0.2 }, ['Mix the drained tuna with the chakalaka.', 'Fill the wraps with the tuna mix and shredded cabbage.', 'Roll up and serve.']),
  R('l_mince_jaffles', 'Mince & cheese jaffles', 'lunch', 25, { mince: 300, onion: 100, bread: 8, cheese: 60, butter: 30 }, ['Brown the mince with the onion and season well.', 'Butter the outsides of the bread and fill with mince and cheese.', 'Toast in a jaffle iron or pan until golden.']),
  R('l_chip_roll', 'Slap chip rolls', 'lunch', 30, { potato: 800, oil: 60, rolls: 4, vinegar: 30 }, ['Cut the potatoes into thick chips and boil 5 min, then drain and dry.', 'Fry in the oil until soft and golden.', 'Sprinkle with vinegar and salt and pile into the rolls.']),
  R('l_coronation_wraps', 'Curried chicken mayo wraps', 'lunch', 20, { chicken_breast: 400, mayo: 60, yoghurt: 100, curry: 5, wraps: 4, cabbage: 0.15 }, ['Pan-fry the chicken until cooked, then cool and shred.', 'Mix the mayo, yoghurt and curry powder and stir through the chicken.', 'Fill the wraps with chicken and shredded cabbage.']),
  R('l_potato_egg_salad', 'Potato & egg salad', 'lunch', 25, { potato: 800, eggs: 6, mayo: 80, onion: 50, spinach: 100 }, ['Boil the cubed potatoes 12 min and the eggs 8 min; cool.', 'Mix the potato and chopped egg with mayo and finely chopped onion.', 'Serve on spinach leaves.']),
  R('l_chickpea_roti', 'Chickpea & potato curry rotis', 'lunch', 25, { chickpeas: 2, potato: 300, onion: 100, masala: 10, tomato_can: 1, wraps: 4, oil: 15 }, ['Fry the onion with the masala in oil for 2 min.', 'Add the small-cubed potato, tomatoes and drained chickpeas; simmer 15 min until the potato is soft.', 'Spoon into warmed wraps and roll up.']),
  R('l_sheba_pap', 'Pap & sheba (tomato gravy)', 'lunch', 25, { maize_meal: 400, tomato: 500, onion: 150, green_pepper: 1, oil: 20 }, ['Cook stiff pap with the maize meal and about 1 L water, 20 min.', 'Fry the onion and pepper in oil, add chopped tomato and simmer 10 min into a thick gravy.', 'Serve the sheba over the pap.']),
  R('l_kerrie_eiers', 'Kerrie-eiers (curried eggs) on bread', 'lunch', 20, { eggs: 8, onion: 150, curry: 10, vinegar: 30, sugar: 15, bread: 8 }, ['Boil the eggs 8 min, cool and quarter.', 'Fry the sliced onion with the curry powder, then add vinegar, sugar and 50 ml water and simmer 3 min.', 'Pour over the eggs and serve with bread.']),
  R('l_peri_chicken_slaw', 'Peri-peri chicken, slaw & avo', 'lunch', 20, { chicken_breast: 500, peri: 40, cabbage: 0.3, carrot: 150, mayo: 40, lemon: 1, avocado: 2 }, ['Coat the chicken in peri-peri sauce and pan-fry until cooked; slice.', 'Toss shredded cabbage and grated carrot with mayo and lemon juice.', 'Serve the chicken on the slaw with sliced avo.'], true),
  R('l_bean_chakalaka_pap', 'Bean & chakalaka stew with pap', 'lunch', 25, { sugar_beans: 2, chakalaka: 1, onion: 100, maize_meal: 300, oil: 15 }, ['Cook soft pap with the maize meal and 1.2 L water, about 15 min.', 'Fry the onion in oil, add the drained beans and chakalaka and simmer 8 min.', 'Serve over the pap.']),
  // Dinner (South African)
  R('d_kerrie_mince', 'Kerrie-mince (curried mince) & rice', 'dinner', 35, { mince: 500, onion: 150, potato: 300, carrot: 150, curry: 15, tomato_can: 1, frozen_peas: 150, rice: 300, oil: 15 }, ['Fry the onion with the curry powder, then brown the mince.', 'Add the diced potato and carrot, tomatoes and 200 ml water; simmer 20 min, adding the peas for the last 5.', 'Serve with rice.']),
  R('d_cape_malay_chicken', 'Cape Malay chicken curry & sambal', 'dinner', 55, { chicken_pieces: 1000, onion: 200, garlic: 0.5, curry: 15, cinnamon: 3, sugar: 10, tomato_can: 1, tomato: 200, rice: 300, oil: 20 }, ['Fry the onion and garlic in oil, add the curry powder and cinnamon, then brown the chicken.', 'Add the tinned tomatoes, sugar and 200 ml water; cover and simmer 35 min.', 'Serve with rice and a quick sambal of chopped tomato, salt and a little vinegar or lemon.']),
  R('d_denningvleis', 'Denningvleis (sweet-sour lamb) & rice', 'dinner', 120, { lamb: 800, onion: 300, garlic: 0.5, vinegar: 60, sugar: 30, rice: 300, oil: 15 }, ['Brown the lamb in oil, then add the sliced onion and garlic and cook until soft.', 'Add 300 ml water, cover and simmer gently 1.5 h until tender.', 'Stir in the vinegar and sugar, simmer 10 min more and serve with rice.']),
  R('d_tomato_bredie', 'Tomato bredie with beef & rice', 'dinner', 120, { beef_stew: 800, tomato: 600, tomato_can: 1, onion: 200, potato: 300, sugar: 10, cinnamon: 2, rice: 250, oil: 15 }, ['Brown the beef in oil, then add the onion and cook until soft.', 'Add chopped fresh and tinned tomatoes, cinnamon, sugar and 200 ml water; cover and simmer 1 h.', 'Add the potato and simmer 30 min more until thick; serve with rice.']),
  R('d_lamb_potjie', 'Lamb & vegetable potjie', 'dinner', 150, { lamb: 900, potato: 600, carrot: 300, butternut: 0.5, onion: 200, green_pepper: 1, stock: 2, oil: 20 }, ['Brown the lamb and onion in a heavy pot or potjie.', 'Add the stock and 300 ml water, cover and simmer 1 h.', 'Layer the potato, carrot, butternut and pepper on top without stirring; cover and cook 1 h more.']),
  R('d_umngqusho_beef', 'Umngqusho with beef', 'dinner', 150, { samp: 400, beef_stew: 500, onion: 150, tomato_can: 1, stock: 2, oil: 15 }, ['Soak the samp and beans overnight, then simmer 1.5 h until nearly soft.', 'Brown the beef and onion, add the tomatoes, stock and 300 ml water; simmer 1 h.', 'Stir the samp into the beef and cook 20 min more until creamy.']),
  R('d_umngqusho_butternut', 'Umngqusho with butternut & spinach', 'dinner', 120, { samp: 400, butternut: 0.5, spinach: 200, onion: 150, curry: 5, oil: 20 }, ['Soak the samp and beans overnight, then simmer 1.5 h until soft.', 'Fry the onion with the curry powder, add the cubed butternut and cook 15 min with a splash of water.', 'Stir in the samp and spinach and cook until the spinach wilts.']),
  R('d_vetkoek_mince', 'Vetkoek with curried mince', 'dinner', 90, { flour: 400, yeast: 10, sugar: 15, oil: 80, mince: 400, onion: 150, carrot: 100, tomato_can: 1, curry: 10 }, ['Mix flour, yeast, sugar, a pinch of salt and about 250 ml warm water into a soft dough; leave to rise 45 min.', 'Brown the mince with the onion, carrot and curry powder, add the tomatoes and simmer 20 min.', 'Shape the dough into 8 balls and fry in hot oil about 4 min a side until golden; split and fill with mince.']),
  R('d_chicken_bunny', 'Chicken bunny chow', 'dinner', 60, { bread: 20, chicken_breast: 600, potato: 400, onion: 150, masala: 15, garlic: 0.5, tomato_can: 1, oil: 20 }, ['Fry the onion and garlic with the masala, add the cubed chicken and brown.', 'Add the potato, tomatoes and 300 ml water; simmer 25 min until the potato is soft.', 'Hollow out quarter loaves of bread, fill with curry and top with the bread you removed.']),
  R('d_durban_bean_curry', 'Durban sugar bean curry & rice', 'dinner', 35, { sugar_beans: 3, potato: 300, onion: 150, tomato: 300, masala: 15, garlic: 0.5, rice: 300, oil: 20 }, ['Fry the onion and garlic with the masala for 2 min.', 'Add the chopped tomato, cubed potato and 300 ml water; simmer 15 min.', 'Add the drained beans, simmer 5 min more and serve with rice.']),
  R('d_hake_curry', 'Durban-style hake curry & rice', 'dinner', 30, { hake: 600, onion: 150, tomato_can: 1, tomato: 200, masala: 15, garlic: 0.5, rice: 300, oil: 20 }, ['Fry the onion and garlic with the masala, then add both tomatoes and simmer 10 min.', 'Add the hake in chunks and simmer gently 8 min without stirring too much.', 'Serve with rice.']),
  R('d_pickled_fish', 'Cape pickled fish with bread', 'dinner', 40, { hake: 800, onion: 400, vinegar: 250, sugar: 40, curry: 15, flour: 40, oil: 40, bread: 4 }, ['Dust the hake in flour and fry in oil until golden.', 'Simmer sliced onion in the vinegar, sugar, curry powder and 150 ml water for 10 min.', 'Pour over the fish, cool and refrigerate overnight; serve with bread.']),
  R('d_tomato_frikkadels', 'Frikkadels in tomato sauce & rice', 'dinner', 45, { mince: 500, onion: 100, eggs: 1, bread: 2, tomato_can: 2, rice: 300, oil: 15 }, ['Mix the mince, grated onion, egg and soaked bread; shape into balls.', 'Brown the balls in oil, add the tomatoes and 100 ml water and simmer 20 min.', 'Serve with rice.']),
  R('d_lentil_frikkadels', 'Lentil frikkadels, mash & peas', 'dinner', 50, { lentils: 250, onion: 100, eggs: 1, flour: 50, potato: 800, butter: 30, milk: 100, frozen_peas: 200 }, ['Simmer the lentils in water 15 min until soft and dry; mash with grated onion, egg and flour.', 'Shape into patties and bake 20 min at 200°C, turning once.', 'Serve with buttery mash and peas.']),
  R('d_koolbredie', 'Koolbredie (lamb & cabbage stew)', 'dinner', 120, { lamb: 700, cabbage: 0.5, potato: 600, onion: 150, oil: 15 }, ['Brown the lamb and onion in oil.', 'Add 300 ml water, cover and simmer 1 h.', 'Add the shredded cabbage and cubed potato and simmer 40 min more until soft.']),
  R('d_cabbage_bean_stew', 'Cabbage, potato & bean stew', 'dinner', 40, { cabbage: 0.5, potato: 800, sugar_beans: 2, onion: 150, carrot: 200, tomato_can: 1, curry: 5, oil: 20 }, ['Fry the onion and carrot with the curry powder.', 'Add the cubed potato, tomatoes and 400 ml water; simmer 15 min.', 'Add the shredded cabbage and beans and simmer 15 min more.']),
  R('d_sunday_roast', 'Sunday roast chicken, potatoes & gem squash', 'dinner', 80, { chicken_pieces: 1200, potato: 800, gem_squash: 4, butter: 20, frozen_peas: 200, oil: 20 }, ['Roast the seasoned chicken and potato chunks in oil for 1 h at 200°C.', 'Boil the halved gem squash 15 min, then add a little butter to each.', 'Serve with peas.']),
  R('d_creamy_livers', 'Creamy peri-peri chicken livers & rice', 'dinner', 25, { chicken_livers: 500, peri: 50, onion: 150, garlic: 0.25, milk: 200, spinach: 150, rice: 300, oil: 15 }, ['Fry the onion and garlic, then add the livers and cook 6 min.', 'Stir in peri-peri sauce and milk and simmer 5 min; add the spinach to wilt.', 'Serve with rice.']),
  R('d_braai_chicken_sheba', 'Braaied chicken, pap & sheba', 'dinner', 50, { chicken_pieces: 1000, maize_meal: 300, tomato: 400, onion: 150, oil: 20 }, ['Season the chicken and braai or roast 40 min at 200°C.', 'Cook stiff pap with the maize meal and about 800 ml water.', 'Fry the onion in oil, add chopped tomato and simmer 10 min into sheba; serve together.']),
  R('d_chicken_breyani', 'Chicken breyani', 'dinner', 75, { chicken_pieces: 800, rice: 300, lentils: 80, potato: 300, onion: 150, yoghurt: 150, masala: 15, tomato: 200, oil: 30 }, ['Fry the onion until golden, then add masala, chicken, chopped tomato and yoghurt; cook 20 min.', 'Par-boil the rice and lentils separately; fry the potato cubes until golden.', 'Layer rice, lentils and potato over the chicken, add 200 ml water, cover tightly and steam 30 min on low heat.']),
  R('d_hake_smoor', 'Hake in tomato smoor with pap', 'dinner', 35, { hake: 600, tomato: 500, onion: 200, green_pepper: 1, maize_meal: 300, oil: 20 }, ['Cook soft pap with the maize meal and 1.2 L water.', 'Fry the onion and pepper, add chopped tomato and simmer 10 min.', 'Lay the hake in the smoor, cover and cook 8 min; serve with the pap.']),
  R('d_chicken_sosaties', 'Chicken sosaties & avo salad', 'dinner', 35, { chicken_breast: 800, onion: 150, green_pepper: 2, curry: 10, yoghurt: 100, avocado: 2, tomato: 300 }, ['Mix the yoghurt and curry powder and coat the cubed chicken; marinate 15 min.', 'Thread onto skewers with onion and pepper and braai or grill 12 min, turning.', 'Serve with a salad of avo and tomato.'], true),
  R('d_wors_chakalaka_cabbage', 'Boerewors with chakalaka & cabbage', 'dinner', 25, { boerewors: 600, chakalaka: 1, cabbage: 0.5, onion: 100, oil: 10 }, ['Braai or pan-fry the boerewors about 12 min.', 'Fry the onion and shredded cabbage in oil until just soft.', 'Stir in the chakalaka, heat through and serve with the wors.'], true),
  R('d_bobotie_peppers', 'Bobotie-stuffed peppers', 'dinner', 45, { mince: 500, green_pepper: 3, onion: 150, eggs: 2, milk: 150, curry: 10, spinach: 100, oil: 10 }, ['Fry the onion with the curry powder and brown the mince.', 'Fill the halved peppers with mince and pour over the eggs whisked with the milk.', 'Bake 25 min at 180°C and serve with wilted spinach.'], true),
  R('d_chakalaka_mince_pap', 'Chakalaka mince & pap', 'dinner', 30, { mince: 500, chakalaka: 2, onion: 100, maize_meal: 350 }, ['Cook stiff pap with the maize meal and about 900 ml water.', 'Brown the mince with the onion.', 'Stir in the chakalaka and simmer 10 min; serve with the pap.']),
  R('d_soya_kerrie_mince', 'Soya kerrie-mince & rice', 'dinner', 35, { soya: 200, onion: 150, potato: 300, carrot: 150, curry: 15, tomato_can: 1, frozen_peas: 150, rice: 300, oil: 20 }, ['Fry the onion with the curry powder.', 'Add the soya mince, diced potato and carrot, tomatoes and 500 ml water; simmer 20 min.', 'Add the peas for the last 5 min and serve with rice.']),
  R('d_durban_lamb_curry', 'Durban lamb curry & rice', 'dinner', 100, { lamb: 700, potato: 400, onion: 200, tomato: 300, masala: 20, garlic: 0.5, rice: 250, oil: 20 }, ['Fry the onion and garlic with the masala, then brown the lamb.', 'Add the chopped tomato and 300 ml water; cover and simmer 1 h.', 'Add the potato and simmer 25 min more; serve with rice.']),
  // ---- Itafele (township edition) ----
  // Breakfast (Itafile)
  RI('b_i_mabele', 'Mabele (sorghum) porridge with milk', 'breakfast', 20, { mabele: 300, milk: 400, sugar: 40 }, ['Mix the mabele with 300 ml cold water into a paste.', 'Stir it into 900 ml boiling salted water and simmer 15 min, stirring often.', 'Serve with warm milk and sugar.']),
  RI('b_i_ting', 'Ting (sour sorghum porridge)', 'breakfast', 25, { mabele: 300, sugar: 30 }, ['The night before, mix the mabele with 500 ml lukewarm water, cover and leave in a warm place to sour.', 'In the morning stir the soured mix into 800 ml boiling water and simmer 15 min, stirring often.', 'Serve warm with a little sugar.']),
  RI('b_i_ilambazi', 'Ilambazi (soft pap) with sugar', 'breakfast', 15, { maize_meal: 320, sugar: 40 }, ['Mix the maize meal with 300 ml cold water into a paste.', 'Stir it into 1.2 L boiling salted water and simmer 10 min, stirring so it stays smooth.', 'Serve with sugar (and milk if you have it).']),
  RI('b_i_eggs_polony', 'Fried eggs, polony & bread', 'breakfast', 15, { eggs: 6, polony: 200, white_bread: 8, margarine: 30, tomato: 200 }, ['Fry the polony slices in a dry pan until the edges curl.', 'Fry the eggs in the same pan.', 'Serve with buttered bread and sliced tomato.']),
  RI('b_i_egg_tomato_bread', 'Egg & tomato with bread', 'breakfast', 15, { eggs: 6, tomato: 300, onion: 100, oil: 10, white_bread: 8, margarine: 30 }, ['Fry the onion in oil until soft, then add the chopped tomato and cook 5 min.', 'Pour in the beaten eggs and stir gently until just set.', 'Serve with bread and margarine.']),
  RI('b_i_russians_eggs', 'Russians, eggs & bread', 'breakfast', 15, { russians: 400, eggs: 4, white_bread: 8 }, ['Split the russians and fry them about 6 min until browned.', 'Fry the eggs in the same pan.', 'Serve with bread.']),
  RI('b_i_sweet_potato', 'Boiled sweet potatoes with margarine', 'breakfast', 30, { sweet_potato: 1000, margarine: 40 }, ['Wash the sweet potatoes and boil them in their skins 25 min until soft.', 'Serve warm with a little margarine and a pinch of salt.']),
  RI('b_i_egg_atchar', 'Fried egg & atchar sandwiches', 'breakfast', 10, { eggs: 6, white_bread: 8, atchar: 80, margarine: 20, oil: 10 }, ['Fry the eggs in oil.', 'Spread the bread with margarine and a little atchar.', 'Add the eggs and close the sandwiches.']),
  // Lunch (Itafile)
  RI('l_i_umphokoqo_amasi', 'Umphokoqo with amasi', 'lunch', 25, { maize_meal: 400, amasi: 1000 }, ['Bring 500 ml salted water to the boil and pour in the maize meal without stirring.', 'Cover and cook 5 min, then mix with a fork into crumbs and steam on low heat 15 min.', 'Cool and serve with cold amasi poured over.']),
  RI('l_i_amagwinya_polony', 'Amagwinya (vetkoek) with polony', 'lunch', 90, { flour: 400, yeast: 10, sugar: 15, oil: 80, polony: 200 }, ['Mix the flour, yeast, sugar, a pinch of salt and about 250 ml warm water into a soft dough; leave to rise 45 min.', 'Shape into 8 balls and fry in hot oil about 4 min a side until golden.', 'Split while warm and fill with sliced polony.']),
  RI('l_i_spinach_potato', 'Spinach & potato with bread', 'lunch', 30, { potato: 800, spinach: 250, onion: 100, tomato: 200, curry: 5, oil: 20, white_bread: 8 }, ['Fry the onion with the curry powder, then add the cubed potato, tomato and 200 ml water.', 'Cover and simmer 15 min until the potato is soft.', 'Stir in the chopped spinach until wilted and serve with bread.']),
  RI('l_i_potato_polony', 'Potato & polony stew with bread', 'lunch', 30, { potato: 800, polony: 250, onion: 100, tomato_can: 1, curry: 5, oil: 15, white_bread: 8 }, ['Fry the onion with the curry powder, then add the cubed potato, tomatoes and 200 ml water.', 'Simmer 15 min, then add the cubed polony and cook 5 min more.', 'Serve with bread.']),
  RI('l_i_egg_tomato_pap', 'Egg & tomato with pap', 'lunch', 25, { eggs: 6, tomato: 400, onion: 100, oil: 15, maize_meal: 300 }, ['Cook stiff pap with the maize meal and about 800 ml water, 20 min.', 'Fry the onion, add the chopped tomato and cook 5 min.', 'Stir in the beaten eggs until just set and serve with the pap.']),
  RI('l_i_russians_chips', 'Russians, chips & atchar', 'lunch', 30, { russians: 400, potato: 800, oil: 60, atchar: 40 }, ['Cut the potatoes into chips, boil 5 min, then drain and dry.', 'Fry the chips in the oil until golden; fry the split russians in a pan.', 'Serve with a spoon of atchar.']),
  RI('l_i_gizzards_pap', 'Chicken gizzards in tomato gravy with pap', 'lunch', 60, { chicken_gizzards: 500, onion: 150, tomato: 300, curry: 5, oil: 20, maize_meal: 300 }, ['Boil the cleaned gizzards in salted water 35 min until tender; drain.', 'Fry the onion with the curry powder, add the chopped tomato and gizzards and simmer 10 min.', 'Serve with stiff pap.']),
  RI('l_i_soya_pap', 'Soya mince stew with pap', 'lunch', 30, { soya: 150, onion: 100, carrot: 150, tomato_can: 1, curry: 10, oil: 20, maize_meal: 350 }, ['Cook stiff pap with the maize meal and about 900 ml water.', 'Fry the onion and grated carrot with the curry powder.', 'Add the soya mince, tomatoes and 400 ml water; simmer 10 min and serve with the pap.']),
  RI('l_i_butternut_pap', 'Mashed butternut with pap', 'lunch', 30, { butternut: 1, margarine: 30, sugar: 20, maize_meal: 350 }, ['Cook stiff pap with the maize meal and about 900 ml water.', 'Boil the peeled, cubed butternut 15 min until soft; drain.', 'Mash with margarine, sugar and a pinch of salt and serve with the pap.']),
  RI('l_i_pap_chakalaka_eggs', 'Pap, chakalaka & boiled eggs', 'lunch', 25, { maize_meal: 350, chakalaka: 1, eggs: 6 }, ['Cook stiff pap with the maize meal and about 900 ml water.', 'Boil the eggs 8 min, then cool and peel.', 'Serve the pap with warm chakalaka and halved eggs.']),
  RI('l_i_polony_sarmie', 'Polony, cheese & atchar sandwiches', 'lunch', 10, { white_bread: 8, polony: 160, cheese: 60, atchar: 40, margarine: 20 }, ['Spread the bread with margarine.', 'Fill with polony, sliced cheese and a little atchar.', 'Close and cut in half.']),
  RI('l_i_rice_beans', 'Rice, sugar beans & chakalaka', 'lunch', 25, { rice: 300, sugar_beans: 2, chakalaka: 1 }, ['Cook the rice.', 'Heat the drained beans with the chakalaka for 5 min.', 'Serve over the rice.']),
  // Dinner (Itafile)
  RI('d_i_amanqina', 'Amanqina (chicken feet) stew with pap', 'dinner', 70, { chicken_feet: 800, onion: 150, tomato: 300, potato: 300, curry: 10, oil: 20, maize_meal: 350 }, ['Clean the chicken feet, trim the nails and boil 20 min; drain.', 'Fry the onion with the curry powder, add the feet, chopped tomato, cubed potato and 400 ml water; simmer 30 min.', 'Serve with stiff pap.']),
  RI('d_i_mogodu', 'Mogodu (tripe) with pap', 'dinner', 180, { tripe: 1000, onion: 150, curry: 5, maize_meal: 400 }, ['Rinse the cleaned tripe well, cut into pieces and cover with salted water.', 'Simmer 2.5 h until very tender, topping up the water as needed.', 'Add the onion and curry powder for the last 20 min and serve with stiff pap.']),
  RI('d_i_soup_bones', 'Beef soup bones with veg & pap', 'dinner', 120, { soup_bones: 800, potato: 400, carrot: 200, cabbage: 0.25, onion: 150, soup_powder: 50, maize_meal: 350 }, ['Brown the soup bones with the onion, then cover with 1.5 L water and simmer 1 h.', 'Add the potato, carrot and cabbage and simmer 25 min.', 'Stir in the soup powder mixed with a little cold water, cook 5 min to thicken and serve with pap.']),
  RI('d_i_chicken_stew_pap', 'Chicken stew with pap', 'dinner', 60, { chicken_pieces: 800, onion: 150, tomato_can: 1, potato: 400, carrot: 150, soup_powder: 30, oil: 20, maize_meal: 350 }, ['Brown the chicken and onion in oil.', 'Add the tomatoes, potato, carrot and 400 ml water; cover and simmer 35 min.', 'Stir in the soup powder mixed with a little cold water to thicken and serve with stiff pap.']),
  RI('d_i_beef_curry_rice', 'Beef & potato curry with rice', 'dinner', 100, { beef_stew: 600, potato: 400, onion: 150, tomato_can: 1, masala: 15, oil: 20, rice: 300 }, ['Fry the onion with the masala, then brown the beef.', 'Add the tomatoes and 400 ml water; cover and simmer 1 h.', 'Add the potato, cook 25 min more and serve with rice.']),
  RI('d_i_shisa_nyama', 'Shisa nyama chicken, pap & chakalaka', 'dinner', 50, { chicken_pieces: 1000, maize_meal: 350, chakalaka: 1, oil: 10 }, ['Rub the chicken with oil, salt and spice and braai or roast 40 min at 200°C, turning.', 'Cook stiff pap with the maize meal and about 900 ml water.', 'Serve with warm chakalaka.']),
  RI('d_i_sugar_bean_stew', 'Sugar bean & potato stew with pap', 'dinner', 35, { sugar_beans: 3, potato: 400, onion: 150, tomato: 300, curry: 10, oil: 20, maize_meal: 350 }, ['Fry the onion with the curry powder, then add the chopped tomato and cubed potato with 300 ml water.', 'Simmer 15 min, add the drained beans and cook 5 min more.', 'Serve with stiff pap.']),
  RI('d_i_mince_pap_cabbage', 'Mince stew, pap & cabbage', 'dinner', 40, { mince: 500, onion: 100, tomato_can: 1, potato: 300, cabbage: 0.25, curry: 5, oil: 20, maize_meal: 350 }, ['Brown the mince with the onion and curry powder; add the tomatoes, cubed potato and 200 ml water and simmer 20 min.', 'Fry the shredded cabbage in the oil until just soft.', 'Serve with stiff pap.']),
  RI('d_i_dombolo', 'Beef stew with dombolo (steamed bread)', 'dinner', 120, { beef_stew: 600, potato: 300, carrot: 150, onion: 150, soup_powder: 40, flour: 300, yeast: 10, sugar: 10, oil: 15 }, ['Mix the flour, yeast, sugar, a pinch of salt and about 200 ml warm water into a soft dough; leave to rise 45 min.', 'Brown the beef and onion, add 800 ml water and simmer 50 min; add the potato, carrot and soup powder.', 'Place the dough balls on top of the stew, cover tightly and steam 30 min without lifting the lid.']),
  RI('d_i_russians_pap', 'Russians, pap & chakalaka', 'dinner', 25, { russians: 400, chakalaka: 1, maize_meal: 350 }, ['Cook stiff pap with the maize meal and about 900 ml water.', 'Split the russians and fry or braai them until browned.', 'Serve with warm chakalaka.']),
  RI('d_i_egg_curry_rice', 'Egg & potato curry with rice', 'dinner', 35, { eggs: 8, potato: 400, onion: 150, tomato_can: 1, masala: 10, oil: 20, rice: 300 }, ['Boil the eggs 8 min, then cool and peel.', 'Fry the onion with the masala, add the tomatoes, cubed potato and 300 ml water; simmer 15 min.', 'Add the eggs, heat through and serve with rice.']),
  RI('d_i_morogo_beans', 'Morogo & beans with pap', 'dinner', 35, { spinach: 500, sugar_beans: 2, onion: 150, tomato: 200, oil: 20, maize_meal: 400 }, ['Cook stiff pap with the maize meal and about 1 L water.', 'Fry the onion and tomato, add the chopped spinach and cook until soft.', 'Stir in the drained beans, heat through and serve with the pap.']),
  RI('d_i_sunday_kos', 'Sunday chicken & rice with butternut & coleslaw', 'dinner', 70, { chicken_pieces: 900, rice: 250, butternut: 0.5, cabbage: 0.25, carrot: 150, mayo: 40, sugar: 10, oil: 20 }, ['Season the chicken and roast 50 min at 200°C.', 'Cook the rice; boil the cubed butternut 15 min and mash with the sugar.', 'Toss the shredded cabbage and grated carrot with mayo; serve everything together.']),
  RI('d_i_cabbage_potato', 'Cabbage & potato with pap', 'dinner', 35, { cabbage: 0.5, potato: 600, onion: 150, tomato: 200, curry: 5, oil: 30, maize_meal: 350 }, ['Fry the onion with the curry powder, then add the cubed potato and 200 ml water; cover and cook 12 min.', 'Add the shredded cabbage and tomato and cook 10 min more until soft.', 'Serve with stiff pap.']),
  RI('d_i_kota', 'Kota (quarter loaf with chips, polony & cheese)', 'dinner', 35, { white_bread: 20, potato: 600, oil: 60, polony: 160, cheese: 60, eggs: 4, atchar: 40 }, ['A treat for now and then: cut the loaf into quarters and hollow each one out.', 'Fry the chips until golden, then fry the polony slices and eggs.', 'Fill each quarter with atchar, chips, polony, cheese and an egg, then top with the bread you removed.']),
  RI('d_i_gizzard_curry', 'Chicken gizzard curry with rice', 'dinner', 60, { chicken_gizzards: 600, potato: 300, onion: 150, tomato_can: 1, masala: 10, oil: 20, rice: 300 }, ['Boil the cleaned gizzards in salted water 30 min; drain.', 'Fry the onion with the masala, add the gizzards, tomatoes, cubed potato and 300 ml water; simmer 20 min.', 'Serve with rice.']),
  RI('d_i_chicken_spinach_pap', 'Chicken & spinach stew with pap', 'dinner', 50, { chicken_pieces: 800, spinach: 250, onion: 150, tomato: 200, curry: 5, oil: 15, maize_meal: 350 }, ['Brown the chicken with the onion and curry powder.', 'Add the chopped tomato and 300 ml water; cover and simmer 30 min.', 'Stir in the spinach until wilted and serve with stiff pap.']),
  RI('d_i_samp_chicken', 'Samp & beans with chicken stew', 'dinner', 120, { samp: 400, chicken_pieces: 600, onion: 150, tomato_can: 1, curry: 5, oil: 15 }, ['Soak the samp and beans overnight, then simmer 1.5 h until soft.', 'Brown the chicken with the onion and curry powder, add the tomatoes and 300 ml water and simmer 35 min.', 'Serve the chicken stew over the samp.']),
  RI('d_i_curried_beans_pap', 'Curried baked beans & potato with pap', 'dinner', 30, { baked_beans: 3, potato: 300, onion: 150, curry: 10, oil: 15, maize_meal: 350 }, ['Fry the onion with the curry powder, add the cubed potato and 200 ml water and cook 12 min.', 'Add the baked beans and simmer 5 min.', 'Serve with stiff pap.']),
  RI('d_i_ting_beef', 'Ting with beef stew', 'dinner', 120, { mabele: 350, beef_stew: 600, onion: 150, tomato_can: 1, oil: 15 }, ['The night before, mix the mabele with 500 ml lukewarm water and leave covered to sour.', 'Brown the beef and onion, add the tomatoes and 400 ml water and simmer 1.5 h until tender.', 'Stir the soured mabele into 700 ml boiling water and cook 20 min into a stiff ting; serve with the stew.']),
  // Pantry rescues (Cook tab only)
  RESCUE('r_tomato_egg_rice', 'Tomato & egg fried rice', 'dinner', 20, { rice: 300, eggs: 6, passata: 250, oil: 30 }, ['Cook the rice (leftover rice is even better).', 'Scramble the eggs in half the oil until just set; lift them out.', 'Fry the passata in the rest of the oil for 3 min until it darkens, then add the rice and toss.', 'Fold the eggs back in and season with salt and pepper.']),
  RESCUE('r_egg_rice_bowl', 'Fried egg & soy rice bowl', 'lunch', 15, { rice: 300, eggs: 4, soy_sauce: 30, oil: 15 }, ['Cook the rice.', 'Fry the eggs until the edges crisp.', 'Spoon rice into bowls, top with an egg and a splash of soy sauce.']),
  RESCUE('r_tomato_pasta', 'Quick tomato pasta', 'dinner', 20, { pasta: 500, passata: 500, garlic: 0.25, cheese: 60, oil: 15 }, ['Boil the pasta.', 'Fry the garlic in oil for a minute, add the passata and simmer 10 min.', 'Toss with the pasta; top with cheese.']),
  RESCUE('r_tomato_rice', 'Tomato rice', 'dinner', 25, { rice: 300, passata: 250, onion: 100, stock: 1, oil: 15 }, ['Fry the onion in oil until soft.', 'Stir in the rice, passata, stock cube and 500 ml water.', 'Cover and simmer 18 min until the rice is tender.']),
];

// ---------- Fitness snacks (protein top-ups, 1 serving for one person) ----------
export const SNACKS = [
  { id: 's_eggs', name: '2 boiled eggs', ing: { eggs: 2 } },
  { id: 's_yoghurt', name: 'Yoghurt with banana', ing: { yoghurt: 250, banana: 1 } },
  { id: 's_milk', name: 'Glass of milk', ing: { milk: 400 } },
  { id: 's_tuna', name: 'Tuna mayo on toast', ing: { tuna: 0.5, bread: 1, mayo: 15 } },
  { id: 's_pb_toast', name: 'Peanut butter toast', ing: { bread: 2, peanut_butter: 30 } },
  { id: 's_chickpeas', name: 'Roasted chickpeas', ing: { chickpeas: 0.5 } },
  { id: 's_cheese', name: 'Cheese & apple', ing: { cheese: 40, apple: 1 } },
]

// ---------- Diets ----------
export const DIETS = {
  vegetarian:  { label: 'Vegetarian', no: 'mcpf' },
  vegan:       { label: 'Vegan', no: 'mcpfde' },
  pescatarian: { label: 'Pescatarian', no: 'mcp' },
  halal:       { label: 'Halal / no pork', no: 'p' },
  no_red_meat: { label: 'No red meat', no: 'mp' },
  gluten_free: { label: 'Gluten-free', no: 'g' },
  dairy_free:  { label: 'Dairy-free', no: 'd' },
  egg_free:    { label: 'Egg-free', no: 'e' },
  nut_free:    { label: 'Nut-free', no: 'n' },
  fish_free:   { label: 'No fish', no: 'f' },
};
export const PREFERENCES = {
  low_carb: { label: 'Prefer low-carb' },
  high_protein: { label: 'Prefer high-protein' },
};

// ---------- Fitness ----------
export const ACTIVITIES = {
  rest:     { label: 'Rest', kcal: 0 },
  easy_run: { label: 'Easy run', kcal: 450 },
  speed:    { label: 'Speed / intervals', kcal: 550 },
  long_run: { label: 'Long run', kcal: 900 },
  strength: { label: 'Strength / gym', kcal: 300 },
  sport:    { label: 'Sport / cycling', kcal: 500 },
  walk:     { label: 'Walk / light', kcal: 200 },
};
export const GOALS = {
  maintain: { label: 'Maintain / performance', kcalAdj: 1.0, proteinPerKg: 1.4 },
  lose:     { label: 'Lose fat', kcalAdj: 0.85, proteinPerKg: 1.8 },
  gain:     { label: 'Build muscle', kcalAdj: 1.1, proteinPerKg: 1.8 },
};
export const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

// ---------- Cycle-aware planning (optional) ----------
// Kept separate from settings so apps can store it on the device only.
export const IRON_TARGET_MG = 18;       // common guideline for menstruating women aged 19-50
export const LUTEAL_TOPUP_KCAL = 150;   // modest extra on higher-appetite days before a period
export const DEFAULT_CYCLE = { enabled: false, lastStart: null, length: 28, periodDays: 5 };

// Phase for each of the 7 plan days. weekStart is a Date (Monday).
//  period: bleeding days; recovery: 3 days after; luteal: last 10 days before the next period.
export function cycleWeek(cycle, weekStart) {
  if (!cycle || !cycle.enabled || !cycle.lastStart) return null;
  const start = new Date(cycle.lastStart + 'T00:00:00');
  if (isNaN(start)) return null;
  const len = Math.min(45, Math.max(20, Number(cycle.length) || 28));
  const per = Math.min(10, Math.max(2, Number(cycle.periodDays) || 5));
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(weekStart); d.setDate(d.getDate() + i); d.setHours(0, 0, 0, 0);
    const diff = Math.round((d - start) / 864e5);
    const day = ((diff % len) + len) % len + 1; // 1-based cycle day
    const phase = day <= per ? 'period' : day <= per + 3 ? 'recovery' : day > len - 10 ? 'luteal' : 'mid';
    return { day, phase };
  });
}
export const CYCLE_LABELS = { period: 'Period', recovery: 'After period', luteal: 'Before period', mid: '' };

// Children eat smaller portions; factors are shares of an adult portion.
export const KID_GROUPS = {
  toddler: { label: 'Ages 1–3', factor: 0.4 },
  child:   { label: 'Ages 4–8', factor: 0.6 },
  preteen: { label: 'Ages 9–13', factor: 0.8 },
  teen:    { label: 'Ages 14–17', factor: 1.0 },
};
// Recipes most children happily eat (mild, familiar).
export const KID_FRIENDLY = new Set(['b_bacon_eggs','b_french_toast','b_mince_toast','b_flapjacks','l_toasted_sarmie','l_tuna_pasta_salad','l_corn_fritters','d_mac_cheese','d_chicken_pasta','d_frikkadels','d_chicken_casserole','d_hake_wraps','d_chicken_rice','d_potato_omelette','d_chakalaka_chicken','d_lemon_hake','b_oats_banana','b_eggs_toast','b_maize_porridge','b_yog_oats','b_pb_toast','b_vegan_oats','b_fruit_yog','b_eggs_avo',
  'l_tuna_wraps','l_chicken_sarmie','l_egg_wraps','l_quesadilla','l_pilchards_toast','l_butternut_soup','l_chakalaka_bread',
  'd_bolognese','d_wors_pap','d_hake_chips','d_fishcakes','d_cottage_pie','d_soya_bolognese','d_pork_mash','d_mushroom_pasta','d_stirfry','d_egg_fried_rice','d_tuna_bake','d_roast_chicken_veg','d_garlic_chicken','d_samp_beans',
  'b_i_mabele', 'b_i_ilambazi', 'b_i_eggs_polony', 'b_i_egg_tomato_bread', 'b_i_russians_eggs', 'b_i_sweet_potato',
'l_i_amagwinya_polony', 'l_i_egg_tomato_pap', 'l_i_russians_chips', 'l_i_butternut_pap', 'l_i_polony_sarmie', 'l_i_pap_chakalaka_eggs',
'd_i_chicken_stew_pap', 'd_i_shisa_nyama', 'd_i_sunday_kos', 'd_i_kota', 'd_i_dombolo', 'd_i_samp_chicken', 'd_i_mince_pap_cabbage',
  'b_umphokoqo','b_roosterkoek_eggs','b_pap_pb_banana','b_butternut_fritters','b_boerewors_eggs','b_mealie_bread','b_beans_toast','b_tomato_smoor_eggs',
'l_boerewors_rolls','l_braai_broodjies','l_mince_jaffles','l_chip_roll','l_potato_egg_salad','l_pilchards_pap',
'd_kerrie_mince','d_vetkoek_mince','d_tomato_frikkadels','d_lentil_frikkadels','d_sunday_roast','d_braai_chicken_sheba','d_tomato_bredie','d_soya_kerrie_mince']);

export function kidCount(s) { return Object.values((s && s.kids) || {}).reduce((a, n) => a + (Number(n) || 0), 0); }
// Adult-portion equivalents for the whole household.
export function eaters(s) {
  return (Number(s.householdSize) || 1) + Object.entries(s.kids || {}).reduce((a, [g, n]) => a + (Number(n) || 0) * ((KID_GROUPS[g] || {}).factor || 0), 0);
}
export function householdLabel(s) {
  const a = Number(s.householdSize) || 1, k = kidCount(s);
  return `${a} ${a === 1 ? 'adult' : 'adults'}${k ? `, ${k} ${k === 1 ? 'child' : 'children'}` : ''}`;
}

export const DEFAULT_SETTINGS = {
  householdSize: 2, // adults (and teens counted as adults if preferred)
  kids: { toddler: 0, child: 0, preteen: 0, teen: 0 },
  weeklyBudget: 1200,
  store: 'checkers',
  diets: [],
  prefs: [],
  favourites: [], // recipe ids the household loves; suggested more often
  meals: { breakfast: true, lunch: true, dinner: true },
  includeStaples: false,
  pantry: [],          // ingredient ids the household already has (the Cook tab)
  useUpPantry: false,  // plan the week around what's in the pantry; owned items leave the list total
  leftovers: false,    // cook once, eat twice: some lunches are the night before's dinner
  sharePrices: false,  // send prices the household types in, anonymously, to improve estimates
  edition: 'tafel',    // 'tafel' or 'itafele' (township edition)
  storeBy: {},         // the shop last used in each edition
  fitness: {
    enabled: false,
    weightKg: 75, heightCm: 178, age: 30, sex: 'male',
    goal: 'maintain',
    week: ['easy_run', 'strength', 'speed', 'rest', 'easy_run', 'long_run', 'rest'],
    proteinOverride: null, // g/day
    kcalOverride: null,    // kcal/day on a rest day
    snacks: true,
  },
};

export function mergeSettings(s) {
  const d = DEFAULT_SETTINGS;
  s = s || {};
  return {
    ...d, ...s,
    meals: { ...d.meals, ...(s.meals || {}) },
    kids: { ...d.kids, ...(s.kids || {}) },
    fitness: { ...d.fitness, ...(s.fitness || {}), week: (s.fitness && Array.isArray(s.fitness.week) && s.fitness.week.length === 7) ? s.fitness.week : d.fitness.week },
    diets: Array.isArray(s.diets) ? s.diets : [],
    prefs: Array.isArray(s.prefs) ? s.prefs : [],
    favourites: Array.isArray(s.favourites) ? s.favourites.filter(id => RECIPES.some(r => r.id === id)) : [],
    pantry: Array.isArray(s.pantry) ? [...new Set(s.pantry)].filter(id => INGREDIENTS[id] && !INGREDIENTS[id].staple) : [],
    useUpPantry: !!s.useUpPantry,
    leftovers: !!s.leftovers,
    sharePrices: !!s.sharePrices,
    edition: editionOf(s),
    storeBy: s.storeBy && typeof s.storeBy === 'object' ? s.storeBy : {},
    // A shop from the other edition falls back to this edition's usual one.
    store: EDITIONS[editionOf(s)].stores.includes(s.store || d.store) ? (s.store || d.store) : EDITIONS[editionOf(s)].defaultStore,
  };
}

// Per-person daily targets. Mifflin-St Jeor BMR x 1.3 everyday living, plus the day's exercise.
export function fitnessTargets(f) {
  const w = Number(f.weightKg) || 75, h = Number(f.heightCm) || 175, a = Number(f.age) || 30;
  const bmr = 10 * w + 6.25 * h - 5 * a + (f.sex === 'female' ? -161 : 5);
  const goal = GOALS[f.goal] || GOALS.maintain;
  const restKcal = f.kcalOverride ? Number(f.kcalOverride) : Math.round(bmr * 1.3 * goal.kcalAdj);
  const strengthDays = f.week.filter(x => x === 'strength').length;
  const perKg = Math.min(2.2, goal.proteinPerKg + (strengthDays >= 2 ? 0.2 : 0));
  const protein = f.proteinOverride ? Number(f.proteinOverride) : Math.round(w * perKg);
  const days = f.week.map(act => {
    const ex = Math.round(((ACTIVITIES[act] || ACTIVITIES.rest).kcal) * (w / 70));
    return { activity: act, kcal: restKcal + ex, protein };
  });
  return { bmr: Math.round(bmr), restKcal, protein, perKg: Math.round(perKg * 10) / 10, days };
}

// ---------- Pricing ----------
// priceFeed: { items: { id: { price, pack? } }, storeIndex?: {store: idx}, updatedAt, source }
// overrides: { id: price } set by the user.
export function priceOf(id, store, priceFeed, overrides) {
  if (overrides && overrides[id] != null && overrides[id] !== '') return Number(overrides[id]);
  const sp = specialFor(id, store, priceFeed);
  if (sp) return Math.round(Number(sp.price) * 100) / 100;
  return regularPrice(id, store, priceFeed);
}
// The everyday shelf price, ignoring specials and the household's own prices.
export function regularPrice(id, store, priceFeed) {
  const ing = INGREDIENTS[id];
  const feed = priceFeed && priceFeed.items && priceFeed.items[id];
  const base = feed && feed.price ? Number(feed.price) : ing.price;
  const idx = (priceFeed && priceFeed.storeIndex && priceFeed.storeIndex[store]) || STORES[store].index
    || (priceFeed && priceFeed.storeIndex && priceFeed.storeIndex.shoprite) || STORES.shoprite.index;
  return Math.round(base * idx * 100) / 100;
}

// ---------- Specials ----------
// priceFeed.specials: { id: [ { store, price, until: 'YYYY-MM-DD', from?, label? } ] }
// price is for the same pack as the feed (packOf). Refreshed weekly; expired ones are ignored.
const ymd = d => { const x = new Date(d); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`; };
export function specialFor(id, store, priceFeed, now = Date.now()) {
  const all = priceFeed && priceFeed.specials && priceFeed.specials[id];
  if (!Array.isArray(all)) return null;
  const today = ymd(now);
  let best = null;
  for (const sp of all) {
    if (!sp || sp.store !== store || !(Number(sp.price) > 0)) continue;
    if ((sp.until && sp.until < today) || (sp.from && sp.from > today)) continue;
    if (!best || Number(sp.price) < Number(best.price)) best = sp;
  }
  // A "special" dearer than the regular price is no special.
  return best && Number(best.price) < regularPrice(id, store, priceFeed) ? best : null;
}
// Every special running today at one store, cheapest saving first.
// Which stores this week's specials check could cover (the feed's specialsChecked), so
// the app can say so plainly instead of implying one store is the only one with deals.
export function specialsCoverage(priceFeed, settings) {
  const c = (priceFeed && priceFeed.specialsChecked) || {};
  return EDITIONS[editionOf(settings)].stores.map(st => ({ store: st, checked: !!c[st] }));
}
export function specialsNote(priceFeed, settings) {
  const cov = specialsCoverage(priceFeed, settings), name = st => STORES[st].name.split(' /')[0];
  const yes = cov.filter(c => c.checked).map(c => name(c.store)), no = cov.filter(c => !c.checked).map(c => name(c.store));
  const join = a => a.length > 1 ? a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1] : a[0];
  const base = 'Stores are compared at regular prices; specials only lower your own store\'s total.';
  if (!yes.length) return base;
  return `This week's specials were checked at ${join(yes)}${no.length ? `, but couldn't be checked at ${join(no)}` : ''}. ${base}`;
}
export function activeSpecials(store, priceFeed, now = Date.now()) {
  if (!priceFeed || !priceFeed.specials) return [];
  return Object.keys(priceFeed.specials).filter(id => INGREDIENTS[id]).map(id => {
    const sp = specialFor(id, store, priceFeed, now);
    if (!sp) return null;
    const was = regularPrice(id, store, priceFeed);
    return { id, name: ingredientLabel(id), price: Number(sp.price), was, saving: Math.round((was - sp.price) * 100) / 100, until: sp.until || null, label: sp.label || null };
  }).filter(Boolean).sort((a, b) => b.saving - a.saving);
}
export function packOf(id, priceFeed) {
  const feed = priceFeed && priceFeed.items && priceFeed.items[id];
  return (feed && feed.pack) || INGREDIENTS[id].pack;
}

export function recipeById(id) { return RECIPES.find(r => r.id === id) || SNACKS.find(s => s.id === id); }

// Nutrition per serving (one person).
export function recipeNutrition(r) {
  let p = 0, k = 0, fe = 0, c = false;
  const servings = r.ing && r.id.startsWith('s_') ? 1 : 4;
  for (const [id, q] of Object.entries(r.ing)) {
    const ing = INGREDIENTS[id];
    const f = ing.unit === 'ea' ? q : q / 100;
    p += ing.protein * f; k += ing.kcal * f; fe += ing.iron * f; if (ing.vitC) c = true;
  }
  return { protein: Math.round(p / servings), kcal: Math.round(k / servings), iron: Math.round(fe / servings * 10) / 10, vitC: c };
}

export function allowedRecipe(r, diets) {
  const banned = diets.map(d => (DIETS[d] || { no: '' }).no).join('');
  if (!banned) return true;
  return Object.keys(r.ing).every(id => ![...INGREDIENTS[id].flags].some(fl => banned.includes(fl)));
}

// ---------- Grocery list ----------
// plan: { days: [ { breakfast, lunch, dinner, snacks: [ids] } x7 ] } ; each slot holds a recipe id or null.
export function buildList(plan, settings, priceFeed, overrides) {
  const s = settings;
  const need = {};
  const add = (id, q) => { need[id] = (need[id] || 0) + q; };
  for (const day of plan.days) {
    // The fitness person eats `portion` servings; everyone else a standard serving (children less).
    const scale = (eaters(s) - 1 + (day.portion || 1)) / 4;
    for (const slot of ['breakfast', 'lunch', 'dinner']) {
      const r = day[slot] && recipeById(day[slot]);
      if (r) for (const [id, q] of Object.entries(r.ing)) add(id, q * scale);
    }
    for (const sid of day.snacks || []) {
      const sn = recipeById(sid);
      if (sn) for (const [id, q] of Object.entries(sn.ing)) add(id, q);
    }
  }
  const owned = new Set(s.useUpPantry && Array.isArray(s.pantry) ? s.pantry : []);
  const items = Object.entries(need).map(([id, qty]) => {
    const ing = INGREDIENTS[id];
    const pack = packOf(id, priceFeed);
    const packs = Math.max(1, Math.ceil(qty / pack - 1e-9));
    const unitPrice = priceOf(id, s.store, priceFeed, overrides);
    const own = overrides && overrides[id] != null && overrides[id] !== '';
    const sp = own ? null : specialFor(id, s.store, priceFeed);
    const spare = Math.max(0, packs * pack - qty);
    return {
      id, name: ing.name, aisle: ing.aisle, staple: ing.staple, have: owned.has(id), search: ing.search,
      qty, unit: ing.unit, pack, packs, unitPrice, cost: Math.round(packs * unitPrice * 100) / 100,
      special: sp ? { was: regularPrice(id, s.store, priceFeed), until: sp.until || null, label: sp.label || null } : null,
      spare, spareShare: spare / (packs * pack), perishable: PERISHABLE.has(ing.aisle) && !KEEPS.has(id),
    };
  }).sort((a, b) => a.aisle.localeCompare(b.aisle) || a.name.localeCompare(b.name));
  // Staples are assumed in the cupboard unless counted; pantry items the household has are never bought.
  const counted = items.filter(i => !i.have && (s.includeStaples || !i.staple));
  const total = Math.round(counted.reduce((t, i) => t + i.cost, 0) * 100) / 100;
  // Stores are compared at regular shelf prices, so a store whose specials we happen to
  // know about never looks cheaper than one whose specials we couldn't check.
  const byStore = {};
  for (const st of EDITIONS[editionOf(s)].stores.filter(x => hasPriceEstimate(x, priceFeed))) {
    byStore[st] = Math.round(counted.reduce((t, i) => t + i.packs * regularPrice(i.id, st, priceFeed), 0));
  }
  // Fresh food bought but not used this week, in rand: what goes off if nothing else uses it.
  const waste = Math.round(counted.filter(i => i.perishable).reduce((t, i) => t + (i.spare / i.pack) * i.unitPrice, 0) * 100) / 100;
  const specials = counted.filter(i => i.special);
  const specialSaving = Math.round(specials.reduce((t, i) => t + i.packs * (i.special.was - i.unitPrice), 0) * 100) / 100;
  return { items, total, byStore, waste, specials: specials.length, specialSaving };
}

// Aisles whose food goes off within the week; the rest keeps for a month or more.
export const PERISHABLE = new Set(['Fruit & veg', 'Meat & fish', 'Dairy & eggs', 'Bakery']);
export const LONG_LIFE = new Set(['Pantry', 'Tins & jars', 'Frozen']);
// Fresh food that keeps for weeks, so a part-used pack isn't wasted.
const KEEPS = new Set(['butter', 'cheese', 'eggs', 'onion', 'potato', 'sweet_potato', 'garlic', 'apple', 'butternut', 'lemon', 'gem_squash']);

// What a plate costs: the week's total over every adult-sized portion planned.
// Another store where the same list is clearly cheaper than what you'll pay at yours
// (your total includes your specials and your own prices; theirs are regular prices).
export function cheaperElsewhere(list, settings) {
  const own = settings.store;
  if (list.byStore[own] == null) return null; // no estimate for your shop: nothing honest to compare
  const best = Object.entries(list.byStore).filter(([st]) => st !== own).sort((a, b) => a[1] - b[1])[0];
  if (!best) return null;
  // Your side counts this week's specials but not prices you typed in: other stores are
  // estimates, so comparing them with your real prices would invent savings.
  const saving = Math.round((list.byStore[own] - (list.specialSaving || 0)) - best[1]);
  return saving > 5 ? { store: best[0], saving } : null;
}

export function perPlate(list, plan, settings) {
  const meals = plan.days.reduce((n, d) => n + ['breakfast', 'lunch', 'dinner'].filter(sl => d[sl]).length, 0);
  const plates = meals * eaters(settings);
  return plates ? Math.round(list.total / plates * 100) / 100 : 0;
}

// How much of a pack is left over, in words: "about 600 g", "3 of 7", "about half".
export function spareLabel(item) {
  if (item.unit === 'g' || item.unit === 'ml') return `about ${formatQty({ qty: item.spare, unit: item.unit })}`;
  if (item.pack > 1) return `${Math.floor(item.spare + 1e-9)} of ${item.pack * item.packs}`;
  const f = item.spareShare;
  return f >= 0.7 ? 'most of one' : f >= 0.4 ? 'about half of one' : 'a little';
}

// Fresh food that will be left over, and meals that would use it up.
// Only leftovers worth R8 or more, and at least 40% of a pack, are flagged.
export function useItUp(list, plan, settings) {
  const s = mergeSettings(settings);
  const planned = new Set(plan.days.flatMap(d => [d.breakfast, d.lunch, d.dinner]).filter(Boolean));
  return list.items.filter(i => i.perishable && !i.have && i.spareShare >= 0.4 && (i.spare / i.pack) * i.unitPrice >= 8)
    .map(i => ({
      id: i.id, name: ingredientLabel(i.id), left: spareLabel(i), value: Math.round((i.spare / i.pack) * i.unitPrice),
      recipes: RECIPES.filter(r => !r.rescue && s.meals[r.meal] && r.ing[i.id] && !planned.has(r.id) && allowedRecipe(r, s.diets) && inEdition(r, editionOf(s)))
        .sort((a, b) => b.ing[i.id] / (INGREDIENTS[i.id].unit === 'ea' ? 1 : 100) - a.ing[i.id] / (INGREDIENTS[i.id].unit === 'ea' ? 1 : 100))
        .slice(0, 3).map(r => ({ id: r.id, name: r.name, meal: r.meal })),
    }))
    .sort((a, b) => b.value - a.value);
}

// ---------- Payday shop ----------
// One big shop of long-life food for the month (bought once, in whole packs) plus a
// small fresh shop each week. Cheaper than four weekly lists because packs get used up.
export function buildPaydayList(plan, settings, priceFeed, overrides, weeks = 4) {
  const s = mergeSettings(settings);
  const week = buildList(plan, s, priceFeed, overrides);
  const bulk = [], fresh = [];
  for (const i of week.items) {
    if (i.have || (i.staple && !s.includeStaples)) continue;
    if (LONG_LIFE.has(i.aisle)) {
      const qty = i.qty * weeks, packs = Math.max(1, Math.ceil(qty / i.pack - 1e-9));
      bulk.push({ ...i, qty, packs, cost: Math.round(packs * i.unitPrice * 100) / 100 });
    } else fresh.push(i);
  }
  const sum = a => Math.round(a.reduce((t, i) => t + i.cost, 0) * 100) / 100;
  const bulkTotal = sum(bulk), freshWeek = sum(fresh);
  const monthTotal = Math.round((bulkTotal + freshWeek * weeks) * 100) / 100;
  return { weeks, bulk, fresh, bulkTotal, freshWeek, monthTotal, weeklyWay: Math.round(week.total * weeks * 100) / 100,
    saving: Math.max(0, Math.round((week.total * weeks - monthTotal) * 100) / 100) };
}

export function paydayAsText(p, settings) {
  const lines = [`Payday shop (${STORES[settings.store].name}) ~R${Math.round(p.bulkTotal)}, for ${p.weeks} weeks`];
  let aisle = '';
  for (const i of p.bulk) { if (i.aisle !== aisle) { aisle = i.aisle; lines.push('', aisle.toUpperCase()); } lines.push(`- ${i.name} x${i.packs}  (R${i.cost.toFixed(2)})`); }
  lines.push('', `Weekly fresh shop ~R${Math.round(p.freshWeek)}`);
  aisle = '';
  for (const i of p.fresh) { if (i.aisle !== aisle) { aisle = i.aisle; lines.push('', aisle.toUpperCase()); } lines.push(`- ${i.name} x${i.packs}  (R${i.cost.toFixed(2)})`); }
  return lines.join('\n');
}

export function formatQty(item) {
  const q = item.qty;
  if (item.unit === 'g') return q >= 1000 ? `${(q / 1000).toFixed(1)} kg` : `${Math.round(q)} g`;
  if (item.unit === 'ml') return q >= 1000 ? `${(q / 1000).toFixed(1)} L` : `${Math.round(q)} ml`;
  return `${Math.round(q * 10) / 10}`;
}

export function listAsText(list, settings) {
  const lines = [`Grocery list (${STORES[settings.store].name}) ~R${Math.round(list.total)}`];
  let aisle = '';
  for (const i of list.items) {
    if ((!settings.includeStaples && i.staple) || i.have) continue;
    if (i.aisle !== aisle) { aisle = i.aisle; lines.push('', aisle.toUpperCase()); }
    lines.push(`- ${i.name} x${i.packs}  (R${i.cost.toFixed(2)})${i.special ? '  SPECIAL' : ''}`);
  }
  const st = list.items.filter(i => i.staple && !settings.includeStaples);
  if (st.length) lines.push('', 'CHECK PANTRY', ...st.map(i => `- ${i.name}`));
  const hv = list.items.filter(i => i.have);
  if (hv.length) lines.push('', 'ALREADY HAVE', ...hv.map(i => `- ${ingredientLabel(i.id)}`));
  return lines.join('\n');
}

// ---------- Day nutrition ----------
export function dayNutrition(day) {
  let protein = 0, kcal = 0, iron = 0;
  const f = day.portion || 1;
  for (const slot of ['breakfast', 'lunch', 'dinner']) {
    const r = day[slot] && recipeById(day[slot]);
    if (r) { const n = recipeNutrition(r); protein += n.protein * f; kcal += n.kcal * f; iron += n.iron * f; }
  }
  protein = Math.round(protein); kcal = Math.round(kcal);
  for (const sid of day.snacks || []) { const n = recipeNutrition(recipeById(sid)); protein += n.protein; kcal += n.kcal; iron += n.iron; }
  return { protein, kcal, iron: Math.round(iron * 10) / 10 };
}

export const FAVOURITE_BONUS = 45;
export const isFavourite = (settings, id) => !!(settings && settings.favourites && settings.favourites.includes(id));
export function toggleFavourite(settings, id) {
  const f = new Set(settings.favourites || []);
  if (f.has(id)) f.delete(id); else f.add(id);
  return [...f];
}

// ---------- Planner ----------
function rng(seed) { let x = seed >>> 0 || 1; return () => ((x = (x * 1664525 + 1013904223) >>> 0) / 4294967296); }

function candidates(meal, settings) {
  return RECIPES.filter(r => r.meal === meal && !r.rescue && allowedRecipe(r, settings.diets) && inEdition(r, editionOf(settings)));
}

function snackCandidates(settings) {
  return SNACKS.filter(sn => allowedRecipe(sn, settings.diets));
}

// Lunches marked as leftovers always carry the previous night's dinner.
export const LEFTOVER = '@leftover';
export const LEFTOVER_MAX = 3; // leftover lunches a week, at most
function syncLeftovers(plan, settings) {
  plan.days.forEach((day, d) => {
    if (!day.leftover) return;
    const prev = d > 0 && plan.days[d - 1].dinner;
    if (prev && settings.leftovers && settings.meals.lunch && settings.meals.dinner) day.lunch = prev;
    else { delete day.leftover; if (day.lunch && recipeById(day.lunch) && recipeById(day.lunch).meal !== 'lunch') day.lunch = null; }
  });
}
export function isLeftover(plan, dayIdx) { return !!(plan.days[dayIdx] && plan.days[dayIdx].leftover); }

function addSnacks(plan, settings, targets) {
  syncLeftovers(plan, settings);
  const opts = snackCandidates(settings).map(sn => ({ sn, n: recipeNutrition(sn) }))
    .sort((a, b) => b.n.protein - a.n.protein);
  plan.days.forEach((day, di) => {
    day.snacks = [];
    day.portion = 1;
    if (!settings.fitness.enabled || !targets) return;
    // Scale the fitness person's portions toward the day's calorie target (0.8x-1.7x).
    const base = dayNutrition(day).kcal;
    if (base > 0) day.portion = Math.round(Math.min(1.7, Math.max(0.8, targets.days[di].kcal / base)) * 10) / 10;
    if (!settings.fitness.snacks) return;
    let guard = 0;
    while (dayNutrition(day).protein < targets.days[di].protein - 5 && guard++ < 3 && opts.length) {
      const pick = opts[(di + guard) % Math.min(3, opts.length)];
      day.snacks.push(pick.sn.id);
    }
  });
}

// Plan cost + fit score. Lower cost, more variety, closer protein/kcal match = better.
function evaluate(plan, settings, priceFeed, overrides, targets, opts) {
  const list = buildList(plan, settings, priceFeed, overrides);
  let score = 0;
  const counts = {};
  for (const d of plan.days) for (const sl of ['breakfast', 'lunch', 'dinner']) if (d[sl] && !(sl === 'lunch' && d.leftover)) counts[d[sl]] = (counts[d[sl]] || 0) + 1;
  for (const c of Object.values(counts)) score -= (c - 1) * (c - 1) * 30; // repeats
  // Leftover lunches mean one less meal to cook: worth it for two or three a week, not most of them.
  if (settings.leftovers) { const lo = plan.days.filter(d => d.leftover).length; score += Math.min(lo, 2) * 30 - Math.max(0, lo - LEFTOVER_MAX) * 400; }
  // Fresh food bought and not used is money in the bin.
  score -= list.waste * 0.5;
  // Using up the pantry: every meal that cooks with something already in the kitchen counts.
  if (settings.useUpPantry && settings.pantry.length) {
    const owned = new Set(settings.pantry);
    for (const d of plan.days) for (const sl of ['breakfast', 'lunch', 'dinner']) { const r = d[sl] && recipeById(d[sl]); if (r) for (const id of Object.keys(r.ing)) if (owned.has(id)) score += 8; }
  }
  // Favourites come up more often (repeats are still limited by the penalty above).
  if (settings.favourites && settings.favourites.length) { const fav = new Set(settings.favourites); for (const id of Object.keys(counts)) if (fav.has(id)) score += FAVOURITE_BONUS * Math.min(counts[id], 2); }
  if (kidCount(settings) > 0) for (const d of plan.days) for (const sl of ['breakfast', 'lunch', 'dinner']) if (d[sl] && KID_FRIENDLY.has(d[sl])) score += 25;
  // Reward a mix of chicken / red meat / fish / meat-free dinners (within the diet).
  const kinds = new Set(plan.days.map(d => {
    const r = d.dinner && recipeById(d.dinner); if (!r) return null;
    const fl = Object.keys(r.ing).map(id => INGREDIENTS[id].flags).join('');
    return fl.includes('c') ? 'c' : fl.includes('m') ? 'm' : fl.includes('f') ? 'f' : 'v';
  }).filter(Boolean));
  score += kinds.size * 20;
  if (settings.prefs.includes('low_carb')) for (const d of plan.days) for (const sl of ['breakfast', 'lunch', 'dinner']) { const r = d[sl] && recipeById(d[sl]); if (r && r.lc) score += 60; }
  if ((settings.prefs.includes('high_protein') || settings.fitness.enabled) && targets) {
    plan.days.forEach((d, i) => {
      const n = dayNutrition(d);
      score -= Math.max(0, targets.days[i].protein - n.protein) * 2.5;
      if (settings.fitness.enabled) score -= Math.abs(targets.days[i].kcal - n.kcal) * 0.02;
    });
  } else if (settings.prefs.includes('high_protein')) {
    for (const d of plan.days) score += dayNutrition(d).protein * 0.5;
  }
  const over = list.total - settings.weeklyBudget;
  if (opts && opts.cycle) {
    plan.days.forEach((d, i) => {
      const ph = opts.cycle[i] && opts.cycle[i].phase;
      if (ph === 'period' || ph === 'recovery') {
        const n = dayNutrition(d);
        score -= Math.max(0, IRON_TARGET_MG - n.iron) * 10;          // lean towards iron-rich days
        const dn = d.dinner && recipeById(d.dinner);
        if (dn && recipeNutrition(dn).vitC) score += 8;              // vitamin C helps absorb plant iron
      }
    });
  }
  score -= over > 0 ? over * 3 + 500 : 0;
  score -= list.total * 0.05; // gentle push toward cheaper
  return { score, list };
}

export function generatePlan(settings, priceFeed, overrides, opts = {}) {
  const s = mergeSettings(settings);
  const locked = opts.locked || {}; // { 'dayIdx:slot': recipeId }
  const base = opts.basePlan;
  const targets = planTargets(s, opts.cycle);
  const rand = rng(opts.seed || Date.now());
  const slots = ['breakfast', 'lunch', 'dinner'].filter(m => s.meals[m]);
  const pools = Object.fromEntries(slots.map(m => [m, candidates(m, s)]));
  const empty = slots.find(m => pools[m].length === 0);
  let best = null;
  const iterations = opts.iterations || 400;
  for (let it = 0; it < iterations; it++) {
    const plan = { days: DAYS.map(() => ({ breakfast: null, lunch: null, dinner: null, snacks: [] })) };
    for (let d = 0; d < 7; d++) for (const m of slots) {
      const key = `${d}:${m}`;
      if (locked[key] === LEFTOVER) { plan.days[d].leftover = true; continue; }
      if (locked[key]) { plan.days[d][m] = locked[key]; continue; }
      const pool = pools[m];
      if (m === 'lunch' && d > 0 && canLeftover(s) && rand() < 0.25) { plan.days[d].leftover = true; continue; }
      if (!pool.length) continue;
      // Breakfast repeats are fine; bias toward reusing ingredients already chosen.
      plan.days[d][m] = pool[Math.floor(rand() * pool.length)].id;
    }
    addSnacks(plan, s, targets);
    const ev = evaluate(plan, s, priceFeed, overrides, targets, opts);
    if (!best || ev.score > best.score) best = { plan, ...ev };
  }
  // Local improvement: try swapping each unlocked slot for every alternative.
  for (let pass = 0; pass < 2; pass++) {
    for (let d = 0; d < 7; d++) for (const m of slots) {
      if (locked[`${d}:${m}`]) continue;
      const options = m === 'lunch' && d > 0 && canLeftover(s) && !best.plan.days[d].leftover ? [{ id: LEFTOVER }, ...pools[m]] : pools[m];
      for (const r of options) {
        if (r.id === best.plan.days[d][m] && !best.plan.days[d].leftover) continue;
        const trial = JSON.parse(JSON.stringify(best.plan));
        if (r.id === LEFTOVER) trial.days[d].leftover = true;
        else { trial.days[d][m] = r.id; if (m === 'lunch') delete trial.days[d].leftover; }
        addSnacks(trial, s, targets);
        const ev = evaluate(trial, s, priceFeed, overrides, targets, opts);
        if (ev.score > best.score) best = { plan: trial, ...ev };
      }
    }
  }
  best.plan.createdAt = new Date().toISOString();
  return {
    plan: best.plan, list: best.list, targets,
    overBudget: best.list.total > s.weeklyBudget,
    warning: empty ? `No ${empty} recipes match your dietary filters.` : null,
  };
}

// Training targets, plus the modest pre-period top-up when cycle-aware planning is on.
export function planTargets(settings, cycle) {
  if (!settings.fitness.enabled) return null;
  const t = fitnessTargets(settings.fitness);
  if (cycle) t.days = t.days.map((d, i) => cycle[i] && cycle[i].phase === 'luteal' ? { ...d, kcal: d.kcal + LUTEAL_TOPUP_KCAL, luteal: true } : d);
  return t;
}

// Alternatives for one slot, sorted by resulting weekly total.
export function alternatives(plan, dayIdx, slot, settings, priceFeed, overrides, cycle) {
  const s = mergeSettings(settings);
  const targets = planTargets(s, cycle);
  const day = plan.days[dayIdx];
  const out = candidates(slot, s).filter(r => r.id !== day[slot] || (slot === 'lunch' && day.leftover)).map(r => {
    const trial = applySwap(plan, dayIdx, slot, r.id, s, cycle);
    const list = buildList(trial, s, priceFeed, overrides);
    return { recipe: r, total: list.total, nutrition: recipeNutrition(r), favourite: isFavourite(s, r.id) };
  }).sort((a, b) => (b.favourite - a.favourite) || (a.total - b.total));
  // Last night's dinner, eaten again, is always an option for lunch.
  const prev = dayIdx > 0 && plan.days[dayIdx - 1].dinner && recipeById(plan.days[dayIdx - 1].dinner);
  if (slot === 'lunch' && prev && canLeftover(s) && !day.leftover) {
    const trial = applySwap(plan, dayIdx, slot, LEFTOVER, s, cycle);
    out.unshift({ leftover: true, recipe: prev, total: buildList(trial, s, priceFeed, overrides).total, nutrition: recipeNutrition(prev), favourite: false });
  }
  return out;
}

const canLeftover = s => s.leftovers && s.meals.lunch && s.meals.dinner;
export function applySwap(plan, dayIdx, slot, recipeId, settings, cycle) {
  const s = mergeSettings(settings);
  const trial = JSON.parse(JSON.stringify(plan));
  if (recipeId === LEFTOVER) { if (dayIdx > 0 && slot === 'lunch') trial.days[dayIdx].leftover = true; }
  else { trial.days[dayIdx][slot] = recipeId; if (slot === 'lunch') delete trial.days[dayIdx].leftover; }
  addSnacks(trial, s, planTargets(s, cycle));
  return trial;
}

// What feeds the planner (store choice excluded: it only changes prices, not meals).
export function planInputsKey(settings, overrides) {
  // Store and favourites don't re-plan the current week; favourites shape the next plan.
  const { store, favourites, pantry, sharePrices, storeBy, ...rest } = mergeSettings(settings);
  // The pantry only shapes the plan when the household asks Tafel to use it up.
  return JSON.stringify([rest, rest.useUpPantry ? [...pantry].sort() : null, overrides || {}]);
}

// Keep (or stop keeping) one meal through re-planning. A leftover lunch is only the
// night before's dinner, so keeping it keeps that dinner too, and releasing it releases both.
export function toggleKeep(locked, plan, dayIdx, slot) {
  const out = { ...(locked || {}) };
  const key = `${dayIdx}:${slot}`, day = plan.days[dayIdx];
  const lo = slot === 'lunch' && day.leftover && dayIdx > 0;
  if (out[key]) { delete out[key]; if (lo) delete out[`${dayIdx - 1}:dinner`]; return out; }
  if (lo) return keepLeftover(out, plan, dayIdx);
  if (day[slot]) out[key] = day[slot];
  return out;
}
// Lock a leftover lunch together with the dinner it comes from (Keep button, swap list, shared weeks).
export function keepLeftover(locked, plan, dayIdx) {
  const out = { ...(locked || {}), [`${dayIdx}:lunch`]: LEFTOVER };
  const prev = dayIdx > 0 && plan.days[dayIdx - 1].dinner;
  if (prev) out[`${dayIdx - 1}:dinner`] = prev;
  return out;
}

// Kept meals that still fit the current settings.
export function validLocks(locked, settings) {
  const s = mergeSettings(settings);
  const out = {};
  for (const [k, id] of Object.entries(locked || {})) {
    const [, slot] = k.split(':');
    if (id === LEFTOVER) { if (slot === 'lunch' && canLeftover(s)) out[k] = id; continue; }
    const r = recipeById(id);
    if (r && s.meals[slot] && allowedRecipe(r, s.diets) && inEdition(r, editionOf(s))) out[k] = id;
  }
  return out;
}

export function storeSearchUrl(store, item) { const st = STORES[store]; return st && st.search ? st.search(item.search) : null; }

// ---------- Cook from what you have ----------
// An ingredient's everyday name, without the pack size: "Eggs (18)" -> "Eggs".
export function ingredientLabel(id) {
  return INGREDIENTS[id].name.replace(/\s*\(.*\)\s*$/, '');
}

// Ingredients a household can tick off, by aisle. Staples (oil, flour, spices,
// stock, sauces) are assumed to be in the cupboard, so they aren't listed.
// Ingredients the edition's recipes use (township-only ones stay out of Tafel, and the other way round).
export function editionIngredients(settings) {
  const ed = editionOf(settings), used = new Set();
  for (const r of RECIPES) if (inEdition(r, ed)) for (const id of Object.keys(r.ing)) used.add(id);
  for (const sn of SNACKS) for (const id of Object.keys(sn.ing)) used.add(id);
  return used;
}
export function pantryChoices(settings) {
  const groups = {}, used = editionIngredients(settings);
  for (const [id, ing] of Object.entries(INGREDIENTS)) {
    if (ing.staple || !used.has(id)) continue;
    (groups[ing.aisle] = groups[ing.aisle] || []).push({ id, name: ingredientLabel(id) });
  }
  return Object.keys(groups).sort().map(aisle => ({ aisle, items: groups[aisle].sort((a, b) => a.name.localeCompare(b.name)) }));
}

export const COOK_LIMIT = { almost: 2, close: 4 }; // most missing ingredients per group
export const COOK_TIMES = [0, 20, 30, 45]; // "ready in" filters, minutes (0 = any)

// Cooking now, a recipe can make do. Ingredients here add flavour but can be left
// out, unless the dish is named after them ("Spinach & cheese omelette").
const OPTIONAL = {
  onion: 'onion', garlic: 'garlic', green_pepper: 'pepper', spinach: 'spinach', mushrooms: 'mushroom',
  carrot: 'carrot', frozen_peas: 'pea', frozen_veg: 'veg', sweetcorn: 'corn', lemon: 'lemon',
  cheese: 'chees', tomato: 'tomato', banana: 'banana', apple: 'apple', avocado: 'avo', butter: 'butter',
};
// Ingredients that stand in for each other in a pinch, best match first.
const SWAPS = [
  ['tomato_can', 'passata'], // cooked tomato; fresh tomatoes are an extra that can be left out
  ['bread', 'wraps'],
  ['chicken_breast', 'chicken_pieces'],
  ['frozen_peas', 'frozen_veg'],
];
export const MAKE_DO_SKIP_MAX = 3; // never leave out more than this
// How much of the stand-in to use: a 410 g tin is about 410 g of passata.
const SWAP_GRAMS = { tomato_can: 410, passata: 1 };
export function standInQty(fromId, toId, qty) {
  const a = SWAP_GRAMS[fromId], b = SWAP_GRAMS[toId];
  if (a && b) return { qty: (qty * a) / b, unit: INGREDIENTS[toId].unit };
  return { qty, unit: INGREDIENTS[fromId].unit };
}

export function canLeaveOut(recipe, id) {
  const key = OPTIONAL[id];
  return !!key && !recipe.name.toLowerCase().includes(key);
}
function standIn(id, owned) {
  for (const g of SWAPS) if (g.includes(id)) { const w = g.find(x => x !== id && owned.has(x)); if (w) return w; }
  return null;
}

// Recipes ranked by what the household already has, for cooking now.
//   ready:  nothing to buy (possibly leaving out an extra or using a stand-in)
//   almost: one or two things to buy (at least half the essentials in), priced at the chosen store
//   close:  three or four to buy, but at least half the essentials are in
// Each entry says what to leave out (skipped) and what stands in (swaps).
// Diet rules always apply; favourites first, then the fewest changes, then the quickest.
export function cookFromPantry(have, settings, priceFeed, overrides, maxMins) {
  const s = mergeSettings(settings);
  const owned = new Set(have || []);
  const out = { ready: [], almost: [], close: [] };
  if (!owned.size) return out;
  for (const r of RECIPES) {
    if (!allowedRecipe(r, s.diets) || !inEdition(r, editionOf(s))) continue;
    if (maxMins && r.mins > maxMins) continue;
    const got = [], swaps = [], skipped = [], missing = [];
    for (const id of Object.keys(r.ing)) {
      if (INGREDIENTS[id].staple) continue;
      if (owned.has(id)) { got.push(id); continue; }
      const w = standIn(id, owned);
      if (w) swaps.push({ id, name: ingredientLabel(id), with: w, withName: ingredientLabel(w) });
      else if (canLeaveOut(r, id) && skipped.length < MAKE_DO_SKIP_MAX) skipped.push({ id, name: ingredientLabel(id) });
      else missing.push({ id, name: ingredientLabel(id), cost: priceOf(id, s.store, priceFeed, overrides) });
    }
    if (!got.length && !swaps.length) continue;
    const essentials = got.length + swaps.length + missing.length;
    const entry = {
      recipe: r, have: got, swaps, skipped, missing,
      missingCost: Math.round(missing.reduce((t, m) => t + m.cost, 0) * 100) / 100,
      coverage: (got.length + swaps.length) / essentials,
      changes: swaps.length + skipped.length,
      favourite: isFavourite(s, r.id),
    };
    if (!missing.length) out.ready.push(entry);
    else if (missing.length <= COOK_LIMIT.almost && entry.coverage >= 0.5) out.almost.push(entry);
    else if (missing.length <= COOK_LIMIT.close && entry.coverage >= 0.5) out.close.push(entry);
  }
  const fav = (a, b) => (b.favourite - a.favourite);
  out.ready.sort((a, b) => fav(a, b) || a.changes - b.changes || a.recipe.mins - b.recipe.mins);
  out.almost.sort((a, b) => fav(a, b) || a.missing.length - b.missing.length || a.changes - b.changes || a.recipe.mins - b.recipe.mins);
  out.close.sort((a, b) => fav(a, b) || b.coverage - a.coverage || a.missingCost - b.missingCost);
  return out;
}

// Put a recipe into a day of the plan (the Cook tab's "Add to the week").
// Returns the new plan; the caller recosts it like any swap.
export function placeRecipe(plan, dayIdx, recipeId, settings, cycle) {
  const r = recipeById(recipeId);
  return applySwap(plan, dayIdx, r.meal, recipeId, settings, cycle);
}

// ---------- Sharing a week ----------
// A plan travels as a short code in a link: 4 characters per meal, from a hash of the
// recipe id (so adding recipes never breaks old links). '____' is no meal, '----' leftovers.
const SHARE_SLOTS = ['breakfast', 'lunch', 'dinner'];
function shortCode(id) {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) { h ^= id.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
  return (h % 1679616).toString(36).padStart(4, '0');
}
let codeIndex = null;
function recipeByCode(c) {
  if (!codeIndex) codeIndex = Object.fromEntries(RECIPES.map(r => [shortCode(r.id), r.id]));
  return codeIndex[c] || null;
}
export function encodePlan(plan) {
  return '1' + plan.days.map(d => SHARE_SLOTS.map(sl => sl === 'lunch' && d.leftover ? '----' : d[sl] ? shortCode(d[sl]) : '____').join('')).join('');
}
// The receiver's own household, diet and training apply: meals that break their diet are dropped.
export function decodePlan(code, settings, cycle, priceFeed) {
  const s = mergeSettings(settings);
  const c = String(code || '').trim();
  if (c[0] !== '1' || c.length !== 1 + 7 * 12) return null;
  const plan = { days: DAYS.map(() => ({ breakfast: null, lunch: null, dinner: null, snacks: [] })) };
  let found = 0;
  for (let d = 0; d < 7; d++) SHARE_SLOTS.forEach((sl, k) => {
    const part = c.substr(1 + d * 12 + k * 4, 4);
    if (part === '----' && sl === 'lunch') { plan.days[d].leftover = true; found++; return; }
    const id = part === '____' ? null : recipeByCode(part);
    const r = id && recipeById(id);
    if (r && r.meal === sl && s.meals[sl] && allowedRecipe(r, s.diets)) { plan.days[d][sl] = id; found++; }
  });
  if (!found) return null;
  // Meals that fit the receiver are kept as shared; anything their diet, meal choices or
  // leftover setting rules out is filled from their own recipes, so the week arrives whole.
  const locked = {};
  plan.days.forEach((d, i) => {
    for (const sl of SHARE_SLOTS) if (d[sl]) locked[`${i}:${sl}`] = d[sl];
    if (d.leftover && i > 0 && plan.days[i - 1].dinner && canLeftover(s)) { locked[`${i}:lunch`] = LEFTOVER; locked[`${i - 1}:dinner`] = plan.days[i - 1].dinner; }
  });
  const res = generatePlan(s, priceFeed, null, { locked: validLocks(locked, s), cycle, iterations: 150 });
  res.plan.shared = true;
  return res.plan;
}
export function shareText(list, plan, settings, url) {
  const s = mergeSettings(settings);
  const meals = plan.days.reduce((n, d) => n + SHARE_SLOTS.filter(sl => d[sl]).length, 0);
  const plate = perPlate(list, plan, s);
  const dinners = plan.days.map(d => d.dinner && recipeById(d.dinner)).filter(Boolean).slice(0, 3).map(r => r.name.toLowerCase());
  return `Our week on ${EDITIONS[editionOf(s)].name}: ${meals} meals for ${householdLabel(s).replace(/^1 adult$/, 'one')}, about R${Math.round(list.total)} ${hasPriceEstimate(s.store) ? 'at ' + STORES[s.store].name.split(' /')[0] : 'at Shoprite prices'} (R${Math.round(plate)} a plate).`
    + (dinners.length ? ` Dinners include ${dinners.join(', ')}.` : '') + `\nSee the whole week and plan yours: ${url}`;
}

// ---------- Weekly reminder ----------
// A repeating Sunday-afternoon calendar event, so planning becomes a habit.
// Works on any phone through Google Calendar, or as an .ics file for Apple and Outlook.
function nextSunday(now = Date.now()) {
  const d = new Date(now); d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() + ((7 - d.getDay()) % 7 || 7));
  return d;
}
const icsDate = (d, hh, mm) => `${ymd(d).replace(/-/g, '')}T${String(hh).padStart(2, '0')}${String(mm).padStart(2, '0')}00`;
export const REMINDER = { title: 'Plan next week on Tafel', hour: 16, minute: 0 };
export function reminderCalendarUrl(appUrl, now = Date.now()) {
  const d = nextSunday(now);
  const q = new URLSearchParams({
    action: 'TEMPLATE', text: REMINDER.title,
    details: `Five minutes to plan next week's meals and shopping list: ${appUrl}`,
    dates: `${icsDate(d, REMINDER.hour, REMINDER.minute)}/${icsDate(d, REMINDER.hour, REMINDER.minute + 15)}`,
    ctz: 'Africa/Johannesburg', recur: 'RRULE:FREQ=WEEKLY;BYDAY=SU',
  });
  return `https://calendar.google.com/calendar/render?${q}`;
}
export function reminderICS(appUrl, now = Date.now()) {
  const d = nextSunday(now);
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Tafel//Weekly reminder//EN', 'BEGIN:VEVENT',
    `UID:tafel-weekly-${ymd(now)}@tafel`, `DTSTAMP:${new Date(now).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')}`,
    `DTSTART;TZID=Africa/Johannesburg:${icsDate(d, REMINDER.hour, REMINDER.minute)}`,
    `DTEND;TZID=Africa/Johannesburg:${icsDate(d, REMINDER.hour, REMINDER.minute + 15)}`,
    'RRULE:FREQ=WEEKLY;BYDAY=SU', `SUMMARY:${REMINDER.title}`, `DESCRIPTION:Five minutes to plan next week's meals: ${appUrl}`,
    `URL:${appUrl}`, 'BEGIN:VALARM', 'TRIGGER:PT0M', 'ACTION:DISPLAY', `DESCRIPTION:${REMINDER.title}`, 'END:VALARM',
    'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
}
