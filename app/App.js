import React, { useEffect, useRef, useState } from 'react';
import {
  View, ScrollView, TouchableOpacity, Modal, Linking, Platform, Switch, useColorScheme,
  ActivityIndicator, useWindowDimensions, TextInput, Share,
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Clipboard from 'expo-clipboard';
import * as WebBrowser from 'expo-web-browser';
import * as Google from 'expo-auth-session/providers/google';
import { useFonts, HankenGrotesk_400Regular, HankenGrotesk_500Medium } from '@expo-google-fonts/hanken-grotesk';
import * as Bodoni from '@expo-google-fonts/bodoni-moda';
import {
  STORES, INGREDIENTS, DIETS, PREFERENCES, ACTIVITIES, GOALS, DAYS,
  cycleWeek, planTargets, planInputsKey, validLocks, isFavourite, toggleFavourite, CYCLE_LABELS, KID_GROUPS, eaters, householdLabel, DEFAULT_CYCLE, IRON_TARGET_MG, LUTEAL_TOPUP_KCAL,
  mergeSettings, fitnessTargets, priceOf, buildList, formatQty, listAsText,
  recipeById, recipeNutrition, dayNutrition, generatePlan, alternatives, applySwap, storeSearchUrl,
  pantryChoices, cookFromPantry, placeRecipe, COOK_TIMES, canLeaveOut, standInQty,
  PRICE_NOTE, perPlate, activeSpecials, useItUp, buildPaydayList, paydayAsText, LEFTOVER,
  encodePlan, decodePlan, shareText, reminderCalendarUrl, reminderICS, specialsNote, toggleKeep, keepLeftover, cheaperElsewhere, regularPrice, EDITIONS, switchEdition, hasPriceEstimate, editionIngredients,
} from './src/core';
import {
  firebaseReady, watchUser, signInWithGoogleWeb, signInWithGoogleIdToken, signOut,
  loadState, saveState, loadPriceFeed,
  startTrial, createCheckout, manageSubscription, watchAccount, entitlement, TRIAL_DAYS, PRICE, PLUS_FEATURES, APP_URL,
  reportPrice,
} from './src/backend';
import { track } from './src/analytics';
import { GOOGLE_CLIENT_IDS } from './src/config';
import Plate from './src/Plate';
import {
  LIGHT, DARK, ITAFELE_LIGHT, ITAFELE_DARK, FONTS, ThemeCtx, useT, shadow, Icon, IconBtn, Tag, T, H, Btn, Chip, Chips, Section, Field, NumInput, Meter,
} from './src/ui';

WebBrowser.maybeCompleteAuthSession();

const money = n => 'R' + Math.round(n).toLocaleString('en-ZA').replace(/ /g, ' ');
const money2 = n => 'R' + n.toFixed(2);
const plural = (n, w) => n === 1 ? `1 ${w}` : `${n} ${w === 'person' ? 'people' : w + 's'}`;
const shortStore = k => ({ shoprite: 'Shoprite', checkers: 'Checkers', pnp: 'Pick n Pay', spar: 'Spar', woolworths: 'Woolworths', usave: 'Usave', boxer: 'Boxer', spaza: 'Spaza shop' }[k]);
const APPEARANCES = { light: 'Light', dark: 'Dark', system: 'Match device' };
const STORE_ABBR = { shoprite: 'Shoprite', checkers: 'Checkers', pnp: 'PnP', spar: 'Spar', woolworths: 'Woolies', usave: 'Usave', boxer: 'Boxer', spaza: 'Spaza' };
const todayIdx = () => (new Date().getDay() + 6) % 7;
const weekStart = () => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - todayIdx()); return d; };
const dayDate = i => { const d = weekStart(); d.setDate(d.getDate() + i); return d; };
const cap = s => s[0].toUpperCase() + s.slice(1);
const weekRange = () => { const a = dayDate(0), b = dayDate(6); return `${a.getDate()}${a.getMonth() !== b.getMonth() ? ' ' + a.toLocaleDateString('en-ZA', { month: 'short' }) : ''} – ${b.getDate()} ${b.toLocaleDateString('en-ZA', { month: 'short' })}`; };
const openLegal = page => Linking.openURL(`${APP_URL}/${page}.html`);
const fmtDate = ms => new Date(ms).toLocaleDateString('en-ZA', { day: 'numeric', month: 'long' });
async function openUrl(url) { if (Platform.OS === 'web') window.location.assign(url); else await WebBrowser.openBrowserAsync(url); }
const shortDate = iso => new Date(iso).toLocaleDateString('en-ZA', { day: 'numeric', month: 'short' });
const shareUrl = (plan, edition) => `${APP_URL}/#w=${encodePlan(plan)}${edition === 'itafele' ? '&e=itafele' : ''}`;
// Free users plan with regular prices, no training targets and no cycle phases; Plus adds them.
const forPlan = (settings, plus) => plus ? settings : { ...settings, fitness: { ...settings.fitness, enabled: false } };
function downloadICS() {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([reminderICS(APP_URL)], { type: 'text/calendar' }));
  a.download = 'tafel-weekly-reminder.ics'; document.body.appendChild(a); a.click(); a.remove();
}
// Installing the web app (PWA). The browser's install prompt is caught in index.html
// (scripts/pwa.mjs) and kept on window.__tafelInstall until someone taps Install.
const isWeb = Platform.OS === 'web' && typeof window !== 'undefined';
function useInstall() {
  const standalone = () => isWeb && ((window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || window.navigator.standalone === true);
  const [state, setState] = useState(() => ({ can: isWeb && !!window.__tafelInstall, installed: standalone() }));
  useEffect(() => {
    if (!isWeb) return;
    const on = () => setState({ can: !!window.__tafelInstall, installed: standalone() });
    window.addEventListener('tafel-installable', on); window.addEventListener('tafel-installed', on);
    return () => { window.removeEventListener('tafel-installable', on); window.removeEventListener('tafel-installed', on); };
  }, []);
  const install = async () => {
    const p = window.__tafelInstall; if (!p) return;
    p.prompt(); const r = await p.userChoice.catch(() => null);
    track('pwa_install_prompt', { outcome: r?.outcome || 'unknown' });
    window.__tafelInstall = null; setState({ can: false, installed: r?.outcome === 'accepted' || standalone() });
  };
  const ios = isWeb && /iphone|ipad|ipod/i.test(window.navigator.userAgent || '');
  return { ...state, ios, install, show: isWeb && !state.installed };
}
function InstallSection() {
  const t = useT();
  const app = useInstall();
  if (!app.show) return null;
  return <Section title="Install Tafel" lead="Put Tafel on your home screen like an app. It opens full screen, and your plan and shopping list still open in the shop when there's no signal.">
    {app.can ? <Btn kind="primary" title="Install Tafel" onPress={app.install} style={{ alignSelf: 'flex-start' }} />
      : app.ios ? <T size={14}>In Safari, tap the Share button, then <T font="semi" size={14}>Add to Home Screen</T>.</T>
      : <T size={14}>Open your browser's menu and choose <T font="semi" size={14}>Install app</T> or <T font="semi" size={14}>Add to Home screen</T>.</T>}
  </Section>;
}
const START_TAB = (() => { try { const v = isWeb && new URLSearchParams(window.location.search).get('tab'); return ['plan', 'cook', 'list', 'fitness', 'settings'].includes(v) ? v : 'plan'; } catch (e) { return 'plan'; } })();
const feedFor = (feed, plus) => plus || !feed ? feed : { ...feed, specials: undefined };

// ---------- login ----------
function LoginScreen() {
  const t = useT();
  const [err, setErr] = useState(null);
  const [request, response, promptAsync] = Google.useIdTokenAuthRequest(GOOGLE_CLIENT_IDS);
  useEffect(() => {
    if (response?.type === 'success') signInWithGoogleIdToken(response.params.id_token).catch(e => setErr(e.message));
  }, [response]);
  const go = async () => {
    setErr(null);
    try { if (Platform.OS === 'web') await signInWithGoogleWeb(); else await promptAsync(); }
    catch (e) { setErr('Google sign-in didn\'t finish. Try again, or continue without an account.'); }
  };
  return <View style={{ flex: 1, justifyContent: 'flex-end', padding: 24, paddingBottom: 40, maxWidth: 520, width: '100%', alignSelf: 'center', gap: 12 }}>
    <T font="semi" size={15} style={{ letterSpacing: 6, marginBottom: 24 }}>TAFEL</T>
    <H size={38} style={{ letterSpacing: -0.5 }}>Your week of meals, costed before you shop.</H>
    <T muted size={16} style={{ marginBottom: 16 }}>Plans that fit your budget and diet, a grocery list priced for Checkers, Pick n Pay, Woolworths, Shoprite and Spar, and portions sized to your training.</T>
    <Btn kind="primary" title="Continue with Google" onPress={go} style={{ opacity: Platform.OS === 'web' || request ? 1 : 0.5, paddingVertical: 14 }} />
    {err && <T size={13.5} color={t.bad}>{err}</T>}
    <T muted size={13}>Planning your week and your shopping list is free. Your first {TRIAL_DAYS} days also include Tafel Plus (specials, the payday shop and training), with no card needed. After that Plus is {PRICE} a month, and you can cancel any time.</T>
    <T muted size={13}>By continuing you agree to the <T muted size={13} style={{ textDecorationLine: 'underline' }} onPress={() => openLegal('terms')}>terms of use</T> and <T muted size={13} style={{ textDecorationLine: 'underline' }} onPress={() => openLegal('privacy')}>privacy policy</T>.</T>
  </View>;
}

// ---------- plan ----------
function Summary({ list, settings, plan, rawFeed, plus, onPlus }) {
  const t = useT();
  const b = settings.weeklyBudget, total = list.total, over = total > b;
  const elsewhere = cheaperElsewhere(list, settings);
  const plate = plan ? perPlate(list, plan, settings) : 0;
  const onSpecial = !plus ? activeSpecials(settings.store, rawFeed).length : 0;
  return <View style={{ paddingTop: 22, gap: 10 }}>
    <T muted size={11} style={{ letterSpacing: 1.8, textTransform: 'uppercase' }}>Groceries this week · {hasPriceEstimate(settings.store, rawFeed) ? shortStore(settings.store) : `${shortStore(settings.store)}, at Shoprite prices`}</T>
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: 10 }}>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8 }}>
        <H size={58} style={{ letterSpacing: -1, lineHeight: 58 }}>{money(total)}</H><T muted size={14}>of {money(b)}</T>
      </View>
      <View style={{ alignItems: 'flex-end' }}>
        <T size={14} color={over ? t.bad : t.ink}>{over ? money(total - b) + ' over budget' : money(b - total) + ' to spare'}</T>
        {plate > 0 && <T muted size={14}>{money(plate)} a plate</T>}
      </View>
    </View>
    <Meter value={total} max={b} over={over} />
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
      {list.specials > 0 && <Tag tone="sage" label={`${plural(list.specials, 'special')} · saves ${money(list.specialSaving)}`} />}
      {onSpecial > 0 && <Tag tone="sage" onPress={onPlus} label={`${plural(onSpecial, 'item')} on special · Plus`} />}
      {rawFeed?.updatedAt && <Tag label={`Prices checked ${shortDate(rawFeed.updatedAt)}`} />}
    </View>
    {elsewhere && <T muted size={13.5}>The same list is about {money(elsewhere.saving)} less at {shortStore(elsewhere.store)}, at regular prices.</T>}
  </View>;
}

