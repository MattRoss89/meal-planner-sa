// Tafel subscription rules shared by the app and the tests. No dependencies.
export const TRIAL_DAYS = 30;
export const PRICE = 'R20';
const DAY = 864e5;

// What Tafel Plus adds on top of the free planner. The week plan, grocery list, swaps,
// favourites, the Cook tab and sharing stay free for everyone, always.
export const PLUS_FEATURES = [
  ['specials', 'Plans built around this week\'s specials'],
  ['payday', 'Payday shop: one big monthly list plus small fresh top-ups'],
  ['training', 'Training targets and portions sized to your sessions'],
  ['cycle', 'Cycle-aware planning'],
];

// What an account can do right now, from its server-written record.
// Everyone signed in can use Tafel (ok); `plus` says whether the paid features are on.
export function entitlement(acct, now = Date.now()) {
  if (!acct) return { ok: false, plus: false, kind: 'unknown' };
  const sub = acct.subscription;
  if (sub?.status === 'active') return { ok: true, plus: true, kind: 'subscribed', until: sub.nextPaymentAt };
  if (sub?.status === 'cancelling' && (sub.nextPaymentAt || 0) > now) return { ok: true, plus: true, kind: 'cancelling', until: sub.nextPaymentAt };
  if (sub?.status === 'past_due' && (sub.nextPaymentAt || 0) + 3 * DAY > now) return { ok: true, plus: true, kind: 'past_due', until: sub.nextPaymentAt };
  if ((acct.trialEndsAt || 0) > now) return { ok: true, plus: true, kind: 'trial', until: acct.trialEndsAt, daysLeft: Math.ceil((acct.trialEndsAt - now) / DAY) };
  return { ok: true, plus: false, kind: sub ? 'lapsed' : 'free' };
}