function WeekStrip({ day, setDay, plan, settings, targets, cyc }) {
  const t = useT();
  return <View accessibilityRole="tablist" accessibilityLabel="Choose a day" style={{ flexDirection: 'row', marginTop: 22, marginBottom: 16, marginHorizontal: -16 }}>
    {DAYS.map((nm, i) => {
      const sel = i === day;
      const train = targets && settings.fitness.week[i] !== 'rest';
      const short = targets && dayNutrition(plan.days[i]).protein < targets.days[i].protein - 5;
      return <TouchableOpacity key={nm} onPress={() => setDay(i)} accessibilityRole="button" accessibilityState={{ selected: sel }}
        accessibilityLabel={`${nm} ${dayDate(i).getDate()}${train ? ', training day' : ''}`}
        style={{ flex: 1, alignItems: 'center', paddingTop: 9, paddingBottom: 8, borderRadius: 0, backgroundColor: sel ? t.accentSoft : 'transparent', borderLeftWidth: i ? 1 : 0, borderTopWidth: 1, borderBottomWidth: 1, borderColor: t.line, borderTopColor: t.rule, ...(sel ? { borderBottomWidth: 3, borderBottomColor: t.ink, paddingBottom: 6 } : null) }}>
        <T size={11} color={sel ? t.ink : t.muted} style={{ letterSpacing: 1.5, textTransform: 'uppercase' }}>{nm}</T>
        <H size={20}>{dayDate(i).getDate()}</H>
        <View style={{ flexDirection: 'row', gap: 3, marginTop: 3, height: 6 }}>
          {(short || train) && <View style={{ width: 6, height: 6, backgroundColor: short ? t.bad : t.train }} />}
          {cyc && cyc[i].phase !== 'mid' && <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: cyc[i].phase === 'luteal' ? 'transparent' : t.cycle, borderWidth: 1, borderColor: t.cycle }} />}
        </View>
      </TouchableOpacity>;
    })}
  </View>;
}

function PlanScreen({ data, update, priceFeed, rawFeed, plus, openSheet, regenerate, day, setDay, narrow, cyc, toast }) {
  const t = useT();
  const s = data.settings;
  const list = buildList(data.plan, s, priceFeed, data.overrides);
  const tg = planTargets(s, cyc);
  const slots = ['breakfast', 'lunch', 'dinner'].filter(m => s.meals[m]);
  const d = data.plan.days[day], n = dayNutrition(d), date = dayDate(day), act = s.fitness.week[day];
  const ph = cyc ? cyc[day].phase : 'mid';
  const locks = Object.keys(data.locked).length;
  return <View>
    <Summary list={list} settings={s} plan={data.plan} rawFeed={rawFeed} plus={plus} onPlus={() => openSheet({ type: 'plus' })} />
    <WeekStrip day={day} setDay={setDay} plan={data.plan} settings={s} targets={tg} cyc={cyc} />
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginBottom: 10 }}>
      <H size={26}>{date.toLocaleDateString('en-ZA', { weekday: 'long' })} {date.getDate()} {date.toLocaleDateString('en-ZA', { month: 'long' })}</H>
      {tg && <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: act !== 'rest' ? t.trainSoft : t.sunk, borderRadius: 0, paddingVertical: 4, paddingHorizontal: 10 }}>
        <Icon name="run" size={16} color={act !== 'rest' ? t.train : t.muted} /><T size={13} font="semi" color={act !== 'rest' ? t.train : t.muted}>{ACTIVITIES[act].label}</T></View>}
      {ph !== 'mid' && <View style={{ backgroundColor: t.cycleSoft, paddingVertical: 4, paddingHorizontal: 10 }}><T size={13} color={t.cycle}>{CYCLE_LABELS[ph]}, day {cyc[day].day}</T></View>}
    </View>
    {(ph === 'period' || ph === 'recovery') && <View style={{ borderLeftWidth: 2, borderColor: t.cycle, paddingLeft: 12, marginBottom: 12, gap: 6 }}>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 6 }}><H size={20}>{n.iron} mg</H><T muted size={13}>iron of about {IRON_TARGET_MG} mg</T></View>
      <Meter value={n.iron} max={IRON_TARGET_MG} height={3} color={t.cycle} />
      <T muted size={13}>Iron-rich meals are favoured on these days. Eating them with tomato, peppers or broccoli helps your body absorb the iron.</T>
    </View>}
    {ph === 'luteal' && <T muted size={13} style={{ marginBottom: 12 }}>{tg ? `Appetite often runs higher before a period, so today's target includes about ${LUTEAL_TOPUP_KCAL} kcal extra.` : 'Appetite often runs higher before a period. A filling dinner and a snack you enjoy are fine.'}</T>}
    {tg && <View style={{ flexDirection: 'row', gap: 10, marginBottom: 12 }}>
      {[['Protein', n.protein, tg.days[day].protein, 'g', 95], ['Energy', n.kcal, tg.days[day].kcal, 'kcal', 90]].map(([label, v, target, unit, okPct]) => {
        const pct = Math.min(100, (v / target) * 100);
        return <View key={label} style={{ flex: 1, backgroundColor: t.surface, borderRadius: 0, padding: 12, gap: 6 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><T muted size={13}>{label}</T><T muted size={13}>{Math.round(pct)}%</T></View>
          <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 4, flexWrap: 'wrap' }}><H size={20}>{v.toLocaleString('en-ZA')}{unit === 'g' ? ' g' : ''}</H><T muted size={13}>of {target.toLocaleString('en-ZA')} {unit}</T></View>
          <Meter value={v} max={target} height={6} color={pct < okPct ? t.train : t.accent} />
        </View>;
      })}
    </View>}
    <View style={{ borderTopWidth: 1, borderColor: t.rule }}>
      {slots.map((m, idx) => {
        const r = d[m] && recipeById(d[m]); const key = day + ':' + m; const lk = !!data.locked[key];
        const rn = r && recipeNutrition(r), p = d.portion || 1;
        const lo = m === 'lunch' && d.leftover;
        const fav = r && isFavourite(s, r.id);
        return <View key={m} style={{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 14, borderBottomWidth: 1, borderColor: t.line }}>
          {r ? <TouchableOpacity onPress={() => openSheet({ type: 'recipe', id: r.id })} accessibilityLabel={`Open recipe: ${r.name}`}><Plate recipe={r} size={60} theme={t} /></TouchableOpacity>
            : <View style={{ width: 60, height: 60 }} />}
          <TouchableOpacity style={{ flex: 1, gap: 3 }} disabled={!r} onPress={() => openSheet({ type: 'recipe', id: r.id })}>
            <T muted size={10.5} style={{ letterSpacing: 1.8, textTransform: 'uppercase' }}>{m}{lo ? ' · leftovers' : ''}</T>
            {r ? <H size={18} style={{ lineHeight: 22 }}>{r.name}</H> : <T muted>No recipe fits your requirements</T>}
            {r && (lo ? <T muted size={12.5}>From {DAYS[day - 1]}'s dinner · nothing to cook</T>
              : <T muted size={12.5}>{r.mins} min · {Math.round(rn.protein * p)} g protein{p !== 1 ? <T size={12.5} color={t.train}> · your portion ×{p}</T> : null}</T>)}
          </TouchableOpacity>
          {r && <View style={{ flexDirection: narrow ? 'column' : 'row' }}>
            <View style={{ flexDirection: 'row' }}>
              <IconBtn name="swap" label={`Swap ${m}`} onPress={() => openSheet({ type: 'swap', key })} />
              <IconBtn name="keep" on={lk} color={lk ? t.train : t.ink} label={lk ? `Stop keeping ${r.name}` : `Keep ${r.name} when re-planning`} onPress={() => { update(x => { x.locked = toggleKeep(x.locked, x.plan, day, m); }); toast(lk ? 'No longer kept' : lo ? `Kept, with ${DAYS[day - 1]}'s dinner` : 'Kept when you re-plan'); }} />
            </View>
            {!narrow && <IconBtn name="heart" on={fav} color={fav ? t.cycle : t.ink} label={fav ? `Remove ${r.name} from favourites` : `Add ${r.name} to favourites`}
              onPress={() => { update(x => { x.settings.favourites = toggleFavourite(x.settings, r.id); }); toast(fav ? 'Removed from favourites' : 'Added to favourites. It will come up more often'); }} />}
          </View>}
        </View>;
      })}
      {d.snacks?.length > 0 && <View style={{ paddingVertical: 16, borderBottomWidth: 1, borderColor: t.line, gap: 6 }}>
        <T size={11} color={t.train} style={{ letterSpacing: 1.6, textTransform: 'uppercase' }}>Snacks</T>
        <T>{d.snacks.map(x => recipeById(x).name).join('  •  ')}</T>
      </View>}
    </View>
    <View style={{ flexDirection: 'row', gap: 10, marginTop: 16 }}>
      <Btn kind="primary" icon="refresh" title="Plan a new week" onPress={() => regenerate(true)} style={{ flex: 1 }} />
      <Btn kind="outline" title="Share" onPress={() => openSheet({ type: 'share' })} />
    </View>
    {locks > 0 && <Btn kind="ghost" title={`Clear ${plural(locks, 'kept meal')}`} onPress={() => regenerate(false)} />}
    {!s.leftovers && s.meals.lunch && s.meals.dinner && <TouchableOpacity accessibilityRole="button" onPress={() => { update(x => { x.settings.leftovers = true; }); track('leftovers_on', { from: 'plan' }); }} style={{ marginTop: 14 }}>
      <T muted size={13.5}>Less cooking: <T size={13.5} style={{ textDecorationLine: 'underline' }}>turn some lunches into last night's leftovers</T></T></TouchableOpacity>}
    {!tg && <T muted size={13} style={{ marginTop: 14 }}>{n.protein} g protein and {n.kcal.toLocaleString('en-ZA')} kcal per person today. Turn on Fitness to plan around your training.</T>}
  </View>;
}

// ---------- groceries ----------
function ListScreen({ data, update, priceFeed, rawFeed, plus, openSheet, toast }) {
  const t = useT();
  const s = data.settings;
  const [view, setView] = useState('week');
  const list = buildList(data.plan, s, priceFeed, data.overrides);
  const spare = useItUp(list, data.plan, s);
  const main = list.items.filter(i => !i.have && (s.includeStaples || !i.staple)), staples = list.items.filter(i => i.staple && !s.includeStaples && !i.have);
  const owned = list.items.filter(i => i.have);
  const left = main.filter(i => !data.checked[i.id]).length;
  const max = Math.max(...Object.values(list.byStore));
  let aisle = '';
  const copy = async () => { await Clipboard.setStringAsync(listAsText(list, s)); toast('List copied'); track('list_copied', { items: main.length }); };
  const Tabs = <View style={{ flexDirection: 'row', borderBottomWidth: 1, borderColor: t.line, marginBottom: 14 }}>
    {[['week', 'This week'], ['payday', 'Payday shop']].map(([k, l]) => <TouchableOpacity key={k} onPress={() => { setView(k); if (k === 'payday') track('payday_opened', { plus }); }} accessibilityRole="tab" accessibilityState={{ selected: view === k }}
      style={{ paddingVertical: 10, paddingHorizontal: 4, marginRight: 22, minHeight: 44, borderBottomWidth: view === k ? 2 : 0, borderColor: t.ink }}>
      <T size={12} font={view === k ? 'semi' : 'body'} color={view === k ? t.ink : t.muted} style={{ letterSpacing: 1.6, textTransform: 'uppercase' }}>{l}</T></TouchableOpacity>)}
  </View>;
  const Title = <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', paddingTop: 22, paddingBottom: 6 }}>
    <H size={30}>Groceries</H>
    {view === 'week' && <T muted size={13}>{left} of {main.length} to get</T>}
  </View>;
  if (view === 'payday') return <View>{Title}{Tabs}<PaydayView data={data} priceFeed={priceFeed} plus={plus} openSheet={openSheet} toast={toast} /></View>;
  const whatsapp = () => { Linking.openURL(`https://wa.me/?text=${encodeURIComponent(listAsText(list, s))}`); track('list_copied', { items: main.length, via: 'whatsapp' }); };
  return <View>
    {Title}
    {Tabs}
    <View accessibilityRole="radiogroup" accessibilityLabel="Store" style={{ flexDirection: 'row', borderWidth: 1, borderColor: t.line }}>
      {EDITIONS[s.edition || 'tafel'].stores.map((k, i) => {
        const on = s.store === k, est = list.byStore[k];
        return <TouchableOpacity key={k} onPress={() => update(d => { d.settings.store = k; })} accessibilityRole="radio" accessibilityState={{ checked: on }} accessibilityLabel={est ? `${shortStore(k)}, about ${money(est)}` : `${shortStore(k)}, no prices yet`}
          style={{ flex: 1, alignItems: 'center', gap: 2, paddingVertical: 8, minHeight: 52, borderLeftWidth: i ? 1 : 0, borderColor: t.line, backgroundColor: on ? t.accentSoft : 'transparent', ...(on ? { borderWidth: 2, borderColor: t.ink, borderLeftWidth: 2, margin: -1 } : null) }}>
          <T size={10} muted={!on} numberOfLines={1} style={{ letterSpacing: 0.8, textTransform: 'uppercase' }}>{STORE_ABBR[k]}</T>
          {est ? <H size={16}>{money(est)}</H> : <T muted size={11.5} style={{ marginTop: 3 }}>no prices yet</T>}
        </TouchableOpacity>;
      })}
    </View>

    {!hasPriceEstimate(s.store, priceFeed) && <T muted size={12.5} style={{ marginTop: 8 }}>We don't have {shortStore(s.store)} prices yet, so this list uses Shoprite estimates. Type what you pay under Settings, Your prices, and every total uses it.</T>}
    {list.specials > 0 && <T muted size={12.5} style={{ marginTop: 8 }}>Stores are compared at regular prices. Your {money2(list.total)} total includes this week's specials at {shortStore(s.store)}.</T>}
    <View style={{ marginTop: 16, backgroundColor: t.card, borderWidth: 1, borderColor: t.line, paddingHorizontal: 16, paddingTop: 4, paddingBottom: 10 }}>
      {main.map(i => {
        const head = i.aisle !== aisle ? (aisle = i.aisle) : null;
        const done = !!data.checked[i.id];
        return <View key={i.id}>
          {head && <T muted size={10.5} style={{ letterSpacing: 1.8, textTransform: 'uppercase', marginTop: 14, marginBottom: 2 }}>{head}</T>}
          <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 10, paddingVertical: 8, borderBottomWidth: 1, borderColor: t.faint }}>
            <TouchableOpacity onPress={() => update(d => { if (done) delete d.checked[i.id]; else d.checked[i.id] = true; })} accessibilityRole="checkbox" accessibilityState={{ checked: done }} accessibilityLabel={i.name}
              style={{ flexDirection: 'row', flex: 1, gap: 10, alignItems: 'flex-start', minHeight: 40 }}>
              <View style={{ width: 18, height: 18, borderWidth: 1.5, borderColor: t.ink, backgroundColor: done ? t.ink : 'transparent', marginTop: 2, alignItems: 'center', justifyContent: 'center' }}>
                {done && <Icon name="check" size={13} color={t.bg} />}</View>
              <View style={{ flex: 1, gap: 2 }}>
                <T size={14.5} style={done && { textDecorationLine: 'line-through', color: t.control }}>{i.packs > 1 ? i.packs + ' × ' : ''}{i.name}</T>
                {i.special ? <T size={12} color={t.oil}>Special{i.special.label ? ` (${i.special.label})` : ''}, usually {money2(i.special.was)}{i.special.until ? ` · until ${shortDate(i.special.until)}` : ''}</T>
                  : <T muted size={12}>uses {i.unit === 'ea' ? Math.ceil(i.qty - 0.05) : formatQty(i)}</T>}
              </View>
            </TouchableOpacity>
            <View style={{ alignItems: 'flex-end', gap: 2 }}>
              <T size={14}>{money2(i.cost)}</T>
              {storeSearchUrl(s.store, i) && <TouchableOpacity onPress={() => Linking.openURL(storeSearchUrl(s.store, i))} accessibilityRole="link" accessibilityLabel={`Find ${i.name} at ${shortStore(s.store)}`} style={{ minHeight: 24 }}>
                <T muted size={12} style={{ textDecorationLine: 'underline' }}>find</T></TouchableOpacity>}
            </View>
          </View>
        </View>;
      })}
      {staples.length > 0 && <T muted size={12.5} style={{ marginTop: 12 }}>Check your cupboard for {staples.map(i => i.name.replace(/ \(.*\)/, '').toLowerCase()).join(', ')}.</T>}
      {owned.length > 0 && <T muted size={12.5} style={{ marginTop: 6 }}>Already in your kitchen, so not counted: {owned.map(i => i.name.replace(/ \(.*\)/, '').toLowerCase()).join(', ')}.</T>}
    </View>

    <View style={{ marginTop: 16, paddingTop: 14, borderTopWidth: 1, borderColor: t.rule, gap: 12 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}>
        <T size={12.5} style={{ letterSpacing: 1.6, textTransform: 'uppercase' }}>Estimated total</T><H size={28}>{money2(list.total)}</H></View>
      <T muted size={12.5}>{list.total > s.weeklyBudget ? money(list.total - s.weeklyBudget) + ' over' : money(s.weeklyBudget - list.total) + ' under'} your {money(s.weeklyBudget)} budget</T>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <Btn kind="primary" title="Send to WhatsApp" onPress={whatsapp} style={{ flex: 1 }} />
        <Btn kind="outline" title="Copy" onPress={copy} />
      </View>
      <View style={{ flexDirection: 'row', gap: 18, flexWrap: 'wrap' }}>
        <Btn title="View as text" onPress={() => openSheet({ type: 'text' })} />
        {Object.keys(data.checked).length > 0 && <Btn kind="ghost" title="Untick all" onPress={() => update(d => { d.checked = {}; })} />}
      </View>
    </View>

    {spare.length > 0 && <Section title="Use it up" lead="Fresh food this week's meals won't finish. Swap one of these in and it won't go to waste.">
      <View style={{ borderTopWidth: 1, borderColor: t.line }}>
        {spare.slice(0, 4).map(x => <View key={x.id} style={{ paddingVertical: 10, borderBottomWidth: 1, borderColor: t.line, gap: 4 }}>
          <T><T font="semi">{x.name}</T>: {x.left} left over (about {money(x.value)})</T>
          {x.recipes.length > 0 ? <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 14 }}>{x.recipes.map(r => <TouchableOpacity key={r.id} accessibilityRole="button" onPress={() => openSheet({ type: 'place', id: r.id })} style={{ minHeight: 32, justifyContent: 'center' }}>
            <T size={13.5} style={{ textDecorationLine: 'underline' }}>{r.name}</T></TouchableOpacity>)}</View>
            : <T muted size={13}>Freeze it, or add it to next week's plan.</T>}
        </View>)}
      </View>
    </Section>}

    {Object.keys(list.byStore).length > 1 && <View style={{ backgroundColor: t.surface, borderRadius: 0, padding: 18, marginTop: 16, gap: 10 }}>
      <H size={16}>Same list at other stores</H>
      {Object.entries(list.byStore).sort((a, c) => a[1] - c[1]).map(([k, v]) => {
        const cur = k === s.store;
        return <View key={k} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <T size={13.5} font={cur ? 'semi' : 'body'} style={{ width: 96 }}>{shortStore(k)}</T>
          <View style={{ flex: 1 }}><Meter value={v} max={max} height={8} color={cur ? t.ink : t.control} /></View>
          <T size={13.5} font={cur ? 'semi' : 'body'} style={{ width: 66, textAlign: 'right' }}>{money(v)}</T>
        </View>;
      })}
    </View>}
    <T muted size={13} style={{ marginTop: 14 }}>{rawFeed?.updatedAt ? `Prices checked ${new Date(rawFeed.updatedAt).toLocaleDateString('en-ZA', { day: 'numeric', month: 'long' })}. ` : 'Prices are estimates until the first monthly refresh. '}{s.edition === 'itafele'
      ? "Prices are Shoprite estimates. We don't have Usave, Boxer or spaza prices yet, so for those shops type what you pay under Settings, Your prices, and every total uses it. Itafele isn't affiliated with any shop."
      : `${PRICE_NOTE} ${plus ? specialsNote(rawFeed, s) : ''} Tafel isn't affiliated with any retailer. Store accounts can't be linked because Sixty60, PnP asap! and Woolworths Dash don't offer that to other apps, so each item links to the store's own search.`}</T>
  </View>;
}

function PaydayView({ data, priceFeed, plus, openSheet, toast }) {
  const t = useT();
  const s = data.settings;
  if (!plus) return <PlusPitch feature="payday" openSheet={openSheet} />;
  const p = buildPaydayList(data.plan, s, priceFeed, data.overrides, 4);
  const copy = async () => { await Clipboard.setStringAsync(paydayAsText(p, s)); toast('Payday list copied'); track('payday_copied'); };
  const Rows = ({ items }) => { let aisle = ''; return items.map(i => { const head = i.aisle !== aisle ? (aisle = i.aisle) : null; return <View key={i.id}>
    {head && <T muted size={12.5} font="semi" style={{ marginTop: 12, marginBottom: 2 }}>{head}</T>}
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 4, gap: 10 }}><T size={14} style={{ flex: 1 }}>{i.packs > 1 ? i.packs + ' × ' : ''}{i.name}</T><T size={14}>{money2(i.cost)}</T></View>
  </View>; }); };
  return <View>
    <T muted size={14}>Buy the long-life food once, on payday, then top up fresh food each week. Based on repeating this week's meals for four weeks.</T>
    <View style={{ flexDirection: 'row', gap: 10, marginTop: 14 }}>
      {[[money(p.bulkTotal), 'payday shop, once'], [money(p.freshWeek), 'fresh top-up, each week'], [money(p.monthTotal), 'for the month']].map(([v, l]) =>
        <View key={l} style={{ flex: 1, backgroundColor: t.sunk, padding: 12 }}><H size={22}>{v}</H><T muted size={12.5}>{l}</T></View>)}
    </View>
    {p.saving >= 5 && <T size={14} color={t.accent} style={{ marginTop: 10 }}>Each weekly list counts whole packs of maize meal, rice, tins and the like. Bought once for the month, those packs get used up, so the month comes to about {money(p.saving)} less than four weekly lists.</T>}
    <View style={{ flexDirection: 'row', gap: 8, marginTop: 14 }}><Btn kind="primary" icon="copy" title="Copy payday list" onPress={copy} /></View>
    <Section title="Payday shop"><Rows items={p.bulk} /></Section>
    <Section title="Each week"><Rows items={p.fresh} /></Section>
  </View>;
}

function PlusPitch({ feature, openSheet }) {
  const t = useT();
  const f = PLUS_FEATURES.find(x => x[0] === feature);
  return <View style={{ borderWidth: 1, borderColor: t.line, padding: 18, gap: 10, marginTop: 6 }}>
    <T muted size={11} style={{ letterSpacing: 1.6, textTransform: 'uppercase' }}>Tafel Plus</T>
    <H size={22}>{f ? f[1] : 'More from Tafel'}</H>
    <T muted size={14}>Part of Tafel Plus, {PRICE} a month. The weekly plan, the shopping list, swaps and the Cook tab stay free.</T>
    <Btn kind="primary" title="See Tafel Plus" onPress={() => openSheet({ type: 'plus' })} style={{ alignSelf: 'flex-start' }} />
  </View>;
}

// ---------- fitness ----------
function SwitchRow({ title, sub, value, onChange, big }) {
  const t = useT();
  return <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
    <View style={{ flex: 1, gap: 2 }}>{big ? <H>{title}</H> : <T font="semi">{title}</T>}{sub && <T muted size={13}>{sub}</T>}</View>
    <Switch value={value} onValueChange={onChange} trackColor={{ true: t.accent, false: t.control }} thumbColor="#fff" ios_backgroundColor={t.control} accessibilityLabel={title} />
  </View>;
}

function CycleSection({ cycle, setCycle, regenerate }) {
  const t = useT();
  const c = cycle || DEFAULT_CYCLE;
  const [date, setDate] = useState(c.lastStart || '');
  useEffect(() => { setDate(c.lastStart || ''); }, [c.lastStart]);
  const valid = /^\d{4}-\d{2}-\d{2}$/.test(date) && !isNaN(new Date(date + 'T00:00:00')) && new Date(date + 'T00:00:00') <= new Date();
  const set = patch => setCycle({ ...c, ...patch });
  return <Section title="Cycle-aware planning" lead="For anyone who menstruates. Optional, and you can turn it off or clear it any time.">
    <SwitchRow title="Plan around my cycle" sub={`Iron-rich meals on period days and just after, and about ${LUTEAL_TOPUP_KCAL} kcal extra on higher-appetite days before a period when training targets are on.`}
      value={c.enabled} onChange={v => set({ enabled: v })} />
    {c.enabled && <>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
        <Field label="Last period started (YYYY-MM-DD)">
          <View style={{ borderBottomWidth: 1, borderColor: t.ink }}>
            <TextInput value={date} onChangeText={setDate} placeholder="2026-11-01" placeholderTextColor={t.muted} autoCapitalize="none"
              onEndEditing={() => valid && set({ lastStart: date })} onBlur={() => valid && set({ lastStart: date })}
              style={{ paddingVertical: 8, color: t.ink, fontFamily: (t.fonts || FONTS).body, fontSize: 17 }} accessibilityLabel="Date your last period started" />
          </View>
          {date.length >= 10 && !valid && <T size={12.5} color={t.bad}>Use a past date written as year-month-day, e.g. 2026-11-01.</T>}
        </Field>
        <Field label="Cycle length (days)"><NumInput value={c.length} onChange={v => set({ length: Math.min(45, Math.max(20, Number(v) || 28)) })} /></Field>
        <Field label="Period length (days)"><NumInput value={c.periodDays} onChange={v => set({ periodDays: Math.min(10, Math.max(2, Number(v) || 5)) })} /></Field>
      </View>
    </>}
    <T muted size={13}>Your cycle dates stay on this device only. Tafel never sends them to our servers, so they won't sync to your other devices. This is general guidance, not medical advice; see a doctor about very heavy periods or ongoing tiredness.</T>
    {(c.enabled || c.lastStart) && <Btn title="Clear cycle data from this device" onPress={() => setCycle(DEFAULT_CYCLE)} />}
  </Section>;
}

function FitnessScreen({ data, update, regenerate, cycle, setCycle, plus, openSheet }) {
  const t = useT();
  if (!plus) return <View>
    <PlusPitch feature="training" openSheet={openSheet} />
    <T muted size={13} style={{ marginTop: 14 }}>Cycle-aware planning is part of Tafel Plus too. Anything you set before stays saved on this device.</T>
  </View>;
  const f = data.settings.fitness;
  const setF = (k, v) => update(d => { d.settings.fitness[k] = v; });
  const num = (k, nullable) => v => setF(k, v === '' ? (nullable ? null : f[k]) : Number(v));
  const tg = fitnessTargets(f);
  return <View>
    <Section><SwitchRow big title="Plan around training" sub="Bigger portions on training days, a daily protein target, and protein snacks on the list when meals fall short."
      value={f.enabled} onChange={v => setF('enabled', v)} /></Section>
    <CycleSection cycle={cycle} setCycle={setCycle} regenerate={regenerate} />
    {!f.enabled ? <T muted size={13}>Targets apply to one person in the household. Everyone else eats standard portions.</T> : <>
      <Section title="Daily targets">
        <View style={{ flexDirection: 'row', gap: 10 }}>
          {[[`${tg.protein} g`, `protein a day (${tg.perKg} g per kg)`], [tg.restKcal.toLocaleString('en-ZA'), 'kcal on a rest day']].map(([v, l]) =>
            <View key={l} style={{ flex: 1, backgroundColor: t.sunk, borderRadius: 0, padding: 14 }}><H size={30} heavy>{v}</H><T muted size={13}>{l}</T></View>)}
        </View>
      </Section>
      <Section title="Your week of training" lead="Training days get more food, sized to the session.">
        {DAYS.map((d, i) => <View key={d} style={{ gap: 8, paddingTop: i ? 10 : 0, borderTopWidth: i ? 1 : 0, borderColor: t.line }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><T font="semi">{d}</T><T muted size={13}>{tg.days[i].kcal.toLocaleString('en-ZA')} kcal</T></View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
            {Object.entries(ACTIVITIES).map(([k, v]) => <Chip key={k} label={v.label} on={f.week[i] === k} onPress={() => update(x => { x.settings.fitness.week[i] = k; })} />)}
          </ScrollView>
        </View>)}
      </Section>
      <Section title="About you">
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
          <Field label="Weight (kg)"><NumInput value={f.weightKg} onChange={num('weightKg')} /></Field>
          <Field label="Height (cm)"><NumInput value={f.heightCm} onChange={num('heightCm')} /></Field>
          <Field label="Age"><NumInput value={f.age} onChange={num('age')} /></Field>
        </View>
        <Field label="Sex, for the calorie formula"><Chips>{['male', 'female'].map(x => <Chip key={x} label={cap(x)} on={f.sex === x} onPress={() => setF('sex', x)} />)}</Chips></Field>
        <Field label="Goal"><Chips>{Object.entries(GOALS).map(([k, v]) => <Chip key={k} label={v.label} on={f.goal === k} onPress={() => setF('goal', k)} />)}</Chips></Field>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
          <Field label="Set your own protein (g/day)"><NumInput value={f.proteinOverride} placeholder={String(tg.protein)} onChange={num('proteinOverride', true)} /></Field>
          <Field label="Set your own rest-day kcal"><NumInput value={f.kcalOverride} placeholder={String(tg.restKcal)} onChange={num('kcalOverride', true)} /></Field>
        </View>
        <SwitchRow title="Add protein snacks" sub="Eggs, yoghurt, milk or tuna, added to the list when meals fall short" value={f.snacks} onChange={v => setF('snacks', v)} />
      </Section>
      <T muted size={13} style={{ marginTop: 14 }}>Targets are estimates from the Mifflin-St Jeor formula plus typical session burn. They're a starting point, not medical advice.</T>
    </>}
  </View>;
}

// ---------- settings ----------
function SettingsScreen({ data, update, priceFeed, user, onSignOut, ent, billing, openSheet, toast, appearance, setAppearance }) {
  const t = useT();
  const s = data.settings;
  const toggle = (k, v) => update(d => { const a = d.settings[k]; const i = a.indexOf(v); if (i >= 0) a.splice(i, 1); else a.push(v); });
  const step = n => update(d => { d.settings.householdSize = Math.min(12, Math.max(1, s.householdSize + n)); });
  const stepKid = (g, n) => update(d => { d.settings.kids[g] = Math.min(8, Math.max(0, (s.kids[g] || 0) + n)); });
  const Stepper = ({ value, onMinus, onPlus, label }) => <View style={{ flexDirection: 'row', alignItems: 'center', borderBottomWidth: 1, borderColor: t.ink, minWidth: 130 }}>
    <TouchableOpacity accessibilityLabel={`Fewer ${label}`} onPress={onMinus} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}><T muted size={20}>−</T></TouchableOpacity>
    <T font="bold" size={16} style={{ flex: 1, textAlign: 'center' }}>{value}</T>
    <TouchableOpacity accessibilityLabel={`More ${label}`} onPress={onPlus} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}><T muted size={20}>+</T></TouchableOpacity>
  </View>;
  let aisle = '';
  return <View>
    <Section title="Household and budget">
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
        <Field label="Adults"><Stepper value={s.householdSize} label="adults" onMinus={() => step(-1)} onPlus={() => step(1)} /></Field>
        <Field label="Weekly grocery budget"><NumInput prefix="R" value={s.weeklyBudget} onChange={v => update(d => { d.settings.weeklyBudget = Math.max(100, Number(v) || 100); })} /></Field>
      </View>
      <Field label="Children">
        <View style={{ borderTopWidth: 1, borderColor: t.line }}>
          {Object.entries(KID_GROUPS).map(([g, v]) => <View key={g} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderBottomWidth: 1, borderColor: t.line, paddingVertical: 2 }}>
            <View><T>{v.label}</T><T muted size={12.5}>{Math.round(v.factor * 100)}% of an adult portion</T></View>
            <Stepper value={s.kids[g] || 0} label={`children ${v.label.toLowerCase()}`} onMinus={() => stepKid(g, -1)} onPlus={() => stepKid(g, 1)} />
          </View>)}
        </View>
        <T muted size={12.5}>With children at the table, Tafel leans towards mild, familiar meals.</T>
      </Field>
      <Field label="Where you shop"><Chips>{EDITIONS[s.edition || 'tafel'].stores.map(k => <Chip key={k} label={shortStore(k)} on={s.store === k} onPress={() => update(d => { d.settings.store = k; })} />)}</Chips></Field>
      <Field label="Meals to plan"><Chips>{['breakfast', 'lunch', 'dinner'].map(m => <Chip key={m} label={cap(m)} on={s.meals[m]} onPress={() => update(d => { d.settings.meals[m] = !s.meals[m]; })} />)}</Chips></Field>
      <SwitchRow title="Count pantry staples in the total" sub="Oil, spices, flour, stock cubes and sauces" value={s.includeStaples} onChange={v => update(d => { d.settings.includeStaples = v; })} />
      <SwitchRow title="Cook once, eat twice" sub="Some lunches become the night before's dinner, made as a double batch. Less cooking, less waste." value={s.leftovers} onChange={v => { update(d => { d.settings.leftovers = v; }); track('leftovers_' + (v ? 'on' : 'off'), { from: 'settings' }); }} />
    </Section>
    <Section title="Appearance">
      <Chips>{Object.entries(APPEARANCES).map(([k, l]) => <Chip key={k} label={l} on={appearance === k} onPress={() => setAppearance(k)} />)}</Chips>
    </Section>
    <InstallSection />
    <Section title="Weekly reminder" lead="A Sunday-afternoon nudge to plan the week ahead, added to your own calendar. It takes five minutes.">
      <View style={{ flexDirection: 'row', gap: 18, flexWrap: 'wrap' }}>
        <Btn title="Add to Google Calendar" onPress={() => { Linking.openURL(reminderCalendarUrl(APP_URL)); track('reminder_added', { kind: 'google' }); }} />
        {Platform.OS === 'web' && <Btn title="Download for Apple or Outlook" onPress={() => { downloadICS(); track('reminder_added', { kind: 'ics' }); }} />}
      </View>
    </Section>
    <Section title="Dietary needs" lead="Recipes with anything you avoid are left out of every plan.">
      <Field label="Avoid"><Chips>{Object.entries(DIETS).map(([k, v]) => <Chip key={k} label={v.label} on={s.diets.includes(k)} onPress={() => toggle('diets', k)} />)}</Chips></Field>
      <Field label="Lean towards"><Chips>{Object.entries(PREFERENCES).map(([k, v]) => <Chip key={k} label={v.label} on={s.prefs.includes(k)} onPress={() => toggle('prefs', k)} />)}</Chips></Field>
      <T muted size={13}>For halal, buy halal-certified meat. Boerewors counts as containing pork; stock cubes, oats and soy sauce count as containing gluten.</T>
    </Section>
    <Section title="Favourites" lead="Tap the heart on any meal or recipe. Favourites come up more often when you plan a new week, and they're listed first when you swap a meal.">
      {s.favourites.length === 0 ? <T muted size={13.5}>No favourites yet.</T> :
        <View style={{ borderTopWidth: 1, borderColor: t.line }}>{s.favourites.map(id => { const r = recipeById(id); return <View key={id} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8, borderBottomWidth: 1, borderColor: t.line }}>
          <Plate recipe={r} size={40} theme={t} /><T style={{ flex: 1 }}>{r.name}</T>
          <TouchableOpacity onPress={() => update(x => { x.settings.favourites = toggleFavourite(x.settings, id); })} accessibilityLabel={`Remove ${r.name} from favourites`}><T muted size={13.5} style={{ textDecorationLine: 'underline' }}>Remove</T></TouchableOpacity>
        </View>; })}</View>}
    </Section>
    <Section title="Your prices" lead="Base prices are Checkers. Type what you actually pay and the plan will use it.">
      {user && <SwitchRow title="Help improve price estimates" sub="Send the prices you type here, anonymously (item, price, store and date only), so everyone's estimates get closer to what people really pay." value={s.sharePrices} onChange={v => update(d => { d.settings.sharePrices = v; })} />}
      <View style={{ borderWidth: 1, borderColor: t.line, borderRadius: 0, overflow: 'hidden' }}>
        {Object.entries(INGREDIENTS).filter(([id]) => editionIngredients(s).has(id) || data.overrides[id] != null).sort((a, c) => a[1].aisle.localeCompare(c[1].aisle)).map(([id, ing]) => {
          const head = ing.aisle !== aisle ? (aisle = ing.aisle) : null;
          return <View key={id}>
            {head && <T muted size={13} font="bold" style={{ paddingHorizontal: 12, paddingTop: 12, paddingBottom: 4 }}>{head}</T>}
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 12, paddingVertical: 6, borderTopWidth: head ? 0 : 1, borderColor: t.line }}>
              <T size={14} style={{ flex: 1 }}>{ing.name}</T>
              <View style={{ width: 110 }}><NumInput align="right" value={data.overrides[id]} placeholder={regularPrice(id, hasPriceEstimate(s.store, priceFeed) ? s.store : 'shoprite', priceFeed).toFixed(2)} onChange={v => { update(d => { if (v === '') delete d.overrides[id]; else d.overrides[id] = Number(v); }); if (v !== '' && s.sharePrices) reportPrice(user, id, Number(v), s.store); }} /></View>
            </View>
          </View>;
        })}
      </View>
    </Section>
    {user ? <AccountSection user={user} ent={ent} billing={billing} onSignOut={onSignOut} openSheet={openSheet} />
      : <Section title="Account"><T muted size={13.5}>Plans are saved on this device.</T></Section>}
  </View>;
}

// ---------- cook from what you have (right now) ----------
const COOK_GROUPS = [
  ['ready', 'Cook it now', 'Nothing to buy. Exact matches first, then ones that make do.'],
  ['almost', 'Missing one or two things', 'Swap them for something similar, or pick them up on the way.'],
  ['close', 'Worth a quick shop', 'Most of it is in.'],
];
const COOK_SHOW = { ready: 12, almost: 8, close: 6 };

function CookScreen({ data, update, priceFeed, openSheet }) {
  const t = useT();
  const s = data.settings;
  const [q, setQ] = useState('');
  const [mins, setMins] = useState(0);
  const [more, setMore] = useState({});
  const have = new Set(s.pantry);
  const toggle = id => update(d => { const a = d.settings.pantry; const i = a.indexOf(id); if (i >= 0) a.splice(i, 1); else a.push(id); });
  const query = q.trim().toLowerCase();
  const groups = pantryChoices(s).map(g => ({ ...g, items: query ? g.items.filter(i => i.name.toLowerCase().includes(query)) : g.items })).filter(g => g.items.length);
  const res = cookFromPantry(s.pantry, s, priceFeed, data.overrides, mins);
  const found = res.ready.length + res.almost.length + res.close.length;
  return <View>
    <Section title="What's in your kitchen" lead="Tick what you have and see what you can cook right now. Oil, flour, spices, stock cubes and sauces are taken as given.">
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, borderBottomWidth: 1, borderColor: t.ink }}>
        <Icon name="search" size={18} />
        <TextInput value={q} onChangeText={setQ} placeholder="Find an ingredient" placeholderTextColor={t.muted} accessibilityLabel="Find an ingredient"
          style={{ flex: 1, paddingVertical: 10, color: t.ink, fontFamily: (t.fonts || FONTS).body, fontSize: 16 }} />
        {q ? <TouchableOpacity onPress={() => setQ('')} accessibilityRole="button" style={{ minHeight: 44, minWidth: 44, alignItems: 'center', justifyContent: 'center' }}><T muted style={{ textDecorationLine: 'underline' }}>Clear</T></TouchableOpacity> : null}
      </View>
      {groups.length === 0 && <T muted size={13.5}>No ingredient called "{q.trim()}". Try a shorter word.</T>}
      {groups.map(g => <Field key={g.aisle} label={g.aisle}><Chips>{g.items.map(i => <Chip key={i.id} label={i.name} on={have.has(i.id)} onPress={() => toggle(i.id)} />)}</Chips></Field>)}
      {s.pantry.length > 0 && <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <T muted size={13.5}>{s.pantry.length} ticked</T>
        <Btn title="Untick everything" kind="ghost" onPress={() => update(d => { d.settings.pantry = []; })} />
      </View>}
    </Section>
    <Section title="What you can make">
      <Field label="Ready in"><Chips>{COOK_TIMES.map(m => <Chip key={m} label={m ? `${m} min or less` : 'Any time'} on={mins === m} onPress={() => setMins(m)} />)}</Chips></Field>
      {s.pantry.length === 0 ? <T muted>Tick a few things you have, like eggs, onions or rice, and Tafel shows what you can cook with them.</T>
        : found === 0 ? <T muted>{mins ? `Nothing in ${mins} minutes or less. Try a longer time, or tick a few more things.` : 'Nothing fits yet. Tick a few more things, like an onion, eggs or a tin of tomatoes.'}</T> : null}
    </Section>
    {found > 0 && COOK_GROUPS.map(([k, title, lead]) => res[k].length === 0 ? null : <Section key={k} title={`${title} (${res[k].length})`} lead={lead}>
      <View style={{ borderTopWidth: 1, borderColor: t.line }}>
        {res[k].slice(0, more[k] ? undefined : COOK_SHOW[k]).map(e => <TouchableOpacity key={e.recipe.id} accessibilityRole="button" accessibilityLabel={`Cook ${e.recipe.name}`}
          onPress={() => openSheet({ type: 'cooknow', id: e.recipe.id })}
          style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, borderBottomWidth: 1, borderColor: t.line }}>
          <Plate recipe={e.recipe} size={52} theme={t} />
          <View style={{ flex: 1, gap: 3 }}>
            <H size={18}>{e.favourite ? '♥ ' : ''}{e.recipe.name}</H>
            <T muted size={13}>{e.recipe.mins} min  •  {e.recipe.rescue ? 'Pantry rescue' : cap(e.recipe.meal)}</T>
            {e.swaps.length > 0 && <T muted size={13}>Use {e.swaps.map(w => `${w.withName.toLowerCase()} for ${w.name.toLowerCase()}`).join(', ')}</T>}
            {e.skipped.length > 0 && <T muted size={13}>Leave out {e.skipped.map(x => x.name.toLowerCase()).join(', ')}</T>}
            {e.missing.length > 0 && <T size={13} color={t.train}>Need {e.missing.map(m => m.name.toLowerCase()).join(', ')}</T>}
          </View>
          <T size={13.5} style={{ textDecorationLine: 'underline' }}>Cook</T>
        </TouchableOpacity>)}
      </View>
      {res[k].length > COOK_SHOW[k] && !more[k] && <Btn title={`Show all ${res[k].length}`} onPress={() => setMore(m => ({ ...m, [k]: true }))} />}
    </Section>)}
    <Section title="Planning ahead">
      <SwitchRow title="Plan my week around these" sub="New weeks lean on what you have, and those items come off your shopping list total." value={s.useUpPantry} onChange={v => update(d => { d.settings.useUpPantry = v; })} />
    </Section>
  </View>;
}

// ---------- sheet ----------
function Sheet({ sheet, data, update, priceFeed, close, toast, cyc, openSheet, plus, ent, billing }) {
  const t = useT();
  const { width } = useWindowDimensions();
  if (!sheet) return null;
  const s = data.settings;
  let body = null;
  if (sheet.type === 'swap') {
    const [d, slot] = sheet.key.split(':');
    const cur = buildList(data.plan, s, priceFeed, data.overrides).total;
    const alts = alternatives(data.plan, +d, slot, s, priceFeed, data.overrides, cyc);
    body = <><H size={22}>Swap {DAYS[d]} {slot}</H><T muted size={14} style={{ marginBottom: 10 }}>Sorted by what it does to this week's total.</T>
      {alts.map(a => {
        const dl = Math.round(a.total - cur), pick = a.leftover ? LEFTOVER : a.recipe.id;
        return <TouchableOpacity key={a.leftover ? 'leftover' : a.recipe.id} onPress={() => { update(x => { x.plan = applySwap(x.plan, +d, slot, pick, s, cyc); x.locked = a.leftover ? keepLeftover(x.locked, x.plan, +d) : { ...x.locked, [sheet.key]: pick }; }); close(); toast(a.leftover ? 'Leftovers it is' : 'Meal swapped and kept'); }}
          style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 12, borderBottomWidth: 1, borderColor: t.line }}>
          <View style={{ flex: 1 }}><T font="semi">{a.leftover ? `Leftovers: ${a.recipe.name}` : `${a.favourite ? '♥ ' : ''}${a.recipe.name}`}</T><T muted size={13}>{a.recipe.mins} min, {a.nutrition.protein} g protein, {a.nutrition.kcal} kcal{cyc && (cyc[+d].phase === 'period' || cyc[+d].phase === 'recovery') ? `, ${a.nutrition.iron} mg iron` : ''}</T></View>
          <T size={13.5} font="semi" color={dl > 0 ? t.bad : dl < 0 ? t.accent : t.muted}>{dl === 0 ? 'Same cost' : (dl > 0 ? '+' : '−') + money(Math.abs(dl))}</T>
        </TouchableOpacity>;
      })}</>;
  } else if (sheet.type === 'cooknow') {
    const r = recipeById(sheet.id), n = recipeNutrition(r), hh = eaters(s), have = new Set(s.pantry);
    const e = [...Object.values(cookFromPantry(s.pantry, s, priceFeed, data.overrides))].flat().find(x => x.recipe.id === r.id);
    const swapOf = Object.fromEntries((e?.swaps || []).map(w => [w.id, w])), skip = new Set((e?.skipped || []).map(x => x.id));
    const need = Object.keys(r.ing).filter(id => !INGREDIENTS[id].staple && !have.has(id) && !swapOf[id] && !skip.has(id));
    const label = id => INGREDIENTS[id].name.replace(/ \(.*\)/, '').toLowerCase();
    const makeDo = [...Object.values(swapOf).map(w => `use ${w.withName.toLowerCase()} instead of ${w.name.toLowerCase()}`), ...(skip.size ? [`leave out the ${[...skip].map(label).join(' and ')}`] : [])];
    body = <><View style={{ backgroundColor: t.accentSoft, alignItems: 'center', paddingVertical: 22, marginHorizontal: -20, marginBottom: 18, borderBottomWidth: 1, borderColor: t.rule }}><Plate recipe={r} size={Math.min(220, width * 0.55)} theme={t} /></View>
      <H size={24}>{r.name}</H>
      <T muted size={14}>{r.mins} minutes, for {householdLabel(s)}. Per person: {n.protein} g protein, {n.kcal} kcal.</T>
      <T size={14} color={need.length ? t.train : t.ink} style={{ marginTop: 8 }}>{need.length ? `You need ${need.map(label).join(' and ')}.` : makeDo.length ? 'You can make this with what you have.' : 'You have everything for this.'}</T>
      {makeDo.length > 0 && <T size={14} style={{ marginTop: 4 }}>To make do: {makeDo.join('; ')}.</T>}
      <H size={15} style={{ marginTop: 18, marginBottom: 8 }}>Ingredients</H>
      {Object.entries(r.ing).map(([id, q]) => { const ing = INGREDIENTS[id]; const st = ing.staple ? 'Cupboard' : have.has(id) ? 'Have' : swapOf[id] ? `Use ${swapOf[id].withName.toLowerCase()}` : skip.has(id) ? 'Leave out' : 'Need';
        return <View key={id} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 7, borderBottomWidth: 1, borderColor: t.line }}>
          <T style={{ flex: 1 }}>{ing.name.replace(/ \(.*\)/, '')}</T><T muted>{formatQty(swapOf[id] ? standInQty(id, swapOf[id].with, q * hh / 4) : { qty: q * hh / 4, unit: ing.unit })}</T>
          <T size={12.5} font="semi" color={st === 'Need' ? t.train : t.muted} style={{ width: 96, textAlign: 'right' }}>{st === 'Have' ? '✓ Have' : st}</T></View>; })}
      <H size={15} style={{ marginTop: 18, marginBottom: 8 }}>Method</H>
      {r.steps.map((x, i) => <View key={i} style={{ flexDirection: 'row', gap: 10, marginBottom: 10 }}>
        <View style={{ width: 26, height: 26, backgroundColor: t.accentSoft, alignItems: 'center', justifyContent: 'center' }}><T size={13} font="bold" color={t.accent}>{i + 1}</T></View>
        <T size={16} style={{ flex: 1, lineHeight: 23 }}>{x}</T></View>)}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 18, marginTop: 8 }}>
        <Btn title={isFavourite(s, r.id) ? 'In your favourites' : 'Add to favourites'} onPress={() => { update(x => { x.settings.favourites = toggleFavourite(x.settings, r.id); }); }} />
        <Btn title="Add to the week instead" onPress={() => openSheet && openSheet({ type: 'place', id: r.id })} />
      </View></>;
  } else if (sheet.type === 'place') {
    const r = recipeById(sheet.id), slot = r.meal;
    const cur = buildList(data.plan, s, priceFeed, data.overrides).total;
    body = <><H size={22}>Add {r.name} to the week</H><T muted size={14} style={{ marginBottom: 10 }}>Pick a day for it as {slot}. Each shows what it does to this week's total.</T>
      {!s.useUpPantry && <T muted size={13} style={{ marginBottom: 10 }}>These count everything as bought. Turn on Plan my week around these, on the Cook tab, to leave what you have off the list.</T>}
      {!s.meals[slot] ? <T muted>You aren't planning {slot} at the moment. Turn it on under Settings, Meals to plan.</T> : DAYS.map((nm, d) => {
        const trial = placeRecipe(data.plan, d, r.id, s, cyc);
        const dl = Math.round(buildList(trial, s, priceFeed, data.overrides).total - cur);
        const now = data.plan.days[d][slot] && recipeById(data.plan.days[d][slot]);
        return <TouchableOpacity key={nm} accessibilityRole="button" onPress={() => { update(x => { x.plan = placeRecipe(x.plan, d, r.id, s, cyc); x.locked[`${d}:${slot}`] = r.id; }); close(); toast(`Added to ${nm} and kept`); }}
          style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 12, minHeight: 44, borderBottomWidth: 1, borderColor: t.line }}>
          <View style={{ flex: 1 }}><T font="semi">{nm}</T><T muted size={13}>{now ? (now.id === r.id ? 'Already planned' : `Instead of ${now.name}`) : `No ${slot} planned`}</T></View>
          <T size={13.5} font="semi" color={dl > 0 ? t.bad : dl < 0 ? t.accent : t.muted}>{dl === 0 ? 'Same cost' : (dl > 0 ? '+' : '−') + money(Math.abs(dl))}</T>
        </TouchableOpacity>;
      })}</>;
  } else if (sheet.type === 'recipe') {
    const r = recipeById(sheet.id), n = recipeNutrition(r), hh = eaters(s);
    body = <><View style={{ backgroundColor: t.accentSoft, alignItems: 'center', paddingVertical: 22, marginHorizontal: -20, marginBottom: 18, borderBottomWidth: 1, borderColor: t.rule }}><Plate recipe={r} size={Math.min(240, width * 0.6)} theme={t} /></View>
      <H size={24}>{r.name}</H><T muted size={14}>{r.mins} minutes. Per person: {n.protein} g protein, {n.kcal} kcal.</T>
      <TouchableOpacity onPress={() => { const fav = isFavourite(s, r.id); update(x => { x.settings.favourites = toggleFavourite(x.settings, r.id); }); toast(fav ? 'Removed from favourites' : 'Added to favourites. It will come up more often'); }}
        accessibilityRole="button" style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 12, alignSelf: 'flex-start' }}>
        <Icon name="heart" size={18} color={isFavourite(s, r.id) ? t.cycle : t.ink} filled={isFavourite(s, r.id)} />
        <T style={{ textDecorationLine: 'underline' }}>{isFavourite(s, r.id) ? 'In your favourites' : 'Add to favourites'}</T></TouchableOpacity>
      <H size={15} style={{ marginTop: 18, marginBottom: 8 }}>Ingredients for {householdLabel(s)}</H>
      {Object.entries(r.ing).map(([id, q]) => <View key={id} style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 6, borderBottomWidth: 1, borderColor: t.line }}>
        <T>{INGREDIENTS[id].name.replace(/ \(.*\)/, '')}</T><T muted>{formatQty({ qty: q * hh / 4, unit: INGREDIENTS[id].unit })}</T></View>)}
      <H size={15} style={{ marginTop: 18, marginBottom: 8 }}>Method</H>
      {r.steps.map((x, i) => <View key={i} style={{ flexDirection: 'row', gap: 10, marginBottom: 8 }}>
        <View style={{ width: 24, height: 24, borderRadius: 0, backgroundColor: t.accentSoft, alignItems: 'center', justifyContent: 'center' }}><T size={13} font="bold" color={t.accent}>{i + 1}</T></View>
        <T style={{ flex: 1 }}>{x}</T></View>)}</>;
  } else if (sheet.type === 'share') {
    const list = buildList(data.plan, s, priceFeed, data.overrides);
    const msg = shareText(list, data.plan, s, shareUrl(data.plan, s.edition));
    body = <><H size={22}>Share this week</H><T muted size={14} style={{ marginBottom: 12 }}>Send your plan to someone. The link opens your week in {EDITIONS[s.edition || 'tafel'].name}, sized for their household and diet.</T>
      <View style={{ backgroundColor: t.bg, padding: 12, marginBottom: 14 }}><T size={14}>{msg}</T></View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
        <Btn kind="primary" title="Send on WhatsApp" onPress={() => { Linking.openURL(`https://wa.me/?text=${encodeURIComponent(msg)}`); track('plan_shared', { via: 'whatsapp' }); }} />
        {Platform.OS !== 'web' && <Btn title="More ways to share" onPress={() => { Share.share({ message: msg }).catch(() => {}); track('plan_shared', { via: 'native' }); }} />}
        <Btn title="Copy" onPress={async () => { await Clipboard.setStringAsync(msg); toast('Copied'); track('plan_shared', { via: 'copy' }); }} />
      </View></>;
  } else if (sheet.type === 'plus') {
    const web = Platform.OS === 'web';
    body = <><T muted size={11} style={{ letterSpacing: 1.6, textTransform: 'uppercase' }}>Tafel Plus</T>
      <H size={26} style={{ marginTop: 4 }}>{ent?.kind === 'trial' ? `Keep Plus after your trial` : `Spend less on the same week`}</H>
      <T muted size={14} style={{ marginTop: 6, marginBottom: 12 }}>{PRICE} a month. Cancel any time. The weekly plan, shopping list, swaps, favourites and the Cook tab stay free either way.</T>
      {PLUS_FEATURES.map(([k, l]) => <View key={k} style={{ flexDirection: 'row', gap: 10, paddingVertical: 8, borderBottomWidth: 1, borderColor: t.line }}><Icon name="check" size={16} color={t.accent} /><T style={{ flex: 1 }}>{l}</T></View>)}
      {!ent || ent.kind === 'guest' || ent.kind === 'unknown' ? <T muted size={13.5} style={{ marginTop: 14 }}>{ent?.kind === 'unknown' ? 'Checking your account. Try again in a moment.' : 'Sign in to subscribe.'}</T>
        : ['subscribed', 'cancelling', 'past_due'].includes(ent.kind) ? <T style={{ marginTop: 14 }}>You have Tafel Plus. Thank you.</T>
        : web ? <Btn kind="primary" title={billing.busy ? 'Opening checkout…' : `Subscribe for ${PRICE} a month`} onPress={() => { track('subscribe_clicked', { kind: ent.kind }); billing.subscribe(); }} style={{ marginTop: 16, alignSelf: 'flex-start' }} />
        : <T style={{ marginTop: 14 }}>Subscribe at {APP_URL.replace('https://', '')}, then come back to the app.</T>}
      <T muted size={13} style={{ marginTop: 10 }}>Payments are handled securely by Paystack.</T></>;
  } else if (sheet.type === 'text') {
    body = <><H size={22}>Grocery list</H><T muted size={14} style={{ marginBottom: 10 }}>Select all and paste into WhatsApp or Notes.</T>
      <TextInput multiline editable={false} value={listAsText(buildList(data.plan, s, priceFeed, data.overrides), s)}
        style={{ color: t.ink, fontFamily: (t.fonts || FONTS).slip, fontSize: 12.5, minHeight: 260, backgroundColor: t.bg, borderRadius: 0, padding: 12 }} /></>;
  }
  const wide = width >= 820;
  return <Modal transparent animationType={wide ? 'fade' : 'slide'} visible onRequestClose={close}>
    <TouchableOpacity activeOpacity={1} onPress={close} style={{ flex: 1, backgroundColor: 'rgba(10,18,14,0.45)', justifyContent: wide ? 'center' : 'flex-end', alignItems: 'center' }}>
      <TouchableOpacity activeOpacity={1} style={{ backgroundColor: t.surface, width: '100%', maxWidth: 560, maxHeight: wide ? '80%' : '86%', borderRadius: 0, borderBottomLeftRadius: wide ? 24 : 0, borderBottomRightRadius: wide ? 24 : 0, padding: 20, paddingTop: wide ? 22 : 10 }}>
        {!wide && <View style={{ width: 40, height: 4, borderRadius: 0, backgroundColor: t.line, alignSelf: 'center', marginBottom: 14 }} />}
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 4 }}>{body}</ScrollView>
        <Btn title="Close" onPress={close} style={{ marginTop: 14, alignSelf: 'flex-start' }} />
      </TouchableOpacity>
    </TouchableOpacity>
  </Modal>;
}

// ---------- billing ----------
function useBilling(user, toast) {
  const [busy, setBusy] = useState(false);
  const subscribe = async () => {
    setBusy(true);
    try { const { url } = await createCheckout(); await openUrl(url); }
    catch (e) { toast(e?.message?.includes('already') ? 'You already have an active subscription' : 'Couldn\'t open checkout. Try again in a moment.'); }
    finally { setBusy(false); }
  };
  const manage = async () => {
    setBusy(true);
    try { const { url } = await manageSubscription(); await openUrl(url); }
    catch (e) { toast('Couldn\'t open subscription settings. Try again in a moment.'); }
    finally { setBusy(false); }
  };
  return { busy, subscribe, manage };
}

function AccountSection({ user, ent, billing, onSignOut, openSheet }) {
  const t = useT();
  const web = Platform.OS === 'web';
  let status;
  if (ent.kind === 'trial') status = `Tafel Plus free trial: ${ent.daysLeft} ${ent.daysLeft === 1 ? 'day' : 'days'} left, until ${fmtDate(ent.until)}.`;
  else if (ent.kind === 'free' || ent.kind === 'lapsed') status = `You're on the free plan. Tafel Plus adds specials, the payday shop and training for ${PRICE} a month.`;
  else if (ent.kind === 'subscribed') status = `Tafel Plus, ${PRICE} a month.${ent.until ? ` Next payment ${fmtDate(ent.until)}.` : ''}`;
  else if (ent.kind === 'cancelling') status = `Cancelled. You have access until ${fmtDate(ent.until)}.`;
  else if (ent.kind === 'past_due') status = 'Your last payment didn\'t go through. Update your card to keep access.';
  else status = 'Checking your plan…';
  const hasSub = ['subscribed', 'cancelling', 'past_due'].includes(ent.kind);
  return <Section title="Account">
    <T>Signed in as {user.email}.</T>
    <T muted size={14}>{status}</T>
    <View style={{ flexDirection: 'row', gap: 18, flexWrap: 'wrap', alignItems: 'center' }}>
      {['trial', 'free', 'lapsed'].includes(ent.kind) && <Btn kind="primary" title={ent.kind === 'trial' ? `Keep Plus, ${PRICE} a month` : `Get Tafel Plus, ${PRICE} a month`} onPress={() => openSheet({ type: 'plus' })} />}
      {web && hasSub && <Btn title="Manage subscription" onPress={billing.manage} />}
      <Btn title="Sign out" onPress={onSignOut} />
    </View>
    <View style={{ flexDirection: 'row', gap: 18, flexWrap: 'wrap' }}>
      <Btn title="Terms of use" onPress={() => openLegal('terms')} /><Btn title="Privacy policy" onPress={() => openLegal('privacy')} /><Btn title="PAIA manual" onPress={() => openLegal('paia')} />
    </View>
  </Section>;
}

// ---------- edition switch ----------
function EditionSwitch({ edition, onSwitch }) {
  const t = useT();
  return <View accessibilityRole="radiogroup" accessibilityLabel="Edition" style={{ flexDirection: 'row', alignSelf: 'flex-start', marginTop: 12, borderWidth: 1, borderColor: t.rule }}>
    {Object.entries(EDITIONS).map(([k, e]) => { const on = edition === k; return <TouchableOpacity key={k} onPress={() => onSwitch(k)} accessibilityRole="radio" accessibilityState={{ checked: on }}
      accessibilityLabel={k === 'itafele' ? 'Itafele, the township edition' : 'Tafel'}
      style={{ paddingHorizontal: 16, minHeight: 40, justifyContent: 'center', backgroundColor: on ? t.ink : 'transparent' }}>
      <T size={12} font="semi" color={on ? t.bg : t.ink} style={{ letterSpacing: 1.6, textTransform: 'uppercase' }}>{e.name}</T></TouchableOpacity>; })}
  </View>;
}

// ---------- root ----------
const TABS = [['plan', 'The week'], ['cook', 'Cook'], ['list', 'Groceries'], ['fitness', 'Training'], ['settings', 'Settings']];
const TAB_SHORT = { plan: 'Week', cook: 'Cook', list: 'List', fitness: 'Training', settings: 'Settings' };

function TabBar({ tab, setTab, wide }) {
  const t = useT();
  if (wide) return <View accessibilityRole="tablist" style={{ flexDirection: 'row', gap: 20 }}>
    {TABS.map(([id, l]) => { const on = tab === id; return <TouchableOpacity key={id} onPress={() => setTab(id)} accessibilityRole="tab" accessibilityState={{ selected: on }}
      style={{ minHeight: 44, justifyContent: 'center', borderBottomWidth: 2, borderColor: on ? t.ink : 'transparent' }}>
      <T size={11.5} font={on ? 'semi' : 'body'} color={on ? t.ink : t.muted} style={{ letterSpacing: 1.6, textTransform: 'uppercase' }}>{TAB_SHORT[id]}</T></TouchableOpacity>; })}
  </View>;
  return <SafeAreaView edges={['bottom']} style={{ flexDirection: 'row', backgroundColor: t.bg, borderTopWidth: 1, borderColor: t.rule, paddingHorizontal: 4, paddingTop: 8 }}>
    {TABS.map(([id, l]) => { const on = tab === id; return <TouchableOpacity key={id} onPress={() => setTab(id)} accessibilityRole="tab" accessibilityState={{ selected: on }} accessibilityLabel={l} style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 5, minHeight: 48, paddingBottom: 8 }}>
      <View style={{ width: 6, height: 6, backgroundColor: on ? t.ink : 'transparent' }} />
      <T size={11.5} font={on ? 'semi' : 'body'} color={on ? t.ink : t.muted} style={{ letterSpacing: 0.6 }}>{TAB_SHORT[id]}</T></TouchableOpacity>; })}
  </SafeAreaView>;
}

function Main() {
  const scheme = useColorScheme();
  // Light by default (the paper-and-olive look); dark or "match device" are choices in Settings.
  // Kept on this device, so it applies before sign-in too.
  const [appearance, setAppearanceRaw] = useState('light');
  useEffect(() => { AsyncStorage.getItem('tafel-appearance').then(v => { if (APPEARANCES[v]) setAppearanceRaw(v); }).catch(() => {}); }, []);
  const setAppearance = v => { setAppearanceRaw(v); AsyncStorage.setItem('tafel-appearance', v).catch(() => {}); };
  const dark = (appearance === 'system' ? scheme : appearance) === 'dark';
  const [data, setData] = useState(null);
  // Tafel in paper and olive; Itafele, the township edition, in option C's green, yellow and coral.
  const edition = data?.settings?.edition === 'itafele' ? 'itafele' : 'tafel';
  const theme = edition === 'itafele' ? (dark ? ITAFELE_DARK : ITAFELE_LIGHT) : (dark ? DARK : LIGHT);
  useEffect(() => {
    if (edition !== 'itafele' || Platform.OS !== 'web' || typeof document === 'undefined' || document.getElementById('itafele-fonts')) return;
    const l = document.createElement('link'); l.id = 'itafele-fonts'; l.rel = 'stylesheet';
    l.href = 'https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,600;12..96,800&family=Inter:wght@400;600;700&display=swap';
    document.head.appendChild(l);
  }, [edition]);
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') return;
    let el = document.getElementById('tafel-scrollbars');
    if (!el) { el = document.createElement('style'); el.id = 'tafel-scrollbars'; document.head.appendChild(el); }
    el.textContent = `*{scrollbar-width:thin;scrollbar-color:${theme.line} transparent}
      *::-webkit-scrollbar{width:6px;height:6px}*::-webkit-scrollbar-track{background:transparent}
      *::-webkit-scrollbar-thumb{background:${theme.line};border-radius:3px}*::-webkit-scrollbar-thumb:hover{background:${theme.muted}}`;
  }, [theme]);
  const { width } = useWindowDimensions();
  const wide = width >= 820, narrow = width < 560;
  const [user, setUser] = useState(undefined);
  const [guest, setGuest] = useState(!firebaseReady); // without Firebase (local dev) there are no accounts or billing
  const [account, setAccount] = useState(undefined);
  // Cycle data is health information: kept on this device only, never in the cloud.
  const cycleRef = useRef(DEFAULT_CYCLE);
  const replanToast = useRef(null);
  const plusRef = useRef(true);
  const [cycle, setCycleRaw] = useState(DEFAULT_CYCLE);
  useEffect(() => { AsyncStorage.getItem('tafel-cycle').then(v => { if (v) try { { const c = { ...DEFAULT_CYCLE, ...JSON.parse(v) }; cycleRef.current = c; setCycleRaw(c); } } catch (e) {} }).catch(() => {}); }, []);
  const setCycle = c => {
    const before = JSON.stringify(cycleWeek(cycleRef.current, weekStart()));
    cycleRef.current = c; setCycleRaw(c); AsyncStorage.setItem('tafel-cycle', JSON.stringify(c)).catch(() => {});
    if (JSON.stringify(cycleWeek(c, weekStart())) !== before) setTimeout(() => regenerate(true, true), 0); // re-plan when the week's phases change
  };
  const [incoming, setIncoming] = useState(null); // a week someone shared, waiting for a yes
  const [incomingEdition, setIncomingEdition] = useState('tafel');
  const [priceFeed, setPriceFeed] = useState(null);
  const [tab, setTabRaw] = useState(START_TAB);
  const [day, setDay] = useState(todayIdx());
  const [sheet, setSheet] = useState(null);
  const [msg, setMsg] = useState(null);
  const scroll = useRef(null);
  const setTab = id => { setTabRaw(id); scroll.current?.scrollTo({ y: 0, animated: false }); };

  useEffect(() => watchUser(u => setUser(u || null)), []);
  useEffect(() => {
    if (!user) { setAccount(undefined); return; }
    startTrial().catch(() => {}); // creates the 30-day trial on first sign-in; does nothing afterwards
    return watchAccount(user, setAccount);
  }, [user]);
  useEffect(() => {
    if (Platform.OS === 'web' && typeof window !== 'undefined' && window.location.search.includes('subscribed=1')) {
      window.history.replaceState(null, '', window.location.pathname);
      setTimeout(() => toast('Payment received. Your subscription will show in Settings shortly.'), 800);
    }
  }, []);
  useEffect(() => { loadPriceFeed().then(setPriceFeed); track('app_opened', { installed: isWeb && /source=pwa/.test(window.location.search) }); }, []);
  // A shared week arrives as #w=<code> on the web link.
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;
    const m = window.location.hash.match(/[#&]w=([0-9a-z_-]+)/);
    if (m) { setIncoming(m[1]); setIncomingEdition(/[#&]e=itafele/.test(window.location.hash) ? 'itafele' : 'tafel'); window.history.replaceState(null, '', window.location.pathname + window.location.search); }
  }, []);
  useEffect(() => {
    if (user === undefined && firebaseReady) return;
    if (!user && !guest) return;
    loadState(user).then(saved => {
      const d = { settings: mergeSettings(saved?.settings), plan: saved?.plan || null, locked: saved?.locked || {}, overrides: saved?.overrides || {}, checked: saved?.checked || {}, editions: saved?.editions || {} };
      if (!d.plan) d.plan = generatePlan(d.settings, null, d.overrides, {}).plan; // open on a real week, not an empty screen
      setData(d);
    });
  }, [user, guest]);

  const toast = m => { setMsg(m); setTimeout(() => setMsg(null), 2400); };
  // Any change to settings or prices that affects meals re-plans the week straight away, keeping Kept meals that still fit.
  const update = fn => setData(prev => {
    const next = JSON.parse(JSON.stringify(prev)); fn(next);
    if (next.plan && planInputsKey(prev.settings, prev.overrides) !== planInputsKey(next.settings, next.overrides)) {
      next.locked = validLocks(next.locked, next.settings);
      next.plan = generatePlan(forPlan(next.settings, plusRef.current), feedFor(priceFeed, plusRef.current), next.overrides, { locked: next.locked, cycle: plusRef.current ? cycleWeek(cycleRef.current, weekStart()) : null }).plan;
      next.checked = {};
      clearTimeout(replanToast.current); replanToast.current = setTimeout(() => toast('Week updated'), 400);
    }
    saveState(user, next); return next;
  });
  const regenerate = (keepLocks, quiet) => {
    setData(prev => {
      const locked = keepLocks ? validLocks(prev.locked, prev.settings) : {};
      const res = generatePlan(forPlan(prev.settings, plusRef.current), feedFor(priceFeed, plusRef.current), prev.overrides, { locked, cycle: plusRef.current ? cycleWeek(cycleRef.current, weekStart()) : null });
      track('plan_generated', { total: Math.round(res.list.total), over: res.overBudget });
      const next = { ...prev, plan: res.plan, checked: {}, locked };
      saveState(user, next);
      if (!quiet) setTimeout(() => toast(res.warning || (res.overBudget ? 'This is the cheapest week we could find, and it\'s still over budget' : 'New week planned')), 0);
      return next;
    });
    if (!quiet) setTab('plan');
  };

  const billing = useBilling(user, toast);
  // Fail open: until an account record exists (or if billing is offline), everyone gets Plus.
  // Without Firebase (local development) there is no billing, so everything is on.
  const ent = user ? (account ? entitlement(account) : { ok: true, plus: true, kind: 'unknown' }) : { ok: true, plus: true, kind: 'guest' };
  const plus = !!ent.plus;
  plusRef.current = plus;
  const cyc = plus ? cycleWeek(cycle, weekStart()) : null;
  const feed = feedFor(priceFeed, plus);
  // Screens see the settings the planner used: training targets switch off without Plus.
  const view = data && (plus ? data : { ...data, settings: forPlan(data.settings, false) });
  const doSignOut = async () => { await signOut(); setData(null); };
  const openSheet = sh => { setSheet(sh); if (sh?.type === 'plus') track('plus_viewed', { kind: ent.kind }); };
  // Switch between Tafel and Itafele. Each edition keeps its own week, kept meals and ticks;
  // household, budget and diet are shared, and each edition remembers its own shop.
  // Typed prices belong to an edition too (a spaza price shouldn't change Tafel's totals).
  // A saved week is re-planned if the shared settings (household, diet, meals) changed since.
  const switchTo = (ed, then) => setData(prev => {
    if ((prev.settings.edition || 'tafel') === ed) { if (!then) return prev; const n = then(prev); if (n !== prev) saveState(user, n); return n; }
    const from = prev.settings.edition || 'tafel';
    const settings = switchEdition(prev.settings, ed);
    const saved = (prev.editions || {})[ed];
    const editions = { ...(prev.editions || {}), [from]: { plan: prev.plan, locked: prev.locked, checked: prev.checked, overrides: prev.overrides, key: planInputsKey(prev.settings, prev.overrides) } };
    const overrides = saved?.overrides || {};
    let next = { ...prev, settings, editions, overrides, plan: saved?.plan, locked: validLocks(saved?.locked || {}, settings), checked: saved?.checked || {} };
    if (!next.plan || saved.key !== planInputsKey(settings, overrides)) {
      next.plan = generatePlan(forPlan(settings, plusRef.current), feedFor(priceFeed, plusRef.current), overrides, { locked: next.locked, cycle: plusRef.current ? cycleWeek(cycleRef.current, weekStart()) : null }).plan;
      if (saved?.plan) next.checked = {};
    }
    if (then) next = then(next);
    saveState(user, next); track('edition_switched', { to: ed });
    return next;
  });
  const adopt = () => {
    const plan = data && decodePlan(incoming, forPlan(switchEdition(data.settings, incomingEdition), plus), cyc, feedFor(priceFeed, plus));
    setIncoming(null);
    if (!plan) { toast('That shared week didn\'t open. Ask for a new link.'); return; }
    switchTo(incomingEdition, prev => ({ ...prev, plan, locked: {}, checked: {} }));
    setTab('plan'); toast('Shared week added'); track('shared_plan_adopted');
  };
  let gate = null;
  if (firebaseReady && user === undefined) gate = <ActivityIndicator style={{ marginTop: 80 }} color={theme.accent} />;
  else if (!user && !guest) gate = <LoginScreen />;
  else if (!data) gate = <ActivityIndicator style={{ marginTop: 80 }} color={theme.accent} />;

  const s = data?.settings;
  return <ThemeCtx.Provider value={theme}>
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.bg }} edges={['top', 'left', 'right']}>
      <StatusBar style={dark ? 'light' : 'dark'} />
      {gate || <>
        <ScrollView ref={scroll} contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 32, maxWidth: 760, width: '100%', alignSelf: 'center' }}>
          {wide ? <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 24, paddingTop: 18, paddingBottom: 10, marginHorizontal: -16, paddingHorizontal: 16, borderBottomWidth: 1, borderColor: theme.rule }}>
            <View style={{ gap: 2 }}>
              <T font="semi" size={15} accessibilityRole="header" style={{ letterSpacing: 6.3 }}>{EDITIONS[edition].name.toUpperCase()}</T>
              <T muted size={10.5} style={{ letterSpacing: 0.8 }}>{EDITIONS[edition].say}</T>
              <T muted size={11} style={{ letterSpacing: 1.4, textTransform: 'uppercase' }}>{weekRange()}</T>
            </View>
            <TabBar tab={tab} setTab={setTab} wide />
          </View>
          : <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, paddingTop: 6, paddingBottom: 6, marginHorizontal: -16, paddingHorizontal: 16, borderBottomWidth: 1, borderColor: theme.rule }}>
            <T muted size={11.5} numberOfLines={1} style={{ flex: 1, letterSpacing: 1.4, textTransform: 'uppercase' }}>{weekRange()}</T>
            <View style={{ alignItems: 'center', gap: 1 }}>
              <T font="semi" size={15} accessibilityRole="header" style={{ letterSpacing: 6.3, marginRight: -6.3 }}>{EDITIONS[edition].name.toUpperCase()}</T>
              <T muted size={10} style={{ letterSpacing: 0.8 }}>{EDITIONS[edition].say}</T>
            </View>
            <View style={{ flex: 1, alignItems: 'flex-end' }}><IconBtn name="settings" label="Settings" onPress={() => setTab('settings')} /></View>
          </View>}
          <EditionSwitch edition={edition} onSwitch={ed => switchTo(ed)} />
          <T muted size={12.5} numberOfLines={1} style={{ marginTop: 10 }}>{householdLabel(s)} · {money(s.weeklyBudget)} a week{s.diets.length ? ' · ' + s.diets.map(d => DIETS[d].label.toLowerCase()).join(', ') : ''}</T>
          {incoming && <View style={{ backgroundColor: theme.accentSoft, padding: 14, marginBottom: 8, gap: 10 }}>
            <T size={14.5}>Someone shared their {EDITIONS[incomingEdition].name} week of meals with you. Use it as your plan? It's sized for your household and diet, and replaces this week's plan{incomingEdition !== edition ? `, and switches you to ${EDITIONS[incomingEdition].name}` : ''}.</T>
            <View style={{ flexDirection: 'row', gap: 10, flexWrap: 'wrap' }}><Btn kind="primary" title="Use this week" onPress={adopt} /><Btn kind="ghost" title="No thanks" onPress={() => setIncoming(null)} /></View>
          </View>}
          {ent.kind === 'trial' && ent.daysLeft <= 7 && <TouchableOpacity onPress={() => openSheet({ type: 'plus' })} style={{ backgroundColor: theme.accentSoft, paddingVertical: 10, paddingHorizontal: 14, marginBottom: 4 }}>
            <T size={13.5}>{ent.daysLeft} {ent.daysLeft === 1 ? 'day' : 'days'} left of Tafel Plus. Planning stays free after that; subscribe to keep specials, the payday shop and training.</T></TouchableOpacity>}
          {ent.kind === 'past_due' && <TouchableOpacity onPress={() => setTab('settings')} style={{ backgroundColor: theme.badSoft, paddingVertical: 10, paddingHorizontal: 14, marginBottom: 4 }}>
            <T size={13.5} color={theme.bad}>Your last payment didn't go through. Update your card in Settings.</T></TouchableOpacity>}
          {tab === 'plan' && <PlanScreen data={view} update={update} priceFeed={feed} rawFeed={priceFeed} plus={plus} openSheet={openSheet} regenerate={regenerate} day={day} setDay={setDay} narrow={narrow} cyc={cyc} toast={toast} />}
          {tab === 'cook' && <CookScreen data={view} update={update} priceFeed={feed} openSheet={openSheet} />}
          {tab === 'list' && <ListScreen data={view} update={update} priceFeed={feed} rawFeed={priceFeed} plus={plus} openSheet={openSheet} toast={toast} />}
          {tab === 'fitness' && <FitnessScreen data={data} update={update} regenerate={regenerate} cycle={cycle} setCycle={setCycle} plus={plus} openSheet={openSheet} />}
          {tab === 'settings' && <SettingsScreen data={data} update={update} priceFeed={feed} user={user} onSignOut={doSignOut} ent={ent} billing={billing} openSheet={openSheet} toast={toast} appearance={appearance} setAppearance={setAppearance} />}
        </ScrollView>
        {!wide && <TabBar tab={tab} setTab={setTab} />}
        <Sheet sheet={sheet} data={view} update={update} priceFeed={feed} close={() => setSheet(null)} toast={toast} cyc={cyc} openSheet={openSheet} plus={plus} ent={ent} billing={billing} />
        {msg && <View pointerEvents="none" accessibilityLiveRegion="polite" style={[{ position: 'absolute', bottom: wide ? 32 : 96, alignSelf: 'center', backgroundColor: theme.ink, paddingHorizontal: 16, paddingVertical: 10, borderRadius: 0 }, shadow]}>
          <T font="semi" size={14} color={theme.bg}>{msg}</T></View>}
      </>}
    </SafeAreaView>
  </ThemeCtx.Provider>;
}

export default function App() {
  const [loaded, fontError] = useFonts({
    HankenGrotesk_400Regular, HankenGrotesk_500Medium,
    ...(Bodoni.BodoniModa_500Medium ? { BodoniModa_500Medium: Bodoni.BodoniModa_500Medium } : {}),
  });
  const [waited, setWaited] = useState(false);
  useEffect(() => { const id = setTimeout(() => setWaited(true), 3000); return () => clearTimeout(id); }, []);
  // Never block the app on fonts: fall back to system fonts on error or after 3 s.
  if (!loaded && !fontError && !waited) return null;
  return <SafeAreaProvider><Main /></SafeAreaProvider>;
}
